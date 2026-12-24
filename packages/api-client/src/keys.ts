import type { PresetRange } from '@onekind/peekaboo-contracts';
import type { BreakdownQuery, StatsQuery } from './types.ts';

// The site comes second, so data of one site is never shown while another loads.
export const queryKeys = {
  settings: () => ['settings'] as const,
  sites: () => ['sites'] as const,
  siteStats: () => ['sites', 'stats'] as const,
  lastVisit: (site: string) => ['last-visit', site] as const,
  online: (site: string) => ['online', site] as const,
  stats: (query: StatsQuery) => ['stats', query.site, query] as const,
  breakdown: (query: BreakdownQuery) => ['breakdown', query.site, query] as const,
  events: (query: StatsQuery) => ['events', query.site, query] as const,
  event: (query: StatsQuery, name: string) => ['event', query.site, name, query] as const,
  eventProps: (query: StatsQuery, name: string) =>
    ['event-props', query.site, name, query] as const,
  publicStats: (publicId: string, range: PresetRange) => ['public', publicId, range] as const,
} as const;
