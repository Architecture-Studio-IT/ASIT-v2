import { healthResponseSchema } from '@asit/contracts';
import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from './app';
import { createDb, migrateDb } from './platform/db';
import { appMeta } from './db/schema/index';

const open = async () => {
  const handle = createDb();
  await migrateDb(handle.db);
  const app = buildApp({ db: handle.db, version: '1.2.3' });
  return { app, ...handle };
};

let cleanup: (() => Promise<void>) | undefined;
afterEach(async () => {
  await cleanup?.();
  cleanup = undefined;
});

describe('GET /api/v1/health', () => {
  it('répond ok avec la base joignable (PGlite + migrations appliquées)', async () => {
    const { app, client } = await open();
    cleanup = async () => {
      await app.close();
      await client.close();
    };
    const response = await app.inject({ method: 'GET', url: '/api/v1/health' });
    expect(response.statusCode).toBe(200);
    expect(healthResponseSchema.parse(response.json())).toEqual({
      status: 'ok',
      database: 'up',
      version: '1.2.3',
    });
  });

  it('signale la base injoignable sans planter', async () => {
    const { app, client } = await open();
    cleanup = () => app.close();
    await client.close();
    const response = await app.inject({ method: 'GET', url: '/api/v1/health' });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ status: 'ok', database: 'down' });
  });
});

describe('migrations', () => {
  it('créent la table app_meta', async () => {
    const { app, db, client } = await open();
    cleanup = async () => {
      await app.close();
      await client.close();
    };
    await db.insert(appMeta).values({ key: 'k', value: 'v' });
    expect(await db.select().from(appMeta)).toMatchObject([{ key: 'k', value: 'v' }]);
  });
});
