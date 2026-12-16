import { loadConfig } from '../src/config/env';
import { createDb, migrateDb } from '../src/platform/db';

const config = loadConfig(process.env);
if (config.databaseUrl)
  throw new Error(
    'DATABASE_URL non pris en charge pour l’instant : base PGlite de dev uniquement.',
  );

const { db, client } = createDb(config.devDbDir);
await migrateDb(db);
await client.close();
console.log(`Migrations appliquées sur ${config.devDbDir}`);
