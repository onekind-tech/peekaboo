import type { D1Database } from '@cloudflare/workers-types';
import { createFactory } from 'hono/factory';

export interface Bindings {
  DB: D1Database;
  ASSETS: { fetch(request: Request): Promise<Response> };
  DASH_PASSWORD?: string;
}

export interface Env {
  Bindings: Bindings;
}

export const factory = createFactory<Env>();
