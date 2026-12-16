import { healthResponseSchema, type HealthResponse } from '@asit/contracts';
import { err, ok, type Result } from '@asit/domain';

export type HealthError = 'HEALTH_UNREACHABLE' | 'HEALTH_INVALID';

type FetchLike = (input: string) => Promise<Pick<Response, 'ok' | 'json'>>;

export class HttpHealthGateway {
  constructor(
    private readonly fetchFn: FetchLike,
    private readonly baseUrl = '/api/v1',
  ) {}

  async check(): Promise<Result<HealthResponse, HealthError>> {
    let body: unknown;
    try {
      const response = await this.fetchFn(`${this.baseUrl}/health`);
      if (!response.ok) return err('HEALTH_UNREACHABLE');
      body = await response.json();
    } catch {
      return err('HEALTH_UNREACHABLE');
    }
    const parsed = healthResponseSchema.safeParse(body);
    return parsed.success ? ok(parsed.data) : err('HEALTH_INVALID');
  }
}
