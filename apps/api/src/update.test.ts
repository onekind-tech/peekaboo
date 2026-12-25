import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { afterAll, expect, test } from 'vitest';
import { getPlatformProxy } from 'wrangler';
import { bootstrap } from './bootstrap.ts';
import type { Bindings } from './internal/http/index.ts';
import { buildServer } from './server.ts';

const MIGRATIONS = new URL('../../../packages/db/migrations/', import.meta.url);
const files = readdirSync(MIGRATIONS)
  .filter((file) => file.endsWith('.sql'))
  .sort();
const sqlOf = (file: string) => readFileSync(new URL(file, MIGRATIONS), 'utf8');
const RELEASED = files.slice(0, 5);

const proxy = await getPlatformProxy<Bindings>({
  configPath: new URL('../wrangler.jsonc', import.meta.url).pathname,
  persist: false,
});
const allow = { limit: async () => ({ success: true }) };
const env = { ...proxy.env, LOGIN_LIMIT: allow, PUBLIC_LIMIT: allow, DASH_PASSWORD: 'secret' };
const server = buildServer(bootstrap(env));
afterAll(() => proxy.dispose());

async function migrate(names: string[]) {
  for (const statement of names.flatMap((name) => sqlOf(name).split('--> statement-breakpoint'))) {
    await env.DB.prepare(statement).run();
  }
}

test('released migrations never change, because installed databases do not run them again', () => {
  const hash = createHash('sha256').update(RELEASED.map(sqlOf).join('')).digest('hex');
  expect(hash).toBe('aa6c215fd3d077f86f388fa9d63865d73a40707a2ed41d9673b509c8c3400447');
});

test('an update from 0.1.0 keeps every number', async () => {
  await migrate(RELEASED);
  const data = readFileSync(new URL('fixtures/0.1.0.sql', import.meta.url), 'utf8');
  for (const statement of data.split(/;\n/).filter(Boolean)) await env.DB.prepare(statement).run();
  await migrate(files.slice(RELEASED.length));

  const signedIn = await server.request(
    '/v1/session',
    {
      method: 'POST',
      body: JSON.stringify({ password: 'secret' }),
      headers: { 'content-type': 'application/json' },
    },
    env,
  );
  const cookie = signedIn.headers.get('set-cookie')?.split(';')[0] ?? '';
  const read = async (path: string) => {
    const res = await server.request(path, { headers: { cookie } }, env);
    return ((await res.json()) as { data: unknown }).data;
  };

  const march = 'site=example.com&range=custom&from=2026-03-10&to=2026-03-12';
  // With a filter the numbers come from the raw hits, without one from the stored days.
  for (const query of [march, `${march}&country=US`]) {
    const all = query === march;
    expect(await read(`/v1/stats?${query}`)).toMatchObject({
      current: { views: all ? 6 : 5, visitors: all ? 4 : 3, visits: all ? 4 : 3 },
      series: [{ views: all ? 3 : 2 }, { views: 1 }, { views: 2 }],
    });
  }
  expect(await read(`/v1/stats/breakdown?${march}&by=source`)).toMatchObject({ total: 3 });
  expect(await read(`/v1/events?${march}`)).toEqual([
    { name: 'signup', visitors: 2, count: 2, goal: true },
  ]);
  expect(await read('/v1/settings')).toEqual({ timezone: 'UTC' });
  expect(await read('/v1/sites')).toEqual([
    { host: 'example.com', publicId: 'public-1', keepMonths: 24 },
  ]);
});
