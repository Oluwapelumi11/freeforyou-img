// The portrait background tool, on NASA's public-domain portrait of Eileen Collins.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';

export default async function ({ open, upload, ready, saved, pixel, shot }) {
  const page = await open('/white-background-id-photo/');
  const start = Date.now();
  await upload(page, '#t-file', 'me.png', 'image/png', await readFile('tests/fixtures/portrait.png'));
  await ready(page, '#t-outcome');
  const took = Date.now() - start;
  let f = await saved(page, '#t-download');
  await writeFile('tests/output/background.jpg', f.bytes);
  assert((await pixel(page, f.bytes, 0.8, 0.04)).slice(0, 3).every((v) => v > 245), 'background is white');
  assert((await pixel(page, f.bytes, 0.45, 0.3))[2] < 235, 'face is kept');
  assert((await pixel(page, f.bytes, 0.58, 0.72))[0] < 250, 'clothes are kept');
  await page.selectOption('#bg-brush', '0');
  const b = await page.locator('#bg-view').boundingBox();
  await page.mouse.click(b.x + b.width * 0.3, b.y + b.height * 0.9);
  await page.waitForFunction(() => document.querySelector('#t-outcome').hidden);
  await ready(page, '#t-outcome');
  f = await saved(page, '#t-download');
  assert((await pixel(page, f.bytes, 0.3, 0.9)).slice(0, 3).every((v) => v > 245), 'brush removes');
  await page.fill('#bg-max', '30');
  await page.waitForFunction(() => { const t = document.querySelector('#t-verdict').textContent.match(/([\d.]+) KB/); return t && Number(t[1]) <= 30 && !document.querySelector('#t-outcome').hidden; });
  assert((await saved(page, '#t-download')).bytes.length <= 30000);
  await shot(page, 'background');
  console.log(`portrait background ok, ${took} ms`);
}
