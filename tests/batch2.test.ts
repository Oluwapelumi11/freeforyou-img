import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { findSeam, type Rows } from '../src/lib/stitch';
import { inspect } from '../src/lib/inspect';
import { makePdf } from '../src/lib/pdf';
import { isConvex, naturalSize, straighten, type Quad } from '../src/lib/warp';
import { cleanPaper } from '../src/lib/paper';

globalThis.ImageData ??= class { data; constructor(public width: number, public height: number) { this.data = new Uint8ClampedArray(width * height * 4); } } as any;
const jpg = new Uint8Array(readFileSync('tests/fixtures/phone.jpg'));

/** A fake phone screen: clock, app bar, a window onto a long chat, then a message box. */
function screen(scroll: number, clock: number): Rows {
  const H = 1000, cells = new Uint8Array(H * 48);
  const chat = (y: number, c: number) => (Math.floor(y / 30) % 3 === 2 ? 240 : (Math.imul(Math.floor(y / 5) * 48 + c, 2654435761) >>> 24));
  for (let y = 0; y < H; y++) for (let c = 0; c < 48; c++) cells[y * 48 + c] = y < 40 ? (c < 8 ? clock : 20) : y < 130 ? 60 + (c % 5) * 9 : y >= 920 ? 200 - (y % 7) * 8 : chat(y - 130 + scroll, c);
  return { height: H, cells };
}
describe('joining screenshots', () => {
  it('finds the overlap for small and large scrolls', () => {
    for (const scroll of [50, 333, 600, 740]) {
      const s = findSeam(screen(0, 90), screen(scroll, 200));
      expect(s.matched).toBe(true);
      // First new row of B must be the one after A's last: chat row = y - 130 + scroll.
      expect(s.startB - 130 + scroll).toBe(s.cutA - 130);
    }
  });
  it('does not invent an overlap', () => expect(findSeam(screen(0, 1), screen(5000, 1))).toEqual({ cutA: 1000, startB: 0, matched: false }));
});

describe('inspect', () => {
  it('accepts a normal photo', () => expect(inspect(jpg, 'me.jpg').issues).toEqual([]));
  it('spots wrong endings, cut-off files and web pages', () => {
    expect(inspect(jpg, 'me.png').issues[0]).toContain('really a JPG');
    expect(inspect(jpg.slice(0, 9000), 'me.jpg').issues[0]).toContain('end of the file is missing');
    expect(inspect(new TextEncoder().encode('<!DOCTYPE html><p>'), 'me.jpg').type).toBe('web page');
    expect(inspect(new Uint8Array(), 'me.jpg').issues[0]).toContain('empty');
  });
});

it('writes a PDF whose index points at real objects', () => {
  const pdf = makePdf([1, 2].map(() => ({ width: 595, height: 842, images: [{ jpeg: jpg, width: 1200, height: 900, x: 10, y: 10, w: 100, h: 75 }] })));
  const text = Buffer.from(pdf).toString('latin1');
  const start = Number(text.match(/startxref\n(\d+)/)![1]);
  const entries = [...text.slice(start).matchAll(/(\d{10}) 00000 n/g)];
  expect(entries.length).toBe(8);
  entries.forEach((m, i) => expect(text.slice(Number(m[1])).startsWith(`${i + 1} 0 obj`)).toBe(true));
});

describe('straighten', () => {
  const src = new ImageData(100, 80);
  for (let y = 0; y < 80; y++) for (let x = 0; x < 100; x++) src.data.set([x * 2, y * 3, 0, 255], (y * 100 + x) * 4);
  it('returns the same picture for the full frame', () => {
    const q: Quad = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 80 }, { x: 0, y: 80 }];
    expect(naturalSize(q, 999)).toEqual({ width: 100, height: 80 });
    expect([...straighten(src, q, 100, 80).data]).toEqual([...src.data]);
  });
  it('maps a tilted shape corner to corner, and refuses crossed corners', () => {
    const q: Quad = [{ x: 20, y: 10 }, { x: 90, y: 20 }, { x: 80, y: 70 }, { x: 10, y: 60 }];
    const out = straighten(src, q, 200, 200).data;
    expect(out[0]).toBeGreaterThan(36); expect(out[0]).toBeLessThan(44);
    expect(Math.abs(out[(199 * 200 + 199) * 4] - 159)).toBeLessThan(4);
    expect(isConvex([q[0], q[2], q[1], q[3]])).toBe(false);
  });
});

it('turns shaded paper white and keeps ink dark', () => {
  const img = new ImageData(400, 400);
  for (let y = 0; y < 400; y++) for (let x = 0; x < 400; x++) { const p = 230 - x * 0.3; const v = y % 40 < 5 ? p * 0.25 : p; img.data.set([v, v, v * 0.9, 255], (y * 400 + x) * 4); }
  cleanPaper(img, 'colour');
  for (const x of [5, 200, 395]) { expect(img.data[(20 * 400 + x) * 4 + 2]).toBeGreaterThan(248); expect(img.data[(42 * 400 + x) * 4]).toBeLessThan(60); }
});
