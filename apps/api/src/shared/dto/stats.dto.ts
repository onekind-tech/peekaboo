import { RANGE_DAYS, type Dimension } from '@peekaboo/contracts';
import { z } from 'zod';
import type { StatsGroup } from '../../domains/stats/stats-repository/stats.repository.ts';

export const RequestStatsQueryDto = z.object({
  site: z.string().min(1),
  days: z.enum(RANGE_DAYS).default('7'),
  // An empty source is direct traffic, so a filter left out differs from an empty one.
  path: z.string().optional(),
  source: z.string().optional(),
  country: z.string().optional(),
  browser: z.string().optional(),
  device: z.string().optional(),
});
export type RequestStatsQueryDto = z.infer<typeof RequestStatsQueryDto>;

export interface ResponseStatsTotalsDto {
  visitors: number;
  views: number;
  visits: number;
  bounceRate: number;
  avgVisitMs: number;
}

export interface ResponseStatsPointDto {
  ts: number;
  visitors: number;
  views: number;
}

export interface ResponseStatsRowDto {
  name: string;
  visitors: number;
  views: number;
}

export interface ResponseStatsDto {
  online: number;
  current: ResponseStatsTotalsDto;
  previous: ResponseStatsTotalsDto;
  series: ResponseStatsPointDto[];
  top: Record<Dimension, ResponseStatsRowDto[]>;
}

export const toResponseStatsTotalsDto = (group?: StatsGroup): ResponseStatsTotalsDto => ({
  visitors: group?.visitors ?? 0,
  views: group?.views ?? 0,
  visits: group?.visits ?? 0,
  bounceRate: group?.visits ? group.bounces / group.visits : 0,
  avgVisitMs: group?.visits ? group.visitMs / group.visits : 0,
});

export const toResponseStatsPointDto = (ts: number, group?: StatsGroup): ResponseStatsPointDto => ({
  ts,
  visitors: group?.visitors ?? 0,
  views: group?.views ?? 0,
});

export const toResponseStatsRowDto = (group: StatsGroup): ResponseStatsRowDto => ({
  name: String(group.name),
  visitors: group.visitors,
  views: group.views,
});
