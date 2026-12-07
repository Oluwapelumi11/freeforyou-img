/** LZW as TIFF readers expect it: most significant bit first, codes of 9 to 12 bits. */
function createLzw() {
  const table = new Int32Array(4096 * 256); // round number and code, so a reset costs nothing
  let round = 0;
  return (data: Uint8Array): Uint8Array => {
    let out = new Uint8Array(Math.ceil(data.length * 1.5) + 16);
    let at = 0, hold = 0, held = 0, bits = 9, next = 258;
    const put = (code: number) => {
      hold = (hold << bits) | code;
      held += bits;
      while (held >= 8) { held -= 8; out[at++] = (hold >> held) & 255; }
      hold &= (1 << held) - 1;
    };
    const grow = () => {
      if (next === 4094) { put(256); round++; next = 258; bits = 9; } else if (next > (1 << bits) - 1) bits++;
    };
    round++;
    put(256);
    let prefix = data[0];
    for (let i = 1; i < data.length; i++) {
      const key = prefix * 256 + data[i];
      const found = table[key];
      if (found >> 12 === round) { prefix = found & 4095; continue; }
      put(prefix);
      table[key] = (round << 12) | next++;
      grow();
      prefix = data[i];
    }
    put(prefix);
    next++;
    grow();
    put(257);
    if (held) out[at++] = (hold << (8 - held)) & 255;
    return out.slice(0, at);
  };
}

/** An 8-bit TIFF with LZW compression and a print resolution, in colour or grey. */
export function makeTiff(image: ImageData, dpi: number, grey = false): Blob {
  const { width, height, data } = image;
  const n = grey ? 1 : 3, rows = 32, lzw = createLzw();
  const strips: Uint8Array[] = [];
  for (let top = 0; top < height; top += rows) {
    const deep = Math.min(rows, height - top);
    const raw = new Uint8Array(width * n * deep);
    for (let y = 0, o = 0; y < deep; y++) {
      let p = (top + y) * width * 4;
      const last = [0, 0, 0];
      for (let x = 0; x < width; x++, p += 4) for (let k = 0; k < n; k++) {
        const v = grey ? Math.round(data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114) : data[p + k];
        raw[o++] = v - last[k]; // store differences, which compress better
        last[k] = v;
      }
    }
    strips.push(lzw(raw));
  }
  const count = strips.length, tags = 14;
  const extra = 8 + 2 + tags * 12 + 4;
  const bitsAt = extra, resAt = bitsAt + 8, offsetsAt = resAt + 8, countsAt = offsetsAt + count * 4, dataAt = countsAt + count * 4;
  const head = new DataView(new ArrayBuffer(dataAt));
  head.setUint32(0, 0x49492a00);
  head.setUint32(4, 8, true);
  head.setUint16(8, tags, true);
  let t = 10;
  const tag = (id: number, type: 3 | 4 | 5, many: number, value: number) => {
    head.setUint16(t, id, true); head.setUint16(t + 2, type, true); head.setUint32(t + 4, many, true);
    if (type === 3 && many === 1) head.setUint16(t + 8, value, true); else head.setUint32(t + 8, value, true);
    t += 12;
  };
  tag(256, 4, 1, width); tag(257, 4, 1, height);
  tag(258, 3, n, grey ? 8 : bitsAt);
  tag(259, 3, 1, 5); tag(262, 3, 1, grey ? 1 : 2);
  tag(273, 4, count, count === 1 ? dataAt : offsetsAt);
  tag(277, 3, 1, n); tag(278, 4, 1, rows);
  tag(279, 4, count, count === 1 ? strips[0].length : countsAt);
  tag(282, 5, 1, resAt); tag(283, 5, 1, resAt);
  tag(284, 3, 1, 1); tag(296, 3, 1, 2); tag(317, 3, 1, 2);
  for (let k = 0; k < 3; k++) head.setUint16(bitsAt + k * 2, 8, true);
  head.setUint32(resAt, dpi, true); head.setUint32(resAt + 4, 1, true);
  let at = dataAt;
  strips.forEach((s, i) => { head.setUint32(offsetsAt + i * 4, at, true); head.setUint32(countsAt + i * 4, s.length, true); at += s.length; });
  return new Blob([head.buffer, ...strips as BlobPart[]], { type: 'image/tiff' });
}
