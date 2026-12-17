import { describe, expect, it } from 'vitest';
import { composeApp } from './compose';

const memoryStorage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
};

describe('composeApp (racine de composition web)', () => {
  it('compose la coquille sur la plateforme web, écran des projets', () => {
    expect(composeApp(memoryStorage()).getSnapshot()).toEqual({
      platform: 'web',
      screen: 'projects',
      projectId: null,
    });
  });

  it('conserve les projets dans le stockage fourni d’une session à l’autre', async () => {
    const storage = memoryStorage();
    await composeApp(storage).projects.create({ name: 'Agence', author: 'Léa' });
    const reopened = composeApp(storage);
    await reopened.projects.load();
    expect(reopened.projects.getSnapshot()).toMatchObject({
      status: 'ready',
      projects: [{ name: 'Agence' }],
      unreadable: [],
    });
  });
});
