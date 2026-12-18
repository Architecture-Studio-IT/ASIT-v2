import type { LayoutResult } from '@asit/application';
import {
  buildNorvaneSample,
  createEmptyDiagram,
  type Diagram,
  type DiagramNode,
  type Point,
  type Rect,
  type Zone,
} from '@asit/domain';
import { describe, expect, it } from 'vitest';
import { ElkLayoutEngine, LAYOUT_NODE_SIZE } from './elk-layout-engine';

const { width: NODE_WIDTH, height: NODE_HEIGHT } = LAYOUT_NODE_SIZE;

const contains = (rect: Rect, { x, y }: Point) =>
  rect.x <= x && x <= rect.x + rect.width && rect.y <= y && y <= rect.y + rect.height;

/** Zone d'un nœud : le plus petit rectangle contenant son centre (DEC-0050). */
const zoneOf = (position: Point, zones: readonly Zone[]): string | undefined =>
  zones
    .filter((zone) => contains(zone.rect, position))
    .toSorted((a, b) => a.rect.width * a.rect.height - b.rect.width * b.rect.height)[0]?.id;

const boxOf = ({ x, y }: Point): Rect => ({
  x: x - NODE_WIDTH / 2,
  y: y - NODE_HEIGHT / 2,
  width: NODE_WIDTH,
  height: NODE_HEIGHT,
});

const insideOf = (outer: Rect, inner: Rect) =>
  contains(outer, inner) &&
  contains(outer, { x: inner.x + inner.width, y: inner.y + inner.height });

const overlappingPairs = (positions: Readonly<Record<string, Point>>): string[] => {
  const entries = Object.entries(positions);
  return entries.flatMap(([a, pa], index) =>
    entries
      .slice(index + 1)
      .filter(([, pb]) => Math.abs(pa.x - pb.x) < NODE_WIDTH && Math.abs(pa.y - pb.y) < NODE_HEIGHT)
      .map(([b]) => `${a} / ${b}`),
  );
};

/** Applique la disposition calculée au schéma, comme l'éditeur. */
const applied = (diagram: Diagram, { positions, zoneRects }: LayoutResult): Diagram => ({
  ...diagram,
  nodes: diagram.nodes.map((node) => ({ ...node, position: positions[node.id] ?? node.position })),
  zones: diagram.zones.map((zone) => ({ ...zone, rect: zoneRects[zone.id] ?? zone.rect })),
});

const server = (id: string, position: Point): DiagramNode => ({
  id,
  type: 'server',
  label: id,
  position,
});

/** Dix serveurs empilés au même point : huit dans le sous-réseau, deux hors zone. */
function stackedDiagram(): Diagram {
  const inSubnet = { x: 200, y: 200 };
  const outside = { x: 900, y: 900 };
  const nodes = Array.from({ length: 10 }, (_, index) =>
    server(`n${index}`, index < 8 ? inSubnet : outside),
  );
  return {
    ...createEmptyDiagram('network'),
    nodes,
    links: [
      { id: 'l1', from: 'n0', to: 'n1', direction: 'forward', style: 'solid' },
      { id: 'l2', from: 'n1', to: 'n8', direction: 'forward', style: 'solid' },
      { id: 'l3', from: 'n2', to: 'n3', direction: 'none', style: 'dashed' },
    ],
    zones: [
      {
        id: 'subnet',
        kind: 'subnet',
        label: 'LAN',
        rect: { x: 100, y: 100, width: 300, height: 300 },
      },
    ],
  };
}

async function layout(diagram: Diagram): Promise<LayoutResult> {
  const result = await new ElkLayoutEngine().layout(diagram);
  if (!result.ok) throw Error(`Disposition en échec : ${result.error}`);
  return result.value;
}

describe('ElkLayoutEngine (elkjs réel)', () => {
  it('sépare dix nœuds empilés sans les sortir de leur zone', async () => {
    const diagram = stackedDiagram();
    const result = await layout(diagram);
    const after = applied(diagram, result);

    expect(Object.keys(result.positions).toSorted()).toEqual(
      diagram.nodes.map((node) => node.id).toSorted(),
    );
    expect(overlappingPairs(result.positions)).toEqual([]);
    expect(after.nodes.map((node) => zoneOf(node.position, after.zones))).toEqual(
      diagram.nodes.map((node) => zoneOf(node.position, diagram.zones)),
    );
    const subnet = result.zoneRects['subnet'];
    if (!subnet) throw Error('Rectangle de zone absent');
    for (const node of after.nodes.slice(0, 8))
      expect(insideOf(subnet, boxOf(node.position))).toBe(true);
  });

  it('est déterministe d’un appel à l’autre', async () => {
    const diagram = stackedDiagram();
    const engine = new ElkLayoutEngine();
    const first = await engine.layout(diagram);
    const second = await engine.layout(diagram);
    expect(first.ok).toBe(true);
    expect(second).toEqual(first);
  });

  it('redonne les mêmes positions quand on dispose un schéma déjà disposé', async () => {
    const { network } = buildNorvaneSample({ id: 'sample', date: '2026-12-18' });
    // Comme dans l'éditeur : un nœud a d'abord été posé sur un autre.
    const [moved, target, ...others] = network.nodes;
    if (!moved || !target) throw Error('Exemple vide');
    const disordered = {
      ...network,
      nodes: [{ ...moved, position: target.position }, target, ...others],
    };
    const first = await layout(disordered);
    expect(await layout(applied(disordered, first))).toEqual(first);
  });

  it('dispose le projet d’exemple en gardant chaque nœud et chaque zone dans son parent', async () => {
    const { network } = buildNorvaneSample({ id: 'sample', date: '2026-12-18' });
    const result = await layout(network);
    const after = applied(network, result);

    expect(overlappingPairs(result.positions)).toEqual([]);
    for (const node of network.nodes) {
      const zoneId = zoneOf(node.position, network.zones);
      const position = result.positions[node.id];
      if (!position) throw Error(`Position absente : ${node.id}`);
      expect(zoneOf(position, after.zones)).toBe(zoneId);
      const zoneRect = zoneId ? result.zoneRects[zoneId] : undefined;
      if (zoneRect) expect(insideOf(zoneRect, boxOf(position))).toBe(true);
    }
    for (const zone of after.zones) {
      const parent = after.zones.find((candidate) => candidate.id === zone.parentId);
      if (parent) expect(insideOf(parent.rect, zone.rect)).toBe(true);
    }
  });

  it('rend une disposition vide pour un schéma vide', async () => {
    expect(await layout(createEmptyDiagram('functional'))).toEqual({
      positions: {},
      zoneRects: {},
    });
  });
});
