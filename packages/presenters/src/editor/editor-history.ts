import type { Project } from '@asit/domain';

const MAX_STEPS = 100;

export class EditorHistory {
  readonly #past: Project[] = [];
  readonly #future: Project[] = [];
  #current: Project;
  #movingId: string | undefined;

  constructor(project: Project) {
    this.#current = project;
  }

  get project(): Project {
    return this.#current;
  }

  get canUndo(): boolean {
    return this.#past.length > 0;
  }

  get canRedo(): boolean {
    return this.#future.length > 0;
  }

  endMove(): void {
    this.#movingId = undefined;
  }

  commit(project: Project, movingId?: string): void {
    // Une série de déplacements conserve uniquement son point de départ.
    if (movingId === undefined || movingId !== this.#movingId) {
      this.#past.push(this.#current);
      if (this.#past.length > MAX_STEPS) this.#past.shift();
    }
    this.#movingId = movingId;
    this.#current = project;
    this.#future.length = 0;
  }

  undo(): void {
    this.endMove();
    const previous = this.#past.pop();
    if (!previous) return;
    this.#future.push(this.#current);
    this.#current = previous;
  }

  redo(): void {
    this.endMove();
    const next = this.#future.pop();
    if (!next) return;
    this.#past.push(this.#current);
    this.#current = next;
  }
}
