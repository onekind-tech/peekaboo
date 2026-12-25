import { KEEP_MONTHS } from '@onekind/peekaboo-contracts';
import type { Site } from '@onekind/peekaboo-db';
import { z } from 'zod';
import { hostFrom } from '../../domains/sites/host.ts';

const HOST = /^(localhost|[a-z0-9-]+(\.[a-z0-9-]+)+)$/;

const HostSchema = z
  .string()
  .transform(hostFrom)
  .refine((host) => HOST.test(host), 'Enter a domain such as example.com');

export const RequestAddSiteDto = z.object({ host: HostSchema });
export type RequestAddSiteDto = z.infer<typeof RequestAddSiteDto>;

export const RequestSiteParamDto = z.object({ host: z.string() });

export const RequestSetRetentionDto = z.object({ months: z.literal(KEEP_MONTHS).nullable() });

export interface ResponseSiteDto {
  host: string;
  // Null while the site has no public link.
  publicId: string | null;
  // Null keeps visits forever.
  keepMonths: number | null;
}
export const toResponseSiteDto = ({ host, publicId, keepMonths }: Site): ResponseSiteDto => ({
  host,
  publicId,
  keepMonths,
});
