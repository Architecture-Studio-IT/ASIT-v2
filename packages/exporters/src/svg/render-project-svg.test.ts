// @vitest-environment jsdom
import {
  buildNorvaneSample,
  createEmptyProject,
  DIAGRAM_VIEWS,
  linkPath,
  NODE_SIZE,
  type Diagram,
  type Project,
} from '@asit/domain';
import { describe, expect, it } from 'vitest';
import { renderProjectSvg } from './render-project-svg';
import { SvgProjectRenderer } from './svg-project.renderer';

const network: Diagram = {
  view: 'network',
  zones: [
    {
      id: 'z-dmz',
      kind: 'dmz',
      label: 'DMZ publique',
      rect: { x: 0, y: 0, width: 520, height: 220 },
      vlanId: 10,
      cidr: '10.0.10.0/24',
    },
  ],
  nodes: [
    { id: 'n-fw', type: 'firewall', label: 'FW-01', position: { x: 120, y: 120 } },
    { id: 'n-web', type: 'server', label: 'Web-01', position: { x: 400, y: 120 } },
    { id: 'n-net', type: 'internet', label: 'Internet', position: { x: 120, y: 360 } },
  ],
  links: [
    {
      id: 'l-1',
      from: 'n-fw',
      to: 'n-web',
      protocol: 'HTTPS',
      port: 443,
      direction: 'forward',
      style: 'solid',
    },
    {
      id: 'l-2',
      from: 'n-net',
      to: 'n-fw',
      protocol: 'TCP',
      port: 8443,
      direction: 'both',
      style: 'dashed',
    },
  ],
};

const smallProject: Project = {
  ...createEmptyProject({
    id: 'p-1',
    name: 'Norvane',
    author: 'A. Martin',
    date: '2026-12-18',
  }),
  meta: {
    name: 'Norvane',
    title: 'Réseau Norvane',
    version: '1.2',
    date: '2026-12-18',
    author: 'A. Martin',
  },
  network,
};

const parseSvg = (svg: string): Document => {
  const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
  expect(document.getElementsByTagName('parsererror')).toHaveLength(0);
  expect(document.documentElement.tagName).toBe('svg');
  return document;
};

const textsOf = (root: ParentNode, selector = 'text'): string[] =>
  [...root.querySelectorAll(selector)].map((element) => element.textContent);

