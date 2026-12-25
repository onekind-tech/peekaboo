# Peekaboo

**Self-hosted web analytics with no server to run.** One command puts [Peekaboo](https://peekaboo.onekind.tech) on your own Cloudflare account, and the free plan is enough.

```sh
npx @onekind/peekaboo@latest install
```

![The Peekaboo overview: visitors, pageviews, visits, bounce rate and visit duration, a chart of the last 30 days, and the top pages, sources, countries, devices and events](https://raw.githubusercontent.com/onekind-tech/peekaboo/main/docs/images/overview.png)

## Why Peekaboo

- **Your data.** Every visit is stored in a database in your own Cloudflare account.
- **No server.** Peekaboo runs on Cloudflare Workers and D1, so there is no machine to patch, back up or restart.
- **$0 a month.** The free plan covers up to 100,000 pageviews a day. Past a daily limit Peekaboo pauses until midnight UTC; you do not get a bill.
- **No cookies.** Nothing is stored in your visitors' browsers, and their IP addresses are never saved.
- **Light on your pages.** The tracking script is under 1 KB compressed and never holds up the page.
- **Open source.** MIT license, and no paid version.

## What you get

- Visitors, pageviews, visits, bounce rate and visit duration, compared with the previous period
- Pages, sources, UTM tags, locations and devices; click any row to filter by it
- Custom events, goals and conversion rates
- Who is online right now
- A public link for a site, if you want to share its numbers
- CSV export
- Visits are deleted after 24 months, or after 12 months or never, as you choose for each site
- Light and dark themes, on a computer or a phone

Add as many sites as you like. They all live in one dashboard:

![The list of sites, each with its visitors and a small chart of the last 24 hours](https://raw.githubusercontent.com/onekind-tech/peekaboo/main/docs/images/sites.png)

## Install

You need a [Cloudflare account](https://dash.cloudflare.com/sign-up) and Node 22.12 or newer. Your website can be hosted anywhere.

```sh
npx @onekind/peekaboo@latest install
```

The installer:

1. opens the Cloudflare login, if you are not signed in yet
2. asks for the address, which is a free `workers.dev` one or your own domain, such as `peek.example.com`
3. asks you to choose the password for your dashboard, of at least 12 characters
4. creates one Worker and one D1 database, both named `peekaboo`
5. prints the address of your dashboard

## Add your first site

Open the address, sign in and choose **Add site**. Then paste the tag it shows you into the head of every page:

```html
<script defer data-site-id="acme.dev" src="https://YOUR-WORKER-URL/t.js"></script>
```

Visits show up within seconds. If your site is built with a bundler, you can use [@onekind/peekaboo-sdk](https://www.npmjs.com/package/@onekind/peekaboo-sdk) instead of the tag.

## Track events

Call `peekaboo` when something happens, then turn on **Goal** for the events that matter most:

```js
peekaboo('signup', { plan: 'pro' });
```

![The Events page: three events with their visitors, totals and conversion rates, and signup marked as a goal](https://raw.githubusercontent.com/onekind-tech/peekaboo/main/docs/images/events.png)

## Update

Run the same command again. It asks nothing, and your data, password and domain stay.

```sh
npx @onekind/peekaboo@latest install
```

## Learn more

- [Install](https://peekaboo.onekind.tech/docs/install) and [add the tracker](https://peekaboo.onekind.tech/docs/tracker)
- [Events and goals](https://peekaboo.onekind.tech/docs/events)
- [Manage](https://peekaboo.onekind.tech/docs/manage): reset the password, use your own domain, remove Peekaboo
- [Limits and privacy](https://peekaboo.onekind.tech/docs/limits)
- [Source code](https://github.com/onekind-tech/peekaboo) and [issues](https://github.com/onekind-tech/peekaboo/issues)

The screenshots show the real dashboard with sample data.

MIT license. Made by [onekind](https://onekind.tech).
