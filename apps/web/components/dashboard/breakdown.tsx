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
import { DIMENSION_LABELS, valueLabel } from '@/lib/dimensions';
import type { StatsRow } from '@peekaboo/api-client';
import type { Dimension } from '@peekaboo/contracts';
import { Format } from '@peekaboo/shared';

export function Breakdown({
  dimension,
  rows,
  active,
  onSelect,
  className,
}: {
  dimension: Dimension;
  rows: StatsRow[];
  active: string | undefined;
  onSelect: (value: string) => void;
  className: string;
}) {
  const max = Math.max(1, ...rows.map((row) => row.visitors));
  return (
    <Card className={className}>
      <CardContent>
        <Table className="table-fixed">
          <TableHeader>
            <TableRow className="border-0 hover:bg-transparent">
              <TableHead className="px-0 font-semibold">
                {DIMENSION_LABELS[dimension].many}
              </TableHead>
              <TableHead className="w-20 text-right font-normal text-muted-foreground">
                Visitors
              </TableHead>
              <TableHead className="w-16 pr-0 text-right font-normal text-muted-foreground">
                Views
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const label = valueLabel(dimension, row.name);
              return (
                <TableRow key={row.name} className="border-0 hover:bg-transparent">
                  <TableCell className="p-0.5 pl-0">
                    <button
                      type="button"
                      title={label}
                      aria-pressed={active === row.name}
                      onClick={() => onSelect(row.name)}
                      className="relative block w-full cursor-pointer truncate rounded-r px-2 py-1 text-left hover:underline focus-visible:outline-2 focus-visible:outline-ring aria-pressed:font-semibold"
                    >
                      <span
                        className="absolute inset-y-0 left-0 rounded-r bg-chart-1/15"
                        style={{ width: `${(row.visitors / max) * 100}%` }}
                      />
                      <span className="relative">{label}</span>
                    </button>
                  </TableCell>
                  <TableCell className="py-0.5 text-right tabular-nums">
                    {Format.count(row.visitors)}
                  </TableCell>
                  <TableCell className="py-0.5 pr-0 text-right text-muted-foreground tabular-nums">
                    {Format.count(row.views)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {rows.length === 0 && (
          <Text as="p" tone="muted" className="py-2">
            No data for this period
          </Text>
        )}
      </CardContent>
    </Card>
  );
}
