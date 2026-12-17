import { ok } from '@asit/domain';
import { expect, it } from 'vitest';
import { KeyValueProjectRepository } from '../../../client-infra/src';
import { FixedClock, InMemoryKeyValueStore, SequentialIds } from '../../../test-kit/src';
import { CreateProjectUseCase, SaveProjectUseCase } from '../index';

it('enregistre puis actualise le même projet sans dupliquer son résumé', async () => {
  const store = new InMemoryKeyValueStore();
  const repository = new KeyValueProjectRepository(store);
  const clock = new FixedClock(new Date('2026-12-17T10:00:00Z'));
  const create = new CreateProjectUseCase(new SequentialIds(), clock);
  const project = create.execute({ name: 'Agence', author: 'Léa' });
  const save = new SaveProjectUseCase(repository, clock);
  await save.execute(project);
  expect(await new KeyValueProjectRepository(store).get(project.id)).toEqual(ok(project));
  clock.advance(500);
  const renamed = { ...project, meta: { ...project.meta, name: 'Siège' } };
  await save.execute(renamed);
  expect(await repository.get(project.id)).toEqual(ok(renamed));
  expect(await repository.list()).toEqual([
    { id: project.id, name: 'Siège', updatedAt: '2026-12-17T10:00:00.500Z' },
  ]);
});
