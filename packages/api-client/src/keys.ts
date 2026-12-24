import type { StatsQuery } from './types.ts';

export const queryKeys = {
  sites: () => ['sites'] as const,
  stats: (query: StatsQuery) => ['stats', query] as const,
  events: (query: StatsQuery) => ['events', 'list', query] as const,
  eventProps: (query: StatsQuery, name: string) => ['events', 'props', query, name] as const,
} as const;
