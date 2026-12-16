import { describe, expect, it } from 'vitest';
import { parseVisitCounter } from './visit-counter';

describe('parseVisitCounter', () => {
  it('vaut 0 quand rien n’est stocké', () => {
    expect(parseVisitCounter(null)).toEqual({ ok: true, value: 0 });
  });

  it('lit un entier positif', () => {
    expect(parseVisitCounter('42')).toEqual({ ok: true, value: 42 });
  });

  it.each(['-1', '1.5', 'abc', '', '1234567890'])('refuse la valeur %j', (raw) => {
    expect(parseVisitCounter(raw)).toEqual({ ok: false, error: 'INVALID_COUNTER' });
  });
});
