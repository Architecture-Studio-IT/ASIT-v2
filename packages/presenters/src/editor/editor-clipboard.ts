import type { Diagram, DiagramView, Point } from '@asit/domain';

export type Elements = Pick<Diagram, 'nodes' | 'links' | 'zones'>;

/** Pas de la grille du canevas : un élément collé reste aligné dessus. */
const GRID = 16;
/** Décalage entre un élément et sa copie, pour que les deux restent visibles. */
export const COPY_OFFSET = 2 * GRID;

const shift = ({ x, y }: Point, by: Point): Point => ({ x: x + by.x, y: y + by.y });

/**
 * Nœuds et zones sélectionnés, avec les liens dont les deux extrémités sont copiées (sélectionnés ou non).
 * Rend `undefined` s'il n'y a ni nœud ni zone : un lien seul n'a pas d'extrémités où se rattacher.
 */
export function pickElements(
  { nodes, links, zones }: Elements,
  ids: readonly string[],
): Elements | undefined {
  const selected = new Set(ids);
  const picked = {
    nodes: nodes.filter(({ id }) => selected.has(id)),
    zones: zones.filter(({ id }) => selected.has(id)),
    links: links.filter(({ from, to }) => selected.has(from) && selected.has(to)),
  };
  return picked.nodes.length + picked.zones.length > 0 ? picked : undefined;
}

/** Copie décalée, avec de nouveaux identifiants ; les liens suivent les copies de leurs extrémités. */
export function cloneElements(elements: Elements, by: Point, nextId: () => string): Elements {
  const nodeIds = new Map(elements.nodes.map(({ id }) => [id, nextId()]));
  const renamed = (id: string) => nodeIds.get(id) ?? id;
  return {
    nodes: elements.nodes.map((node) => ({
      ...node,
      id: renamed(node.id),
      position: shift(node.position, by),
    })),
    links: elements.links.map((link) => ({
      ...link,
      id: nextId(),
      from: renamed(link.from),
      to: renamed(link.to),
      ...(link.waypoints && { waypoints: link.waypoints.map((point) => shift(point, by)) }),
    })),
    zones: elements.zones.map((zone) => {
      const copy = { ...zone, id: nextId(), rect: { ...zone.rect, ...shift(zone.rect, by) } };
      // Le parent est recalculé d'après la géométrie au moment de l'ajout au schéma.
      delete copy.parentId;
      return copy;
    }),
  };
}

/** Décalage, multiple de la grille, qui amène le centre des éléments sur `center`. */
function toCenter({ nodes, zones }: Elements, center: Point): Point {
  const xs = nodes.map(({ position }) => position.x);
  const ys = nodes.map(({ position }) => position.y);
  for (const { rect } of zones) {
    xs.push(rect.x, rect.x + rect.width);
    ys.push(rect.y, rect.y + rect.height);
  }
  const delta = (target: number, values: number[]) =>
    Math.round((target - (Math.min(...values) + Math.max(...values)) / 2) / GRID) * GRID;
  return { x: delta(center.x, xs), y: delta(center.y, ys) };
}

export interface PasteTarget {
  readonly projectId: string;
  readonly view: DiagramView;
  readonly diagram: Elements;
  /** Centre de la zone visible du canevas, utilisé pour coller dans un autre projet. */
  readonly center?: Point | undefined;
}

export type PasteError = 'CLIPBOARD_EMPTY' | 'CLIPBOARD_OTHER_VIEW';

interface Content {
  readonly projectId: string;
  readonly view: DiagramView;
  readonly elements: Elements;
}

/**
 * Presse-papiers interne d'ASIT, partagé par les éditeurs successifs : on peut copier dans un projet et coller
 * dans un autre. Il n'utilise pas le presse-papiers du système et se vide à la fermeture de l'application.
 */
export class EditorClipboard {
  #content: Content | undefined;
  #target: string | undefined;
  #step = 0;

  write(content: Content): void {
    this.#content = content;
    this.#target = undefined;
  }

  /** Éléments prêts à être ajoutés au schéma visé, décalés à chaque collage successif. */
  read(
    { projectId, view, diagram, center }: PasteTarget,
    nextId: () => string,
  ): Elements | PasteError {
    const content = this.#content;
    if (!content) return 'CLIPBOARD_EMPTY';
    if (content.view !== view) return 'CLIPBOARD_OTHER_VIEW';
    const { elements } = content;
    const sameProject = content.projectId === projectId;
    if (this.#target !== projectId) {
      this.#target = projectId;
      // Après un « couper », la place d'origine est libre : le premier collage la reprend.
      const originals = new Set([...elements.nodes, ...elements.zones].map(({ id }) => id));
      const stillThere = [...diagram.nodes, ...diagram.zones].some(({ id }) => originals.has(id));
      this.#step = stillThere ? 1 : 0;
    }
    const base = !sameProject && center ? toCenter(elements, center) : { x: 0, y: 0 };
    const step = this.#step++ * COPY_OFFSET;
    return cloneElements(elements, shift(base, { x: step, y: step }), nextId);
  }
}
