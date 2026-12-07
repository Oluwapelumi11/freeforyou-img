export interface Tone { brightness: number; contrast: number; invert: boolean }

/** Grey values, 0 black to 255 white. */
export function toGrey({ data }: ImageData, { brightness, contrast, invert }: Tone): Float32Array {
  const out = new Float32Array(data.length / 4);
  const gain = (100 + contrast) / (100 - Math.min(99, contrast));
  for (let i = 0, p = 0; i < out.length; i++, p += 4) {
    const v = (data[p] * 0.299 + data[p + 1] * 0.587 + data[p + 2] * 0.114 - 128) * gain + 128 + brightness * 1.28;
    out[i] = Math.min(255, Math.max(0, invert ? 255 - v : v));
  }
  return out;
}

const SPREAD: Record<string, [number, [number, number, number][]]> = {
  floyd: [16, [[1, 0, 7], [-1, 1, 3], [0, 1, 5], [1, 1, 1]]],
  jarvis: [48, [[1, 0, 7], [2, 0, 5], [-2, 1, 3], [-1, 1, 5], [0, 1, 7], [1, 1, 5], [2, 1, 3], [-2, 2, 1], [-1, 2, 3], [0, 2, 5], [1, 2, 3], [2, 2, 1]]],
};

/** Turn grey into pure black (1) and white (0), passing each rounding error to its neighbours. */
export function dither(grey: Float32Array, width: number, height: number, method: string): Uint8Array {
  const g = grey.slice(), out = new Uint8Array(g.length);
  const [total, spread] = SPREAD[method];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x, black = g[i] < 128;
    out[i] = black ? 1 : 0;
    const error = (g[i] - (black ? 0 : 255)) / total;
    if (error) for (const [dx, dy, w] of spread) if (x + dx >= 0 && x + dx < width && y + dy < height) g[i + dy * width + dx] += error * w;
  }
  return out;
}

/** Round dots in rows at an angle. Each dot covers the share of ink the grey calls for. */
export function halftone(grey: Float32Array, width: number, height: number, cell: number, degrees: number): Uint8Array {
  // Find the exact threshold for every ink level, so 30% grey prints as 30% ink.
  const wave = (u: number, v: number) => (Math.cos(u * 2 * Math.PI) + Math.cos(v * 2 * Math.PI)) / 2;
  const levels: number[] = [];
  for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) levels.push(wave((x + 0.5) / 100, (y + 0.5) / 100));
  levels.sort((a, b) => b - a);
  const cut = Float32Array.from({ length: 256 }, (_, v) => (v === 255 ? 2 : v === 0 ? -2 : levels[Math.floor((1 - v / 255) * 9999)]));
  const c = Math.cos((degrees * Math.PI) / 180) / cell, s = Math.sin((degrees * Math.PI) / 180) / cell;
  const out = new Uint8Array(grey.length);
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) out[i] = wave(x * c + y * s, y * c - x * s) >= cut[Math.round(grey[i])] ? 1 : 0;
  return out;
}

export function paintDots(dots: Uint8Array, width: number, height: number): ImageData {
  const image = new ImageData(width, height), px = new Uint32Array(image.data.buffer);
  for (let i = 0; i < dots.length; i++) px[i] = dots[i] ? 0xff000000 : 0xffffffff;
  return image;
}
