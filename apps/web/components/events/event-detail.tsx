import { BackLink } from '@/components/common/back-link';
import { TabStrip } from '@/components/common/tab-strip';
import { GoalSwitch } from '@/components/events/goal-switch';
import { BarCell, HeadCell, NumberCell, TableSkeleton } from '@/components/stats/data-table';
import { changeOf, Delta } from '@/components/stats/delta';
import { METRICS } from '@/components/stats/metrics';
import { DidNotLoad, NothingMatches, StateMessage } from '@/components/stats/state-message';
import { TimeChart } from '@/components/stats/time-chart';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { useView } from '@/hooks/use-view';
import { rangeLabel } from '@/lib/ranges';
import type { EventPropView } from '@onekind/peekaboo-api-client';
import { useEvent, useEventProps, useStats } from '@onekind/peekaboo-api-client/react';
import { Format } from '@onekind/peekaboo-shared';

export function EventDetail({ name }: { name: string }) {
  const view = useView();
  const event = useEvent(view.query, name);
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex basis-full">
          <BackLink href={view.hrefTo('events')}>All events</BackLink>
        </div>
        <Text as="h1" variant="title" className="mr-auto min-w-0 break-words">
          {name}
        </Text>
        {event.data && (
          <span className="flex items-center gap-2.5 font-medium">
            Goal
            <GoalSwitch site={view.site} name={name} goal={event.data.goal} />
          </span>
        )}
        <Button variant="outline" onClick={() => view.setFilter('event', name)}>
          Filter by this event
        </Button>
      </div>
      <Detail name={name} event={event} />
    </>
  );
}

function Detail({ name, event }: { name: string; event: ReturnType<typeof useEvent> }) {
  const view = useView();
  const stats = useStats(view.query);
  const props = useEventProps(view.query, name);
  const retry = () => {
    void event.refetch();
    void stats.refetch();
    void props.refetch();
  };

  if (event.isError || stats.isError || props.isError) return <DidNotLoad onRetry={retry} />;
  if (event.isPending || stats.isPending || props.isPending) return <TableSkeleton />;

  const { current, previous, previousSeries, series, unit } = event.data;
  if (!current.count) {
    if (view.filters.length) return <NothingMatches onClear={view.clearFilters} />;
    return (
      <StateMessage eyes={{ state: 'shut' }} title={`No ${name} in this period`}>
        Nobody on {view.site} sent this event. Choose a longer date range to look further back.
      </StateMessage>
    );
  }

  const rateNow = current.visitors / (stats.data.current.visitors || 1);
  const rateBefore = previous.visitors / (stats.data.previous.visitors || 1);
  const change = (now: number, before: number) => (previousSeries ? changeOf(now, before) : null);
  return (
    <>
      <div className="flex flex-wrap gap-x-16 gap-y-4 border-b pb-5">
        <Figure
          label="Unique visitors"
          value={Format.count(current.visitors)}
          change={change(current.visitors, previous.visitors)}
        />
        <Figure
          label="Total events"
          value={Format.count(current.count)}
          change={change(current.count, previous.count)}
        />
        <Figure
          label="Conversion rate"
          value={Format.share(rateNow)}
          change={change(rateNow, rateBefore)}
        />
      </div>
      <TimeChart
        title={`Visitors who sent ${name}`}
        metric={METRICS[0]}
        unit={unit}
        series={series.map(({ ts, visitors }) => ({ ts, value: visitors }))}
        previous={previousSeries && previousSeries.map(({ visitors }) => visitors)}
        rangeLabel={rangeLabel(view.period)}
      />
      {props.data.length > 0 && <Properties rows={props.data} senders={current.visitors} />}
    </>
  );
}

const Figure = (props: { label: string; value: string; change: number | null }) => (
  <div className="flex flex-col gap-0.5">
    <Text tone="muted" className="font-medium">
      {props.label}
    </Text>
    <Text variant="metric">{props.value}</Text>
    <Delta change={props.change} sayWorse />
  </div>
);

function Properties({ rows, senders }: { rows: EventPropView[]; senders: number }) {
  const keys = [...new Set(rows.map((row) => row.key))];
  return (
    <Tabs defaultValue={keys[0]} className="gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Text as="h2" variant="section">
          Breakdown by property
        </Text>
        <TabStrip label="Property" tabs={keys.map((key) => ({ value: key, label: key }))} />
      </div>
      {keys.map((key) => {
        const values = rows.filter((row) => row.key === key);
        const most = values[0]?.visitors ?? 1;
        return (
          <TabsContent key={key} value={key} className="text-base">
            <Table className="table-fixed">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <HeadCell>{key}</HeadCell>
                  <HeadCell className="w-1/5 desk:w-[12%]">Visitors</HeadCell>
                  <HeadCell className="w-1/5 desk:w-[12%]">Share</HeadCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {values.map((row) => (
                  <TableRow key={row.value} className="border-grid hover:bg-transparent">
                    <BarCell label={row.value || '(empty)'} bar={row.visitors / most} />
                    <NumberCell className="font-semibold">{Format.count(row.visitors)}</NumberCell>
                    <NumberCell className="text-muted-foreground">
                      {Format.percent(row.visitors / senders)}
                    </NumberCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
