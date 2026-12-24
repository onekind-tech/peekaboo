import { ErrorText } from '@/components/common/error-text';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Text } from '@/components/ui/text';
import type { EventView, StatsQuery } from '@peekaboo/api-client';
import { useEventProps, useEvents } from '@peekaboo/api-client/react';
import { Format } from '@peekaboo/shared';
import { ChevronRight } from 'lucide-react';
import { useState } from 'react';

export function Events({ query, visitors }: { query: StatsQuery; visitors: number }) {
  const events = useEvents(query);
  const [open, setOpen] = useState<string>();

  return (
    <Card>
      <CardContent>
        <Table className="table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="px-0 font-semibold">Events</TableHead>
              <TableHead className="w-20 text-right font-normal text-muted-foreground">
                Visitors
              </TableHead>
              <TableHead className="w-20 text-right font-normal text-muted-foreground">
                Total
              </TableHead>
              <TableHead
                title="Share of all visitors who did this"
                className="w-24 pr-0 text-right font-normal text-muted-foreground"
              >
                Conversion
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.data?.map((event) => (
              <EventRows
                key={event.name}
                event={event}
                query={query}
                visitors={visitors}
                open={open === event.name}
                onToggle={() => setOpen(open === event.name ? undefined : event.name)}
              />
            ))}
          </TableBody>
        </Table>
        <ErrorText error={events.error} />
        {events.data?.length === 0 && (
          <Text as="p" tone="muted" className="py-2">
            No events in this period. Record one from your site with{' '}
            <code className="font-mono text-foreground">peekaboo(&apos;signup&apos;)</code>
          </Text>
        )}
      </CardContent>
    </Card>
  );
}

function EventRows({
  event,
  query,
  visitors,
  open,
  onToggle,
}: {
  event: EventView;
  query: StatsQuery;
  visitors: number;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <TableRow className="border-0 hover:bg-transparent">
        <TableCell className="p-0.5 pl-0">
          <button
            type="button"
            aria-expanded={open}
            onClick={onToggle}
            className="flex w-full cursor-pointer items-center gap-1 py-1 text-left hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            <ChevronRight
              className={`size-4 shrink-0 text-muted-foreground ${open ? 'rotate-90' : ''}`}
            />
            <span className="truncate" title={event.name}>
              {event.name}
            </span>
          </button>
        </TableCell>
        <TableCell className="py-0.5 text-right tabular-nums">
          {Format.count(event.visitors)}
        </TableCell>
        <TableCell className="py-0.5 text-right text-muted-foreground tabular-nums">
          {Format.count(event.count)}
        </TableCell>
        <TableCell className="py-0.5 pr-0 text-right tabular-nums">
          {visitors > 0 ? Format.share(event.visitors / visitors) : '–'}
        </TableCell>
      </TableRow>
      {open && <PropRows query={query} name={event.name} />}
    </>
  );
}

function PropRows({ query, name }: { query: StatsQuery; name: string }) {
  const props = useEventProps(query, name);
  if (!props.data || props.data.length === 0) {
    return (
      <TableRow className="border-0 hover:bg-transparent">
        <TableCell colSpan={4} className="py-1 pl-6">
          {props.error ? (
            <ErrorText error={props.error} />
          ) : (
            <Text tone="muted">{props.isPending ? 'Loading…' : 'Sent without properties'}</Text>
          )}
        </TableCell>
      </TableRow>
    );
  }
  return props.data.map((prop) => (
    <TableRow
      key={JSON.stringify([prop.key, prop.value])}
      className="border-0 hover:bg-transparent"
    >
      <TableCell className="truncate py-1 pl-6" title={`${prop.key}: ${prop.value}`}>
        <span className="text-muted-foreground">{prop.key}</span> {prop.value}
      </TableCell>
      <TableCell className="py-1 text-right tabular-nums">{Format.count(prop.visitors)}</TableCell>
      <TableCell className="py-1 text-right text-muted-foreground tabular-nums">
        {Format.count(prop.count)}
      </TableCell>
      <TableCell />
    </TableRow>
  ));
}
