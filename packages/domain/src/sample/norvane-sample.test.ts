import { describe, expect, it } from 'vitest';
import type { DiagramNode } from '../schema/diagram';
import { validateProject } from '../schema/validate-project';
import {
  FUNCTIONAL_NODE_TYPES,
  NETWORK_NODE_TYPES,
  NETWORK_ZONE_KINDS,
} from '../schema/vocabulary';
import { buildNorvaneSample } from './norvane-sample';

const sample = buildNorvaneSample({ id: 'sample-1', date: '2026-12-17' });

/** Encombrement le plus large d'un nœud : carte de l'éditeur (192 px) et boîte SVG (80 px de haut). */
const NODE_WIDTH = 192;
const NODE_HEIGHT = 80;

const overlappingPairs = (nodes: readonly DiagramNode[]): string[] =>
  nodes.flatMap((a, index) =>
    nodes
      .slice(index + 1)
      .filter(
        (b) =>
          Math.abs(a.position.x - b.position.x) < NODE_WIDTH &&
          Math.abs(a.position.y - b.position.y) < NODE_HEIGHT,
      )
      .map((b) => `${a.id} / ${b.id}`),
  );

/** Toutes les chaînes du projet (libellés, notes, méta, protocoles…). */
const allStrings = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(allStrings);
  if (value !== null && typeof value === 'object') return Object.values(value).flatMap(allStrings);
  return [];
};

const isPrivateIpv4 = (address: string): boolean => {
  const [a = -1, b = -1] = address.split('.').map(Number);
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
};

describe('buildNorvaneSample', () => {
  it('produit un projet valide, titré et daté par l’appelant', () => {
    expect(validateProject(sample)).toEqual({ ok: true, value: sample });
    expect(sample.id).toBe('sample-1');
    expect(sample.meta).toEqual({
      name: 'Groupe Norvane',
      title: "Système d'information — site siège",
      version: '1.0',
      date: '2026-12-17',
      author: 'Équipe SI Norvane',
    });
  });

  it('couvre les 8 types réseau, les 4 zones réseau et au moins 14 nœuds', () => {
    expect(sample.network.nodes.length).toBeGreaterThanOrEqual(14);
    expect(new Set(sample.network.nodes.map((node) => node.type))).toEqual(
      new Set(NETWORK_NODE_TYPES),
    );
    expect(new Set(sample.network.zones.map((zone) => zone.kind))).toEqual(
      new Set(NETWORK_ZONE_KINDS),
    );
  });

  it('couvre les 5 types fonctionnels, la zone domaine et au moins 8 nœuds', () => {
    expect(sample.functional.nodes.length).toBeGreaterThanOrEqual(8);
    expect(new Set(sample.functional.nodes.map((node) => node.type))).toEqual(
      new Set(FUNCTIONAL_NODE_TYPES),
    );
    expect(sample.functional.zones.map((zone) => zone.label)).toEqual(['Ventes', 'Production']);
    expect(sample.functional.zones.every((zone) => zone.kind === 'domain')).toBe(true);
  });

  it('qualifie tous les liens et montre un secours, un trunk et un flux asynchrone', () => {
    const links = [...sample.network.links, ...sample.functional.links];
    expect(links.every((link) => link.protocol !== undefined && link.direction !== 'none')).toBe(
      true,
    );
    expect(sample.network.links.map((link) => link.style)).toEqual(
      expect.arrayContaining(['dashed', 'thick']),
    );
    expect(sample.functional.links.some((link) => link.style === 'dashed')).toBe(true);
    expect(sample.network.links).toContainEqual(
      expect.objectContaining({ protocol: 'HTTPS', port: 443 }),
    );
    expect(sample.network.links).toContainEqual(
      expect.objectContaining({ protocol: 'SQL', port: 5432 }),
    );
    expect(sample.network.links).toContainEqual(
      expect.objectContaining({ protocol: 'SMB', port: 445 }),
    );
    expect(sample.network.links).toContainEqual(expect.objectContaining({ protocol: 'IPsec' }));
  });

  it('relie au moins 3 applications à leur serveur par un lien « héberge »', () => {
    const label = (nodes: readonly DiagramNode[], id: string) =>
      nodes.find((node) => node.id === id)?.label;
    const pairs = sample.hosting.map(({ applicationId, serverId }) => [
      label(sample.functional.nodes, applicationId),
      label(sample.network.nodes, serverId),
    ]);
    expect(pairs.length).toBeGreaterThanOrEqual(3);
    expect(pairs).toEqual(
      expect.arrayContaining([
        ['ERP', 'Serveur d’applications 1'],
        ['Portail web', 'Serveur web'],
      ]),
    );
  });

  it('place les nœuds sans chevauchement dans les deux vues', () => {
    expect(overlappingPairs(sample.network.nodes)).toEqual([]);
    expect(overlappingPairs(sample.functional.nodes)).toEqual([]);
  });

  it('est déterministe', () => {
    expect(buildNorvaneSample({ id: 'sample-1', date: '2026-12-17' })).toEqual(sample);
    expect(buildNorvaneSample({ id: 'sample-2', date: '2026-12-18' })).toMatchObject({
      id: 'sample-2',
      meta: { date: '2026-12-18' },
      network: sample.network,
      functional: sample.functional,
      hosting: sample.hosting,
    });
  });

  it('ne contient que des adresses privées et des domaines fictifs', () => {
    const text = allStrings(sample).join('\n');
    const addresses = text.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g) ?? [];
    const domains = text.match(/\b[a-z][\w-]*(?:\.[a-z][\w-]*)+\b/gi) ?? [];
    expect(addresses.length).toBeGreaterThan(0);
    expect(addresses.filter((address) => !isPrivateIpv4(address))).toEqual([]);
    expect(domains.length).toBeGreaterThan(0);
    expect(domains.filter((domain) => !/\.(example|local)$/i.test(domain))).toEqual([]);
  });
});
