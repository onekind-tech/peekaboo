import { createDatabase, schema } from '@peekaboo/db';
import { Time } from '@peekaboo/shared';
import { readdirSync, readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { bootstrap } from './bootstrap.ts';
import type { Bindings } from './internal/http/index.ts';
import { buildServer } from './server.ts';
import type { ResponseStatsDto } from './shared/dto/stats.dto.ts';

const CHROME = 'Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/140.0 Safari/537.36';
const IPHONE = 'Mozilla/5.0 (iPhone) AppleWebKit/605 Version/18.0 Mobile/15E148 Safari/604.1';
const PASSWORD = 'päss:word';
const MIGRATIONS = new URL('../../../packages/db/migrations/', import.meta.url).pathname;

const proxy = await getPlatformProxy<Bindings>({
  configPath: new URL('../wrangler.jsonc', import.meta.url).pathname,
  persist: false,
});
const env: Bindings = { ...proxy.env, DASH_PASSWORD: PASSWORD };
const db = createDatabase(env.DB);
const server = buildServer(bootstrap(env));

const login = (password: string) => ({
  authorization: `Basic ${Buffer.from(`me:${password}`).toString('base64')}`,
});
const get = (path: string, headers: Record<string, string> = login(PASSWORD), bindings = env) =>
  server.request(path, { headers }, bindings);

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

const insert = (ts: number, visitor: string, path = '/', source = '') =>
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
    });

const names = (rows: Array<{ name: string }>) => rows.map((row) => row.name).sort();

beforeAll(async () => {
  for (const file of readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith('.sql'))
    .sort()) {
    const statements = readFileSync(MIGRATIONS + file, 'utf8').split('--> statement-breakpoint');
    for (const statement of statements) await env.DB.prepare(statement).run();
  }
});
beforeEach(async () => {
  await db.delete(schema.events);
  await db.delete(schema.hits);
  await db.delete(schema.sites);
  await db.insert(schema.sites).values([{ host: 'example.com' }, { host: 'other.com' }]);
});
afterAll(() => proxy.dispose());

