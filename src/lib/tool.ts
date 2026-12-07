import { loadImage } from './image';
import { $, createOutcome, message, type Made } from './outcome';
import { onFiles } from './ui';

export { $, number, toBlob, toBytes, value } from './outcome';

export interface Photo { file: File; canvas: HTMLCanvasElement }
interface Options {
  maxEdge?: number;
  opened?: (photo: Photo) => void | Promise<void>;
  make: (photo: Photo, check: () => void) => Promise<Made | string>;
}

/** Runs a one-photo tool built from PhotoBox.astro and Outcome.astro. */
export function createTool({ maxEdge, opened, make }: Options) {
  let photo: Photo | undefined;
  let opening = 0;
  const input = $<HTMLInputElement>('t-file');
  const outcome = createOutcome(() => !!photo, (check) => make(photo!, check));
  const show = (work: boolean) => { $('t-work').hidden = !work; $('t-zone').hidden = work; };

  onFiles($('t-zone'), input, async ([file]) => {
    const mine = ++opening;
    outcome.clear();
    photo = undefined;
    show(false);
    outcome.say('Opening your photo…');
    try {
      const canvas = await loadImage(file, maxEdge);
      if (mine !== opening) return;
      show(true);
      const next = { file, canvas };
      await opened?.(next);
      if (mine !== opening) return;
      photo = next;
      await outcome.refresh();
    } catch (e) {
      if (mine === opening) { show(false); outcome.say(message(e), true); }
    }
  });
  $('t-change').addEventListener('click', () => input.click());
  return outcome;
}
