// @vitest-environment jsdom
import { err, ok } from '@asit/domain';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BrowserFileSaver } from './browser-file-saver';

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

/** Intercepte l'ancre cliquée et le Blob transmis à `URL.createObjectURL`. */
function captureDownload() {
  const blobs: Blob[] = [];
  const clicked: { download: string; href: string; attached: boolean }[] = [];
  vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
    blobs.push(blob as Blob);
    return 'blob:asit/1';
  });
  const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    clicked.push({ download: this.download, href: this.href, attached: this.isConnected });
  });
  return { blobs, clicked, revoke };
}

describe('BrowserFileSaver', () => {
  it('télécharge un texte par une ancre `download` puis la retire du document', async () => {
    const { blobs, clicked } = captureDownload();
    const result = await new BrowserFileSaver().save('plan.svg', 'image/svg+xml', '<svg/>');
    expect(result).toEqual(ok(undefined));
    expect(clicked).toEqual([{ download: 'plan.svg', href: 'blob:asit/1', attached: true }]);
    expect(document.querySelector('a')).toBeNull();
    expect(blobs[0]?.type).toBe('image/svg+xml');
    expect(await blobs[0]?.text()).toBe('<svg/>');
  });

  it('transmet les octets d’une image tels quels', async () => {
    const { blobs } = captureDownload();
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    await new BrowserFileSaver().save('plan.png', 'image/png', png);
    const [blob] = blobs;
    expect(blob?.type).toBe('image/png');
    expect(new Uint8Array((await blob?.arrayBuffer()) ?? [])).toEqual(png);
  });

  it('libère l’URL du fichier après le déclenchement du téléchargement', async () => {
    vi.useFakeTimers();
    const { revoke } = captureDownload();
    await new BrowserFileSaver().save('plan.svg', 'image/svg+xml', '<svg/>');
    expect(revoke).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revoke).toHaveBeenCalledWith('blob:asit/1');
  });

  it('signale un échec sans lever d’exception', async () => {
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => {
      throw new Error('quota');
    });
    const result = await new BrowserFileSaver().save('plan.svg', 'image/svg+xml', '<svg/>');
    expect(result).toEqual(err('SAVE_FAILED'));
  });
});
