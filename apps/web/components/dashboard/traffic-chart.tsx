import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { StatsPoint } from '@peekaboo/api-client';
import { Format } from '@peekaboo/shared';
import { Area, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts';

const CONFIG = {
  visitors: { label: 'Visitors', color: 'var(--chart-1)' },
  views: { label: 'Pageviews', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const ACTIVE_DOT = { r: 5, strokeWidth: 2, stroke: 'var(--card)' };

export function TrafficChart({ series, hourly }: { series: StatsPoint[]; hourly: boolean }) {
  const label = (ts: number) => (hourly ? Format.clock(ts) : Format.utcDay(ts));
  return (
    <div>
      <ChartContainer config={CONFIG} className="aspect-auto h-64 w-full">
        <ComposedChart data={series} margin={{ left: 0, right: 8, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="ts" tickFormatter={label} tickLine={false} minTickGap={40} />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            width={40}
            tickFormatter={(n: number) => Format.compact(n)}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                indicator="line"
                labelFormatter={(_, items) => {
                  const point = items[0]?.payload as StatsPoint | undefined;
                  return point && label(point.ts);
                }}
              />
            }
          />
          <Area
            dataKey="visitors"
            stroke="var(--color-visitors)"
            fill="var(--color-visitors)"
            fillOpacity={0.1}
            strokeWidth={2}
            activeDot={ACTIVE_DOT}
            isAnimationActive={false}
          />
          <Line
            dataKey="views"
            stroke="var(--color-views)"
            strokeWidth={2}
            dot={false}
            activeDot={ACTIVE_DOT}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ChartContainer>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted-foreground">Show as table</summary>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{hourly ? 'Hour' : 'Day'}</TableHead>
              <TableHead className="text-right">Visitors</TableHead>
              <TableHead className="text-right">Pageviews</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {series.map((point) => (
              <TableRow key={point.ts}>
                <TableCell>{label(point.ts)}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {Format.count(point.visitors)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {Format.count(point.views)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </details>
    </div>
  );
}
