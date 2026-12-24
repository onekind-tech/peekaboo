(() => {
  const url = new URL('/api/hit', document.currentScript.src).href;
  const utm = new URLSearchParams(location.search).get('utm_source');
  let source = utm || document.referrer;
  let last;
  const hit = () => {
    if (location.pathname === last) return;
    last = location.pathname;
    navigator.sendBeacon(url, JSON.stringify({ path: last, source }));
    source = ''; // only the landing page gets credited to the source
  };
  // Single-page apps navigate through the history API.
  const push = history.pushState;
  history.pushState = function (...args) {
    push.apply(this, args);
    hit();
  };
  addEventListener('popstate', hit);
  hit();
})();
