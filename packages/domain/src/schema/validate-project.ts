import { err, ok, type Result } from '../result';
import type { Diagram, Zone } from './diagram';
import type { Project } from './project';
import { nodeTypesOf, zoneKindsOf, type DiagramView } from './vocabulary';

export type DiagramErrorCode =
  | 'DUPLICATE_ID'
  | 'LINK_DANGLING_ENDPOINT'
  | 'NODE_TYPE_NOT_IN_VIEW'
  | 'ZONE_KIND_NOT_IN_VIEW'
  | 'ZONE_PARENT_UNKNOWN'
  | 'ZONE_CYCLE';

export type ProjectErrorCode = DiagramErrorCode | 'HOSTING_INVALID';

/** `id` désigne l'élément fautif (nœud, lien ou zone) dans le schéma `view`. */
export type ProjectError =
  | { readonly code: DiagramErrorCode; readonly view: DiagramView; readonly id: string }
  | { readonly code: 'HOSTING_INVALID'; readonly applicationId: string; readonly serverId: string };

const duplicateIds = (diagram: Diagram): string[] => {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const { id } of [...diagram.nodes, ...diagram.links, ...diagram.zones]) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  return [...duplicates];
};

/** Vrai si la chaîne des parents de `zone` revient à elle-même. */
const isInCycle = (zone: Zone, parentOf: ReadonlyMap<string, string | undefined>): boolean => {
  const visited = new Set<string>();
  let current = zone.parentId;
  while (current !== undefined && !visited.has(current)) {
    if (current === zone.id) return true;
    visited.add(current);
    current = parentOf.get(current);
  }
  return false;
};

const diagramErrors = (diagram: Diagram, view: DiagramView): ProjectError[] => {
  const errors: ProjectError[] = [];
  const report = (code: DiagramErrorCode, id: string) => errors.push({ code, view, id });

  for (const id of duplicateIds(diagram)) report('DUPLICATE_ID', id);

  const allowedTypes = nodeTypesOf(view);
  for (const node of diagram.nodes) {
    if (!allowedTypes.includes(node.type)) report('NODE_TYPE_NOT_IN_VIEW', node.id);
  }

  const nodeIds = new Set(diagram.nodes.map((node) => node.id));
  for (const link of diagram.links) {
    if (!nodeIds.has(link.from) || !nodeIds.has(link.to)) {
      report('LINK_DANGLING_ENDPOINT', link.id);
    }
  }

  const allowedKinds = zoneKindsOf(view);
  const parentOf = new Map(diagram.zones.map((zone) => [zone.id, zone.parentId]));
  for (const zone of diagram.zones) {
    if (!allowedKinds.includes(zone.kind)) report('ZONE_KIND_NOT_IN_VIEW', zone.id);
    if (zone.parentId !== undefined && !parentOf.has(zone.parentId)) {
      report('ZONE_PARENT_UNKNOWN', zone.id);
    } else if (isInCycle(zone, parentOf)) {
      report('ZONE_CYCLE', zone.id);
    }
  }

  return errors;
};

const hostingErrors = (project: Project): ProjectError[] => {
  const isApplication = (id: string) =>
    project.functional.nodes.some((node) => node.id === id && node.type === 'application');
  const isServer = (id: string) =>
    project.network.nodes.some((node) => node.id === id && node.type === 'server');

  return project.hosting
    .filter(({ applicationId, serverId }) => !isApplication(applicationId) || !isServer(serverId))
    .map(({ applicationId, serverId }) => ({ code: 'HOSTING_INVALID', applicationId, serverId }));
};

/** Vérifie la cohérence d'un projet ; en cas de succès, rend le même objet. */
export const validateProject = (project: Project): Result<Project, ProjectError[]> => {
  const errors = [
    ...diagramErrors(project.network, 'network'),
    ...diagramErrors(project.functional, 'functional'),
    ...hostingErrors(project),
  ];
  return errors.length === 0 ? ok(project) : err(errors);
};
