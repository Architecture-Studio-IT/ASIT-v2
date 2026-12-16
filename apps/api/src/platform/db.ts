import { PGlite } from '@electric-sql/pglite';
import { drizzle, type PgliteDatabase } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as schema from '../db/schema/index';

export type Db = PgliteDatabase<typeof schema>;

export type DbHandle = { readonly db: Db; readonly client: PGlite };

/** Dossier des migrations SQL versionnées (`apps/api/drizzle`). */
export const MIGRATIONS_FOLDER = fileURLToPath(new URL('../../drizzle', import.meta.url));

/** PGlite en mémoire (tests) ou persisté dans `dataDir` (dev). */
export const createDb = (dataDir?: string): DbHandle => {
  if (dataDir) mkdirSync(dirname(dataDir), { recursive: true });
  const client = dataDir ? new PGlite(dataDir) : new PGlite();
  return { db: drizzle(client, { schema }), client };
};

export const migrateDb = async (db: Db): Promise<void> => {
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
};
