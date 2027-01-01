import {
  CreateProjectUseCase,
  CreateSampleProjectUseCase,
  DeleteProjectUseCase,
  ExportDiagramUseCase,
  ListProjectsUseCase,
  OpenProjectUseCase,
  SaveProjectUseCase,
  type Clock,
  type FileSaver,
  type IdGenerator,
  type LayoutEngine,
  type PngRasterizer,
  type ProjectRepository,
  type SvgRenderer,
} from '@asit/application';
import type { Project } from '@asit/domain';
import type { Scheduler } from '../core/scheduler';
import { EditorClipboard } from '../editor/editor-clipboard';
import { EditorViewModel } from '../editor/editor.view-model';
import { ProjectsViewModel } from '../projects/projects.view-model';
import { ViewModel } from '../core/view-model';

export type AppPlatform = 'web' | 'desktop';
export type AppScreen = 'projects' | 'editor';

export interface AppSnapshot {
  readonly platform: AppPlatform;
  readonly screen: AppScreen;
  readonly projectId: string | null;
  readonly editor?: EditorViewModel;
}

export interface AppDependencies {
  readonly platform: AppPlatform;
  readonly ids: IdGenerator;
  readonly clock: Clock;
  readonly repository: ProjectRepository;
  /** Planifie l'enregistrement automatique de l'éditeur. */
  readonly scheduler: Scheduler;
  readonly svgRenderer: SvgRenderer;
  readonly pngRasterizer: PngRasterizer;
  readonly fileSaver: FileSaver;
  /** Disposition automatique du schéma, à la demande de l'éditeur. */
  readonly layoutEngine: LayoutEngine;
}

/** Coquille de l'application : quel écran est affiché (codes uniquement, jamais de texte). */
export class AppViewModel extends ViewModel<AppSnapshot> {
  readonly projects: ProjectsViewModel;
  readonly #saveProject: SaveProjectUseCase;
  readonly #exportDiagram: ExportDiagramUseCase;
  readonly #clipboard = new EditorClipboard();

  constructor(private readonly deps: AppDependencies) {
    super({ platform: deps.platform, screen: 'projects', projectId: null });
    const { repository, ids, clock } = deps;
    this.#saveProject = new SaveProjectUseCase(repository, clock);
    this.#exportDiagram = new ExportDiagramUseCase(
      deps.svgRenderer,
      deps.pngRasterizer,
      deps.fileSaver,
    );
    this.projects = new ProjectsViewModel({
      listProjects: new ListProjectsUseCase(repository),
      openProject: new OpenProjectUseCase(repository),
      createProject: new CreateProjectUseCase(ids, clock),
      createSampleProject: new CreateSampleProjectUseCase(ids, clock, repository),
      saveProject: this.#saveProject,
      deleteProject: new DeleteProjectUseCase(repository),
      onOpen: (project) => this.openEditor(project),
    });
  }

  openEditor(project: Project): void {
    const current = this.getSnapshot();
    if (current.screen === 'editor' && current.projectId === project.id) return;
    const editor = new EditorViewModel({
      project,
      ids: this.deps.ids,
      saveProject: this.#saveProject,
      exportDiagram: this.#exportDiagram,
      layoutEngine: this.deps.layoutEngine,
      scheduler: this.deps.scheduler,
      clipboard: this.#clipboard,
    });
    this.setState({ platform: current.platform, screen: 'editor', projectId: project.id, editor });
  }

  /** Revient aux projets : enregistre ce qui ne l'est pas encore, puis recharge la liste. */
  async closeEditor(): Promise<void> {
    const current = this.getSnapshot();
    if (current.screen === 'projects') return;
    this.setState({ platform: current.platform, screen: 'projects', projectId: null });
    await current.editor?.save();
    await this.projects.load();
  }
}
