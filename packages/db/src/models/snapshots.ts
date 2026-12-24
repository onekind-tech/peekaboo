import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// Ready-made answers for public dashboards. The body is null while the first one is being made.
export const snapshots = sqliteTable(
  'snapshots',
  {
    site: text('site').notNull(),
    range: text('range').notNull(),
    body: text('body'),
    freshUntil: integer('fresh_until').notNull(),
  },
  (t) => [primaryKey({ columns: [t.site, t.range] })],
);
