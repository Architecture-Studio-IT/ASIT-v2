import type { KeyValueStore } from '@asit/application';
import type { AsitDesktopBridge } from '@asit/contracts';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

/** Renvoie le pont exposé par le preload (`window.asitDesktop`), ou null hors Electron. */
export const getDesktopBridge = (scope: {
  asitDesktop?: AsitDesktopBridge;
}): AsitDesktopBridge | null => scope.asitDesktop ?? null;

/** `localStorage` de l'origine `app://asit` : même comportement que le web. */
export class DesktopKeyValueStore implements KeyValueStore {
  constructor(private readonly storage: StorageLike) {}

  get(key: string): Promise<string | null> {
    return Promise.resolve(this.storage.getItem(key));
  }

  set(key: string, value: string): Promise<void> {
    this.storage.setItem(key, value);
    return Promise.resolve();
  }
}
