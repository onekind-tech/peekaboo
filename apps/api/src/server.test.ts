import { createDatabase, schema, type Hit } from '@onekind/peekaboo-db';
import { Time } from '@onekind/peekaboo-shared';
import { readdirSync, readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { bootstrap } from './bootstrap.ts';
import { networkOf, type Bindings } from './internal/http/index.ts';
import { buildServer } from './server.ts';
import type { ResponseEventDetailDto } from './shared/dto/event.dto.ts';
import type { ResponseBreakdownDto, ResponseStatsDto } from './shared/dto/stats.dto.ts';

const CHROME = 'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/140.0 Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone) AppleWebKit/605 Version/18.0 Mobile/15E148 Safari/604.1';
const PASSWORD = 'päss:word';
const MIGRATIONS = new URL('../../../packages/db/migrations/', import.meta.url).pathname;

const proxy = await getPlatformProxy<Bindings>({
  configPath: new URL('../wrangler.jsonc', import.meta.url).pathname,
  persist: false,
});
const allow = { limit: async () => ({ success: true }) };
const env: Bindings = {
  ...proxy.env,
  LOGIN_LIMIT: allow,
  PUBLIC_LIMIT: allow,
  DASH_PASSWORD: PASSWORD,
};
const db = createDatabase(env.DB);
const app = bootstrap(env);
const server = buildServer(app);

const send = (
  method: string,
  path: string,
  body?: unknown,
  headers: Record<string, string> = session,
  bindings = env,
) =>
  server.request(
    path,
    {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
      headers: { 'content-type': 'application/json', ...headers },
    },
    bindings,
  );
const signIn = (password: string, bindings = env) =>
  send('POST', '/v1/session', { password }, {}, bindings);
const cookieOf = (res: Response) => ({
  cookie: res.headers.get('set-cookie')?.split(';')[0] ?? '',
});
let session: Record<string, string> = {};

const get = (path: string, headers = session, bindings = env) =>
  server.request(path, { headers }, bindings);

async function read<T>(path: string): Promise<T> {
  return ((await (await get(path)).json()) as { data: T }).data;
}

async function stats(query = ''): Promise<ResponseStatsDto> {
  const res = await get(`/v1/stats?site=example.com&${query}`);
  return ((await res.json()) as { data: ResponseStatsDto }).data;
}

async function beacon(
  path: '/v1/hits' | '/v1/events',
  body: unknown,
  { origin = 'https://www.example.com', ua = CHROME, ip = '1.1.1.1' } = {},
): Promise<number> {
  const headers = { origin, 'user-agent': ua, 'cf-connecting-ip': ip };
  const init = { method: 'POST', body: JSON.stringify(body), headers };
  const res = await server.request(path, init, env);
  // Hits and events are keyed by visitor and millisecond.
  await new Promise((resolve) => setTimeout(resolve, 2));
  return res.status;
}

type BeaconOptions = Parameters<typeof beacon>[2];
const hit = (body: unknown, options?: BeaconOptions) => beacon('/v1/hits', body, options);
const track = (body: unknown, options?: BeaconOptions) => beacon('/v1/events', body, options);

const insert = (ts: number, visitor: string, path = '/', source = '', extra: Partial<Hit> = {}) =>
  db
    .insert(schema.hits)
    .values({
      site: 'example.com',
      ts,
      visitor,
      path,
      source,
      country: 'US',
      browser: 'Chrome',
      device: 'Desktop',
      ...extra,
    });

const names = (rows: Array<{ name: string }>) => rows.map((row) => row.name).sort();

beforeAll(async () => {
  session = cookieOf(await signIn(PASSWORD));
  for (const file of readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    const statements = readFileSync(MIGRATIONS + file, 'utf8').split('--> statement-breakpoint');
    for (const statement of statements) await env.DB.prepare(statement).run();
  }
});
beforeEach(async () => {
  await db.delete(schema.snapshots);
  await db.delete(schema.goals);
  await db.delete(schema.events);
  await db.delete(schema.hits);
  await db.delete(schema.daily);
  await send('PUT', '/v1/settings/timezone', { timezone: 'UTC' });
  await db.delete(schema.sites);
  await db.insert(schema.sites).values([{ host: 'example.com' }, { host: 'other.com' }]);
});
afterAll(() => proxy.dispose());

test('records hits and reports them for every range', async () => {
  expect(await hit({ path: '/', referrer: 'https://www.google.com/search?q=x' })).toBe(204);
  expect(await hit({ path: '/about', referrer: 'https://example.com/' })).toBe(204);
  expect(await hit({ path: '/', utm_source: 'newsletter' }, { ua: IPHONE, ip: '2.2.2.2' })).toBe(
    204,
  );
  expect(await hit({ path: '/' }, { origin: 'https://other.com' })).toBe(204);

  for (const [range, buckets] of [
    ['24h', 24],
    ['7d', 7],
    ['30d', 30],
    ['90d', 90],
    ['12mo', 12],
    ['today', new Date().getUTCHours() + 1],
    ['all', new Date().getUTCHours() + 1],
  ] as const) {
    const s = await stats(`range=${range}`);
    expect([s.current.views, s.current.visitors]).toEqual([3, 2]);
    expect(s.previousSeries).toBeNull();
    expect(s.series).toHaveLength(buckets);
    expect(s.series.reduce((sum, p) => sum + p.views, 0)).toBe(3);
    expect(s.top.path[0]).toEqual({ name: '/', views: 2, visitors: 2 });
    expect(names(s.top.source)).toEqual(['google.com', 'newsletter']);
    expect(names(s.top.device)).toEqual(['Desktop', 'Mobile']);
  }
});

test('refuses unknown sites and bad bodies, and ignores bots', async () => {
  expect(await hit({ path: '/' }, { origin: 'https://evil.com' })).toBe(403);
  expect(await hit({ path: 5 })).toBe(400);
  expect(await hit(null)).toBe(400);
  expect(await hit({ path: `/${'x'.repeat(9000)}` })).toBe(413);
  expect(await hit({ path: '/' }, { ua: 'Googlebot/2.1' })).toBe(204);
  expect((await stats()).current.views).toBe(0);
});

test('data needs a session, which only the password opens', async () => {
  for (const path of ['/v1/stats?site=example.com', '/v1/sites', '/v1/events?site=example.com']) {
    expect((await get(path, {})).status).toBe(401);
    expect((await get(path, { cookie: 'peekaboo_session=9999999999999.forged' })).status).toBe(401);
  }
  expect((await signIn('wrong')).status).toBe(401);
  const opened = await signIn(PASSWORD);
  expect(opened.status).toBe(204);
  expect(opened.headers.get('set-cookie')).toMatch(/HttpOnly.*SameSite=Strict/);
  expect((await get('/v1/sites', cookieOf(opened))).status).toBe(200);
  expect((await get('/v1/sites', session, { ...env, DASH_PASSWORD: 'changed' })).status).toBe(401);
  for (const DASH_PASSWORD of [undefined, '']) {
    expect((await signIn('', { ...env, DASH_PASSWORD })).status).toBe(401);
    expect((await get('/v1/sites', session, { ...env, DASH_PASSWORD })).status).toBe(401);
  }
});

test('too many attempts are turned away, even with the right password', async () => {
  const deny = { limit: async () => ({ success: false }) };
  const res = await signIn(PASSWORD, { ...env, LOGIN_LIMIT: deny });
  expect([res.status, res.headers.get('retry-after')]).toEqual([429, '60']);
  expect((await get('/v1/public/x', {}, { ...env, PUBLIC_LIMIT: deny })).status).toBe(429);
});

test('stats need a known site and range', async () => {
  expect((await get('/v1/stats?site=evil.com')).status).toBe(404);
  expect((await get('/v1/stats')).status).toBe(400);
  expect((await get('/v1/stats?site=example.com&range=5y')).status).toBe(400);
  for (const custom of [
    '',
    '&from=2026-02-01',
    '&from=2026-02-02&to=2026-02-01',
    '&from=x&to=y',
    '&from=2999-01-01&to=2999-01-02',
  ]) {
    expect((await get(`/v1/stats?site=example.com&range=custom${custom}`)).status).toBe(400);
  }
});

test('a visit ends after 30 idle minutes', async () => {
  const t = Math.floor(Date.now() / Time.DAY) * Time.DAY - 9 * Time.DAY;
  await insert(t, 'a', '/', 'google.com');
  await insert(t + 10 * Time.MINUTE, 'a', '/pricing');
  await insert(t + 60 * Time.MINUTE, 'a');
  await insert(t, 'b');

  const { previous, current } = await stats('range=7d');
  expect(previous).toEqual({
    visitors: 2,
    views: 4,
    visits: 3,
    bounceRate: 2 / 3,
    avgVisitMs: (10 * Time.MINUTE) / 3,
  });
  expect(current.views).toBe(0);
});

test('a source filter keeps the whole visit, a page filter keeps the page', async () => {
  const t = Date.now() - 1000;
  await insert(t, 'a', '/', 'google.com');
  await insert(t + 1, 'a', '/pricing');
  await insert(t, 'b');

  const bySource = await stats('source=google.com');
  expect([bySource.current.visitors, bySource.current.views]).toEqual([1, 2]);
  expect(names(bySource.top.path)).toEqual(['/', '/pricing']);

  const byPage = await stats('path=/pricing');
  expect([byPage.current.views, byPage.current.bounceRate]).toEqual([1, 0]);
  expect(names(byPage.top.source)).toEqual(['google.com']);

  expect((await stats('source=')).current.visitors).toBe(1);
  expect((await stats(`path=${encodeURIComponent("' OR 1=1 --")}`)).current.views).toBe(0);
});

test('a visit that arrives twice belongs to its first source', async () => {
  const t = Date.now() - 10_000;
  await insert(t, 'a');
  await insert(t + 1, 'a', '/', 'audit', { utm_source: 'audit', utm_campaign: 'one' });
  await insert(t + 2, 'a', '/', 'zebra', { utm_source: 'zebra', utm_campaign: 'two' });
  expect((await stats()).top.source).toEqual([{ name: 'audit', visitors: 1, views: 3 }]);
  expect((await stats('source=audit&utm_campaign=one')).current.views).toBe(3);
  expect((await stats('source=zebra')).current.views).toBe(0);
});

test('sites are added and removed from the dashboard', async () => {
  const add = (host: unknown, headers = session) => send('POST', '/v1/sites', { host }, headers);
  const fromNew = { origin: 'https://new.dev' };

  expect(await hit({ path: '/' }, fromNew)).toBe(403);
  const added = await add(' https://www.New.dev/some/page ');
  expect([added.status, await added.json()]).toEqual([
    201,
    { success: true, data: { host: 'new.dev', publicId: null, keepMonths: 24 } },
  ]);
  expect((await add('new.dev')).status).toBe(201);
  expect(await (await get('/v1/sites')).json()).toMatchObject({
    data: [{ host: 'example.com' }, { host: 'new.dev' }, { host: 'other.com' }],
  });
  expect(await hit({ path: '/' }, fromNew)).toBe(204);

  for (const bad of ['', 'nodots', 'a b.com', 'javascript:alert(1)', 5]) {
    expect((await add(bad)).status).toBe(400);
  }
  const forged = await add('evil.com', {
    ...session,
    'content-type': 'text/plain',
    origin: 'https://evil.com',
  });
  expect(forged.status).toBe(403);
  expect((await add('evil.com', {})).status).toBe(401);

  expect((await send('DELETE', '/v1/sites/new.dev')).status).toBe(204);
  expect(await hit({ path: '/' }, fromNew)).toBe(403);
  expect((await get('/v1/stats?site=new.dev')).status).toBe(404);

  await add('new.dev');
  expect(await (await get('/v1/stats?site=new.dev')).json()).toMatchObject({
    data: { current: { views: 0 } },
  });
});

test('events report visitors, totals and properties, and follow the filters', async () => {
  const phone = { ua: IPHONE, ip: '2.2.2.2' };
  await hit({ path: '/', referrer: 'https://google.com/' });
  await hit({ path: '/pricing' });
  await hit({ path: '/' }, phone);
  expect(await track({ name: 'signup', props: { plan: 'pro', seats: 3, trial: true } })).toBe(204);
  expect(await track({ name: 'signup', props: { plan: 'free' } })).toBe(204);
  expect(await track({ name: 'signup', props: { plan: 'free' } }, phone)).toBe(204);
  expect(await track({ name: 'a/b & c' }, phone)).toBe(204);

  const list = (path: string, query = '') =>
    read<unknown[]>(`/v1/events${path}?site=example.com&${query}`);
  const signup = (visitors: number, count: number) => ({
    name: 'signup',
    visitors,
    count,
    goal: false,
  });
  const other = { name: 'a/b & c', visitors: 1, count: 1, goal: false };

  expect(await list('')).toEqual([signup(2, 3), other]);
  expect(await list('', 'source=google.com')).toEqual([signup(1, 2)]);
  expect(await list('', 'source=google.com&path=/pricing')).toEqual([signup(1, 2)]);
  expect(await list('', 'source=')).toEqual([other, signup(1, 1)]);
  expect(await list('', 'device=Mobile')).toEqual([other, signup(1, 1)]);
  expect(await list('/signup/props')).toEqual([
    { key: 'plan', value: 'free', visitors: 2, count: 2 },
    { key: 'plan', value: 'pro', visitors: 1, count: 1 },
    { key: 'seats', value: '3', visitors: 1, count: 1 },
    { key: 'trial', value: 'true', visitors: 1, count: 1 },
  ]);
  expect(await list(`/${encodeURIComponent('a/b & c')}/props`)).toEqual([]);
  expect((await stats()).current.views).toBe(3);
});

test('refuses malformed events, unknown sites and bots', async () => {
  const many = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`k${i}`, i]));
  for (const bad of [
    {},
    { name: ' ' },
    { name: 'x', props: { a: {} } },
    { name: 'x', props: many },
  ]) {
    expect(await track(bad)).toBe(400);
  }
  expect(await track({ name: 'x' }, { origin: 'https://evil.com' })).toBe(403);
  expect(await track({ name: 'x' }, { ua: 'Googlebot/2.1' })).toBe(204);
  const res = await get('/v1/events?site=example.com');
  expect(await res.json()).toEqual({ success: true, data: [] });
});

