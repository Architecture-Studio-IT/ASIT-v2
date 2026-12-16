import { describe, expect, it } from 'vitest';
import { composeHome } from './compose';

const storage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
};

describe('composeHome (racine de composition desktop)', () => {
  it('se déclare « desktop » quand le preload expose le pont', async () => {
    const vm = composeHome({
      asitDesktop: { getVersion: () => Promise.resolve({ version: '1.0.0' }) },
      localStorage: storage(),
    });
    await vm.start();
    expect(vm.getSnapshot()).toEqual({ status: 'ready', platform: 'desktop', visitCount: 1 });
  });

  it('se déclare « web » sans pont (renderer ouvert dans un navigateur)', () => {
    expect(composeHome({ localStorage: storage() }).getSnapshot().platform).toBe('web');
  });
});
