import { Time } from '@onekind/peekaboo-shared';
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
const CAMPAIGNS = ['spring-launch', 'weekly-digest', 'black-friday'];
const PLACES = [
  ['US', 'California', 'San Francisco'],
  ['IN', 'Karnataka', 'Bengaluru'],
  ['DE', 'Berlin', 'Berlin'],
  ['GB', 'England', 'London'],
  ['BR', 'São Paulo', 'São Paulo'],
  ['US', 'New York', 'New York'],
  ['FR', 'Île-de-France', 'Paris'],
  ['US', 'Texas', 'Paris'],
  ['JP', 'Tokyo', 'Tokyo'],
  ['', '', ''],
];
const BROWSERS = ['Chrome', 'Safari', 'Firefox', 'Edge'];
const SYSTEMS = [
  ['macOS', 'Desktop'],
  ['iOS', 'Mobile'],
  ['Windows', 'Desktop'],
  ['Android', 'Mobile'],
  ['Linux', 'Desktop'],
  ['iOS', 'Tablet'],
];

// Earlier entries are picked more often.
const pick = <T>(items: T[]): T => items[Math.floor(Math.random() ** 1.7 * items.length)]!;

const { env, dispose } = await getPlatformProxy<Bindings>();
const insert = env.DB.prepare(
  `INSERT OR IGNORE INTO hits (site, ts, visitor, browser, country, region, city, os, device,
     path, source, referrer, utm_source, utm_medium, utm_campaign)
   VALUES ('localhost', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertEvent = env.DB.prepare(
  `INSERT OR IGNORE INTO events (site, ts, visitor, name, props) VALUES ('localhost', ?, ?, ?, ?)`,
);
const now = Date.now();
const hits = [];
const events = [];

for (let i = 0; i < VISITS; i++) {
  let ts = Math.floor(now - Math.random() ** 1.3 * 90 * Time.DAY);
  const visitor = `seed-${Math.floor(ts / Time.DAY)}-${Math.floor(Math.random() * 200)}`;
  const who = [pick(BROWSERS), ...pick(PLACES), ...pick(SYSTEMS)];
  const source = pick(SOURCES);
  let arrival =
    source === 'newsletter'
      ? [source, '', source, 'email', pick(CAMPAIGNS)]
      : [source, source, '', '', ''];
  do {
    hits.push(insert.bind(ts, visitor, ...who, pick(PAGES), ...arrival));
    arrival = ['', '', '', '', ''];
    ts += Math.floor(Math.random() * 3 * Time.MINUTE) + Time.SECOND;
  } while (Math.random() < 0.55 && ts < now);
  if (Math.random() < 0.08 && ts < now) {
    const props = JSON.stringify({ plan: pick(['free', 'pro', 'team']) });
    events.push(insertEvent.bind(ts, visitor, 'signup', props));
  }
  if (Math.random() < 0.15 && ts < now) {
    events.push(insertEvent.bind(ts, visitor, 'newsletter', '{}'));
  }
}

await env.DB.batch([
  env.DB.prepare("INSERT OR IGNORE INTO sites (host) VALUES ('localhost')"),
  env.DB.prepare("DELETE FROM hits WHERE visitor LIKE 'seed-%'"),
  env.DB.prepare("DELETE FROM events WHERE visitor LIKE 'seed-%'"),
  env.DB.prepare("DELETE FROM daily WHERE site = 'localhost'"),
]);
const rows = [...hits, ...events];
for (let i = 0; i < rows.length; i += 500) await env.DB.batch(rows.slice(i, i + 500));
await dispose();
console.log(`Seeded ${hits.length} pageviews and ${events.length} events for localhost`);