test('a custom range covers whole UTC days and compares with the days before', async () => {
  const day = (n: number) => Date.UTC(2026, 1, n);
  await insert(day(1) - 1, 'before');
  await insert(day(2), 'a');
  await insert(day(4) - 1, 'b');
  await insert(day(4), 'after');
  const s = await stats('range=custom&from=2026-02-02&to=2026-02-03');
  expect([s.current.visitors, s.previous.visitors, s.series.length]).toEqual([2, 1, 48]);
  expect([s.series[0]?.visitors, s.series[47]?.visitors]).toEqual([1, 1]);

  const all = await stats('range=all');
  expect([all.current.visitors, all.previous.visitors]).toEqual([4, 0]);
  expect(all.series.reduce((sum, p) => sum + p.views, 0)).toBe(4);
});

test('breakdowns search, sort, page and follow the filters', async () => {
  const t = Date.now() - 10_000;
  const breakdown = (query: string) =>
    read<ResponseBreakdownDto>(`/v1/stats/breakdown?site=example.com&${query}`);
  const ads = { utm_source: 'ads', utm_campaign: 'spring' };
  await insert(t, 'a', '/', 'ads', { ...ads, city: 'Paris', country: 'FR' });
  await insert(t + 1, 'a', '/pricing', '', { city: 'Paris', country: 'FR' });
  await insert(t, 'b', '/pricing', '', { city: 'Paris' });
  await insert(t, 'c', '/pricing', '', { city: 'Austin' });

  const pages = await breakdown('by=path');
  expect(pages.total).toBe(2);
  expect(pages.rows[0]).toMatchObject({ name: '/pricing', visitors: 3, visits: 2, bounceRate: 1 });
  expect(names((await breakdown('by=path&search=PRIC')).rows)).toEqual(['/pricing']);
  expect(await breakdown('by=path&sort=name&limit=1&offset=1')).toMatchObject({
    total: 2,
    rows: [{ name: '/pricing' }],
  });

  const visits = async (by: string, query = '') =>
    (await breakdown(`by=${by}&sort=name&${query}`)).rows.map((r) => [r.name, r.visits]);
  expect(await visits('entry')).toEqual([
    ['/', 1],
    ['/pricing', 2],
  ]);
  expect(await visits('exit')).toEqual([['/pricing', 3]]);
  expect(await visits('path', 'entry=/')).toEqual([
    ['/', 1],
    ['/pricing', 0],
  ]);
  expect(await visits('utm_campaign')).toEqual([['spring', 1]]);
  expect(await visits('path', 'utm_campaign=spring&path=/pricing')).toEqual([['/pricing', 1]]);

  const cities = await breakdown('by=city');
  expect(cities.rows.map((r) => [r.name, r.country])).toEqual([
    ['Austin', 'US'],
    ['Paris', 'FR'],
    ['Paris', 'US'],
  ]);
  expect((await get('/v1/stats/breakdown?site=example.com&by=visitor')).status).toBe(400);
});

