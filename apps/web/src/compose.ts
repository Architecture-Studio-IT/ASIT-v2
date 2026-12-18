import { ElkLayoutEngine, KeyValueProjectRepository } from '@asit/client-infra';
import { SvgProjectRenderer } from '@asit/exporters';
import { BrowserFileSaver, BrowserPngRasterizer, WebKeyValueStore } from '@asit/platform-web';
import { AppViewModel, type Scheduler } from '@asit/presenters';

/** Délai de l'enregistrement automatique après la dernière modification. */
const AUTOSAVE_DELAY_MS = 400;

const timerScheduler: Scheduler = {
  schedule: (task) => {
    const handle = setTimeout(task, AUTOSAVE_DELAY_MS);
    return () => clearTimeout(handle);
  },
};

/** Racine de composition web : projets dans le `localStorage` fourni, plateforme « web ». */
export const composeApp = (storage: Pick<Storage, 'getItem' | 'setItem'>): AppViewModel => {
  const app = new AppViewModel({
    platform: 'web',
    ids: { next: () => crypto.randomUUID() },
    clock: { now: () => new Date() },
    repository: new KeyValueProjectRepository(new WebKeyValueStore(storage)),
    scheduler: timerScheduler,
    svgRenderer: new SvgProjectRenderer(),
    pngRasterizer: new BrowserPngRasterizer(),
    fileSaver: new BrowserFileSaver(),
    layoutEngine: new ElkLayoutEngine(),
  });
  void app.projects.load();
  return app;
};
