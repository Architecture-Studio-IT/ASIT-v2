import type { Diagram, DiagramView, Point, Project, Rect, Result } from '@asit/domain';

export interface ProjectSummary {
  readonly id: string;
  readonly name: string;
  readonly updatedAt: string;
}

/** `PROJECT_TOO_RECENT` : enregistré par une version plus récente d'ASIT, intact mais illisible ici. */
export type ProjectReadError = 'NOT_FOUND' | 'PROJECT_CORRUPTED' | 'PROJECT_TOO_RECENT';

export interface ProjectRepository {
  list(): Promise<ProjectSummary[]>;
  get(id: string): Promise<Result<Project, ProjectReadError>>;
  /** Rejette si l'entrée existante vient d'une version plus récente d'ASIT : elle n'est jamais écrasée. */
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

/** Convertit un document SVG en image PNG, agrandie d'un facteur `scale`. */
export interface PngRasterizer {
  toPng(svg: string, scale: number): Promise<Result<Uint8Array, 'RASTER_FAILED'>>;
}

/** Écrit un fichier pour l'utilisateur (téléchargement côté navigateur). */
export interface FileSaver {
  save(
    fileName: string,
    mimeType: string,
    data: string | Uint8Array,
  ): Promise<Result<void, 'SAVE_FAILED'>>;
}

/** Nouvelle géométrie d'un schéma : centre de chaque nœud et rectangle de chaque zone, par identifiant. */
export interface LayoutResult {
  readonly positions: Readonly<Record<string, Point>>;
  readonly zoneRects: Readonly<Record<string, Rect>>;
}

/** Calcule une disposition lisible d'un schéma, à la demande ; chaque nœud reste dans sa zone. */
export interface LayoutEngine {
  layout(diagram: Diagram): Promise<Result<LayoutResult, 'LAYOUT_FAILED'>>;
}
