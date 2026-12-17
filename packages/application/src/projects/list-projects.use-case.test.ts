import { createEmptyProject } from '@asit/domain';
import { expect, it } from 'vitest';
import { KeyValueProjectRepository } from '../../../client-infra/src';
import { InMemoryKeyValueStore } from '../../../test-kit/src';
import { ListProjectsUseCase } from '../index';

it('liste les résumés par date décroissante, indépendamment de l’ordre d’écriture', async () => {
  const repository = new KeyValueProjectRepository(new InMemoryKeyValueStore());
  const list = new ListProjectsUseCase(repository);
  expect(await list.execute()).toEqual([]);
  const recent = { id: 'a', name: 'Siège', updatedAt: '2026-12-17T12:00:00Z' };
  const middle = { id: 'b', name: 'Agence', updatedAt: '2026-12-17T11:00:00Z' };
  const old = { id: 'c', name: 'Usine', updatedAt: '2026-12-17T10:00:00Z' };
  for (const { id, name, updatedAt } of [old, recent, middle]) {
    const project = createEmptyProject({ id, name, author: 'Léa', date: '2026-12-17' });
    await repository.save(project, updatedAt);
  }
  expect(await list.execute()).toEqual([recent, middle, old]);
});
