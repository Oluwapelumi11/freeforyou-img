import type { Point } from './warp';

export interface Axis { from: number; to: number; log: boolean }

/** Turn picture positions into graph values. Two known points on each axis; the graph may be tilted. */
export function readPlot([x1, x2, y1, y2]: Point[], X: Axis, Y: Axis): (p: Point) => [number, number] {
  const ex = { x: x2.x - x1.x, y: x2.y - x1.y }, ey = { x: y2.x - y1.x, y: y2.y - y1.y };
  const det = ex.x * ey.y - ex.y * ey.x;
  if (Math.abs(det) < 0.1 * Math.hypot(ex.x, ex.y) * Math.hypot(ey.x, ey.y) || !det) throw new Error('The axis points are too close together or in one line. Undo and mark them again.');
  for (const a of [X, Y]) {
    if (!Number.isFinite(a.from) || !Number.isFinite(a.to) || a.from === a.to) throw new Error('Enter two different values for each axis.');
    if (a.log && (a.from <= 0 || a.to <= 0)) throw new Error('A log axis needs values above zero.');
  }
  const along = (a: Axis, t: number) => (a.log ? a.from * (a.to / a.from) ** t : a.from + (a.to - a.from) * t);
  return (p) => [
    along(X, ((p.x - x1.x) * ey.y - (p.y - x1.y) * ey.x) / det),
    along(Y, (ex.x * (p.y - y1.y) - ex.y * (p.x - y1.x)) / det),
  ];
}
