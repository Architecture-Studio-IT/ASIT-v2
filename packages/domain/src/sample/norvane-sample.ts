import type { DiagramLink, DiagramNode, Zone } from '../schema/diagram';
import { CURRENT_SCHEMA_VERSION, type Hosting, type Project } from '../schema/project';
import type { LinkDirection, LinkStyle, NodeType } from '../schema/vocabulary';

/**
 * Projet d'exemple « Groupe Norvane » (entreprise fictive, DEC-0025) : schémas réseau et fonctionnel
 * reliés par des liens « héberge ». Positions = centres des nœuds (DEC-0050), espacées d'au moins
 * 240 px en x ou 160 px en y pour qu'aucune carte ne chevauche une autre ; aucune donnée réelle
 * (adresses privées, domaines `.example` et `.local`).
 */

export interface SampleProjectInput {
  readonly id: string;
  /** Date `AAAA-MM-JJ` fournie par l'appelant. */
  readonly date: string;
}

type NodeDetails = Pick<DiagramNode, 'ip' | 'model' | 'technology' | 'notes'>;

const node = (
  id: string,
  type: NodeType,
  label: string,
  x: number,
  y: number,
  details: NodeDetails = {},
): DiagramNode => ({ id, type, label, position: { x, y }, ...details });

interface LinkSpec {
  readonly protocol: string;
  readonly port?: number;
  readonly bandwidth?: string;
  readonly direction?: LinkDirection;
  readonly style?: LinkStyle;
}

const link = (
  id: string,
  from: string,
  to: string,
  { direction = 'forward', style = 'solid', ...attributes }: LinkSpec,
): DiagramLink => ({ id, from, to, ...attributes, direction, style });

const NETWORK_ZONES: readonly Zone[] = [
  { id: 'z-site', kind: 'site', label: 'Siège', rect: { x: 40, y: 220, width: 1440, height: 560 } },
  {
    id: 'z-dmz',
    kind: 'dmz',
    label: 'DMZ',
    rect: { x: 80, y: 420, width: 240, height: 160 },
    parentId: 'z-site',
    cidr: '172.16.0.0/24',
  },
  {
    id: 'z-vlan-10',
    kind: 'subnet',
    label: 'VLAN 10 Serveurs',
    rect: { x: 360, y: 420, width: 720, height: 320 },
    parentId: 'z-site',
    vlanId: 10,
    cidr: '10.10.10.0/24',
  },
  {
    id: 'z-vlan-20',
    kind: 'subnet',
    label: 'VLAN 20 Postes',
    rect: { x: 1120, y: 420, width: 320, height: 320 },
    parentId: 'z-site',
    vlanId: 20,
    cidr: '10.10.20.0/24',
  },
  {
    id: 'z-cloud',
    kind: 'cloud',
    label: 'Cloud public',
    rect: { x: 600, y: 40, width: 240, height: 160 },
  },
];

const NETWORK_NODES: readonly DiagramNode[] = [
  node('n-internet', 'internet', 'Internet', 200, 120),
  node('n-cloud-gateway', 'cloud-gateway', 'Passerelle cloud', 720, 120, { ip: '10.200.0.1' }),
  node('n-firewall', 'firewall', 'Pare-feu', 200, 320, { ip: '10.10.0.1' }),
  node('n-router', 'router', 'Routeur', 480, 320, { ip: '10.10.0.2' }),
  node('n-core-switch', 'switch', 'Commutateur cœur', 720, 320, { ip: '10.10.0.3' }),
  node('n-access-switch', 'switch', 'Commutateur d’accès', 1280, 320, { ip: '10.10.0.4' }),
  node('n-web', 'server', 'Serveur web', 200, 500, {
    ip: '172.16.0.10',
    notes: 'Publie portail.norvane.example',
  }),
  node('n-app-1', 'server', 'Serveur d’applications 1', 480, 500, { ip: '10.10.10.11' }),
  node('n-app-2', 'server', 'Serveur d’applications 2', 720, 500, { ip: '10.10.10.12' }),
  node('n-directory', 'server', 'Serveur d’annuaire', 960, 500, {
    ip: '10.10.10.40',
    notes: 'Domaine interne norvane.local',
  }),
  node('n-db', 'server', 'Serveur de base de données', 600, 660, { ip: '10.10.10.20' }),
  node('n-nas', 'storage', 'Stockage NAS', 960, 660, { ip: '10.10.10.30' }),
  node('n-workstations', 'endpoint', 'Postes de travail (lot de 40)', 1280, 500, {
    notes: 'Adresses 10.10.20.10 à 10.10.20.49',
  }),
  node('n-printers', 'endpoint', 'Imprimantes', 1280, 660, { ip: '10.10.20.200' }),
];

