import { buildApp } from './app';
import { loadConfig } from './config/env';
import { createDb, migrateDb } from './platform/db';
import pkg from '../package.json' with { type: 'json' };

const config = loadConfig(process.env);
if (config.databaseUrl) {
  throw new Error(
    'DATABASE_URL : PostgreSQL serveur non pris en charge avant le ticket de déploiement ; laisser vide (PGlite).',
  );
}

const { db } = createDb(config.devDbDir);
await migrateDb(db);

const app = buildApp({ db, version: pkg.version, logger: true });
await app.listen({ port: config.port, host: config.host });
