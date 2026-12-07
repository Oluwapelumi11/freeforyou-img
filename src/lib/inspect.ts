import { isPng } from './metadata';

export interface Inspection { type: string; extensions: string[]; issues: string[] }

const TYPES: [string, string[], (b: Uint8Array, t: string) => boolean][] = [
  ['JPG', ['jpg', 'jpeg', 'jfif'], (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['PNG', ['png'], isPng],
  ['WebP', ['webp'], (_, t) => t.startsWith('RIFF') && t.slice(8, 12) === 'WEBP'],
  ['GIF', ['gif'], (_, t) => t.startsWith('GIF8')],
  ['AVIF', ['avif'], (_, t) => t.slice(4, 8) === 'ftyp' && /^avi[fs]/.test(t.slice(8))],
  ['HEIC', ['heic', 'heif'], (_, t) => t.slice(4, 8) === 'ftyp' && /^(hei|hev|mif1|msf1)/.test(t.slice(8))],
  ['PDF', ['pdf'], (_, t) => t.startsWith('%PDF')],
  ['BMP', ['bmp'], (_, t) => t.startsWith('BM')],
  ['TIFF', ['tif', 'tiff'], (_, t) => t.startsWith('II*\0') || t.startsWith('MM\0*')],
  ['web page', ['html', 'htm'], (_, t) => /^\s*<(!doctype|html)/i.test(t)],
];

/** Say what a file really is, and what might make an upload form refuse it. */
export function inspect(b: Uint8Array, name: string): Inspection {
  const text = String.fromCharCode(...b.subarray(0, 32));
  const [type, extensions] = TYPES.find(([, , test]) => test(b, text)) ?? (['unknown', [] as string[]] as const);
  const issues: string[] = [];
  if (!b.length) issues.push('The file is empty. Copy or download it again.');
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
  if (type !== 'unknown' && !extensions.includes(ext)) issues.push(`The name ${ext ? `ends in .${ext}` : 'has no ending'}, but it is really a ${type} file.`);
  else if (ext === 'jfif') issues.push('The name ends in .jfif, which many forms do not recognise.');
  if (type !== 'JPG' && type !== 'unknown') issues.push(`Forms that accept only JPG will refuse a ${type} file.`);
  if (/[^\w .()-]/.test(name)) issues.push('The file name has special characters, which some sites refuse.');
  if (type === 'JPG') {
    for (let p = 2; p < b.length - 9 && b[p] === 0xff;) {
      const m = b[p + 1];
      if (m === 0xff) { p++; continue; }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
        if (m === 0xc2) issues.push('It is a progressive JPG, which some older sites cannot read.');
        if (b[p + 9] === 4) issues.push('It uses print colours (CMYK), which many sites refuse or show wrongly.');
        break;
      }
      p += 2 + ((b[p + 2] << 8) | b[p + 3]);
    }
    const tail = b.subarray(Math.max(0, b.length - 65536));
    if (!tail.some((v, i) => v === 0xff && tail[i + 1] === 0xd9)) issues.push('The end of the file is missing, so it was probably not fully downloaded.');
  }
  return { type, extensions, issues };
}
