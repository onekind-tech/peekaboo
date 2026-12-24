import type { Context } from "hono";
import { DIMENSIONS, type Row, type Stats, type Totals } from "../lib/stats.ts";
import type { Env } from "./index.ts";
import { listSites } from "./sites.ts";

const HOUR = 3600e3;
const DAY = 24 * HOUR;
const RANGES = [1, 7, 30, 90];
const VISIT_GAP = 30 * 60e3; // 30 idle minutes end a visit

type Aggregate = {
  dim: string;
  name: string | number;
  views: number;
  visitors: number;
  visits: number;
  bounces: number;
  duration: number;
};

// One pass over the raw hits produces every number on the dashboard:
//   numbered: hits, each tagged with the ordinal of the visit it belongs to
//   visits:   hits carrying their visit's source, page count and length
//   matched:  hits left after filters; `head` marks one hit per visit
// Each matched hit is then counted once per dimension via json_each.
//
// ponytail: scans raw hits (current and previous period) per dashboard load; add
// a daily rollup table if range x traffic nears D1's rows-read quota.
const sql = (step: number, filters: string) => `
WITH numbered AS (
  SELECT *, SUM(fresh) OVER (PARTITION BY visitor ORDER BY ts) AS visit FROM (
    SELECT *, ts - LAG(ts, 1, 0) OVER (PARTITION BY visitor ORDER BY ts) > ${VISIT_GAP} AS fresh
    FROM hits WHERE site = ?1 AND ts >= ?2 AND (ts < ?3 OR ts >= ?4)
  )
),
visits AS (
  SELECT ts, visitor, visit, path, country, browser, device,
    MAX(source) OVER w AS source, COUNT(*) OVER w AS pages, MAX(ts) OVER w - MIN(ts) OVER w AS duration
  FROM numbered WINDOW w AS (PARTITION BY visitor, visit)
),
matched AS (
  SELECT *, ts >= ?4 AS cur, ROW_NUMBER() OVER (PARTITION BY visitor, visit ORDER BY ts) = 1 AS head
  FROM visits WHERE 1 ${filters}
),
grouped AS (
  SELECT d.value AS dim,
    CASE d.value WHEN 'total' THEN cur WHEN 'bucket' THEN CAST(ts / ${step} AS INTEGER)
      ${DIMENSIONS.map((d) => `WHEN '${d}' THEN matched.${d}`).join(" ")} END AS name,
    COUNT(*) AS views, COUNT(DISTINCT visitor) AS visitors, SUM(head) AS visits,
    SUM(head AND pages = 1) AS bounces, SUM(head * duration) AS duration
  FROM matched, json_each('${JSON.stringify(["total", "bucket", ...DIMENSIONS])}') AS d
  WHERE cur OR d.value = 'total'
  GROUP BY 1, 2
)
SELECT * FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY dim ORDER BY visitors DESC, views DESC, name) AS rank FROM grouped
) WHERE rank <= 10 OR dim IN ('total', 'bucket') ORDER BY dim, rank`;

const totals = (row?: Aggregate): Totals => ({
  visitors: row?.visitors ?? 0,
  views: row?.views ?? 0,
  visits: row?.visits ?? 0,
  bounceRate: row?.visits ? row.bounces / row.visits : 0,
  duration: row?.visits ? row.duration / row.visits : 0,
});

export async function getStats(c: Context<{ Bindings: Env }>) {
  const sites = await listSites(c.env.DB);
  const site = c.req.query("site") || sites[0] || ""; // "" until the first site is added
  const days = Number(c.req.query("days") || 7);
  if ((site && !sites.includes(site)) || !RANGES.includes(days)) return c.text("Bad request", 400);

  const now = Date.now();
  const step = days === 1 ? HOUR : DAY;
  const count = days === 1 ? 24 : days;
  const first = Math.floor(now / step) - count + 1;
  const start = first * step;
  const span = count * step;

  // Column names come from the DIMENSIONS constant; values are always bound.
  const filters = DIMENSIONS.filter((d) => c.req.query(d) !== undefined);
  const where = filters.map((d, i) => `AND ${d} = ?${i + 5}`).join(" ");

  const [main, live] = await c.env.DB.batch([
    // The previous period stops at the same point in time, so a partial day compares fairly.
    c.env.DB.prepare(sql(step, where))
      .bind(site, start - span, now - span, start, ...filters.map((d) => c.req.query(d)!)),
    c.env.DB.prepare("SELECT COUNT(DISTINCT visitor) AS n FROM hits WHERE site = ? AND ts >= ?")
      .bind(site, now - 5 * 60e3),
  ]);
  const rows = main.results as Aggregate[];
  const of = (dim: string) => rows.filter((r) => r.dim === dim);
  const buckets = new Map(of("bucket").map((r) => [r.name, r]));

  c.header("Cache-Control", "no-store");
  return c.json<Stats>({
    sites,
    site,
    live: (live.results as { n: number }[])[0].n,
    current: totals(of("total").find((r) => r.name === 1)),
    previous: totals(of("total").find((r) => r.name === 0)),
    series: Array.from({ length: count }, (_, i) => {
      const { views = 0, visitors = 0 } = buckets.get(first + i) ?? {};
      return { ts: (first + i) * step, views, visitors };
    }),
    top: Object.fromEntries(
      DIMENSIONS.map((d) => [
        d,
        of(d).map(({ name, views, visitors }): Row => ({ name: String(name), views, visitors })),
      ]),
    ) as Stats["top"],
  });
}
