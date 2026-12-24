import { Hono } from 'hono';
import type { App } from './bootstrap.ts';
import { errorHandler, notFoundHandler, requireAuth, type Env } from './internal/http/index.ts';
import { buildRoutes } from './routes.ts';

export function buildServer(app: App) {
  const server = new Hono<Env>();

  server.onError(errorHandler);
  server.notFound(notFoundHandler);

  server.route('/', buildRoutes(app));
  server.get('/', requireAuth(), (c) => c.env.ASSETS.fetch(c.req.raw));

  return server;
}
