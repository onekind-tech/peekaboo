import { bootstrap, type App } from './bootstrap.ts';
import type { Bindings } from './internal/http/index.ts';
import { buildServer } from './server.ts';

let app: App | undefined;
let server: ReturnType<typeof buildServer> | undefined;

export default {
  fetch(request: Request, env: Bindings) {
    app ??= bootstrap(env);
    server ??= buildServer(app);
    return server.fetch(request, env);
  },
  async scheduled(_event: unknown, env: Bindings) {
    app ??= bootstrap(env);
    await app.visitorsService.forgetOldSalts();
    await app.sitesService.removeExpired();
    await app.statsService.rollUp();
  },
};
