import { loadConfig } from '../src/config/env';
import { appMeta } from '../src/db/schema/index';
import { createDb, migrateDb } from '../src/platform/db';

const config = loadConfig(process.env);
const { db, client } = createDb(config.devDbDir);
await migrateDb(db);
// Marqueur de seed : le jeu fictif « Groupe Norvane » sera ajouté ici par les tickets qui créent les tables métier.
await db
  .insert(appMeta)
  .values({ key: 'seed', value: 'skeleton' })
  .onConflictDoUpdate({ target: appMeta.key, set: { value: 'skeleton', updatedAt: new Date() } });
await client.close();
console.log(`Seed appliqué sur ${config.devDbDir}`);
