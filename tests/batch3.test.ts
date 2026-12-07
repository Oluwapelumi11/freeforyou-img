import { expect, it } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { alignTwo, sharedBox } from '../src/lib/align';
import { dither, halftone } from '../src/lib/dots';
import { exhibitLabel } from '../src/lib/exhibit';
import { findLines } from '../src/lib/lines';
import { reduce } from '../src/lib/palette';
import { seeAs } from '../src/lib/sight';
import { makeTiff } from '../src/lib/tiff';
import { measure, type Quad } from '../src/lib/warp';

globalThis.ImageData ??= class { data; constructor(public width: number, public height: number) { this.data = new Uint8ClampedArray(width * height * 4); } } as any;

it('numbers exhibits past Z', () => expect([1, 26, 27, 52, 53, 703].map((n) => exhibitLabel('letter', 'Exhibit', n))).toEqual(['Exhibit A', 'Exhibit Z', 'Exhibit AA', 'Exhibit AZ', 'Exhibit BA', 'Exhibit AAA']));

it('measures through perspective', () => {
  // A camera looking at a wall from an angle: wall mm to picture pixels.
  const see = (x: number, y: number) => { const z = 1 + x * 0.0004 + y * 0.0001; return { x: (300 + x * 1.1 + y * 0.05) / z, y: (200 + y * 1.2 - x * 0.04) / z }; };
  const quad = [see(0, 0), see(297, 0), see(297, 210), see(0, 210)] as Quad;
  const { value, error } = measure(297, 210, quad, see(-200, 400), see(700, 500), 1);
  expect(value).toBeCloseTo(Math.hypot(900, 100), 3);
  expect(error).toBeGreaterThan(1);
});

it('lines up two photos', () => {
  const m = alignTwo([{ x: 10, y: 10 }, { x: 10, y: 110 }], [{ x: 50, y: 60 }, { x: 250, y: 60 }]);
  const at = (x: number, y: number) => [m.a * x - m.b * y + m.x, m.b * x + m.a * y + m.y].map((v) => Math.round(v));
  expect([at(10, 10), at(10, 110)]).toEqual([[50, 60], [250, 60]]);
  const box = sharedBox({ width: 400, height: 300 }, { width: 400, height: 300 }, { a: 1, b: 0, x: 100, y: 0 })!;
  expect(box.x).toBeGreaterThanOrEqual(99); expect(box.w).toBeGreaterThan(290); expect(box.h).toBeGreaterThan(290);
});

it('keeps the right share of ink', () => {
  for (const v of [30, 128, 220]) {
    const grey = new Float32Array(300 * 300).fill(v), want = 1 - v / 255;
    for (const dots of [dither(grey, 300, 300, 'jarvis'), dither(grey, 300, 300, 'floyd'), halftone(grey, 300, 300, 13.3, 22.5)]) {
      expect(Math.abs(dots.reduce((a, b) => a + b, 0) / dots.length - want)).toBeLessThan(0.025);
    }
  }
});

it('writes TIFFs for another program to check', () => {
  const image = new ImageData(700, 333);
  for (let i = 0, r = 1; i < image.data.length; i++) { r = (r * 48271) % 2147483647; image.data[i] = i % 4 === 3 ? 255 : i < 400000 ? r & 255 : (i >> 6) & 255; }
  mkdirSync('tests/output', { recursive: true });
  writeFileSync('tests/output/raw.rgba', image.data);
  return Promise.all([false, true].map(async (grey) => writeFileSync(`tests/output/${grey ? 'grey' : 'rgb'}.tif`, new Uint8Array(await makeTiff(image, 600, grey).arrayBuffer()))));
});

it('reduces colours and keeps a small bright detail', () => {
  const d = new Uint8ClampedArray(400 * 4);
  for (let i = 0; i < 400; i++) d.set(i === 77 ? [255, 0, 0, 255] : i % 2 ? [20, 20, 30, 255] : [235, 235, 225, 255], i * 4);
  const { palette, used, cells } = reduce(d, 8);
  expect(palette).toHaveLength(3); expect(used).toEqual([200, 199, 1]); expect(palette[cells[77]]).toEqual([255, 0, 0]);
});

it('leaves white and grey alone in colour simulation', () => {
  const image = new ImageData(2, 1);
  image.data.set([255, 255, 255, 255, 128, 128, 128, 255]);
  for (const k of ['protan', 'deutan', 'tritan', 'grey']) seeAs(image, k).data.forEach((v, i) => expect(Math.abs(v - image.data[i])).toBeLessThanOrEqual(1));
});

it('finds a line and ignores blank paper', () => {
  const g = new Float32Array(100 * 100).fill(240);
  for (let y = 10; y < 90; y++) for (let x = 48; x < 52; x++) g[y * 100 + x] = 20;
  const out = findLines(g, 100, 100, 2, 60);
  expect(out[50 * 100 + 50]).toBe(1); expect(out[50 * 100 + 10]).toBe(0);
});
