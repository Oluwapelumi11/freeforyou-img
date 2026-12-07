import type { Made } from './outcome';
import { toBlob, toBytes } from './outcome';
import { setJpegDpi } from './jpeg';
import { setPngDpi } from './png';
import { makeTiff } from './tiff';

export const PIXEL_LIMIT = 16_000_000;

/** Save a picture with its print resolution recorded. */
export async function saveAs(canvas: HTMLCanvasElement, name: string, type: string, dpi: number, grey = false): Promise<Pick<Made, 'file' | 'preview'>> {
  if (type === 'tif') {
    const tiff = makeTiff(canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height), dpi, grey);
    return { file: new File([tiff], `${name}.tif`, { type: 'image/tiff' }), preview: await toBlob(canvas, 'image/jpeg', 0.85) };
  }
  if (type === 'jpg') return { file: new File([setJpegDpi(await toBytes(canvas, 0.95), dpi) as BlobPart], `${name}.jpg`, { type: 'image/jpeg' }) };
  const png = new Uint8Array(await (await toBlob(canvas, 'image/png')).arrayBuffer());
  return { file: new File([setPngDpi(png, dpi) as BlobPart], `${name}.png`, { type: 'image/png' }) };
}
