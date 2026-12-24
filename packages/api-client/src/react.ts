import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { ApiClient } from './client.ts';
import type { ApiError } from './errors.ts';
import { queryKeys } from './keys.ts';
import type { StatsQuery } from './types.ts';

declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiError;
  }
}

const api = new ApiClient(globalThis.location?.origin ?? 'http://localhost');

export const useSites = () =>
  useQuery({ queryKey: queryKeys.sites(), queryFn: () => api.call(api.rpc.v1.sites.$get()) });

export const useStats = (query: StatsQuery) =>
  useQuery({
    queryKey: queryKeys.stats(query),
    queryFn: () => api.call(api.rpc.v1.stats.$get({ query })),
    enabled: Boolean(query.site),
    placeholderData: keepPreviousData,
  });

export const useEvents = (query: StatsQuery) =>
  useQuery({
    queryKey: queryKeys.events(query),
    queryFn: () => api.call(api.rpc.v1.events.$get({ query })),
    enabled: Boolean(query.site),
    placeholderData: keepPreviousData,
  });

export const useEventProps = (query: StatsQuery, name: string) =>
  useQuery({
    queryKey: queryKeys.eventProps(query, name),
    queryFn: () =>
      api.call(
        api.rpc.v1.events[':name'].props.$get({ param: { name: encodeURIComponent(name) }, query }),
      ),
  });

function useInvalidating<V, R>(key: QueryKey, run: (vars: V) => Promise<R>) {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSettled: () => cache.invalidateQueries({ queryKey: key }),
  });
}

export const useAddSite = () =>
  useInvalidating(queryKeys.sites(), (host: string) =>
    api.call(api.rpc.v1.sites.$post({ json: { host } })),
  );

export const useRemoveSite = () =>
  useInvalidating(queryKeys.sites(), (host: string) =>
    api.call(api.rpc.v1.sites[':host'].$delete({ param: { host } })),
  );
