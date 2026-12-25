# Limits and privacy

## Limits

- Cloudflare's free plan allows 100,000 D1 rows written and 5 million read a day. Every pageview or event writes one row; the dashboard adds up finished days once, so opening it mostly reads today's visits. Filters, exports and ranges of up to two days read every visit of their period. Past either limit, recording and the dashboard stop until midnight UTC.
- A free D1 database holds 500 MB, roughly 2 million pageviews.
- Expired visits are deleted at up to 2,000 rows an hour, because each one counts as a row written.
- Tracking and public links accept 60 requests a minute from one network, so a very busy office may be undercounted. To change that, raise `PUBLIC_LIMIT` in `apps/api/wrangler.jsonc` and deploy from the code.
- As with any script-based analytics, someone determined can send fake visits. The rate limit slows one network down; it does not stop many.
- Public dashboards show stored numbers: up to 5 minutes old for today and the last 24 hours, up to an hour for longer ranges.

## Privacy

Visitors get no cookies and nothing is kept in their browser; only signing in to the dashboard sets a cookie. Visitors are counted by a hash of IP, user agent, site and a random salt, so someone who returns on another day counts as a new visitor. IPs and user agents are never stored.

The salt is deleted within an hour of the day ending, in the timezone you chose. Cloudflare keeps restorable D1 history for 7 days (30 on the paid plan) and this cannot be turned off, so until then the owner of the account could recover a deleted salt.

Country, region and city come from Cloudflare; browser, system and device type from the user agent. Of a page's query string, only the `utm_` tags are kept.

## Your part

Peekaboo collects little, but whether your site follows privacy laws such as the GDPR also depends on how you use it. This is not legal advice.

- **Tell your visitors.** Mention Peekaboo in your privacy policy: what it records, and that Cloudflare stores it for you.
- **Check whether you need consent.** In some countries the rules cover any script that reads information from a visitor's device, with or without cookies. If you need consent, add the tag to the page only after the visitor agrees.
- **Decide how long to keep visits.** Visits, events and totals are deleted after 24 months. In a site's settings you can choose 12 months, or keep them forever.
- **Keep personal data out.** Leave out paths that contain names or secrets with [`data-exclude`](tracker.md), and do not send personal data in events.

Peekaboo has no opt-out for visitors, and the installer cannot keep the database in one region, such as the EU.
