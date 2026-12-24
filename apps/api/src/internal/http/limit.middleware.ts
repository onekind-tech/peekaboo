import type { MiddlewareHandler } from 'hono';
import { RateLimitedError } from '../errors.ts';
import type { Env } from './env.ts';

// Counted per network and Cloudflare location, over the minute set in wrangler.jsonc.
export const rateLimit =
  (binding: 'LOGIN_LIMIT' | 'PUBLIC_LIMIT'): MiddlewareHandler<Env> =>
  async (c, next) => {
    const key = networkOf(c.req.header('cf-connecting-ip') ?? '');
    const { success } = await c.env[binding].limit({ key });
    if (!success) {
      c.header('retry-after', '60');
      throw new RateLimitedError('too_many_requests', 'Too many attempts. Try again in a minute');
    }
    await next();
  };

// One IPv6 customer holds a whole /64, so its addresses count as one.
export function networkOf(ip: string): string {
  if (!ip.includes(':')) return ip;
  const [head = '', tail] = ip.split('::');
  const groups = head.split(':');
  if (tail !== undefined) {
    const missing = 8 - groups.length - tail.split(':').length;
    groups.push(...Array.from({ length: Math.max(0, missing) }, () => '0'));
  }
  return groups.slice(0, 4).join(':');
}
