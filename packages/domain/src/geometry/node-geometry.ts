import type { AnchorEnd, DiagramNode, NodeAnchor, Point } from '../schema/diagram';

/** Taille d'une carte, autour de son centre (`position`, DEC-0050) : éditeur, export et disposition automatique. */
export const NODE_SIZE = { width: 192, height: 64 } as const;

/** Sans ancrage enregistré, les liens arrivent au milieu du haut et partent du milieu du bas. */
export const DEFAULT_ANCHORS = {
  source: { side: 'bottom', offset: 0.5 },
  target: { side: 'top', offset: 0.5 },
} as const satisfies Record<AnchorEnd, NodeAnchor>;

/** Point du contour d'une carte, l'origine étant son coin supérieur gauche. */
export function anchorPoint({ side, offset }: NodeAnchor): Point {
  const { width, height } = NODE_SIZE;
  if (side === 'top') return { x: offset * width, y: 0 };
  if (side === 'bottom') return { x: offset * width, y: height };
  if (side === 'left') return { x: 0, y: offset * height };
  return { x: width, y: offset * height };
}

export const anchorOf = (node: DiagramNode, end: AnchorEnd): NodeAnchor =>
  (end === 'source' ? node.sourceAnchor : node.targetAnchor) ?? DEFAULT_ANCHORS[end];
