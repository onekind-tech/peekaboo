# Manage

## Update

Run the command you installed with again. Your data, password and domain stay.

```sh
npx @onekind/peekaboo@latest install
```

## Change or reset the password

A lost password cannot be looked up, only replaced. No data is lost, and everyone is signed out. Run this outside the folder with Peekaboo's code, where `npx` does not find Wrangler.

```sh
npx wrangler secret put DASH_PASSWORD --name peekaboo
```

## Use your own domain

The domain has to be on the same Cloudflare account. The installer asks for one the first time. To add one later:

1. In the Cloudflare dashboard, open the `peekaboo` Worker and go to **Settings**, then **Domains & Routes**.
2. Add a custom domain, such as `peek.acme.dev`. Avoid names such as `stats.` or `analytics.`, which ad blockers look for.
3. Check that the `workers.dev` address is still on, then change the address in your tags. Turn the old one off only when no tag uses it.

Whether you or the installer added the domain, also turn on **Always Use HTTPS**, so your password is never sent unencrypted. In the Cloudflare dashboard, open the domain and go to **SSL/TLS**, then **Edge Certificates**. The setting applies to every address on that domain.

## Remove Peekaboo

```sh
npx wrangler delete peekaboo
npx wrangler d1 delete peekaboo
```

The second command permanently deletes all your statistics. Remove the tag from your pages as well.
