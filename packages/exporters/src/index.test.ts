import { describe, expect, it } from 'vitest';
import { toCsv } from './index';

describe('toCsv', () => {
  it('sépare les cellules par des virgules et les lignes par CRLF', () => {
    expect(
      toCsv([
        ['a', 'b'],
        ['c', 'd'],
      ]),
    ).toBe('a,b\r\nc,d');
  });

  it('met entre guillemets les cellules contenant virgule, guillemet ou retour à la ligne', () => {
    expect(toCsv([['x,y', 'dit "oui"', 'l1\nl2']])).toBe('"x,y","dit ""oui""","l1\nl2"');
  });

  it.each(['=1+1', '+SUM(A1)', '-2', '@cmd'])('neutralise la formule %s', (cell) => {
    expect(toCsv([[cell]])).toBe(`'${cell}`);
  });

  it('renvoie une chaîne vide sans ligne', () => {
    expect(toCsv([])).toBe('');
  });
});
