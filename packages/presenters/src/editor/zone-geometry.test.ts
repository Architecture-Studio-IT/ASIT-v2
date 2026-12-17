import type { DiagramNode, Zone } from '@asit/domain';
import { describe, expect, it } from 'vitest';
import { zonesContaining, withZoneParents } from './zone-geometry';

const site: Zone = {
  id: 's',
  kind: 'site',
  label: 'Site',
  rect: { x: 0, y: 0, width: 100, height: 80 },
};
const subnet: Zone = {
  id: 'v',
  kind: 'subnet',
  label: 'VLAN',
  rect: { x: 10, y: 20, width: 30, height: 20 },
};
const node = (x: number, y: number): DiagramNode => ({
  id: 'n',
  type: 'server',
  label: '',
  position: { x, y },
});

describe('zonesContaining', () => {
  it('inclut les bords et classe les zones par surface sans les réordonner en entrée', () => {
    const zones = Object.freeze([site, subnet]);
    expect(zonesContaining(node(10, 20), zones)).toEqual(['v', 's']);
    expect(zonesContaining(node(40, 40), zones)).toEqual(['v', 's']);
    expect(zonesContaining(node(41, 40), zones)).toEqual(['s']);
    expect(zonesContaining(node(50, 81), zones)).toEqual([]);
  });
});

describe('withZoneParents', () => {
  it('choisit le plus petit contenant intégral, même avec un bord commun', () => {
    const inner = { ...subnet, id: 'i', rect: { ...subnet.rect, width: 10 } };
    const overlap = { ...subnet, id: 'o', rect: { ...subnet.rect, x: 90 } };
    expect(withZoneParents([site, inner, overlap, subnet]).map((z) => z.parentId)).toEqual([
      undefined,
      'v',
      undefined,
      's',
    ]);
  });

  it('ne crée pas de cycle entre rectangles identiques', () => {
    const zones = [site, { ...site, id: 'other' }];
    expect(withZoneParents(zones)).toEqual(zones);
  });
});
