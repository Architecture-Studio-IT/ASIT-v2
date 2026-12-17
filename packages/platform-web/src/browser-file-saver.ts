import type { FileSaver } from '@asit/application';
import { err, ok, type Result } from '@asit/domain';

/**
 * Port `FileSaver` du navigateur (et du renderer Electron) : un Blob téléchargé par une ancre `download`.
 * L'URL du Blob n'est libérée qu'après le tour courant, le temps que le téléchargement démarre.
 */
export class BrowserFileSaver implements FileSaver {
  save(
    fileName: string,
    mimeType: string,
    data: string | Uint8Array,
  ): Promise<Result<void, 'SAVE_FAILED'>> {
    try {
      const part = typeof data === 'string' ? data : new Uint8Array(data);
      const url = URL.createObjectURL(new Blob([part], { type: mimeType }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      anchor.hidden = true;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      return Promise.resolve(ok(undefined));
    } catch {
      return Promise.resolve(err('SAVE_FAILED'));
    }
  }
}
