import { makeCanvas } from './image';
import { toBytes } from './outcome';
import { mmToPt, type PdfImage } from './pdf';

export interface Line { text: string; pt: number; bold?: boolean; most?: number } // most = lines before it is cut short
const DPI = 220;
const FONT = '"Atkinson Hyperlegible Next Variable", Arial, sans-serif';

/** Text drawn as a picture, so names in any language print correctly. Positions in mm. */
export async function textBlock(lines: Line[], x: number, y: number, width: number, align: 'left' | 'center' | 'right' = 'left'): Promise<{ image: PdfImage; height: number }> {
  const px = (mm: number) => (mm / 25.4) * DPI;
  const { ctx: probe } = makeCanvas(1, 1);
  const W = Math.round(px(width));
  const rows: { text: string; font: string; size: number; y: number }[] = [];
  let at = 0;
  for (const { text, pt, bold, most = 3 } of lines) {
    if (!text.trim()) continue;
    const size = (pt / 72) * DPI;
    probe.font = `${bold ? 750 : 400} ${size}px ${FONT}`;
    const wrapped = [''];
    for (let word of text.trim().split(/\s+/)) {
      const joined = wrapped.at(-1) ? `${wrapped.at(-1)} ${word}` : word;
      if (probe.measureText(joined).width <= W) { wrapped[wrapped.length - 1] = joined; continue; }
      if (wrapped.at(-1)) wrapped.push('');
      while (probe.measureText(word).width > W && word.length > 1) { // a word wider than the column
        let n = word.length - 1;
        while (n > 1 && probe.measureText(word.slice(0, n)).width > W) n--;
        wrapped[wrapped.length - 1] = word.slice(0, n);
        wrapped.push('');
        word = word.slice(n);
      }
      wrapped[wrapped.length - 1] = word;
    }
    if (wrapped.length > most) {
      wrapped.length = most;
      let last = wrapped[most - 1];
      while (last && probe.measureText(`${last}…`).width > W) last = last.slice(0, -1);
      wrapped[most - 1] = `${last}…`;
    }
    for (const row of wrapped) { rows.push({ text: row, font: probe.font, size, y: at }); at += size * 1.3; }
  }
  const { canvas, ctx } = makeCanvas(W, Math.max(1, Math.ceil(at)));
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#15192a';
  ctx.textBaseline = 'middle';
  ctx.textAlign = align;
  for (const r of rows) { ctx.font = r.font; ctx.fillText(r.text, align === 'left' ? 0 : align === 'right' ? W : W / 2, r.y + r.size * 0.65); }
  const height = (canvas.height / DPI) * 25.4;
  return { height, image: { jpeg: await toBytes(canvas, 0.9), width: canvas.width, height: canvas.height, x: mmToPt(x), y: mmToPt(y), w: mmToPt(width), h: mmToPt(height) } };
}

/** Place a JPEG inside a box given in mm, keeping its shape. */
export function placeImage({ bytes, width, height }: { bytes: Uint8Array; width: number; height: number }, x: number, y: number, w: number, h: number): PdfImage {
  const s = Math.min(w / width, h / height);
  return { jpeg: bytes, width, height, x: mmToPt(x + (w - width * s) / 2), y: mmToPt(y + (h - height * s) / 2), w: mmToPt(width * s), h: mmToPt(height * s) };
}