test('hits keep their campaign, referrer and system', async () => {
  await hit(
    { path: '/', referrer: 'https://news.site/x', utm_source: ' mail ', utm_medium: 'email' },
    { ua: IPHONE },
  );
  const [row] = await db.select().from(schema.hits);
  expect(row).toMatchObject({
    source: 'mail',
    referrer: 'news.site',
    utm_source: 'mail',
    utm_medium: 'email',
    utm_campaign: '',
    os: 'iOS',
  });
});

test('a made-up referrer cannot fill the database', async () => {
  await hit({ path: '/', referrer: `https://${'a'.repeat(5000)}.com/` });
  const [row] = await db.select().from(schema.hits);
  expect([row?.referrer.length, row?.source.length]).toEqual([253, 253]);
});

test('the sites list sums up the last 24 hours of each site', async () => {
  const now = Date.now();
  await insert(now - 1000, 'a');
  await insert(now - 900, 'a');
  await insert(now - 26 * Time.HOUR, 'b');
  const [example, other] = await read<Array<{ hours: number[] }>>('/v1/stats/sites');
  expect(example).toMatchObject({
    host: 'example.com',
    visitors: 1,
    previousVisitors: 1,
    lastHitAt: now - 900,
  });
  expect(example?.hours).toHaveLength(24);
  expect(example?.hours.slice(-2)).toContain(1);
  expect(other).toMatchObject({ host: 'other.com', visitors: 0, lastHitAt: null });
});

