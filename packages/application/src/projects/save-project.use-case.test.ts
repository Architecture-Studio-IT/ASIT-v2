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

it('date le projet du jour de l’enregistrement et renvoie la version enregistrée', async () => {
  const repository = new KeyValueProjectRepository(new InMemoryKeyValueStore());
  const clock = new FixedClock(new Date('2026-12-17T10:00:00Z'));
  const project = new CreateProjectUseCase(new SequentialIds(), clock).execute({
    name: 'Agence',
    author: 'Léa',
  });
  clock.advance(2 * 24 * 3600 * 1000);
  const saved = await new SaveProjectUseCase(repository, clock).execute(project);
  expect(saved.meta.date).toBe('2026-12-19');
  expect(await repository.get(project.id)).toEqual(ok(saved));
});
