import type { Site } from '@onekind/peekaboo-db';
import { z } from 'zod';
import { hostOf } from '../../domains/sites/host.ts';

const HOST = /^(localhost|[a-z0-9-]+(\.[a-z0-9-]+)+)$/;

// People paste addresses, so https://www.example.com/page is taken as example.com.
const HostSchema = z
  .string()
  .trim()
  .transform((value) => hostOf(/^https?:\/\//i.test(value) ? value : `https://${value}`))
  .refine((host) => HOST.test(host), 'Enter a domain such as example.com');

export const RequestAddSiteDto = z.object({ host: HostSchema });
export type RequestAddSiteDto = z.infer<typeof RequestAddSiteDto>;

export const RequestSiteParamDto = z.object({ host: z.string() });
export interface ResponseSiteDto {
  host: string;
  // Null while the site has no public link.
  publicId: string | null;
}
export const toResponseSiteDto = ({ host, publicId }: Site): ResponseSiteDto => ({
  host,
  publicId,
});
