import type { events, hits, sites } from './models/index.ts';

export type EventRow = typeof events.$inferSelect;
export type Hit = typeof hits.$inferSelect;
export type Site = typeof sites.$inferSelect;
