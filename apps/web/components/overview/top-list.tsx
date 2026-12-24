import { ValueIcon } from '@/components/common/value-icon';
import { DataRow } from '@/components/stats/data-row';
import { Text } from '@/components/ui/text';
import { valueLabel, type FilterKind } from '@/lib/dimensions';
import { cn } from '@/lib/utils';
import { Format } from '@onekind/peekaboo-shared';
import Link from 'next/link';

interface Row {
  name: string;
  visitors: number;
  views?: number;
}

interface TopListProps {
  title: string;
  kind: FilterKind;
  // The full list. The public dashboard has none.
  href?: string;
  rows: Row[];
  wide?: boolean;
  onPick?: (kind: FilterKind, value: string) => void;
  detail?: { label: string; of: (row: Row) => string };
}

// The longest bar stops here, so it stays clear of the numbers.
const LONGEST_BAR = 0.62;
const VIEWS = { label: 'Views', of: (row: Row) => Format.count(row.views ?? 0) };

export function TopList({
  title,
  kind,
  href,
  rows,
  wide = false,
  onPick,
  detail = VIEWS,
}: TopListProps) {
  const most = rows[0]?.visitors ?? 1;
  return (
    <section
      className={cn('flex min-w-0 flex-col gap-0.5', wide ? 'desk:col-span-3' : 'desk:col-span-2')}
    >
      <div className="mb-1 flex items-baseline gap-2 border-b pb-1.5">
        <Text as="h2" variant="note" tone="muted" className="flex-1 font-semibold">
          {title}
        </Text>
        <Text variant="note" tone="muted" className="w-14 text-right">
          Visitors
        </Text>
        <Text variant="note" tone="muted" className="w-14 text-right">
          {detail.label}
        </Text>
      </div>
      {rows.slice(0, 5).map((row) => (
        <DataRow
          key={row.name}
          label={valueLabel(kind, row.name)}
          icon={<ValueIcon kind={kind} value={row.name} />}
          value={Format.count(row.visitors)}
          detail={detail.of(row)}
          bar={(row.visitors / most) * LONGEST_BAR}
          onPick={onPick && (() => onPick(kind, row.name))}
        />
      ))}
      {rows.length === 0 && (
        <Text as="p" tone="muted" className="py-2">
          None in this period
        </Text>
      )}
      {href && (
        <Link href={href} className="self-start pt-2 font-medium text-link hover:underline">
          All {title.toLowerCase()}
        </Link>
      )}
    </section>
  );
}
