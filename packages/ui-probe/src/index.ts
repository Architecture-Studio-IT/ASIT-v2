import type { AppSnapshot, ReadableViewModel } from '@asit/presenters';

/** Rendu texte d'un instantané : une « UI » sans React ni DOM, uniquement basée sur `presenters`. */
export const renderAppAsText = (snapshot: AppSnapshot): string =>
  snapshot.projectId === null
    ? `[${snapshot.platform}] ${snapshot.screen}`
    : `[${snapshot.platform}] ${snapshot.screen} project=${snapshot.projectId}`;

/** Branche le rendu texte sur un view-model ; renvoie les lignes émises et la fonction de désabonnement. */
export const mountTextUi = (viewModel: ReadableViewModel<AppSnapshot>) => {
  const lines: string[] = [renderAppAsText(viewModel.getSnapshot())];
  const unsubscribe = viewModel.subscribe(() => {
    lines.push(renderAppAsText(viewModel.getSnapshot()));
  });
  return { lines, unmount: unsubscribe };
};
