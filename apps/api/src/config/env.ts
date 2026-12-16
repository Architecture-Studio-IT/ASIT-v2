import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  HOST: z.string().min(1).default('127.0.0.1'),
  DEV_DB_DIR: z.string().min(1).default('.data/dev-db'),
  DATABASE_URL: z.string().optional(),
});

export type AppConfig = {
  readonly port: number;
  readonly host: string;
  readonly devDbDir: string;
  readonly databaseUrl: string | undefined;
};

/** Lit et valide les variables d'environnement ; lève une erreur explicite si elles sont invalides. */
export const loadConfig = (env: Record<string, string | undefined>): AppConfig => {
  const parsed = envSchema.parse({
    PORT: env['PORT'] || undefined,
    HOST: env['HOST'] || undefined,
    DEV_DB_DIR: env['DEV_DB_DIR'] || undefined,
    DATABASE_URL: env['DATABASE_URL'] || undefined,
  });
  return {
    port: parsed.PORT,
    host: parsed.HOST,
    devDbDir: parsed.DEV_DB_DIR,
    databaseUrl: parsed.DATABASE_URL,
  };
};
