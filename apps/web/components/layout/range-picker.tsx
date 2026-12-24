import { menuItem } from '@/components/layout/menu-item';
import { Button, buttonVariants } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Text } from '@/components/ui/text';
import { useView } from '@/hooks/use-view';
import { RANGE_LABELS, rangeDates, rangeLabel, type Period } from '@/lib/ranges';
import { cn } from '@/lib/utils';
import { PRESET_RANGES } from '@onekind/peekaboo-contracts';
import { Clock, Format } from '@onekind/peekaboo-shared';
import { CalendarIcon, ChevronDownIcon } from 'lucide-react';
import { useState } from 'react';

// The calendar works in the browser's dates. This one has the same name as today in the timezone.
const todayIn = (timezone: string) => {
  const now = new Date(new Clock(timezone).toWall(Date.now()));
  return new Date(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
};
const pad = (n: number) => String(n).padStart(2, '0');
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayLabel = (d: Date) => Format.utcDay(Date.parse(isoDay(d)));

interface RangePickerProps {
  timezone: string;
  presetsOnly?: boolean;
}

export function RangePicker({ timezone, presetsOnly = false }: RangePickerProps) {
  const { period, setPeriod } = useView();
  const [open, setOpen] = useState(false);
  const choose = (next: Period) => {
    setPeriod(next);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="outline" />}>
        <CalendarIcon />
        {rangeLabel(period)}
        <Text tone="muted" className="font-normal max-desk:hidden">
          {rangeDates(period, timezone)}
        </Text>
        <ChevronDownIcon />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={8}
        className="w-[calc(100vw-2rem)] flex-col gap-1.5 p-1.5 text-base desk:w-auto desk:flex-row"
      >
        <div className="desk:w-40">
          {PRESET_RANGES.map((range) => (
            <button
              key={range}
              type="button"
              aria-pressed={range === period.range}
              className={menuItem}
              onClick={() => choose({ range })}
            >
              {RANGE_LABELS[range]}
            </button>
          ))}
        </div>
        {!presetsOnly && <CustomRange timezone={timezone} onApply={choose} />}
      </PopoverContent>
    </Popover>
  );
}

interface CustomRangeProps {
  timezone: string;
  onApply: (period: Period) => void;
}

function CustomRange({ timezone, onApply }: CustomRangeProps) {
  const [from, setFrom] = useState<Date>();
  const [to, setTo] = useState<Date>();
  const today = todayIn(timezone);

  const pick = (day: Date) => {
    if (from && !to && day >= from) {
      setTo(day);
    } else {
      setFrom(day);
      setTo(undefined);
    }
  };
  const hint = !from
    ? 'Pick a start day'
    : to
      ? `${dayLabel(from)} to ${dayLabel(to)}`
      : `${dayLabel(from)}, pick an end day`;
  const arrow = cn(buttonVariants({ variant: 'outline' }), 'size-8 p-0 desk:size-8');

  return (
    <div className="w-60 px-2 py-1.5">
      <Calendar
        mode="range"
        selected={{ from, to }}
        onSelect={(_, day) => pick(day)}
        disabled={{ after: today }}
        endMonth={today}
        today={today}
        weekStartsOn={1}
        showOutsideDays={false}
        formatters={{
          formatCaption: (month) => Format.utcDate(Date.parse(isoDay(month))).slice(2),
        }}
        className="p-0 [--cell-radius:var(--radius-sm)] [--cell-size:--spacing(8)]"
        classNames={{
          month: 'flex w-full flex-col gap-1.5',
          week: 'mt-0.5 flex w-full',
          today: '',
          button_previous: arrow,
          button_next: arrow,
        }}
      />
      <div className="mt-2 flex items-center justify-between gap-2">
        <Text variant="note" tone="muted" aria-live="polite">
          {hint}
        </Text>
        <Button
          size="sm"
          className="h-8 px-3 text-base"
          disabled={!from || !to}
          onClick={() =>
            from && to && onApply({ range: 'custom', from: isoDay(from), to: isoDay(to) })
          }
        >
          Apply
        </Button>
      </div>
      <Text as="p" variant="caption" tone="muted" className="mt-2">
        Days are in {Format.timezone(timezone)}.
      </Text>
    </div>
  );
}
