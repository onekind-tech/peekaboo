import { Hono } from 'hono';
import { csrf } from 'hono/csrf';
import type { App } from './bootstrap.ts';
import { rateLimit, requireAuth, type Env } from './internal/http/index.ts';

export function buildRoutes({ handlers: h }: App) {
  const auth = requireAuth();
  const login = rateLimit('LOGIN_LIMIT');
  const open = rateLimit('PUBLIC_LIMIT');

  return new Hono<Env>()
    .post('/v1/hits', open, ...h.hitHandlers.record)
    .post('/v1/events', open, ...h.eventHandlers.record)

    .post('/v1/session', login, ...h.sessionHandlers.open)
    .delete('/v1/session', ...h.sessionHandlers.close)

    .get('/v1/public/:publicId', open, ...h.publicHandlers.get)

    .get('/v1/settings', auth, ...h.settingsHandlers.get)
    .put('/v1/settings/timezone', auth, ...h.settingsHandlers.setTimezone)

    .get('/v1/sites', auth, ...h.siteHandlers.list)
    .post('/v1/sites', auth, csrf(), ...h.siteHandlers.add)
    .delete('/v1/sites/:host', auth, ...h.siteHandlers.remove)
    .delete('/v1/sites/:host/data', auth, ...h.siteHandlers.clear)
    .put('/v1/sites/:host/retention', auth, ...h.siteHandlers.setRetention)
    .put('/v1/sites/:host/public-link', auth, ...h.siteHandlers.share)
    .delete('/v1/sites/:host/public-link', auth, ...h.siteHandlers.unshare)
    .put('/v1/sites/:host/goals/:name', auth, ...h.eventHandlers.addGoal)
    .delete('/v1/sites/:host/goals/:name', auth, ...h.eventHandlers.removeGoal)

    .get('/v1/stats', auth, ...h.statsHandlers.get)
    .get('/v1/stats/breakdown', auth, ...h.statsHandlers.breakdown)
    .get('/v1/stats/export', auth, ...h.statsHandlers.export)
    .get('/v1/stats/last-visit', auth, ...h.statsHandlers.lastVisit)
    .get('/v1/stats/online', auth, ...h.statsHandlers.online)
    .get('/v1/stats/sites', auth, ...h.statsHandlers.sites)
    .get('/v1/events', auth, ...h.eventHandlers.list)
    .get('/v1/events/:name', auth, ...h.eventHandlers.get)
    .get('/v1/events/:name/props', auth, ...h.eventHandlers.props);
}

export type AppType = ReturnType<typeof buildRoutes>;
