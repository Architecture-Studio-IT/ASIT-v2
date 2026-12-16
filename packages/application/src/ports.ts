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
