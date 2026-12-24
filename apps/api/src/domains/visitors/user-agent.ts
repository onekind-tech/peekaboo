const BOTS = /bot|crawl|spider|slurp|headless|lighthouse|preview|curl|wget|python|axios|node/i;

const BROWSERS: Array<[string, RegExp]> = [
  ['Edge', /Edg/],
  ['Opera', /OPR/],
  ['Samsung Internet', /SamsungBrowser/],
  ['Firefox', /Firefox|FxiOS/],
  ['Chrome', /Chrome|CriOS/],
  ['Safari', /Safari/],
];

const SYSTEMS: Array<[string, RegExp]> = [
  ['iOS', /iPhone|iPad|iPod/],
  ['Android', /Android/],
  ['Windows', /Windows/],
  ['ChromeOS', /CrOS/],
  ['macOS', /Macintosh/],
  ['Linux', /Linux/],
];

export const isBot = (userAgent: string): boolean => !userAgent || BOTS.test(userAgent);

const nameIn = (table: Array<[string, RegExp]>, userAgent: string): string =>
  table.find(([, pattern]) => pattern.test(userAgent))?.[0] ?? 'Other';

export const browserOf = (userAgent: string): string => nameIn(BROWSERS, userAgent);

export const osOf = (userAgent: string): string => nameIn(SYSTEMS, userAgent);

export function deviceOf(userAgent: string): string {
  if (/iPad|Tablet|Android(?!.*Mobile)/.test(userAgent)) return 'Tablet';
  return /Mobi/.test(userAgent) ? 'Mobile' : 'Desktop';
}
