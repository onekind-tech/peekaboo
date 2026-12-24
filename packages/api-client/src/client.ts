import type { AppType } from '@onekind/peekaboo-api';
import type { ErrorResponse, SuccessResponse } from '@onekind/peekaboo-contracts';
import { hc, type ClientResponse } from 'hono/client';
import { ApiError } from './errors.ts';

type Body<R> = R extends ClientResponse<infer B> ? B : never;
type Data<R> = Body<R> extends { data: infer D } ? D : void;

export class ApiClient {
  readonly rpc: ReturnType<typeof hc<AppType>>;

  constructor(baseUrl: string) {
    this.rpc = hc<AppType>(baseUrl);
  }

  async call<R extends ClientResponse<unknown>>(request: Promise<R>): Promise<Data<R>> {
    let response: Response;
    try {
      response = await request;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'the request could not be sent';
      throw new ApiError('NETWORK_ERROR', message, 0);
    }
    if (response.status === 204) return undefined as Data<R>;
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok || !isSuccess(payload)) throw toApiError(payload, response.status);
    return payload.data as Data<R>;
  }
}

const isSuccess = (payload: unknown): payload is SuccessResponse<unknown> =>
  typeof payload === 'object' &&
  payload !== null &&
  (payload as { success?: unknown }).success === true;

function toApiError(payload: unknown, status: number): ApiError {
  const error = (payload as Partial<ErrorResponse> | null)?.error;
  const details = error?.details as { issues?: Array<{ message: string }> } | undefined;
  return new ApiError(
    error?.code ?? 'INTERNAL_ERROR',
    error?.message ?? `request failed (${status})`,
    status,
    details?.issues?.map((issue) => issue.message),
  );
}
