/** Contrat de lecture d'un view-model : tout rendu (React, Vue, Svelte…) s'y branche. */
export interface ReadableViewModel<S> {
  /** Instantané immuable (même référence tant que rien ne change). */
  getSnapshot(): S;
  subscribe(listener: () => void): () => void;
}

export abstract class ViewModel<S> implements ReadableViewModel<S> {
  #state: S;
  readonly #listeners = new Set<() => void>();

  protected constructor(initial: S) {
    this.#state = initial;
  }

  getSnapshot(): S {
    return this.#state;
  }

  subscribe(listener: () => void): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  protected setState(next: S): void {
    if (next === this.#state) return;
    this.#state = next;
    for (const listener of this.#listeners) listener();
  }

  dispose(): void {
    this.#listeners.clear();
  }
}
