# Contributing

Bug reports and pull requests are welcome. For a larger change, open an issue first so we can agree on the approach.

1. Set the project up as described under **Run locally** in the [README](README.md).
2. Read [AGENTS.md](AGENTS.md). It holds the code layout and rules, for people and coding agents alike.
3. Add or update a test in `apps/api/src/server.test.ts` when you change what the API does.
4. Run `pnpm check` before you push. CI runs the same checks.

Peekaboo aims to stay small: one Worker, one database, no cookies for visitors. Changes that need another service or store more about visitors are unlikely to be accepted.

## Releasing

For maintainers. Two packages go to npm: `@onekind/peekaboo` (the installer) and `@onekind/peekaboo-sdk`. Everything else is marked private and is skipped.

1. `pnpm release:version patch` raises both versions (or `minor`, `major`). Skip this for the first release.
2. `pnpm release:preview` builds both and lists the files that would be published.
3. Commit and push to `main`. A release needs a clean, pushed `main`.
4. `npm login`, then `pnpm release`. It runs the checks, then publishes the versions that are not on npm yet.
