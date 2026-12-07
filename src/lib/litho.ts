/** A printable solid from brightness values: dark is thick, light is thin. Sizes in mm. */
export function lithophane(grey: Float32Array, cols: number, rows: number, width: number, thin: number, thick: number): Uint8Array {
  const step = width / (cols - 1), count = 4 * (cols - 1) * (rows - 1) + 4 * (cols - 1) + 4 * (rows - 1);
  const out = new Uint8Array(84 + count * 50), view = new DataView(out.buffer);
  view.setUint32(80, count, true);
  let at = 84;
  const point = (c: number, r: number, top: boolean) => [c * step, (rows - 1 - r) * step, top ? thin + (1 - grey[r * cols + c] / 255) * (thick - thin) : 0];
  const face = (a: number[], b: number[], c: number[]) => {
    const u = a.map((v, i) => b[i] - v), w = a.map((v, i) => c[i] - v);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1;
    for (const v of [n.map((k) => k / l), a, b, c].flat()) { view.setFloat32(at, v, true); at += 4; }
    at += 2;
  };
  const quad = (a: number[], b: number[], c: number[], d: number[]) => { face(a, b, c); face(a, c, d); };
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
    quad(point(c, r + 1, true), point(c + 1, r + 1, true), point(c + 1, r, true), point(c, r, true));
    quad(point(c, r, false), point(c + 1, r, false), point(c + 1, r + 1, false), point(c, r + 1, false));
  }
  for (let c = 0; c < cols - 1; c++) {
    quad(point(c, rows - 1, false), point(c + 1, rows - 1, false), point(c + 1, rows - 1, true), point(c, rows - 1, true));
    quad(point(c + 1, 0, false), point(c, 0, false), point(c, 0, true), point(c + 1, 0, true));
  }
  for (let r = 0; r < rows - 1; r++) {
    quad(point(0, r, false), point(0, r + 1, false), point(0, r + 1, true), point(0, r, true));
    quad(point(cols - 1, r + 1, false), point(cols - 1, r, false), point(cols - 1, r, true), point(cols - 1, r + 1, true));
  }
  return out;
}
