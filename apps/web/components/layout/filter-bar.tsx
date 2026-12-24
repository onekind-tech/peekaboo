import { ValueIcon } from '@/components/common/value-icon';
import { RangePicker } from '@/components/layout/range-picker';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Text } from '@/components/ui/text';
import { useTimezone } from '@/hooks/use-timezone';
import { useView } from '@/hooks/use-view';
import { FILTER_KINDS, FILTER_LABELS, valueLabel, type FilterKind } from '@/lib/dimensions';
import { useBreakdown, useEvents } from '@onekind/peekaboo-api-client/react';
import { Format } from '@onekind/peekaboo-shared';
import { ChevronLeftIcon, ListFilterIcon, XIcon } from 'lucide-react';
import { useState } from 'react';

export function FilterBar() {
  const { filters, removeFilter, clearFilters } = useView();
  return (
    <div className="shell flex flex-wrap items-center gap-2 border-b py-2 desk:min-h-[61px] desk:py-3">
      <RangePicker timezone={useTimezone()} />
      <AddFilter />
      {filters.map(({ kind, value }) => {
        const label = valueLabel(kind, value);
        return (
          <span
            key={kind}
            className="inline-flex h-11 max-w-[300px] items-center gap-1 rounded-md bg-bar pr-1 pl-3 desk:h-9"
          >
            <Text className="shrink-0">{FILTER_LABELS[kind]}:</Text>
            <Text className="truncate font-semibold" title={label}>
              <ValueIcon kind={kind} value={value} />
              {label}
            </Text>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove filter ${FILTER_LABELS[kind]}: ${label}`}
              className="size-9 hover:bg-bar-hover desk:size-7"
              onClick={() => removeFilter(kind)}
            >
              <XIcon className="size-4" />
            </Button>
          </span>
        );
      })}
      {filters.length > 0 && (
        <Button variant="ghost" onClick={clearFilters}>
          Clear all
        </Button>
      )}
    </div>
  );
}

function AddFilter() {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<FilterKind | null>(null);
  const toggle = (next: boolean) => {
    setOpen(next);
    if (next) setKind(null);
  };
  return (
    <Popover open={open} onOpenChange={toggle}>
      <PopoverTrigger render={<Button variant="outline" />}>
        <ListFilterIcon />
        Filter
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={8} className="w-72 gap-0 p-0">
        {kind ? (
          <FilterValues kind={kind} onBack={() => setKind(null)} onDone={() => setOpen(false)} />
        ) : (
          <Command key="kinds">
            <CommandInput autoFocus placeholder="Filter by" aria-label="Filter by" />
            <CommandList className="pt-1">
              <CommandEmpty>No such filter</CommandEmpty>
              {FILTER_KINDS.map((k) => (
                <CommandItem
                  key={k}
                  className="min-h-11 text-base desk:min-h-9"
                  onSelect={() => setKind(k)}
                >
                  {FILTER_LABELS[k]}
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        )}
      </PopoverContent>
    </Popover>
  );
}

interface FilterValuesProps {
  kind: FilterKind;
  onBack: () => void;
  onDone: () => void;
}

const FilterValues = ({ kind, onBack, onDone }: FilterValuesProps) => (
  <>
    <Button variant="ghost" className="m-1 mb-0 justify-start px-2" onClick={onBack}>
      <ChevronLeftIcon />
      {FILTER_LABELS[kind]}
    </Button>
    {kind === 'event' ? <EventValues onDone={onDone} /> : <Values kind={kind} onDone={onDone} />}
  </>
);

function EventValues({ onDone }: { onDone: () => void }) {
  const events = useEvents({ ...useView().query, event: undefined });
  return <ValueList kind="event" rows={events.data} onDone={onDone} />;
}

// Known limit: offers the 200 largest values. The full lists can search all of them.
function Values({ kind, onDone }: { kind: Exclude<FilterKind, 'event'>; onDone: () => void }) {
  const { query } = useView();
  const values = useBreakdown({ ...query, [kind]: undefined, by: kind, limit: '200' });
  return <ValueList kind={kind} rows={values.data?.rows} onDone={onDone} />;
}

interface ValueListProps {
  kind: FilterKind;
  rows?: Array<{ name: string; country?: string; visitors: number }>;
  onDone: () => void;
}

function ValueList({ kind, rows, onDone }: ValueListProps) {
  const { setFilter } = useView();
  return (
    <Command>
      <CommandInput
        autoFocus
        placeholder="Search values"
        aria-label={`Search ${FILTER_LABELS[kind]} values`}
      />
      <CommandList className="pt-1">
        <CommandEmpty>{rows ? 'Nothing recorded in this period' : 'Loading'}</CommandEmpty>
        {rows?.map(({ name, country, visitors }) => {
          const label = valueLabel(kind, name, country);
          return (
            <CommandItem
              key={label}
              value={label}
              className="min-h-11 text-base desk:min-h-9"
              onSelect={() => {
                setFilter(kind, name, country);
                onDone();
              }}
            >
              <Text className="truncate" title={label}>
                <ValueIcon kind={kind} value={name} country={country} />
                {label}
              </Text>
              <CommandShortcut className="text-sm tracking-normal">
                {Format.count(visitors)}
              </CommandShortcut>
            </CommandItem>
          );
        })}
      </CommandList>
    </Command>
  );
}
