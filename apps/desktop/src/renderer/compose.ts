import { KeyValueProjectRepository } from '@asit/client-infra';
import type { AsitDesktopBridge } from '@asit/contracts';
import { DesktopKeyValueStore, getDesktopBridge } from '@asit/platform-desktop';
import { AppViewModel, type Scheduler } from '@asit/presenters';

/** Délai de l'enregistrement automatique après la dernière modification. */
const AUTOSAVE_DELAY_MS = 400;

const timerScheduler: Scheduler = {
  schedule: (task) => {
    const handle = setTimeout(task, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(handle);
  },
};

/** Racine de composition desktop : même cœur que le web, plateforme déduite du pont preload. */
export const composeApp = (scope: {
  asitDesktop?: AsitDesktopBridge;
  localStorage: Pick<Storage, 'getItem' | 'setItem'>;
}): AppViewModel => {
  const app = new AppViewModel({
    platform: getDesktopBridge(scope) ? 'desktop' : 'web',
    ids: { next: () => crypto.randomUUID() },
    clock: { now: () => new Date() },
    repository: new KeyValueProjectRepository(new DesktopKeyValueStore(scope.localStorage)),
    scheduler: timerScheduler,
  });
  void app.projects.load();
  return app;
};
