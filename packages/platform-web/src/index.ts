import type { KeyValueStore } from '@asit/application';

export { BrowserFileSaver } from './browser-file-saver';
export { BrowserPngRasterizer } from './browser-png-rasterizer';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

/** Port `KeyValueStore` sur `localStorage` (ou tout objet Storage). */
export class WebKeyValueStore implements KeyValueStore {
  constructor(private readonly storage: StorageLike) {}

  get(key: string): Promise<string | null> {
    return Promise.resolve(this.storage.getItem(key));
  }

  set(key: string, value: string): Promise<void> {
    this.storage.setItem(key, value);
    return Promise.resolve();
  }
}
