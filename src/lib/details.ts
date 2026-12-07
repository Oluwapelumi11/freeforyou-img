import exifr from 'exifr';

/**
 * Find the EXIF block in a HEIC file by its signature. exifr's own HEIC reader
 * rejects some files, and "could not read" must never look like "nothing there".
 */
export function findHeicExif(b: Uint8Array): Uint8Array | undefined {
  for (let i = b.indexOf(0x45); i >= 0 && i < b.length - 10; i = b.indexOf(0x45, i + 1)) {
    if (b[i + 1] !== 0x78 || b[i + 2] !== 0x69 || b[i + 3] !== 0x66 || b[i + 4] || b[i + 5]) continue;
    const big = b[i + 6] === 0x4d && b[i + 7] === 0x4d && b[i + 8] === 0 && b[i + 9] === 42;
    const little = b[i + 6] === 0x49 && b[i + 7] === 0x49 && b[i + 8] === 42 && b[i + 9] === 0;
    if (big || little) return b.slice(i + 6);
  }
  return undefined;
}

/** Returns undefined when the file's details could not be read. */
export async function readDetails(file: Blob): Promise<Record<string, any> | undefined> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const heic = String.fromCharCode(...bytes.subarray(4, 8)) === 'ftyp';
  const options = { tiff: true, exif: true, gps: true, xmp: !heic, iptc: !heic, reviveValues: false };
  const known = heic || (bytes[0] === 0xff && bytes[1] === 0xd8) || (bytes[0] === 0x89 && bytes[1] === 0x50);
  if (!known) return undefined; // WebP, GIF and others
  const source = heic ? findHeicExif(bytes) : bytes;
  if (!source) return undefined;
  try {
    const found = (await exifr.parse(source, options)) ?? {};
    return found.errors ? undefined : found;
  } catch {
    return undefined;
  }
}
