import type { Diagram, Point, Rect } from '@asit/domain';

/** Encombrement d'un nœud dans l'éditeur ; sa position dans le modèle est son centre (DEC-0050). */
export const NODE_SIZE = { width: 192, height: 64 } as const;

/** Écart maximal rattrapé par une ligne-guide : la moitié du pas de la grille, pour atteindre tout alignement. */
const SNAP_DISTANCE = 8;
const EPSILON = 0.01;
/** Écart laissé entre deux nœuds que l'alignement aurait superposés. */
const CLEAR_GAP = 32;

export type Alignment = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';
export type Axis = 'x' | 'y';

/** Position d'un nœud (centre) ou d'une zone (coin supérieur gauche), par identifiant. */
export type Moves = Readonly<Record<string, Point>>;

/** Trait d'alignement : vertical en `x = at` (axe `x`) ou horizontal en `y = at` (axe `y`), de `from` à `to`. */
export interface Guide {
  readonly axis: Axis;
  readonly at: number;
  readonly from: number;
  readonly to: number;
}

type Shapes = Pick<Diagram, 'nodes' | 'zones'>;
interface Box {
  readonly id: string;
  readonly rect: Rect;
  /** Du coin supérieur gauche vers la position du modèle. */
  readonly origin: Point;
}

const extent = { x: 'width', y: 'height' } as const;
const start = (rect: Rect, axis: Axis) => rect[axis];
const end = (rect: Rect, axis: Axis) => rect[axis] + rect[extent[axis]];
const middle = (rect: Rect, axis: Axis) => rect[axis] + rect[extent[axis]] / 2;

function boxes({ nodes, zones }: Shapes): Box[] {
  const origin = { x: NODE_SIZE.width / 2, y: NODE_SIZE.height / 2 };
  return [
    ...nodes.map(({ id, position }) => ({
      id,
      origin,
      rect: { x: position.x - origin.x, y: position.y - origin.y, ...NODE_SIZE },
    })),
    ...zones.map(({ id, rect }) => ({ id, rect, origin: { x: 0, y: 0 } })),
  ];
}

function bounds(items: readonly Box[]): Rect {
  const rects = items.map(({ rect }) => rect);
  const x = Math.min(...rects.map((rect) => rect.x));
  const y = Math.min(...rects.map((rect) => rect.y));
  return {
    x,
    y,
    width: Math.max(...rects.map((rect) => end(rect, 'x'))) - x,
    height: Math.max(...rects.map((rect) => end(rect, 'y'))) - y,
  };
}

/** Position du modèle quand le bord de départ de l'élément passe en `value` sur l'axe. */
const movedTo = ({ rect, origin }: Box, axis: Axis, value: number): Point => {
  const corner = { x: rect.x, y: rect.y, [axis]: value };
  return { x: corner.x + origin.x, y: corner.y + origin.y };
};

const selectedBoxes = (shapes: Shapes, ids: readonly string[]) =>
  boxes(shapes).filter(({ id }) => ids.includes(id));

const overlap = (a: Rect, b: Rect) =>
  (['x', 'y'] as const).every(
    (axis) => start(a, axis) < end(b, axis) && start(b, axis) < end(a, axis),
  );

/** Décale `rect` le long de l'axe jusqu'à ce qu'il ne recouvre plus aucun obstacle. */
function clear(rect: Rect, obstacles: readonly Rect[], axis: Axis): Rect {
  let free = rect;
  for (;;) {
    const blocker = obstacles.find((obstacle) => overlap(free, obstacle));
    if (!blocker) return free;
    free = { ...free, [axis]: end(blocker, axis) + CLEAR_GAP };
  }
}

/**
 * Aligne les éléments sur le bord ou le milieu de leur encombrement commun. Un nœud qui en recouvrirait un autre,
 * sélectionné ou non, est décalé dans l'autre sens : sinon il disparaîtrait dessous.
 */
