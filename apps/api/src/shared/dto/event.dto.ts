import { z } from 'zod';
import type {
  EventBucket,
  EventCount,
  EventPropCount,
} from '../../domains/events/event-repository/event.repository.ts';
import type { Unit } from '../../domains/stats/period.ts';

const MAX_PROPS = 10;

export const RequestRecordEventDto = z.object({
  siteId: z.string().default(''),
  name: z.string().trim().min(1).max(100),
  props: z
    .record(
      z.string().min(1).max(50),
      z
        .union([z.string(), z.number(), z.boolean()])
        .transform((value) => String(value).slice(0, 200)),
    )
    .refine((props) => Object.keys(props).length <= MAX_PROPS, `at most ${MAX_PROPS} properties`)
    .default({}),
});
export type RequestRecordEventDto = z.infer<typeof RequestRecordEventDto>;

export const RequestEventParamDto = z.object({ name: z.string() });

export const RequestGoalParamDto = z.object({
  host: z.string(),
  name: z.string().trim().min(1).max(100),
});

export interface ResponseEventDto {
  name: string;
  visitors: number;
  count: number;
  goal: boolean;
}

export interface ResponseEventCountsDto {
  visitors: number;
  count: number;
}

export interface ResponseEventPointDto extends ResponseEventCountsDto {
  ts: number;
}

export interface ResponseEventDetailDto {
  goal: boolean;
  unit: Unit;
  current: ResponseEventCountsDto;
  previous: ResponseEventCountsDto;
  series: ResponseEventPointDto[];
  // Null when nothing was recorded in the earlier period.
  previousSeries: ResponseEventPointDto[] | null;
}

export interface ResponseEventPropDto {
  key: string;
  value: string;
  visitors: number;
  count: number;
}

export const toResponseEventDto = (row: EventCount, goal: boolean): ResponseEventDto => ({
  name: row.name,
  visitors: row.visitors,
  count: row.count,
  goal,
});

export const toResponseEventCountsDto = (row?: EventBucket): ResponseEventCountsDto => ({
  visitors: row?.visitors ?? 0,
  count: row?.count ?? 0,
});

export const toResponseEventPointDto = (ts: number, row?: EventBucket): ResponseEventPointDto => ({
  ts,
  ...toResponseEventCountsDto(row),
});

export const toResponseEventPropDto = (row: EventPropCount): ResponseEventPropDto => ({
  key: row.key,
  value: row.value,
  visitors: row.visitors,
  count: row.count,
});
