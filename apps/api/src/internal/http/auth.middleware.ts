import { Time } from '@onekind/peekaboo-shared';
import type { Context, MiddlewareHandler } from 'hono';
import { deleteCookie, getSignedCookie, setSignedCookie } from 'hono/cookie';
import { timingSafeEqual } from 'hono/utils/buffer';
import { UnauthorizedError } from '../errors.ts';
import type { Env } from './env.ts';

const COOKIE = 'peekaboo_session';
const SESSION_MS = 30 * Time.DAY;

// The cookie holds its expiry, signed with the password, so changing the password signs everyone out.
export async function openSession(c: Context<Env>, password: string): Promise<void> {
  const expected = c.env.DASH_PASSWORD;
  if (!expected) {
    throw new UnauthorizedError('password_not_set', 'Set the DASH_PASSWORD secret to sign in');
  }
  if (!(await timingSafeEqual(password, expected))) {
    throw new UnauthorizedError('wrong_password', 'Wrong password');
  }
  await setSignedCookie(c, COOKIE, String(Date.now() + SESSION_MS), expected, {
    path: '/',
    httpOnly: true,
    sameSite: 'Strict',
    secure: new URL(c.req.url).protocol === 'https:',
    maxAge: SESSION_MS / Time.SECOND,
  });
}

export const closeSession = (c: Context<Env>) => deleteCookie(c, COOKIE, { path: '/' });

export const requireAuth = (): MiddlewareHandler<Env> => async (c, next) => {
  const secret = c.env.DASH_PASSWORD;
  const expiry = secret && (await getSignedCookie(c, secret, COOKIE));
  if (!expiry || Number(expiry) < Date.now()) {
    throw new UnauthorizedError('signed_out', 'Sign in to continue');
  }
  c.header('cache-control', 'no-store');
  await next();
};
