import { describe, expect, it } from 'vitest';
import { err, ok } from './result';

describe('Result', () => {
  it('ok porte une valeur', () => {
    expect(ok(3)).toEqual({ ok: true, value: 3 });
  });

  it('err porte une erreur', () => {
    expect(err('BOOM')).toEqual({ ok: false, error: 'BOOM' });
  });
});
