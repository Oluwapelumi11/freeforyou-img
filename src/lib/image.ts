import type { Size } from './fit';

const MAX_PIXELS = 16_000_000; // iPhone Safari refuses larger canvases

export function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser could not open the picture. Close some tabs and try again.');
  ctx.imageSmoothingQuality = 'high';
  return { canvas, ctx };
}

const looksHeic = async (file: Blob) => {
  const head = new TextDecoder('latin1').decode(await file.slice(4, 12).arrayBuffer());
  return /^ftyp(hei|hev|mif1|msf1)/.test(head);
};

/** Safari opens iPhone photos itself. Other browsers need a decoder, loaded only when required. */
export async function heicToJpeg(file: Blob, quality = 0.95): Promise<Blob> {
  const { heicTo } = await import('heic-to/csp').catch(() => {
    throw new Error('The iPhone photo reader could not load. Check your connection and try again.');
  });
  let timer = 0;
  const late = new Promise<never>((_, reject) => { timer = window.setTimeout(() => reject(new Error('timeout')), 60_000); });
  try {
    return await Promise.race([heicTo({ blob: file, type: 'image/jpeg', quality }), late]);
  } catch {
    throw new Error('This iPhone photo could not be opened. It may be damaged or not fully copied.');
  } finally {
    clearTimeout(timer);
  }
}

export async function decode(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
    return img;
  } catch {
    if (await looksHeic(file)) return decode(await heicToJpeg(file));
    throw new Error('This file could not be opened as a picture. Choose a JPG, PNG, WebP or HEIC file.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Open a picture upright, on white, at a size this device can handle. */
export async function loadImage(file: File, maxEdge = Infinity, seeThrough = false): Promise<HTMLCanvasElement> {
  const img = await decode(file);
  const { naturalWidth: w, naturalHeight: h } = img;
  if (!w || !h) throw new Error('This picture has no set size. Choose a JPG, PNG or WebP file.');
  const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (w * h)), maxEdge / Math.max(w, h));
  const { canvas, ctx } = makeCanvas(Math.max(1, Math.floor(w * scale)), Math.max(1, Math.floor(h * scale)));
  if (!seeThrough) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Shrink in halves so fine detail, like a signature, is not skipped over. */
export function resize(source: HTMLCanvasElement, { width, height }: Size): HTMLCanvasElement {
  let current = source;
  while (current.width > width || current.height > height) {
    const next = makeCanvas(Math.max(width, Math.ceil(current.width / 2)), Math.max(height, Math.ceil(current.height / 2)));
    next.ctx.drawImage(current, 0, 0, next.canvas.width, next.canvas.height);
    current = next.canvas;
  }
  return current;
}

let worker: Worker | undefined;
let nextId = 0;
const waiting = new Map<number, { resolve: (b: Uint8Array) => void; reject: (e: Error) => void }>();

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./encode.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    const job = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.error) job?.reject(new Error(data.error));
    else job?.resolve(new Uint8Array(data.buffer));
  };
  worker.onerror = () => {
    for (const job of waiting.values()) job.reject(new Error('The compressor could not start. Reload the page and try again.'));
    waiting.clear();
    worker = undefined;
  };
  return worker;
}

/**
 * MozJPEG makes tiny files look noticeably better but takes seconds per try on large
 * pictures, so those use the browser's own encoder.
 */
export async function encodeJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Uint8Array> {
  if (canvas.width * canvas.height > 1_000_000) {
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality / 100));
    if (!blob) throw new Error('This browser ran out of memory. Close some tabs and try again.');
    return new Uint8Array(await blob.arrayBuffer());
  }
  const image = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => {
    const id = nextId++;
    waiting.set(id, { resolve, reject });
    getWorker().postMessage({ id, image, quality }, [image.data.buffer]);
  });
}

export const baseName = (name: string) => name.replace(/\.[^.]+$/, '') || 'photo';
