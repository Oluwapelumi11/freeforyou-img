import { createHandles, outline } from './handles';
import type { Quad } from './warp';

/** Lets someone drag four corners onto a document. */
export function createCorners(view: HTMLCanvasElement, changed: () => void) {
  const handles = createHandles(view, {
    changed,
    start({ width, height }) {
      const x = width * 0.06, y = height * 0.06, r = width - x, b = height - y;
      return [{ x, y }, { x: r, y }, { x: r, y: b }, { x, y: b }];
    },
    paint(ctx, points) {
      outline(ctx, points);
      ctx.rect(0, 0, view.width, view.height);
      ctx.fillStyle = 'rgba(21,25,42,.5)';
      ctx.fill('evenodd');
      outline(ctx, points);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#1551d4';
      ctx.stroke();
    },
  });
  return { open: handles.open, quad: () => handles.points() as Quad };
}
