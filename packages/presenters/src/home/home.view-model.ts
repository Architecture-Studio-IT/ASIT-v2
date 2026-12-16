import type { RecordVisitUseCase } from '@asit/application';
import { ViewModel } from '../core/view-model';

export type HomePlatform = 'web' | 'desktop';

export type HomeSnapshot =
  | { readonly status: 'loading'; readonly platform: HomePlatform }
  | { readonly status: 'ready'; readonly platform: HomePlatform; readonly visitCount: number }
  | {
      readonly status: 'error';
      readonly platform: HomePlatform;
      readonly errorCode: 'INVALID_COUNTER';
    };

/** Écran d'accueil : l'UI n'affiche que cet instantané (codes uniquement, jamais de texte). */
export class HomeViewModel extends ViewModel<HomeSnapshot> {
  readonly #recordVisit: RecordVisitUseCase;
  readonly #platform: HomePlatform;

  constructor(deps: { recordVisit: RecordVisitUseCase; platform: HomePlatform }) {
    super({ status: 'loading', platform: deps.platform });
    this.#recordVisit = deps.recordVisit;
    this.#platform = deps.platform;
  }

  async start(): Promise<void> {
    const result = await this.#recordVisit.execute();
    this.setState(
      result.ok
        ? { status: 'ready', platform: this.#platform, visitCount: result.value }
        : { status: 'error', platform: this.#platform, errorCode: result.error },
    );
  }
}
