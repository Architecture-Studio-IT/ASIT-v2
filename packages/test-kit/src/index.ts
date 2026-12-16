import type { Clock, IdGenerator, KeyValueStore } from '@asit/application';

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
