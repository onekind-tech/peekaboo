import type { StatsQuery } from './types.ts';

export const queryKeys = {
  sites: () => ['sites'] as const,
  stats: (query: StatsQuery) => ['stats', query] as const,
} as const;
