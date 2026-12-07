function blur(src: Float32Array, w: number, h: number, sigma: number): Float32Array {
  const r = Math.ceil(sigma * 2.5), k = Float32Array.from({ length: r * 2 + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)));
  const total = k.reduce((a, b) => a + b);
  const pass = (from: Float32Array, across: boolean) => {
    const out = new Float32Array(from.length);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      let v = 0;
      for (let j = -r; j <= r; j++) v += k[j + r] * (across ? from[y * w + Math.min(w - 1, Math.max(0, x + j))] : from[Math.min(h - 1, Math.max(0, y + j)) * w + x]);
      out[i] = v / total;
    }
    return out;
  };
  return pass(pass(src, true), false);
}

/** Find the drawn lines and edges in a grey picture. 1 is a line. Detail runs from 0 to 100. */
export function findLines(grey: Float32Array, w: number, h: number, thickness: number, detail: number): Uint8Array {
  const a = blur(grey, w, h, thickness), b = blur(grey, w, h, thickness * 1.6), out = new Uint8Array(grey.length);
  const cut = 14 - detail * 0.13; // how much darker than its surroundings a line must be
  for (let i = 0; i < out.length; i++) out[i] = b[i] - a[i] > cut ? 1 : 0;
  // Drop specks, which would only be noise in a stencil.
  const least = Math.round(thickness * thickness * 10), seen = new Uint8Array(out.length), stack: number[] = [];
  for (let s = 0; s < out.length; s++) {
    if (!out[s] || seen[s]) continue;
    const blob = [s];
    stack.push(s);
    seen[s] = 1;
    while (stack.length) {
      const i = stack.pop()!, x = i % w, y = (i - x) / w;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, j = ny * w + nx;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && out[j] && !seen[j]) { seen[j] = 1; stack.push(j); if (blob.length < least) blob.push(j); }
      }
    }
    if (blob.length < least) for (const i of blob) out[i] = 0;
  }
  return out;
}
