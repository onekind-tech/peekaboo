import {
  DIMENSIONS,
  RANGES,
  SORTS,
  type Dimension,
  type TopDimension,
} from '@onekind/peekaboo-contracts';
import { Time } from '@onekind/peekaboo-shared';
import { z } from 'zod';
import type { Unit } from '../../domains/stats/period.ts';
import type {
  BreakdownRow,
  ExportRow,
  StatsCounts,
} from '../../domains/stats/stats-repository/stats.repository.ts';

const Day = z.iso.date().refine((day) => day >= '2020-01-01', 'Pick a day from 2020 onwards');
const Filter = z.string().optional();
const filters = Object.fromEntries(DIMENSIONS.map((d) => [d, Filter])) as Record<
  Dimension,
  typeof Filter
>;

const query = {
  range: z.enum(RANGES).default('7d'),
  // Days in the chosen timezone, both included, read only for a custom range.
  from: Day.optional(),
  to: Day.optional(),
  // An empty source is direct traffic, so a filter left out differs from an empty one.
  ...filters,
  event: Filter,
};

// Some timezones are up to 14 hours ahead, so tomorrow in UTC may already be today.
const customIsValid = ({ range, from, to }: { range: string; from?: string; to?: string }) =>
  range !== 'custom' ||
  (from !== undefined &&
    to !== undefined &&
    from <= to &&
    Date.parse(from) <= Date.now() + Time.DAY);
const INVALID = 'A custom range needs from and to, in that order, starting no later than today';

const site = z.string().min(1);

export const RequestStatsQueryDto = z.object({ site, ...query }).refine(customIsValid, INVALID);
export type RequestStatsQueryDto = z.infer<typeof RequestStatsQueryDto>;

export const RequestBreakdownQueryDto = z
  .object({
    site,
    ...query,
    by: z.enum(DIMENSIONS),
    search: z.string().max(200).default(''),
    sort: z.enum(SORTS).default('visitors'),
    limit: z.coerce.number().int().min(1).max(1000).default(50),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .refine(customIsValid, INVALID);
export type RequestBreakdownQueryDto = z.infer<typeof RequestBreakdownQueryDto>;

export const RequestSiteQueryDto = z.object({ site });

export interface ResponseLastVisitDto {
  // Null until the first visit arrives.
  lastHitAt: number | null;
}

export interface ResponseOnlineDto {
  visitors: number;
}

export interface ResponseStatsTotalsDto {
  visitors: number;
  views: number;
  visits: number;
  bounceRate: number;
  avgVisitMs: number;
}

export interface ResponseStatsPointDto extends ResponseStatsTotalsDto {
  // A wall time of the chosen timezone, to be shown as if it were UTC.
  ts: number;
}

export interface ResponseStatsRowDto {
  name: string;
  visitors: number;
  views: number;
}

export interface ResponseStatsDto {
  current: ResponseStatsTotalsDto;
  previous: ResponseStatsTotalsDto;
  unit: Unit;
  series: ResponseStatsPointDto[];
  // Null when nothing was recorded in the earlier period.
  previousSeries: ResponseStatsPointDto[] | null;
  top: Record<TopDimension, ResponseStatsRowDto[]>;
}

export interface ResponseBreakdownRowDto extends ResponseStatsTotalsDto {
  name: string;
  country: string;
}

export interface ResponseBreakdownDto {
  total: number;
  // Visitors of the largest row, on whichever page it is.
  most: number;
  rows: ResponseBreakdownRowDto[];
}

export interface ResponseSiteStatsDto {
  host: string;
  publicId: string | null;
  // Null until the first visit arrives.
  lastHitAt: number | null;
  visitors: number;
  previousVisitors: number;
  hours: number[];
}

export const toResponseStatsTotalsDto = (counts?: StatsCounts): ResponseStatsTotalsDto => ({
  visitors: counts?.visitors ?? 0,
  views: counts?.views ?? 0,
  visits: counts?.visits ?? 0,
  bounceRate: counts?.visits ? counts.bounces / counts.visits : 0,
  avgVisitMs: counts?.visits ? counts.visitMs / counts.visits : 0,
});

export const toResponseStatsPointDto = (
  ts: number,
  counts?: StatsCounts,
): ResponseStatsPointDto => ({ ts, ...toResponseStatsTotalsDto(counts) });

export const toResponseStatsRowDto = (
  row: StatsCounts & { name: string | number },
): ResponseStatsRowDto => ({ name: String(row.name), visitors: row.visitors, views: row.views });

export const toResponseBreakdownDto = (rows: BreakdownRow[]): ResponseBreakdownDto => ({
  total: rows[0]?.total ?? 0,
  most: rows[0]?.most ?? 0,
  rows: rows.map((row) => ({
    name: row.name,
    country: row.country,
    ...toResponseStatsTotalsDto(row),
  })),
});

const EXPORT_COLUMNS = [
  'day',
  'path',
  'source',
  'country',
  'device',
  'visitors',
  'views',
] as const satisfies ReadonlyArray<keyof ExportRow>;

// Visitors write some of these values, so none may start a formula in a spreadsheet.
const toCell = (value: string | number): string =>
  `"${String(value)
    .replace(/^[=+\-@\t\r]/, "'$&")
    .replaceAll('"', '""')}"`;

export const toExportCsv = (rows: ExportRow[]): string =>
  [EXPORT_COLUMNS, ...rows.map((row) => EXPORT_COLUMNS.map((column) => row[column]))]
    .map((cells) => `${cells.map(toCell).join(',')}\r\n`)
    .join('');
