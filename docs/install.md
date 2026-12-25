# Install

Peekaboo is one Cloudflare Worker and one D1 database, both named `peekaboo`. One scheduled job, of the 5 that a free account may have, adds up each finished day. A free Cloudflare account is enough to start.

## With the installer

Needs Node 22.12 or newer.

```sh
npx @onekind/peekaboo@latest install
```

It opens the Cloudflare login if you need it, creates the Worker and the database, asks you to choose the dashboard password and whether to use your own domain, and prints the address. A new address can take a few minutes to start working.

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