test('goals are marked, listed before they are reached, and counted over time', async () => {
  await track({ name: 'signup' });
  expect((await send('PUT', '/v1/sites/example.com/goals/signup')).status).toBe(204);
  expect((await send('PUT', '/v1/sites/example.com/goals/paid%2Fpro')).status).toBe(204);
  expect((await send('PUT', '/v1/sites/evil.com/goals/x')).status).toBe(404);
  expect(await read('/v1/events?site=example.com')).toEqual([
    { name: 'signup', visitors: 1, count: 1, goal: true },
    { name: 'paid/pro', visitors: 0, count: 0, goal: true },
  ]);
  const signup = await read<ResponseEventDetailDto>('/v1/events/signup?site=example.com');
  expect(signup).toMatchObject({ goal: true, unit: 'day', current: { visitors: 1, count: 1 } });
  expect(signup.series.map((p) => p.count)).toEqual([0, 0, 0, 0, 0, 0, 1]);
  expect((await send('DELETE', '/v1/sites/example.com/goals/paid%2Fpro')).status).toBe(204);
  expect(await read('/v1/events?site=example.com')).toHaveLength(1);
});

test('a public link serves stored snapshots of one site until it is turned off', async () => {
  await hit({ path: '/' });
  await track({ name: 'signup' });
  const share = async () => {
    expect((await send('PUT', '/v1/sites/example.com/public-link')).status).toBe(204);
    const [site] = await read<Array<{ publicId: string }>>('/v1/sites');
    return site?.publicId;
  };
  const id = await share();
  expect(await share()).toBe(id);

  const open = (query = '') => get(`/v1/public/${id}?${query}`, {});
  // Another site or a filter in the query is ignored.
  const first = await (await open('site=other.com&path=/none')).json();
  expect(first).toMatchObject({
    data: {
      host: 'example.com',
      stats: { current: { views: 1 } },
      events: [{ name: 'signup', visitors: 1 }],
    },
  });
  expect((await open('range=custom&from=2026-01-01&to=2026-01-02')).status).toBe(400);

  await hit({ path: '/' });
  expect(await (await open()).json()).toEqual(first);
  expect(await (await open('range=30d')).json()).toMatchObject({
    data: { stats: { current: { views: 2 } } },
  });
  await db.update(schema.snapshots).set({ freshUntil: 0 });
  expect(await (await open()).json()).toMatchObject({ data: { stats: { current: { views: 2 } } } });

  // While one request prepares the first snapshot, the others are told to come back.
  await db.update(schema.snapshots).set({ body: null });
  expect((await open()).status).toBe(503);

  expect((await get('/v1/stats?site=example.com', {})).status).toBe(401);
  expect((await send('PUT', '/v1/sites/example.com/public-link', undefined, {})).status).toBe(401);
  expect((await send('DELETE', '/v1/sites/example.com/public-link')).status).toBe(204);
  expect((await open()).status).toBe(404);
  expect(await share()).not.toBe(id);
});

