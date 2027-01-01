import { describe, expect, it } from 'vitest';
import { CURRENT_SCHEMA_VERSION, createEmptyProject, type Project } from './project';
import { parseProject, serializeProject } from './project-json';

const fullProject = (): Project => ({
  schemaVersion: CURRENT_SCHEMA_VERSION,
  id: 'p1',
  meta: { name: 'SI', title: 'SI siège', version: '1.2', date: '2026-12-17', author: 'Ada' },
  network: {
    view: 'network',
    nodes: [
      {
        id: 'srv',
        type: 'server',
        label: 'SRV-01',
        position: { x: 10, y: -20.5 },
        ip: '10.0.0.1',
        model: 'R740',
        notes: 'principal',
        sourceAnchor: { side: 'right', offset: 0.25 },
        targetAnchor: { side: 'left', offset: 1 },
      },
      { id: 'sw', type: 'switch', label: 'SW', position: { x: 0, y: 0 } },
    ],
    links: [
      {
        id: 'l1',
        from: 'srv',
        to: 'sw',
        protocol: 'Ethernet',
        port: 443,
        bandwidth: '1 Gb/s',
        direction: 'both',
        style: 'thick',
        waypoints: [
          { x: 160, y: 40 },
          { x: 160.5, y: -96 },
        ],
      },
    ],
    zones: [
      { id: 'site', kind: 'site', label: 'Siège', rect: { x: 0, y: 0, width: 500, height: 400 } },
      {
        id: 'lan',
        kind: 'subnet',
        label: 'LAN',
        rect: { x: 10, y: 10, width: 200, height: 100 },
        parentId: 'site',
        cidr: '10.0.0.0/24',
        vlanId: 10,
      },
    ],
  },
  functional: {
    view: 'functional',
    nodes: [
      {
        id: 'app',
        type: 'application',
        label: 'ERP',
        position: { x: 1, y: 2 },
        technology: 'Java',
      },
    ],
    links: [],
    zones: [
      { id: 'dom', kind: 'domain', label: 'Finance', rect: { x: 0, y: 0, width: 1, height: 1 } },
    ],
  },
  hosting: [{ applicationId: 'app', serverId: 'srv' }],
});

const parseValue = (value: unknown) => parseProject(JSON.stringify(value));

