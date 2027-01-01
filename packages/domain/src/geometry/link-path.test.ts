import { describe, expect, it } from 'vitest';
import type { DiagramNode, Point } from '../schema/diagram';
import { ANCHOR_SIDES } from '../schema/vocabulary';
import { linkPath, orthogonalPath, waypointIndexAt } from './link-path';

const node = (id: string, x: number, y: number, more: Partial<DiagramNode> = {}): DiagramNode => ({
  id,
  type: 'server',
  label: id,
  position: { x, y },
  ...more,
});
const plain = { direction: 'none' } as const;

describe('linkPath', () => {
  it('part du milieu du bas et arrive au milieu du haut par défaut', () => {
    expect(linkPath(plain, node('a', 0, 0), node('b', 300, 200))).toEqual({
      path: 'M0 32L0 95Q0 100 5 100L295 100Q300 100 300 105L300 168',
      label: { x: 150, y: 100 },
      points: [
        { x: 0, y: 32 },
        { x: 0, y: 100 },
        { x: 300, y: 100 },
        { x: 300, y: 168 },
      ],
    });
  });

  it('est une ligne droite entre deux cartes alignées', () => {
    expect(linkPath(plain, node('a', 0, 0), node('b', 0, 200)).path).toBe('M0 32L0 168');
  });

  it('suit les points de connexion déplacés', () => {
    const from = node('a', 0, 0, { sourceAnchor: { side: 'right', offset: 0.25 } });
    const to = node('b', 400, 0, { targetAnchor: { side: 'left', offset: 0.75 } });
    const { points } = linkPath(plain, from, to);
    expect(points[0]).toEqual({ x: 96, y: -16 });
    expect(points.at(-1)).toEqual({ x: 304, y: 16 });
  });

  it('arrête le trait avant la carte du côté des flèches seulement', () => {
    const ends = (direction: 'none' | 'forward' | 'both') => {
      const { points } = linkPath({ direction }, node('a', 0, 0), node('b', 0, 200));
      return [points[0]?.y, points.at(-1)?.y];
    };
    expect(ends('none')).toEqual([32, 168]);
    expect(ends('forward')).toEqual([32, 160]);
    expect(ends('both')).toEqual([40, 160]);
  });
});

describe('orthogonalPath', () => {
  const offsets = [-300, -19, -8, 0, 8, 19, 300];
  const cases = ANCHOR_SIDES.flatMap((from) =>
    ANCHOR_SIDES.flatMap((to) =>
      offsets.flatMap((x) => offsets.map((y) => [from, to, x, y] as const)),
    ),
  );

  it('ne trace que des angles droits, même entre éléments proches ou superposés', () => {
    for (const [from, to, x, y] of cases) {
      const { path, points, label } = orthogonalPath(
        { x: 0, y: 0, side: from },
        { x, y, side: to },
      );
      const name = `${from} vers ${to} en ${x},${y}`;
      expect(points[0], name).toEqual({ x: 0, y: 0 });
      expect(points.at(-1), name).toEqual({ x, y });
      points.slice(1).forEach((point, index) => {
        const previous = points[index];
        expect(point.x === previous?.x || point.y === previous?.y, name).toBe(true);
      });
      expect(path, name).toMatch(/^M[-\d.LQ ]+$/);
      expect(Number.isFinite(label.x) && Number.isFinite(label.y), name).toBe(true);
    }
  });
});

describe('points de passage', () => {
  const from = node('a', 0, 0);
  const to = node('b', 0, 400);
  const bent = (...waypoints: Point[]) => linkPath({ ...plain, waypoints }, from, to);
  const passes = (points: readonly Point[], { x, y }: Point) =>
    points.slice(1).some((b, index) => {
      const a = points[index] ?? b;
      const within = (v: number, p: number, q: number) =>
        v >= Math.min(p, q) && v <= Math.max(p, q);
      return (
        (a.x === b.x && x === a.x && within(y, a.y, b.y)) ||
        (a.y === b.y && y === a.y && within(x, a.x, b.x))
      );
    });

  it('détourne le lien par le point, sans angle inutile', () => {
    const { points, label } = bent({ x: 160, y: 200 });
    expect(points).toEqual([
      { x: 0, y: 32 },
      { x: 0, y: 52 },
      { x: 160, y: 52 },
      { x: 160, y: 348 },
      { x: 0, y: 348 },
      { x: 0, y: 368 },
    ]);
    expect(label).toEqual({ x: 80, y: 52 });
  });

  it('passe par tous les points dans l’ordre, à angles droits, depuis chaque côté', () => {
    const waypoints = [
      { x: 160, y: 200 },
      { x: -208, y: 96 },
      { x: -208, y: 320 },
    ];
    for (const side of ANCHOR_SIDES) {
      for (const arrival of ANCHOR_SIDES) {
        const { points } = linkPath(
          { ...plain, waypoints },
          node('a', 0, 0, { sourceAnchor: { side, offset: 0.5 } }),
          node('b', 0, 400, { targetAnchor: { side: arrival, offset: 0.5 } }),
        );
        for (const waypoint of waypoints) expect(passes(points, waypoint)).toBe(true);
        points.slice(1).forEach((point, index) => {
          const previous = points[index];
          expect(point.x === previous?.x || point.y === previous?.y).toBe(true);
        });
      }
    }
  });

  it('garde le parcours automatique avec une liste vide', () => {
    expect(bent()).toEqual(linkPath(plain, from, to));
  });

  it('accepte un point confondu avec un autre ou avec une extrémité', () => {
    const { path } = bent({ x: 0, y: 32 }, { x: 160, y: 200 }, { x: 160, y: 200 });
    expect(path).not.toMatch(/NaN|Infinity/);
  });

  it('un point posé au milieu du parcours automatique ne le change pas', () => {
    for (const side of ANCHOR_SIDES) {
      for (const arrival of ANCHOR_SIDES) {
        for (const position of [
          { x: 400, y: 300 },
          { x: -400, y: 300 },
          { x: 400, y: -300 },
          { x: 0, y: 400 },
        ]) {
          const start = node('a', 0, 0, { sourceAnchor: { side, offset: 0.5 } });
          const end = node('b', position.x, position.y, {
            targetAnchor: { side: arrival, offset: 0.5 },
          });
          const automatic = linkPath(plain, start, end);
          const held = linkPath({ ...plain, waypoints: [automatic.label] }, start, end);
          expect({ side, arrival, position, path: held.path }).toEqual({
            side,
            arrival,
            position,
            path: automatic.path,
          });
        }
      }
    }
  });

  it('insère un nouveau point entre les points voisins du tronçon saisi', () => {
    const waypoints = [
      { x: 160, y: 120 },
      { x: 160, y: 280 },
    ];
    const at = (point: Point) => waypointIndexAt({ ...plain, waypoints }, from, to, point);
    expect(at({ x: 80, y: 52 })).toBe(0);
    expect(at({ x: 162, y: 200 })).toBe(1);
    expect(at({ x: 80, y: 348 })).toBe(2);
    expect(waypointIndexAt(plain, from, to, { x: 0, y: 200 })).toBe(0);
  });
});
