import { changeOf, Delta } from '@/components/stats/delta';
import { METRICS, type Metric } from '@/components/stats/metrics';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { StatsTotals } from '@onekind/peekaboo-api-client';

interface MetricTabsProps {
  current: StatsTotals;
  // Null when there is no earlier period to compare with.
  previous: StatsTotals | null;
  selected: Metric;
  onSelect: (metric: Metric) => void;
}

function changeIn(metric: Metric, current: StatsTotals, previous: StatsTotals | null) {
  if (!previous) return null;
  const [now, before] = [metric.of(current), metric.of(previous)];
  return metric.unit === 'points' ? Math.round(now) - Math.round(before) : changeOf(now, before);
}

export const MetricTabs = ({ current, previous, selected, onSelect }: MetricTabsProps) => (
  <div
    role="group"
    aria-label="Choose the metric to chart"
    className="grid grid-cols-2 border-b desk:grid-cols-5"
  >
    {METRICS.map((metric, i) => {
      const on = metric === selected;
      return (
        <button
          key={metric.key}
          type="button"
          aria-pressed={on}
          onClick={() => onSelect(metric)}
          className={cn(
            '-mb-px flex min-w-0 flex-col items-start gap-1 border border-t-3 border-transparent px-3 pt-2.5 pb-3 text-left first:col-span-2 desk:px-4 desk:pt-3 desk:pb-4 desk:first:col-span-1',
            on
              ? 'border-x-border border-t-chart-1 border-b-border bg-background desk:border-b-background'
              : 'hover:bg-sidebar',
          )}
        >
          <Text tone={on ? 'default' : 'muted'} className="font-medium">
            {metric.label}
          </Text>
          <span className={i === 0 ? 'type-metric-lead' : 'type-metric'}>
            {metric.format(metric.of(current))}
          </span>
          <Delta
            change={changeIn(metric, current, previous)}
            unit={metric.unit}
            lowerIsBetter={metric.lowerIsBetter}
            sayWorse
          />
        </button>
      );
    })}
  </div>
);
