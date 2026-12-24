'use client';

import { DIMENSIONS, RANGE_DAYS, type Dimension, type RangeDays } from '@peekaboo/contracts';
import { useRouter, useSearchParams } from 'next/navigation';

export type Filters = Partial<Record<Dimension, string>>;

// The site, range and filters live in the URL, so a view can be bookmarked and Back works.
export function useStatsQuery(sites: string[]) {
  const params = useSearchParams();
  const router = useRouter();

  const wanted = params.get('site') ?? '';
  const site = sites.includes(wanted) ? wanted : (sites[0] ?? '');
  const days: RangeDays = RANGE_DAYS.find((d) => d === params.get('days')) ?? '7';

  const filters: Filters = {};
  for (const dimension of DIMENSIONS) {
    const value = params.get(dimension);
    if (value !== null) filters[dimension] = value;
  }

  const set = (key: 'site' | 'days' | Dimension, value: string | null) => {
    const next = new URLSearchParams(params.toString());
    if (value === null) next.delete(key);
    else next.set(key, value);
    router.push(`/?${next.toString()}`, { scroll: false });
  };

  return { site, days, filters, set };
}
