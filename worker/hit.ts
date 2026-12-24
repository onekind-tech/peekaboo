import type { Context } from "hono";
import type { Env } from "./index.ts";
import { hostOf, isSite } from "./sites.ts";

const DAY = 24 * 3600e3;
const BOTS = /bot|crawl|spider|slurp|headless|lighthouse|preview|curl|wget|python|axios|node/i;
const BROWSERS: [string, RegExp][] = [
  ["Edge", /Edg/],
  ["Opera", /OPR/],
  ["Samsung Internet", /SamsungBrowser/],
  ["Firefox", /Firefox|FxiOS/],
  ["Chrome", /Chrome|CriOS/],
  ["Safari", /Safari/],
];

function parseSource(raw: unknown, site: string) {
  if (typeof raw !== "string") return "";
  if (!/^https?:/.test(raw)) return raw.slice(0, 100); // utm_source
  const host = hostOf(raw);
  return host === site ? "" : host;
}

// Visitors are hashed with a random salt that is deleted once its day is over,
// so stored hashes cannot be traced back to an IP or linked across days.
let salt = { day: 0, value: "" };
async function dailySalt(db: D1Database, day: number) {
  if (salt.day !== day) {
    const results = await db.batch<{ salt: string }>([
      db.prepare("INSERT OR IGNORE INTO salts VALUES (?, hex(randomblob(16)))").bind(day),
      db.prepare("DELETE FROM salts WHERE day < ?").bind(day),
      db.prepare("SELECT salt FROM salts WHERE day = ?").bind(day),
    ]);
    salt = { day, value: results[2].results[0].salt };
  }
  return salt.value;
}

async function hash(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest, 0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function recordHit(c: Context<{ Bindings: Env }>) {
  const site = hostOf(c.req.header("Origin") ?? "");
  if (!(await isSite(c.env.DB, site))) return c.text("Unknown site", 403);

  const ua = c.req.header("User-Agent") ?? "";
  if (!ua || BOTS.test(ua)) return c.body(null, 204);

  const body = await c.req.json<{ path?: unknown; source?: unknown } | null>().catch(() => null);
  if (typeof body?.path !== "string" || !body.path.startsWith("/")) return c.text("Bad request", 400);

  const now = Date.now();
  const ip = c.req.header("CF-Connecting-IP") ?? "";
  const key = await dailySalt(c.env.DB, Math.floor(now / DAY));
  const country = (c.req.raw.cf?.country as string | undefined) ?? "";

  await c.env.DB.prepare(
    `INSERT OR IGNORE INTO hits (site, ts, visitor, path, source, country, browser, device)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      site,
      now,
      await hash([key, site, ip, ua].join("|")),
      body.path.slice(0, 500),
      parseSource(body.source, site),
      country,
      BROWSERS.find(([, re]) => re.test(ua))?.[0] ?? "Other",
      /iPad|Tablet|Android(?!.*Mobile)/.test(ua) ? "Tablet" : /Mobi/.test(ua) ? "Mobile" : "Desktop",
    )
    .run();
  return c.body(null, 204);
}
