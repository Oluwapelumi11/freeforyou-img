import type { ByteRange } from './limits';
import { padJpeg } from './jpeg';

export interface Size { width: number; height: number }
export type Encode = (size: Size, quality: number) => Promise<Uint8Array>;
export interface Fit extends Size { bytes: Uint8Array; quality: number; padded: boolean }

const MIN_QUALITY = 50; // below this, fewer pixels look better than more artefacts
const MAX_QUALITY = 95;

type Search = { bytes: Uint8Array; quality: number; fits: boolean };

/** The highest quality that stays under `max` at one size, starting from `lowest`. */
async function bestQuality(size: Size, max: number, encode: Encode, lowest: number): Promise<Search> {
  const floor = await encode(size, lowest);
  if (floor.length > max) return { bytes: floor, quality: lowest, fits: false };
  let best = { bytes: floor, quality: lowest };
  let over: { length: number; quality: number } | undefined;
  let next = MAX_QUALITY;
  // Within 4% of the limit, more tries cost seconds and gain nothing visible.
  while (best.quality < next && best.bytes.length < max * 0.96) {
    const bytes = await encode(size, next);
    if (bytes.length <= max) best = { bytes, quality: next };
    else over = { length: bytes.length, quality: next };
    if (!over || over.quality - best.quality < 2) break;
    // File size grows roughly exponentially with quality, so estimate where the limit falls.
    const ratio = Math.log((max * 0.985) / best.bytes.length) / Math.log(over.length / best.bytes.length);
    let guess = best.quality + (over.quality - best.quality) * ratio;
    // The top end grows faster than the estimate, so after a low guess aim higher to close in from above.
    if (best.quality === next) guess += (over.quality - guess) / 3;
    next = Math.min(over.quality - 1, Math.max(best.quality + 1, Math.round(guess)));
  }
  return { ...best, fits: true };
}

function pad(size: Size, found: Search, range: ByteRange): Fit | undefined {
  const padded = found.bytes.length < range.min;
  const bytes = padded ? padJpeg(found.bytes, range.min) : found.bytes;
  // A padding segment is at least 4 bytes, so a tiny gap could overshoot a tight maximum.
  return bytes.length > range.max ? undefined : { ...size, bytes, quality: found.quality, padded };
}

/** Best-looking JPEG inside the range, free to reduce the dimensions. */
export async function fitToRange(source: Size, range: ByteRange, encode: Encode): Promise<Fit> {
  // Even flat photos rarely go under 0.25 bits per pixel, so skip sizes that cannot fit.
  // Past 4 megapixels, only keep more when the limit leaves room for them (2 bits each).
  const affordable = Math.min((range.max * 8) / 0.25, Math.max(4_000_000, (range.max * 8) / 2));
  let scale = Math.min(1, Math.sqrt(affordable / (source.width * source.height)));
  for (let attempt = 0; attempt < 16; attempt++) {
    const size = { width: Math.max(1, Math.round(source.width * scale)), height: Math.max(1, Math.round(source.height * scale)) };
    const found = await bestQuality(size, range.max, encode, MIN_QUALITY);
    if (found.fits) {
      const fit = pad(size, found, range);
      if (fit) return fit;
      break;
    }
    scale *= Math.min(0.92, Math.sqrt(range.max / found.bytes.length) * 0.97);
  }
  throw new Error('This picture cannot fit that limit. Try a higher maximum.');
}

/** Best-looking JPEG inside the range at exactly this size. */
export async function fitFixedSize(size: Size, range: ByteRange, encode: Encode): Promise<Fit> {
  const found = await bestQuality(size, range.max, encode, 10);
  const fit = found.fits && pad(size, found, range);
  if (!fit) {
    throw new Error(`At ${size.width} × ${size.height} pixels this photo needs about ${Math.ceil(found.bytes.length / 1000)} KB. Raise the limit or reduce the dimensions.`);
  }
  return fit;
}
