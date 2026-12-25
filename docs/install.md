# Installing

Peekaboo is one Cloudflare Worker and one D1 database, both named `peekaboo`. One scheduled job, of the 5 that a free account may have, adds up each finished day. A free Cloudflare account is enough to start.

## With the installer

Needs Node 22.12 or newer.

```sh
npx @onekind/peekaboo@latest install
```

It opens the Cloudflare login if you need it, creates the Worker and the database, asks you to choose the dashboard password, and prints the address. A new address can take a few minutes to start working.

## From the code

Use this to deploy your own changes. Needs Node 22.18 or newer and pnpm 9.

```sh
git clone https://github.com/onekind-tech/peekaboo.git
cd peekaboo
pnpm install
pnpm run deploy
```

This builds your copy and runs the same installer. Type `run`: `pnpm deploy` is a different, built-in pnpm command.

## Afterwards

| To                  | Do this                                                                                                                                                                                        |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Update              | Run the same command again. Your data and password stay.                                                                                                                                       |
| Change the password | `npx wrangler secret put DASH_PASSWORD --name peekaboo`. This signs everyone out.                                                                                                              |
| Use your own domain | In the Cloudflare dashboard, open the `peekaboo` Worker and add a custom domain. Then use that address in your tags. Avoid names such as `stats.` or `analytics.`, which ad blockers look for. |
| Remove it           | `npx wrangler delete peekaboo`, then `npx wrangler d1 delete peekaboo`. The second deletes all your statistics.                                                                                |

## Add the tracker

Use the script tag or the [SDK](../packages/sdk/README.md), not both.

```html
<script defer data-site-id="acme.dev" src="https://YOUR-WORKER-URL/t.js"></script>
```

| Attribute      | Meaning                                                   |
| -------------- | --------------------------------------------------------- |
| `data-site-id` | The domain you added in Peekaboo                          |
| `data-exclude` | Starts of paths to leave out, such as `/reset/, /invite/` |

**`data-site-id`** says which site a visit belongs to wherever the page runs, so visits from `localhost` and preview addresses count too. To keep those apart, add a second site such as `dev.acme.dev` and use its id there. Without the attribute, the page's own domain is used.

**Your own visits** can be left out: in a site's settings, choose **Ignore this browser**, or open any page of the site with `?peekaboo=ignore` at the end of its address. `?peekaboo=count` undoes it. It is remembered per browser and per address, so do it on `localhost` as well. Automated browsers, such as Playwright's, are never counted.

**`data-exclude`** matters for any address that holds a secret, such as a password reset link: full paths are stored, and they appear on public dashboards.

## Send events

```js
peekaboo('signup');
peekaboo('signup', { plan: 'pro', seats: 3 });
```

Up to 10 properties per event, each a string, number or boolean. Do not send personal data such as names or emails.

The script is deferred. If you call `peekaboo` while the page is still loading, put this above the tag; it keeps early calls until the script is ready:

```html
<script>
  window.peekaboo =
    window.peekaboo ||
    function () {
      (peekaboo.q = peekaboo.q || []).push(arguments);
    };
</script>
```

## Limits

- Cloudflare's free plan allows 100,000 D1 rows written and 5 million read a day. Every pageview or event writes one row; the dashboard adds up finished days once, so opening it mostly reads today's visits. Filters, exports and ranges of up to two days read every visit of their period. Past either limit, recording and the dashboard stop until midnight UTC.
- Tracking and public links accept 60 requests a minute from one network, so a very busy office may be undercounted. To change that, raise `PUBLIC_LIMIT` in `apps/api/wrangler.jsonc` and deploy from the code.
- As with any script-based analytics, someone determined can send fake visits. The rate limit slows one network down; it does not stop many.
- Public dashboards show stored numbers: up to 5 minutes old for today and the last 24 hours, up to an hour for longer ranges.

## Privacy

Visitors get no cookies and nothing is kept in their browser, unless someone chooses to be ignored; only signing in to the dashboard sets a cookie. Visitors are counted by a hash of IP, user agent, site and a random salt, so someone who returns on another day counts as a new visitor. IPs and user agents are never stored.

The salt is deleted when the first hit of the next day arrives, in the timezone you chose. Cloudflare keeps restorable D1 history for 7 days (30 on the paid plan) and this cannot be turned off, so until then the owner of the account could recover a deleted salt.

Country, region and city come from Cloudflare; browser, system and device type from the user agent. Of a page's query string, only the `utm_` tags are kept.
