import type { DiagramView, Project, Result } from '@asit/domain';

export interface ProjectSummary {
  readonly id: string;
  readonly name: string;
  readonly updatedAt: string;
}

export interface ProjectRepository {
  list(): Promise<ProjectSummary[]>;
  get(id: string): Promise<Result<Project, 'NOT_FOUND' | 'PROJECT_CORRUPTED'>>;
  save(project: Project, updatedAt: string): Promise<void>;
  delete(id: string): Promise<void>;
}

/** Stockage clé/valeur local (localStorage côté web et desktop). */
export interface KeyValueStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
}

/** Horloge injectée : le domaine et les cas d'usage n'appellent jamais `Date.now()`. */
export interface Clock {
  now(): Date;
}

/** Générateur d'identifiants injecté : jamais de `Math.random()` dans le cœur. */
export interface IdGenerator {
  next(): string;
}

/** Rend une vue du projet en document SVG autonome (cartouche et légende inclus), depuis le modèle seul. */
export interface SvgRenderer {
  render(project: Project, view: DiagramView): string;
}
