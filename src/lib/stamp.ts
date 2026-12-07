export interface StampOptions { text: string; strength: number; size: number }

/** Repeat the text diagonally over the whole picture, so cropping cannot remove it. */
export function drawStamp(ctx: CanvasRenderingContext2D, { text, strength, size }: StampOptions) {
  const { width, height } = ctx.canvas;
  const diagonal = Math.hypot(width, height);
  let px = (Math.min(width, height) * size) / 100;
  ctx.save();
  ctx.font = `700 ${px}px "Atkinson Hyperlegible Next Variable", Arial, sans-serif`;
  // Shrink long text until a whole copy is readable inside the picture.
  const room = Math.min(width, height) * 1.05;
  const measured = ctx.measureText(text).width;
  if (measured > room) {
    px *= room / measured;
    ctx.font = `700 ${px}px "Atkinson Hyperlegible Next Variable", Arial, sans-serif`;
  }
  const step = ctx.measureText(text).width + px * 1.6;
  const line = px * 2.6;
  ctx.translate(width / 2, height / 2);
  ctx.rotate(-Math.PI / 7);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = px * 0.16;
  ctx.globalAlpha = strength / 100;
  // A white edge around dark ink stays readable on light and dark parts of the card.
  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#0b2f8a';
  const rows = Math.ceil(diagonal / 2 / line);
  const cols = Math.ceil(diagonal / 2 / step) + 1;
  for (let r = -rows; r <= rows; r++) {
    for (let c = -cols; c <= cols; c++) {
      const x = c * step + (r % 2 ? step / 2 : 0);
      ctx.strokeText(text, x, r * line);
      ctx.fillText(text, x, r * line);
    }
  }
  ctx.restore();
}

export function stampText(purpose: string, recipient: string, date: string) {
  const to = recipient.trim() ? ` to ${recipient.trim()}` : '';
  const when = date ? `, ${new Date(`${date}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : '';
  return `${purpose.trim() || 'Copy'} only${to}${when}`.replace(/\bonly only\b/i, 'only');
}
