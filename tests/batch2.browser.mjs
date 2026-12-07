// Browser checks for the second batch. Called by browser.mjs with its helpers.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { unzipSync } from 'fflate';

export default async function ({ open, draw, upload, ready, saved, dims, pixel, shot, card, jpg, heic, backdrop }) {
  const pdfInfo = async (bytes, name) => {
    assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
    const file = `tests/output/${name}.pdf`;
    await writeFile(file, bytes);
    try { return execFileSync('pdfinfo', [file]).toString(); } catch (e) { if (e.code === 'ENOENT') return ''; throw e; }
  };
  let page = await open('/photo-to-scan/');
  const doc = await draw(page, 1600, 1200, 'image/jpeg', `x.fillStyle = '#5b4636'; x.fillRect(0, 0, w, h); const g = x.createLinearGradient(300, 0, 1300, 0); g.addColorStop(0, '#f0eee6'); g.addColorStop(1, '#8d8b88'); x.fillStyle = g;
    x.beginPath(); x.moveTo(400, 120); x.lineTo(1250, 160); x.lineTo(1350, 1100); x.lineTo(300, 1080); x.fill(); x.fillStyle = '#111'; x.font = '44px Arial'; for (let i = 0; i < 12; i++) x.fillText('Tenancy agreement line ' + (i + 1), 480, 260 + i * 62);`);
  await upload(page, '#t-file', 'doc.jpg', 'image/jpeg', doc);
  await ready(page, '#t-outcome');
  const b = await page.locator('#d-view').boundingBox();
  const at = (x, y) => [b.x + (b.width * x) / 1600, b.y + (b.height * y) / 1200];
  for (const [from, to] of [[[96, 72], [402, 122]], [[1504, 72], [1248, 162]], [[1504, 1128], [1346, 1098]], [[96, 1128], [304, 1078]]]) {
    await page.mouse.move(...at(...from)); await page.mouse.down(); await page.mouse.move(...at(...to), { steps: 4 }); await page.mouse.up();
  }
  await page.selectOption('#d-type', 'jpg');
  await page.waitForFunction(() => document.querySelector('#t-download').download === 'doc-scan.jpg' && !document.querySelector('#t-outcome').hidden);
  let f = await saved(page, '#t-download');
  for (const [x, y] of [[0.05, 0.5], [0.95, 0.5], [0.5, 0.96], [0.95, 0.05]]) assert((await pixel(page, f.bytes, x, y))[0] > 235, `paper white at ${x},${y}`);
  await shot(page, 'scan');
  await page.selectOption('#d-type', 'pdf');
  await page.waitForFunction(() => document.querySelector('#t-download').download === 'doc-scan.pdf' && !document.querySelector('#t-outcome').hidden);
  await pdfInfo((await saved(page, '#t-download')).bytes, 'scan');
  console.log('scan ok');

  page = await open('/id-card-front-back-one-page/');
  await upload(page, '#i-file0', 'front.png', 'image/png', card);
  await upload(page, '#i-file1', 'back.png', 'image/png', card);
  await page.fill('#i-note', 'For SIM registration only');
  await page.waitForFunction(() => document.querySelector('#t-verdict').textContent.startsWith('Both') && !document.querySelector('#t-outcome').hidden);
  await shot(page, 'idpage');
  const info = await pdfInfo((await saved(page, '#t-download')).bytes, 'id');
  if (info) assert.match(info, /Pages:\s+1\b[\s\S]*595\.\d+ x 841\.\d+/);
  console.log('ID page ok', info ? '(PDF validated)' : '');

  page = await open('/join-screenshots/');
  const screen = (scroll, clock) => draw(page, 540, 1100, 'image/png', `x.fillStyle = '#ece5dd'; x.fillRect(0, 0, w, h); x.font = '22px Arial';
    for (let i = 0; i < 60; i++) { const y = 150 + i * 70 - ${scroll}; x.fillStyle = i % 3 ? '#fff' : '#dcf8c6'; x.fillRect(i % 3 ? 20 : 180, y, 300, 52); x.fillStyle = '#222'; x.fillText('Message number ' + i * 7919, i % 3 ? 34 : 194, y + 34); }
    x.fillStyle = '#075e54'; x.fillRect(0, 0, w, 120); x.fillStyle = '#fff'; x.fillText('${clock}', 20, 30); x.fillText('Landlord', 80, 90); x.fillStyle = '#f7f7f7'; x.fillRect(0, 1020, w, 80); x.fillStyle = '#999'; x.fillText('Type a message', 40, 1068);`);
  await page.setInputFiles('#l-file', await Promise.all([[0, '09:01'], [700, '09:02'], [1250, '09:03']].map(async ([s, c], i) => ({ name: `s${i}.png`, mimeType: 'image/png', buffer: await screen(s, c) }))));
  await ready(page, '#t-outcome');
  f = await saved(page, '#t-download');
  assert.deepEqual(await dims(page, f.bytes), [540, 1100 + 1250], 'joined length equals one screen plus the scroll');
  assert.match(await page.textContent('#t-detail'), /^540/);
  await shot(page, 'stitch');
  console.log('screenshots ok');

  page = await open('/join-photo-and-signature/');
  await page.setInputFiles('#l-file', [{ name: 'p.jpg', mimeType: 'image/jpeg', buffer: jpg }, { name: 'c.png', mimeType: 'image/png', buffer: card }]);
  await ready(page, '#t-outcome');
  f = await saved(page, '#t-download');
  const [jw, jh] = await dims(page, f.bytes);
  assert(jh > jw * 1.9 && f.bytes.length <= 100000);
  await page.click('[aria-label="Remove c.png"]');
  await page.waitForFunction(() => document.querySelector('#t-status').textContent.includes('at least two'));
  assert(await page.isHidden('#t-outcome'));

  page = await open('/add-name-date-to-photo/');
  await upload(page, '#t-file', 'p.jpg', 'image/jpeg', jpg);
  await page.fill('#n-name', 'Sample Person'); await page.fill('#n-date', '2026-12-01');
  await ready(page, '#t-outcome');
  f = await saved(page, '#t-download');
  assert((await pixel(page, f.bytes, 0.01, 0.99))[0] > 245);
  await shot(page, 'namedate');
  console.log('join and name/date ok');

  page = await open('/fix-invalid-image-file/');
  await upload(page, '#t-file', 'my phöto.png', 'image/png', jpg);
  await ready(page, '#t-outcome');
  assert.match(await page.textContent('#f-issues'), /really a JPG/);
  f = await saved(page, '#t-download');
  assert.equal(f.name, 'my-pho-to-fixed.jpg');
  await upload(page, '#t-file', 'page.jpg', 'image/jpeg', Buffer.from('<!DOCTYPE html><html></html>'));
  await page.waitForSelector('#t-status.error');
  assert.match(await page.textContent('#f-summary'), /saved web page/);
  console.log('file fixer ok');

  page = await open('/webp-to-jpg/');
  const webp = await draw(page, 300, 200, 'image/webp', `x.fillStyle = 'red'; x.fillRect(100, 0, 200, 200);`);
  await page.setInputFiles('#h-file', { name: 'a.webp', mimeType: 'image/webp', buffer: webp });
  await ready(page, '#h-download');
  assert((await pixel(page, (await saved(page, '#h-download')).bytes, 0.1, 0.5))[1] > 250, 'white behind see-through');
  await page.selectOption('#w-type', 'png');
  await page.waitForFunction(() => document.querySelector('#h-download').download === 'a.png' && !document.querySelector('#h-download').hidden);
  assert.equal((await pixel(page, (await saved(page, '#h-download')).bytes, 0.1, 0.5))[3], 0);

  page = await open('/compress-photos-for-email/');
  const noisy = await draw(page, 2400, 1800, 'image/jpeg', backdrop + `for (let i = 0; i < 40000; i++) { x.fillStyle = 'hsl(' + i % 360 + ' 60% 50%)'; x.fillRect((i * 7919) % w, (i * 104729) % h, 20, 14); }`);
  await page.fill('#k-mb', '1');
  await page.setInputFiles('#h-file', [1, 2, 3].map((n) => ({ name: 'same.jpg', mimeType: 'image/jpeg', buffer: noisy })));
  await ready(page, '#h-download');
  f = await saved(page, '#h-download');
  assert(f.bytes.length * 1.37 <= 1_000_000, 'ZIP fits the email');
  assert.deepEqual(Object.keys(unzipSync(f.bytes)), ['same.jpg', 'same-2.jpg', 'same-3.jpg']);
  console.log('webp and email ok');

  page = await open('/make-photos-square/');
  await page.selectOption('#q-size', '1080'); await page.selectOption('#q-back', 'blur');
  await page.setInputFiles('#h-file', { name: 'p.heic', mimeType: 'image/heic', buffer: heic });
  await ready(page, '#h-download');
  f = await saved(page, '#h-download');
  assert.deepEqual(await dims(page, f.bytes), [1080, 1080]);
  await shot(page, 'square');

  page = await open('/add-price-to-photos/');
  await page.fill('#y-shop', 'Ada Fabrics 0800 000 0000');
  await page.setInputFiles('#h-file', { name: 'p.jpg', mimeType: 'image/jpeg', buffer: jpg });
  await ready(page, '#h-download');
  await page.fill('[aria-label="Price for p.jpg"]', '12500');
  await page.waitForFunction(() => document.querySelector('#h-list').textContent.includes('₦12,500') && !document.querySelector('#h-download').hidden);
  await shot(page, 'price');

  page = await open('/print-large-poster-on-a4/');
  await upload(page, '#t-file', 'p.jpg', 'image/jpeg', jpg);
  await ready(page, '#t-outcome');
  assert.match(await page.textContent('#t-verdict'), /^4 pages, 38 × 51 cm/);
  const poster = await pdfInfo((await saved(page, '#t-download')).bytes, 'poster');
  if (poster) assert.match(poster, /Pages:\s+4\b/);
  await shot(page, 'poster');

  page = await open('/photo-print-size-checker/');
  await upload(page, '#v-file', 'p.heic', 'image/heic', heic);
  await page.waitForSelector('#v-verdict:not([hidden])');
  assert.match(await page.textContent('#v-verdict'), /4 × 6/);
  console.log('selling and printing ok');

  page = await open('/photo-rules/ibps-photo-signature-size/');
  await upload(page, '#t-file', 'p.jpg', 'image/jpeg', jpg);
  for (const [i, size, min, max] of [[0, [200, 230], 20480, 50000], [1, [140, 60], 10240, 20000], [3, [800, 400], 51200, 100000]]) {
    await page.selectOption('#e-item', String(i));
    await page.waitForFunction((t) => document.querySelector('#t-verdict').textContent.startsWith(t) && !document.querySelector('#t-outcome').hidden, size.join(' × '));
    f = await saved(page, '#t-download');
    assert.deepEqual(await dims(page, f.bytes), size);
    assert(f.bytes.length >= min && f.bytes.length <= max);
  }
  await shot(page, 'preset');
  page = await open('/photo-rules/uk-visa-photo-checker/');
  await upload(page, '#z-file', 'p.jpg', 'image/jpeg', jpg);
  await page.waitForSelector('#z-verdict:not([hidden])');
  assert.match(await page.textContent('#z-facts'), /Pass: 900 × 1200[\s\S]*Fail: 22\.6 KB/);
  console.log('presets ok');
}
