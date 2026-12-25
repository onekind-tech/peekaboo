import { beforeEach, expect, test, vi } from 'vitest';

let sent: Array<[path: string, body: unknown]>;
let listeners: Record<string, (event?: unknown) => void>;
let stored: Record<string, string>;
const location = { pathname: '/', search: '' };

const load = () => import('./index.ts');
const goTo = (path: string) => history.pushState({}, '', path);

beforeEach(() => {
  vi.resetModules();
  vi.unstubAllGlobals();
  sent = [];
  listeners = {};
  stored = {};
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored[key] ?? null,
    setItem: (key: string, value: string) => {
      stored[key] = value;
    },
    removeItem: (key: string) => {
      delete stored[key];
    },
  });
  Object.assign(location, { pathname: '/', search: '' });
  vi.stubGlobal('window', {});
  vi.stubGlobal('location', location);
  vi.stubGlobal('document', { referrer: 'https://google.com/' });
  vi.stubGlobal('history', {
    pushState: (_state: unknown, _title: string, path: string) => {
      location.pathname = path;
    },
  });
  vi.stubGlobal('addEventListener', (type: string, run: () => void) => {
    listeners[type] = run;
  });
  vi.stubGlobal('navigator', {
    sendBeacon: (url: string, body: string) => {
      sent.push([url.replace('https://stats.dev', ''), JSON.parse(body)]);
    },
  });
});

test('records each page once, and where the visit came from only the first time', async () => {
  location.search = '?utm_source=mail&secret=1';
  const { init } = await load();
  init({ url: 'https://stats.dev/anything' });
  init({ url: 'https://stats.dev' });
  goTo('/pricing');
  goTo('/pricing');
  location.pathname = '/';
  listeners['popstate']?.();
  expect(sent).toEqual([
    ['/v1/hits', { path: '/', utm_source: 'mail', referrer: 'https://google.com/' }],
    ['/v1/hits', { path: '/pricing' }],
    ['/v1/hits', { path: '/' }],
  ]);
});

test('leaves out excluded paths and gives the source to the next page', async () => {
  location.pathname = '/reset/token';
  const { init } = await load();
  init({ url: 'https://stats.dev', exclude: ['/reset/'] });
  goTo('/home');
  expect(sent).toEqual([['/v1/hits', { path: '/home', referrer: 'https://google.com/' }]]);
});

test('keeps events until init, and sends the page first', async () => {
  const { init, track } = await load();
  track('early', { plan: 'pro' });
  expect(sent).toEqual([]);
  init({ url: 'https://stats.dev' });
  track('late');
  expect(sent.map(([path]) => path)).toEqual(['/v1/hits', '/v1/events', '/v1/events']);
  expect(sent[1]?.[1]).toEqual({ name: 'early', props: { plan: 'pro' } });
});

test('does nothing on a server', async () => {
  vi.stubGlobal('window', undefined);
  const { init, track } = await load();
  init({ url: 'https://stats.dev' });
  track('signup');
  expect(sent).toEqual([]);
});

test('sends the site id with pages and events', async () => {
  const { init, track } = await load();
  init({ url: 'https://stats.dev', siteId: 'acme.dev' });
  track('signup');
  expect(sent.map(([, body]) => body)).toMatchObject([
    { siteId: 'acme.dev' },
    { siteId: 'acme.dev' },
  ]);
});

test('counts a page that the Back button restores', async () => {
  const { init } = await load();
  init({ url: 'https://stats.dev' });
  listeners['pageshow']?.({ persisted: false });
  expect(sent).toHaveLength(1);
  listeners['pageshow']?.({ persisted: true });
  expect(sent.map(([, body]) => body)).toMatchObject([{ path: '/' }, { path: '/' }]);
});

test('waits until a page loaded ahead of time is opened', async () => {
  let open = () => {};
  vi.stubGlobal('document', {
    referrer: '',
    prerendering: true,
    addEventListener: (_type: string, run: () => void) => {
      open = run;
    },
  });
  const { init } = await load();
  init({ url: 'https://stats.dev' });
  expect(sent).toEqual([]);
  open();
  expect(sent).toHaveLength(1);
});

test('leaves out browsers that asked for it, until they undo it', async () => {
  const visit = async (search: string) => {
    vi.resetModules();
    location.search = search;
    const { init, track } = await load();
    init({ url: 'https://stats.dev' });
    track('signup');
  };
  await visit('?peekaboo=ignore');
  await visit('');
  expect(sent).toEqual([]);
  await visit('?peekaboo=count');
  expect(sent).toHaveLength(2);
  expect(stored).toEqual({});
});

test('still counts when the browser blocks storage', async () => {
  vi.stubGlobal('localStorage', undefined);
  const { init } = await load();
  init({ url: 'https://stats.dev' });
  expect(sent).toHaveLength(1);
});

test('leaves out automated browsers', async () => {
  vi.stubGlobal('navigator', { ...navigator, webdriver: true });
  const { init } = await load();
  init({ url: 'https://stats.dev' });
  expect(sent).toEqual([]);
});
