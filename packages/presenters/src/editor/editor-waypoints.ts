import type { DiagramLink, DiagramNode, Point } from '@asit/domain';
import type { Moves } from './editor-arrange';

/** Le lien avec ces points de passage ; sans point, le champ est retiré et le parcours redevient automatique. */
export function withWaypoints(link: DiagramLink, waypoints: readonly Point[]): DiagramLink {
  if (waypoints.length > 0) return { ...link, waypoints };
  const automatic = { ...link };
  delete automatic.waypoints;
  return automatic;
}

/**
 * Liens après un déplacement de nœuds. Les points de passage suivent quand les deux extrémités se déplacent du même
 * décalage ; sinon ils restent en place. Un lien inchangé est rendu tel quel.
 */
export function linksAfterMove(
  links: readonly DiagramLink[],
  nodes: readonly DiagramNode[],
  moves: Moves,
): readonly DiagramLink[] {
  const shifts = new Map(
    nodes.flatMap(({ id, position }) => {
      const to = moves[id];
      return to ? [[id, { x: to.x - position.x, y: to.y - position.y }] as const] : [];
    }),
  );
  return links.map((link) => {
    const by = shifts.get(link.from);
    const other = shifts.get(link.to);
    if (!link.waypoints || !by || !other || by.x !== other.x || by.y !== other.y) return link;
    return withWaypoints(
      link,
      link.waypoints.map(({ x, y }) => ({ x: x + by.x, y: y + by.y })),
    );
  });
}
