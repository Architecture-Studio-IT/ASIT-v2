import type {
  Clock,
  IdGenerator,
  KeyValueStore,
  ProjectRepository,
  ProjectSummary,
} from '@asit/application';
import { err, ok, type Project, type Result } from '@asit/domain';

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

/** Dépôt de projets en mémoire ; `corrupted` simule des entrées illisibles, `failure` un stockage en panne. */
export class InMemoryProjectRepository implements ProjectRepository {
  readonly projects = new Map<string, Project>();
  readonly summaries = new Map<string, ProjectSummary>();
  readonly corrupted = new Set<string>();
  failure: Error | null = null;

  list(): Promise<ProjectSummary[]> {
    if (this.failure) return Promise.reject(this.failure);
    const entries = [...this.summaries.values()];
    return Promise.resolve(
      entries.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)),
    );
  }

  get(id: string): Promise<Result<Project, 'NOT_FOUND' | 'PROJECT_CORRUPTED'>> {
    if (this.corrupted.has(id)) return Promise.resolve(err('PROJECT_CORRUPTED'));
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
