'use client';

import { CodeBlock } from '@/components/common/code-block';
import { CopyButton } from '@/components/common/copy-button';
import { EventDetail } from '@/components/events/event-detail';
import { GoalSwitch } from '@/components/events/goal-switch';
import { BarCell, HeadCell, NumberCell, TableSkeleton } from '@/components/stats/data-table';
import { Refreshing } from '@/components/stats/refreshing';
import { DidNotLoad, NothingMatches, StateMessage } from '@/components/stats/state-message';
import { Table, TableBody, TableHeader, TableRow } from '@/components/ui/table';
import { Text } from '@/components/ui/text';
import { useView } from '@/hooks/use-view';
import { EVENT_CALL } from '@/lib/links';
import { useEvents, useStats } from '@onekind/peekaboo-api-client/react';
import { Format } from '@onekind/peekaboo-shared';

export function Events() {
  const name = useView().param('name');
  if (name) return <EventDetail key={name} name={name} />;
  return (
    <>
      <div className="flex flex-col gap-1">
        <Text as="h1" variant="title">
          Events
        </Text>
        <Text as="p" tone="muted">
          Conversion rate is the share of all visitors who sent the event. Turn on Goal for the
          events that matter most.
        </Text>
      </div>
      <EventList />
    </>
  );
}

function EventList() {
  const view = useView();
  const stats = useStats(view.query);
  const events = useEvents(view.query);
  const retry = () => {
    void stats.refetch();
    void events.refetch();
  };

  if (stats.isError || events.isError) return <DidNotLoad onRetry={retry} />;
  if (stats.isPending || events.isPending) return <TableSkeleton />;
  if (events.data.length === 0) {
    if (view.filters.length) return <NothingMatches onClear={view.clearFilters} />;
    return (
      <StateMessage eyes={{ state: 'shut' }} title="No events yet" action={<SendEvent />}>
        Send your first event from {view.site} and it shows up here within a few seconds.
      </StateMessage>
    );
  }

  const everyone = stats.data.current.visitors || 1;
  const most = events.data[0]?.visitors || 1;
  return (
    <Refreshing on={stats.isPlaceholderData}>
      <Table className="table-fixed">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <HeadCell className="desk:w-[52%]">Event</HeadCell>
            <HeadCell className="w-1/5 desk:w-[13%]">Visitors</HeadCell>
            <HeadCell className="max-desk:hidden desk:w-[12%]">Total</HeadCell>
            <HeadCell className="w-1/5 desk:w-[13%]">
              <span className="max-desk:hidden">Conversion rate</span>
              <span className="desk:hidden">Rate</span>
            </HeadCell>
            <HeadCell className="w-1/5 desk:w-[10%]">Goal</HeadCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {events.data.map((event) => (
            <TableRow key={event.name} className="border-grid hover:bg-transparent">
              <BarCell
                label={event.name}
                bar={event.visitors / most}
                href={view.hrefTo('events', { name: event.name })}
              />
              <NumberCell className="font-semibold">{Format.count(event.visitors)}</NumberCell>
              <NumberCell className="text-muted-foreground max-desk:hidden">
                {Format.count(event.count)}
              </NumberCell>
              <NumberCell>{Format.share(event.visitors / everyone)}</NumberCell>
              <NumberCell>
                <GoalSwitch site={view.site} name={event.name} goal={event.goal} />
              </NumberCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <SendEvent />
    </Refreshing>
  );
}

const SendEvent = () => (
  <div className="flex w-full max-w-[620px] flex-col gap-2">
    <Text as="h2" variant="section">
      Send an event
    </Text>
    <Text as="p" tone="muted">
      Call this from your site when something happens. Properties are optional.
    </Text>
    <div className="flex items-start gap-2">
      <CodeBlock className="flex-1 px-3 py-[7px]">{EVENT_CALL}</CodeBlock>
      <CopyButton text={EVENT_CALL} />
    </div>
  </div>
);
