import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// Visitor hashes use the day's salt, deleted once the day is over so they cannot be traced back.
export const salts = sqliteTable('salts', {
  day: integer('day').primaryKey(),
  salt: text('salt').notNull(),
});
