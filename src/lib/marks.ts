import { magnify } from './handles';
import type { Point } from './warp';

interface Options {
  paint: (ctx: CanvasRenderingContext2D, points: Point[]) => void; // points in view pixels
  changed: () => void;
  added?: (index: number) => void;
  removed?: (index: number) => void;
  /** Points before this number cannot be removed by tapping them. */
  fixed?: number;
  most?: number;
}

/** Tap to add a mark, tap a mark to remove it. Press and slide to aim with the magnifier. */
export function createMarks(view: HTMLCanvasElement, { paint, changed, added, removed, fixed = 0, most = 2000 }: Options) {
  let source: HTMLCanvasElement | undefined;
  let points: Point[] = [];
  let aim: Point | undefined;
  let finger: number | undefined;
  const scale = () => view.width / source!.width;

  function draw() {
    if (!source) return;
    const ctx = view.getContext('2d')!, s = scale();
    ctx.drawImage(source, 0, 0, view.width, view.height);
    paint(ctx, points.map((p) => ({ x: p.x * s, y: p.y * s })));
    if (!aim) return;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1551d4';
    ctx.beginPath();
    ctx.arc(aim.x * s, aim.y * s, 16, 0, 7);
    ctx.stroke();
    magnify(ctx, source, aim, s);
  }
  const at = (e: PointerEvent) => {
    const r = view.getBoundingClientRect(), clamp = (v: number) => Math.min(1, Math.max(0, v));
    return { x: clamp((e.clientX - r.left) / r.width) * source!.width, y: clamp((e.clientY - r.top) / r.height) * source!.height };
  };
  function use(p: Point, tapped = true) {
    const near = tapped ? points.findIndex((q, i) => i >= fixed && Math.hypot(q.x - p.x, q.y - p.y) * scale() < 12) : -1;
    if (near >= 0) { points.splice(near, 1); removed?.(near); } else if (points.length < most) { points.push(p); added?.(points.length - 1); }
    draw();
    changed();
  }
  let began: Point | undefined;
  view.addEventListener('pointerdown', (e) => {
    if (!source || finger !== undefined) return;
    finger = e.pointerId;
    began = aim = at(e);
    view.setPointerCapture(e.pointerId);
    draw();
  });
  view.addEventListener('pointermove', (e) => { if (finger === e.pointerId && source) { aim = at(e); draw(); } });
  view.addEventListener('pointerup', (e) => {
    if (finger !== e.pointerId || !source) return;
    const p = at(e);
    finger = aim = undefined;
    use(p, Math.hypot(p.x - began!.x, p.y - began!.y) * scale() < 10);
  });
  view.addEventListener('pointercancel', (e) => { if (finger === e.pointerId) { finger = aim = undefined; draw(); } });
  view.addEventListener('keydown', (e) => {
    if (!source) return;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (d) {
      const step = Math.max(source.width, source.height) / (e.shiftKey ? 1000 : 100), p = aim ?? { x: source.width / 2, y: source.height / 2 };
      aim = { x: Math.min(source.width, Math.max(0, p.x + d[0] * step)), y: Math.min(source.height, Math.max(0, p.y + d[1] * step)) };
      draw();
    } else if (e.key === 'Enter' && aim) use({ ...aim }); else return;
    e.preventDefault();
  });
  view.addEventListener('blur', () => { if (finger === undefined) { aim = undefined; draw(); } });
  return {
    open(canvas: HTMLCanvasElement) {
      source = canvas;
      points = [];
      const s = 1200 / Math.max(canvas.width, canvas.height);
      view.width = Math.max(1, Math.round(canvas.width * s));
      view.height = Math.max(1, Math.round(canvas.height * s));
      draw();
    },
    undo() { if (points.length) { points.pop(); removed?.(points.length); draw(); changed(); } },
    points: () => points,
    draw,
  };
}

/** A numbered or plain dot that stays visible on any background. */
export function dot(ctx: CanvasRenderingContext2D, { x, y }: Point, r: number, colour: string, text = '') {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 7);
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.lineWidth = r * 0.22;
  ctx.strokeStyle = '#fff';
  ctx.stroke();
  if (!text) return;
  ctx.font = `700 ${r * (text.length > 2 ? 0.85 : 1.15)}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(text, x, y + r * 0.06);
}
