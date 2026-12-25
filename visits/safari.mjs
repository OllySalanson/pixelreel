// Safari's engine, a file nobody has touched: what the page reads of it, and what goes when Make it is pressed
import { webkit, chromium } from 'playwright'; import { mkdirSync, writeFileSync } from 'node:fs'; import { wait } from './lib.mjs';
const dir = `${process.env.RUNNER_TEMP}/safari`; mkdirSync(dir, { recursive: true });
const pdf = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n%%EOF'); writeFileSync(`${dir}/letter.pdf`, pdf);
for (const kind of [webkit, chromium]) for (const port of [8793, 8803]) for (const how of ['path', 'bytes']) {
  const browser = await kind.launch(), page = await (await browser.newContext({ viewport: { width: 390, height: 664 } })).newPage(), name = `${kind.name()} ${port} ${how}`;
  page.on('pageerror', (e) => console.log(name, 'FAULT', e.message)); page.on('console', (c) => c.type() === 'error' && console.log(name, 'console', c.text().slice(0, 160)));
  page.on('request', (r) => r.url().includes('/try') && console.log(name, 'asks', r.method(), r.url().slice(-30), (r.postData() ?? '').length)); page.on('response', (r) => r.url().includes('/try') && console.log(name, 'answered', r.status()));
  page.on('requestfailed', (r) => r.url().includes('/try') && console.log(name, 'failed', r.failure()?.errorText));
  await page.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(800);
  await page.evaluate(() => document.addEventListener('change', async (e) => { const f = e.target.files?.[0]; if (f) window.read = `${f.name} ${f.type} ${f.size}: ${await f.slice(0, 8).text().catch((x) => x.message)}`; }, true));
  await page.locator('#make input[type=file]').first().setInputFiles(how === 'path' ? `${dir}/letter.pdf` : { name: 'letter.pdf', mimeType: 'application/pdf', buffer: pdf }); await wait(1200);
  console.log(name, 'the page read:', await page.evaluate(() => window.read), '| clipped:', (await page.locator('#mynotes').innerText()).includes('PDF'));
  await page.locator('#mynotes-make').click();
  for (const at of [0.3, 1.5, 4, 9]) { await wait(at === 0.3 ? 300 : 2500); console.log(name, at, JSON.stringify(await page.locator('#mynotes-says').textContent().catch(() => 'gone')), page.url().slice(-26)); }
  await browser.close();
}
