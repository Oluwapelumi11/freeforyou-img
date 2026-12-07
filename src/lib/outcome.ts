import { setupShare } from './ui';

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const value = (id: string) => $<HTMLInputElement>(id).value;
export const number = (id: string) => (value(id).trim() ? Number(value(id)) : NaN);
export const message = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Reload the page and try again.');

export interface Made { file: File; verdict: string; detail: string; preview?: Blob }
/** Return a string instead of a file to tell the person what to do next. */
export type Make = (check: () => void) => Promise<Made | string>;

export async function toBlob(canvas: HTMLCanvasElement, type = 'image/jpeg', quality = 0.92): Promise<Blob> {
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, type, quality));
  if (!blob) throw new Error('This browser ran out of memory. Close some tabs and try again.');
  return blob;
}
export const toBytes = async (canvas: HTMLCanvasElement, quality?: number) => new Uint8Array(await (await toBlob(canvas, 'image/jpeg', quality)).arrayBuffer());

const REPLACED = new Error('replaced');

/** Runs Outcome.astro: status text, result and download, never showing a result for old settings. */
export function createOutcome(ready: () => boolean, make: Make) {
  let result: File | undefined;
  let urls: string[] = [];
  let run = 0;
  let timer = 0;

  function say(text: string, error = false) {
    $('t-status').textContent = text;
    $('t-status').classList.toggle('error', error);
  }
  function clear() {
    run++;
    clearTimeout(timer);
    result = undefined;
    $('t-outcome').hidden = true;
  }
  async function refresh() {
    clear();
    if (!ready()) return;
    const mine = run;
    say('Working…');
    try {
      await new Promise((r) => setTimeout(r)); // let the status appear before heavy work
      if (mine !== run) return;
      const made = await make(() => { if (mine !== run) throw REPLACED; });
      if (mine !== run) return;
      if (typeof made === 'string') return say(made);
      urls.forEach((u) => URL.revokeObjectURL(u));
      result = made.file;
      urls = [URL.createObjectURL(result)];
      $<HTMLAnchorElement>('t-download').href = urls[0];
      $<HTMLAnchorElement>('t-download').download = result.name;
      const preview = document.getElementById('t-preview') as HTMLImageElement | null;
      if (preview) {
        if (made.preview) urls.push(URL.createObjectURL(made.preview));
        preview.src = urls.at(-1)!;
      }
      $('t-verdict').textContent = made.verdict;
      $('t-detail').textContent = made.detail;
      $('t-outcome').hidden = false;
      say('Ready.');
    } catch (e) {
      if (mine === run) say(message(e), true);
    }
  }
  function changed(delay = 350) {
    if (!ready()) return;
    clear();
    timer = window.setTimeout(refresh, delay);
  }
  setupShare($<HTMLButtonElement>('t-share'), () => result);
  return { say, clear, refresh, changed };
}
