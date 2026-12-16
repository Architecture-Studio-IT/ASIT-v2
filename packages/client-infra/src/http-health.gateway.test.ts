import { describe, expect, it } from 'vitest';
import { HttpHealthGateway } from './http-health.gateway';

const respond = (ok: boolean, body: unknown) => () =>
  Promise.resolve({ ok, json: () => Promise.resolve(body) });

describe('HttpHealthGateway', () => {
  it('renvoie la réponse validée par le contrat', async () => {
    const body = { status: 'ok', database: 'up', version: '1.0.0' };
    const gateway = new HttpHealthGateway(respond(true, body));
    expect(await gateway.check()).toEqual({ ok: true, value: body });
  });

  it('interroge /api/v1/health', async () => {
    const urls: string[] = [];
    const gateway = new HttpHealthGateway((url) => {
      urls.push(url);
      return respond(true, {})();
    });
    await gateway.check();
    expect(urls).toEqual(['/api/v1/health']);
  });

  it('signale un serveur injoignable ou en erreur', async () => {
    expect(await new HttpHealthGateway(respond(false, null)).check()).toEqual({
      ok: false,
      error: 'HEALTH_UNREACHABLE',
    });
    const failing = new HttpHealthGateway(() => Promise.reject(new Error('réseau')));
    expect(await failing.check()).toEqual({ ok: false, error: 'HEALTH_UNREACHABLE' });
  });

  it('signale une réponse qui ne respecte pas le contrat', async () => {
    expect(await new HttpHealthGateway(respond(true, { status: 'ko' })).check()).toEqual({
      ok: false,
      error: 'HEALTH_INVALID',
    });
  });
});
