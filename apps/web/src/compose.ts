import { RecordVisitUseCase } from '@asit/application';
import { WebKeyValueStore } from '@asit/platform-web';
import { HomeViewModel } from '@asit/presenters';

/** Racine de composition web : adaptateurs web → cas d'usage → view-model. */
export const composeHome = (storage: Pick<Storage, 'getItem' | 'setItem'>): HomeViewModel =>
  new HomeViewModel({
    recordVisit: new RecordVisitUseCase(new WebKeyValueStore(storage)),
    platform: 'web',
  });
