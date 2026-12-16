import { pgTable, text, timestamp } from 'drizzle-orm/pg-core';

/** Table technique clé/valeur (version du jeu de données, marqueur de seed…). */
export const appMeta = pgTable('app_meta', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
