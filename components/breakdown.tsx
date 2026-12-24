import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { displayName, formatNumber, TITLES } from "@/lib/format";
import type { Dimension, Row } from "@/lib/stats";

type Props = {
  dimension: Dimension;
  rows: Row[];
  active: string | null;
  onSelect: (name: string) => void;
  className?: string;
};

export function Breakdown({ dimension, rows, active, onSelect, className }: Props) {
  const max = Math.max(1, ...rows.map((r) => r.visitors));
  return (
    <Card className={className}>
      <CardContent>
        <Table className="table-fixed">
          <TableHeader>
            <TableRow className="border-0 hover:bg-transparent">
              <TableHead className="px-0 font-semibold">{TITLES[dimension].many}</TableHead>
              <TableHead className="w-20 text-right font-normal text-muted-foreground">Visitors</TableHead>
              <TableHead className="w-16 pr-0 text-right font-normal text-muted-foreground">Views</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const label = displayName(dimension, row.name);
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
                  <TableCell className="py-0.5 text-right tabular-nums">{formatNumber(row.visitors)}</TableCell>
                  <TableCell className="py-0.5 pr-0 text-right text-muted-foreground tabular-nums">{formatNumber(row.views)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {rows.length === 0 && <p className="py-2 text-sm text-muted-foreground">No data for this period</p>}
      </CardContent>
    </Card>
  );
}