describe('serializeProject / parseProject', () => {
  it('fait l’aller-retour sans perte sur un projet complet', () => {
    const project = fullProject();
    expect(parseProject(serializeProject(project))).toEqual({ ok: true, value: project });
  });

  it('fait l’aller-retour sur un projet vide', () => {
    const project = createEmptyProject({ id: 'p', name: 'n', author: 'a', date: '2026-01-01' });
    expect(parseProject(serializeProject(project))).toEqual({ ok: true, value: project });
  });

  it('n’ajoute pas les champs facultatifs absents', () => {
    const result = parseProject(serializeProject(fullProject()));
    const sw = result.ok ? result.value.network.nodes[1] : undefined;
    expect(sw && Object.keys(sw)).toEqual(['id', 'type', 'label', 'position']);
  });

  it('ignore les clés inconnues', () => {
    const result = parseValue({ ...fullProject(), extra: true });
    expect(result).toEqual({ ok: true, value: fullProject() });
  });

  it('refuse un texte non JSON avec INVALID_JSON', () => {
    expect(parseProject('{ pas du json')).toEqual({ ok: false, error: 'INVALID_JSON' });
    expect(parseProject('')).toEqual({ ok: false, error: 'INVALID_JSON' });
  });

  it('refuse une version future avec SCHEMA_VERSION_UNSUPPORTED', () => {
    const future = { ...fullProject(), schemaVersion: CURRENT_SCHEMA_VERSION + 1 };
    expect(parseValue(future)).toEqual({ ok: false, error: 'SCHEMA_VERSION_UNSUPPORTED' });
  });

  it('refuse une version future même si le reste du document est inconnu', () => {
    expect(parseValue({ schemaVersion: 99 })).toEqual({
      ok: false,
      error: 'SCHEMA_VERSION_UNSUPPORTED',
    });
  });

  it.each([
    ['une valeur non objet', 42],
    ['null', null],
    ['un tableau', []],
    ['une version absente', { ...fullProject(), schemaVersion: undefined }],
    ['une version nulle', { ...fullProject(), schemaVersion: 0 }],
    ['une version non entière', { ...fullProject(), schemaVersion: 1.5 }],
  ])('refuse %s avec INVALID_SHAPE', (_label, value) => {
    expect(parseValue(value)).toEqual({ ok: false, error: 'INVALID_SHAPE' });
  });

  const mutations: readonly [string, (project: Project) => unknown][] = [
    ['un id absent', (p) => ({ ...p, id: undefined })],
    ['des méta absentes', (p) => ({ ...p, meta: undefined })],
    ['un auteur non textuel', (p) => ({ ...p, meta: { ...p.meta, author: 3 } })],
    ['une date hors format AAAA-MM-JJ', (p) => ({ ...p, meta: { ...p.meta, date: '17/12/2026' } })],
    ['un schéma réseau absent', (p) => ({ ...p, network: undefined })],
    ['des vues inversées', (p) => ({ ...p, network: p.functional, functional: p.network })],
    ['des nœuds non tableau', (p) => ({ ...p, network: { ...p.network, nodes: {} } })],
    [
      'un type de nœud inconnu',
      (p) => ({
        ...p,
        network: { ...p.network, nodes: [{ ...p.network.nodes[0], type: 'printer' }] },
      }),
    ],
    [
      'une position non numérique',
      (p) => ({
        ...p,
        network: { ...p.network, nodes: [{ ...p.network.nodes[0], position: { x: '1', y: 0 } }] },
      }),
    ],
    [
      'un côté d’ancrage inconnu',
      (p) => ({
        ...p,
        network: {
          ...p.network,
          nodes: [{ ...p.network.nodes[0], sourceAnchor: { side: 'middle', offset: 0.5 } }],
        },
      }),
    ],
    [
      'un décalage d’ancrage hors de [0, 1]',
      (p) => ({
        ...p,
        network: {
          ...p.network,
          nodes: [{ ...p.network.nodes[0], targetAnchor: { side: 'top', offset: 1.5 } }],
        },
      }),
    ],
    [
      'une IP non textuelle',
      (p) => ({ ...p, network: { ...p.network, nodes: [{ ...p.network.nodes[0], ip: 10 }] } }),
    ],
    [
      'un sens de lien inconnu',
      (p) => ({
        ...p,
        network: { ...p.network, links: [{ ...p.network.links[0], direction: 'back' }] },
      }),
    ],
    [
      'un point de passage incomplet',
      (p) => ({
        ...p,
        network: { ...p.network, links: [{ ...p.network.links[0], waypoints: [{ x: 1 }] }] },
      }),
    ],
    [
      'un port non entier',
      (p) => ({ ...p, network: { ...p.network, links: [{ ...p.network.links[0], port: 1.5 }] } }),
    ],
    [
      'un genre de zone inconnu',
      (p) => ({ ...p, network: { ...p.network, zones: [{ ...p.network.zones[0], kind: 'vpc' }] } }),
    ],
    [
      'une largeur de zone négative',
      (p) => ({
        ...p,
        network: {
          ...p.network,
          zones: [{ ...p.network.zones[0], rect: { x: 0, y: 0, width: -1, height: 1 } }],
        },
      }),
    ],
    [
      'un VLAN non entier',
      (p) => ({
        ...p,
        network: { ...p.network, zones: [{ ...p.network.zones[1], vlanId: '10' }] },
      }),
    ],
    ['un hébergement non tableau', (p) => ({ ...p, hosting: null })],
    ['un hébergement sans serveur', (p) => ({ ...p, hosting: [{ applicationId: 'app' }] })],
  ];

  it.each(mutations)('refuse %s avec INVALID_SHAPE', (_label, mutate) => {
    expect(parseValue(mutate(fullProject()))).toEqual({ ok: false, error: 'INVALID_SHAPE' });
  });

  it('ne lève jamais d’exception', () => {
    for (const text of ['', 'null', '"x"', '[1]', '{"schemaVersion":"1"}', '{"schemaVersion":1}']) {
      expect(() => parseProject(text)).not.toThrow();
    }
  });
});

describe('createEmptyProject', () => {
  it('crée un projet de la version courante avec deux schémas vides', () => {
    expect(createEmptyProject({ id: 'p1', name: 'SI', author: 'Ada', date: '2026-12-17' })).toEqual(
      {
        schemaVersion: CURRENT_SCHEMA_VERSION,
        id: 'p1',
        meta: { name: 'SI', title: 'SI', version: '1.0', date: '2026-12-17', author: 'Ada' },
        network: { view: 'network', nodes: [], links: [], zones: [] },
        functional: { view: 'functional', nodes: [], links: [], zones: [] },
        hosting: [],
      },
    );
  });
});
