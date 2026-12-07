// Browser checks for counting, graph reading and print preparation.
import assert from 'node:assert/strict';

export default async function ({ open, draw, upload, ready, saved, dims, pixel, shot, card, jpg }) {
  const says = (page, text) => page.waitForFunction((t) => document.querySelector('#t-verdict').textContent.includes(t) && !document.querySelector('#t-outcome').hidden, text, { timeout: 60000 });
  const tap = async (page, view, w, h, spots) => {
    await page.locator(view).scrollIntoViewIfNeeded();
    for (const [x, y] of spots) { const b = await page.locator(view).boundingBox(); await page.mouse.click(b.x + (b.width * x) / w, b.y + (b.height * y) / h); }
  };
  let page = await open('/count-objects-in-photo/');
  const dish = await draw(page, 1200, 900, 'image/jpeg', `x.fillStyle = '#e9dcb8'; x.fillRect(0, 0, w, h); x.fillStyle = '#7a3b2e'; for (const [a, b] of [[200, 200], [600, 300], [900, 700]]) { x.beginPath(); x.arc(a, b, 20, 0, 7); x.fill(); }`);
  await upload(page, '#t-file', 'dish.jpg', 'image/jpeg', dish);
  await page.waitForFunction(() => document.querySelector('#t-status').textContent.startsWith('Tap the first'));
  await page.fill('#ct-name', 'Colonies');
  await tap(page, '#ct-view', 1200, 900, [[200, 200], [600, 300], [900, 700], [400, 700], [400, 700]]);
  await says(page, '3 counted');
  assert.equal(await page.textContent('#t-detail'), 'Colonies: 3');
  await shot(page, 'count');

  page = await open('/number-parts-on-photo/');
  await upload(page, '#t-file', 'card.png', 'image/png', card);
  await page.waitForFunction(() => document.querySelector('#t-status').textContent.startsWith('Tap the first'));
  const [cw, ch] = await dims(page, card);
  await tap(page, '#pt-view', cw, ch, [[cw * 0.2, ch * 0.5], [cw * 0.7, ch * 0.3]]);
  await page.fill('#pt-note0', 'Photo area, scratched along the left edge and needs replacing');
  await page.fill('#pt-note1', 'Name line');
  await says(page, '2 parts');
  await page.waitForFunction(() => document.querySelector('#t-detail').textContent.startsWith('The list') && !document.querySelector('#t-outcome').hidden);
  assert((await dims(page, (await saved(page, '#t-download')).bytes))[1] > ch, 'list added below');
  await shot(page, 'callouts');

  page = await open('/get-data-from-graph-image/');
  const graph = await draw(page, 1000, 800, 'image/png', `x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#111'; x.lineWidth = 3; x.beginPath(); x.moveTo(100, 100); x.lineTo(100, 700); x.lineTo(900, 700); x.stroke(); x.fillStyle = '#d33'; for (const [a, b] of [[260, 580], [500, 400]]) x.fillRect(a - 6, b - 6, 12, 12);`);
  await upload(page, '#t-file', 'graph.png', 'image/png', graph);
  await page.waitForFunction(() => document.querySelector('#t-status').textContent.startsWith('4 axis'));
  await tap(page, '#pl-view', 1000, 800, [[100, 700], [900, 700], [100, 700], [100, 100], [500, 400], [260, 580]]);
  await says(page, '2 points');
  const rows = (await saved(page, '#t-download')).bytes.toString().trim().split('\r\n').slice(1).map((r) => r.split(',').map(Number));
  for (const [got, want] of [[rows[0], [2, 20]], [rows[1], [5, 50]]]) assert(Math.abs(got[0] - want[0]) < 0.06 && Math.abs(got[1] - want[1]) < 0.6, `${got} should be ${want}`);
  await shot(page, 'plot');
  console.log('marking tools ok');

  page = await open('/pure-white-background/');
  const mug = await draw(page, 800, 800, 'image/jpeg', `const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f4f3f1'); g.addColorStop(1, '#e6e5e4'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#27508a'; x.fillRect(250, 250, 300, 320);`);
  await upload(page, '#h-file', 'mug.jpg', 'image/jpeg', mug);
  await ready(page, '#h-download');
  let f = await saved(page, '#h-download');
  for (const [x, y] of [[0.02, 0.02], [0.98, 0.98], [0.5, 0.1]]) assert.deepEqual((await pixel(page, f.bytes, x, y)).slice(0, 3), [255, 255, 255]);
  await shot(page, 'white');
  page = await open('/fix-dtf-transparent-edges/');
  await upload(page, '#h-file', 'art.png', 'image/png', await draw(page, 600, 600, 'image/png', `x.shadowBlur = 40; x.shadowColor = '#000'; x.fillStyle = '#e33'; x.beginPath(); x.arc(300, 300, 200, 0, 7); x.fill();`));
  await ready(page, '#h-download');
  assert.match(await page.textContent('#h-list'), /faded pixels fixed/);
  page = await open('/compare-two-images/');
  const changed = await draw(page, cw, ch, 'image/png', `const i = new Image(); i.src = 'data:image/png;base64,${card.toString('base64')}'; await i.decode(); x.drawImage(i, 0, 0); x.fillStyle = '#111'; x.fillRect(w * 0.8, h * 0.8, 40, 20);`);
  await page.setInputFiles('#l-file', [{ name: 'old.png', mimeType: 'image/png', buffer: card }, { name: 'new.png', mimeType: 'image/png', buffer: changed }]);
  await says(page, '1 area has changed');
  await shot(page, 'compare');
  page = await open('/photo-to-lithophane-stl/');
  await upload(page, '#t-file', 'p.jpg', 'image/jpeg', jpg);
  await says(page, '100 × 13');
  f = await saved(page, '#t-download');
  assert.equal(f.bytes.length, 84 + f.bytes.readUInt32LE(80) * 50);
  console.log('print preparation ok');

  page = await open('/');
  await page.fill('#find', 'lawyer');
  assert.equal(await page.locator('.problems li:visible').count(), 1);
  await page.fill('#find', 'zzzz');
  assert.match(await page.textContent('#find-none'), /Nothing matches/);
  console.log('search ok');
}
