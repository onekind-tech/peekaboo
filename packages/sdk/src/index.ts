export interface Options {
  /** Address of your Peekaboo Worker, such as https://stats.example.com */
  url: string;
  /** The site's domain as added in Peekaboo. Needed on localhost and preview addresses. */
  siteId?: string;
  /** Starts of paths to leave out, such as /reset/ */
  exclude?: string[];
}

export type Props = Record<string, string | number | boolean>;

let origin = '';
let site: string | undefined;
const early: Array<[name: string, props?: Props]> = [];

/** Records the current page and every later navigation. Does nothing on a server or when repeated. */
export function init({ url, siteId, exclude = [] }: Options): void {
  if (typeof window === 'undefined' || origin || navigator.webdriver) return;
  const query = new URLSearchParams(location.search);
  if (isIgnored(query.get('peekaboo'))) return;
  origin = new URL(url).origin;
  site = siteId;

  const tags = [...query].filter(([key]) => key.startsWith('utm_'));
  let arrival: Record<string, string> = {
    ...Object.fromEntries(tags),
    referrer: document.referrer,
  };
  let last = '';
  const hit = () => {
    const path = location.pathname;
    if (path === last) return;
    last = path;
    if (exclude.some((start) => path.startsWith(start))) return;
    send('/v1/hits', { ...arrival, path });
    arrival = {};
  };

  const push = history.pushState.bind(history);
  history.pushState = (...args) => {
    push(...args);
    hit();
  };
  addEventListener('popstate', hit);
  // The Back button can bring a page back from memory without running this script again.
  addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    last = '';
    hit();
  });
  // Chrome may load a page before anyone opens it.
  if ('prerendering' in document && document.prerendering) {
    document.addEventListener('prerenderingchange', hit, { once: true });
  } else hit();
  for (const args of early.splice(0)) track(...args);
}

/** Records a custom event. Events sent before init are kept until it runs. */
export function track(name: string, props?: Props): void {
  if (typeof window === 'undefined') return;
  if (origin) send('/v1/events', { name, props });
  else early.push([name, props]);
}

// ?peekaboo=ignore on any page keeps this browser out of the numbers, ?peekaboo=count undoes it.
function isIgnored(choice: string | null): boolean {
  try {
    if (choice === 'ignore') localStorage.setItem('peekaboo', choice);
    if (choice === 'count') localStorage.removeItem('peekaboo');
    return localStorage.getItem('peekaboo') === 'ignore';
  } catch {
    // The browser blocks storage.
    return false;
  }
}

// Sent as text/plain, which needs no CORS preflight, and survives the page closing.
const send = (path: string, body: object) =>
  navigator.sendBeacon(origin + path, JSON.stringify({ siteId: site, ...body }));
