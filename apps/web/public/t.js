(() => {
  const { origin } = new URL(document.currentScript.src);
  const send = (path, body) => navigator.sendBeacon(origin + path, JSON.stringify(body));

  const utm = new URLSearchParams(location.search).get('utm_source');
  let source = utm || document.referrer;
  let last;
  const hit = () => {
    if (location.pathname === last) return;
    last = location.pathname;
    send('/v1/hits', { path: last, source });
    source = '';
  };
  const push = history.pushState;
  history.pushState = function (...args) {
    push.apply(this, args);
    hit();
  };
  addEventListener('popstate', hit);
  hit();

  const queued = window.peekaboo?.q ?? [];
  window.peekaboo = (name, props) => send('/v1/events', { name, props });
  for (const args of queued) window.peekaboo(...args);
})();
