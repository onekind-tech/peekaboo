import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const hits = sqliteTable(
  'hits',
  {
    site: text('site').notNull(),
    ts: integer('ts').notNull(),
    visitor: text('visitor').notNull(),
    path: text('path').notNull(),
    source: text('source').notNull(),
    country: text('country').notNull(),
    browser: text('browser').notNull(),
    device: text('device').notNull(),
  },
  (t) => [primaryKey({ columns: [t.site, t.ts, t.visitor] })],
);
