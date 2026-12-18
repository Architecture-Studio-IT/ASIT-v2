import { Position, type XYPosition } from '@xyflow/react';
import type { DiagramNode } from './node-card';

export type NodeAnchor = NonNullable<DiagramNode['sourceAnchor']>;
type Size = { readonly width: number; readonly height: number };

/** Sans ancrage enregistré, les liens arrivent au milieu du haut et partent du milieu du bas. */
export const defaultAnchors = {
  source: { side: 'bottom', offset: 0.5 },
  target: { side: 'top', offset: 0.5 },
} as const satisfies Record<'source' | 'target', NodeAnchor>;

export const handlePositions = {
  top: Position.Top,
  right: Position.Right,
  bottom: Position.Bottom,
  left: Position.Left,
} as const satisfies Record<NodeAnchor['side'], Position>;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const isHorizontal = (side: NodeAnchor['side']) => side === 'top' || side === 'bottom';

/** Position de l'ancrage, l'origine étant le coin supérieur gauche du nœud. */
export function anchorPoint({ side, offset }: NodeAnchor, { width, height }: Size): XYPosition {
  if (side === 'top') return { x: offset * width, y: 0 };
  if (side === 'bottom') return { x: offset * width, y: height };
  if (side === 'left') return { x: 0, y: offset * height };
  return { x: width, y: offset * height };
}

/**
 * Ancrage du contour le plus proche de `point` (même origine que `anchorPoint`), calé sur la grille
 * et écarté des coins d'un pas ; `undefined` quand le point est à plus de `margin` du nœud.
 */
export function anchorNear(
  { x, y }: XYPosition,
  { width, height }: Size,
  margin: number,
  grid: number,
): NodeAnchor | undefined {
  if (x < -margin || y < -margin || x > width + margin || y > height + margin) return undefined;
  const distances: [NodeAnchor['side'], number][] = [
    ['top', Math.abs(y)],
    ['right', Math.abs(width - x)],
    ['bottom', Math.abs(height - y)],
    ['left', Math.abs(x)],
  ];
  const [side] = distances.reduce((best, item) => (item[1] < best[1] ? item : best));
  const length = isHorizontal(side) ? width : height;
  const along = clamp(Math.round((isHorizontal(side) ? x : y) / grid) * grid, grid, length - grid);
  return { side, offset: along / length };
}
