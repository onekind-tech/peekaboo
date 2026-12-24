import { primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const goals = sqliteTable(
  'goals',
  { site: text('site').notNull(), name: text('name').notNull() },
  (t) => [primaryKey({ columns: [t.site, t.name] })],
);
