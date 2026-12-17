import { describe, expect, it } from 'vitest';
import { NODE_SYMBOLS, ZONE_STROKES } from './index';

const SVG_PATH = /^[MLHVCSQTAZ][\d\s.MLHVCSQTAZ-]*$/i;

describe('NODE_SYMBOLS', () => {
  const symbols = Object.entries(NODE_SYMBOLS);

  it('définit un symbole pour chacun des 13 types de nœuds', () => {
    expect(Object.keys(NODE_SYMBOLS).sort()).toEqual(
      [
        'server',
        'switch',
        'router',
        'firewall',
        'storage',
        'endpoint',
        'internet',
        'cloud-gateway',
        'application',
        'middleware',
        'database',
        'cloud-service',
        'external-actor',
      ].sort(),
    );
  });

  it.each(symbols)('%s a une forme et une icône en tracés SVG', (_, { shape, icon }) => {
    expect(shape).toMatch(SVG_PATH);
    expect(icon).toMatch(SVG_PATH);
  });

  it('donne à chaque type un symbole (forme + icône) distinct, sans recours à la couleur', () => {
    const signatures = symbols.map(([, { shape, icon }]) => `${shape}|${icon}`);
    expect(new Set(signatures).size).toBe(symbols.length);
    expect(new Set(symbols.map(([, { icon }]) => icon)).size).toBe(symbols.length);
  });
});

describe('ZONE_STROKES', () => {
  it('couvre les cinq types de zones', () => {
    expect(Object.keys(ZONE_STROKES).sort()).toEqual(['cloud', 'dmz', 'domain', 'site', 'subnet']);
  });

  it('donne à chaque type de zone un pourtour distinct', () => {
    const signatures = Object.values(ZONE_STROKES).map(
      (stroke) =>
        `${stroke.width}|${stroke.radius}|${'dasharray' in stroke ? stroke.dasharray : ''}`,
    );
    expect(new Set(signatures).size).toBe(signatures.length);
  });

  it('emploie les trois motifs plein, tireté et pointillé', () => {
    const patterns = new Set(Object.values(ZONE_STROKES).map((stroke) => stroke.pattern));
    expect([...patterns].sort()).toEqual(['dashed', 'dotted', 'solid']);
  });
});
