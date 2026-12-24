import type { RangeDays } from '@peekaboo/contracts';
import { Time } from '@peekaboo/shared';

export function rangeOf(days: RangeDays, now: number) {
  const step = days === '1' ? Time.HOUR : Time.DAY;
  const buckets = days === '1' ? 24 : Number(days);
  const first = Math.floor(now / step) - buckets + 1;
  return { step, buckets, first, start: first * step };
}
