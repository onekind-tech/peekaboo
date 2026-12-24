import { z } from 'zod';

export const RequestRecordHitDto = z.object({
  path: z
    .string()
    .startsWith('/')
    .transform((path) => path.slice(0, 500)),
  source: z.string().default(''),
});
export type RequestRecordHitDto = z.infer<typeof RequestRecordHitDto>;
