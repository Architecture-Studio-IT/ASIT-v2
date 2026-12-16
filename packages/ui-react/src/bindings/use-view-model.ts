import type { ReadableViewModel } from '@asit/presenters';
import { useSyncExternalStore } from 'react';

/** Seul endroit où React touche un view-model. */
export const useViewModel = <S>(viewModel: ReadableViewModel<S>): S =>
  useSyncExternalStore(
    (listener) => viewModel.subscribe(listener),
    () => viewModel.getSnapshot(),
  );
