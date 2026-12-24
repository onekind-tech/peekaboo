import { Time } from './time.ts';

const COMPACT = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const PERCENT = new Intl.NumberFormat('en-US', { style: 'percent' });
const SHARE = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 });
const REGIONS = new Intl.DisplayNames('en', { type: 'region' });

export class Format {
  static count(n: number): string {
    return n.toLocaleString('en-US');
  }

  static compact(n: number): string {
    return n < 10_000 ? Format.count(n) : COMPACT.format(n);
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

  static utcDay(ts: number): string {
    return new Date(ts).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
  }

  static clock(ts: number): string {
    return new Date(ts).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
  }

  // Cloudflare sends XX for an unknown country and T1 for Tor.
  static country(code: string): string {
    if (code === 'T1') return 'Tor';
    if (!/^[A-Z]{2}$/.test(code) || code === 'XX') return 'Unknown';
    const flag = String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));
    return `${flag} ${REGIONS.of(code) ?? code}`;
  }
}
