// Browser checks for the specialist tools. Called by browser.mjs with its helpers.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { unzipSync } from 'fflate';

export default async function ({ open, draw, upload, ready, saved, dims, pixel, shot, card, jpg, heic, backdrop }) {
  const keep = async (page, name) => { const f = await saved(page, '#t-download'); await writeFile(`tests/output/${name}`, f.bytes); return f; };
  const says = (page, text) => page.waitForFunction((t) => document.querySelector('#t-verdict').textContent.includes(t) && !document.querySelector('#t-outcome').hidden, text, { timeout: 60000 });
  const pile = [{ name: 'IMG_1.jpg', mimeType: 'image/jpeg', buffer: jpg }, { name: 'IMG_2.heic', mimeType: 'image/heic', buffer: heic }, { name: 'chat.png', mimeType: 'image/png', buffer: card }];
  const slide = async (page, view, w, h, moves) => {
    await page.locator(view).scrollIntoViewIfNeeded();
    const b = await page.locator(view).boundingBox();
    for (const [from, to] of moves) {
      const at = ([x, y]) => [b.x + (b.width * x) / w, b.y + (b.height * y) / h];
      await page.mouse.move(...at(from)); await page.mouse.down(); await page.mouse.move(...at(to), { steps: 3 }); await page.mouse.up();
    }
  };

  let page = await open('/exhibit-stamp-photos/');
  await page.setInputFiles('#l-file', pile);
  await ready(page, '#t-outcome');
  await page.fill('#ex-title', 'Sample v Landlord, tenancy deposit');
  await page.locator('#l-list input').first().fill('Damp on the bedroom wall, behind the wardrobe');
  await page.fill('#ex-start', '26');
  await says(page, 'Exhibit Z to Exhibit AB');
  await keep(page, 'exhibits.pdf');
  await shot(page, 'exhibits');

  page = await open('/site-photo-report/');
  await page.setInputFiles('#l-file', pile);
  await ready(page, '#t-outcome');
  await page.locator('#l-list input').first().fill('Crack above the lintel, Ọ̀ṣun block B');
  await page.selectOption('#sr-per', '4');
  await says(page, '3 photos on 1 page');
  assert.match(await page.textContent('#t-detail'), /^1 photo has no recorded date/);
  await keep(page, 'report.pdf');
  console.log('exhibits and report ok');

  page = await open('/add-date-time-stamp-to-photos/');
  await page.setInputFiles('#h-file', pile);
  await page.selectOption('#ds-show', 'both');
  await page.waitForFunction(() => document.querySelector('#h-download:not([hidden])')?.textContent.includes('2 files'), null, { timeout: 60000 });
  assert.match(await page.textContent('#h-list'), /2026-03-04[\s\S]*No date recorded/);
  await shot(page, 'datestamp');
  page = await open('/rename-photos-by-date/');
  await page.fill('#rn-job', 'JOB 12/A');
  await page.setInputFiles('#h-file', pile);
  await ready(page, '#h-download');
  const zip = unzipSync((await saved(page, '#h-download')).bytes);
  const names = Object.keys(zip);
  assert.match(names[0], /^JOB-12-A_2026-03-04_\d{4}\.jpg$/);
  assert.equal(names[2], 'JOB-12-A_chat.png');
  assert(Buffer.from(zip[names[0]]).equals(jpg), 'renamed photo is an exact copy');
  console.log('date stamp and rename ok');

  page = await open('/measure-from-photo/');
  // 1 mm is 2 pixels. An A4 sheet at (400, 300), and a 500 mm line.
  const wall = await draw(page, 1600, 1200, 'image/png', `x.fillStyle = '#b9a48c'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(400, 300, 594, 420); x.fillStyle = '#222'; x.fillRect(300, 900, 1000, 14);`);
  await upload(page, '#t-file', 'wall.png', 'image/png', wall);
  await ready(page, '#t-outcome');
  await slide(page, '#ms-view', 1600, 1200, [[[480, 360], [400, 300]], [[1120, 360], [994, 300]], [[1120, 720], [994, 720]], [[480, 720], [400, 720]], [[320, 960], [300, 907]], [[1280, 960], [1300, 907]]]);
  await page.waitForTimeout(700);
  await ready(page, '#t-outcome');
  const mm = Number((await page.textContent('#t-verdict')).match(/([\d.]+) mm/)[1]);
  assert(Math.abs(mm - 500) < 6, `measured ${mm} mm, expected 500`);
  await page.click('#ms-keep');
  await page.selectOption('#ms-unit', 'cm');
  await says(page, 'cm');
  await shot(page, 'measure');
  console.log(`measure ok: ${mm} mm for 500`);

  page = await open('/align-before-after-photos/');
  const face = (cx, cy, s) => draw(page, 1000, 1000, 'image/jpeg', `${backdrop} x.fillStyle = '#d9a57f'; x.beginPath(); x.arc(${cx}, ${cy}, ${200 * s}, 0, 7); x.fill(); x.fillStyle = '#111'; for (const d of [-80, 80]) { x.beginPath(); x.arc(${cx} + d * ${s}, ${cy}, ${14 * s}, 0, 7); x.fill(); }`);
  await upload(page, '#ba-file0', 'a.jpg', 'image/jpeg', await face(500, 450, 1));
  await upload(page, '#ba-file1', 'b.jpg', 'image/jpeg', await face(430, 560, 1.5));
  await ready(page, '#t-outcome');
  await slide(page, '#ba-view0', 1000, 1000, [[[350, 450], [420, 450]], [[650, 450], [580, 450]]]);
  await slide(page, '#ba-view1', 1000, 1000, [[[350, 450], [310, 560]], [[650, 450], [550, 560]]]);
  await page.waitForFunction(() => /scaled to 6[678]%/.test(document.querySelector('#t-detail').textContent) && !document.querySelector('#t-outcome').hidden);
  await shot(page, 'align');
  console.log('before and after ok');

  page = await open('/journal-figure-dpi-tiff/');
  const chart = await draw(page, 1200, 800, 'image/png', `x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.lineWidth = 12; [['#d62728', 0], ['#2ca02c', 130], ['#1f77b4', 260]].forEach(([c, o]) => { x.strokeStyle = c; x.beginPath(); for (let i = 0; i < 11; i++) x.lineTo(100 + i * 100, 620 - o - Math.sin(i + o) * 60); x.stroke(); }); x.fillStyle = '#111'; x.font = '40px Arial'; x.fillText('Growth over time', 400, 60);`);
  await upload(page, '#t-file', 'fig.png', 'image/png', chart);
  await says(page, '1004 × 669 pixels at 300 DPI');
  await keep(page, 'fig.tif');
  await page.fill('#fg-width', '170');
  await says(page, '2008');
  assert.match(await page.textContent('#t-detail'), /only has 179 DPI/);
  page = await open('/combine-figure-panels/');
  await page.setInputFiles('#l-file', [chart, card, chart].map((buffer, i) => ({ name: `${i}.png`, mimeType: 'image/png', buffer })));
  await says(page, '3 panels, 2008');
  await shot(page, 'panels');
  page = await open('/add-scale-bar-to-image/');
  await upload(page, '#t-file', 'cells.png', 'image/png', chart);
  await ready(page, '#t-outcome');
  await page.selectOption('#sb-how', 'pixel');
  await page.fill('#sb-known', '0.25');
  await says(page, '50 µm is 200.0 pixels');
  page = await open('/color-blind-image-checker/');
  await upload(page, '#t-file', 'fig.png', 'image/png', chart);
  await ready(page, '#t-outcome');
  await page.selectOption('#cb-kind', 'all');
  await says(page, 'Five');
  await shot(page, 'colourblind');
  console.log('research tools ok');

  page = await open('/photo-for-laser-engraving/');
  await upload(page, '#t-file', 'p.jpg', 'image/jpeg', jpg);
  await says(page, '1000 × 1333 dots');
  let f = await keep(page, 'laser.png');
  assert.deepEqual(await dims(page, f.bytes), [1000, 1333]);
  page = await open('/halftone-for-screen-printing/');
  await upload(page, '#t-file', 'p.jpg', 'image/jpeg', jpg);
  await page.fill('#lz-width', '100');
  await says(page, '2362 × 3149 dots');
  await shot(page, 'halftone');
  page = await open('/tattoo-stencil-maker/');
  await upload(page, '#t-file', 'card.png', 'image/png', card);
  await says(page, '10.0 ×');
  await keep(page, 'stencil.pdf');
  await shot(page, 'stencil');
  page = await open('/drawing-grid-on-photo/');
  await upload(page, '#t-file', 'p.jpg', 'image/jpeg', jpg);
  await says(page, '6 × 8 squares of 10 cm');
  await shot(page, 'grid');
  page = await open('/photo-to-cross-stitch-pattern/');
  await upload(page, '#t-file', 'card.png', 'image/png', card);
  await says(page, '80 ×');
  await keep(page, 'pattern.pdf');
  await shot(page, 'stitchpattern');
  console.log('maker tools ok');
}
