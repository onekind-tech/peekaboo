import { bootstrap } from './bootstrap.ts';
import type { Bindings } from './internal/http/index.ts';
import { buildServer } from './server.ts';

let server: ReturnType<typeof buildServer> | undefined;

export default {
  fetch(request: Request, env: Bindings) {
    server ??= buildServer(bootstrap(env));
    return server.fetch(request, env);
  },
};
