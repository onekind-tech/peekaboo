import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// The totals of each finished day, so the dashboard need not read every hit again. Visitor hashes
// change daily, so visitors and visits of separate days can be added up.
export const daily = sqliteTable(
  'daily',
  {
    site: text('site').notNull(),
    // A dimension, or "total" for the whole site.
    dim: text('dim').notNull(),
    // Midnight on the wall clock of the chosen timezone.
    day: integer('day').notNull(),
    name: text('name').notNull(),
    // Only for cities and regions, whose names repeat across countries.
    country: text('country').notNull(),
    views: integer('views').notNull(),
    visitors: integer('visitors').notNull(),
    visits: integer('visits').notNull(),
    bounces: integer('bounces').notNull(),
    visitMs: integer('visit_ms').notNull(),
  },
  (t) => [primaryKey({ columns: [t.site, t.dim, t.day, t.name, t.country] })],
);
