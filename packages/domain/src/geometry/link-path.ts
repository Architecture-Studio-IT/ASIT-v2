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

interface Vertex extends Point {
  /** Rang du prochain point de passage quand on arrive à ce sommet. */
  readonly leg: number;
}

interface Candidate {
  readonly cost: number;
  readonly heading: Point;
  readonly vertices: readonly Vertex[];
}

const headingTo = (from: Point, to: Point): Point => ({
  x: Math.sign(to.x - from.x),
  y: Math.sign(to.y - from.y),
});
const opposite = ({ x, y }: Point): Point => ({ x: -x, y: -y });

/** Coût d'un changement de direction : un demi-tour est presque interdit. */
const turnCost = (from: Point, to: Point) => {
  const dot = from.x * to.x + from.y * to.y;
  return dot > 0 ? 0 : dot < 0 ? 10 : 1;
};

/**
 * Sommets d'un tracé à angles droits passant par chaque point dans l'ordre : le moins d'angles possible, sans demi-tour si
 * on peut l'éviter, et de préférence sans tourner sur un point de passage.
 */
function routeThrough(
  source: PathEnd,
  target: PathEnd,
  waypoints: readonly Point[],
): readonly Vertex[] {
  const leaving = DIRECTIONS[source.side];
  const arriving = opposite(DIRECTIONS[target.side]);
  const start = along(source, leaving, STUB);
  const finish = along(target, DIRECTIONS[target.side], STUB);
  let candidates: readonly Candidate[] = [
    { cost: 0, heading: leaving, vertices: [source, start].map((point) => ({ ...point, leg: 0 })) },
  ];
  [...waypoints, finish].forEach((stop, leg) => {
    // Une seule candidate par direction d'arrivée : la meilleure.
    const best = new Map<string, Candidate>();
    for (const { cost, heading, vertices } of candidates) {
      const from = vertices.at(-1) ?? start;
      const routes: Point[][] =
        from.x === stop.x || from.y === stop.y
          ? [[stop]]
          : [
              [{ x: stop.x, y: from.y }, stop],
              [{ x: from.x, y: stop.y }, stop],
            ];
      for (const points of routes) {
        const next: { cost: number; heading: Point; vertices: Vertex[] } = {
          cost,
          heading,
          vertices: [...vertices],
        };
        points.forEach((point, index) => {
          const previous = next.vertices.at(-1) ?? from;
          next.vertices.push({ x: point.x, y: point.y, leg });
          if (previous.x === point.x && previous.y === point.y) return;
          const direction = headingTo(previous, point);
          const turn = turnCost(next.heading, direction);
          next.cost += turn + (turn > 0 && index === 0 && leg > 0 ? 0.5 : 0);
          next.heading = direction;
        });
        const key = `${next.heading.x},${next.heading.y}`;
        const known = best.get(key);
        if (!known || next.cost < known.cost) best.set(key, next);
      }
    }
    candidates = [...best.values()];
  });
  const total = ({ cost, heading }: Candidate) => cost + turnCost(heading, arriving);
  const chosen = candidates.reduce((best, item) => (total(item) < total(best) ? item : best));
  return [...chosen.vertices, { x: target.x, y: target.y, leg: waypoints.length }];
}

/** Milieu du plus long segment droit : l'étiquette ne se pose jamais sur un point de passage. */
function middleOfLongest(vertices: readonly Point[]): Point {
  let longest = 0;
  let middle: Point = vertices[0] ?? { x: 0, y: 0 };
  vertices.slice(1).forEach((to, index) => {
    const from = vertices[index] ?? to;
    if (distance(from, to) <= longest) return;
    longest = distance(from, to);
    middle = centerOf(from, to);
  });
  return middle;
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

/** Tracé à angles droits arrondis entre deux extrémités, par les points de passage donnés. */
export function orthogonalPath(
  source: PathEnd,
  target: PathEnd,
  waypoints: readonly Point[] = [],
): LinkPath {
  const bent = waypoints.length > 0 ? routeThrough(source, target, waypoints) : undefined;
  const { points: vertices, label } = bent
    ? { points: bent, label: middleOfLongest(bent) }
    : route(source, target);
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

type Route = Pick<DiagramLink, 'direction' | 'waypoints'>;

const endsOf = ({ direction }: Route, from: DiagramNode, to: DiagramNode): [PathEnd, PathEnd] => [
  endOn(from, anchorOf(from, 'source'), direction === 'both'),
  endOn(to, anchorOf(to, 'target'), direction !== 'none'),
];

/** Tracé d'un lien entre ses deux cartes, d'après leurs points de connexion. Seule source du tracé (DEC-0065). */
export const linkPath = (link: Route, from: DiagramNode, to: DiagramNode): LinkPath =>
  orthogonalPath(...endsOf(link, from, to), link.waypoints);

const distanceToSegment = (point: Point, a: Point, b: Point): number => {
  const length = distance(a, b);
  const ratio =
    length === 0
      ? 0
      : ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / (length * length);
  const clamped = Math.min(1, Math.max(0, ratio));
  return distance(point, { x: a.x + (b.x - a.x) * clamped, y: a.y + (b.y - a.y) * clamped });
};

/** Rang auquel insérer un nouveau point de passage quand on saisit le tracé près de `point`. */
export function waypointIndexAt(
  link: Route,
  from: DiagramNode,
  to: DiagramNode,
  point: Point,
): number {
  const { waypoints = [] } = link;
  if (waypoints.length === 0) return 0;
  const vertices = routeThrough(...endsOf(link, from, to), waypoints);
  let nearest = Infinity;
  let index = 0;
  vertices.slice(1).forEach((vertex, position) => {
    const gap = distanceToSegment(point, vertices[position] ?? vertex, vertex);
    if (gap >= nearest) return;
    nearest = gap;
    index = vertex.leg;
  });
  return index;
}
