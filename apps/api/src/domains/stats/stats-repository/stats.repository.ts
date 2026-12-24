import { DIMENSIONS, type Dimension } from '@peekaboo/contracts';
import { schema, type Database } from '@peekaboo/db';
import { Time } from '@peekaboo/shared';
import { and, countDistinct, eq, gte, sql } from 'drizzle-orm';

const { hits } = schema;

const VISIT_GAP_MS = 30 * Time.MINUTE;
const TOP_ROWS = 10;

export interface StatsRange {
  site: string;
  start: number;
  previousStart: number;
  previousEnd: number;
  step: number;
  filters: Partial<Record<Dimension, string>>;
}

export interface StatsGroup {
  dim: 'total' | 'bucket' | Dimension;
  name: string | number;
  views: number;
  visitors: number;
  visits: number;
  bounces: number;
  visitMs: number;
}

export class StatsRepository {
  constructor(private readonly db: Database) {}

  // A visit ends after 30 idle minutes, and all of it is credited to the source that started it.
  // ponytail: scans the raw hits of both periods on every load; add a daily rollup when range x
  // traffic nears D1's rows-read quota.
  groups(range: StatsRange): Promise<StatsGroup[]> {
    const { site, start, previousStart, previousEnd, step } = range;
    const filters = DIMENSIONS.filter((d) => range.filters[d] !== undefined).map(
      (d) => sql`AND ${sql.identifier(d)} = ${range.filters[d]}`,
    );
    const dims = JSON.stringify(['total', 'bucket', ...DIMENSIONS]);
    const names = DIMENSIONS.map((d) => sql`WHEN ${d} THEN matched.${sql.identifier(d)}`);

    return this.db.all<StatsGroup>(sql`
      WITH numbered AS (
        SELECT *, SUM(fresh) OVER (PARTITION BY visitor ORDER BY ts) AS visit FROM (
          SELECT *,
            ts - LAG(ts, 1, 0) OVER (PARTITION BY visitor ORDER BY ts) > ${VISIT_GAP_MS} AS fresh
          FROM hits
          WHERE site = ${site} AND ts >= ${previousStart} AND (ts < ${previousEnd} OR ts >= ${start})
        )
      ),
      visits AS (
        SELECT ts, visitor, visit, path, country, browser, device,
          MAX(source) OVER w AS source,
          COUNT(*) OVER w AS pages,
          MAX(ts) OVER w - MIN(ts) OVER w AS visit_ms
        FROM numbered WINDOW w AS (PARTITION BY visitor, visit)
      ),
      matched AS (
        SELECT *, ts >= ${start} AS is_current,
          ROW_NUMBER() OVER (PARTITION BY visitor, visit ORDER BY ts) = 1 AS is_head
        FROM visits WHERE 1 ${sql.join(filters, sql` `)}
      ),
      grouped AS (
        SELECT d.value AS dim,
          CASE d.value
            WHEN 'total' THEN is_current
            WHEN 'bucket' THEN CAST(ts / ${step} AS INTEGER)
            ${sql.join(names, sql` `)}
          END AS name,
          COUNT(*) AS views,
          COUNT(DISTINCT visitor) AS visitors,
          SUM(is_head) AS visits,
          SUM(is_head AND pages = 1) AS bounces,
          SUM(is_head * visit_ms) AS visitMs
        FROM matched, json_each(${dims}) AS d
        WHERE is_current OR d.value = 'total'
        GROUP BY 1, 2
      )
      SELECT dim, name, views, visitors, visits, bounces, visitMs FROM (
        SELECT *,
          ROW_NUMBER() OVER (PARTITION BY dim ORDER BY visitors DESC, views DESC, name) AS place
        FROM grouped
      )
      WHERE place <= ${TOP_ROWS} OR dim IN ('total', 'bucket')
      ORDER BY dim, place`);
  }

  async online(site: string, since: number): Promise<number> {
    const row = await this.db
      .select({ visitors: countDistinct(hits.visitor) })
      .from(hits)
      .where(and(eq(hits.site, site), gte(hits.ts, since)))
      .get();
    return row?.visitors ?? 0;
  }
}
