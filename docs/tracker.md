# Add the tracker

Put this tag in the head of every page. Your site's settings show it with your own address filled in.

```html
<script defer data-site-id="acme.dev" src="https://YOUR-WORKER-URL/t.js"></script>
```

If your site is built with a bundler, you can use the [SDK](../packages/sdk/README.md) instead. Do not use both, or every page counts twice.

| Attribute      | Meaning                                                   |
| -------------- | --------------------------------------------------------- |
| `data-site-id` | The domain you added in Peekaboo                          |
| `data-exclude` | Starts of paths to leave out, such as `/reset/, /invite/` |

**`data-site-id`** says which site a visit belongs to wherever the page runs, so visits from `localhost` and preview addresses count too. To keep those apart, add a second site such as `dev.acme.dev` and use its id there. Without the attribute, the page's own domain is used.

**`data-exclude`** matters for any address that holds a secret, such as a password reset link: full paths are stored, and they appear on public dashboards.

## Ad blockers

Some ad blockers stop analytics scripts, so a few visits are always missed. Serving Peekaboo from [your own domain](manage.md#use-your-own-domain) helps.
