export interface PdfImage { jpeg: Uint8Array; width: number; height: number; x: number; y: number; w: number; h: number }
export interface PdfPage { width: number; height: number; images: PdfImage[] } // points; y measured from the top

export const mmToPt = (mm: number) => (mm / 25.4) * 72;

/** A small PDF holding JPEG pictures at exact physical positions. */
export function makePdf(pages: PdfPage[]): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const add = (p: Uint8Array | string) => { const b = typeof p === 'string' ? enc.encode(p) : p; parts.push(b); length += b.length; };
  const object = (id: number, head: string, body?: Uint8Array) => {
    offsets[id] = length;
    add(`${id} 0 obj\n${head}\n`);
    if (body) { add('stream\n'); add(body); add('\nendstream\n'); }
    add('endobj\n');
  };
  const n = (v: number) => v.toFixed(3);
  add('%PDF-1.4\n');
  add(new Uint8Array([37, 226, 227, 207, 211, 10]));
  let next = 3;
  const kids: number[] = [];
  for (const page of pages) {
    const ids = page.images.map((img) => {
      const id = next++;
      object(id, `<</Type/XObject/Subtype/Image/Width ${img.width}/Height ${img.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.jpeg.length}>>`, img.jpeg);
      return id;
    });
    const drawing = enc.encode(page.images.map((i, k) => `q ${n(i.w)} 0 0 ${n(i.h)} ${n(i.x)} ${n(page.height - i.y - i.h)} cm /I${k} Do Q`).join('\n'));
    const content = next++;
    object(content, `<</Length ${drawing.length}>>`, drawing);
    const id = next++;
    object(id, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${n(page.width)} ${n(page.height)}]/Contents ${content} 0 R/Resources<</XObject<<${ids.map((v, k) => `/I${k} ${v} 0 R`).join('')}>>>>>>`);
    kids.push(id);
  }
  object(1, '<</Type/Catalog/Pages 2 0 R>>');
  object(2, `<</Type/Pages/Count ${kids.length}/Kids[${kids.map((k) => `${k} 0 R`).join(' ')}]>>`);
  const start = length;
  add(`xref\n0 ${next}\n0000000000 65535 f \n`);
  for (let i = 1; i < next; i++) add(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  add(`trailer\n<</Size ${next}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF\n`);
  const out = new Uint8Array(length);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}
