import { UTM_TAGS, type UtmTag } from '@onekind/peekaboo-contracts';
import { z } from 'zod';

const Tag = z
  .string()
  .default('')
  .transform((value) => value.trim().slice(0, 100));

const tags = Object.fromEntries(UTM_TAGS.map((tag) => [tag, Tag])) as Record<UtmTag, typeof Tag>;

export const RequestRecordHitDto = z.object({
  siteId: z.string().default(''),
  path: z
    .string()
    .startsWith('/')
    .transform((path) => path.slice(0, 500)),
  referrer: z.string().default(''),
  ...tags,
});
export type RequestRecordHitDto = z.infer<typeof RequestRecordHitDto>;
