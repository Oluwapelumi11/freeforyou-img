/**
 * Websites disagree on whether 1 KB is 1000 or 1024 bytes. Reading the maximum as
 * 1000 and the minimum as 1024 gives a file that passes under either definition.
 */
export interface ByteRange { min: number; max: number }
export type RangeResult = { ok: true; range: ByteRange } | { ok: false; message: string };

export function toByteRange(minKb: number, maxKb: number): RangeResult {
  if (!Number.isFinite(maxKb) || maxKb < 3) return { ok: false, message: 'Enter a maximum of 3 KB or more.' };
  if (maxKb > 20000) return { ok: false, message: 'Enter a maximum of 20,000 KB or less.' };
  if (!Number.isFinite(minKb) || minKb < 0) return { ok: false, message: 'Enter a minimum of 0 KB or more.' };
  const range = { min: Math.round(minKb * 1024), max: Math.round(maxKb * 1000) };
  if (range.min > range.max) return { ok: false, message: 'The minimum is too close to the maximum. Lower the minimum a little.' };
  return { ok: true, range };
}

export const formatKb = (bytes: number) => {
  const kb = bytes / 1000;
  return `${kb < 100 ? kb.toFixed(1) : Math.round(kb).toLocaleString('en')} KB`;
};
