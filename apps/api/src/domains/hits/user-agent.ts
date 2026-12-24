const BOTS = /bot|crawl|spider|slurp|headless|lighthouse|preview|curl|wget|python|axios|node/i;

const BROWSERS: Array<[string, RegExp]> = [
  ['Edge', /Edg/],
  ['Opera', /OPR/],
  ['Samsung Internet', /SamsungBrowser/],
  ['Firefox', /Firefox|FxiOS/],
  ['Chrome', /Chrome|CriOS/],
  ['Safari', /Safari/],
];

export const isBot = (userAgent: string): boolean => !userAgent || BOTS.test(userAgent);

export const browserOf = (userAgent: string): string =>
  BROWSERS.find(([, pattern]) => pattern.test(userAgent))?.[0] ?? 'Other';

export function deviceOf(userAgent: string): string {
  if (/iPad|Tablet|Android(?!.*Mobile)/.test(userAgent)) return 'Tablet';
  return /Mobi/.test(userAgent) ? 'Mobile' : 'Desktop';
}
