import { describe, expect, it } from 'vitest';
import { checkSchemaVersion, DIAGRAM_SCHEMA_VERSION } from './index';

describe('checkSchemaVersion', () => {
  it('accepte la version courante', () => {
    expect(checkSchemaVersion(DIAGRAM_SCHEMA_VERSION)).toEqual({
      ok: true,
      value: DIAGRAM_SCHEMA_VERSION,
    });
  });

  it('refuse une version inconnue', () => {
    expect(checkSchemaVersion(99)).toEqual({ ok: false, error: 'UNSUPPORTED_SCHEMA_VERSION' });
  });
});
