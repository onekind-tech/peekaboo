import { z } from 'zod';
import type {
  EventCount,
  EventPropCount,
} from '../../domains/events/event-repository/event.repository.ts';

const MAX_PROPS = 10;

export const RequestRecordEventDto = z.object({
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

export interface ResponseEventDto {
  name: string;
  visitors: number;
  count: number;
}

export interface ResponseEventPropDto {
  key: string;
  value: string;
  visitors: number;
  count: number;
}

export const toResponseEventDto = (row: EventCount): ResponseEventDto => ({
  name: row.name,
  visitors: row.visitors,
  count: row.count,
});

export const toResponseEventPropDto = (row: EventPropCount): ResponseEventPropDto => ({
  key: row.key,
  value: row.value,
  visitors: row.visitors,
  count: row.count,
});
