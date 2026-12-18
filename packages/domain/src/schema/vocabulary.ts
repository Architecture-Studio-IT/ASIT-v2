/** Vocabulaire graphique fermé des schémas (DEC-0038, `docs/produit/NORMES_ET_DESIGNER.md` §3). */

export const DIAGRAM_VIEWS = ['network', 'functional'] as const;
export type DiagramView = (typeof DIAGRAM_VIEWS)[number];

export const NETWORK_NODE_TYPES = [
  'server',
  'switch',
  'router',
  'firewall',
  'storage',
  'endpoint',
  'internet',
  'cloud-gateway',
] as const;
export type NetworkNodeType = (typeof NETWORK_NODE_TYPES)[number];

export const FUNCTIONAL_NODE_TYPES = [
  'application',
  'middleware',
  'database',
  'cloud-service',
  'external-actor',
] as const;
export type FunctionalNodeType = (typeof FUNCTIONAL_NODE_TYPES)[number];

export const NODE_TYPES = [...NETWORK_NODE_TYPES, ...FUNCTIONAL_NODE_TYPES] as const;
export type NodeType = (typeof NODE_TYPES)[number];

/** `subnet` couvre sous-réseau et VLAN. */
export const NETWORK_ZONE_KINDS = ['site', 'subnet', 'dmz', 'cloud'] as const;
export const FUNCTIONAL_ZONE_KINDS = ['domain'] as const;
export const ZONE_KINDS = [...NETWORK_ZONE_KINDS, ...FUNCTIONAL_ZONE_KINDS] as const;
export type ZoneKind = (typeof ZONE_KINDS)[number];

/** Sens du flux : aucune flèche, une flèche (de `from` vers `to`), deux flèches. */
export const LINK_DIRECTIONS = ['none', 'forward', 'both'] as const;
export type LinkDirection = (typeof LINK_DIRECTIONS)[number];

/** Plein = flux nominal ; tireté = secours ou asynchrone ; épais = agrégation/trunk. */
export const LINK_STYLES = ['solid', 'dashed', 'thick'] as const;
export type LinkStyle = (typeof LINK_STYLES)[number];

/** Côté d'un nœud où se place un point de connexion. */
export const ANCHOR_SIDES = ['top', 'right', 'bottom', 'left'] as const;
export type AnchorSide = (typeof ANCHOR_SIDES)[number];

export const nodeTypesOf = (view: DiagramView): readonly NodeType[] =>
  view === 'network' ? NETWORK_NODE_TYPES : FUNCTIONAL_NODE_TYPES;

export const zoneKindsOf = (view: DiagramView): readonly ZoneKind[] =>
  view === 'network' ? NETWORK_ZONE_KINDS : FUNCTIONAL_ZONE_KINDS;
