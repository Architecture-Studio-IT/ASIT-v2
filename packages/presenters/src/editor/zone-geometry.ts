import type { DiagramNode, Point, Rect, Zone } from '@asit/domain';

const area = ({ rect }: Zone) => rect.width * rect.height;
const smallestFirst = (a: Zone, b: Zone) => area(a) - area(b);
const contains = (rect: Rect, point: Point) =>
  rect.x <= point.x &&
  point.x <= rect.x + rect.width &&
  rect.y <= point.y &&
  point.y <= rect.y + rect.height;

/** La position absolue est le centre du nœud, indépendamment de son rendu. */
export function zonesContaining(node: DiagramNode, zones: readonly Zone[]): string[] {
  return zones
    .filter((zone) => contains(zone.rect, node.position))
    .sort(smallestFirst)
    .map((zone) => zone.id);
}

export function withZoneParents(zones: readonly Zone[]): Zone[] {
  const ordered = zones.toSorted(smallestFirst);
  return zones.map((zone) => {
    const { rect } = zone;
    const opposite = { x: rect.x + rect.width, y: rect.y + rect.height };
    // Une surface strictement supérieure exclut les cycles entre rectangles identiques.
    const parent = ordered.find(
      (candidate) =>
        area(candidate) > area(zone) &&
        contains(candidate.rect, rect) &&
        contains(candidate.rect, opposite),
    );
    if (parent?.id === zone.parentId) return zone;
    const updated = { ...zone };
    if (parent) updated.parentId = parent.id;
    else delete updated.parentId;
    return updated;
  });
}
