# @onekind/peekaboo-sdk

The browser SDK for [Peekaboo](https://peekaboo.onekind.tech), self-hosted web analytics with no server to run. It records pages and events from an app built with a bundler, such as Next.js or Vite.

- Under 1 KB compressed, with no dependencies
- No cookies, and nothing stored in the browser
- Follows navigation in single-page apps by itself
- Written in TypeScript, types included

![The Events page in Peekaboo: three events with their visitors, totals and conversion rates, and signup marked as a goal](https://raw.githubusercontent.com/onekind-tech/peekaboo/main/docs/images/events.png)

## Before you start

The SDK sends visits to your own Peekaboo. If you do not have one yet, [install it](https://peekaboo.onekind.tech/docs/install) on your Cloudflare account with one command, then add your site in the dashboard.

Is your site not built with a bundler? Use the [script tag](https://peekaboo.onekind.tech/docs/tracker) instead; it does the same job. Do not use both on one site, or every page counts twice.

## Install

```sh
npm install @onekind/peekaboo-sdk
```

## Record pages

Call `init` once, in the browser entry of your app:

```ts
import { init } from '@onekind/peekaboo-sdk';

init({ url: 'https://YOUR-WORKER-URL', siteId: 'acme.dev' });
```

It records the current page and every later navigation. Calling it again, or on a server, does nothing.

| Framework     | Where to put it                                                                   |
| ------------- | --------------------------------------------------------------------------------- |
| Next.js       | `instrumentation-client.ts`, which runs once in the browser before the app starts |
| Vite          | The entry file, such as `src/main.ts` or `src/main.tsx`                           |
| Anything else | A file that runs once in the browser when the app starts                          |

## Record events

```ts
import { track } from '@onekind/peekaboo-sdk';

track('newsletter');
track('signup', { plan: 'pro', seats: 3 });
```

An event has a name and up to 10 properties, each a string, number or boolean. Do not send personal data such as names or emails. Events sent before `init` are kept until it runs.

To count an event as a success, turn on **Goal** for it on the Events page.

## Options

| Option    | Meaning                                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------------------------- |
| `url`     | Address of your Peekaboo Worker                                                                                   |
| `siteId`  | The domain you added in Peekaboo; without it, the page's own domain is used, so visits from localhost are ignored |
| `exclude` | Starts of paths to leave out, such as `['/reset/', '/invite/']`                                                   |

Use `exclude` for any address that holds a secret, such as a password reset link: full paths are stored, and they appear on public dashboards.

## If no visits show up

- Check that `siteId` is the domain you added in Peekaboo, and that `url` is the address of your dashboard.
- Turn off your ad blocker for a moment. Some stop analytics; serving Peekaboo from [your own domain](https://peekaboo.onekind.tech/docs/manage#use-your-own-domain) helps.
- Open the page in a normal browser. Automated browsers, such as those in tests, are not counted.

## Learn more

[Documentation](https://peekaboo.onekind.tech/docs/install), [source code](https://github.com/onekind-tech/peekaboo) and [issues](https://github.com/onekind-tech/peekaboo/issues). The screenshot shows the real dashboard with sample data.

MIT license. Made by [onekind](https://onekind.tech).
