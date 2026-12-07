const COLS = 48;

export interface Rows { height: number; cells: Uint8Array } // COLS grey values per row

export function toRows({ width, height, data }: ImageData): Rows {
  const cells = new Uint8Array(height * COLS);
  for (let y = 0; y < height; y++) for (let c = 0; c < COLS; c++) {
    const from = Math.floor((c * width) / COLS), to = Math.max(from + 1, Math.floor(((c + 1) * width) / COLS));
    let sum = 0;
    for (let x = from; x < to; x++) sum += data[(y * width + x) * 4] + data[(y * width + x) * 4 + 1] + data[(y * width + x) * 4 + 2];
    cells[y * COLS + c] = sum / (to - from) / 3;
  }
  return { height, cells };
}

const rowDiff = (a: Rows, ay: number, b: Rows, by: number) => {
  let d = 0;
  for (let c = 0; c < COLS; c++) d += Math.abs(a.cells[ay * COLS + c] - b.cells[by * COLS + c]);
  return d / COLS;
};
const SAME = 2;

export interface Seam { cutA: number; startB: number; matched: boolean }

/**
 * Work out how screenshot B continues screenshot A: where to stop A, and where to start B.
 * App bars that stay still at the top and bottom are left out of the middle.
 */
export function findSeam(a: Rows, b: Rows): Seam {
  const H = Math.min(a.height, b.height);
  // Start below the phone's status bar, because the clock changes between screenshots.
  let top = Math.round(H * 0.06);
  const from = top;
  while (top < H * 0.3 && rowDiff(a, top, b, top) < SAME) top++;
  if (top - from < H * 0.01) top = 0;
  let bottom = 0;
  while (bottom < H * 0.3 && rowDiff(a, a.height - 1 - bottom, b, b.height - 1 - bottom) < SAME) bottom++;

  // The still area may have swallowed blank chat background, which is harmless: rows stay aligned.
  const endA = a.height - bottom;
  const least = Math.max(24, Math.round(H * 0.02));
  let best: { overlap: number; score: number } | undefined;
  for (let s = top; s <= endA - least; s++) {
    const overlap = endA - s;
    if (top + overlap > b.height) continue;
    let sum = 0, busy = 0, ok = true;
    for (let k = 0; k < overlap; k++) {
      sum += rowDiff(a, s + k, b, top + k);
      if (k && rowDiff(a, s + k, a, s + k - 1) > SAME) busy++;
      if (sum > (k + 12) * SAME) { ok = false; break; }
    }
    // Blank areas match anywhere, so the shared part has to contain real content.
    if (ok && busy >= 6 && (!best || sum / overlap < best.score * 0.8)) best = { overlap, score: sum / overlap + 0.01 };
  }
  if (best) return { cutA: endA, startB: top + best.overlap, matched: true };
  return { cutA: a.height, startB: 0, matched: false };
}