test('rate limits count an IPv6 network as one', () => {
  expect(networkOf('1.2.3.4')).toBe('1.2.3.4');
  expect(networkOf('2001:db8:1:2:a:b:c:d')).toBe('2001:db8:1:2');
  expect(networkOf('2001:db8::a:b:c:d')).toBe('2001:db8:0:0');
  expect(networkOf('2001:db8::1')).toBe('2001:db8:0:0');
});

test('deleting data clears one site and leaves the others', async () => {
  await hit({ path: '/' });
  await track({ name: 'signup' });
  await hit({ path: '/' }, { origin: 'https://other.com' });
  expect((await send('DELETE', '/v1/sites/example.com/data', undefined, {})).status).toBe(401);
  expect((await send('DELETE', '/v1/sites/example.com/data')).status).toBe(204);
  expect((await stats()).current.views).toBe(0);
  expect(await db.select().from(schema.events)).toHaveLength(0);
  expect(await db.select().from(schema.hits)).toHaveLength(1);
});

test('the previous period lines up with the current one', async () => {
  const day = (n: number) => Date.UTC(2026, 1, n);
  await insert(day(10), 'a');
  await insert(day(12), 'b');
  await insert(day(7), 'c');
  const s = await stats('range=custom&from=2026-02-10&to=2026-02-13');
  expect(s.series.map((p) => p.visitors)).toEqual([1, 0, 1, 0]);
  expect(s.previousSeries?.map((p) => p.visitors)).toEqual([0, 1, 0, 0]);
  expect((await stats('range=all')).previousSeries).toBeNull();
});

