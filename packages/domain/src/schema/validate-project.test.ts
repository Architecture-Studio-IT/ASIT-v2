import { describe, expect, it } from 'vitest';
import type { Diagram, DiagramLink, DiagramNode, Zone } from './diagram';
import { createEmptyProject, type Project } from './project';
import { validateProject } from './validate-project';

const node = (id: string, type: DiagramNode['type']): DiagramNode => ({
  id,
  type,
  label: id,
  position: { x: 0, y: 0 },
});

const link = (id: string, from: string, to: string): DiagramLink => ({
  id,
  from,
  to,
  direction: 'forward',
  style: 'solid',
});

const zone = (id: string, kind: Zone['kind'], parentId?: string): Zone => ({
  id,
  kind,
  label: id,
  rect: { x: 0, y: 0, width: 100, height: 100 },
  ...(parentId === undefined ? {} : { parentId }),
});

const validProject = (): Project => ({
  ...createEmptyProject({ id: 'p1', name: 'SI', author: 'Ada', date: '2026-12-17' }),
  network: {
    view: 'network',
    nodes: [node('srv', 'server'), node('sw', 'switch')],
    links: [link('l1', 'srv', 'sw')],
    zones: [zone('site', 'site'), zone('lan', 'subnet', 'site')],
  },
  functional: {
    view: 'functional',
    nodes: [node('app', 'application'), node('db', 'database')],
    links: [link('f1', 'app', 'db')],
    zones: [zone('dom', 'domain')],
  },
  hosting: [{ applicationId: 'app', serverId: 'srv' }],
});

const withNetwork = (patch: Partial<Diagram>): Project => {
  const project = validProject();
  return { ...project, network: { ...project.network, ...patch } };
};

const errorsOf = (project: Project) => {
  const result = validateProject(project);
  return result.ok ? [] : result.error;
};

describe('validateProject', () => {
  it('accepte un projet valide et le rend inchangé', () => {
    const project = validProject();
    const snapshot = structuredClone(project);

    const result = validateProject(project);

    expect(result).toEqual({ ok: true, value: snapshot });
    expect(result.ok && result.value).toBe(project);
  });

  it('accepte un projet vide', () => {
    const project = createEmptyProject({ id: 'p', name: 'n', author: 'a', date: '2026-01-01' });
    expect(validateProject(project).ok).toBe(true);
  });

  it('signale DUPLICATE_ID entre un nœud et un lien du même schéma', () => {
    const project = withNetwork({
      nodes: [node('srv', 'server'), node('sw', 'switch')],
      links: [link('srv', 'srv', 'sw')],
    });
    expect(errorsOf(project)).toEqual([{ code: 'DUPLICATE_ID', view: 'network', id: 'srv' }]);
  });

  it('accepte le même id dans deux schémas différents', () => {
    const project = validProject();
    const functional: Diagram = {
      ...project.functional,
      zones: [zone('site', 'domain')],
    };
    expect(validateProject({ ...project, functional }).ok).toBe(true);
  });

  it('signale LINK_DANGLING_ENDPOINT avec l’id du lien', () => {
    const project = withNetwork({ links: [link('l1', 'srv', 'ghost')] });
    expect(errorsOf(project)).toEqual([
      { code: 'LINK_DANGLING_ENDPOINT', view: 'network', id: 'l1' },
    ]);
  });

  it('signale LINK_DANGLING_ENDPOINT quand le lien pointe vers une zone', () => {
    const project = withNetwork({ links: [link('l1', 'site', 'srv')] });
    expect(errorsOf(project)).toEqual([
      { code: 'LINK_DANGLING_ENDPOINT', view: 'network', id: 'l1' },
    ]);
  });

  it('signale NODE_TYPE_NOT_IN_VIEW pour une base de données dans le réseau', () => {
    const project = withNetwork({ nodes: [node('srv', 'server'), node('sw', 'database')] });
    expect(errorsOf(project)).toEqual([
      { code: 'NODE_TYPE_NOT_IN_VIEW', view: 'network', id: 'sw' },
    ]);
  });

  it('signale ZONE_KIND_NOT_IN_VIEW pour un domaine dans le réseau', () => {
    const project = withNetwork({ zones: [zone('dom', 'domain')] });
    expect(errorsOf(project)).toEqual([
      { code: 'ZONE_KIND_NOT_IN_VIEW', view: 'network', id: 'dom' },
    ]);
  });

  it('signale ZONE_PARENT_UNKNOWN', () => {
    const project = withNetwork({ zones: [zone('lan', 'subnet', 'nowhere')] });
    expect(errorsOf(project)).toEqual([
      { code: 'ZONE_PARENT_UNKNOWN', view: 'network', id: 'lan' },
    ]);
  });

  it('signale ZONE_CYCLE pour chaque zone du cycle, pas pour ses descendantes', () => {
    const project = withNetwork({
      zones: [zone('a', 'site', 'b'), zone('b', 'subnet', 'a'), zone('c', 'dmz', 'a')],
    });
    expect(errorsOf(project)).toEqual([
      { code: 'ZONE_CYCLE', view: 'network', id: 'a' },
      { code: 'ZONE_CYCLE', view: 'network', id: 'b' },
    ]);
  });

  it('signale ZONE_CYCLE pour une zone parente d’elle-même', () => {
    const project = withNetwork({ zones: [zone('a', 'site', 'a')] });
    expect(errorsOf(project)).toEqual([{ code: 'ZONE_CYCLE', view: 'network', id: 'a' }]);
  });

  it('signale HOSTING_INVALID quand le serveur n’est pas un serveur du réseau', () => {
    const project: Project = {
      ...validProject(),
      hosting: [
        { applicationId: 'app', serverId: 'sw' },
        { applicationId: 'app', serverId: 'absent' },
      ],
    };
    expect(errorsOf(project)).toEqual([
      { code: 'HOSTING_INVALID', applicationId: 'app', serverId: 'sw' },
      { code: 'HOSTING_INVALID', applicationId: 'app', serverId: 'absent' },
    ]);
  });

  it('signale HOSTING_INVALID quand l’application n’est pas une application fonctionnelle', () => {
    const project: Project = {
      ...validProject(),
      hosting: [{ applicationId: 'db', serverId: 'srv' }],
    };
    expect(errorsOf(project)).toEqual([
      { code: 'HOSTING_INVALID', applicationId: 'db', serverId: 'srv' },
    ]);
  });

  it('cumule les erreurs des deux schémas', () => {
    const project = validProject();
    const broken: Project = {
      ...project,
      network: { ...project.network, links: [link('l1', 'srv', 'ghost')] },
      functional: {
        ...project.functional,
        nodes: [...project.functional.nodes, node('x', 'router')],
      },
    };
    expect(errorsOf(broken).map((error) => error.code)).toEqual([
      'LINK_DANGLING_ENDPOINT',
      'NODE_TYPE_NOT_IN_VIEW',
    ]);
  });
});
