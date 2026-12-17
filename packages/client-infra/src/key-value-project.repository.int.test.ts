import { createEmptyProject, err, ok, serializeProject } from '@asit/domain';
import { expect, it } from 'vitest';
import { WebKeyValueStore } from '../../platform-web/src';
import { KeyValueProjectRepository } from './index';

const fakeStorage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
};

const project = createEmptyProject({ id: 'a', name: 'Agence', author: 'Léa', date: '2026-12-17' });
const updatedAt = '2026-12-17T12:00:00Z';

it('retrouve le projet et son résumé après réouverture du stockage web', async () => {
  const storage = fakeStorage();
  await new KeyValueProjectRepository(new WebKeyValueStore(storage)).save(project, updatedAt);
  expect(storage.getItem('asit.project.a')).toBe(serializeProject(project));
  const repository = new KeyValueProjectRepository(new WebKeyValueStore(storage));
  expect(await repository.get('a')).toEqual(ok(project));
  expect(await repository.list()).toEqual([{ id: 'a', name: 'Agence', updatedAt }]);
});

it('isole une entrée illisible sans perdre les autres projets', async () => {
  const storage = fakeStorage();
  const repository = new KeyValueProjectRepository(new WebKeyValueStore(storage));
  await repository.save(project, updatedAt);
  await repository.save({ ...project, id: 'b' }, updatedAt);
  storage.setItem('asit.project.b', '{');
  expect(await repository.get('b')).toEqual(err('PROJECT_CORRUPTED'));
  expect(await repository.list()).toContainEqual({ id: 'a', name: 'Agence', updatedAt });
  expect(await repository.get('a')).toEqual(ok(project));
});
