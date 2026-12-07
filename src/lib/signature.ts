import { paperBrightness } from './paper';

export type Ink = 'original' | 'black' | 'blue';
export interface Signature { image: ImageData; x: number; y: number; width: number; height: number }

/**
 * Separate pen from paper. Each area is compared with the paper brightness around it,
 * so a shadow across the page is not mistaken for ink.
 */
export function extractSignature(src: ImageData, ink: Ink, strength: number): Signature | undefined {
  const { width: w, height: h, data } = src;
  const light = new Uint8Array(w * h);
  for (let i = 0; i < light.length; i++) light[i] = (data[i * 4] * 77 + data[i * 4 + 1] * 150 + data[i * 4 + 2] * 29) >> 8;

  const paperAt = paperBrightness(light, w, h);
  const start = 0.55 + (strength / 100) * 0.4; // how much darker than paper counts as ink
  const out = new ImageData(w, h);
  const cols = new Uint32Array(w);
  const rows = new Uint32Array(h);
  const colour = ink === 'blue' ? [16, 42, 140] : [10, 10, 14];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const alpha = Math.min(1, Math.max(0, (start - light[i] / paperAt(x, y)) / 0.2));
    if (!alpha) continue;
    for (let c = 0; c < 3; c++) out.data[i * 4 + c] = ink === 'original' ? data[i * 4 + c] : colour[c];
    out.data[i * 4 + 3] = alpha * 255;
    if (alpha > 0.5) { cols[x]++; rows[y]++; }
  }
  // Single specks of dust should not stretch the crop.
  const first = (a: Uint32Array) => a.findIndex((n) => n > 1);
  const last = (a: Uint32Array) => a.findLastIndex((n) => n > 1);
  const x0 = first(cols), y0 = first(rows);
  if (x0 < 0 || y0 < 0) return undefined;
  return { image: out, x: x0, y: y0, width: last(cols) - x0 + 1, height: last(rows) - y0 + 1 };
}
