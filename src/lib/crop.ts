import { makeCanvas, resize } from './image';
import type { Size } from './fit';

/** Drag, zoom or use arrow keys to choose the part of a photo that is kept. */
export function createCropper(view: HTMLCanvasElement, zoom: HTMLInputElement, changed: () => void) {
  let source: HTMLCanvasElement | undefined;
  let aspect = 1;
  let whole = false; // show the whole photo on white instead of cropping
  let cx = 0.5;
  let cy = 0.5;

  function area() {
    const { width: w, height: h } = source!;
    const z = Number(zoom.value) || 1;
    const aw = Math.min(w, h * aspect) / z;
    const ah = aw / aspect;
    cx = Math.min(1 - aw / w / 2, Math.max(aw / w / 2, cx));
    cy = Math.min(1 - ah / h / 2, Math.max(ah / h / 2, cy));
    return { x: cx * w - aw / 2, y: cy * h - ah / 2, w: aw, h: ah };
  }
  function paint(ctx: CanvasRenderingContext2D) {
    const { width: W, height: H } = ctx.canvas;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    if (whole) {
      const s = Math.min(W / source!.width, H / source!.height);
      const w = Math.max(1, Math.round(source!.width * s)), h = Math.max(1, Math.round(source!.height * s));
      ctx.drawImage(resize(source!, { width: w, height: h }), (W - w) / 2, (H - h) / 2, w, h);
    } else {
      const a = area();
      ctx.drawImage(source!, a.x, a.y, a.w, a.h, 0, 0, W, H);
    }
  }
  function draw() {
    if (!source) return;
    view.width = aspect >= 1 ? 720 : Math.max(1, Math.round(720 * aspect));
    view.height = aspect >= 1 ? Math.max(1, Math.round(720 / aspect)) : 720;
    paint(view.getContext('2d')!);
  }
  function move(dx: number, dy: number) {
    if (!source || whole) return;
    const a = area();
    cx -= (dx * a.w) / source.width;
    cy -= (dy * a.h) / source.height;
    draw();
    changed();
  }
  let last: { id: number; x: number; y: number } | undefined;
  view.addEventListener('pointerdown', (e) => { if (last) return; view.setPointerCapture(e.pointerId); last = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  view.addEventListener('pointermove', (e) => {
    if (last?.id !== e.pointerId) return;
    const box = view.getBoundingClientRect();
    move((e.clientX - last.x) / box.width, (e.clientY - last.y) / box.height);
    last = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  for (const type of ['pointerup', 'pointercancel'] as const) view.addEventListener(type, (e) => { if (last?.id === e.pointerId) last = undefined; });
  view.addEventListener('keydown', (e) => {
    const step = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key];
    if (step) { e.preventDefault(); move(step[0], step[1]); }
  });
  zoom.addEventListener('input', () => { draw(); changed(); });

  return {
    open(canvas: HTMLCanvasElement) { source = canvas; cx = cy = 0.5; zoom.value = '1'; draw(); },
    shape(next: number, showWhole = false) { aspect = next; whole = showWhole; zoom.disabled = whole; draw(); },
    /** How many source pixels are available across the output width. */
    sourceWidth: () => (whole ? Infinity : area().w),
    render({ width, height }: Size) {
      const a = whole ? undefined : area();
      if (a && a.w > width * 2) {
        // Crop at full size first, then shrink in steps to keep fine detail.
        const big = makeCanvas(Math.round(a.w), Math.max(1, Math.round(a.h)));
        paint(big.ctx);
        return resize(big.canvas, { width, height });
      }
      const { canvas, ctx } = makeCanvas(width, height);
      paint(ctx);
      return canvas;
    },
  };
}
