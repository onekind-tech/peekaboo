// Fills the local database with 90 days of made-up traffic for "localhost": npm run seed
import { getPlatformProxy } from "wrangler";
import type { Env } from "../worker/index.ts";

const DAY = 24 * 3600e3;
const VISITS = 4000;
// Earlier entries are picked more often.
const pick = <T>(items: T[]) => items[Math.floor(Math.random() ** 1.7 * items.length)];
const PAGES = ["/", "/pricing", "/blog/hello-world", "/docs/getting-started", "/about", "/blog/why-we-moved-our-analytics-to-the-edge-and-what-we-learned", "/changelog"];
const SOURCES = ["", "google.com", "news.ycombinator.com", "github.com", "newsletter", "duckduckgo.com"];
const COUNTRIES = ["US", "IN", "DE", "GB", "BR", "FR", "JP", ""];
const BROWSERS = ["Chrome", "Safari", "Firefox", "Edge"];
const DEVICES = ["Desktop", "Mobile", "Tablet"];

const { env, dispose } = await getPlatformProxy<Env>();
const insert = env.DB.prepare("INSERT OR IGNORE INTO hits VALUES ('localhost', ?, ?, ?, ?, ?, ?, ?)");
const statements = [
  env.DB.prepare("INSERT OR IGNORE INTO sites VALUES ('localhost')"),
  env.DB.prepare("DELETE FROM hits WHERE visitor LIKE 'seed-%'"),
];
const now = Date.now();

for (let i = 0; i < VISITS; i++) {
  let ts = Math.floor(now - Math.random() ** 1.3 * 90 * DAY);
  const visitor = "seed-" + Math.floor(ts / DAY) + "-" + Math.floor(Math.random() * 200);
  const who = [pick(COUNTRIES), pick(BROWSERS), pick(DEVICES)];
  let source = pick(SOURCES);
  do {
    statements.push(insert.bind(ts, visitor, pick(PAGES), source, ...who));
    source = "";
    ts += Math.floor(Math.random() * 3 * 60e3) + 1000;
  } while (Math.random() < 0.55 && ts < now);
}
for (let i = 0; i < statements.length; i += 500) await env.DB.batch(statements.slice(i, i + 500));
await dispose();
console.log(`Seeded ${statements.length - 2} pageviews`);
