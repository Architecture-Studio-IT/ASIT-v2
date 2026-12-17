import { createEmptyProject, err } from '@asit/domain';
import { expect, it } from 'vitest';
import { KeyValueProjectRepository } from '../../../client-infra/src';
import { InMemoryKeyValueStore } from '../../../test-kit/src';
import { DeleteProjectUseCase } from '../index';

it('retire le projet de la liste et empêche sa réouverture', async () => {
  const store = new InMemoryKeyValueStore();
  const repository = new KeyValueProjectRepository(store);
  const project = createEmptyProject({
    id: 'p',
    name: 'Agence',
    author: 'Léa',
    date: '2026-12-17',
  });
  await repository.save(project, '2026-12-17T10:00:00Z');
  await new DeleteProjectUseCase(repository).execute(project.id);
  const reopened = new KeyValueProjectRepository(store);
  expect(await reopened.list()).toEqual([]);
  expect(await reopened.get(project.id)).toEqual(err('NOT_FOUND'));
});
