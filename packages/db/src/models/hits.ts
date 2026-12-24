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
    referrer: text('referrer').notNull().default(''),
    utm_source: text('utm_source').notNull().default(''),
    utm_medium: text('utm_medium').notNull().default(''),
    utm_campaign: text('utm_campaign').notNull().default(''),
    utm_term: text('utm_term').notNull().default(''),
    utm_content: text('utm_content').notNull().default(''),
    region: text('region').notNull().default(''),
    city: text('city').notNull().default(''),
    os: text('os').notNull().default(''),
  },
  (t) => [primaryKey({ columns: [t.site, t.ts, t.visitor] })],
);
