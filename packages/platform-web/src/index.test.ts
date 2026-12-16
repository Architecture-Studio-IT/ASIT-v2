import { describe, expect, it } from 'vitest';
import { WebKeyValueStore } from './index';

const fakeStorage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
};

describe('WebKeyValueStore', () => {
  it('relit ce qui a été écrit', async () => {
    const store = new WebKeyValueStore(fakeStorage());
    await store.set('k', 'v');
    expect(await store.get('k')).toBe('v');
  });

  it('renvoie null pour une clé inconnue', async () => {
    expect(await new WebKeyValueStore(fakeStorage()).get('absent')).toBeNull();
  });
});
