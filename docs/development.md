# Development

## Run it

Needs Node 22.18 or newer and pnpm 9. No Cloudflare account is needed; the database runs on your machine.

```sh
pnpm install
cp apps/api/.dev.vars.example apps/api/.dev.vars   # holds the local dashboard password
pnpm seed                                          # optional: 90 days of made-up traffic for "localhost"
pnpm dev
```

| Address                 | What                                    |
| ----------------------- | --------------------------------------- |
| <http://localhost:3000> | Dashboard; sends `/v1` calls to the API |
| <http://localhost:8787> | API                                     |
| <http://localhost:3001> | Homepage; never part of an installation |

## Commands

| Command                 | What it does                                                            |
| ----------------------- | ----------------------------------------------------------------------- |
| `pnpm check`            | Types, lint, format, unused code and tests; CI runs this                |
| `pnpm test`             | Only the tests, against a throwaway local database                      |
| `pnpm test:browser`     | Signs in and counts a visit in a real Chrome, which has to be installed |
| `pnpm preview`          | The production build, served by the Worker on :8787                     |
| `pnpm seed`             | Replaces the made-up traffic in the local database                      |
| `pnpm db:generate`      | Writes a migration after a change to the models                         |
| `pnpm run deploy`       | Deploys your copy to your Cloudflare account                            |
| `pnpm preview:homepage` | The production homepage, served by its Worker on :8788                  |
| `pnpm deploy:homepage`  | Deploys the homepage, for maintainers                                   |

## Try the tracker

Run `pnpm preview`, add a site, and put the tag it shows you in any page, for example one served from another `localhost` port. Visits show up within seconds.

## Where things are

| Folder                         | What                                                  |
| ------------------------------ | ----------------------------------------------------- |
| `apps/api`                     | Hono API on a Cloudflare Worker                       |
| `apps/web`                     | Next.js dashboard, exported as static files           |
| `apps/homepage`                | The product page; reuses the dashboard's components   |
| `packages/sdk`                 | The tracker: the npm package and the source of `t.js` |
| `packages/cli`                 | The installer                                         |
| `packages/db`                  | Database models and migrations                        |
| `packages/contracts`, `shared` | Types and helpers used by both the API and dashboard  |
| `packages/api-client`          | Typed API client and React hooks                      |

The homepage shows the files in `docs/`, except this one, and the SDK's README under `/docs`. A new page also needs a line in `apps/homepage/app/docs/pages.ts`.

The API goes handler, service, repository. [AGENTS.md](../AGENTS.md) has the rules for each layer and for the dashboard; read it before your first change.

## Deploy the homepage

For maintainers. It is a Worker of its own, `peekaboo-homepage`, with only static files, so visits to it are free.

1. `pnpm preview:homepage` builds it and serves it on <http://localhost:8788>, as Cloudflare will.
2. `pnpm --filter @onekind/peekaboo-homepage exec wrangler login` signs in to Cloudflare. Once per machine.
3. `pnpm deploy:homepage` builds it and deploys it to <https://peekaboo.onekind.tech>. Run it again for every update.

The domain is set in `apps/homepage/wrangler.jsonc`. Wrangler creates its DNS record and certificate, so `onekind.tech` has to be in the Cloudflare account you sign in to.

`pnpm --filter @onekind/peekaboo-homepage exec wrangler rollback` brings the previous version back.

## Release

For maintainers. Two packages go to npm: `@onekind/peekaboo` (the installer) and `@onekind/peekaboo-sdk`. The rest are marked private and skipped.

1. `pnpm release:version patch` raises both versions (or `minor`, `major`). Skip this for the first release.
2. `pnpm release:preview` builds both and lists the files that would be published.
3. Commit and push to `main`. A release needs a clean, pushed `main`.
4. `npm login`, then `pnpm release`. It runs the checks, then publishes the versions that are not on npm yet.
