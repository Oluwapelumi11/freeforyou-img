import { describe, expect, it } from 'vitest';
import { toByteRange } from '../src/lib/limits';
import { readFileSync } from 'node:fs';
import exifr from 'exifr';
import { padJpeg, setJpegDpi } from '../src/lib/jpeg';
import { cleanJpeg, cleanPng } from '../src/lib/metadata';
import { readDetails } from '../src/lib/details';
import { sheetLayout } from '../src/lib/sheet';
import { fitFixedSize, fitToRange } from '../src/lib/fit';
import { stampText } from '../src/lib/stamp';

const jfif = (n: number) => { const b = new Uint8Array(n); b.set([0xff, 0xd8, 0xff, 0xe0, 0, 16]); return b; };

describe('limits', () => {
  it('passes under both meanings of KB', () => expect(toByteRange(20, 50)).toEqual({ ok: true, range: { min: 20480, max: 50000 } }));
  it('rejects impossible input', () => {
    for (const [a, b] of [[50, 50], [0, NaN], [0, 1], [-1, 50], [60, 50]]) expect(toByteRange(a, b).ok).toBe(false);
  });
});

describe('padJpeg', () => {
  it('reaches the minimum with valid segments for every awkward size', () => {
    for (const gap of [1, 3, 4, 5, 65536, 65537, 65538, 65540, 65541, 131074, 131076, 200000]) {
      const out = padJpeg(jfif(100), 100 + gap);
      expect(out.length).toBe(100 + Math.max(gap, 4));
      let p = 20;
      while (out[p] === 0xff && out[p + 1] === 0xfe) p += 2 + ((out[p + 2] << 8) | out[p + 3]);
      expect(out.length - p).toBe(80);
    }
  });
});

describe('fitToRange', () => {
  const fake = (bpp: number) => async (s: { width: number; height: number }, q: number) => jfif(Math.max(600, Math.round((s.width * s.height * bpp * q) / 800)));
  it('always lands in range', async () => {
    for (const bpp of [0.1, 1, 8]) for (const [min, max] of [[0, 3000], [10240, 20000], [20480, 50000], [0, 500000]]) {
      const r = await fitToRange({ width: 4000, height: 3000 }, { min, max }, fake(bpp));
      expect(r.bytes.length).toBeGreaterThanOrEqual(min);
      expect(r.bytes.length).toBeLessThanOrEqual(max);
    }
  });
  it('pads a picture that is too small', async () => {
    const r = await fitToRange({ width: 50, height: 50 }, { min: 20480, max: 50000 }, fake(1));
    expect(r).toMatchObject({ width: 50, padded: true });
    expect(r.bytes.length).toBe(20480);
  });
});

it('writes the stamp sentence', () => {
  expect(stampText('For flat rental', 'Acme Homes', '2026-12-07')).toBe('For flat rental only to Acme Homes, 7 Dec 2026');
  expect(stampText('For KYC only', '', '')).toBe('For KYC only');
});

it('keeps exact dimensions or explains why not', async () => {
  const enc = async (_: unknown, q: number) => jfif(q * 1000);
  expect((await fitFixedSize({ width: 9, height: 9 }, { min: 0, max: 50000 }, enc)).bytes.length).toBeGreaterThan(47000);
  await expect(fitFixedSize({ width: 9, height: 9 }, { min: 0, max: 5000 }, enc)).rejects.toThrow('about 10 KB');
});

it('writes DPI with or without a JFIF header', () => {
  const j = jfif(100); j.set([0x4a, 0x46, 0x49, 0x46], 6);
  for (const [input, size] of [[j, 100], [new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0, 2, 0xff, 0xd9]), 26]] as const) {
    const out = setJpegDpi(input, 300);
    expect(out.length).toBe(size);
    expect([...out.subarray(13, 18)]).toEqual([1, 1, 44, 1, 44]);
  }
});

it('reads iPhone details, and never reports an unreadable file as empty', async () => {
  const heic = readFileSync('tests/fixtures/phone.heic');
  expect((await readDetails(new Blob([heic])))?.latitude).toBeCloseTo(6.45);
  expect(await readDetails(new Blob(['xxxxftypheic nothing useful']))).toBeUndefined();
});

describe('metadata removal', () => {
  const photo = new Uint8Array(readFileSync('tests/fixtures/phone.jpg'));
  it('removes location, comments and trailing data but keeps the rotation', async () => {
    expect((await exifr.gps(photo)).latitude).toBeCloseTo(6.45);
    const withVideo = new Uint8Array([...photo, ...new TextEncoder().encode('hidden video')]);
    const out = cleanJpeg(withVideo, 6);
    expect(await exifr.gps(out)).toBeUndefined();
    expect(await exifr.parse(out, { translateValues: false })).toEqual({ Orientation: 6 });
    const text = new TextDecoder('latin1').decode(out);
    for (const secret of ['TestPhone', 'secret note', 'hidden video', '2026:03']) expect(text).not.toContain(secret);
  });
  it('keeps only drawing chunks in a PNG', () => {
    const chunk = (t: string, n: number) => [0, 0, 0, n, ...new TextEncoder().encode(t), ...new Array(n + 4).fill(7)];
    const sig = [0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10];
    const out = cleanPng(new Uint8Array([...sig, ...chunk('IHDR', 13), ...chunk('tEXt', 5), ...chunk('eXIf', 9), ...chunk('IDAT', 3), ...chunk('IEND', 0), 1, 2]));
    expect([...out]).toEqual([...sig, ...chunk('IHDR', 13), ...chunk('IDAT', 3), ...chunk('IEND', 0)]);
  });
});

it('lays out passport photos', () => {
  expect(sheetLayout([1200, 1800], [413, 531], 24, 12)).toMatchObject({ width: 1800, cols: 4, rows: 2 });
  expect(sheetLayout([1200, 1800], [600, 600], 24, 12)).toMatchObject({ cols: 1, rows: 2 });
  expect(sheetLayout([1200, 1800], [3000, 3000], 24, 12)).toMatchObject({ cols: 0 });
});
