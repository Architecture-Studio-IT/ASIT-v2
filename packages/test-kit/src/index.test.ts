import { describe, expect, it } from 'vitest';
import { FixedClock, InMemoryKeyValueStore, SequentialIds } from './index';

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
});
