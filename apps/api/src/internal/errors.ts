import type { ErrorCode } from '@peekaboo/contracts';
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

export class ForbiddenError extends HttpError {
  readonly status = 403;
  readonly code = 'FORBIDDEN';
}

export class NotFoundError extends HttpError {
  readonly status = 404;
  readonly code = 'NOT_FOUND';
}
