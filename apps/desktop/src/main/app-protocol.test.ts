import { isAbsolute, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveAppFile } from './app-protocol';

const root = join(process.cwd(), 'renderer-root');

describe('resolveAppFile', () => {
  it('sert index.html à la racine', () => {
    expect(resolveAppFile('app://asit/', root)).toBe(join(root, 'index.html'));
  });

  it('résout un fichier du renderer', () => {
    expect(resolveAppFile('app://asit/assets/index.js', root)).toBe(
      join(root, 'assets', 'index.js'),
    );
  });

  it.each([
    'app://asit/../secret.txt',
    'app://asit/%2e%2e/secret.txt',
    'app://asit/assets/../../secret.txt',
    'app://asit/..%5Csecret.txt',
    'app://asit/%2e%2e%2f%2e%2e%2fsecret.txt',
    'app://asit/C:/Windows/win.ini',
  ])('ne sort jamais du dossier du renderer : %s', (url) => {
    const file = resolveAppFile(url, root);
    if (file !== null) {
      const rel = relative(root, file);
      expect(rel.startsWith('..') || isAbsolute(rel)).toBe(false);
    }
  });

  it('refuse un hôte ou un schéma inconnu', () => {
    expect(resolveAppFile('app://autre/index.html', root)).toBeNull();
    expect(resolveAppFile('https://asit/index.html', root)).toBeNull();
  });
});
