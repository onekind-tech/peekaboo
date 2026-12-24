import type { Metric } from '@/components/stats/metrics';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Text } from '@/components/ui/text';
import { axisTicks } from '@/lib/axis';
import type { StatsView } from '@onekind/peekaboo-api-client';
import { Format } from '@onekind/peekaboo-shared';
import { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const MONTH = new Intl.DateTimeFormat('en-GB', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const LABELS: Record<StatsView['unit'], (ts: number) => string> = {
  hour: (ts) => new Date(ts).toISOString().slice(11, 16),
  day: (ts) => Format.utcDay(ts),
  month: (ts) => MONTH.format(ts),
};

type Reading = Pick<Metric, 'label' | 'format' | 'steps'>;

interface TimeChartProps {
  title: string;
  metric: Reading;
  unit: StatsView['unit'];
  series: Array<{ ts: number; value: number }>;
  // Null when there is no earlier period to compare with.
  previous: number[] | null;
  rangeLabel: string;
}

export function TimeChart({ title, metric, unit, series, previous, rangeLabel }: TimeChartProps) {
  const [asTable, setAsTable] = useState(false);
  const points = series.map(({ ts, value }, i) => ({
    i,
    label: LABELS[unit](ts),
    value,
    previous: previous?.[i],
  }));
  const fullTitle = `${title} per ${unit}`;

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1.5">
        <Text as="h2" variant="section" className="mr-auto">
          {fullTitle}
        </Text>
        <Legend label={rangeLabel} className="stroke-chart-1" width={2} />
        {previous && (
          <Legend label="Previous period" className="stroke-chart-prev" width={1.5} dash="4 3" />
        )}
        <Button
          variant="link"
          aria-pressed={asTable}
          onClick={() => setAsTable(!asTable)}
          className="h-7 px-0 text-sm text-link desk:h-7"
        >
          {asTable ? 'Show chart' : 'Show table'}
        </Button>
      </div>
      {asTable ? (
        <PointsTable metric={metric} unit={unit} points={points} title={fullTitle} />
      ) : (
        <Plot metric={metric} points={points} title={fullTitle} />
      )}
    </section>
  );
}

interface Point {
  i: number;
  label: string;
  value: number;
  previous?: number;
}

const Legend = (props: { label: string; className: string; width: number; dash?: string }) => (
  <Text variant="note" tone="muted" className="inline-flex items-center gap-[7px]">
    <svg width="20" height="4" aria-hidden="true">
      <path
        d="M0 2h20"
        strokeWidth={props.width}
        strokeDasharray={props.dash}
        className={props.className}
      />
    </svg>
    {props.label}
  </Text>
);

function Plot({ metric, points, title }: { metric: Reading; points: Point[]; title: string }) {
  const max = Math.max(...points.flatMap((p) => [p.value, p.previous ?? 0]));
  const ticks = axisTicks(max, metric.steps);
  const every = Math.ceil(points.length / 6);
  return (
    <div className="h-[280px]" role="group" aria-label={`${title}. Use the arrow keys to read it.`}>
      <ResponsiveContainer>
        <AreaChart data={points} margin={{ top: 18, right: 0, bottom: 0, left: 0 }}>
          <CartesianGrid
            vertical={false}
            horizontal={({ key, y1 }) => (
              <line key={key} x1="0" x2="100%" y1={y1} y2={y1} className="stroke-grid" />
            )}
          />
          <XAxis
            dataKey="i"
            type="number"
            domain={[-0.5, points.length - 0.5]}
            ticks={points.filter((p) => p.i % every === 0).map((p) => p.i)}
            tickFormatter={(i: number) => points[i]?.label ?? ''}
            tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }}
            tickMargin={5}
            height={28}
            interval={0}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            width={44}
            domain={[0, ticks.at(-1) ?? 1]}
            ticks={ticks}
            interval={0}
            axisLine={false}
            tickLine={false}
            tick={({ y, payload }) => (
              <text x={0} y={Number(y) - 5} fontSize={12} className="fill-muted-foreground">
                {metric.format(Number(payload.value))}
              </text>
            )}
          />
          <Tooltip
            isAnimationActive={false}
            cursor={{ stroke: 'var(--input)' }}
            content={({ active, payload }) => {
              const point = points[(payload[0]?.payload as Point | undefined)?.i ?? -1];
              return active && point ? <PointCard metric={metric} point={point} /> : null;
            }}
          />
          <Area
            dataKey="value"
            type="linear"
            stroke="var(--chart-1)"
            strokeWidth={2}
            fill="var(--chart-area)"
            fillOpacity={1}
            isAnimationActive={false}
            activeDot={{ r: 4, stroke: 'var(--background)', strokeWidth: 2 }}
          />
          <Line
            dataKey="previous"
            type="linear"
            stroke="var(--chart-prev)"
            strokeWidth={1.5}
            strokeDasharray="4 3"
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const PointCard = ({ metric, point }: { metric: Reading; point: Point }) => (
  <div className="flex flex-col rounded-md border bg-popover px-3 py-2 whitespace-nowrap shadow-pop">
    <Text variant="note" className="font-semibold">
      {metric.label} {metric.format(point.value)}
    </Text>
    <Text variant="note" tone="muted">
      {point.label} UTC
    </Text>
    {point.previous !== undefined && (
      <Text variant="note" tone="muted">
        {metric.format(point.previous)} previous period
      </Text>
    )}
  </div>
);

const PointsTable = (props: { metric: Reading; unit: string; points: Point[]; title: string }) => {
  const compared = props.points.some((point) => point.previous !== undefined);
  return (
    <div className="max-h-[280px] overflow-y-auto">
      <Table aria-label={props.title}>
        <TableHeader>
          <TableRow>
            <TableHead className="capitalize">{props.unit}</TableHead>
            <TableHead className="text-right">{props.metric.label}</TableHead>
            {compared && <TableHead className="text-right">Previous period</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {props.points.map((point) => (
            <TableRow key={point.i}>
              <TableCell>{point.label}</TableCell>
              <TableCell className="text-right font-semibold">
                {props.metric.format(point.value)}
              </TableCell>
              {point.previous !== undefined && (
                <TableCell className="text-right text-muted-foreground">
                  {props.metric.format(point.previous)}
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
