import type { Range } from '@onekind/peekaboo-contracts';
import { Time, type Clock } from '@onekind/peekaboo-shared';

const STEPS = { hour: Time.HOUR, day: Time.DAY };
export type Unit = keyof typeof STEPS | 'month';

// All times are wall times of the clock.
export interface Period {
  clock: Clock;
  start: number;
  end: number;
  previousStart: number;
  previousEnd: number;
  unit: Unit;
  buckets: number;
}

const DAYS = { today: 1, '7d': 7, '30d': 30, '90d': 90 };

export function periodOf(
  { range, from, to }: { range: Range; from?: string; to?: string },
  clock: Clock,
  moment: number,
  firstHit: number,
): Period {
  const now = clock.toWall(moment);
  const today = dayOf(now);
  const tomorrow = today + Time.DAY;
  let until = tomorrow;
  let start: number;
  if (range === '24h') {
    until = (Math.floor(now / Time.HOUR) + 1) * Time.HOUR;
    start = until - Time.DAY;
  } else if (range === '12mo') {
    start = monthStart(monthOf(now) - 11);
  } else if (range === 'all') {
    start = dayOf(clock.toWall(firstHit));
  } else if (range === 'custom') {
    start = Date.parse(from ?? '');
    until = Math.min(Date.parse(to ?? '') + Time.DAY, tomorrow);
  } else {
    start = until - DAYS[range] * Time.DAY;
  }

  const span = until - start;
  const unit = unitOf(span);
  const end = Math.min(now + 1, until);
  const previousStart = range === '12mo' ? monthStart(monthOf(start) - 12) : start - span;
  return {
    clock,
    start,
    end,
    // The previous period stops at the same point in time, so an unfinished day compares fairly.
    previousStart,
    previousEnd: end - (start - previousStart),
    unit,
    buckets:
      unit === 'month'
        ? monthOf(end - 1) - monthOf(start) + 1
        : Math.ceil((end - start) / STEPS[unit]),
  };
}

// One point per bucket of the period, including those nothing happened in.
export const seriesOf = <Row, Point>(
  { start, unit, buckets }: Period,
  rows: Map<string | number | null, Row>,
  toPoint: (ts: number, row?: Row) => Point,
): Point[] =>
  Array.from({ length: buckets }, (_, i) =>
    toPoint(
      unit === 'month' ? monthStart(monthOf(start) + i) : start + i * STEPS[unit],
      rows.get(i),
    ),
  );

export const stepOf = (unit: keyof typeof STEPS): number => STEPS[unit];

// Months are numbered from the year 0.
export function monthOf(ts: number): number {
  const date = new Date(ts);
  return date.getUTCFullYear() * 12 + date.getUTCMonth();
}

const monthStart = (month: number) => Date.UTC(Math.floor(month / 12), month % 12, 1);

export const dayOf = (ts: number) => Math.floor(ts / Time.DAY) * Time.DAY;

function unitOf(span: number): Unit {
  if (span <= 2 * Time.DAY) return 'hour';
  return span <= 92 * Time.DAY ? 'day' : 'month';
}
