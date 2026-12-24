import type { events, hits } from './models/index.ts';

export type EventRow = typeof events.$inferSelect;
export type Hit = typeof hits.$inferSelect;
