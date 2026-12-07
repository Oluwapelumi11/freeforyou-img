const table = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc = (b: Uint8Array) => { let c = ~0; for (const v of b) c = table[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };

/** Record the print resolution in a PNG made by the browser, which never includes one. */
export function setPngDpi(png: Uint8Array, dpi: number): Uint8Array {
  const chunk = new DataView(new ArrayBuffer(21));
  const perMetre = Math.round(dpi / 0.0254);
  chunk.setUint32(0, 9); chunk.setUint32(4, 0x70485973); // pHYs
  chunk.setUint32(8, perMetre); chunk.setUint32(12, perMetre); chunk.setUint8(16, 1);
  chunk.setUint32(17, crc(new Uint8Array(chunk.buffer, 4, 13)));
  const out = new Uint8Array(png.length + 21);
  out.set(png.subarray(0, 33)); // signature and header
  out.set(new Uint8Array(chunk.buffer), 33);
  out.set(png.subarray(33), 54);
  return out;
}

/** The print resolution stored in a PNG, if it has one. */
export function readPngDpi(png: Uint8Array): number | undefined {
  const view = new DataView(png.buffer, png.byteOffset, png.length);
  for (let at = 8; at + 12 <= png.length;) {
    const size = view.getUint32(at), type = view.getUint32(at + 4);
    if (type === 0x49444154) return undefined; // picture data: the resolution always comes before it
    if (type === 0x70485973 && view.getUint8(at + 16) === 1) return view.getUint32(at + 8) * 0.0254;
    at += size + 12;
  }
  return undefined;
}
