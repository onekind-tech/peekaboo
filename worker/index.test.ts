// Runs the real Worker app against a throwaway local D1: npm test
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, beforeEach, test } from "node:test";
import { getPlatformProxy } from "wrangler";
import type { Stats } from "../lib/stats.ts";
import app, { type Env } from "./index.ts";

const CHROME = "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 Chrome/140.0 Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone) AppleWebKit/605 Version/18.0 Mobile/15E148 Safari/604.1";
const MINUTE = 60e3;
const DAY = 24 * 60 * MINUTE;

const proxy = await getPlatformProxy<Env>({ persist: false });
const env: Env = { ...proxy.env, DASH_PASSWORD: "päss:word" };

const hit = async (body: unknown, { origin = "https://www.example.com", ua = CHROME, ip = "1.1.1.1" } = {}) => {
  const res = await app.request("/api/hit", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { Origin: origin, "User-Agent": ua, "CF-Connecting-IP": ip },
  }, env);
  await new Promise((r) => setTimeout(r, 2)); // distinct timestamps
  return res.status;
};
const get = (path: string, password = "päss:word", bindings = env) =>
  app.request(path, {
    headers: { Authorization: "Basic " + Buffer.from("me:" + password).toString("base64") },
  }, bindings);
const stats = async (query = "") => (await (await get("/api/stats?" + query)).json()) as Stats;
const names = (rows: { name: string }[]) => rows.map((r) => r.name).sort();
const insert = (ts: number, visitor: string, path = "/", source = "") =>
  env.DB.prepare("INSERT INTO hits VALUES ('example.com', ?, ?, ?, ?, 'US', 'Chrome', 'Desktop')")
    .bind(ts, visitor, path, source).run();

before(async () => {
  const sql = readdirSync("migrations").sort()
    .map((f) => readFileSync("migrations/" + f, "utf8")).join("\n").replace(/^--.*$/gm, "");
  await env.DB.batch(sql.split(";").filter((s) => s.trim()).map((s) => env.DB.prepare(s)));
});
beforeEach(() => env.DB.batch([
  env.DB.prepare("DELETE FROM hits"),
  env.DB.prepare("DELETE FROM sites"),
  env.DB.prepare("INSERT INTO sites VALUES ('example.com'), ('other.com')"),
]));
after(() => proxy.dispose());

test("records hits and reports them for every range", async () => {
  assert.equal(await hit({ path: "/", source: "https://www.google.com/search?q=x" }), 204);
  assert.equal(await hit({ path: "/about", source: "https://example.com/" }), 204);
  assert.equal(await hit({ path: "/", source: "newsletter" }, { ua: IPHONE, ip: "2.2.2.2" }), 204);
  assert.equal(await hit({ path: "/" }, { origin: "https://other.com" }), 204);

  for (const [days, buckets] of [[1, 24], [7, 7], [30, 30], [90, 90]]) {
    const s = await stats("days=" + days);
    assert.deepEqual([s.site, s.live, s.current.views, s.current.visitors], ["example.com", 2, 3, 2]);
    assert.equal(s.series.length, buckets);
    assert.equal(s.series.reduce((n, p) => n + p.views, 0), 3);
    assert.deepEqual(s.top.path[0], { name: "/", views: 2, visitors: 2 });
    assert.deepEqual(names(s.top.source), ["google.com", "newsletter"]);
    assert.deepEqual(names(s.top.device), ["Desktop", "Mobile"]);
    assert.deepEqual(names(s.top.browser), ["Chrome", "Safari"]);
  }
});

test("rejects unknown sites, bad bodies and bots", async () => {
  assert.equal(await hit({ path: "/" }, { origin: "https://evil.com" }), 403);
  assert.equal(await hit({ path: 5 }), 400);
  assert.equal(await hit(null), 400);
  assert.equal(await hit({ path: "/" + "x".repeat(9000) }), 413);
  assert.equal(await hit({ path: "/" }, { ua: "Googlebot/2.1" }), 204); // accepted, not stored
  assert.equal((await stats()).current.views, 0);
});

