import type { AsitDesktopBridge } from '@asit/contracts';
import { getDesktopBridge } from '@asit/platform-desktop';
import { AppViewModel } from '@asit/presenters';

/** Racine de composition desktop : même cœur que le web, plateforme déduite du pont preload. */
export const composeApp = (scope: { asitDesktop?: AsitDesktopBridge }): AppViewModel =>
  new AppViewModel({
    platform: getDesktopBridge(scope) ? 'desktop' : 'web',
    ids: { next: () => crypto.randomUUID() },
    clock: { now: () => new Date() },
  });
