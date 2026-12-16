import { err, ok, parseVisitCounter, type Result, type VisitCounterError } from '@asit/domain';
import type { KeyValueStore } from './ports';

export const VISIT_COUNTER_KEY = 'asit.visits';

export class RecordVisitUseCase {
  constructor(private readonly store: KeyValueStore) {}

  /** Incrémente le compteur de visites local et renvoie la nouvelle valeur. */
  async execute(): Promise<Result<number, VisitCounterError>> {
    const current = parseVisitCounter(await this.store.get(VISIT_COUNTER_KEY));
    if (!current.ok) return err(current.error);
    const next = current.value + 1;
    await this.store.set(VISIT_COUNTER_KEY, String(next));
    return ok(next);
  }
}
