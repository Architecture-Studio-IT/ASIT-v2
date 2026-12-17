import { err } from '@asit/domain';
import { expect, it } from 'vitest';
import { KeyValueProjectRepository } from '../../../client-infra/src';
import { InMemoryKeyValueStore } from '../../../test-kit/src';
import { OpenProjectUseCase } from '../index';

it('distingue un projet absent d’un projet au format invalide', async () => {
  const store = new InMemoryKeyValueStore({ 'asit.project.p': '{}' });
  const open = new OpenProjectUseCase(new KeyValueProjectRepository(store));
  expect(await open.execute('absent')).toEqual(err('NOT_FOUND'));
  expect(await open.execute('p')).toEqual(err('PROJECT_CORRUPTED'));
});
