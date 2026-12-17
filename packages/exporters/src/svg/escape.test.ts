import { describe, expect, it } from 'vitest';
import { escapeXml } from './escape';

describe('escapeXml', () => {
  it('laisse intact un texte sans caractère spécial', () => {
    expect(escapeXml('Serveur web 01 été')).toBe('Serveur web 01 été');
  });

  it('échappe les cinq caractères réservés de XML', () => {
    expect(escapeXml(`<script>&"'`)).toBe('&lt;script&gt;&amp;&quot;&apos;');
  });

  it("n'échappe pas deux fois une entité déjà présente dans le texte", () => {
    expect(escapeXml('&amp;')).toBe('&amp;amp;');
  });

  it('retire les caractères interdits en XML 1.0 (contrôles, demi-paires isolées)', () => {
    expect(escapeXml('a\u0000b\u0007c\u001Fd\uD800e\uFFFF')).toBe('abcde');
  });

  it('conserve tabulation, retours à la ligne et caractères hors BMP', () => {
    expect(escapeXml('a\tb\nc\rd 🔒')).toBe('a\tb\nc\rd 🔒');
  });

  it('renvoie une chaîne vide pour un texte vide', () => {
    expect(escapeXml('')).toBe('');
  });
});