const NETWORK_LINKS: readonly DiagramLink[] = [
  link('l-internet-firewall', 'n-internet', 'n-firewall', { protocol: 'HTTPS', port: 443 }),
  link('l-internet-router-backup', 'n-internet', 'n-router', {
    protocol: 'LTE',
    bandwidth: '100 Mbit/s',
    direction: 'both',
    style: 'dashed',
  }),
  link('l-firewall-web', 'n-firewall', 'n-web', { protocol: 'HTTPS', port: 443 }),
  link('l-firewall-router', 'n-firewall', 'n-router', {
    protocol: 'IP',
    bandwidth: '1 Gbit/s',
    direction: 'both',
  }),
  link('l-router-cloud', 'n-router', 'n-cloud-gateway', {
    protocol: 'IPsec',
    port: 4500,
    direction: 'both',
  }),
  link('l-router-core', 'n-router', 'n-core-switch', {
    protocol: '802.1Q',
    bandwidth: '10 Gbit/s',
    direction: 'both',
    style: 'thick',
  }),
  link('l-core-access', 'n-core-switch', 'n-access-switch', {
    protocol: '802.1Q',
    bandwidth: '10 Gbit/s',
    direction: 'both',
    style: 'thick',
  }),
  link('l-core-app-2', 'n-core-switch', 'n-app-2', {
    protocol: 'Ethernet',
    bandwidth: '10 Gbit/s',
    direction: 'both',
  }),
  link('l-web-app-1', 'n-web', 'n-app-1', { protocol: 'HTTPS', port: 8443 }),
  link('l-app-1-db', 'n-app-1', 'n-db', { protocol: 'SQL', port: 5432 }),
  link('l-app-2-db', 'n-app-2', 'n-db', { protocol: 'SQL', port: 5432 }),
  link('l-db-nas', 'n-db', 'n-nas', { protocol: 'SMB', port: 445 }),
  link('l-access-workstations', 'n-access-switch', 'n-workstations', {
    protocol: 'Ethernet',
    bandwidth: '1 Gbit/s',
    direction: 'both',
  }),
  link('l-workstations-directory', 'n-workstations', 'n-directory', {
    protocol: 'LDAPS',
    port: 636,
  }),
  link('l-workstations-nas', 'n-workstations', 'n-nas', { protocol: 'SMB', port: 445 }),
  link('l-workstations-printers', 'n-workstations', 'n-printers', { protocol: 'IPP', port: 631 }),
];

const FUNCTIONAL_ZONES: readonly Zone[] = [
  {
    id: 'z-sales',
    kind: 'domain',
    label: 'Ventes',
    rect: { x: 80, y: 220, width: 480, height: 160 },
  },
  {
    id: 'z-production',
    kind: 'domain',
    label: 'Production',
    rect: { x: 600, y: 380, width: 480, height: 320 },
  },
];

const FUNCTIONAL_NODES: readonly DiagramNode[] = [
  node('f-customers', 'external-actor', 'Clients', 200, 120),
  node('f-mail', 'cloud-service', 'Messagerie SaaS', 1200, 120, {
    notes: 'Expéditeur notifications@norvane.example',
  }),
  node('f-portal', 'application', 'Portail web', 200, 300, {
    technology: 'React',
    notes: 'https://portail.norvane.example',
  }),
  node('f-crm', 'application', 'CRM', 440, 300, { technology: 'Java' }),
  node('f-api-gateway', 'middleware', 'API Gateway', 320, 460, { technology: 'Kong' }),
  node('f-erp', 'application', 'ERP', 720, 460, { technology: 'Java' }),
  node('f-mes', 'application', 'Suivi de production', 960, 460, { technology: 'Python' }),
  node('f-erp-db', 'database', 'Base ERP', 720, 620, { technology: 'PostgreSQL' }),
  node('f-etl', 'middleware', 'ETL', 960, 780, { technology: 'Talend' }),
  node('f-warehouse', 'database', 'Entrepôt de données', 1200, 780, { technology: 'PostgreSQL' }),
];

const FUNCTIONAL_LINKS: readonly DiagramLink[] = [
  link('fl-customers-portal', 'f-customers', 'f-portal', { protocol: 'HTTPS', port: 443 }),
  link('fl-portal-gateway', 'f-portal', 'f-api-gateway', { protocol: 'REST', port: 443 }),
  link('fl-crm-gateway', 'f-crm', 'f-api-gateway', { protocol: 'REST', port: 443 }),
  link('fl-gateway-erp', 'f-api-gateway', 'f-erp', { protocol: 'REST', port: 8443 }),
  link('fl-erp-db', 'f-erp', 'f-erp-db', { protocol: 'SQL', port: 5432, direction: 'both' }),
  link('fl-mes-erp', 'f-mes', 'f-erp', { protocol: 'AMQP', port: 5672, style: 'dashed' }),
  link('fl-erp-mail', 'f-erp', 'f-mail', { protocol: 'SMTP', port: 587 }),
  link('fl-db-etl', 'f-erp-db', 'f-etl', { protocol: 'SQL', port: 5432 }),
  link('fl-etl-warehouse', 'f-etl', 'f-warehouse', { protocol: 'SQL', port: 5432 }),
];

/** Applications hébergées sur un serveur du schéma réseau (le modèle n'héberge que des applications). */
const HOSTING: readonly Hosting[] = [
  { applicationId: 'f-portal', serverId: 'n-web' },
  { applicationId: 'f-erp', serverId: 'n-app-1' },
  { applicationId: 'f-crm', serverId: 'n-app-2' },
  { applicationId: 'f-mes', serverId: 'n-app-2' },
];

/** Construit le projet d'exemple ; l'identifiant et la date viennent de l'appelant (fonction pure). */
export const buildNorvaneSample = ({ id, date }: SampleProjectInput): Project => ({
  schemaVersion: CURRENT_SCHEMA_VERSION,
  id,
  meta: {
    name: 'Groupe Norvane',
    title: "Système d'information — site siège",
    version: '1.0',
    date,
    author: 'Équipe SI Norvane',
  },
  network: { view: 'network', nodes: NETWORK_NODES, links: NETWORK_LINKS, zones: NETWORK_ZONES },
  functional: {
    view: 'functional',
    nodes: FUNCTIONAL_NODES,
    links: FUNCTIONAL_LINKS,
    zones: FUNCTIONAL_ZONES,
  },
  hosting: HOSTING,
});
