(() => {
  const url = new URL('/v1/hits', document.currentScript.src).href;
  const utm = new URLSearchParams(location.search).get('utm_source');
  let source = utm || document.referrer;
  let last;
  const hit = () => {
    if (location.pathname === last) return;
    last = location.pathname;
    navigator.sendBeacon(url, JSON.stringify({ path: last, source }));
    source = '';
  };
  const push = history.pushState;
  history.pushState = function (...args) {
    push.apply(this, args);
    hit();
  };
  addEventListener('popstate', hit);
  hit();
})();
