import type {
  CreateProjectUseCase,
  CreateSampleProjectUseCase,
  DeleteProjectUseCase,
  ListProjectsUseCase,
  OpenProjectUseCase,
  ProjectReadError,
  ProjectSummary,
  SaveProjectUseCase,
} from '@asit/application';
import type { Project } from '@asit/domain';
import { ViewModel } from '../core/view-model';

export type ProjectsErrorCode =
  'LOAD_FAILED' | 'NAME_REQUIRED' | 'SAVE_FAILED' | 'DELETE_FAILED' | ProjectReadError;

export interface ProjectsSnapshot {
  readonly status: 'loading' | 'ready' | 'error';
  /** Du plus récemment modifié au plus ancien. */
  readonly projects: readonly ProjectSummary[];
  /** Identifiants des projets listés dont l'entrée de stockage est illisible. */
  readonly unreadable: readonly string[];
  /** Identifiants des projets listés qui demandent une version plus récente d'ASIT. */
  readonly tooRecent: readonly string[];
  readonly errorCode?: ProjectsErrorCode;
}

export interface ProjectsDependencies {
  readonly listProjects: ListProjectsUseCase;
  readonly openProject: OpenProjectUseCase;
  readonly createProject: CreateProjectUseCase;
  readonly createSampleProject: CreateSampleProjectUseCase;
  readonly saveProject: SaveProjectUseCase;
  readonly deleteProject: DeleteProjectUseCase;
  /** Appelé avec le projet à ouvrir dans l'éditeur (créé ou relu). */
  readonly onOpen: (project: Project) => void;
}

/** Écran des projets : liste, création, renommage, suppression et ouverture (codes uniquement). */
export class ProjectsViewModel extends ViewModel<ProjectsSnapshot> {
  #loadRequest = 0;

  constructor(private readonly deps: ProjectsDependencies) {
    super({ status: 'loading', projects: [], unreadable: [], tooRecent: [] });
  }

  async load(): Promise<void> {
    const request = ++this.#loadRequest;
    const { projects, unreadable, tooRecent } = this.getSnapshot();
    this.setState({ status: 'loading', projects, unreadable, tooRecent });
    let next: ProjectsSnapshot;
    try {
      const listed = await this.deps.listProjects.execute();
      const opened = await Promise.all(
        listed.map((summary) => this.deps.openProject.execute(summary.id)),
      );
      const unreadable: string[] = [];
      const tooRecent: string[] = [];
      listed.forEach(({ id }, index) => {
        const result = opened[index];
        if (result?.ok) return;
        (result?.error === 'PROJECT_TOO_RECENT' ? tooRecent : unreadable).push(id);
      });
      next = { status: 'ready', projects: listed, unreadable, tooRecent };
      if (unreadable.length) next = { ...next, errorCode: 'PROJECT_CORRUPTED' };
      else if (tooRecent.length) next = { ...next, errorCode: 'PROJECT_TOO_RECENT' };
    } catch {
      next = {
        status: 'error',
        projects: [],
        unreadable: [],
        tooRecent: [],
        errorCode: 'LOAD_FAILED',
      };
    }
    // Une liste plus récente a pu être demandée entre-temps : seule la dernière est publiée.
    if (request === this.#loadRequest) this.setState(next);
  }

  async create({ name, author }: { name: string; author: string }): Promise<void> {
    const trimmed = name.trim();
    if (!trimmed) return this.#fail('NAME_REQUIRED');
    const project = this.deps.createProject.execute({ name: trimmed, author: author.trim() });
    let saved: Project;
    try {
      saved = await this.deps.saveProject.execute(project);
    } catch {
      return this.#fail('SAVE_FAILED');
    }
    this.deps.onOpen(saved);
    await this.load();
  }

  /** Crée un nouvel exemplaire du projet d'exemple, l'enregistre puis l'ouvre. */
  async createSample(): Promise<void> {
    let sample: Project;
    try {
      sample = await this.deps.createSampleProject.execute();
    } catch {
      return this.#fail('SAVE_FAILED');
    }
    this.deps.onOpen(sample);
    await this.load();
  }

  async rename(id: string, name: string): Promise<void> {
    const trimmed = name.trim();
    if (!trimmed) return this.#fail('NAME_REQUIRED');
    const opened = await this.deps.openProject.execute(id);
    if (!opened.ok) return this.#fail(opened.error);
    const project = opened.value;
    try {
      await this.deps.saveProject.execute({ ...project, meta: { ...project.meta, name: trimmed } });
    } catch {
      return this.#fail('SAVE_FAILED');
    }
    await this.load();
  }

  async remove(id: string): Promise<void> {
    try {
      await this.deps.deleteProject.execute(id);
    } catch {
      return this.#fail('DELETE_FAILED');
    }
    await this.load();
  }

  async open(id: string): Promise<void> {
    const opened = await this.deps.openProject.execute(id);
    if (!opened.ok) return this.#fail(opened.error);
    this.deps.onOpen(opened.value);
  }

  #fail(errorCode: ProjectsErrorCode): void {
    this.setState({ ...this.getSnapshot(), errorCode });
  }
}
