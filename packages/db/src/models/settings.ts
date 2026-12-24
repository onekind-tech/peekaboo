import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// One row for the whole dashboard. It is missing until someone chooses a timezone.
export const settings = sqliteTable('settings', {
  id: integer('id').primaryKey().default(1),
  timezone: text('timezone').notNull(),
});
