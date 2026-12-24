import { sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const sites = sqliteTable('sites', { host: text('host').primaryKey() });
