import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveDownloadPath } from './downloads';

const dir = join(process.cwd(), 'exports');

describe('resolveDownloadPath', () => {
  it('place le fichier proposé dans le dossier imposé', () => {
    expect(resolveDownloadPath(dir, 'reseau-v1.2.svg')).toBe(join(dir, 'reseau-v1.2.svg'));
  });

  it.each(['../secret.svg', '..\\secret.svg', 'a/b/secret.svg', 'C:\\Windows\\secret.svg'])(
    'ne garde que le nom de fichier : %s',
    (name) => {
      expect(resolveDownloadPath(dir, name)).toBe(join(dir, 'secret.svg'));
    },
  );

  it.each(['', '..', '.', 'dossier/'])('nomme « export » un nom inutilisable : %j', (name) => {
    expect(resolveDownloadPath(dir, name)).toBe(join(dir, 'export'));
  });
});
