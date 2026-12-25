import type { KeepMonths, PresetRange } from '@onekind/peekaboo-contracts';
import { useMutation, useQuery, useQueryClient, type Query } from '@tanstack/react-query';
import { ApiClient } from './client.ts';
import type { ApiError } from './errors.ts';
import { queryKeys } from './keys.ts';
import type { BreakdownQuery, StatsQuery } from './types.ts';

declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiError;
  }
}

const api = new ApiClient(globalThis.location?.origin ?? 'http://localhost');

// While new filters load, the old numbers stay, but only those of the same site.
const keepWithin =
  (site: string) =>
  <T>(data: T | undefined, query?: Pick<Query, 'queryKey'>): T | undefined =>
    query?.queryKey[1] === site ? data : undefined;

export const useSettings = () =>
  useQuery({ queryKey: queryKeys.settings(), queryFn: () => api.call(api.rpc.v1.settings.$get()) });

export const useSites = () =>
  useQuery({ queryKey: queryKeys.sites(), queryFn: () => api.call(api.rpc.v1.sites.$get()) });

export const useSiteStats = () =>
  useQuery({
    queryKey: queryKeys.siteStats(),
    queryFn: () => api.call(api.rpc.v1.stats.sites.$get()),
  });

export const useLastVisit = (site: string, { waiting = false } = {}) =>
  useQuery({
    queryKey: queryKeys.lastVisit(site),
    queryFn: () => api.call(api.rpc.v1.stats['last-visit'].$get({ query: { site } })),
    refetchInterval: ({ state }) => (waiting && !state.data?.lastHitAt ? 3000 : false),
  });

// The only number kept fresh while a page stays open. It reads just the last few minutes of visits.
export const useOnline = (site: string) =>
  useQuery({
    queryKey: queryKeys.online(site),
    queryFn: () => api.call(api.rpc.v1.stats.online.$get({ query: { site } })),
    enabled: Boolean(site),
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });

export const useStats = (query: StatsQuery) =>
  useQuery({
    queryKey: queryKeys.stats(query),
    queryFn: () => api.call(api.rpc.v1.stats.$get({ query })),
    enabled: Boolean(query.site),
    placeholderData: keepWithin(query.site),
  });

export const useBreakdown = (query: BreakdownQuery) =>
  useQuery({
    queryKey: queryKeys.breakdown(query),
    queryFn: () => api.call(api.rpc.v1.stats.breakdown.$get({ query })),
  });

export const useEvents = (query: StatsQuery) =>
  useQuery({
    queryKey: queryKeys.events(query),
    queryFn: () => api.call(api.rpc.v1.events.$get({ query })),
    placeholderData: keepWithin(query.site),
  });

export const useEvent = (query: StatsQuery, name: string) =>
  useQuery({
    queryKey: queryKeys.event(query, name),
    queryFn: () =>
      api.call(
        api.rpc.v1.events[':name'].$get({ param: { name: encodeURIComponent(name) }, query }),
      ),
  });

export const useEventProps = (query: StatsQuery, name: string) =>
  useQuery({
    queryKey: queryKeys.eventProps(query, name),
    queryFn: () =>
      api.call(
        api.rpc.v1.events[':name'].props.$get({ param: { name: encodeURIComponent(name) }, query }),
      ),
  });

export const usePublicStats = (publicId: string, range: PresetRange) =>
  useQuery({
    queryKey: queryKeys.publicStats(publicId, range),
    queryFn: () =>
      api.call(api.rpc.v1.public[':publicId'].$get({ param: { publicId }, query: { range } })),
    placeholderData: keepWithin(publicId),
  });

// Refetches whatever is on screen once the change is made.
function useChange<V, T>(run: (vars: V) => Promise<T>) {
  const cache = useQueryClient();
  return useMutation({ mutationFn: run, onSettled: () => cache.invalidateQueries() });
}

export const useSignIn = () =>
  useMutation({
    mutationFn: (password: string) => api.call(api.rpc.v1.session.$post({ json: { password } })),
  });

export const useSignOut = () =>
  useMutation({ mutationFn: () => api.call(api.rpc.v1.session.$delete()) });

export const useSetTimezone = () =>
  useChange((timezone: string) =>
    api.call(api.rpc.v1.settings.timezone.$put({ json: { timezone } })),
  );

export const useAddSite = () =>
  useChange((host: string) => api.call(api.rpc.v1.sites.$post({ json: { host } })));

export const useRemoveSite = () =>
  useChange((host: string) => api.call(api.rpc.v1.sites[':host'].$delete({ param: { host } })));

export const useClearSite = () =>
  useChange((host: string) =>
    api.call(api.rpc.v1.sites[':host'].data.$delete({ param: { host } })),
  );

export const useSetRetention = (host: string) =>
  useChange((months: KeepMonths) =>
    api.call(api.rpc.v1.sites[':host'].retention.$put({ param: { host }, json: { months } })),
  );

export const useSetPublicLink = (host: string) =>
  useChange(async (on: boolean) => {
    const link = api.rpc.v1.sites[':host']['public-link'];
    if (on) await api.call(link.$put({ param: { host } }));
    else await api.call(link.$delete({ param: { host } }));
  });

export const useSetGoal = (host: string) =>
  useChange(async ({ name, on }: { name: string; on: boolean }) => {
    const goal = api.rpc.v1.sites[':host'].goals[':name'];
    const param = { host, name: encodeURIComponent(name) };
    if (on) await api.call(goal.$put({ param }));
    else await api.call(goal.$delete({ param }));
  });