export function align(shapes: Shapes, ids: readonly string[], alignment: Alignment): Moves {
  const selected = selectedBoxes(shapes, ids);
  if (selected.length < 2) return {};
  const all = bounds(selected);
  const axis = alignment === 'left' || alignment === 'center' || alignment === 'right' ? 'x' : 'y';
  const target = ({ rect }: Box) => {
    if (alignment === 'left' || alignment === 'top') return start(all, axis);
    if (alignment === 'right' || alignment === 'bottom') return end(all, axis) - rect[extent[axis]];
    return middle(all, axis) - rect[extent[axis]] / 2;
  };
  const cross = axis === 'x' ? 'y' : 'x';
  const isNode = ({ id }: Box) => shapes.nodes.some((node) => node.id === id);
  // Une zone contient des nœuds : elle n'est jamais un obstacle et n'est jamais décalée.
  const placed = boxes(shapes)
    .filter((box) => isNode(box) && !ids.includes(box.id))
    .map(({ rect }) => rect);
  const ordered = selected.toSorted(
    (a, b) => a.rect[cross] - b.rect[cross] || a.rect[axis] - b.rect[axis],
  );
  return Object.fromEntries(
    ordered.map((box) => {
      const aligned = { ...box.rect, [axis]: target(box) };
      const rect = isNode(box) ? clear(aligned, placed, cross) : aligned;
      if (isNode(box)) placed.push(rect);
      return [box.id, { x: rect.x + box.origin.x, y: rect.y + box.origin.y }];
    }),
  );
}

/** Rend égaux les écarts entre les éléments, sans changer l'encombrement commun. */
export function distribute(shapes: Shapes, ids: readonly string[], axis: Axis): Moves {
  const selected = selectedBoxes(shapes, ids).sort(
    (a, b) => middle(a.rect, axis) - middle(b.rect, axis),
  );
  if (selected.length < 3) return {};
  const all = bounds(selected);
  const occupied = selected.reduce((total, { rect }) => total + rect[extent[axis]], 0);
  const gap = (all[extent[axis]] - occupied) / (selected.length - 1);
  let next = start(all, axis);
  return Object.fromEntries(
    selected.map((box) => {
      const position = movedTo(box, axis, next);
      next += box.rect[extent[axis]] + gap;
      return [box.id, position];
    }),
  );
}

/** Repères comparables : un bord avec un bord, un milieu avec un milieu. */
const marks = (rect: Rect, axis: Axis) => [
  { edge: true, at: start(rect, axis) },
  { edge: true, at: end(rect, axis) },
  { edge: false, at: middle(rect, axis) },
];

/** Plus petit décalage qui aligne `moving` avec un autre élément sur cet axe ; 0 si aucun n'est assez proche. */
function snapDelta(moving: Rect, others: readonly Rect[], axis: Axis): number {
  let best: number | undefined;
  for (const mark of marks(moving, axis))
    for (const other of others)
      for (const target of marks(other, axis)) {
        const delta = target.at - mark.at;
        if (target.edge !== mark.edge || Math.abs(delta) > SNAP_DISTANCE) continue;
        if (best === undefined || Math.abs(delta) < Math.abs(best)) best = delta;
      }
  return best ?? 0;
}

function guidesOn(moving: Rect, others: readonly Rect[], axis: Axis): Guide[] {
  const cross = axis === 'x' ? 'y' : 'x';
  const guides = new Map<number, Guide>();
  for (const { edge, at } of marks(moving, axis)) {
    const aligned = others.filter((other) =>
      marks(other, axis).some((mark) => mark.edge === edge && Math.abs(mark.at - at) < EPSILON),
    );
    if (!aligned.length) continue;
    const rects = [moving, ...aligned];
    guides.set(at, {
      axis,
      at,
      from: Math.min(...rects.map((rect) => start(rect, cross))),
      to: Math.max(...rects.map((rect) => end(rect, cross))),
    });
  }
  return [...guides.values()];
}

/** Ajuste un déplacement en cours sur les éléments voisins et rend les lignes-guides à afficher. */
export function snapToGuides(
  { nodes, zones }: Shapes,
  moves: Moves,
): { readonly moves: Moves; readonly guides: readonly Guide[] } {
  const all = boxes({
    nodes: nodes.map((node) => ({ ...node, position: moves[node.id] ?? node.position })),
    zones: zones.map((zone) => ({ ...zone, rect: { ...zone.rect, ...moves[zone.id] } })),
  });
  const moving = all.filter(({ id }) => moves[id]);
  const others = all.filter(({ id }) => !moves[id]).map(({ rect }) => rect);
  if (!moving.length || !others.length) return { moves, guides: [] };
  const box = bounds(moving);
  const by = { x: snapDelta(box, others, 'x'), y: snapDelta(box, others, 'y') };
  const snapped = { ...box, x: box.x + by.x, y: box.y + by.y };
  return {
    moves: Object.fromEntries(
      Object.entries(moves).map(([id, { x, y }]) => [id, { x: x + by.x, y: y + by.y }]),
    ),
    guides: [...guidesOn(snapped, others, 'x'), ...guidesOn(snapped, others, 'y')],
  };
}
