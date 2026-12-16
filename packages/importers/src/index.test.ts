import { describe, expect, it } from 'vitest';
import { checkImportFile, MAX_IMPORT_BYTES } from './index';

describe('checkImportFile', () => {
  it.each([
    ['inventaire.csv', 'csv'],
    ['INVENTAIRE.XLSX', 'xlsx'],
  ])('accepte %s', (name, format) => {
    expect(checkImportFile({ name, size: 1000 })).toEqual({ ok: true, value: format });
  });

  it.each(['macro.xlsm', 'script.js', 'sans-extension'])('refuse le format de %s', (name) => {
    expect(checkImportFile({ name, size: 10 })).toEqual({ ok: false, error: 'UNSUPPORTED_FORMAT' });
  });

  it('refuse un fichier trop gros mais accepte la limite exacte', () => {
    expect(checkImportFile({ name: 'a.csv', size: MAX_IMPORT_BYTES + 1 })).toEqual({
      ok: false,
      error: 'FILE_TOO_LARGE',
    });
    expect(checkImportFile({ name: 'a.csv', size: MAX_IMPORT_BYTES }).ok).toBe(true);
  });
});
