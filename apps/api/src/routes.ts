import { Hono } from 'hono';
import { csrf } from 'hono/csrf';
import type { App } from './bootstrap.ts';
import { requireAuth, type Env } from './internal/http/index.ts';

export function buildRoutes({ handlers: h }: App) {
  const auth = requireAuth();

  return new Hono<Env>()
    .post('/v1/hits', ...h.hitHandlers.record)
    .post('/v1/events', ...h.eventHandlers.record)

    .get('/v1/sites', auth, ...h.siteHandlers.list)
    .post('/v1/sites', auth, csrf(), ...h.siteHandlers.add)
    .delete('/v1/sites/:host', auth, ...h.siteHandlers.remove)

    .get('/v1/stats', auth, ...h.statsHandlers.get)
    .get('/v1/events', auth, ...h.eventHandlers.list)
    .get('/v1/events/:name/props', auth, ...h.eventHandlers.props);
}

export type AppType = ReturnType<typeof buildRoutes>;
