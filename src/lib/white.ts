/** Turn near-white areas that touch the picture's edge pure white. The product is left alone. */
export function whiten({ data, width: w, height: h }: ImageData, level: number) {
  const n = w * h, done = new Uint8Array(n), queue = new Int32Array(n);
  let end = 0, edge = 0, light = 0;
  const near = (i: number, least: number) => { const p = i * 4, lo = Math.min(data[p], data[p + 1], data[p + 2]); return lo >= least && Math.max(data[p], data[p + 1], data[p + 2]) - lo < 24; };
  const start = (i: number) => { edge++; if (near(i, level)) { light++; if (!done[i]) { done[i] = 1; queue[end++] = i; } } };
  for (let x = 0; x < w; x++) { start(x); start(n - w + x); }
  for (let y = 0; y < h; y++) { start(y * w); start(y * w + w - 1); }
  const around = (i: number) => [i % w ? i - 1 : -1, (i + 1) % w ? i + 1 : -1, i - w, i + w < n ? i + w : -1];
  for (let k = 0; k < end; k++) for (const j of around(queue[k])) if (j >= 0 && !done[j] && near(j, level)) { done[j] = 1; queue[end++] = j; }
  for (let k = 0; k < end; k++) {
    for (const j of around(queue[k])) if (j >= 0 && !done[j] && near(j, level - 40)) {
      // Soften the join, so no thin grey outline is left.
      done[j] = 2;
      for (let c = 0; c < 3; c++) data[j * 4 + c] = (data[j * 4 + c] + 255) / 2;
    }
    data.fill(255, queue[k] * 4, queue[k] * 4 + 4);
  }
  return { share: end / n, edge: light / edge };
}

/** Make every pixel fully solid or fully clear. Returns how many were in between. */
export function hardenEdges({ data }: ImageData, level: number) {
  let mixed = 0, clear = 0;
  for (let p = 3; p < data.length; p += 4) {
    if (data[p] > 0 && data[p] < 255) mixed++;
    if (data[p] === 0) clear++;
    data[p] = data[p] >= level ? 255 : 0;
  }
  return { mixed, clear };
}

/** Squares of the picture where two versions differ, joined into areas. */
export function differences(a: ImageData, b: ImageData, limit: number) {
  const size = Math.max(6, Math.round(Math.max(a.width, a.height) / 150)), cols = Math.ceil(a.width / size), rows = Math.ceil(a.height / size);
  const hit = new Uint8Array(cols * rows), w = a.width, h = a.height;
  const off = (x: number, y: number, q: number) => { const p = (y * w + x) * 4; return Math.max(Math.abs(a.data[p] - b.data[q]), Math.abs(a.data[p + 1] - b.data[q + 1]), Math.abs(a.data[p + 2] - b.data[q + 2])); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const cell = Math.floor(y / size) * cols + Math.floor(x / size);
    if (hit[cell] || off(x, y, (y * w + x) * 4) <= limit) continue;
    // Ignore a shift of one pixel, which exporting often causes.
    let same = false;
    for (let dy = -1; dy <= 1 && !same; dy++) for (let dx = -1; dx <= 1 && !same; dx++) {
      const X = x + dx, Y = y + dy;
      same = X >= 0 && Y >= 0 && X < w && Y < h && off(x, y, (Y * w + X) * 4) <= limit;
    }
    if (!same) hit[cell] = 1;
  }
  const areas: { x: number; y: number; w: number; h: number }[] = [];
  for (let s = 0; s < hit.length; s++) if (hit[s] === 1) {
    let l = cols, t = rows, r = 0, e = 0;
    const stack = [s];
    hit[s] = 2;
    while (stack.length) {
      const i = stack.pop()!, x = i % cols, y = (i - x) / cols;
      l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); e = Math.max(e, y);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const X = x + dx, Y = y + dy, j = Y * cols + X;
        if (X >= 0 && Y >= 0 && X < cols && Y < rows && hit[j] === 1) { hit[j] = 2; stack.push(j); }
      }
    }
    areas.push({ x: l * size, y: t * size, w: (r - l + 1) * size, h: (e - t + 1) * size });
  }
  return areas;
}
