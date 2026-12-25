# @onekind/peekaboo-sdk

Browser SDK for [Peekaboo](https://github.com/onekind-tech/peekaboo), self-hosted web analytics with no server to run. No dependencies and no cookies.

Use it when your site is built with a bundler. Otherwise the script tag does the same job; do not use both on one site, or every page counts twice.

```sh
npm install @onekind/peekaboo-sdk
```

```ts
import { init, track } from '@onekind/peekaboo-sdk';

init({ url: 'https://YOUR-WORKER-URL', siteId: 'acme.dev' });

track('signup', { plan: 'pro' });
```

`init` records the current page and every later navigation. Call it once, in the browser entry of your app. Calling it again, or on a server, does nothing.

In Next.js, put it in `instrumentation-client.ts`, which runs once in the browser before the app starts.

| Option    | Meaning                                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------------------------- |
| `url`     | Address of your Peekaboo Worker                                                                                   |
| `siteId`  | The domain you added in Peekaboo; without it, the page's own domain is used, so visits from localhost are ignored |
| `exclude` | Starts of paths to leave out, such as `['/reset/', '/invite/']`                                                   |

`track` takes a name and up to 10 properties, each a string, number or boolean. Do not send personal data.
