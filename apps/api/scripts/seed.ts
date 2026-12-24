import { Time } from '@peekaboo/shared';
import { getPlatformProxy } from 'wrangler';
import type { Bindings } from '../src/internal/http/index.ts';

const VISITS = 4000;
const PAGES = [
  '/',
  '/pricing',
  '/blog/hello-world',
  '/docs/getting-started',
  '/about',
  '/blog/why-we-moved-our-analytics-to-the-edge-and-what-we-learned',
  '/changelog',
];
const SOURCES = ['', 'google.com', 'news.ycombinator.com', 'github.com', 'newsletter', 'bing.com'];
const COUNTRIES = ['US', 'IN', 'DE', 'GB', 'BR', 'FR', 'JP', ''];
const BROWSERS = ['Chrome', 'Safari', 'Firefox', 'Edge'];
const DEVICES = ['Desktop', 'Mobile', 'Tablet'];

// Earlier entries are picked more often.
const pick = (items: string[]) => items[Math.floor(Math.random() ** 1.7 * items.length)] ?? '';

const { env, dispose } = await getPlatformProxy<Bindings>();
const insert = env.DB.prepare(
  `INSERT OR IGNORE INTO hits (site, ts, visitor, path, source, country, browser, device)
   VALUES ('localhost', ?, ?, ?, ?, ?, ?, ?)`,
);
const now = Date.now();
const hits = [];

for (let i = 0; i < VISITS; i++) {
  let ts = Math.floor(now - Math.random() ** 1.3 * 90 * Time.DAY);
  const visitor = `seed-${Math.floor(ts / Time.DAY)}-${Math.floor(Math.random() * 200)}`;
  const who = [pick(COUNTRIES), pick(BROWSERS), pick(DEVICES)];
  let source = pick(SOURCES);
  do {
    hits.push(insert.bind(ts, visitor, pick(PAGES), source, ...who));
    source = '';
    ts += Math.floor(Math.random() * 3 * Time.MINUTE) + Time.SECOND;
  } while (Math.random() < 0.55 && ts < now);
}

await env.DB.batch([
  env.DB.prepare("INSERT OR IGNORE INTO sites (host) VALUES ('localhost')"),
  env.DB.prepare("DELETE FROM hits WHERE visitor LIKE 'seed-%'"),
]);
for (let i = 0; i < hits.length; i += 500) await env.DB.batch(hits.slice(i, i + 500));
await dispose();
console.log(`Seeded ${hits.length} pageviews for localhost`);
