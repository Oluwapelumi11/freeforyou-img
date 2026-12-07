import { isJpeg } from './jpeg';

const join = (parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};

/** An EXIF block that holds nothing but which way up the photo goes. */
const orientationOnly = (o: number) => new Uint8Array([
  0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8,
  0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, o, 0, 0, 0, 0, 0, 0,
]);

/** Remove everything personal from a JPEG without re-compressing the picture. */
export function cleanJpeg(b: Uint8Array, orientation = 1): Uint8Array {
  if (!isJpeg(b)) throw new Error('Not a JPEG');
  const parts = [b.subarray(0, 2)];
  let head: Uint8Array | undefined = orientation > 1 && orientation < 9 ? orientationOnly(orientation) : undefined;
  let p = 2;
  while (p < b.length - 1) {
    if (b[p] !== 0xff) throw new Error('Damaged JPEG');
    const marker = b[p + 1];
    if (marker === 0xff) { p++; continue; } // fill byte
    if (marker === 0xd9) { parts.push(b.subarray(p, p + 2)); return join(parts); } // ignore whatever follows, such as a hidden video
    const end = p + 2 + ((b[p + 2] << 8) | b[p + 3]);
    if (end > b.length) throw new Error('Damaged JPEG');
    const text = String.fromCharCode(...b.subarray(p + 4, p + 15));
    // Keep only what is needed to draw the picture: JFIF, the colour profile and Adobe's colour flag.
    const keep = marker < 0xe0 || (marker > 0xef && marker !== 0xfe)
      || (marker === 0xe0 && text.startsWith('JFIF\0'))
      || (marker === 0xe2 && text === 'ICC_PROFILE')
      || (marker === 0xee && text.startsWith('Adobe'));
    if (head && marker !== 0xe0) { parts.push(head); head = undefined; }
    if (keep) parts.push(b.subarray(p, end));
    p = end;
    if (marker === 0xda) {
      // Picture data runs until a marker that is not a stuffed zero or a restart.
      const start = p;
      while (p < b.length - 1 && !(b[p] === 0xff && b[p + 1] !== 0 && b[p + 1] !== 0xff && !(b[p + 1] >= 0xd0 && b[p + 1] <= 0xd7))) p++;
      if (p >= b.length - 1) p = b.length;
      parts.push(b.subarray(start, p));
    }
  }
  parts.push(new Uint8Array([0xff, 0xd9]));
  return join(parts);
}

const PNG_KEEP = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'cICP', 'sBIT', 'bKGD', 'pHYs', 'acTL', 'fcTL', 'fdAT']);
export const isPng = (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;

export function cleanPng(b: Uint8Array): Uint8Array {
  if (!isPng(b)) throw new Error('Not a PNG');
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const parts = [b.subarray(0, 8)];
  for (let p = 8; p + 12 <= b.length;) {
    const end = p + 12 + view.getUint32(p);
    if (end > b.length) throw new Error('Damaged PNG');
    const type = String.fromCharCode(...b.subarray(p + 4, p + 8));
    if (PNG_KEEP.has(type)) parts.push(b.subarray(p, end));
    if (type === 'IEND') break;
    p = end;
  }
  return join(parts);
}
