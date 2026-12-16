import type { HomeSnapshot, ReadableViewModel } from '@asit/presenters';

/** Rendu texte d'un instantané : une « UI » sans React ni DOM, uniquement basée sur `presenters`. */
export const renderHomeAsText = (snapshot: HomeSnapshot): string => {
  switch (snapshot.status) {
    case 'loading':
      return `[${snapshot.platform}] loading`;
    case 'ready':
      return `[${snapshot.platform}] visits=${snapshot.visitCount}`;
    case 'error':
      return `[${snapshot.platform}] error=${snapshot.errorCode}`;
  }
};

/** Branche le rendu texte sur un view-model ; renvoie les lignes émises et la fonction de désabonnement. */
export const mountTextUi = (viewModel: ReadableViewModel<HomeSnapshot>) => {
  const lines: string[] = [renderHomeAsText(viewModel.getSnapshot())];
  const unsubscribe = viewModel.subscribe(() => {
    lines.push(renderHomeAsText(viewModel.getSnapshot()));
  });
  return { lines, unmount: unsubscribe };
};
