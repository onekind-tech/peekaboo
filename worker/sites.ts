import type { Context } from "hono";
import type { Env } from "./index.ts";

/** Hostname without "www." from a URL, or "" if there is none. */
export const hostOf = (url: string) =>
  URL.canParse(url) ? new URL(url).hostname.replace(/^www\./, "") : "";

export async function listSites(db: D1Database) {
  const { results } = await db.prepare("SELECT host FROM sites ORDER BY host").all<{ host: string }>();
  return results.map((r) => r.host);
}

export async function isSite(db: D1Database, host: string) {
  return (await db.prepare("SELECT 1 FROM sites WHERE host = ?").bind(host).first()) !== null;
}

/** Accepts a bare hostname or a pasted URL. */
export async function addSite(c: Context<{ Bindings: Env }>) {
  const body = await c.req.json<{ site?: unknown } | null>().catch(() => null);
  const input = typeof body?.site === "string" ? body.site.trim() : "";
  const host = hostOf(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  if (host !== "localhost" && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host)) {
    return c.text("Enter a domain such as example.com", 400);
  }
  await c.env.DB.prepare("INSERT OR IGNORE INTO sites VALUES (?)").bind(host).run();
  return c.json({ site: host });
}

/** Stops tracking. Recorded hits are kept, so adding the site again brings them back. */
export async function removeSite(c: Context<{ Bindings: Env }>) {
  await c.env.DB.prepare("DELETE FROM sites WHERE host = ?").bind(c.req.param("site")).run();
  return c.body(null, 204);
}