test('records hits and reports them for every range', async () => {
  expect(await hit({ path: '/', source: 'https://www.google.com/search?q=x' })).toBe(204);
  expect(await hit({ path: '/about', source: 'https://example.com/' })).toBe(204);
  expect(await hit({ path: '/', source: 'newsletter' }, { ua: IPHONE, ip: '2.2.2.2' })).toBe(204);
  expect(await hit({ path: '/' }, { origin: 'https://other.com' })).toBe(204);

  for (const [days, buckets] of [
    [1, 24],
    [7, 7],
    [30, 30],
    [90, 90],
  ]) {
    const s = await stats(`days=${days}`);
    expect([s.online, s.current.views, s.current.visitors]).toEqual([2, 3, 2]);
    expect(s.series).toHaveLength(buckets!);
    expect(s.series.reduce((sum, p) => sum + p.views, 0)).toBe(3);
    expect(s.top.path[0]).toEqual({ name: '/', views: 2, visitors: 2 });
    expect(names(s.top.source)).toEqual(['google.com', 'newsletter']);
    expect(names(s.top.device)).toEqual(['Desktop', 'Mobile']);
    expect(names(s.top.browser)).toEqual(['Chrome', 'Safari']);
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

test('the dashboard needs its password, and stays shut until one is set', async () => {
  for (const path of [
    '/',
    '/v1/stats?site=example.com',
    '/v1/sites',
    '/v1/events?site=example.com',
  ]) {
    const res = await get(path, {});
    expect(res.status).toBe(401);
    expect(res.headers.get('www-authenticate')).toContain('Basic');
  }
  expect((await get('/v1/sites', login('wrong'))).status).toBe(401);
  expect((await get('/v1/sites', login(''), { ...env, DASH_PASSWORD: undefined })).status).toBe(
    401,
  );
  expect((await get('/v1/sites', login(''), { ...env, DASH_PASSWORD: '' })).status).toBe(401);
  expect((await get('/v1/sites')).status).toBe(200);
});

test('stats need a known site and range', async () => {
  expect((await get('/v1/stats?site=evil.com')).status).toBe(404);
  expect((await get('/v1/stats')).status).toBe(400);
  expect((await get('/v1/stats?site=example.com&days=5000')).status).toBe(400);
});

test('a visit ends after 30 idle minutes', async () => {
  const t = Math.floor(Date.now() / Time.DAY) * Time.DAY - 9 * Time.DAY;
  await insert(t, 'a', '/', 'google.com');
  await insert(t + 10 * Time.MINUTE, 'a', '/pricing');
  await insert(t + 60 * Time.MINUTE, 'a');
  await insert(t, 'b');

  const { previous, current } = await stats('days=7');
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

test('sites are added and removed from the dashboard', async () => {
  const add = (host: unknown, headers: Record<string, string> = {}) =>
    server.request(
      '/v1/sites',
      {
        method: 'POST',
        body: JSON.stringify({ host }),
        headers: { 'content-type': 'application/json', ...login(PASSWORD), ...headers },
      },
      env,
    );
  const fromNew = { origin: 'https://new.dev' };

  expect(await hit({ path: '/' }, fromNew)).toBe(403);
  const added = await add(' https://www.New.dev/some/page ');
  expect([added.status, await added.json()]).toEqual([
    201,
    { success: true, data: { host: 'new.dev' } },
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
    'content-type': 'text/plain',
    origin: 'https://evil.com',
  });
  expect(forged.status).toBe(403);
  expect((await add('evil.com', { authorization: '' })).status).toBe(401);

  const init = { method: 'DELETE', headers: login(PASSWORD) };
  expect((await server.request('/v1/sites/new.dev', init, env)).status).toBe(204);
  expect(await hit({ path: '/' }, fromNew)).toBe(403);
  expect((await get('/v1/stats?site=new.dev')).status).toBe(404);

  await add('new.dev');
  expect(await (await get('/v1/stats?site=new.dev')).json()).toMatchObject({
    data: { current: { views: 1 } },
  });
});

test('events report visitors, totals and properties, and follow the filters', async () => {
  const phone = { ua: IPHONE, ip: '2.2.2.2' };
  await hit({ path: '/', source: 'https://google.com/' });
  await hit({ path: '/pricing' });
  await hit({ path: '/' }, phone);
  expect(await track({ name: 'signup', props: { plan: 'pro', seats: 3, trial: true } })).toBe(204);
  expect(await track({ name: 'signup', props: { plan: 'free' } })).toBe(204);
  expect(await track({ name: 'signup', props: { plan: 'free' } }, phone)).toBe(204);
  expect(await track({ name: 'a/b & c' }, phone)).toBe(204);

  const read = async (path: string, query = '') => {
    const res = await get(`/v1/events${path}?site=example.com&${query}`);
    return ((await res.json()) as { data: unknown }).data;
  };
  const signup = (visitors: number, count: number) => ({ name: 'signup', visitors, count });
  const other = { name: 'a/b & c', visitors: 1, count: 1 };

  expect(await read('')).toEqual([signup(2, 3), other]);
  expect(await read('', 'source=google.com')).toEqual([signup(1, 2)]);
  expect(await read('', 'source=google.com&path=/pricing')).toEqual([signup(1, 2)]);
  expect(await read('', 'source=')).toEqual([other, signup(1, 1)]);
  expect(await read('', 'device=Mobile')).toEqual([other, signup(1, 1)]);
  expect(await read('/signup/props')).toEqual([
    { key: 'plan', value: 'free', visitors: 2, count: 2 },
    { key: 'plan', value: 'pro', visitors: 1, count: 1 },
    { key: 'seats', value: '3', visitors: 1, count: 1 },
    { key: 'trial', value: 'true', visitors: 1, count: 1 },
  ]);
  expect(await read(`/${encodeURIComponent('a/b & c')}/props`)).toEqual([]);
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