test('long ranges count by calendar month', async () => {
  const now = new Date();
  const month = (back: number) => Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1);
  await insert(month(0), 'a');
  await insert(month(11), 'b');
  await insert(month(23), 'c');
  await insert(month(24), 'too old');
  const s = await stats('range=12mo');
  expect([s.unit, s.series[0]?.ts, s.series[11]?.ts]).toEqual(['month', month(11), month(0)]);
  expect(s.series.map((p) => p.visitors)).toEqual([1, ...Array(10).fill(0), 1]);
  expect(s.previousSeries?.map((p) => p.visitors)).toEqual([1, ...Array(11).fill(0)]);
});

test('an event filter keeps the visitors who sent the event', async () => {
  await hit({ path: '/pricing' });
  await track({ name: 'signup' });
  await hit({ path: '/' }, { ua: IPHONE, ip: '2.2.2.2' });
  const filtered = await stats('event=signup');
  expect([filtered.current.visitors, names(filtered.top.path)]).toEqual([1, ['/pricing']]);
  expect((await stats('event=none')).current.visitors).toBe(0);
  expect(await read('/v1/events?site=example.com&event=signup')).toHaveLength(1);
});

test('the export has a row per day, page, source, country and device, and no formulas', async () => {
  const t = Date.UTC(2026, 1, 3);
  await insert(t, 'a', '/a"b', '=1+1');
  await insert(t + 1, 'b', '/a"b', '=1+1');
  const path = '/v1/stats/export?site=example.com&range=all';
  const res = await get(path);
  expect(res.headers.get('content-disposition')).toBe('attachment; filename="example.com-all.csv"');
  expect(await res.text()).toBe(
    '"day","path","source","country","device","visitors","views"\r\n' +
      `"2026-02-03","/a""b","'=1+1","US","Desktop","2","2"\r\n`,
  );
  expect((await get(path, {})).status).toBe(401);
});

