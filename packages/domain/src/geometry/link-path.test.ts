import { describe, expect, it } from 'vitest';
import type { DiagramNode } from '../schema/diagram';
import { ANCHOR_SIDES } from '../schema/vocabulary';
import { linkPath, orthogonalPath } from './link-path';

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
