import { AppViewModel } from '@asit/presenters';

/** Racine de composition web : view-model de la coquille, plateforme « web ». */
export const composeApp = (): AppViewModel =>
  new AppViewModel({
    platform: 'web',
    ids: { next: () => crypto.randomUUID() },
    clock: { now: () => new Date() },
  });
