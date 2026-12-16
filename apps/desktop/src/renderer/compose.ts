import { RecordVisitUseCase } from '@asit/application';
import type { AsitDesktopBridge } from '@asit/contracts';
import { DesktopKeyValueStore, getDesktopBridge } from '@asit/platform-desktop';
import { HomeViewModel } from '@asit/presenters';

/** Racine de composition desktop : même cœur que le web, adaptateurs `platform-desktop`. */
export const composeHome = (scope: {
  asitDesktop?: AsitDesktopBridge;
  localStorage: Pick<Storage, 'getItem' | 'setItem'>;
}): HomeViewModel =>
  new HomeViewModel({
    recordVisit: new RecordVisitUseCase(new DesktopKeyValueStore(scope.localStorage)),
    platform: getDesktopBridge(scope) ? 'desktop' : 'web',
  });
