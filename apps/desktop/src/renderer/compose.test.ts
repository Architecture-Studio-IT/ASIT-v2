import { describe, expect, it } from 'vitest';
import { composeApp } from './compose';

const memoryStorage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
};

describe('composeApp (racine de composition desktop)', () => {
  it('se déclare « desktop » quand le preload expose le pont', () => {
    const vm = composeApp({
      asitDesktop: { getVersion: () => Promise.resolve({ version: '1.0.0' }) },
      localStorage: memoryStorage(),
    });
    expect(vm.getSnapshot()).toEqual({ platform: 'desktop', screen: 'projects', projectId: null });
  });

  it('se déclare « web » sans pont (renderer ouvert dans un navigateur)', () => {
    expect(composeApp({ localStorage: memoryStorage() }).getSnapshot().platform).toBe('web');
  });

  it('enregistre les projets dans le localStorage du renderer', async () => {
    const storage = memoryStorage();
    await composeApp({ localStorage: storage }).projects.create({ name: 'Siège', author: '' });
    const reopened = composeApp({ localStorage: storage });
    await reopened.projects.load();
    expect(reopened.projects.getSnapshot().projects).toMatchObject([{ name: 'Siège' }]);
  });
});
