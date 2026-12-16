import { describe, expect, it } from 'vitest';
import { composeHome } from './compose';

const fakeStorage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
};

describe('composeHome (racine de composition web)', () => {
  it('compte les visites via le stockage fourni', async () => {
    const storage = fakeStorage();
    const first = composeHome(storage);
    await first.start();
    expect(first.getSnapshot()).toEqual({ status: 'ready', platform: 'web', visitCount: 1 });
    const second = composeHome(storage);
    await second.start();
    expect(second.getSnapshot()).toMatchObject({ visitCount: 2 });
  });
});
