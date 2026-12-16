import { z } from 'zod';

/** GET /api/v1/health */
export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  database: z.enum(['up', 'down']),
  version: z.string().min(1),
});

export type HealthResponse = z.infer<typeof healthResponseSchema>;
