import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { loadConfig } from '../src/config/env';
import { appMeta } from '../src/db/schema/index';
import { createDb, migrateDb } from '../src/platform/db';

const config = loadConfig(process.env);
const dir = resolve(config.devDbDir);
// Garde-fou : on ne supprime que des dossiers de données de dev (sous un dossier `.data`).
if (!/[\\/]\.data[\\/]/.test(`${dir}/`)) {
  throw new Error(`Refus de supprimer ${dir} : DEV_DB_DIR doit être sous un dossier .data/`);
}
await rm(dir, { recursive: true, force: true });

const { db, client } = createDb(dir);
await migrateDb(db);
await db.insert(appMeta).values({ key: 'seed', value: 'skeleton' });
await client.close();
console.log(`Base de dev réinitialisée : ${dir}`);
