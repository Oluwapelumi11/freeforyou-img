import { makeCanvas, resize } from './image';

let worker: Worker | undefined;
let nextId = 0;

/** How much of each pixel belongs to the person, 0 to 255, at the picture's own size. */
export async function findPerson(canvas: HTMLCanvasElement): Promise<Uint8ClampedArray> {
  const s = 512 / Math.min(canvas.width, canvas.height), fit = (v: number) => Math.min(1024, Math.max(32, Math.round((v * s) / 32) * 32));
  const width = fit(canvas.width), height = fit(canvas.height), small = makeCanvas(width, height);
  small.ctx.drawImage(s < 1 ? resize(canvas, { width, height }) : canvas, 0, 0, width, height);
  const image = small.ctx.getImageData(0, 0, width, height);
  worker ??= new Worker(new URL('./cutout.worker.ts', import.meta.url), { type: 'module' });
  const w = worker, id = nextId++;
  const mask = await new Promise<Float32Array>((resolve, reject) => {
    const failed = () => { done(); if (worker === w) worker = undefined; w.terminate(); reject(new Error('The background remover could not load. Check your connection and try again.')); };
    const heard = ({ data }: MessageEvent) => { if (data.id !== id) return; if (data.error) failed(); else { done(); resolve(data.mask); } };
    const done = () => { w.removeEventListener('message', heard); w.removeEventListener('error', failed); };
    w.addEventListener('message', heard);
    w.addEventListener('error', failed);
    w.postMessage({ id, image });
  });
  for (let i = 0; i < mask.length; i++) { image.data.fill(mask[i] * 255, i * 4, i * 4 + 3); image.data[i * 4 + 3] = 255; }
  small.ctx.putImageData(image, 0, 0);
  const full = makeCanvas(canvas.width, canvas.height);
  full.ctx.drawImage(small.canvas, 0, 0, canvas.width, canvas.height);
  return full.ctx.getImageData(0, 0, canvas.width, canvas.height).data.filter((_, i) => i % 4 === 0);
}

/** Average over a square around each pixel, in one quick pass each way. */
export function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  let from = src;
  for (const [count, length, step, next] of [[h, w, 1, w], [w, h, w, 1]]) {
    const out = new Float32Array(src.length);
    for (let line = 0; line < count; line++) {
      const at = line * next, get = (i: number) => from[at + Math.min(length - 1, Math.max(0, i)) * step];
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += get(i);
      for (let i = 0; i < length; i++) { out[at + i * step] = sum / (2 * r + 1); sum += get(i + r + 1) - get(i - r); }
    }
    from = out;
  }
  return from;
}

/** Put the person on a plain colour, taking the old background's tint out of hair and edges. */
export function replaceBackground(image: ImageData, mask: Uint8ClampedArray, colour: number[]) {
  const { data, width: w, height: h } = image, n = w * h, r = Math.max(3, Math.round(Math.max(w, h) / 80));
  const a = Float32Array.from(mask, (v) => Math.min(1, Math.max(0, (v / 255 - 0.04) / 0.92)));
  const near = boxBlur(a, w, h, r);
  for (let c = 0; c < 3; c++) {
    const inside = new Float32Array(n), outside = new Float32Array(n);
    for (let i = 0; i < n; i++) { const v = data[i * 4 + c]; inside[i] = v * a[i]; outside[i] = v * (1 - a[i]); }
    const F = boxBlur(inside, w, h, r), B = boxBlur(outside, w, h, r);
    for (let i = 0; i < n; i++) {
      const t = a[i], v = data[i * 4 + c];
      if (t >= 1) continue;
      const f = F[i] / Math.max(near[i], 1e-4), b = B[i] / Math.max(1 - near[i], 1e-4);
      const person = Math.min(255, Math.max(0, f + t * (v - t * f - (1 - t) * b)));
      data[i * 4 + c] = t * person + (1 - t) * colour[c];
    }
  }
}
