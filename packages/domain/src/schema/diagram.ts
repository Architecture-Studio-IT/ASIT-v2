import type {
  AnchorSide,
  DiagramView,
  LinkDirection,
  LinkStyle,
  NodeType,
  ZoneKind,
} from './vocabulary';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Point de connexion sur le contour d'un nœud : `offset` va de 0 (début du côté) à 1 (fin). */
export interface NodeAnchor {
  readonly side: AnchorSide;
  readonly offset: number;
}

export type AnchorEnd = 'source' | 'target';

/** Nœud en coordonnées absolues : sa zone se déduit de la géométrie, elle n'est pas stockée. */
export interface DiagramNode {
  readonly id: string;
  readonly type: NodeType;
  readonly label: string;
  readonly position: Point;
  readonly ip?: string;
  readonly model?: string;
  readonly technology?: string;
  readonly notes?: string;
  /** Départ des liens ; absent : milieu du bas. */
  readonly sourceAnchor?: NodeAnchor;
  /** Arrivée des liens ; absent : milieu du haut. */
  readonly targetAnchor?: NodeAnchor;
}

export interface DiagramLink {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly protocol?: string;
  readonly port?: number;
  readonly bandwidth?: string;
  readonly direction: LinkDirection;
  readonly style: LinkStyle;
  /** Points par lesquels passe le lien, dans l'ordre, du départ à l'arrivée ; absent : parcours automatique. */
  readonly waypoints?: readonly Point[];
}

export interface Zone {
  readonly id: string;
  readonly kind: ZoneKind;
  readonly label: string;
  readonly rect: Rect;
  readonly parentId?: string;
  readonly cidr?: string;
  readonly vlanId?: number;
}

export interface Diagram {
  readonly view: DiagramView;
  readonly nodes: readonly DiagramNode[];
  readonly links: readonly DiagramLink[];
  readonly zones: readonly Zone[];
}

export const createEmptyDiagram = (view: DiagramView): Diagram => ({
  view,
  nodes: [],
  links: [],
  zones: [],
});
