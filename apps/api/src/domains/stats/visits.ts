import { DIMENSIONS, UTM_TAGS, type Dimension } from '@onekind/peekaboo-contracts';
import { Time } from '@onekind/peekaboo-shared';
import { sql, type SQL } from 'drizzle-orm';
import { monthOf, stepOf, type Period } from './period.ts';

export type Filters = Partial<Record<Dimension | 'event', string>>;

export interface StatsScope {
  site: string;
  period: Period;
  filters: Filters;
}

const VISIT_GAP_MS = 30 * Time.MINUTE;

// Only the page a visitor arrives on knows where they came from. The whole visit takes these values
// from its first hit that has a source.
const ARRIVAL = new Set<Dimension>(['source', 'referrer', ...UTM_TAGS]);

// A hit of the previous period falls into the bucket it is compared with.
export function bucketOf({ start, previousStart, unit }: Period, previous = false): SQL {
  const at = previous ? sql`(ts + ${start - previousStart})` : sql`ts`;
  if (unit !== 'month') return sql`CAST((${at} - ${start}) / ${stepOf(unit)} AS INTEGER)`;
  const part = (name: SQL) => sql`CAST(strftime(${name}, ${at} / 1000, 'unixepoch') AS INTEGER)`;
  return sql`CAST(${part(sql`'%Y'`)} * 12 + ${part(sql`'%m'`)} - 1 - ${monthOf(start)} AS INTEGER)`;
}

export const inPeriod = ({ start, end }: Period): SQL => sql`ts >= ${start} AND ts < ${end}`;

// The stretch between the end of the previous period and the start of this one is left out.
export const inBothPeriods = ({ start, end, previousStart, previousEnd }: Period): SQL =>
  sql`ts >= ${previousStart} AND ts < ${end} AND (ts < ${previousEnd} OR ts >= ${start})`;

const firstInVisit = (column: SQL, order: SQL): SQL =>
  sql`FIRST_VALUE(${column}) OVER (PARTITION BY visitor, visit ORDER BY ${order})`;

function valueOf(dimension: Dimension): SQL {
  const column = sql`${sql.identifier(dimension)}`;
  if (dimension === 'entry') return sql`${firstInVisit(sql`path`, sql`ts`)} AS entry`;
  if (dimension === 'exit') return sql`${firstInVisit(sql`path`, sql`ts DESC`)} AS exit`;
  if (!ARRIVAL.has(dimension)) return column;
  return sql`${firstInVisit(column, sql`source = '', ts`)} AS ${column}`;
}

// Common table expressions ending in "matched": the hits that pass the filters, with their visit.
// A visit ends after 30 idle minutes.
// Known limit: scans the raw hits of the period on every load. Add a daily rollup when range x
// traffic nears D1's rows-read quota.
export function matchedHits(
  { site, period, filters }: StatsScope,
  dimensions: readonly Dimension[],
  previous = false,
): SQL {
  const filtered = DIMENSIONS.filter((d) => filters[d] !== undefined);
  const used = [...new Set([...dimensions, ...filtered])].map((d) => sql`, ${valueOf(d)}`);
  const conditions = filtered.map((d) => sql` AND ${sql.identifier(d)} = ${filters[d]}`);
  const within = previous ? inBothPeriods(period) : inPeriod(period);
  if (filters.event !== undefined) {
    conditions.push(sql` AND visitor IN (
      SELECT visitor FROM events WHERE site = ${site} AND name = ${filters.event} AND ${within})`);
  }

  return sql`
    numbered AS (
      SELECT *, SUM(fresh) OVER (PARTITION BY visitor ORDER BY ts) AS visit FROM (
        SELECT *,
          ts - LAG(ts, 1, 0) OVER (PARTITION BY visitor ORDER BY ts) > ${VISIT_GAP_MS} AS fresh
        FROM hits
        WHERE site = ${site} AND ${within}
      )
    ),
    visits AS (
      SELECT ts, visitor, visit,
        COUNT(*) OVER w AS pages,
        MAX(ts) OVER w - MIN(ts) OVER w AS visit_ms
        ${sql.join(used)}
      FROM numbered WINDOW w AS (PARTITION BY visitor, visit)
    ),
    matched AS (
      SELECT *, ts >= ${period.start} AS is_current,
        ROW_NUMBER() OVER (PARTITION BY visitor, visit ORDER BY ts) = 1 AS is_head
      FROM visits WHERE 1${sql.join(conditions)}
    )`;
}
