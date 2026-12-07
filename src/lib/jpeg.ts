export const isJpeg = (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

/** Grow a JPEG to at least `min` bytes using comment segments, which image readers skip. */
export function padJpeg(jpeg: Uint8Array, min: number): Uint8Array {
  let need = min - jpeg.length;
  if (need <= 0) return jpeg;
  if (!isJpeg(jpeg)) throw new Error('Not a JPEG');
  // Insert after the JFIF header when there is one, because it has to come first.
  const at = jpeg[3] === 0xe0 ? 4 + ((jpeg[4] << 8) | jpeg[5]) : 2;
  const segments: Uint8Array[] = [];
  while (need > 0) {
    // A segment is 2 marker bytes plus a length field that counts itself (2 to 65535).
    let size = Math.min(need, 65537);
    if (need - size > 0 && need - size < 4) size -= 4;
    size = Math.max(size, 4);
    const s = new Uint8Array(size).fill(0x20);
    s.set([0xff, 0xfe, (size - 2) >> 8, (size - 2) & 0xff]);
    segments.push(s);
    need -= size;
  }
  const out = new Uint8Array(jpeg.length + segments.reduce((n, s) => n + s.length, 0));
  out.set(jpeg.subarray(0, at));
  let pos = at;
  for (const s of segments) { out.set(s, pos); pos += s.length; }
  out.set(jpeg.subarray(at), pos);
  return out;
}

/** Record the print resolution, which some forms check. The pixels do not change. */
export function setJpegDpi(jpeg: Uint8Array, dpi: number): Uint8Array {
  const hasJfif = jpeg[3] === 0xe0 && jpeg[6] === 0x4a && jpeg[7] === 0x46 && jpeg[8] === 0x49 && jpeg[9] === 0x46;
  let out = jpeg.slice();
  if (!hasJfif) {
    out = new Uint8Array(jpeg.length + 18);
    out.set([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1]);
    out.set(jpeg.subarray(2), 20);
  }
  out.set([1, dpi >> 8, dpi & 0xff, dpi >> 8, dpi & 0xff], 13);
  return out;
}
