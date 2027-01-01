import type { DiagramLink, DiagramNode, NodeAnchor, Point } from '../schema/diagram';
import type { AnchorSide } from '../schema/vocabulary';
import { anchorOf, anchorPoint, NODE_SIZE } from './node-geometry';

/** Distance parcourue tout droit en quittant une carte, avant le premier angle. */
const STUB = 20;
const CORNER_RADIUS = 5;
/** Une flèche s'arrête avant la carte : dans l'éditeur, le point de connexion la cacherait. */
const ARROW_GAP = 8;

const DIRECTIONS: Readonly<Record<AnchorSide, Point>> = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

type Axis = 'x' | 'y';

/** Extrémité d'un tracé : un point et le côté de la carte dont il sort. */
export interface PathEnd extends Point {
  readonly side: AnchorSide;
}

export interface LinkPath {
  /** Attribut `d` d'un `<path>` SVG, arrondi au centième : identique dans l'éditeur et dans l'export. */
  readonly path: string;
  /** Centre de l'étiquette. */
  readonly label: Point;
  /** Sommets du tracé, extrémités comprises. */
  readonly points: readonly Point[];
}

const along = ({ x, y }: Point, direction: Point, distance: number): Point => ({
  x: x + direction.x * distance,
  y: y + direction.y * distance,
});
const centerOf = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const other = (axis: Axis): Axis => (axis === 'x' ? 'y' : 'x');

/** Sommets intermédiaires et centre de l'étiquette. Mêmes règles que `getSmoothStepPath` de React Flow (MIT). */
function route(source: PathEnd, target: PathEnd): { points: Point[]; label: Point } {
  const leaving = DIRECTIONS[source.side];
  const arriving = DIRECTIONS[target.side];
  let start = along(source, leaving, STUB);
  let finish = along(target, arriving, STUB);
  const axis: Axis = leaving.x === 0 ? 'y' : 'x';
  const cross = other(axis);
  const forward = start[axis] < finish[axis] ? 1 : -1;
  const isForward = leaving[axis] === forward;

  // Côtés opposés : deux angles de part et d'autre du milieu.
  if (leaving[axis] * arriving[axis] === -1) {
    const label = centerOf(start, finish);
    const split = isForward ? axis : cross;
    const points = [
      { ...start, [split]: label[split] },
      { ...finish, [split]: label[split] },
    ];
    return { points: [source, start, ...points, finish, target], label };
  }

  // Autres cas : un seul angle, au croisement des deux départs.
  const turnAtFinish = { ...start, [axis]: finish[axis] };
  const turnAtStart = { ...finish, [axis]: start[axis] };
  let corner: Point;
  if (source.side === target.side) {
    corner = isForward ? turnAtFinish : turnAtStart;
    const gap = Math.abs(source[axis] - target[axis]);
    if (gap <= STUB) {
      // Extrémités presque au même niveau : l'une des deux part moins loin, pour éviter un retour sur soi.
      const shorter = -leaving[axis] * Math.min(STUB - 1, STUB - gap);
      if (isForward) start = { ...start, [axis]: start[axis] + shorter };
      else finish = { ...finish, [axis]: finish[axis] + shorter };
    }
  } else {
    const sameWay = leaving[axis] === arriving[cross];
    const beyond = sameWay ? start[cross] < finish[cross] : start[cross] > finish[cross];
    const before = sameWay ? start[cross] > finish[cross] : start[cross] < finish[cross];
    const flipped = leaving[axis] === 1 ? beyond : before;
    corner = isForward && !flipped ? turnAtFinish : turnAtStart;
  }
  const reach = (on: Axis) =>
    Math.max(Math.abs(start[on] - corner[on]), Math.abs(finish[on] - corner[on]));
  const middle = centerOf(start, finish);
  const label =
    reach('x') >= reach('y') ? { x: middle.x, y: corner.y } : { x: corner.x, y: middle.y };
  return { points: [source, start, corner, finish, target], label };
}

const num = (value: number) => Math.round(value * 100) / 100;
const pair = ({ x, y }: Point) => `${num(x)} ${num(y)}`;

const isAligned = (a: Point, b: Point, c: Point) =>
  (a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y);

/** Retire les sommets inutiles : doublons et points au milieu d'une ligne droite. */
const simplify = (points: readonly Point[]): Point[] => {
  const kept: Point[] = [];
  points.forEach((point, index) => {
    const previous = kept.at(-1);
    const next = points[index + 1];
    const isBetween =
      previous &&
      next &&
      isAligned(previous, point, next) &&
      distance(previous, point) + distance(point, next) === distance(previous, next);
    if (!isBetween) kept.push({ x: point.x, y: point.y });
  });
  return kept;
};

/** Point situé à `length` de `from` en direction de `to`. */
const towards = (from: Point, to: Point, length: number): Point => {
  const total = distance(from, to);
  return total === 0
    ? from
    : along(from, { x: (to.x - from.x) / total, y: (to.y - from.y) / total }, length);
};

/** Tracé à angles droits arrondis entre deux extrémités. */
export function orthogonalPath(source: PathEnd, target: PathEnd): LinkPath {
  const { points: vertices, label } = route(source, target);
  const points = simplify(vertices);
  const commands = points.map((point, index) => {
    const previous = points[index - 1];
    const next = points[index + 1];
    if (!previous) return `M${pair(point)}`;
    if (!next || isAligned(previous, point, next)) return `L${pair(point)}`;
    const radius = Math.min(
      distance(previous, point) / 2,
      distance(point, next) / 2,
      CORNER_RADIUS,
    );
    return `L${pair(towards(point, previous, radius))}Q${pair(point)} ${pair(towards(point, next, radius))}`;
  });
  return {
    path: commands.join(''),
    label: { x: num(label.x), y: num(label.y) },
    points,
  };
}

const endOn = (node: DiagramNode, anchor: NodeAnchor, hasArrow: boolean): PathEnd => {
  const { x, y } = anchorPoint(anchor);
  const border = {
    x: node.position.x - NODE_SIZE.width / 2 + x,
    y: node.position.y - NODE_SIZE.height / 2 + y,
  };
  return { ...along(border, DIRECTIONS[anchor.side], hasArrow ? ARROW_GAP : 0), side: anchor.side };
};

/** Tracé d'un lien entre ses deux cartes, d'après leurs points de connexion. Seule source du tracé (DEC-0065). */
export const linkPath = (
  { direction }: Pick<DiagramLink, 'direction'>,
  from: DiagramNode,
  to: DiagramNode,
): LinkPath =>
  orthogonalPath(
    endOn(from, anchorOf(from, 'source'), direction === 'both'),
    endOn(to, anchorOf(to, 'target'), direction !== 'none'),
  );