test('stored days give the same numbers as the raw hits', async () => {
  const today = Math.floor(Date.now() / Time.DAY) * Time.DAY;
  const cities = ['Paris', 'Austin'];
  for (let i = 0; i < 160; i++) {
    const day = today - (i % 16) * Time.DAY;
    const ts = i % 16 === 0 ? Date.now() - 1000 - i : day + i * 8 * Time.MINUTE;
    await insert(ts, `${day}-${i % 5}`, `/${i % 7}`, ['', 'ads', 'google.com'][i % 3], {
      utm_source: i % 3 === 1 ? 'ads' : '',
      city: cities[i % 2],
      country: i % 4 ? 'US' : 'FR',
    });
  }
  // A filter that everyone passes makes the API read the raw hits.
  const everyone = 'browser=Chrome';
  for (const range of ['7d', '30d', '12mo', 'all']) {
    expect(await stats(`range=${range}`)).toEqual(await stats(`range=${range}&${everyone}`));
  }
  for (const by of ['path', 'entry', 'exit', 'source', 'utm_source', 'city', 'device']) {
    const path = `/v1/stats/breakdown?site=example.com&range=7d&by=${by}`;
    const rows = await read<ResponseBreakdownDto>(path);
    expect(rows.total).toBeGreaterThan(0);
    expect(rows).toEqual(await read(`${path}&${everyone}`));
  }
  const stored = await db.select().from(schema.daily);
  expect(new Set(stored.map((row) => row.day)).size).toBe(15);
});

test('days start at midnight in the chosen timezone, also when the clocks change', async () => {
  const choose = (timezone: string) => send('PUT', '/v1/settings/timezone', { timezone });
  const views = async (query: string) => (await stats(query)).series.map((p) => p.views);

  expect((await choose('Mars/Base')).status).toBe(400);
  expect((await send('PUT', '/v1/settings/timezone', { timezone: 'UTC' }, {})).status).toBe(401);

  // New York moved its clocks forward on 8 March 2026, so that day starts at 5:00 UTC, the next at 4:00.
  const midnight = [Date.UTC(2026, 2, 8, 5), Date.UTC(2026, 2, 9, 4)] as const;
  await insert(midnight[0] - 1, 'a');
  await insert(midnight[0], 'b');
  await insert(midnight[1] - 1, 'c');
  await insert(midnight[1], 'd');
  const march = 'range=custom&from=2026-03-07&to=2026-03-10';
  expect(await views(march)).toEqual([0, 2, 2, 0]);

  expect((await choose('America/New_York')).status).toBe(204);
  expect(await read('/v1/settings')).toEqual({ timezone: 'America/New_York' });
  expect(await views(march)).toEqual([1, 2, 1, 0]);
  expect(await views(`${march}&browser=Chrome`)).toEqual([1, 2, 1, 0]);
  const [first] = (await stats(march)).series;
  expect(first?.ts).toBe(Date.UTC(2026, 2, 7));
  const csv = await (await get(`/v1/stats/export?site=example.com&${march}`)).text();
  expect(csv.match(/2026-03-\d\d/g)).toEqual(['2026-03-07', '2026-03-08', '2026-03-09']);
});

test('the scheduled run stores finished days, but not today', async () => {
  const today = Math.floor(Date.now() / Time.DAY) * Time.DAY;
  await insert(today - Time.DAY, 'a');
  await insert(today, 'b');
  await app.statsService.rollUp();
  await app.statsService.rollUp();
  const stored = await db.select().from(schema.daily);
  expect(stored.filter((row) => row.dim === 'total')).toMatchObject([
    { day: today - Time.DAY, visitors: 1, views: 1 },
  ]);
});

