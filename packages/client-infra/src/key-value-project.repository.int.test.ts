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

it('refuse un projet d’une version plus récente sans jamais l’écraser', async () => {
  const storage = fakeStorage();
  const repository = new KeyValueProjectRepository(new WebKeyValueStore(storage));
  await repository.save(project, updatedAt);
  const future = JSON.stringify({ ...project, schemaVersion: project.schemaVersion + 1 });
  storage.setItem('asit.project.a', future);
  expect(await repository.get('a')).toEqual(err('PROJECT_TOO_RECENT'));
  await expect(repository.save(project, '2027-01-01T10:00:00Z')).rejects.toThrow(
    'PROJECT_TOO_RECENT',
  );
  expect(storage.getItem('asit.project.a')).toBe(future);
  expect(await repository.list()).toEqual([{ id: 'a', name: 'Agence', updatedAt }]);
});
