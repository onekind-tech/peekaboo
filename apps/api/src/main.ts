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
  scheduled(_event: unknown, env: Bindings) {
    app ??= bootstrap(env);
    return app.statsService.rollUp();
  },
};
