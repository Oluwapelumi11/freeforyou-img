export interface Layout { width: number; height: number; cols: number; rows: number; x: number; y: number }

/** Turn the paper whichever way holds more photos, centred, with a margin printers will not cut into. */
export function sheetLayout(paper: [number, number], photo: [number, number], margin: number, gap: number): Layout {
  const [w, h] = photo;
  const options = [paper, [paper[1], paper[0]] as [number, number]].map(([width, height]) => {
    const cols = Math.max(0, Math.floor((width - margin * 2 + gap) / (w + gap)));
    const rows = Math.max(0, Math.floor((height - margin * 2 + gap) / (h + gap)));
    return { width, height, cols, rows, x: Math.round((width - cols * (w + gap) + gap) / 2), y: Math.round((height - rows * (h + gap) + gap) / 2) };
  });
  return options[1].cols * options[1].rows > options[0].cols * options[0].rows ? options[1] : options[0];
}

export const mmToPx = (mm: number, dpi: number) => Math.round((mm / 25.4) * dpi);
