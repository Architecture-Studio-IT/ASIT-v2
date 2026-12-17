import { ok, validateProject } from '@asit/domain';
import { expect, it } from 'vitest';
import { FixedClock, InMemoryProjectRepository, SequentialIds } from '../../../test-kit/src';
import { CreateSampleProjectUseCase } from '../index';

const setup = () => {
  const repository = new InMemoryProjectRepository();
  const clock = new FixedClock(new Date('2026-12-17T10:00:00Z'));
  return {
    repository,
    clock,
    create: new CreateSampleProjectUseCase(new SequentialIds('p'), clock, repository),
  };
};

it('crée, date et enregistre un projet d’exemple valide', async () => {
  const { repository, create } = setup();
  const project = await create.execute();
  expect(project).toMatchObject({
    id: 'p-1',
    meta: { name: 'Groupe Norvane', date: '2026-12-17' },
  });
  expect(validateProject(project).ok).toBe(true);
  expect(await repository.get('p-1')).toEqual(ok(project));
  expect(await repository.list()).toEqual([
    { id: 'p-1', name: 'Groupe Norvane', updatedAt: '2026-12-17T10:00:00.000Z' },
  ]);
});

it('crée un nouveau projet à chaque appel sans écraser le précédent', async () => {
  const { repository, clock, create } = setup();
  await create.execute();
  clock.advance(1000);
  await create.execute();
  expect((await repository.list()).map(({ id }) => id)).toEqual(['p-2', 'p-1']);
});

it('propage l’échec d’enregistrement', async () => {
  const { repository, create } = setup();
  repository.failure = new Error('quota');
  await expect(create.execute()).rejects.toThrow('quota');
});
