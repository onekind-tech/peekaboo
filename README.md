# Peekaboo

Open-source, cookie-free web analytics that runs entirely on your own Cloudflare account: one Worker and one D1 database. Track as many sites as you like.

- Visitors, pageviews, visits, bounce rate and visit duration, compared with the previous period
- Pages, sources, countries, browsers and devices; click any row to filter
- Custom events with properties and conversion rates
- A tracking script of about 1 KB that follows single-page navigation

## Run locally

Needs Node 22.18 or newer and pnpm 9.

```sh
pnpm install
cp apps/api/.dev.vars.example apps/api/.dev.vars   # the local dashboard password
pnpm seed                                          # optional: 90 days of made-up traffic
pnpm dev                                           # http://localhost:3000, any username
```

| Command            | What it does                                       |
| ------------------ | -------------------------------------------------- |
| `pnpm dev`         | Dashboard with hot reload on :3000, API on :8787   |
| `pnpm preview`     | Production build served by the Worker on :8787     |
| `pnpm seed`        | Replaces the made-up traffic in the local database |
| `pnpm test`        | Runs the API against a throwaway local D1          |
| `pnpm check`       | Types, lint, format, unused code and tests         |
| `pnpm db:generate` | Writes a migration after a change to the models    |

To try the tracker locally, run `pnpm preview`, add `localhost` under **Sites**, and put `<script defer src="http://localhost:8787/t.js"></script>` in any page served from `localhost`.

## Deploy

1. `pnpm --filter @peekaboo/api exec wrangler login`
2. `pnpm --filter @peekaboo/api exec wrangler d1 create peekaboo`, then paste the printed id into `database_id` in `apps/api/wrangler.jsonc`
3. `pnpm run deploy`
4. `pnpm --filter @peekaboo/api exec wrangler secret put DASH_PASSWORD`. Use a long random one. Until it is set, the dashboard refuses everyone.

Open the Worker's URL, sign in with any username and that password, and add your sites under **Sites**. Then add this to every page you want to track:

```html
<script defer src="https://YOUR-WORKER-URL/t.js"></script>
```

## Custom events

```js
peekaboo('signup');
peekaboo('signup', { plan: 'pro', seats: 3 });
```

Up to 10 properties per event, each a string, number or boolean. Do not send personal data such as names or emails.

`t.js` is deferred, so if you call `peekaboo` while the page is still loading, put this above it. It keeps early calls until the script is ready:

```html
<script>
  window.peekaboo =
    window.peekaboo ||
    function () {
      (peekaboo.q = peekaboo.q || []).push(arguments);
    };
</script>
```

## Privacy

No cookies or local storage. Visitors are counted by a hash of IP, user agent, site and a random salt. The salt is deleted when the first hit of the next UTC day arrives. IPs and user agents are never stored.

## License

MIT
