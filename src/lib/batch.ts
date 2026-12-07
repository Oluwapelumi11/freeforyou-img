import { Zip, ZipPassThrough } from 'fflate';
import { $, message } from './outcome';
import { onFiles } from './ui';

export interface Converted { blob: Blob; name: string; note?: string; date?: Date }
interface Options {
  zipName: string;
  accept?: (file: File) => boolean;
  refuse?: string;
  /** Add controls, such as a price box, to one file's row. */
  row?: (file: File) => HTMLElement;
  convert: (file: File, row?: HTMLElement) => Promise<Converted>;
}

/** Runs a many-files tool (Batch.astro): one at a time, then a single file or a ZIP. */
export function createBatch({ zipName, accept = () => true, refuse = '', row, convert }: Options) {
  const status = $('h-status');
  const list = $('h-list');
  const download = $<HTMLAnchorElement>('h-download');
  const stop = $<HTMLButtonElement>('h-stop');
  const preview = $<HTMLImageElement>('h-preview');
  interface Item { file: File; state: HTMLElement; extra?: HTMLElement }
  let items: Item[] = [];
  let skipped = 0;
  let url = '';
  let previewUrl = '';
  let run = 0;
  let timer = 0;
  let stopped = false;
  stop.addEventListener('click', () => { stopped = true; stop.hidden = true; });

  async function start() {
    const mine = ++run;
    clearTimeout(timer);
    stopped = false;
    download.hidden = true;
    URL.revokeObjectURL(url);
    stop.hidden = items.length < 2;
    status.classList.remove('error');
    items.forEach((i) => { i.state.textContent = 'Waiting'; });

    // Finished files are handed to the browser as blobs, so a large batch does not fill memory.
    const parts: Blob[] = [];
    const zip = new Zip((_, chunk) => { parts.push(new Blob([chunk as BlobPart])); });
    const used = new Set<string>();
    let single: File | undefined;
    let done = 0;
    let failed = 0;
    for (const [i, { file, state, extra }] of items.entries()) {
      if (stopped) { state.textContent = 'Stopped'; continue; }
      status.textContent = `Working on ${i + 1} of ${items.length}…`;
      state.textContent = 'Working';
      try {
        const made = await convert(file, extra);
        if (mine !== run) return;
        const [, stem, ext] = made.name.match(/^(.*?)(\.[^.]*)?$/)!;
        let name = made.name;
        for (let n = 2; used.has(name.toLowerCase()); n++) name = `${stem}-${n}${ext ?? ''}`;
        used.add(name.toLowerCase());
        if (items.length === 1) single = new File([made.blob], name, { type: made.blob.type });
        else {
          const bytes = new Uint8Array(await made.blob.arrayBuffer());
          if (mine !== run) return;
          const entry = new ZipPassThrough(name);
          const date = made.date ?? new Date(file.lastModified);
          entry.mtime = date.getFullYear() >= 1980 && date.getFullYear() < 2100 ? date : new Date();
          zip.add(entry);
          entry.push(bytes, true);
        }
        if (!done++) {
          URL.revokeObjectURL(previewUrl);
          preview.src = previewUrl = URL.createObjectURL(made.blob);
          preview.hidden = false;
        }
        state.textContent = made.note ?? 'Done';
      } catch (e) {
        if (mine !== run) return;
        failed++;
        state.textContent = message(e);
      }
    }
    stop.hidden = true;
    const notes = [`${done} of ${items.length} ready.`];
    if (failed) notes.push('See the list for what went wrong with the others.');
    if (skipped) notes.push(`${skipped} other ${skipped === 1 ? 'file was' : 'files were'} skipped.`);
    status.textContent = notes.join(' ');
    status.classList.toggle('error', !done);
    if (!done) return;
    zip.end();
    url = URL.createObjectURL(single ?? new Blob(parts, { type: 'application/zip' }));
    download.href = url;
    download.download = single?.name ?? zipName;
    download.textContent = single ? 'Download' : `Download ${done} ${done === 1 ? 'file' : 'files'} as a ZIP`;
    download.hidden = false;
  }

  onFiles($('h-zone'), $<HTMLInputElement>('h-file'), (chosen) => {
    run++;
    const files = chosen.filter(accept);
    skipped = chosen.length - files.length;
    preview.hidden = true;
    if (!files.length) {
      items = [];
      download.hidden = list.hidden = stop.hidden = true;
      status.textContent = refuse;
      status.classList.add('error');
      return;
    }
    items = files.map((file) => ({ file, state: document.createElement('span'), extra: row?.(file) }));
    list.replaceChildren(...items.map(({ file, state, extra }) => {
      const li = document.createElement('li');
      li.append(Object.assign(document.createElement('span'), { textContent: file.name }), ...(extra ? [extra] : []), state);
      return li;
    }));
    list.hidden = false;
    start();
  });
  return {
    changed(delay = 600) {
      if (!items.length) return;
      run++;
      download.hidden = true;
      clearTimeout(timer);
      timer = window.setTimeout(start, delay);
    },
  };
}
