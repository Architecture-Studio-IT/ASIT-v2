import type { PngRasterizer } from '@asit/application';
import { err, ok, type Result } from '@asit/domain';

const BACKGROUND = '#ffffff';

/**
 * Port `PngRasterizer` du navigateur : SVG → `Image` → `canvas` sur fond blanc → PNG.
 * La taille vient des attributs `width` et `height` du SVG (posés par le moteur de rendu).
 */
export class BrowserPngRasterizer implements PngRasterizer {
  async toPng(svg: string, scale: number): Promise<Result<Uint8Array, 'RASTER_FAILED'>> {
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const width = Math.round(image.naturalWidth * scale);
      const height = Math.round(image.naturalHeight * scale);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context || width === 0 || height === 0) return err('RASTER_FAILED');
      context.fillStyle = BACKGROUND;
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);
      const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      return png ? ok(new Uint8Array(await png.arrayBuffer())) : err('RASTER_FAILED');
    } catch {
      // SVG illisible par le navigateur (`decode` rejeté) ou canevas refusé : échec attendu du port.
      return err('RASTER_FAILED');
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}
