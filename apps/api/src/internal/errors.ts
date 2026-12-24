import type { ErrorCode } from '@onekind/peekaboo-contracts';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

export abstract class HttpError extends Error {
  abstract readonly status: ContentfulStatusCode;
  abstract readonly code: ErrorCode;

  constructor(
    readonly key: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends HttpError {
  readonly status = 400;
  readonly code = 'VALIDATION_FAILED';
}

export class UnauthorizedError extends HttpError {
  readonly status = 401;
  readonly code = 'UNAUTHORIZED';
}

export class RateLimitedError extends HttpError {
  readonly status = 429;
  readonly code = 'RATE_LIMITED';
}

export class ForbiddenError extends HttpError {
  readonly status = 403;
  readonly code = 'FORBIDDEN';
}

export class UnavailableError extends HttpError {
  readonly status = 503;
  readonly code = 'UNAVAILABLE';
}

export class NotFoundError extends HttpError {
  readonly status = 404;
  readonly code = 'NOT_FOUND';
}
