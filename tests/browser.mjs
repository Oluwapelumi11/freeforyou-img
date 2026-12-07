// Runs the built site in a real browser, with the production security headers.
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';
import { unzipSync } from 'fflate';
import batch2 from './batch2.browser.mjs';
import batch3 from './batch3.browser.mjs';
import batch4 from './batch4.browser.mjs';
import batch5 from './batch5.browser.mjs';

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const csp = (await readFile('public/_headers', 'utf8')).match(/Content-Security-Policy: (.*)/)[1].trim();
assert((await readFile('nginx-headers.conf', 'utf8')).includes(csp), 'nginx and _headers must send the same security policy');
const server = createServer(async (req, res) => {
  let path = new URL(req.url, 'http://x').pathname;
  if (path.endsWith('/')) path += 'index.html';
  try {
    const body = await readFile(join('dist', path));
    res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream', 'content-security-policy': csp }).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(0);
const base = `http://localhost:${server.address().port}`;
await mkdir('tests/output', { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
const problems = [];
async function open(path, options = {}) {
  const page = await (await browser.newContext(options)).newPage();
  page.on('console', (m) => m.type() === 'error' && problems.push(`${path}: ${m.text()}`));
  page.on('pageerror', (e) => problems.push(`${path}: ${e}`));
  await page.goto(base + path);
  return page;
}
const draw = async (page, w, h, type, code) => Buffer.from(await page.evaluate(`(async () => {
  const w = ${w}, h = ${h}, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d');
  ${code}
  const b = await new Promise((r) => c.toBlob(r, '${type}', 0.95));
  return new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(b); });
})()`), 'base64');
const backdrop = `const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#e8c39e'); g.addColorStop(1, '#31507a'); x.fillStyle = g; x.fillRect(0, 0, w, h);`;
const detail = `for (let i = 0; i < 60000; i++) { x.fillStyle = 'hsl(' + (i * 47) % 360 + ' 45% ' + (30 + i % 50) + '%)'; x.fillRect((i * 7919) % w, (i * 104729) % h, 9 + i % 40, 7 + i % 23); }`;
const idCard = `x.fillStyle = '#e3eee6'; x.fillRect(0, 0, w, h); x.fillStyle = '#23533d'; x.fillRect(0, 0, w, 170);
  x.fillStyle = '#fff'; x.font = '700 70px Arial'; x.fillText('SAMPLE IDENTITY CARD', 70, 110);
  x.fillStyle = '#9ab'; x.fillRect(80, 250, 430, 560); x.fillStyle = '#456'; x.beginPath(); x.arc(295, 450, 110, 0, 7); x.fill(); x.fillRect(150, 590, 290, 220);
  x.fillStyle = '#111'; x.font = '52px Arial'; ['Name: Sample Person', 'Number: 0000 0000 000', 'Born: 01 Jan 1990'].forEach((t, i) => x.fillText(t, 590, 340 + i * 120));`;
const saved = async (page, button) => {
  const [d] = await Promise.all([page.waitForEvent('download'), page.click(button)]);
  return { name: d.suggestedFilename(), bytes: await readFile(await d.path()) };
};
const decodes = (page, sel) => page.$eval(sel, async (i) => { await i.decode(); return [i.naturalWidth, i.naturalHeight]; });
const upload = (page, sel, name, mimeType, buffer) => page.setInputFiles(sel, { name, mimeType, buffer });
const ready = (page, sel) => page.waitForSelector(`${sel}:not([hidden])`, { timeout: 90000 });

try {
  let page = await open('/compress-image-to-kb/');
  const big = await draw(page, 4000, 3000, 'image/jpeg', backdrop + detail);
  const small = await draw(page, 200, 230, 'image/png', backdrop);
  await upload(page, '#c-file', 'me.jpg', 'image/jpeg', big);
  for (const kb of [50, 20, 100, 200, 500]) {
    // Timed inside the page, so the test tool's own delays are not counted.
    const ms = await page.evaluate(async (kb) => {
      const start = performance.now();
      document.querySelector(`[data-kb="${kb}"]`).click();
      while (document.querySelector('#c-outcome').hidden) await new Promise((r) => setTimeout(r, 10));
      return Math.round(performance.now() - start);
    }, kb);
    const f = await saved(page, '#c-download');
    console.log(`${(big.length / 1e6).toFixed(1)} MB photo to ${kb} KB: ${f.bytes.length} bytes, ${(await decodes(page, '#c-preview')).join('x')}, ${ms} ms`);
    assert(f.bytes.length <= kb * 1000 && f.bytes.length > kb * 750, `${kb} KB target`);
    assert.equal(f.name, `me-${kb}kb.jpg`);
  }
  await page.fill('#c-max', '50');
  await page.fill('#c-min', '20');
  await upload(page, '#c-file', 'small.png', 'image/png', small);
  await page.waitForFunction(() => document.querySelector('#c-detail').textContent.includes('Blank data'));
  const padded = await saved(page, '#c-download');
  assert(padded.bytes.length >= 20480 && padded.bytes.length <= 50000, 'minimum size');
  assert.deepEqual(await decodes(page, '#c-preview'), [200, 230]);
  await page.fill('#c-min', '50');
  await page.waitForSelector('#c-status.error');
  assert(await page.isHidden('#c-outcome'), 'no stale download');
  await page.fill('#c-min', '0');
  await upload(page, '#c-file', 'x.jpg', 'image/jpeg', Buffer.from('not a picture'));
  await page.waitForFunction(() => document.querySelector('#c-status').textContent.includes('could not be opened'));
  await page.context().setOffline(true);
  await upload(page, '#c-file', 'me.jpg', 'image/jpeg', big);
  await ready(page, '#c-outcome');
  console.log('second photo works offline');

  page = await open('/watermark-id-copy/');
  const card = await draw(page, 1600, 1010, 'image/png', idCard);
  await page.context().setOffline(true);
  await page.fill('#s-to', 'Acme Homes');
  await upload(page, '#s-file', 'id.png', 'image/png', card);
  await ready(page, '#s-outcome');
  assert.equal((await saved(page, '#s-download')).name, 'id-stamped.jpg');
  console.log('stamp works offline');
  await page.screenshot({ path: 'tests/output/stamp-desktop.png', fullPage: true });

  const shot = (p, name) => p.screenshot({ path: `tests/output/${name}.png`, fullPage: true });
  const heic = await readFile('tests/fixtures/phone.heic');
  const jpg = await readFile('tests/fixtures/phone.jpg');
  const dims = (p, bytes) => p.evaluate(async (b64) => { const i = new Image(); i.src = `data:image/jpeg;base64,${b64}`; await i.decode(); return [i.naturalWidth, i.naturalHeight]; }, bytes.toString('base64'));
  const pixel = (p, bytes, fx, fy) => p.evaluate(async ([b64, fx, fy]) => { const i = new Image(); i.src = `data:image/png;base64,${b64}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return [...x.getImageData(Math.floor(c.width * fx), Math.floor(c.height * fy), 1, 1).data]; }, [bytes.toString('base64'), fx, fy]);

  // An iPhone photo goes straight into a tool, in a browser that cannot open HEIC itself.
  page = await open('/resize-image-pixels-dpi/');
  await page.fill('#r-max', '20');
  await upload(page, '#t-file', 'phone.heic', 'image/heic', heic);
  await ready(page, '#t-outcome');
  let f = await saved(page, '#t-download');
  assert.deepEqual(await dims(page, f.bytes), [200, 230]);
  assert.deepEqual([...f.bytes.subarray(13, 18)], [1, 1, 44, 1, 44], '300 DPI');
  assert(f.bytes.length <= 20000);
  await page.selectOption('#r-unit', 'cm'); await page.fill('#r-width', '3.5'); await page.fill('#r-height', '4.5');
  await page.waitForFunction(() => document.querySelector('#t-verdict').textContent.startsWith('413 × 531'));
  await page.locator('#r-view').press('ArrowLeft');
  await ready(page, '#t-outcome');
  await shot(page, 'resize');
  await page.fill('#r-width', '');
  await page.waitForSelector('#t-status.error');
  assert(await page.isHidden('#t-outcome'));
  console.log('resize ok, HEIC opens in shared loader');

  page = await open('/clean-signature-photo/');
  const paper = await draw(page, 1400, 900, 'image/jpeg', `const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#d8d6cf'); g.addColorStop(1, '#77767a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#1d2c66'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(400, 500); x.bezierCurveTo(500, 200, 560, 700, 640, 450); x.bezierCurveTo(700, 300, 760, 640, 840, 430); x.lineTo(1000, 480); x.stroke();`);
  await upload(page, '#t-file', 'sig.jpg', 'image/jpeg', paper);
  await ready(page, '#t-outcome');
  f = await saved(page, '#t-download');
  const [sw, sh] = await dims(page, f.bytes);
  assert(sw > 600 && sw < 760 && sh < 420, `signature trimmed, got ${sw}x${sh}`);
  for (const [x, y] of [[0.02, 0.02], [0.98, 0.98], [0.98, 0.02]]) assert((await pixel(page, f.bytes, x, y))[0] > 250, 'shadow became white');
  assert(f.bytes.length <= 20000);
  await shot(page, 'signature');
  await page.selectOption('#g-type', 'png');
  await page.waitForFunction(() => document.querySelector('#t-download').download.endsWith('.png') && !document.querySelector('#t-outcome').hidden);
  assert.equal((await pixel(page, (await saved(page, '#t-download')).bytes, 0.01, 0.01))[3], 0, 'transparent');
  console.log('signature ok');

  page = await open('/black-out-id-number/');
  await upload(page, '#t-file', 'id.png', 'image/png', card);
  await page.waitForFunction(() => document.querySelector('#t-status').textContent.includes('Drag across'));
  assert(await page.isHidden('#t-outcome'), 'nothing to download before covering');
  const b = await page.locator('#b-view').boundingBox();
  const at = (fx, fy) => [b.x + b.width * fx, b.y + b.height * fy];
  await page.mouse.move(...at(0.36, 0.40)); await page.mouse.down(); await page.mouse.move(...at(0.75, 0.48), { steps: 5 }); await page.mouse.up();
  await ready(page, '#t-outcome');
  f = await saved(page, '#t-download');
  for (const x of [0.38, 0.5, 0.6, 0.73]) assert((await pixel(page, f.bytes, x, 0.44))[0] < 6, 'solid black');
  assert((await pixel(page, f.bytes, 0.9, 0.9))[0] > 200, 'rest untouched');
  await shot(page, 'blackout');
  console.log('black out ok');

  page = await open('/remove-location-from-photo/');
  for (const [name, type, bytes] of [['p.jpg', 'image/jpeg', jpg], ['q.heic', 'image/heic', heic]]) {
    await upload(page, '#t-file', name, type, bytes);
    await page.waitForFunction((n) => document.querySelector('#m-facts').textContent.includes('6.45000, 3.38333') && document.querySelector('#t-download').download.startsWith(n) && !document.querySelector('#t-outcome').hidden, name[0]);
    f = await saved(page, '#t-download');
    assert(!f.bytes.includes('TestPhone') && !f.bytes.includes('secret note'));
    assert.deepEqual(await dims(page, f.bytes), name === 'p.jpg' ? [900, 1200] : [1200, 900], 'still the right way up');
  }
  await shot(page, 'metadata');
  await upload(page, '#t-file', 'w.webp', 'image/webp', await draw(page, 300, 200, 'image/webp', backdrop));
  await page.waitForFunction(() => document.querySelector('#m-summary').textContent.includes('could not be read') && document.querySelector('#t-download').download === 'w-clean.jpg' && !document.querySelector('#t-outcome').hidden);
  console.log('location removal ok');

  page = await open('/heic-to-jpg/');
  await page.setInputFiles('#h-file', [['a.heic', heic], ['b.heic', heic], ['broken.heic', Buffer.from('nope')]].map(([name, buffer]) => ({ name, mimeType: 'image/heic', buffer })));
  await ready(page, '#h-download');
  f = await saved(page, '#h-download');
  const files = unzipSync(f.bytes);
  assert.deepEqual(Object.keys(files), ['a.jpg', 'b.jpg']);
  // ZIP dates are packed: years since 1980, month, day.
  const packed = f.bytes.readUInt16LE(f.bytes.indexOf('PK') + 14);
  assert.deepEqual([(packed >> 9) + 1980, (packed >> 5) & 15, packed & 31], [2026, 3, 4], 'date taken kept');
  assert.deepEqual(await dims(page, Buffer.from(files['a.jpg'])), [1200, 900]);
  await shot(page, 'heic');
  await upload(page, '#h-file', 'one.heic', 'image/heic', heic);
  await page.waitForFunction(() => document.querySelector('#h-download').download === 'one.jpg' && !document.querySelector('#h-download').hidden);
  console.log('HEIC batch ok');

  page = await open('/passport-photos-print-sheet/');
  await upload(page, '#t-file', 'p.jpg', 'image/jpeg', jpg);
  await ready(page, '#t-outcome');
  f = await saved(page, '#t-download');
  assert.deepEqual(await dims(page, f.bytes), [1800, 1200]);
  assert.match(await page.textContent('#t-verdict'), /^8 photos/);
  await shot(page, 'passport');
  console.log('passport sheet ok');

  await batch2({ open, draw, upload, ready, saved, dims, pixel, shot, card, jpg, heic, backdrop });
  await batch3({ open, draw, upload, ready, saved, dims, pixel, shot, card, jpg, heic, backdrop });
  await batch4({ open, draw, upload, ready, saved, dims, pixel, shot, card, jpg, heic, backdrop });
  await batch5({ open, draw, upload, ready, saved, dims, pixel, shot, card, jpg, heic, backdrop });

  const allPages = [...(await readFile('dist/sitemap-0.xml', 'utf8')).matchAll(/<loc>https:\/\/[^/]+([^<]*)/g)].map((m) => m[1]);
  const { defaultBrowserType, ...phone } = devices['iPhone 13'];
  for (const [name, path, options] of [['home-desktop', '/', { viewport: { width: 1280, height: 900 } }], ['home-phone', '/', phone], ['stamp-phone', '/watermark-id-copy/', phone], ['privacy-phone', '/privacy/', phone], ...allPages.map((p) => [`phone${p.replaceAll('/', '-')}`, p, phone])]) {
    page = await open(path, options);
    if (name === 'home-phone') { await upload(page, '#c-file', 'me.jpg', 'image/jpeg', big); await ready(page, '#c-outcome'); }
    if (name === 'stamp-phone') { await upload(page, '#s-file', 'id.png', 'image/png', card); await ready(page, '#s-outcome'); }
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} scrolls sideways`);
    await page.screenshot({ path: `tests/output/${name}.png`, fullPage: true });
  }
  assert.deepEqual(problems, []);
  console.log('all browser checks passed');
} finally {
  if (problems.length) console.log(problems);
  await browser.close();
  server.close();
}
