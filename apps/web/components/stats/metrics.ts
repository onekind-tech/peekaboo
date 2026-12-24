import type { StatsTotals } from '@onekind/peekaboo-api-client';
import { Format, Time } from '@onekind/peekaboo-shared';

export interface Metric {
  key: keyof StatsTotals;
  label: string;
  of: (totals: StatsTotals) => number;
  format: (value: number) => string;
  // Round distances between the lines of the chart, when powers of ten do not suit the unit.
  steps?: number[];
  lowerIsBetter?: boolean;
  unit?: 'points';
}

const count = (value: number) => Format.count(value);

export const METRICS: [Metric, ...Metric[]] = [
  { key: 'visitors', label: 'Visitors', of: (t) => t.visitors, format: count },
  { key: 'views', label: 'Pageviews', of: (t) => t.views, format: count },
  { key: 'visits', label: 'Visits', of: (t) => t.visits, format: count },
  {
    key: 'bounceRate',
    label: 'Bounce rate',
    of: (t) => t.bounceRate * 100,
    format: (value) => `${Math.round(value)}%`,
    lowerIsBetter: true,
    unit: 'points',
  },
  {
    key: 'avgVisitMs',
    label: 'Visit duration',
    of: (t) => t.avgVisitMs,
    format: (value) => Format.duration(value),
    steps: [15, 30, 60, 120, 300, 600].map((seconds) => seconds * Time.SECOND),
  },
];