describe('renderProjectSvg', () => {
  const svg = new SvgProjectRenderer().render(smallProject, 'network');
  const document = parseSvg(svg);

  it('produit un SVG bien formé avec les trois libellés de nœuds', () => {
    const nodeTexts = textsOf(document, 'g.node text');
    expect(nodeTexts).toEqual(expect.arrayContaining(['FW-01', 'Web-01', 'Internet']));
    expect(document.querySelectorAll('g.node')).toHaveLength(3);
  });

  it('étiquette chaque lien par protocole:port et dessine ses flèches selon le sens', () => {
    expect(textsOf(document, 'g.link-label text')).toEqual(['HTTPS:443', 'TCP:8443']);
    const [forward, both] = [...document.querySelectorAll('g.link path')];
    expect(forward?.getAttribute('marker-end')).toBe('url(#asit-arrow)');
    expect(forward?.hasAttribute('marker-start')).toBe(false);
    expect(both?.getAttribute('marker-start')).toBe('url(#asit-arrow)');
    expect(both?.getAttribute('stroke-dasharray')).toBeTruthy();
  });

  it('trace chaque lien avec la description de chemin et l’étiquette de linkPath', () => {
    const byId = new Map(network.nodes.map((node) => [node.id, node] as const));
    network.links.forEach((link) => {
      const from = byId.get(link.from);
      const to = byId.get(link.to);
      if (!from || !to) throw new Error('Nœud absent');
      const expected = linkPath(link, from, to);
      expect(document.querySelector(`g.link[data-link="${link.id}"] path`)?.getAttribute('d')).toBe(
        expected.path,
      );
      expect(
        document.querySelector(`g.link-label[data-link="${link.id}"] text`)?.getAttribute('x'),
      ).toBe(String(expected.label.x));
    });
  });

  it('suit les points de connexion déplacés', () => {
    const moved: Project = {
      ...smallProject,
      network: {
        ...network,
        nodes: network.nodes.map((node) => ({
          ...node,
          sourceAnchor: { side: 'right', offset: 0.5 },
          targetAnchor: { side: 'left', offset: 0.25 },
        })),
      },
    };
    const path = parseSvg(renderProjectSvg(moved, 'network')).querySelector('g.link path');
    // Départ : milieu du bord droit de FW-01. Arrivée : quart du bord gauche de Web-01, moins la flèche.
    expect(path?.getAttribute('d')).toMatch(/^M216 120L.*L296 104$/);
  });

  it('agrandit le dessin pour un lien qui dépasse des cartes', () => {
    const [left = NaN, top = NaN, width = NaN, height = NaN] = (
      document.documentElement.getAttribute('viewBox') ?? ''
    )
      .split(' ')
      .map(Number);
    for (const label of document.querySelectorAll('g.link-label rect')) {
      const value = (name: string) => Number(label.getAttribute(name));
      expect(value('x')).toBeGreaterThan(left);
      expect(value('y')).toBeGreaterThan(top);
      expect(value('x') + value('width')).toBeLessThan(left + width);
      expect(value('y') + value('height')).toBeLessThan(top + height);
    }
  });

  it('donne aux traits épais une flèche plus grande, définie dans le fichier', () => {
    const thick: Project = {
      ...smallProject,
      network: { ...network, links: network.links.map((link) => ({ ...link, style: 'thick' })) },
    };
    const parsed = parseSvg(renderProjectSvg(thick, 'network'));
    const marker = parsed.querySelector('g.link path')?.getAttribute('marker-end');
    expect(marker).toBe('url(#asit-arrow-thick)');
    expect(parsed.querySelector('marker#asit-arrow-thick')).not.toBeNull();
  });

  it('est identique d’un export à l’autre', () => {
    expect(new SvgProjectRenderer().render(smallProject, 'network')).toBe(svg);
  });

  it('écrit un long libellé sur deux lignes, et garde le texte complet en titre', () => {
    const label = 'Serveur de supervision et de sauvegarde des agences régionales de Norvane';
    const [first] = network.nodes;
    if (!first) throw new Error('Nœud absent');
    const project = {
      ...smallProject,
      network: { ...network, links: [], nodes: [{ ...first, label }] },
    };
    const node = parseSvg(renderProjectSvg(project, 'network')).querySelector('g.node');
    expect(node?.querySelector('title')?.textContent).toBe(label);
    const [one, two, type] = textsOf(node ?? document);
    expect(`${one} ${two}`).toMatch(/^Serveur de supervision .*…$/);
    expect(type).toBe('Pare-feu');
  });

  it('dessine le cadre de la zone avec son libellé et son VLAN/CIDR en coin', () => {
    const zone = document.querySelector('g.zone.zone-dmz');
    const frame = zone?.querySelector('rect');
    expect(frame?.getAttribute('width')).toBe('520');
    expect(frame?.getAttribute('stroke-dasharray')).toBeTruthy();
    expect(textsOf(zone ?? document)).toEqual(['DMZ publique', 'VLAN 10 · 10.0.10.0/24']);
  });

  it('dessine les zones, les liens, les nœuds, puis les étiquettes par-dessus', () => {
    const order = [...document.querySelectorAll('g.zone, g.link, g.node, g.link-label')].map(
      (group) => group.getAttribute('class')?.split(' ')[0],
    );
    expect(order).toEqual([
      'zone',
      'link',
      'link',
      'node',
      'node',
      'node',
      'link-label',
      'link-label',
    ]);
  });

  it('remplit le cartouche avec titre, vue, version, date et auteur', () => {
    const cartouche = textsOf(document, 'g.cartouche text');
    expect(cartouche).toEqual(
      expect.arrayContaining(['Réseau Norvane', 'Réseau', '1.2', '2026-12-18', 'A. Martin']),
    );
  });

  it('place le cartouche en bas à droite du dessin', () => {
    const root = document.documentElement;
    const [left, top, width, height] = (root.getAttribute('viewBox') ?? '').split(' ').map(Number);
    const translate = /translate\(([\d.-]+) ([\d.-]+)\)/.exec(
      document.querySelector('g.cartouche')?.getAttribute('transform') ?? '',
    );
    const frame = document.querySelector('g.cartouche > rect');
    const right = Number(translate?.[1]) + Number(frame?.getAttribute('width'));
    const bottom = Number(translate?.[2]) + Number(frame?.getAttribute('height'));
    expect((left ?? 0) + (width ?? 0) - right).toBe(40);
    expect((top ?? 0) + (height ?? 0) - bottom).toBe(40);
  });

  it('génère une légende limitée aux éléments présents, avec la mention de notation', () => {
    const legend = textsOf(document, 'g.legend text');
    expect(legend).toEqual(expect.arrayContaining(['Pare-feu', 'Serveur', 'Internet', 'DMZ']));
    expect(legend).not.toContain('Switch');
    expect(legend.some((text) => text.startsWith('Notation propre à ASIT'))).toBe(true);
  });

  it('utilise la pile de polices système, sans police externe', () => {
    expect(document.documentElement.getAttribute('font-family')).toBe('system-ui, sans-serif');
    expect(svg).not.toMatch(/@import|@font-face|href="http/);
  });

  it('rend deux fois le même projet en chaînes strictement identiques', () => {
    expect(renderProjectSvg(smallProject, 'network')).toBe(svg);
  });

  it('échappe tout texte utilisateur : aucun balisage injecté', () => {
    const hostile = '<script>&"';
    const project: Project = {
      ...smallProject,
      meta: { ...smallProject.meta, title: hostile, author: hostile },
      network: {
        ...network,
        zones: network.zones.map((zone) => ({ ...zone, label: hostile, cidr: hostile })),
        nodes: network.nodes.map((node) => ({ ...node, label: hostile })),
        links: network.links.map((link) => ({ ...link, protocol: hostile })),
      },
    };
    const hostileSvg = renderProjectSvg(project, 'network');
    const parsed = parseSvg(hostileSvg);
    expect(parsed.getElementsByTagName('script')).toHaveLength(0);
    expect(textsOf(parsed, 'g.node text')).toContain(hostile);
    expect(parsed.querySelector('title')?.textContent).toContain(hostile);
    expect(hostileSvg).toContain('&lt;script&gt;&amp;&quot;');
  });

  it('rend une vue vide avec cartouche et légende', () => {
    const empty = parseSvg(renderProjectSvg(smallProject, 'functional'));
    expect(empty.querySelectorAll('g.node, g.zone, g.link')).toHaveLength(0);
    expect(textsOf(empty, 'g.cartouche text')).toContain('Fonctionnel');
    expect(empty.querySelector('g.legend')).not.toBeNull();
  });

  it('ignore un lien dont une extrémité est absente du schéma', () => {
    const project: Project = {
      ...smallProject,
      network: {
        ...network,
        links: [{ id: 'l-x', from: 'n-fw', to: 'missing', direction: 'none', style: 'solid' }],
      },
    };
    const parsed = parseSvg(renderProjectSvg(project, 'network'));
    expect(parsed.querySelectorAll('g.link')).toHaveLength(0);
  });

  it('conserve le rendu du petit projet de référence', async () => {
    await expect(svg).toMatchFileSnapshot('./__snapshots__/small-network.svg');
  });
});

describe('renderProjectSvg sur le projet d’exemple', () => {
  const sample = buildNorvaneSample({ id: 'sample', date: '2026-12-17' });

  /** Boîte rendue de chaque nœud (carte), relue depuis le SVG : 192 × 64 autour du centre. */
  const renderedBoxes = (document: Document) =>
    [...document.querySelectorAll('g.node')].map((group) => {
      const card = group.querySelector('rect');
      const center = {
        x: Number(card?.getAttribute('x')) + NODE_SIZE.width / 2,
        y: Number(card?.getAttribute('y')) + NODE_SIZE.height / 2,
      };
      return { label: group.querySelector('title')?.textContent, ...center };
    });

  it.each(DIAGRAM_VIEWS)('rend la vue %s sans aucun nœud qui en chevauche un autre', (view) => {
    const document = parseSvg(new SvgProjectRenderer().render(sample, view));
    const boxes = renderedBoxes(document);
    expect(boxes.map((box) => box.label)).toEqual(sample[view].nodes.map((node) => node.label));
    const overlaps = boxes.flatMap((a, index) =>
      boxes
        .slice(index + 1)
        .filter(
          (b) => Math.abs(a.x - b.x) < NODE_SIZE.width && Math.abs(a.y - b.y) < NODE_SIZE.height,
        )
        .map((b) => `${a.label} / ${b.label}`),
    );
    expect(overlaps).toEqual([]);
  });
});
