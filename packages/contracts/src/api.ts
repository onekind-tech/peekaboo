export type SuccessResponse<T> = { success: true; data: T };

export type ErrorCode =
  | 'VALIDATION_FAILED'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'TOO_LARGE'
  | 'RATE_LIMITED'
  | 'UNAVAILABLE'
  | 'INTERNAL_ERROR';

export type ErrorResponse = {
  success: false;
  error: { code: ErrorCode; key: string; message: string; details?: unknown };
};

export const success = <T>(data: T): SuccessResponse<T> => ({ success: true, data });
