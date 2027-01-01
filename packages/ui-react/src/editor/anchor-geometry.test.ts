import { anchorPoint, NODE_SIZE } from '@asit/presenters';
import { describe, expect, it } from 'vitest';
import { anchorNear } from './anchor-geometry';

const near = (x: number, y: number) => anchorNear({ x, y }, NODE_SIZE, 24, 16);

describe('anchorNear', () => {
  it.each([
    ['haut', 100, -3, { side: 'top', offset: 0.5 }],
    ['droite', 200, 30, { side: 'right', offset: 0.5 }],
    ['bas', 40, 60, { side: 'bottom', offset: 48 / 192 }],
    ['gauche', 2, 20, { side: 'left', offset: 0.25 }],
  ] as const)(
    'projette un point proche du côté %s sur ce côté, calé sur la grille',
    (_, x, y, anchor) => {
      expect(near(x, y)).toEqual(anchor);
    },
  );

  it('écarte l’ancrage des coins d’un pas de grille', () => {
    expect(near(-2, 4)).toEqual({ side: 'left', offset: 0.25 });
    expect(near(188, 66)).toEqual({ side: 'bottom', offset: 176 / 192 });
  });

  it('ignore un point au-delà de la marge autour du nœud', () => {
    expect(near(-25, 30)).toBeUndefined();
    expect(near(100, 64 + 25)).toBeUndefined();
  });

  it('retrouve l’ancrage à partir de sa propre position', () => {
    const anchor = { side: 'right', offset: 0.75 } as const;
    const { x, y } = anchorPoint(anchor);
    expect(near(x, y)).toEqual(anchor);
  });
});
