import { healthResponseSchema, type HealthResponse } from '@asit/contracts';
import Fastify, { type FastifyInstance } from 'fastify';
import { sql } from 'drizzle-orm';
import type { Db } from './platform/db';

export type AppDeps = {
  readonly db: Db;
  readonly version: string;
  readonly logger?: boolean;
};

/** Fabrique de l'application Fastify ; les tests l'appellent avec `inject()`, sans port réseau. */
export const buildApp = (deps: AppDeps): FastifyInstance => {
  const app = Fastify({ logger: deps.logger ?? false });

  app.get('/api/v1/health', async (): Promise<HealthResponse> => {
    const database = await deps.db.execute(sql`select 1`).then(
      () => 'up' as const,
      () => 'down' as const,
    );
    return healthResponseSchema.parse({ status: 'ok', database, version: deps.version });
  });

  return app;
};
