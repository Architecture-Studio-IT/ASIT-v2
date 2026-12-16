import { describe, expect, it } from 'vitest';
import { appVersionSchema, healthResponseSchema, IPC_CHANNELS } from './index';

describe('contrats', () => {
  it('accepte une réponse de santé valide', () => {
    expect(
      healthResponseSchema.safeParse({ status: 'ok', database: 'up', version: '0.0.0' }).success,
    ).toBe(true);
  });

  it.each([
    { status: 'ko', database: 'up', version: '0.0.0' },
    { status: 'ok', database: 'maybe', version: '0.0.0' },
    { status: 'ok', database: 'up', version: '' },
    {},
  ])('refuse la réponse de santé invalide %j', (payload) => {
    expect(healthResponseSchema.safeParse(payload).success).toBe(false);
  });

  it('valide la réponse IPC de version', () => {
    expect(appVersionSchema.safeParse({ version: '1.2.3' }).success).toBe(true);
    expect(appVersionSchema.safeParse({ version: 3 }).success).toBe(false);
    expect(IPC_CHANNELS.appGetVersion).toBe('app:get-version');
  });
});
