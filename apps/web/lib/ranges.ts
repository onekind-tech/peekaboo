import type { PresetRange } from '@onekind/peekaboo-contracts';
import { Clock, Format, Time } from '@onekind/peekaboo-shared';

export const RANGE_LABELS: Record<PresetRange, string> = {
  today: 'Today',
  '24h': 'Last 24 hours',
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days',
  '12mo': 'Last 12 months',
  all: 'All time',
};

export type Period =
  | { range: PresetRange; from?: undefined; to?: undefined }
  | { range: 'custom'; from: string; to: string };

export const rangeLabel = (period: Period) =>
  period.range === 'custom' ? 'Custom range' : RANGE_LABELS[period.range];

const DAYS: Partial<Record<PresetRange, number>> = { '7d': 7, '30d': 30, '90d': 90 };

export function rangeDates(period: Period, timezone: string): string {
  const between = (from: number, to: number) => `${Format.utcDay(from)} to ${Format.utcDate(to)}`;
  if (period.range === 'custom') return between(Date.parse(period.from), Date.parse(period.to));
  if (period.range === 'today' || period.range === '24h') {
    return Format.timezone(timezone);
  }
  const now = new Clock(timezone).toWall(Date.now());
  const days = DAYS[period.range];
  return days ? between(now - (days - 1) * Time.DAY, now) : '';
}
