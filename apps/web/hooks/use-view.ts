'use client';

import { FILTER_KINDS, type FilterKind } from '@/lib/dimensions';
import type { Period } from '@/lib/ranges';
import type { StatsQuery } from '@onekind/peekaboo-api-client';
import { PRESET_RANGES } from '@onekind/peekaboo-contracts';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export interface Filter {
  kind: FilterKind;
  value: string;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function periodFrom(params: URLSearchParams): Period {
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const valid = [from, to].every((day) => DAY.test(day) && !Number.isNaN(Date.parse(day)));
  if (params.get('range') === 'custom' && valid && from <= to) return { range: 'custom', from, to };
  return { range: PRESET_RANGES.find((range) => range === params.get('range')) ?? '30d' };
}

// The site, dates and filters live in the URL, so every section shares them and Back works.
export function useView() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const site = params.get('site') ?? '';
  const period = periodFrom(params);
  const filters: Filter[] = [...params].flatMap(([name, value]) => {
    const kind = FILTER_KINDS.find((k) => k === name);
    return kind ? [{ kind, value }] : [];
  });

  const query: StatsQuery = {
    site,
    ...period,
    ...Object.fromEntries(filters.map(({ kind, value }) => [kind, value])),
  };

  const set = (changes: Record<string, string | null>, how: 'push' | 'replace' = 'push') => {
    const next = new URLSearchParams(params);
    next.delete('page');
    for (const [name, value] of Object.entries(changes)) {
      if (value === null) next.delete(name);
      else next.set(name, value);
    }
    router[how](`${pathname}?${next}`, { scroll: false });
  };

  const hrefTo = (section: string, extra: Record<string, string> = {}) => {
    const kept = new URLSearchParams({ site, ...extra });
    for (const name of ['range', 'from', 'to']) {
      const value = params.get(name);
      if (value) kept.set(name, value);
    }
    for (const { kind, value } of filters) kept.set(kind, value);
    return `/${section}?${kept}`;
  };

  return {
    site,
    period,
    filters,
    query,
    param: (name: string) => params.get(name) ?? '',
    set,
    hrefTo,
    setPeriod: ({ range, from, to }: Period) => set({ range, from: from ?? null, to: to ?? null }),
    // Cities and regions share names across countries, so their country is filtered too.
    setFilter: (kind: FilterKind, value: string, country = '') =>
      set({ [kind]: value, ...(country && { country }) }),
    removeFilter: (kind: FilterKind) => set({ [kind]: null }),
    clearFilters: () => set(Object.fromEntries(FILTER_KINDS.map((kind) => [kind, null]))),
  };
}

export type View = ReturnType<typeof useView>;
