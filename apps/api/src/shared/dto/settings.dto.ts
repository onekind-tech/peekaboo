import { Clock } from '@onekind/peekaboo-shared';
import { z } from 'zod';

export const RequestSetTimezoneDto = z.object({
  timezone: z
    .string()
    .max(100)
    .refine((name) => Clock.knows(name), 'Choose a timezone such as Europe/London'),
});

export interface ResponseSettingsDto {
  // Null until someone chooses one. Days are in UTC until then.
  timezone: string | null;
}
