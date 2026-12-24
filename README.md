# Peekaboo

Open-source, cookie-free web analytics that runs entirely on Cloudflare: one Worker and one D1 database.

- `worker/`: Hono API (`POST /api/hit`, `GET /api/stats`, `POST` and `DELETE /api/sites`)
- `app/`, `components/`: Next.js dashboard (shadcn/ui, Tailwind), exported as static files the Worker serves
- `public/t.js`: the tracking script

## Run locally

Needs Node 22.18 or newer.

```sh
npm install
cp .dev.vars.example .dev.vars   # the local dashboard password
npm run seed                     # optional: 90 days of made-up traffic
npm run dev                      # http://localhost:3000, any username
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dashboard with hot reload on :3000, API on :8787 |
| `npm run preview` | Production build served by the Worker on :8787 |
| `npm run seed` | Replaces the made-up traffic in the local database |
| `npm test` | Runs the API against a throwaway local D1 |
| `npm run check` | Type check and tests |

To try the tracker locally, add `<script defer src="http://localhost:8787/t.js"></script>` to any page
served from `localhost` (add `localhost` under **Sites** first, or run the seed) while `npm run preview` is running.

## Deploy

1. `npx wrangler login`
2. `npx wrangler d1 create peekaboo`, then paste the printed id into `database_id` in `wrangler.jsonc`
3. `npm run deploy`
4. `npx wrangler secret put DASH_PASSWORD`. Use a long random one. Until it is set, the dashboard refuses everyone.

Open the Worker's URL, sign in with any username and that password, and add your sites (as many as you like)
under **Sites**. Then add this to every page you want to track:

```html
<script defer src="https://YOUR-WORKER-URL/t.js"></script>
```

## Privacy

No cookies or local storage. Visitors are counted by a hash of IP, user agent, site and a random salt.
The salt is deleted when the first hit of the next UTC day arrives. IPs and user agents are never stored.

## License

MIT
