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

export const isFiltered = ({ filters }: StatsScope): boolean =>
  Object.values(filters).some((value) => value !== undefined);

// The wall time of a row, from its ts.
export function wallOf({ clock, start, end, previousStart }: Period): SQL {
  const from = clock.toMoment(Math.min(previousStart, start));
  const offsets = clock.offsets(from, clock.toMoment(end));
  const last = offsets.pop()?.offset ?? 0;
  if (!offsets.length) return sql.raw(`(ts + ${last})`);
  const cases = offsets.map(({ offset, until }) => `WHEN ts < ${until} THEN ts + ${offset}`);
  return sql.raw(`(CASE ${cases.join(' ')} ELSE ts + ${last} END)`);
}

// The bucket of a wall time. One of the previous period falls into the bucket it is compared with.
export function bucketOf(period: Period, wall: SQL, previous = false): SQL {
  const { start, previousStart, unit } = period;
  const at = previous ? sql`(${wall} + ${start - previousStart})` : wall;
  if (unit !== 'month') return sql`CAST((${at} - ${start}) / ${stepOf(unit)} AS INTEGER)`;
  const part = (name: SQL) => sql`CAST(strftime(${name}, ${at} / 1000, 'unixepoch') AS INTEGER)`;
  return sql`CAST(${part(sql`'%Y'`)} * 12 + ${part(sql`'%m'`)} - 1 - ${monthOf(start)} AS INTEGER)`;
}

export const inPeriod = ({ clock, start, end }: Period): SQL =>
  sql`ts >= ${clock.toMoment(start)} AND ts < ${clock.toMoment(end)}`;

export const isCurrent = ({ clock, start }: Period): SQL => sql`ts >= ${clock.toMoment(start)}`;

// The stretch between the end of the previous period and the start of this one is left out.
export const inBothPeriods = (period: Period): SQL => {
  const { clock, end, previousStart, previousEnd } = period;
  return sql`ts >= ${clock.toMoment(previousStart)} AND ts < ${clock.toMoment(end)}
    AND (ts < ${clock.toMoment(previousEnd)} OR ${isCurrent(period)})`;
};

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
// Known limit: reads each hit of the period many times over, so only today, short ranges and filters
// use it. Everything else adds up finished days.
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

  // One read per period, so the days between them are skipped.
  const { previousStart, previousEnd } = period;
  const stretches = previous
    ? [inPeriod({ ...period, start: previousStart, end: previousEnd }), inPeriod(period)]
    : [inPeriod(period)];
  const hits = stretches.map(
    (stretch) => sql`SELECT * FROM hits WHERE site = ${site} AND ${stretch}`,
  );

  return sql`
    numbered AS (
      SELECT *, SUM(fresh) OVER (PARTITION BY visitor ORDER BY ts) AS visit FROM (
        SELECT *,
          ts - LAG(ts, 1, 0) OVER (PARTITION BY visitor ORDER BY ts) > ${VISIT_GAP_MS} AS fresh
        FROM (${sql.join(hits, sql` UNION ALL `)})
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
      SELECT *, ${isCurrent(period)} AS is_current,
        ROW_NUMBER() OVER (PARTITION BY visitor, visit ORDER BY ts) = 1 AS is_head
      FROM visits WHERE 1${sql.join(conditions)}
    )`;
}
