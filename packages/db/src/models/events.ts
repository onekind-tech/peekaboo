import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const events = sqliteTable(
  'events',
  {
    site: text('site').notNull(),
    ts: integer('ts').notNull(),
    visitor: text('visitor').notNull(),
    name: text('name').notNull(),
    props: text('props', { mode: 'json' }).$type<Record<string, string>>().notNull(),
  },
  (t) => [primaryKey({ columns: [t.site, t.ts, t.visitor, t.name] })],
);
