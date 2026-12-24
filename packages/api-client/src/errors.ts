import type { ErrorCode } from '@onekind/peekaboo-contracts';

export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode | 'NETWORK_ERROR',
    message: string,
    readonly status: number,
    readonly issues: string[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }

  describe(): string {
    return this.issues.length > 0 ? this.issues.join('; ') : this.message;
  }
}
