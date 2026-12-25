# Install

Peekaboo is one Cloudflare Worker and one D1 database, both named `peekaboo`. One scheduled job, of the 5 that a free account may have, adds up each finished day. A free Cloudflare account is enough to start.

## With the installer

Needs Node 22.12 or newer.

```sh
npx @onekind/peekaboo@latest install
```

It opens the Cloudflare login if you need it, then asks for two things:

- **The address:** a free `workers.dev` one, or your own domain on the same Cloudflare account. Avoid names such as `stats.` or `analytics.`, which ad blockers look for.
- **The dashboard password**, of at least 12 characters.

Then it creates the Worker and the database and prints the address, which can take a few minutes to start working. If your Cloudflare account has never had a Worker, Cloudflare may first want you to choose a `workers.dev` name: open the link it shows, choose one and press Enter to try again.

## From the code

Use this to deploy your own changes. Needs Node 22.18 or newer and pnpm 9.

```sh
git clone https://github.com/onekind-tech/peekaboo.git
cd peekaboo
pnpm install
pnpm run deploy
```

This builds your copy and runs the same installer. Type `run`: `pnpm deploy` is a different, built-in pnpm command.

## Your first site

1. Open the address the installer printed and sign in. Choose your timezone the first time.
2. Choose **Add site** and enter your domain.
3. Paste the tag it shows you into the head of every page. [Add the tracker](tracker.md) explains its options.

Visits show up within seconds.
