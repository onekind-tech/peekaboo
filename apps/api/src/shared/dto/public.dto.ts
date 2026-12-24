import { PRESET_RANGES } from '@onekind/peekaboo-contracts';
import { z } from 'zod';
import type { ResponseEventDto } from './event.dto.ts';
import type { ResponseStatsDto } from './stats.dto.ts';

export const RequestPublicParamDto = z.object({ publicId: z.string().min(1) });

export const RequestPublicQueryDto = z.object({ range: z.enum(PRESET_RANGES).default('7d') });

export interface ResponsePublicDto {
  host: string;
  updatedAt: number;
  timezone: string;
  stats: Omit<ResponseStatsDto, 'online'>;
  events: ResponseEventDto[];
}
