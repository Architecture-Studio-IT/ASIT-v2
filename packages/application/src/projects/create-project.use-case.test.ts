import { expect, it } from 'vitest';
import { FixedClock, SequentialIds } from '../../../test-kit/src';
import { CreateProjectUseCase } from '../index';

it('crée le projet avec l’identifiant et la date UTC injectés', () => {
  const clock = new FixedClock(new Date('2026-12-17T23:59:59Z'));
  const create = new CreateProjectUseCase(new SequentialIds('p'), clock);
  const input = { name: 'Agence', author: 'Léa' };
  expect(create.execute(input)).toMatchObject({
    id: 'p-1',
    meta: { ...input, date: '2026-12-17' },
  });
  clock.advance(1000);
  expect(create.execute(input)).toMatchObject({ id: 'p-2', meta: { date: '2026-12-18' } });
});
