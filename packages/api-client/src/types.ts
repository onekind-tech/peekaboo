import type { AppType } from '@onekind/peekaboo-api';
import type { hc, InferRequestType, InferResponseType } from 'hono/client';

type Rpc = ReturnType<typeof hc<AppType>>;
type Data<E> =
  InferResponseType<E> extends infer B ? (B extends { data: infer D } ? D : never) : never;

export type StatsQuery = InferRequestType<Rpc['v1']['stats']['$get']>['query'];
export type BreakdownQuery = InferRequestType<Rpc['v1']['stats']['breakdown']['$get']>['query'];
export type StatsView = Data<Rpc['v1']['stats']['$get']>;
export type StatsTotals = StatsView['current'];
export type EventView = Data<Rpc['v1']['events']['$get']>[number];
export type EventPropView = Data<Rpc['v1']['events'][':name']['props']['$get']>[number];
export type SiteView = Data<Rpc['v1']['sites']['$get']>[number];
export type SiteStatsView = Data<Rpc['v1']['stats']['sites']['$get']>[number];
