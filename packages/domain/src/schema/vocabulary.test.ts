import { describe, expect, it } from 'vitest';
import {
  FUNCTIONAL_NODE_TYPES,
  FUNCTIONAL_ZONE_KINDS,
  LINK_DIRECTIONS,
  LINK_STYLES,
  NETWORK_NODE_TYPES,
  NETWORK_ZONE_KINDS,
  nodeTypesOf,
  zoneKindsOf,
} from './vocabulary';

describe('vocabulaire des schémas (DEC-0038)', () => {
  it('compte 8 types de nœuds réseau et 5 fonctionnels', () => {
    expect(NETWORK_NODE_TYPES).toHaveLength(8);
    expect(FUNCTIONAL_NODE_TYPES).toHaveLength(5);
  });

  it('compte 4 genres de zones réseau et 1 fonctionnel', () => {
    expect(NETWORK_ZONE_KINDS).toEqual(['site', 'subnet', 'dmz', 'cloud']);
    expect(FUNCTIONAL_ZONE_KINDS).toEqual(['domain']);
  });

  it('ne partage aucun type de nœud entre les deux vues', () => {
    const shared = NETWORK_NODE_TYPES.filter((type) =>
      (FUNCTIONAL_NODE_TYPES as readonly string[]).includes(type),
    );
    expect(shared).toEqual([]);
  });

  it('donne les types et les zones de chaque vue', () => {
    expect(nodeTypesOf('network')).toEqual(NETWORK_NODE_TYPES);
    expect(nodeTypesOf('functional')).toEqual(FUNCTIONAL_NODE_TYPES);
    expect(zoneKindsOf('network')).toEqual(NETWORK_ZONE_KINDS);
    expect(zoneKindsOf('functional')).toEqual(FUNCTIONAL_ZONE_KINDS);
  });

  it('définit les sens et les styles de lien', () => {
    expect(LINK_DIRECTIONS).toEqual(['none', 'forward', 'both']);
    expect(LINK_STYLES).toEqual(['solid', 'dashed', 'thick']);
  });
});
