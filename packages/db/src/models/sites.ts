import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const sites = sqliteTable('sites', {
  host: text('host').primaryKey(),
  // Anyone who knows this id can read the site's dashboard; null keeps it private.
  publicId: text('public_id').unique(),
  // Older visits are deleted; null keeps them forever.
  keepMonths: integer('keep_months').default(24),
});
