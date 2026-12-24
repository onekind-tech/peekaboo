import {
  DIMENSIONS,
  TOP_DIMENSIONS,
  UTM_TAGS,
  type Dimension,
  type Sort,
  type TopDimension,
} from '@onekind/peekaboo-contracts';
import { schema, type Database } from '@onekind/peekaboo-db';
import { Time, type Clock } from '@onekind/peekaboo-shared';
import { and, eq, gte, max, min, sql, type SQL } from 'drizzle-orm';
import { dayOf, type Period } from '../period.ts';
import {
  bucketOf,
  inBothPeriods,
  isCurrent,
  matchedHits,
  wallOf,
  type StatsScope,
} from '../visits.ts';

const { daily, hits, sites } = schema;

const TOP_ROWS = 10;
const TAGS = new Set<Dimension>(UTM_TAGS);

const TOTALS = sql.raw(`
  COUNT(*) AS views,
  COUNT(DISTINCT visitor) AS visitors,
  SUM(is_head) AS visits,
  SUM(is_head AND pages = 1) AS bounces,
  SUM(is_head * visit_ms) AS visitMs`);

// The same numbers, added up from groups that share no visitors.
const SUMS = sql.raw(`
  SUM(views) AS views,
  SUM(visitors) AS visitors,
  SUM(visits) AS visits,
  SUM(bounces) AS bounces,
  SUM(visitMs) AS visitMs`);

const DAILY = sql.raw('views, visitors, visits, bounces, visit_ms AS visitMs');

// Cities and regions share names across countries, so theirs is part of the group.
const PLACES = new Set<Dimension>(['city', 'region']);

const nameOf = (dimensions: readonly Dimension[]): SQL =>
  sql`CASE d.value ${sql.join(
    dimensions.map((d) => sql`WHEN ${d} THEN matched.${sql.identifier(d)}`),
    sql` `,
  )} ELSE '' END`;

