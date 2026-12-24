import {
  TOP_DIMENSIONS,
  UTM_TAGS,
  type Dimension,
  type Sort,
  type TopDimension,
} from '@onekind/peekaboo-contracts';
import { schema, type Database } from '@onekind/peekaboo-db';
import { and, eq, gte, max, min, sql } from 'drizzle-orm';
import type { Period } from '../period.ts';
import { bucketOf, inBothPeriods, matchedHits, type StatsScope } from '../visits.ts';

const { hits, sites } = schema;

const TOP_ROWS = 10;
const TAGS = new Set<Dimension>(UTM_TAGS);

const TOTALS = sql.raw(`
  COUNT(*) AS views,
  COUNT(DISTINCT visitor) AS visitors,
  SUM(is_head) AS visits,
  SUM(is_head AND pages = 1) AS bounces,
  SUM(is_head * visit_ms) AS visitMs`);

export interface StatsCounts {
  views: number;
  visitors: number;
  visits: number;
  bounces: number;
  visitMs: number;
}

export interface StatsGroup extends StatsCounts {
  dim: 'total' | 'bucket' | 'previous' | TopDimension;
  name: string | number;
}

export interface BreakdownPage {
  by: Dimension;
  search: string;
  sort: Sort;
  limit: number;
  offset: number;
}

export interface BreakdownRow extends StatsCounts {
  name: string;
  country: string;
  total: number;
  most: number;
}

export interface ExportRow {
  day: string;
  path: string;
  source: string;
  country: string;
  device: string;
  visitors: number;
  views: number;
}

export interface SiteActivity {
  site: string;
  slot: 'previous' | 'current' | number;
  visitors: number;
}

export class StatsRepository {
  constructor(private readonly db: Database) {}

  groups(scope: StatsScope): Promise<StatsGroup[]> {
    const dims = JSON.stringify(['total', 'bucket', 'previous', ...TOP_DIMENSIONS]);
    const names = TOP_DIMENSIONS.map((d) => sql`WHEN ${d} THEN matched.${sql.identifier(d)}`);

    return this.db.all<StatsGroup>(sql`
      WITH ${matchedHits(scope, TOP_DIMENSIONS, true)},
      grouped AS (
        SELECT d.value AS dim,
          CASE d.value
            WHEN 'total' THEN is_current
            WHEN 'bucket' THEN ${bucketOf(scope.period)}
            WHEN 'previous' THEN ${bucketOf(scope.period, true)}
            ${sql.join(names, sql` `)}
          END AS name,
          ${TOTALS}
        FROM matched, json_each(${dims}) AS d
        WHERE d.value = 'total' OR is_current = (d.value != 'previous')
        GROUP BY 1, 2
      )
      SELECT dim, name, views, visitors, visits, bounces, visitMs FROM (
        SELECT *,
          ROW_NUMBER() OVER (PARTITION BY dim ORDER BY visitors DESC, views DESC, name) AS place
        FROM grouped
      )
      WHERE place <= ${TOP_ROWS} OR dim IN ('total', 'bucket', 'previous')
      ORDER BY dim, place`);
  }

  // Cities and regions share names across countries, so theirs is part of the group.
  breakdown(scope: StatsScope, page: BreakdownPage): Promise<BreakdownRow[]> {
    const { by, search, sort, limit, offset } = page;
    const place = by === 'city' || by === 'region';
    const dimensions: Dimension[] = place ? [by, 'country'] : [by];
    const name = sql.identifier(by);
    const order = sort === 'name' ? sql`name` : sql`${sql.identifier(sort)} DESC, name`;

    return this.db.all<BreakdownRow>(sql`
      WITH ${matchedHits(scope, dimensions)},
      grouped AS (
        SELECT ${name} AS name, ${place ? sql`country` : sql`''`} AS country, ${TOTALS}
        FROM matched
        WHERE instr(lower(${name}), lower(${search})) > 0
          ${TAGS.has(by) ? sql`AND ${name} != ''` : sql``}
        GROUP BY 1, 2
      )
      SELECT *, COUNT(*) OVER () AS total, MAX(visitors) OVER () AS most FROM grouped
      ORDER BY ${order}, country
      LIMIT ${limit} OFFSET ${offset}`);
  }

  // Known limit: the whole export is held in memory. Stream it by month once a site outgrows that.
  export(scope: StatsScope): Promise<ExportRow[]> {
    return this.db.all<ExportRow>(sql`
      WITH ${matchedHits(scope, ['path', 'source', 'country', 'device'])}
      SELECT date(ts / 1000, 'unixepoch') AS day, path, source, country, device,
        COUNT(DISTINCT visitor) AS visitors, COUNT(*) AS views
      FROM matched
      GROUP BY 1, 2, 3, 4, 5
      ORDER BY 1, 6 DESC, 2`);
  }

  async online(site: string, since: number): Promise<number> {
    const row = await this.db
      .select({ visitors: sql<number>`COUNT(DISTINCT ${hits.visitor})` })
      .from(hits)
      .where(and(eq(hits.site, site), gte(hits.ts, since)))
      .get();
    return row?.visitors ?? 0;
  }

  async firstHitAt(site: string): Promise<number | null> {
    const row = await this.db
      .select({ ts: min(hits.ts) })
      .from(hits)
      .where(eq(hits.site, site))
      .get();
    return row?.ts ?? null;
  }

  async lastHitAt(site: string): Promise<number | null> {
    const row = await this.db
      .select({ ts: max(hits.ts) })
      .from(hits)
      .where(eq(hits.site, site))
      .get();
    return row?.ts ?? null;
  }

  lastHits() {
    const last = this.db
      .select({ ts: max(hits.ts) })
      .from(hits)
      .where(eq(hits.site, sites.host));
    return this.db.select({ site: sites.host, ts: sql<number | null>`(${last})` }).from(sites);
  }

  activity(period: Period): Promise<SiteActivity[]> {
    return this.db.all<SiteActivity>(sql`
      SELECT site,
        CASE
          WHEN ts < ${period.start} THEN 'previous'
          WHEN d.value = 'total' THEN 'current'
          ELSE ${bucketOf(period)}
        END AS slot,
        COUNT(DISTINCT visitor) AS visitors
      FROM sites CROSS JOIN hits CROSS JOIN json_each('["total","hour"]') AS d
      WHERE site = host AND ${inBothPeriods(period)}
      GROUP BY 1, 2`);
  }
}
