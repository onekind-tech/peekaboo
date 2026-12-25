export const GITHUB_URL = 'https://github.com/onekind-tech/peekaboo';
export const EVENT_CALL = "peekaboo('signup', { plan: 'free' })";
export const overviewUrl = (host: string) => `/overview?${new URLSearchParams({ site: host })}`;
export const scriptTag = (host: string) =>
  `<script defer data-site-id="${host}" src="${location.origin}/t.js"></script>`;
