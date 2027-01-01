import { createEmptyProject, err, ok } from '@asit/domain';
import { describe, expect, it } from 'vitest';
import {
  FixedClock,
  InMemoryKeyValueStore,
  InMemoryProjectRepository,
  ManualScheduler,
  SequentialIds,
} from './index';

describe('test-kit', () => {
  it('InMemoryKeyValueStore lit et écrit', async () => {
    const store = new InMemoryKeyValueStore({ a: '1' });
    expect(await store.get('a')).toBe('1');
    await store.set('b', '2');
    expect(await store.get('b')).toBe('2');
    expect(await store.get('c')).toBeNull();
  });

  it('FixedClock est figée jusqu’à ce qu’on l’avance', () => {
    const clock = new FixedClock(new Date('2027-03-01T00:00:00Z'));
    expect(clock.now().toISOString()).toBe('2027-03-01T00:00:00.000Z');
    clock.advance(1000);
    expect(clock.now().toISOString()).toBe('2027-03-01T00:00:01.000Z');
  });

  it('SequentialIds est déterministe', () => {
    const ids = new SequentialIds('n');
    expect([ids.next(), ids.next()]).toEqual(['n-1', 'n-2']);
  });

  it('InMemoryProjectRepository enregistre, liste du plus récent au plus ancien et supprime', async () => {
    const repository = new InMemoryProjectRepository();
    const a = createEmptyProject({ id: 'a', name: 'A', author: '', date: '2026-12-17' });
    const b = createEmptyProject({ id: 'b', name: 'B', author: '', date: '2026-12-17' });
    await repository.save(a, '2026-12-17T10:00:00.000Z');
    await repository.save(b, '2026-12-17T11:00:00.000Z');
    expect((await repository.list()).map((entry) => entry.id)).toEqual(['b', 'a']);
    expect(await repository.get('a')).toEqual(ok(a));
    repository.corrupted.add('b');
    expect(await repository.get('b')).toEqual(err('PROJECT_CORRUPTED'));
    repository.tooRecent.add('a');
    expect(await repository.get('a')).toEqual(err('PROJECT_TOO_RECENT'));
    await repository.delete('a');
    expect(await repository.get('a')).toEqual(err('NOT_FOUND'));
    repository.failure = new Error('panne');
    await expect(repository.list()).rejects.toThrow('panne');
  });

  it('ManualScheduler n’exécute que les tâches non annulées, à la demande', () => {
    const scheduler = new ManualScheduler();
    const runs: string[] = [];
    scheduler.schedule(() => runs.push('a'));
    const cancel = scheduler.schedule(() => runs.push('b'));
    cancel();
    expect(scheduler.pending).toBe(1);
    scheduler.runAll();
    expect(runs).toEqual(['a']);
    expect(scheduler.pending).toBe(0);
  });
});
