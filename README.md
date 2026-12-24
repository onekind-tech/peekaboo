# Peekaboo

Open-source, cookie-free web analytics that runs entirely on your own Cloudflare account: one Worker and one D1 database. Track as many sites as you like.

- Visitors, pageviews, visits, bounce rate and visit duration, compared with the previous period
- Pages, sources, UTM tags, locations, browsers and devices; click any row to filter
- Custom events with properties, conversion rates and goals
- A public link per site, CSV export, light and dark themes
- A tracking script of about 1 KB that follows single-page navigation

## Run locally

Needs Node 22.18 or newer and pnpm 9.

```sh
pnpm install
cp apps/api/.dev.vars.example apps/api/.dev.vars   # the local dashboard password
pnpm seed                                          # optional: 90 days of made-up traffic
pnpm dev                                           # http://localhost:3000
```

| Command            | What it does                                       |
| ------------------ | -------------------------------------------------- |
| `pnpm dev`         | Dashboard with hot reload on :3000, API on :8787   |
| `pnpm preview`     | Production build served by the Worker on :8787     |
| `pnpm seed`        | Replaces the made-up traffic in the local database |
| `pnpm test`        | Runs the API against a throwaway local D1          |
| `pnpm check`       | Types, lint, format, unused code and tests         |
| `pnpm db:generate` | Writes a migration after a change to the models    |

To try the tracker locally, run `pnpm preview`, add a site, and put the script tag it shows you in any page, for example one served from `localhost`.

## Deploy

You need a Cloudflare account (free is enough) and Node 22.12 or newer.

```sh
npx @onekind/peekaboo@latest install
```

It opens the Cloudflare login if you need it, creates the Worker and its database, and asks you to choose the dashboard password. Run it again to update; your data and password stay.

To deploy your own changes from a clone, run `pnpm run deploy`, which does the same with your code.

Open the Worker's URL, sign in with that password, and add your sites under **Sites**. Then add this to every page you want to track. **Add a site** shows it filled in:

```html
<script defer data-site-id="acme.dev" src="https://YOUR-WORKER-URL/t.js"></script>
```

`data-site-id` is the domain you added. It says which site a visit belongs to wherever the page runs, so visits from `localhost` and preview addresses count too. Leave it out and the page's own domain is used, which ignores those.

To keep pages out of the stats, list the start of their paths. Do this for any address that holds a secret, such as a password reset link, because full paths are stored and appear on public dashboards:

```html
<script
  defer
  data-site-id="acme.dev"
  src="https://YOUR-WORKER-URL/t.js"
  data-exclude="/reset/, /invite/"
></script>
```

To change the password, run `npx wrangler secret put DASH_PASSWORD --name peekaboo`. This signs everyone out.

## Limits

- Cloudflare's free plan allows 100,000 D1 rows written and 5 million read a day. Every pageview or event writes one row; every dashboard load reads the raw hits of its period. Past either limit, recording and the dashboard stop until midnight UTC.
- Tracking and public links accept 60 requests a minute from one network, so a very busy office may be undercounted. Raise `PUBLIC_LIMIT` in `apps/api/wrangler.jsonc` if so.
- As with any script-based analytics, someone determined can send fake hits. The rate limit slows one network down; it does not stop many.
- Public dashboards show stored numbers: up to 5 minutes old for today and the last 24 hours, up to an hour for longer ranges.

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

## npm package

Sites built with a bundler can use the [SDK](packages/sdk/README.md) instead of the script tag: `npm install @onekind/peekaboo-sdk`.

## Privacy

Visitors get no cookies and nothing is kept in their browser; only signing in to the dashboard sets a cookie. Visitors are counted by a hash of IP, user agent, site and a random salt. The salt is deleted when the first hit of the next UTC day arrives. Cloudflare keeps restorable D1 history for 7 days (30 on the paid plan) and this cannot be turned off, so until then the owner of the account could recover a deleted salt. IPs and user agents are never stored. Country, region and city come from Cloudflare; browser, system and device type from the user agent. Of a page's query string, only the `utm_` tags are kept.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems as described in [SECURITY.md](SECURITY.md).

## License

MIT
