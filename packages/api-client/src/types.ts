import type { AppType } from '@peekaboo/api';
import type { hc, InferRequestType, InferResponseType } from 'hono/client';

type Rpc = ReturnType<typeof hc<AppType>>;
type Data<E> =
  InferResponseType<E> extends infer B ? (B extends { data: infer D } ? D : never) : never;

export type StatsQuery = InferRequestType<Rpc['v1']['stats']['$get']>['query'];
export type StatsView = Data<Rpc['v1']['stats']['$get']>;
export type StatsTotals = StatsView['current'];
export type StatsPoint = StatsView['series'][number];
export type EventView = Data<Rpc['v1']['events']['$get']>[number];
export type StatsRow = StatsView['top']['path'][number];
