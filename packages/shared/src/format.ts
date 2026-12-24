import { Time } from './time.ts';

const PERCENT = new Intl.NumberFormat('en-US', { style: 'percent' });
const SHARE = new Intl.NumberFormat('en-US', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const UTC_DAY = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
const UTC_DATE = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const AGO = new Intl.RelativeTimeFormat('en');
const REGIONS = new Intl.DisplayNames('en', { type: 'region' });

export class Format {
  static count(n: number): string {
    return n.toLocaleString('en-US');
  }

  static percent(share: number): string {
    return PERCENT.format(share);
  }

  static share(share: number): string {
    return SHARE.format(share);
  }

  static duration(ms: number): string {
    const seconds = Math.round(ms / Time.SECOND);
    if (seconds < 60) return `${seconds}s`;
    return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`;
  }

  static ago(ts: number, now = Date.now()): string {
    const minutes = Math.floor((now - ts) / Time.MINUTE);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return AGO.format(-minutes, 'minute');
    if (minutes < 48 * 60) return AGO.format(-Math.floor(minutes / 60), 'hour');
    return AGO.format(-Math.floor(minutes / 60 / 24), 'day');
  }

  static utcDay(ts: number): string {
    return UTC_DAY.format(ts);
  }

  static utcDate(ts: number): string {
    return UTC_DATE.format(ts);
  }

  static timezone(name: string): string {
    return name.replaceAll('_', ' ');
  }

  // Cloudflare sends XX for an unknown country and T1 for Tor.
  static country(code: string): string {
    if (code === 'T1') return 'Tor';
    if (!/^[A-Z]{2}$/.test(code) || code === 'XX') return 'Unknown';
    return REGIONS.of(code) ?? code;
  }
}
