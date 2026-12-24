import { TopList } from '@/components/overview/top-list';
import { MetricTabs } from '@/components/stats/metric-tabs';
import { METRICS } from '@/components/stats/metrics';
import { TimeChart } from '@/components/stats/time-chart';
import type { View } from '@/hooks/use-view';
import type { EventView, StatsView } from '@onekind/peekaboo-api-client';
import { Format } from '@onekind/peekaboo-shared';
import { useState } from 'react';

interface ReportProps {
  stats: Omit<StatsView, 'online'>;
  events: EventView[];
  rangeLabel: string;
  // Left out on the public dashboard, which has no sections and no filters.
  view?: Pick<View, 'hrefTo' | 'setFilter'>;
}

export function Report({ stats, events, rangeLabel, view }: ReportProps) {
  const [metric, setMetric] = useState(METRICS[0]);
  const { current, previous, previousSeries, top } = stats;
  const list = (section: string) => ({ href: view?.hrefTo(section), onPick: view?.setFilter });
  return (
    <>
      <div className="flex flex-col gap-4">
        <MetricTabs
          current={current}
          previous={previousSeries && previous}
          selected={metric}
          onSelect={setMetric}
        />
        <TimeChart
          title={metric.label}
          metric={metric}
          unit={stats.unit}
          series={stats.series.map((point) => ({ ts: point.ts, value: metric.of(point) }))}
          previous={previousSeries && previousSeries.map((point) => metric.of(point))}
          rangeLabel={rangeLabel}
        />
      </div>
      <div className="grid gap-7 desk:grid-cols-6 desk:gap-x-10 desk:gap-y-8">
        <TopList title="Pages" kind="path" rows={top.path} wide {...list('pages')} />
        <TopList title="Sources" kind="source" rows={top.source} wide {...list('sources')} />
        <TopList title="Countries" kind="country" rows={top.country} {...list('locations')} />
        <TopList title="Devices" kind="device" rows={top.device} {...list('devices')} />
        <TopList
          title="Events"
          kind="event"
          rows={events}
          detail={{ label: 'Rate', of: (row) => Format.percent(row.visitors / current.visitors) }}
          {...list('events')}
        />
      </div>
    </>
  );
}
