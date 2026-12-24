import type { D1Database, RateLimit } from '@cloudflare/workers-types';
import { createFactory } from 'hono/factory';

export interface Bindings {
  DB: D1Database;
  LOGIN_LIMIT: RateLimit;
  PUBLIC_LIMIT: RateLimit;
  DASH_PASSWORD?: string;
}

export interface Env {
  Bindings: Bindings;
}

export const factory = createFactory<Env>();
