import { Text } from '@/components/ui/text';
import type { StatsTotals } from '@peekaboo/api-client';
import { Format } from '@peekaboo/shared';
import { ArrowDown, ArrowUp } from 'lucide-react';

interface Metric {
  key: keyof StatsTotals;
  label: string;
  format: (value: number) => string;
  lineClass?: string;
  lowerIsBetter?: boolean;
}

const METRICS: Metric[] = [
  {
    key: 'visitors',
    label: 'Unique visitors',
    format: (n) => Format.count(n),
    lineClass: 'bg-chart-1',
  },
  { key: 'views', label: 'Pageviews', format: (n) => Format.count(n), lineClass: 'bg-chart-2' },
  { key: 'visits', label: 'Visits', format: (n) => Format.count(n) },
  {
    key: 'bounceRate',
    label: 'Bounce rate',
    format: (n) => Format.percent(n),
    lowerIsBetter: true,
  },
  { key: 'avgVisitMs', label: 'Visit duration', format: (n) => Format.duration(n) },
];

export function Metrics({ current, previous }: { current: StatsTotals; previous: StatsTotals }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-5">
      {METRICS.map(({ key, label, format, lineClass, lowerIsBetter = false }) => (
        <div key={key} className="flex flex-col gap-1">
          <Text as="dt" tone="muted" className="flex items-center gap-2">
            {lineClass && <span className={`h-0.5 w-3 ${lineClass}`} />}
            {label}
          </Text>
          <Text as="dd" variant="metric">
            {format(current[key])}
          </Text>
          <dd>
            <Delta now={current[key]} before={previous[key]} lowerIsBetter={lowerIsBetter} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Delta({
  now,
  before,
  lowerIsBetter,
}: {
  now: number;
  before: number;
  lowerIsBetter: boolean;
}) {
  if (!before) {
    return (
      <Text variant="caption" tone="muted">
        No earlier data
      </Text>
    );
  }
  const change = (now - before) / before;
  const flat = Math.abs(change) < 0.005;
  const improved = change > 0 !== lowerIsBetter;
  const Arrow = change < 0 ? ArrowDown : ArrowUp;
  return (
    <Text
      variant="caption"
      tone={flat ? 'muted' : improved ? 'good' : 'bad'}
      title="Compared with the previous period"
      className="flex items-center gap-0.5"
    >
      {!flat && <Arrow className="size-3" aria-label={change < 0 ? 'Down' : 'Up'} />}
      {Format.percent(Math.abs(change))}
    </Text>
  );
}
