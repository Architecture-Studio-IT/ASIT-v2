import { describe, expect, it } from 'vitest';
import type { KeyValueStore } from './ports';
import { RecordVisitUseCase, VISIT_COUNTER_KEY } from './record-visit.use-case';

const memoryStore = (
  initial: Record<string, string> = {},
): KeyValueStore & { data: Map<string, string> } => {
  const data = new Map(Object.entries(initial));
  return {
    data,
    get: (key) => Promise.resolve(data.get(key) ?? null),
    set: (key, value) => {
      data.set(key, value);
      return Promise.resolve();
    },
  };
};

describe('RecordVisitUseCase', () => {
  it('démarre à 1 et persiste le compteur', async () => {
    const store = memoryStore();
    expect(await new RecordVisitUseCase(store).execute()).toEqual({ ok: true, value: 1 });
    expect(store.data.get(VISIT_COUNTER_KEY)).toBe('1');
  });

  it('incrémente le compteur existant', async () => {
    const store = memoryStore({ [VISIT_COUNTER_KEY]: '4' });
    expect(await new RecordVisitUseCase(store).execute()).toEqual({ ok: true, value: 5 });
  });

  it('signale un compteur corrompu sans l’écraser', async () => {
    const store = memoryStore({ [VISIT_COUNTER_KEY]: 'oups' });
    expect(await new RecordVisitUseCase(store).execute()).toEqual({
      ok: false,
      error: 'INVALID_COUNTER',
    });
    expect(store.data.get(VISIT_COUNTER_KEY)).toBe('oups');
  });
});
