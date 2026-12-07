import type { Point } from './warp';

export interface Move { a: number; b: number; x: number; y: number } // x' = ax - by + x, y' = bx + ay + y
interface Box { width: number; height: number }

/** Turn, scale and shift so two points land on two others. Never stretches. */
export function alignTwo([p, q]: Point[], [u, v]: Point[]): Move {
  const dx = q.x - p.x, dy = q.y - p.y, ex = v.x - u.x, ey = v.y - u.y, d = dx * dx + dy * dy;
  if (d < 4 || ex * ex + ey * ey < 4) throw new Error('Move the two handles further apart.');
  const a = (dx * ex + dy * ey) / d, b = (dx * ey - dy * ex) / d;
  return { a, b, x: u.x - a * p.x + b * p.y, y: u.y - b * p.x - a * p.y };
}

/** A crop that both photos cover, once B has been moved onto A. */
export function sharedBox(A: Box, B: Box, m: Move) {
  const d = m.a * m.a + m.b * m.b;
  const inside = (x: number, y: number) => {
    const u = x - m.x, v = y - m.y, bx = (m.a * u + m.b * v) / d, by = (m.a * v - m.b * u) / d;
    return bx >= -0.5 && by >= -0.5 && bx <= B.width + 0.5 && by <= B.height + 0.5;
  };
  let n = 0, sx = 0, sy = 0;
  for (let i = 0; i <= 60; i++) for (let j = 0; j <= 60; j++) {
    const x = (A.width * i) / 60, y = (A.height * j) / 60;
    if (inside(x, y)) { n++; sx += x; sy += y; }
  }
  if (!n) return undefined;
  // Start at the middle of the overlap and push each edge out until it would leave either photo.
  const box = { l: sx / n, t: sy / n, r: sx / n, b: sy / n };
  const fits = () => box.l >= -0.5 && box.t >= -0.5 && box.r <= A.width + 0.5 && box.b <= A.height + 0.5 && inside(box.l, box.t) && inside(box.r, box.t) && inside(box.l, box.b) && inside(box.r, box.b);
  const step = Math.max(A.width, A.height) / 400;
  for (let grew = true; grew;) {
    grew = false;
    for (const [side, way] of [['l', -1], ['r', 1], ['t', -1], ['b', 1]] as const) {
      const was = box[side];
      box[side] += way * step;
      if (fits()) grew = true; else box[side] = was;
    }
  }
  const w = box.r - box.l, h = box.b - box.t;
  return w * h < A.width * A.height * 0.04 ? undefined : { x: box.l, y: box.t, w, h };
}