// The days that are not finished: today, and the day the previous period stops in.
const unfinished = (scope: StatsScope, today: number): StatsScope => ({
  ...scope,
  period: { ...scope.period, start: today, previousStart: dayOf(scope.period.previousEnd) },
});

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
    const wall = wallOf(scope.period);

    return this.db.all<StatsGroup>(sql`
      WITH ${matchedHits(scope, TOP_DIMENSIONS, true)},
      grouped AS (
        SELECT d.value AS dim,
          CASE d.value
            WHEN 'total' THEN is_current
            WHEN 'bucket' THEN ${bucketOf(scope.period, wall)}
            WHEN 'previous' THEN ${bucketOf(scope.period, wall, true)}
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

  // Stores the totals of the days before today that are not stored yet.
  // Known limit: one statement for all of them. Go month by month if a site ever falls far behind.
  async rollUp(site: string, today: number, clock: Clock): Promise<void> {
    const last = await this.db
      .select({ day: max(daily.day) })
      .from(daily)
      .where(and(eq(daily.site, site), eq(daily.dim, 'total')))
      .get();
    let start = today;
    if (last?.day != null) {
      start = last.day + Time.DAY;
    } else {
      const first = await this.firstHitAt(site);
      if (first !== null) start = dayOf(clock.toWall(first));
    }
    if (start >= today) return;

    const period: Period = {
      clock,
      start,
      end: today,
      previousStart: start,
      previousEnd: start,
      unit: 'day',
      buckets: 0,
    };
    const wall = wallOf(period);
    await this.db.run(sql`
      INSERT OR REPLACE INTO daily
        (site, dim, day, name, country, views, visitors, visits, bounces, visit_ms)
      WITH ${matchedHits({ site, period, filters: {} }, DIMENSIONS)}
      SELECT ${site}, d.value, ${wall} - ${wall} % ${Time.DAY}, ${nameOf(DIMENSIONS)},
        CASE WHEN d.value IN ('city', 'region') THEN matched.country ELSE '' END,
        ${TOTALS}
      FROM matched, json_each(${JSON.stringify(['total', ...DIMENSIONS])}) AS d
      GROUP BY 1, 2, 3, 4, 5`);
  }

  // The same answer as groups(), for ranges of whole days without filters.
  groupsByDay(scope: StatsScope, today: number): Promise<StatsGroup[]> {
    const { site, period } = scope;
    const lastPrevious = dayOf(period.previousEnd);
    const dims = JSON.stringify(['total', ...TOP_DIMENSIONS]);
    const wall = sql`wall`;

    return this.db.all<StatsGroup>(sql`
      WITH ${matchedHits(unfinished(scope, today), TOP_DIMENSIONS, true)},
      parts AS MATERIALIZED (
        SELECT day AS wall, dim, name, ${DAILY} FROM daily
        WHERE site = ${site} AND dim = 'total'
          AND day >= ${period.previousStart} AND day < ${lastPrevious}
        UNION ALL
        SELECT day, dim, name, ${DAILY} FROM daily
        WHERE site = ${site} AND dim IN (SELECT value FROM json_each(${dims}))
          AND day >= ${period.start} AND day < ${Math.min(period.end, today)}
        UNION ALL
        SELECT CASE WHEN is_current THEN ${today} ELSE ${lastPrevious} END,
          d.value, ${nameOf(TOP_DIMENSIONS)}, ${TOTALS}
        FROM matched, json_each(${dims}) AS d
        WHERE d.value = 'total' OR is_current
        GROUP BY 1, 2, 3
      )
      SELECT 'total' AS dim, wall >= ${period.start} AS name, ${SUMS}, 0 AS place
      FROM parts WHERE dim = 'total' GROUP BY 2
      UNION ALL
      SELECT 'bucket', ${bucketOf(period, wall)}, ${SUMS}, 0
      FROM parts WHERE dim = 'total' AND wall >= ${period.start} GROUP BY 2
      UNION ALL
      SELECT 'previous', ${bucketOf(period, wall, true)}, ${SUMS}, 0
      FROM parts WHERE dim = 'total' AND wall < ${period.start} GROUP BY 2
      UNION ALL
      SELECT * FROM (
        SELECT dim, name, ${SUMS}, ROW_NUMBER() OVER (
          PARTITION BY dim ORDER BY SUM(visitors) DESC, SUM(views) DESC, name
        ) AS place
        FROM parts WHERE dim != 'total' GROUP BY dim, name
      ) WHERE place <= ${TOP_ROWS}
      ORDER BY dim, place`);
  }

  breakdown(scope: StatsScope, page: BreakdownPage): Promise<BreakdownRow[]> {
    return this.pageOf(page, this.rawGroups(scope, page.by));
  }

  // The same answer as breakdown(), for ranges of whole days without filters.
  breakdownByDay(scope: StatsScope, today: number, page: BreakdownPage): Promise<BreakdownRow[]> {
    const { start, end } = scope.period;
    return this.pageOf(
      page,
      sql`${this.rawGroups(unfinished(scope, today), page.by)}
        UNION ALL
        SELECT name, country, ${DAILY} FROM daily
        WHERE site = ${scope.site} AND dim = ${page.by}
          AND day >= ${start} AND day < ${Math.min(end, today)}`,
    );
  }

  private rawGroups(scope: StatsScope, by: Dimension): SQL {
    const place = PLACES.has(by);
    return sql`
      WITH ${matchedHits(scope, place ? [by, 'country'] : [by])}
      SELECT ${sql.identifier(by)} AS name, ${place ? sql`country` : sql`''`} AS country, ${TOTALS}
      FROM matched GROUP BY 1, 2`;
  }

  private pageOf(page: BreakdownPage, groups: SQL): Promise<BreakdownRow[]> {
    const { by, search, sort, limit, offset } = page;
    const order = sort === 'name' ? sql`name` : sql`${sql.identifier(sort)} DESC, name`;
    return this.db.all<BreakdownRow>(sql`
      WITH grouped AS (
        SELECT name, country, ${SUMS} FROM (${groups})
        WHERE instr(lower(name), lower(${search})) > 0
          ${TAGS.has(by) ? sql`AND name != ''` : sql``}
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
      SELECT date(${wallOf(scope.period)} / 1000, 'unixepoch') AS day, path, source, country, device,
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
          WHEN NOT ${isCurrent(period)} THEN 'previous'
          WHEN d.value = 'total' THEN 'current'
          ELSE ${bucketOf(period, wallOf(period))}
        END AS slot,
        COUNT(DISTINCT visitor) AS visitors
      FROM sites CROSS JOIN hits CROSS JOIN json_each('["total","hour"]') AS d
      WHERE site = host AND ${inBothPeriods(period)}
      GROUP BY 1, 2`);
  }
}