test('the scheduled run deletes the salts of past days, but not the one of today', async () => {
  const today = Math.floor(Date.now() / Time.DAY);
  await db.delete(schema.salts);
  await db.insert(schema.salts).values([
    { day: today - 1, salt: 'old' },
    { day: today, salt: 'new' },
  ]);
  await app.visitorsService.forgetOldSalts();
  expect(await db.select().from(schema.salts)).toEqual([{ day: today, salt: 'new' }]);
});

test('visits are deleted after 24 months, unless the site keeps them longer or shorter', async () => {
  const keep = (host: string, months: unknown, headers = session) =>
    send('PUT', `/v1/sites/${host}/retention`, { months }, headers);
  expect((await keep('other.com', null)).status).toBe(204);
  expect((await keep('example.com', 13)).status).toBe(400);
  expect((await keep('unknown.dev', 12)).status).toBe(404);
  expect((await keep('example.com', 12, {})).status).toBe(401);

  await send('PUT', '/v1/settings/timezone', { timezone: 'Asia/Tokyo' });
  const wall = new Date(Date.now() + 9 * Time.HOUR);
  // Midnight in Tokyo at the start of the oldest day that is kept.
  const oldest = (months: number) =>
    Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth() - months, wall.getUTCDate() + 1) -
    9 * Time.HOUR;
  const event = { site: 'example.com', visitor: 'a', name: 'signup', props: {} };
  await insert(oldest(24) - 1, 'a');
  await insert(oldest(24), 'b');
  await insert(oldest(12), 'c');
  await insert(5, 'd', '/', '', { site: 'other.com' });
  await db.insert(schema.events).values([
    { ...event, ts: oldest(24) - 1 },
    { ...event, ts: oldest(24) },
  ]);

  const kept = async () =>
    names((await db.select().from(schema.hits)).map((r) => ({ name: r.visitor })));
  await app.sitesService.removeExpired();
  expect(await kept()).toEqual(['b', 'c', 'd']);
  expect(await db.select().from(schema.events)).toHaveLength(1);

  expect((await keep('example.com', 12)).status).toBe(204);
  await app.sitesService.removeExpired();
  expect(await kept()).toEqual(['c', 'd']);
});

test('a long backlog is deleted in steps, and its totals only once its visits are gone', async () => {
  await env.DB.prepare(
    `INSERT INTO hits (site, ts, visitor, path, source, country, browser, device)
     WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 2100)
     SELECT 'example.com', i, 'v', '/', '', 'US', 'Chrome', 'Desktop' FROM n`,
  ).run();
  const run = async () => {
    await app.sitesService.removeExpired();
    await app.statsService.rollUp();
    return [await db.$count(schema.hits), (await db.$count(schema.daily)) > 0];
  };
  await app.statsService.rollUp();
  expect(await run()).toEqual([100, true]);
  expect(await run()).toEqual([0, false]);
  expect(await run()).toEqual([0, false]);
});

test('online counts the visitors of the last 5 minutes', async () => {
  await insert(Date.now() - 6 * Time.MINUTE, 'gone');
  await insert(Date.now() - 4 * Time.MINUTE, 'here');
  await insert(Date.now(), 'here');
  expect(await read('/v1/stats/online?site=example.com')).toEqual({ visitors: 1 });
});

test('the last visit is null until one arrives', async () => {
  const last = () => read('/v1/stats/last-visit?site=example.com');
  expect(await last()).toEqual({ lastHitAt: null });
  await insert(5, 'a');
  expect(await last()).toEqual({ lastHitAt: 5 });
});

test('a site id decides the site, so a tag also records from localhost', async () => {
  const local = { origin: 'http://localhost:5173' };
  const siteId = 'https://www.example.com/';
  expect(await hit({ siteId, path: '/', referrer: 'http://localhost:5173/a' }, local)).toBe(204);
  expect(await track({ siteId, name: 'signup' }, local)).toBe(204);
  expect(await hit({ siteId: 'unknown.dev', path: '/' }, local)).toBe(403);
  const [row] = await db.select().from(schema.hits);
  expect(row).toMatchObject({ site: 'example.com', referrer: '', source: '' });
  expect(await db.select().from(schema.events)).toMatchObject([{ site: 'example.com' }]);
});