test("dashboard needs the password and fails closed without one", async () => {
  assert.equal((await app.request("/api/stats", {}, env)).status, 401);
  assert.equal((await app.request("/", {}, env)).status, 401);
  assert.equal((await get("/api/stats", "wrong")).status, 401);
  assert.equal((await get("/api/stats", "", { ...env, DASH_PASSWORD: undefined })).status, 401);
  assert.equal((await get("/api/stats", "", { ...env, DASH_PASSWORD: "" })).status, 401);
  assert.equal((await get("/api/stats?site=evil.com")).status, 400);
  assert.equal((await get("/api/stats?days=5000")).status, 400);
});

test("splits visits after 30 idle minutes, and computes bounce rate and duration", async () => {
  // Inside the previous period, so the numbers do not depend on the time of day.
  const t = Math.floor(Date.now() / DAY) * DAY - 9 * DAY;
  await insert(t, "a", "/", "google.com");
  await insert(t + 10 * MINUTE, "a", "/pricing");
  await insert(t + 60 * MINUTE, "a", "/"); // second visit, bounced
  await insert(t, "b", "/"); // bounced
  const { previous, current } = await stats("days=7");
  assert.deepEqual(previous, {
    visitors: 2, views: 4, visits: 3, bounceRate: 2 / 3, duration: (10 * MINUTE) / 3,
  });
  assert.equal(current.views, 0);
});

test("filters by source keep the whole visit, filters by page keep the page", async () => {
  const t = Date.now() - 1000;
  await insert(t, "a", "/", "google.com");
  await insert(t + 1, "a", "/pricing");
  await insert(t, "b", "/");

  const bySource = await stats("source=google.com");
  assert.deepEqual([bySource.current.visitors, bySource.current.views], [1, 2]);
  assert.deepEqual(names(bySource.top.path), ["/", "/pricing"]);

  const byPage = await stats("path=/pricing");
  assert.deepEqual([byPage.current.views, byPage.current.bounceRate], [1, 0]);
  assert.deepEqual(names(byPage.top.source), ["google.com"]);

  assert.equal((await stats("source=")).current.visitors, 1); // direct traffic
  assert.equal((await stats("path=" + encodeURIComponent("' OR 1=1 --"))).current.views, 0);
});

test("sites can be added and removed from the dashboard", async () => {
  const headers = { Authorization: "Basic " + Buffer.from("me:päss:word").toString("base64") };
  const add = (site: unknown, extra: Record<string, string> = { "Content-Type": "application/json" }) =>
    app.request("/api/sites", { method: "POST", body: JSON.stringify({ site }), headers: { ...headers, ...extra } }, env);
  const remove = (site: string) => app.request("/api/sites/" + site, { method: "DELETE", headers }, env);

  assert.equal(await hit({ path: "/" }, { origin: "https://new.dev" }), 403);
  assert.deepEqual(await (await add(" https://www.New.dev/some/page ")).json(), { site: "new.dev" });
  assert.equal((await add("new.dev")).status, 200); // adding twice is fine
  assert.deepEqual((await stats()).sites, ["example.com", "new.dev", "other.com"]);
  assert.equal(await hit({ path: "/" }, { origin: "https://new.dev" }), 204);

  for (const bad of ["", "nodots", "a b.com", "javascript:alert(1)", 5]) assert.equal((await add(bad)).status, 400);
  // Cross-site form posts are refused, and so are requests without the password.
  assert.equal((await add("evil.com", { "Content-Type": "text/plain", Origin: "https://evil.com" })).status, 403);
  assert.equal((await app.request("/api/sites", { method: "POST" }, env)).status, 401);

  assert.equal((await remove("new.dev")).status, 204);
  assert.equal(await hit({ path: "/" }, { origin: "https://new.dev" }), 403);
  assert.equal((await get("/api/stats?site=new.dev")).status, 400);
  await add("new.dev");
  assert.equal((await stats("site=new.dev")).current.views, 1); // history survived

  await env.DB.exec("DELETE FROM sites");
  assert.deepEqual([(await stats()).sites, (await stats()).site], [[], ""]);
});
