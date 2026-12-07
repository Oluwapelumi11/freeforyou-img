/** Full-strength colour blindness, from Machado, Oliveira and Fernandes (2009). Applied to linear light. */
const SIGHT: Record<string, number[]> = {
  protan: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
  deutan: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  tritan: [1.255528, -0.076749, -0.178779, -0.078411, 0.930809, 0.147602, 0.004733, 0.691367, 0.3039],
  grey: [0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722, 0.2126, 0.7152, 0.0722],
};
const linear = Float32Array.from({ length: 256 }, (_, v) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4));
const screen = Uint8Array.from({ length: 4097 }, (_, i) => { const v = i / 4096; return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); });

export function seeAs({ data, width, height }: ImageData, kind: string): ImageData {
  const out = new ImageData(width, height), o = out.data, m = SIGHT[kind];
  const back = (v: number) => screen[Math.round(Math.min(1, Math.max(0, v)) * 4096)];
  for (let i = 0; i < data.length; i += 4) {
    const r = linear[data[i]], g = linear[data[i + 1]], b = linear[data[i + 2]];
    o[i] = back(m[0] * r + m[1] * g + m[2] * b);
    o[i + 1] = back(m[3] * r + m[4] * g + m[5] * b);
    o[i + 2] = back(m[6] * r + m[7] * g + m[8] * b);
    o[i + 3] = 255;
  }
  return out;
}
