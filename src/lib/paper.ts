/**
 * Estimate how bright the blank paper is at every point of one channel, so shadows
 * can be told apart from ink.
 */
export function paperBrightness(channel: Uint8Array, w: number, h: number) {
  const block = Math.max(8, Math.round(Math.max(w, h) / 50));
  const bw = Math.ceil(w / block);
  const bh = Math.ceil(h / block);
  const paper = new Float32Array(bw * bh);
  const counts = new Uint32Array(256);
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    counts.fill(0);
    let total = 0;
    for (let y = by * block; y < Math.min(h, (by + 1) * block); y++) for (let x = bx * block; x < Math.min(w, (bx + 1) * block); x++) { counts[channel[y * w + x]]++; total++; }
    let v = 255;
    for (let seen = counts[255]; seen < total * 0.15 && v > 0;) seen += counts[--v];
    paper[by * bw + bx] = v;
  }
  // Neighbouring blocks cover for any block that is mostly ink.
  const around = new Float32Array(paper.length);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    let m = 1;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) m = Math.max(m, paper[Math.min(bh - 1, Math.max(0, y + dy)) * bw + Math.min(bw - 1, Math.max(0, x + dx))]);
    around[y * bw + x] = m;
  }
  return (x: number, y: number) => {
    const fx = Math.min(bw - 1, Math.max(0, x / block - 0.5));
    const fy = Math.min(bh - 1, Math.max(0, y / block - 0.5));
    const x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(bw - 1, x0 + 1), y1 = Math.min(bh - 1, y0 + 1);
    const tx = fx - x0, ty = fy - y0;
    return (around[y0 * bw + x0] * (1 - tx) + around[y0 * bw + x1] * tx) * (1 - ty) + (around[y1 * bw + x0] * (1 - tx) + around[y1 * bw + x1] * tx) * ty;
  };
}

export type ScanStyle = 'colour' | 'bw' | 'photo';

/** Flatten lighting so paper turns white, in place. */
export function cleanPaper(image: ImageData, style: ScanStyle) {
  if (style === 'photo') return;
  const { width: w, height: h, data } = image;
  const n = w * h;
  const lift = (ratio: number) => Math.min(255, Math.max(0, (ratio - 0.12) * 310)); // just-off-white becomes white, dark ink gets darker
  if (style === 'bw') {
    const light = new Uint8Array(n);
    for (let i = 0; i < n; i++) light[i] = (data[i * 4] * 77 + data[i * 4 + 1] * 150 + data[i * 4 + 2] * 29) >> 8;
    const paper = paperBrightness(light, w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = lift(light[i] / paper(x, y));
    return;
  }
  for (let c = 0; c < 3; c++) {
    const channel = new Uint8Array(n);
    for (let i = 0; i < n; i++) channel[i] = data[i * 4 + c];
    const paper = paperBrightness(channel, w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) data[i * 4 + c] = lift(channel[i] / paper(x, y));
  }
}
