import { RecordVisitUseCase, VISIT_COUNTER_KEY, type KeyValueStore } from '@asit/application';
import { describe, expect, it } from 'vitest';
import { HomeViewModel } from './home.view-model';

const storeWith = (initial: Record<string, string>): KeyValueStore => {
  const data = new Map(Object.entries(initial));
  return {
    get: (key) => Promise.resolve(data.get(key) ?? null),
    set: (key, value) => {
      data.set(key, value);
      return Promise.resolve();
    },
  };
};

const build = (initial: Record<string, string> = {}) =>
  new HomeViewModel({ recordVisit: new RecordVisitUseCase(storeWith(initial)), platform: 'web' });

describe('HomeViewModel', () => {
  it('démarre en chargement', () => {
    expect(build().getSnapshot()).toEqual({ status: 'loading', platform: 'web' });
  });

  it('passe à prêt avec le nombre de visites', async () => {
    const vm = build({ [VISIT_COUNTER_KEY]: '2' });
    await vm.start();
    expect(vm.getSnapshot()).toEqual({ status: 'ready', platform: 'web', visitCount: 3 });
  });

  it('émet un code d’erreur (jamais un texte) quand le compteur est corrompu', async () => {
    const vm = build({ [VISIT_COUNTER_KEY]: 'x' });
    await vm.start();
    expect(vm.getSnapshot()).toEqual({
      status: 'error',
      platform: 'web',
      errorCode: 'INVALID_COUNTER',
    });
  });
});
