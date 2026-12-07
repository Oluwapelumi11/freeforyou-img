import { expect, it } from 'vitest';
import { lithophane } from '../src/lib/litho';
import { readPlot } from '../src/lib/plot';
import { readPngDpi, setPngDpi } from '../src/lib/png';
import { differences, hardenEdges, whiten } from '../src/lib/white';

globalThis.ImageData ??= class { data; constructor(public width: number, public height: number) { this.data = new Uint8ClampedArray(width * height * 4); } } as any;
const paint = (w: number, h: number, colour: (x: number, y: number) => number[]) => { const i = new ImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) i.data.set(colour(x, y), (y * w + x) * 4); return i; };

it('makes a sealed solid with outward faces', () => {
  const grey = Float32Array.from({ length: 7 * 5 }, (_, i) => (i * 67) % 256), stl = lithophane(grey, 7, 5, 60, 0.8, 3), v = new DataView(stl.buffer);
  const n = v.getUint32(80, true), edges = new Map<string, number>();
  expect(stl.length).toBe(84 + n * 50);
  let volume = 0;
  for (let t = 0; t < n; t++) {
    const p = [0, 1, 2].map((k) => [0, 1, 2].map((j) => v.getFloat32(84 + t * 50 + 12 + k * 12 + j * 4, true)));
    volume += (p[0][0] * (p[1][1] * p[2][2] - p[1][2] * p[2][1]) - p[0][1] * (p[1][0] * p[2][2] - p[1][2] * p[2][0]) + p[0][2] * (p[1][0] * p[2][1] - p[1][1] * p[2][0])) / 6;
    for (let k = 0; k < 3; k++) { const e = `${p[k]}|${p[(k + 1) % 3]}`; edges.set(e, (edges.get(e) ?? 0) + 1); }
  }
  for (const [e, count] of edges) { expect(count).toBe(1); expect(edges.get(e.split('|').reverse().join('|'))).toBe(1); }
  expect(volume).toBeGreaterThan(60 * 40 * 0.8); expect(volume).toBeLessThan(60 * 40 * 3);
});

it('reads linear and log graphs, even tilted', () => {
  const turn = (x: number, y: number) => ({ x: x * 0.98 - y * 0.2 + 50, y: x * 0.2 + y * 0.98 });
  const read = readPlot([turn(0, 500), turn(400, 500), turn(0, 500), turn(0, 100)], { from: 0, to: 8, log: false }, { from: 1, to: 10000, log: true });
  const [x, y] = read(turn(100, 300));
  expect(x).toBeCloseTo(2); expect(y).toBeCloseTo(100);
});

it('whitens the background but not the product', () => {
  const image = paint(60, 60, (x, y) => (x > 15 && x < 45 && y > 15 && y < 45 ? (x > 25 && x < 35 && y > 25 && y < 35 ? [240, 240, 240, 255] : [30, 60, 120, 255]) : [238, 237, 235, 255]));
  whiten(image, 225);
  expect([...image.data.subarray(0, 3)]).toEqual([255, 255, 255]);
  expect(image.data[(30 * 60 + 30) * 4]).toBe(240);
  expect(image.data[(20 * 60 + 20) * 4]).toBe(30);
});

it('leaves no half-clear pixels', () => {
  const image = paint(16, 16, (x, y) => [9, 9, 9, y * 16 + x]);
  expect(hardenEdges(image, 128)).toEqual({ mixed: 254, clear: 1 });
  expect(new Set(image.data.filter((_, i) => i % 4 === 3))).toEqual(new Set([0, 255]));
});

it('finds one change and ignores a one-pixel shift', () => {
  const art = (shift: number, extra: boolean) => paint(300, 200, (x, y) => (extra && x > 200 && x < 220 && y > 50 && y < 60) || (Math.floor((x - shift + 30) / 20) % 2 && y > 100) ? [0, 0, 0, 255] : [255, 255, 255, 255]);
  expect(differences(art(0, false), art(1, false), 40)).toHaveLength(0);
  expect(differences(art(0, false), art(0, true), 40)).toHaveLength(1);
});

it('remembers PNG resolution', () => {
  const png = new Uint8Array(60);
  new DataView(png.buffer).setUint32(8, 13);
  expect(readPngDpi(setPngDpi(png, 300))).toBeCloseTo(300, 1);
});
