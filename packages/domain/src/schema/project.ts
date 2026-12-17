import { createEmptyDiagram, type Diagram } from './diagram';

export const CURRENT_SCHEMA_VERSION = 1;

export interface ProjectMeta {
  readonly name: string;
  readonly title: string;
  readonly version: string;
  /** Date `AAAA-MM-JJ` fournie par l'appelant. */
  readonly date: string;
  readonly author: string;
}

/** Lien « héberge » : un serveur du schéma réseau héberge une application du schéma fonctionnel. */
export interface Hosting {
  readonly applicationId: string;
  readonly serverId: string;
}

export interface Project {
  readonly schemaVersion: typeof CURRENT_SCHEMA_VERSION;
  readonly id: string;
  readonly meta: ProjectMeta;
  readonly network: Diagram;
  readonly functional: Diagram;
  readonly hosting: readonly Hosting[];
}

export interface NewProjectInput {
  readonly id: string;
  readonly name: string;
  readonly author: string;
  readonly date: string;
}

export const INITIAL_PROJECT_VERSION = '1.0';

/** Projet vide ; le titre reprend le nom, l'identifiant et la date viennent de l'appelant. */
export const createEmptyProject = ({ id, name, author, date }: NewProjectInput): Project => ({
  schemaVersion: CURRENT_SCHEMA_VERSION,
  id,
  meta: { name, title: name, version: INITIAL_PROJECT_VERSION, date, author },
  network: createEmptyDiagram('network'),
  functional: createEmptyDiagram('functional'),
  hosting: [],
});
