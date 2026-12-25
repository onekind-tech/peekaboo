# Peekaboo

Self-hosted web analytics with no server to run. Peekaboo runs serverless on your own Cloudflare account, and the free plan is enough.

![The Peekaboo overview: visitors, pageviews, visits, bounce rate and visit duration, a chart of the last 30 days, and the top pages, sources, countries, devices and events](docs/images/overview.png)

- **Your data**: it stays in a database in your own Cloudflare account
- **No server**: Cloudflare runs the Worker and the database; one command installs and updates Peekaboo
- **$0 a month**: the free plan covers up to 100,000 pageviews a day, and past a daily limit it pauses instead of billing you ([limits](docs/limits.md))
- **Open source**: MIT license, no paid version

## Features

- Visitors, pageviews, visits, bounce rate and visit duration, compared with the previous period
- Pages, sources, UTM tags, locations and devices; click any row to filter
- Custom events, goals, public links and CSV export
- As many sites as you like, without cookies
- Visits are deleted after 24 months, or after 12 months or never, as you choose for each site
- A tracking script under 1 KB compressed

![The list of sites, each with its visitors and a small chart of the last 24 hours](docs/images/sites.png)

## Install

You need a Cloudflare account (free is enough) and Node 22.12 or newer.

```sh
npx @onekind/peekaboo@latest install
```

It opens the Cloudflare login, creates the Worker and its database, and asks you to choose a password. Run it again to update.

## Set up a site

1. Open the address the installer printed and sign in. Choose your timezone the first time.
2. Choose **Add site** and enter your domain.
3. Paste the tag it shows you into the head of every page:

```html
<script defer data-site-id="acme.dev" src="https://YOUR-WORKER-URL/t.js"></script>
```

To record an event, call `peekaboo` anywhere on the page:

```js
peekaboo('signup', { plan: 'pro' });
```

![The Events page: three events with their visitors, totals and conversion rates, and signup marked as a goal](docs/images/events.png)

## Use the SDK

If your site is built with a bundler, use the npm package instead of the tag. Do not use both, or every page counts twice.

```sh
npm install @onekind/peekaboo-sdk
```

```ts
import { init, track } from '@onekind/peekaboo-sdk';

init({ url: 'https://YOUR-WORKER-URL', siteId: 'acme.dev' });

track('signup', { plan: 'pro' });
```

Call `init` once, in the browser entry of your app. It records every page from then on. See the [SDK's README](packages/sdk/README.md) for its options.

## More

- [Install](docs/install.md), [add the tracker](docs/tracker.md), [events and goals](docs/events.md)
- [Manage](docs/manage.md): update, reset the password, use your own domain, remove
- [Limits and privacy](docs/limits.md)
- [Development](docs/development.md): run it locally, how the code is laid out, releasing
- [Contributing](CONTRIBUTING.md) and [security](SECURITY.md)

The screenshots show the real dashboard with sample data.

[MIT license](LICENSE). Made by [onekind](https://onekind.tech).
