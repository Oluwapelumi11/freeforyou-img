import type { Point } from './warp';

interface Options {
  /** Where the handles begin, in picture pixels. */
  start: (canvas: HTMLCanvasElement) => Point[];
  /** Draw lines under the handles. Points are in view pixels. */
  paint: (ctx: CanvasRenderingContext2D, points: Point[], scale: number) => void;
  changed: () => void;
}

/** Draggable points on a picture, with a magnifier. Tab moves between points, arrow keys nudge. */
export function createHandles(view: HTMLCanvasElement, { start, paint, changed }: Options) {
  let source: HTMLCanvasElement | undefined;
  let points: Point[] = [];
  let active = 0;
  let pointer: { id: number; dx: number; dy: number } | undefined;

  function draw() {
    if (!source) return;
    const ctx = view.getContext('2d')!;
    const s = view.width / source.width;
    ctx.drawImage(source, 0, 0, view.width, view.height);
    const shown = points.map((p) => ({ x: p.x * s, y: p.y * s }));
    paint(ctx, shown, s);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1551d4';
    shown.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 20, 0, 7);
      ctx.fillStyle = i === active ? 'rgba(21,81,212,.55)' : 'rgba(255,255,255,.6)';
      ctx.fill();
      ctx.stroke();
    });
    if (pointer) magnify(ctx, source, points[active], s);
  }
  const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));
  const at = (e: PointerEvent) => {
    const r = view.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * source!.width, y: ((e.clientY - r.top) / r.height) * source!.height };
  };
  view.addEventListener('pointerdown', (e) => {
    if (!source || pointer) return;
    const p = at(e);
    const far = points.map((q) => Math.hypot(q.x - p.x, q.y - p.y));
    active = far.indexOf(Math.min(...far));
    // Keep the gap between finger and handle, so the spot is not hidden or made to jump.
    pointer = { id: e.pointerId, dx: points[active].x - p.x, dy: points[active].y - p.y };
    view.setPointerCapture(e.pointerId);
    draw();
  });
  view.addEventListener('pointermove', (e) => {
    if (pointer?.id !== e.pointerId || !source) return;
    const p = at(e);
    points[active] = { x: clamp(p.x + pointer.dx, source.width), y: clamp(p.y + pointer.dy, source.height) };
    draw();
    changed();
  });
  for (const type of ['pointerup', 'pointercancel'] as const) view.addEventListener(type, (e) => { if (pointer?.id === e.pointerId) { pointer = undefined; draw(); } });
  view.addEventListener('keydown', (e) => {
    if (!source) return;
    const next = active + (e.shiftKey ? -1 : 1);
    if (e.key === 'Tab' && next >= 0 && next < points.length) { e.preventDefault(); active = next; draw(); return; }
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    const step = Math.max(source.width, source.height) / (e.shiftKey ? 1000 : 200);
    points[active] = { x: clamp(points[active].x + d[0] * step, source.width), y: clamp(points[active].y + d[1] * step, source.height) };
    draw();
    changed();
  });
  return {
    open(canvas: HTMLCanvasElement) {
      source = canvas;
      active = 0;
      const s = 900 / Math.max(canvas.width, canvas.height);
      view.width = Math.max(1, Math.round(canvas.width * s));
      view.height = Math.max(1, Math.round(canvas.height * s));
      points = start(canvas);
      draw();
    },
    points: () => points,
    draw,
  };
}

export function outline(ctx: CanvasRenderingContext2D, points: Point[], close = true) {
  ctx.beginPath();
  points.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p.x, p.y));
  if (close) ctx.closePath();
}

/** A close-up of the spot under a finger, drawn in the far corner. */
export function magnify(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, p: Point, s: number) {
  const view = ctx.canvas, r = Math.min(120, view.width / 4, view.height / 4), reach = r / (s * 3);
  const x = p.x * s < view.width / 2 ? view.width - r - 8 : r + 8, y = p.y * s < view.height / 2 ? view.height - r - 8 : r + 8;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.clip();
  ctx.drawImage(source, p.x - reach, p.y - reach, reach * 2, reach * 2, x - r, y - r, r * 2, r * 2);
  for (const [colour, width] of [['#fff', 4], ['#1551d4', 2]] as const) {
    ctx.beginPath();
    ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#15192a';
  ctx.stroke();
}
