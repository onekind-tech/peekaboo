import type { ErrorCode, ErrorResponse } from '@peekaboo/contracts';
import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { HttpError, NotFoundError } from '../errors.ts';

const CODE_BY_STATUS: Record<number, ErrorCode> = {
  400: 'VALIDATION_FAILED',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  413: 'TOO_LARGE',
};

export function errorHandler(err: Error, c: Context) {
  if (err instanceof HttpError) {
    const { code, key, message, details } = err;
    return c.json<ErrorResponse>(
      { success: false, error: { code, key, message, details } },
      err.status,
    );
  }
  if (err instanceof HTTPException) {
    const code = CODE_BY_STATUS[err.status] ?? 'INTERNAL_ERROR';
    const key = code.toLowerCase();
    const challenge = err.getResponse().headers.get('www-authenticate');
    if (challenge) c.header('www-authenticate', challenge);
    const message = err.message || key.replaceAll('_', ' ');
    return c.json<ErrorResponse>({ success: false, error: { code, key, message } }, err.status);
  }
  console.error(err);
  return c.json<ErrorResponse>(
    {
      success: false,
      error: { code: 'INTERNAL_ERROR', key: 'internal_error', message: 'internal server error' },
    },
    500,
  );
}

export const notFoundHandler = (c: Context) =>
  errorHandler(
    new NotFoundError('route_not_found', `no route for ${c.req.method} ${c.req.path}`),
    c,
  );
