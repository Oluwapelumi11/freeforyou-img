import { readDetails } from './details';

export interface Taken { date: string; time: string; place: string } // empty when the photo does not say

/** When and where the camera says a photo was taken. Never guessed from the file's own date. */
export async function whenTaken(file: Blob): Promise<Taken> {
  const d = (await readDetails(file)) ?? {};
  const m = String(d.DateTimeOriginal ?? d.CreateDate ?? '').match(/^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d)/);
  const real = m && Number(m[1]) > 1970;
  const place = Number.isFinite(d.latitude) && Number.isFinite(d.longitude) ? `${d.latitude.toFixed(5)}, ${d.longitude.toFixed(5)}` : '';
  return { date: real ? `${m[1]}-${m[2]}-${m[3]}` : '', time: real ? m[4] : '', place };
}
export const longDate = (iso: string) => (iso ? new Date(`${iso}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export function asDate({ date, time }: Taken): Date | undefined {
  if (!date) return undefined;
  const [y, m, d, h, min] = `${date}-${time.replace(':', '-')}`.split('-').map(Number);
  return new Date(y, m - 1, d, h, min);
}
