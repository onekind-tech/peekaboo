import type { Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import type { ZodType } from 'zod';
import type { Env } from './env.ts';
import { parse } from './request.ts';

const MAX_BODY_BYTES = 8 * 1024;

export interface BeaconClient {
  origin: string;
  userAgent: string;
  ip: string;
  country: string;
  region: string;
  city: string;
}

export const beaconLimit = () =>
  bodyLimit({
    maxSize: MAX_BODY_BYTES,
    onError: () => {
      throw new HTTPException(413, { message: 'request body is too large' });
    },
  });

// Beacons are sent as text/plain, which needs no CORS preflight.
export const beaconBody = async <T>(c: Context<Env>, schema: ZodType<T>): Promise<T> =>
  parse(schema, await c.req.json<unknown>().catch(() => null));

export function beaconClient(c: Context<Env>): BeaconClient {
  const { cf } = c.req.raw as Request & {
    cf?: Partial<Record<'country' | 'region' | 'city', string>>;
  };
  return {
    origin: c.req.header('origin') ?? '',
    userAgent: c.req.header('user-agent') ?? '',
    ip: c.req.header('cf-connecting-ip') ?? '',
    country: cf?.country ?? '',
    region: cf?.region ?? '',
    city: cf?.city ?? '',
  };
}
