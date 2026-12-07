export type Rgb = [number, number, number];
const linear = (v: number) => (v <= 10.3 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4);
/** Lab, where equal distances look about equally different. */
export function toLab([r, g, b]: Rgb): Rgb {
  const R = linear(r), G = linear(g), B = linear(b);
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047), y = f(0.2126 * R + 0.7152 * G + 0.0722 * B), z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** Reduce a small picture to a few colours. Always gives the same answer for the same picture. */
export function reduce(data: Uint8ClampedArray, count: number): { palette: Rgb[]; cells: Uint8Array; used: number[] } {
  const n = data.length / 4, rgb: Rgb[] = [], lab: Rgb[] = [];
  for (let i = 0; i < n; i++) { rgb.push([data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]); lab.push(toLab(rgb[i])); }
  const far = (a: Rgb, b: Rgb) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  // Begin with the colours that differ most, so a small bright detail gets a thread of its own.
  const centres: Rgb[] = [lab[0]], near = lab.map((p) => far(p, lab[0]));
  while (centres.length < count) {
    let best = 0;
    for (let i = 1; i < n; i++) if (near[i] > near[best]) best = i;
    if (near[best] < 4) break; // no visibly different colours left
    centres.push(lab[best]);
    for (let i = 0; i < n; i++) near[i] = Math.min(near[i], far(lab[i], lab[best]));
  }
  let cells = new Uint8Array(n);
  let sums: number[][] = [];
  for (let turn = 0; turn < 12; turn++) {
    sums = centres.map(() => [0, 0, 0, 0, 0, 0, 0]);
    for (let i = 0; i < n; i++) {
      let k = 0, d = Infinity;
      for (let c = 0; c < centres.length; c++) { const e = far(lab[i], centres[c]); if (e < d) { d = e; k = c; } }
      cells[i] = k;
      const s = sums[k];
      s[0]++;
      for (let j = 0; j < 3; j++) { s[1 + j] += lab[i][j]; s[4 + j] += rgb[i][j]; }
    }
    sums.forEach((s, c) => { if (s[0]) centres[c] = [s[1] / s[0], s[2] / s[0], s[3] / s[0]]; });
  }
  const order = sums.map((_, c) => c).filter((c) => sums[c][0]).sort((a, b) => sums[b][0] - sums[a][0]);
  const place = new Map(order.map((c, i) => [c, i]));
  cells = cells.map((c) => place.get(c)!);
  return { cells, used: order.map((c) => sums[c][0]), palette: order.map((c) => [4, 5, 6].map((j) => Math.round(sums[c][j] / sums[c][0])) as Rgb) };
}
