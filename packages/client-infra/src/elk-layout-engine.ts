import type { LayoutEngine, LayoutResult } from '@asit/application';
import { err, ok, type Diagram, type Point, type Rect, type Result, type Zone } from '@asit/domain';
import type { ELK, ElkExtendedEdge, ElkNode } from 'elkjs/lib/elk.bundled.js';

/** Encombrement constant d'un nœud : carte de l'éditeur (192 px de large) et boîte SVG (80 px de haut). */
export const LAYOUT_NODE_SIZE = { width: 192, height: 80 } as const;

/** Taille d'une zone sans contenu : ELK ne la calcule que pour un nœud composé non vide. */
const EMPTY_ZONE_SIZE = { width: 240, height: 160 } as const;

const ROOT_ID = '__asit-layout-root__';

/** Espacements fixes, répétés sur chaque niveau de la hiérarchie (ELK ne les hérite pas). */
const SPACING_OPTIONS = {
  'elk.spacing.nodeNode': '40',
  'elk.layered.spacing.nodeNodeBetweenLayers': '80',
  'elk.spacing.componentComponent': '60',
};

const ROOT_OPTIONS = {
  ...SPACING_OPTIONS,
  'elk.algorithm': 'layered',
  'elk.direction': 'RIGHT',
  'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
  'elk.randomSeed': '1',
};

/** La marge haute laisse la place au libellé de la zone. */
const ZONE_OPTIONS = { ...SPACING_OPTIONS, 'elk.padding': '[top=48,left=32,bottom=32,right=32]' };

const contains = (rect: Rect, { x, y }: Point) =>
  rect.x <= x && x <= rect.x + rect.width && rect.y <= y && y <= rect.y + rect.height;

const area = ({ rect }: Zone) => rect.width * rect.height;

/** Zone d'un nœud par la géométrie courante : la plus petite contenant son centre (DEC-0050). */
const zoneContaining = (position: Point, zones: readonly Zone[]): Zone | undefined =>
  zones.filter((zone) => contains(zone.rect, position)).toSorted((a, b) => area(a) - area(b))[0];

const topLeftOf = (corners: readonly Point[]): Point =>
  corners.length
    ? { x: Math.min(...corners.map(({ x }) => x)), y: Math.min(...corners.map(({ y }) => y)) }
    : { x: 0, y: 0 };

/** Coin supérieur gauche du schéma courant : la disposition y est ancrée pour ne pas déplacer la vue. */
const originOf = ({ nodes, zones }: Diagram): Point =>
  topLeftOf([
    ...zones.map(({ rect }) => rect),
    ...nodes.map(({ position }) => ({
      x: position.x - LAYOUT_NODE_SIZE.width / 2,
      y: position.y - LAYOUT_NODE_SIZE.height / 2,
    })),
  ]);

/** Chaque zone devient un nœud composé contenant ses sous-zones et ses nœuds ; un lien vit dans le plus proche conteneur commun. */
function toElkGraph({ nodes, links, zones }: Diagram): ElkNode {
  const root: ElkNode = { id: ROOT_ID, layoutOptions: ROOT_OPTIONS, children: [], edges: [] };
  const zoneIds = new Set(zones.map(({ id }) => id));
  const containers = new Map<string, ElkNode>(
    zones.map(({ id }) => [id, { id, layoutOptions: ZONE_OPTIONS, children: [], edges: [] }]),
  );
  const parentOf = new Map<string, string | undefined>([
    ...zones.map(
      ({ id, parentId }) =>
        [id, parentId !== undefined && zoneIds.has(parentId) ? parentId : undefined] as const,
    ),
    ...nodes.map(({ id, position }) => [id, zoneContaining(position, zones)?.id] as const),
  ]);
  const containerOf = (id: string): ElkNode => {
    const parentId = parentOf.get(id);
    return (parentId !== undefined && containers.get(parentId)) || root;
  };
  const ancestorsOf = (id: string): string[] => {
    const ancestors: string[] = [];
    for (let parent = parentOf.get(id); parent !== undefined; parent = parentOf.get(parent))
      ancestors.push(parent);
    return ancestors;
  };

  for (const [id, container] of containers) containerOf(id).children?.push(container);
  for (const node of nodes)
    containerOf(node.id).children?.push({ id: node.id, ...LAYOUT_NODE_SIZE });
  for (const container of containers.values())
    if (!container.children?.length) Object.assign(container, EMPTY_ZONE_SIZE);
  for (const link of links) {
    const targetAncestors = new Set(ancestorsOf(link.to));
    const common = ancestorsOf(link.from).find((id) => targetAncestors.has(id));
    const edge: ElkExtendedEdge = { id: link.id, sources: [link.from], targets: [link.to] };
    ((common !== undefined && containers.get(common)) || root).edges?.push(edge);
  }
  return root;
}

interface MutableLayout {
  readonly positions: Record<string, Point>;
  readonly zoneRects: Record<string, Rect>;
}

/** Coordonnées absolues : ELK rend chaque enfant relativement à son conteneur. */
function collect(
  container: ElkNode,
  offset: Point,
  zoneIds: ReadonlySet<string>,
  into: MutableLayout,
): void {
  for (const child of container.children ?? []) {
    const x = offset.x + (child.x ?? 0);
    const y = offset.y + (child.y ?? 0);
    const width = child.width ?? 0;
    const height = child.height ?? 0;
    if (zoneIds.has(child.id)) {
      into.zoneRects[child.id] = { x, y, width, height };
      collect(child, { x, y }, zoneIds, into);
    } else {
      into.positions[child.id] = { x: x + width / 2, y: y + height / 2 };
    }
  }
}

/** elkjs (~1,5 Mo) est chargé au premier appel : la disposition est rare, l'ouverture de l'application ne l'attend pas. */
const loadElk = async (): Promise<ELK> => {
  const { default: ElkConstructor } = await import('elkjs/lib/elk.bundled.js');
  return new ElkConstructor();
};

/** Disposition `layered` d'elkjs vers la droite, à espacements fixes, zones comprises (DEC-0013, DEC-0055). */
export class ElkLayoutEngine implements LayoutEngine {
  #elk: Promise<ELK> | undefined;

  async layout(diagram: Diagram): Promise<Result<LayoutResult, 'LAYOUT_FAILED'>> {
    let laidOut: ElkNode;
    try {
      this.#elk ??= loadElk();
      laidOut = await (await this.#elk).layout(toElkGraph(diagram));
    } catch {
      // Chargement impossible, graphe refusé ou erreur interne d'ELK : l'appelant laisse le schéma intact.
      // Le prochain appel retente le chargement plutôt que de garder une promesse rejetée.
      this.#elk = undefined;
      return err('LAYOUT_FAILED');
    }
    // ELK peut laisser une marge avant le premier élément : c'est son vrai coin qui est recalé sur l'ancrage,
    // sinon chaque nouvelle disposition décalerait le schéma.
    const origin = originOf(diagram);
    const laidOutCorner = topLeftOf((laidOut.children ?? []).map(({ x = 0, y = 0 }) => ({ x, y })));
    const offset = { x: origin.x - laidOutCorner.x, y: origin.y - laidOutCorner.y };
    const result: MutableLayout = { positions: {}, zoneRects: {} };
    collect(laidOut, offset, new Set(diagram.zones.map(({ id }) => id)), result);
    return ok(result);
  }
}
