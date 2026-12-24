import { Area, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCompact, formatNumber, formatTime } from "@/lib/format";
import type { Point } from "@/lib/stats";

const config = {
  visitors: { label: "Visitors", color: "var(--chart-1)" },
  views: { label: "Pageviews", color: "var(--chart-2)" },
} satisfies ChartConfig;

const dot = { r: 5, strokeWidth: 2, stroke: "var(--card)" };

export function TrafficChart({ series, hourly }: { series: Point[]; hourly: boolean }) {
  return (
    <div>
      <ChartContainer config={config} className="aspect-auto h-64 w-full">
        <ComposedChart data={series} margin={{ left: 0, right: 8, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="ts" tickFormatter={(ts) => formatTime(ts, hourly)} tickLine={false} minTickGap={40} />
          <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={40} tickFormatter={formatCompact} />
          <ChartTooltip
            content={<ChartTooltipContent indicator="line" labelFormatter={(_, items) => formatTime(items[0].payload.ts, hourly)} />}
          />
          <Area dataKey="visitors" stroke="var(--color-visitors)" fill="var(--color-visitors)" fillOpacity={0.1} strokeWidth={2} activeDot={dot} isAnimationActive={false} />
          <Line dataKey="views" stroke="var(--color-views)" strokeWidth={2} dot={false} activeDot={dot} isAnimationActive={false} />
        </ComposedChart>
      </ChartContainer>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted-foreground">Show as table</summary>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{hourly ? "Hour" : "Day"}</TableHead>
              <TableHead className="text-right">Visitors</TableHead>
              <TableHead className="text-right">Pageviews</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {series.map((p) => (
              <TableRow key={p.ts}>
                <TableCell>{formatTime(p.ts, hourly)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(p.visitors)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(p.views)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </details>
    </div>
  );
}
