/** Connect a file input and its drop area. The input itself handles clicks and keyboard. */
export function onFiles(zone: HTMLElement, input: HTMLInputElement, use: (files: File[]) => void) {
  input.addEventListener('change', () => {
    const files = [...(input.files ?? [])];
    input.value = ''; // lets the same file be chosen again
    if (files.length) use(files);
  });
  for (const type of ['dragenter', 'dragover']) zone.addEventListener(type, (e) => { e.preventDefault(); zone.classList.add('over'); });
  for (const type of ['dragleave', 'drop']) zone.addEventListener(type, () => zone.classList.remove('over'));
  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    const files = [...((e as DragEvent).dataTransfer?.files ?? [])];
    if (files.length) use(files);
  });
}

/** Phones get a share button too, because that is how a picture reaches the photo library. */
export function setupShare(button: HTMLButtonElement, getFile: () => File | undefined) {
  const probe = new File([''], 'a.jpg', { type: 'image/jpeg' });
  if (!matchMedia('(pointer: coarse)').matches || !navigator.canShare?.({ files: [probe] })) return;
  button.hidden = false;
  button.addEventListener('click', () => {
    const file = getFile();
    if (file) navigator.share({ files: [file] }).catch(() => {}); // closing the share sheet is not an error
  });
}
