import type { DiagramView, LinkDirection, LinkStyle, NodeType, ZoneKind } from '@asit/domain';

/** Textes français imprimés dans les exports (le document exporté est lu hors de l'application). */
export const NODE_TYPE_LABELS: Readonly<Record<NodeType, string>> = {
  server: 'Serveur',
  switch: 'Switch',
  router: 'Routeur',
  firewall: 'Pare-feu',
  storage: 'Stockage',
  endpoint: 'Poste de travail',
  internet: 'Internet',
  'cloud-gateway': 'Passerelle cloud',
  application: 'Application',
  middleware: 'Intergiciel',
  database: 'Base de données',
  'cloud-service': 'Service cloud',
  'external-actor': 'Acteur externe',
};

export const ZONE_KIND_LABELS: Readonly<Record<ZoneKind, string>> = {
  site: 'Site',
  subnet: 'Sous-réseau / VLAN',
  dmz: 'DMZ',
  cloud: 'Cloud',
  domain: 'Domaine fonctionnel',
};

/** Sens des traits défini dans la légende (NORMES_ET_DESIGNER §3.4). */
export const LINK_STYLE_LABELS: Readonly<Record<LinkStyle, string>> = {
  solid: 'Trait plein : flux nominal',
  dashed: 'Tireté : secours ou asynchrone',
  thick: 'Trait épais : agrégation ou trunk',
};

export const LINK_DIRECTION_LABELS: Readonly<Record<LinkDirection, string>> = {
  none: 'Sans flèche : sens non précisé',
  forward: 'Une flèche : flux de la source vers la cible',
  both: 'Deux flèches : flux dans les deux sens',
};

export const VIEW_LABELS: Readonly<Record<DiagramView, string>> = {
  network: 'Réseau',
  functional: 'Fonctionnel',
};

export const LEGEND_HEADINGS = {
  title: 'Légende',
  nodes: 'Éléments',
  zones: 'Zones',
  styles: 'Traits',
  directions: 'Sens des flux',
} as const;

export const CARTOUCHE_LABELS = {
  title: 'Titre',
  view: 'Vue',
  version: 'Version',
  date: 'Date',
  author: 'Auteur',
} as const;

/** DEC-0038 : ASIT s'inspire de ces notations sans revendiquer de conformité formelle. */
export const NOTATION_NOTICE =
  "Notation inspirée de l'ANSSI (infrastructure logique / applicative), d'ArchiMate et de C4";
