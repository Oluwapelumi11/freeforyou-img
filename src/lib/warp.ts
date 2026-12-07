export interface Point { x: number; y: number }
export type Quad = [Point, Point, Point, Point]; // top left, top right, bottom right, bottom left

/** Solve the perspective transform that takes output corners to the chosen corners. */
function solve(width: number, height: number, quad: Quad): number[] {
  const to: Quad = [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: height }, { x: 0, y: height }];
  const m: number[][] = [];
  to.forEach(({ x, y }, i) => {
    const { x: u, y: v } = quad[i];
    m.push([x, y, 1, 0, 0, 0, -x * u, -y * u, u], [0, 0, 0, x, y, 1, -x * v, -y * v, v]);
  });
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    if (Math.abs(m[p][c]) < 1e-9) throw new Error('Move the corners so they make a four-sided shape.');
    [m[c], m[p]] = [m[p], m[c]];
    for (let r = 0; r < 8; r++) if (r !== c) {
      const f = m[r][c] / m[c][c];
      for (let k = c; k < 9; k++) m[r][k] -= f * m[c][k];
    }
  }
  return m.map((row, i) => row[8] / row[i]);
}

/** Corners must go round without crossing or folding inwards. */
export function isConvex(q: Quad) {
  return q.every((a, i) => {
    const b = q[(i + 1) % 4], c = q[(i + 2) % 4];
    return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) > 1;
  });
}

export function naturalSize(q: Quad, maxEdge: number) {
  const d = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const w = Math.max(d(q[0], q[1]), d(q[3], q[2]));
  const h = Math.max(d(q[0], q[3]), d(q[1], q[2]));
  const s = Math.min(1, maxEdge / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) };
}

/** Pull the area inside four corners out flat. */
export function straighten(src: ImageData, quad: Quad, width: number, height: number): ImageData {
  if (!isConvex(quad)) throw new Error('Move the corners so the lines do not cross.');
  const [a, b, c, d, e, f, g, i] = solve(width, height, quad);
  const out = new ImageData(width, height);
  const s = src.data, o = out.data, W = src.width, H = src.height;
  for (let y = 0, p = 0; y < height; y++) for (let x = 0; x < width; x++, p += 4) {
    const px = x + 0.5, py = y + 0.5;
    const z = g * px + i * py + 1;
    const u = Math.min(W - 1, Math.max(0, (a * px + b * py + c) / z - 0.5));
    const v = Math.min(H - 1, Math.max(0, (d * px + e * py + f) / z - 0.5));
    const x0 = u | 0, y0 = v | 0, tx = u - x0, ty = v - y0;
    const q = (y0 * W + x0) * 4, right = x0 < W - 1 ? 4 : 0, down = y0 < H - 1 ? W * 4 : 0;
    for (let k = 0; k < 3; k++) o[p + k] = (s[q + k] * (1 - tx) + s[q + right + k] * tx) * (1 - ty) + (s[q + down + k] * (1 - tx) + s[q + down + right + k] * tx) * ty;
    o[p + 3] = 255;
  }
  return out;
}

/** Real position of a picture point, given a rectangle of known size lying on the same flat surface. */
export function toSurface(width: number, height: number, quad: Quad): (p: Point) => Point {
  if (!isConvex(quad)) throw new Error('Move the corners so the lines do not cross.');
  const [a, b, c, d, e, f, g, h] = solve(width, height, quad);
  // Inverse of the 3 × 3 transform, up to scale.
  const m = [e - f * h, c * h - b, b * f - c * e, f * g - d, a - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
  const depth = (p: Point) => m[6] * p.x + m[7] * p.y + m[8];
  const side = Math.sign(depth(quad[0]));
  return (p) => {
    const z = depth(p);
    if (z * side <= 0) throw new Error('That point is beyond the flat surface. Move it closer to the reference.');
    return { x: (m[0] * p.x + m[1] * p.y + m[2]) / z, y: (m[3] * p.x + m[4] * p.y + m[5]) / z };
  };
}

/** Distance between two points, with the error expected if every handle is off by `slip` pixels. */
export function measure(width: number, height: number, quad: Quad, from: Point, to: Point, slip: number) {
  const length = (p: Point[]) => {
    const map = toSurface(width, height, p.slice(0, 4) as Quad);
    const s = map(p[4]), t = map(p[5]);
    return Math.hypot(s.x - t.x, s.y - t.y);
  };
  const all = [...quad, from, to];
  const value = length(all);
  let sum = 0;
  all.forEach((p, i) => {
    for (const [x, y] of [[slip, 0], [0, slip]]) {
      const moved = all.slice();
      moved[i] = { x: p.x + x, y: p.y + y };
      sum += (length(moved) - value) ** 2;
    }
  });
  return { value, error: Math.sqrt(sum) };
}
