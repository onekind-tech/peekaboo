# Contributing

Bug reports and pull requests are welcome. For a larger change, open an issue first so we can agree on the approach.

1. Set the project up as described in [docs/development.md](docs/development.md).
2. Read [AGENTS.md](AGENTS.md). It holds the code layout and rules, for people and coding agents alike.
3. Add or update a test in `apps/api/src/server.test.ts` when you change what the API does.
4. Run `pnpm check` before you push. CI runs the same checks.

Peekaboo aims to stay small: one Worker, one database, no cookies for visitors. Changes that need another service or store more about visitors are unlikely to be accepted.
