import type { Context, MiddlewareHandler } from 'hono';
import { basicAuth } from 'hono/basic-auth';
import { timingSafeEqual } from 'hono/utils/buffer';
import type { Env } from './env.ts';

// Any username signs in with the dashboard password; nobody does until one is set.
export const requireAuth = (): MiddlewareHandler<Env> =>
  basicAuth({
    realm: 'Peekaboo',
    verifyUser: async (_username, password, c: Context<Env>) => {
      const expected = c.env.DASH_PASSWORD;
      return Boolean(expected) && (await timingSafeEqual(password, expected ?? ''));
    },
  });
