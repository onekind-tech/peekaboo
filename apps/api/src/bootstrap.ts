import { createDatabase } from '@onekind/peekaboo-db';
import { EventRepository } from './domains/events/event-repository/event.repository.ts';
import { EventsService } from './domains/events/events-service/events.service.ts';
import { GoalRepository } from './domains/events/goal-repository/goal.repository.ts';
import { EventHandlers } from './domains/events/handlers/events.handlers.ts';
import { HitHandlers } from './domains/hits/handlers/hits.handlers.ts';
import { HitRepository } from './domains/hits/hit-repository/hit.repository.ts';
import { HitsService } from './domains/hits/hits-service/hits.service.ts';
import { PublicHandlers } from './domains/public/handlers/public.handlers.ts';
import { PublicService } from './domains/public/public-service/public.service.ts';
import { SnapshotRepository } from './domains/public/snapshot-repository/snapshot.repository.ts';
import { SessionHandlers } from './domains/session/handlers/session.handlers.ts';
import { SettingsHandlers } from './domains/settings/handlers/settings.handlers.ts';
import { SettingsRepository } from './domains/settings/settings-repository/settings.repository.ts';
import { SettingsService } from './domains/settings/settings-service/settings.service.ts';
import { SiteHandlers } from './domains/sites/handlers/sites.handlers.ts';
import { SiteRepository } from './domains/sites/site-repository/site.repository.ts';
import { SitesService } from './domains/sites/sites-service/sites.service.ts';
import { StatsHandlers } from './domains/stats/handlers/stats.handlers.ts';
import { StatsRepository } from './domains/stats/stats-repository/stats.repository.ts';
import { StatsService } from './domains/stats/stats-service/stats.service.ts';
import { SaltRepository } from './domains/visitors/salt-repository/salt.repository.ts';
import { VisitorsService } from './domains/visitors/visitors-service/visitors.service.ts';
import type { Bindings } from './internal/http/index.ts';

export type App = ReturnType<typeof bootstrap>;

export function bootstrap(env: Pick<Bindings, 'DB'>) {
  const db = createDatabase(env.DB);

  const settingsService = new SettingsService(new SettingsRepository(db));
  const sitesService = new SitesService(new SiteRepository(db), settingsService);
  const visitorsService = new VisitorsService(
    new SaltRepository(db),
    sitesService,
    settingsService,
  );
  const hitsService = new HitsService(new HitRepository(db), visitorsService);
  const statsService = new StatsService(new StatsRepository(db), sitesService, settingsService);
  const eventsService = new EventsService(
    new EventRepository(db),
    new GoalRepository(db),
    visitorsService,
    sitesService,
    statsService,
  );
  const publicService = new PublicService(
    new SnapshotRepository(db),
    sitesService,
    statsService,
    eventsService,
    settingsService,
  );

  return {
    sitesService,
    statsService,
    visitorsService,
    handlers: {
      settingsHandlers: new SettingsHandlers(settingsService),
      publicHandlers: new PublicHandlers(publicService),
      sessionHandlers: new SessionHandlers(),
      siteHandlers: new SiteHandlers(sitesService),
      eventHandlers: new EventHandlers(eventsService),
      hitHandlers: new HitHandlers(hitsService),
      statsHandlers: new StatsHandlers(statsService),
    },
  };
}
