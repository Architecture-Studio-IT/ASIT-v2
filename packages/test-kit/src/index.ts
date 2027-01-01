import {
  ExportDiagramUseCase,
  type Clock,
  type FileSaver,
  type IdGenerator,
  type KeyValueStore,
  type LayoutEngine,
  type LayoutResult,
  type PngRasterizer,
  type ProjectReadError,
  type ProjectRepository,
  type ProjectSummary,
  type SvgRenderer,
} from '@asit/application';
import { err, ok, type Diagram, type DiagramView, type Project, type Result } from '@asit/domain';

export class InMemoryKeyValueStore implements KeyValueStore {
  readonly data = new Map<string, string>();

  constructor(initial: Record<string, string> = {}) {
    for (const [key, value] of Object.entries(initial)) this.data.set(key, value);
  }

  get(key: string): Promise<string | null> {
    return Promise.resolve(this.data.get(key) ?? null);
  }

  set(key: string, value: string): Promise<void> {
    this.data.set(key, value);
    return Promise.resolve();
  }
}

export class FixedClock implements Clock {
  constructor(private current: Date) {}

  now(): Date {
    return this.current;
  }

  advance(milliseconds: number): void {
    this.current = new Date(this.current.getTime() + milliseconds);
  }
}

export class SequentialIds implements IdGenerator {
  #counter = 0;

  constructor(private readonly prefix = 'id') {}

  next(): string {
    this.#counter += 1;
    return `${this.prefix}-${this.#counter}`;
  }
}

/** Dépôt de projets en mémoire ; `corrupted` et `tooRecent` simulent des entrées refusées, `failure` une panne. */
export class InMemoryProjectRepository implements ProjectRepository {
  readonly projects = new Map<string, Project>();
  readonly summaries = new Map<string, ProjectSummary>();
  readonly corrupted = new Set<string>();
  readonly tooRecent = new Set<string>();
  failure: Error | null = null;

  list(): Promise<ProjectSummary[]> {
    if (this.failure) return Promise.reject(this.failure);
    const entries = [...this.summaries.values()];
    return Promise.resolve(
      entries.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)),
    );
  }

  get(id: string): Promise<Result<Project, ProjectReadError>> {
    if (this.corrupted.has(id)) return Promise.resolve(err('PROJECT_CORRUPTED'));
    if (this.tooRecent.has(id)) return Promise.resolve(err('PROJECT_TOO_RECENT'));
    const project = this.projects.get(id);
    return Promise.resolve(project ? ok(project) : err('NOT_FOUND'));
  }

  save(project: Project, updatedAt: string): Promise<void> {
    if (this.failure) return Promise.reject(this.failure);
    this.projects.set(project.id, project);
    this.summaries.set(project.id, { id: project.id, name: project.meta.name, updatedAt });
    return Promise.resolve();
  }

  delete(id: string): Promise<void> {
    if (this.failure) return Promise.reject(this.failure);
    this.projects.delete(id);
    this.summaries.delete(id);
    this.corrupted.delete(id);
    this.tooRecent.delete(id);
    return Promise.resolve();
  }
}

/** Planificateur piloté par le test : les tâches ne s'exécutent qu'à l'appel de `runAll()`. */
export class ManualScheduler {
  readonly #tasks = new Set<() => void>();

  get pending(): number {
    return this.#tasks.size;
  }

  schedule(task: () => void): () => void {
    const entry = () => task();
    this.#tasks.add(entry);
    return () => {
      this.#tasks.delete(entry);
    };
  }

  runAll(): void {
    const tasks = [...this.#tasks];
    this.#tasks.clear();
    for (const task of tasks) task();
  }
}

/** Rendu SVG factice : `<svg>vue</svg>`, appels mémorisés. */
export class FakeSvgRenderer implements SvgRenderer {
  readonly calls: { project: Project; view: DiagramView }[] = [];

  render(project: Project, view: DiagramView): string {
    this.calls.push({ project, view });
    return `<svg>${view}</svg>`;
  }
}

/** Rastériseur factice : renvoie `result` (par défaut les octets `png`), appels mémorisés. */
export class FakePngRasterizer implements PngRasterizer {
  readonly calls: { svg: string; scale: number }[] = [];
  readonly png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
  result: Result<Uint8Array, 'RASTER_FAILED'> = ok(this.png);

  toPng(svg: string, scale: number): Promise<Result<Uint8Array, 'RASTER_FAILED'>> {
    this.calls.push({ svg, scale });
    return Promise.resolve(this.result);
  }
}

/** Fichiers enregistrés en mémoire ; `failing` simule une écriture impossible. */
export class InMemoryFileSaver implements FileSaver {
  readonly files: { fileName: string; mimeType: string; data: string | Uint8Array }[] = [];
  failing = false;

  save(
    fileName: string,
    mimeType: string,
    data: string | Uint8Array,
  ): Promise<Result<void, 'SAVE_FAILED'>> {
    if (this.failing) return Promise.resolve(err('SAVE_FAILED'));
    this.files.push({ fileName, mimeType, data });
    return Promise.resolve(ok(undefined));
  }
}

/**
 * Moteur de disposition factice : renvoie `result` (par défaut une disposition vide), schémas reçus mémorisés.
 * `hold()` retient la prochaine réponse jusqu'à l'appel de la fonction rendue.
 */
export class FakeLayoutEngine implements LayoutEngine {
  readonly calls: Diagram[] = [];
  result: Result<LayoutResult, 'LAYOUT_FAILED'> = ok({ positions: {}, zoneRects: {} });
  #gate: Promise<void> = Promise.resolve();

  hold(): () => void {
    let release = () => {};
    this.#gate = new Promise((resolve) => (release = resolve));
    return release;
  }

  async layout(diagram: Diagram): Promise<Result<LayoutResult, 'LAYOUT_FAILED'>> {
    this.calls.push(diagram);
    await this.#gate;
    return this.result;
  }
}

/** Ports factices de l'éditeur (export, disposition), à étaler dans les dépendances de `AppViewModel`. */
export const fakeEditorPorts = () => ({
  svgRenderer: new FakeSvgRenderer(),
  pngRasterizer: new FakePngRasterizer(),
  fileSaver: new InMemoryFileSaver(),
  layoutEngine: new FakeLayoutEngine(),
});

/** Cas d'usage d'export branché sur des ports factices, pour les tests qui ne l'observent pas. */
export const fakeExportDiagram = (): ExportDiagramUseCase => {
  const { svgRenderer, pngRasterizer, fileSaver } = fakeEditorPorts();
  return new ExportDiagramUseCase(svgRenderer, pngRasterizer, fileSaver);
};
