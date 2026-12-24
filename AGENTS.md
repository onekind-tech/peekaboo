# AGENTS.md

How to work in this repo. What the product is lives in `README.md`, how to run it in `docs/development.md`; this file is the rules.

## Layout

```
apps/
  api/   Hono on a Cloudflare Worker; also serves the exported dashboard
  web/   Next.js dashboard (static export)
  homepage/  the product page; deployed on its own, never shipped to people who install Peekaboo
packages/
  contracts/   types and constants used by both the api and the dashboard
  shared/      pure helpers (time, formatting) with no dependencies
  db/          Drizzle models and D1 migrations
  sdk/         the tracker: an npm package, and the source of the t.js script tag
  cli/         `npx @onekind/peekaboo install`: ships the built app and deploys it with Wrangler
  api-client/  typed Hono RPC client and React Query hooks
  config/      base tsconfig
```

## Code style

- Minimal comments. None that narrate the code. A rule of the product may be one short plain sentence. Tool directives stay. A deliberate shortcut is marked `Known limit:` with the way out.
- No abstraction with one implementation, no options nobody passes, no types nobody uses.
- One intent per write endpoint.
- A field is optional or nullable only when its absence means something; otherwise give it a default.
- Packages are consumed as TypeScript source; there is no build step for them.
- oxfmt: 100 columns, imports sorted.

## API (`apps/api/src`)

```
domains/<domain>/   handlers/, <x>-service/, <x>-repository/, errors.ts
shared/dto/         request schemas, response DTOs and mappers, one file per resource
internal/           http (auth, validate, env, error handlers), errors
bootstrap.ts        all wiring
routes.ts           every route, one table
```

| Layer      | Does                                                      | Never                     |
| ---------- | --------------------------------------------------------- | ------------------------- |
| handler    | validate, call one service method, `c.json(success(...))` | business logic, DB access |
| service    | business rules, mapping to response DTOs                  | raw queries, HTTP types   |
| repository | Drizzle queries                                           | business rules            |

- Request schemas are `Request<Name>Dto`, responses `Response<Name>Dto` with a `toResponse<Name>Dto` mapper.
- Domain A may call domain B's service, never its repository.
- Errors come from per-domain factories in `errors.ts`, built on `internal/errors.ts`. `findOptionalX` returns `undefined`.
- D1 has no interactive transactions. Writes that belong together go in one `db.batch` in the repository.
- New endpoint: DTO, repository, service, handler, `bootstrap.ts`, `routes.ts` (`auth` unless public), then a hook in `api-client/src/react.ts`.
- Schema change: edit `packages/db/src/models`, run `pnpm db:generate`, read the SQL. `hits`, `events` and `daily` are `WITHOUT ROWID`, which Drizzle cannot express, so a migration that recreates them must add that by hand.

## Dashboard (`apps/web`)

- Pages only assemble components. Reuse `components/ui` and `components/common` first.
- Copy uses `<Text as variant tone>`. No arbitrary font sizes.
- Imports across folders go through `@/`.
- Data comes from hooks in `@onekind/peekaboo-api-client/react`; response types are inferred from the API's routes.
- The site, range and filters live in the URL.
- Paths and sources are written by visitors: render them as text, never as HTML or links.

## Checks

```bash
pnpm check
```

Type check, lint, format, knip and tests. The pre-commit hook runs lint-staged; CI runs everything.

## Git

- Commit or push only when asked.
- No `Co-Authored-By` or other AI attribution in commits or PRs.
