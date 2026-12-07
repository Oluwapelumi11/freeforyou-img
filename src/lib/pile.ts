import { loadImage } from './image';
import { $, createOutcome, message, toBytes, type Made } from './outcome';
import type { Photo } from './tool';
import { onFiles } from './ui';

export interface PilePhoto extends Photo { note: string; jpeg?: { bytes: Uint8Array; width: number; height: number } }
interface Options {
  maxEdge?: number;
  least: number;
  most: number;
  more: string; // shown until there are enough photos
  /** Ask for a line of text with each photo. */
  note?: string;
  /** Keep each photo as a JPEG instead of a canvas, so a hundred of them fit in memory. */
  light?: boolean;
  make: (photos: PilePhoto[], check: () => void) => Promise<Made | string>;
}

/** Runs a tool that combines several photos in an order the person can change (Pile.astro). */
export function createPile({ maxEdge, least, most, more, note, light, make }: Options) {
  let photos: (PilePhoto & { thumb: string })[] = [];
  let busy = 0;
  const outcome = createOutcome(() => photos.length >= least && !busy, (check) => make(photos, check));
  const list = $('l-list');

  function draw() {
    list.replaceChildren(...photos.map((p, i) => {
      const li = document.createElement('li');
      const img = Object.assign(new Image(), { src: p.thumb, alt: '' });
      const name = Object.assign(document.createElement('span'), { textContent: p.file.name });
      const button = (text: string, label: string, off: boolean, act: () => void) => {
        const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text, disabled: off });
        b.setAttribute('aria-label', `${label} ${p.file.name}`);
        b.addEventListener('click', () => { act(); draw(); update(); });
        return b;
      };
      const swap = (j: number) => () => { [photos[i], photos[j]] = [photos[j], photos[i]]; };
      li.append(img, name, button('Up', 'Move up', i === 0, swap(i - 1)), button('Down', 'Move down', i === photos.length - 1, swap(i + 1)), button('Remove', 'Remove', false, () => { photos.splice(i, 1); }));
      if (note) {
        const input = Object.assign(document.createElement('input'), { type: 'text', value: p.note, placeholder: note, maxLength: 200, autocomplete: 'off' });
        input.setAttribute('aria-label', `${note} for ${p.file.name}`);
        input.addEventListener('input', () => { p.note = input.value; outcome.changed(900); });
        li.append(input);
      }
      return li;
    }));
    list.hidden = !photos.length;
  }
  function update() {
    outcome.clear();
    if (busy) return;
    if (photos.length < least) outcome.say(more);
    else outcome.refresh();
  }
  onFiles($('l-zone'), $<HTMLInputElement>('l-file'), async (files) => {
    busy++;
    outcome.clear();
    const problems: string[] = [];
    for (const file of files) {
      if (photos.length >= most) { problems.push(`Only ${most} photos fit. The rest were left out.`); break; }
      outcome.say(`Opening ${file.name}…`);
      try {
        const canvas = await loadImage(file, maxEdge);
        const small = document.createElement('canvas');
        const s = 96 / Math.max(canvas.width, canvas.height);
        small.width = Math.max(1, canvas.width * s);
        small.height = Math.max(1, canvas.height * s);
        small.getContext('2d')!.drawImage(canvas, 0, 0, small.width, small.height);
        const jpeg = light ? { bytes: await toBytes(canvas, 0.85), width: canvas.width, height: canvas.height } : undefined;
        if (light) canvas.width = canvas.height = 0;
        if (photos.length < most) photos.push({ file, canvas, jpeg, note: '', thumb: small.toDataURL() });
      } catch (e) { problems.push(`${file.name}: ${message(e)}`); }
      draw();
    }
    busy--;
    if (busy) return;
    await Promise.resolve(photos.length >= least ? outcome.refresh() : outcome.say(more));
    if (problems.length) outcome.say(problems.join(' '), true);
  });
  return outcome;
}
