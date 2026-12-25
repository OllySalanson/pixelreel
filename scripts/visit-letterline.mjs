// The front page on a bad line: the letter's pictures lost, late or never; a photo given where what holds it is gone; Hear on a slow and a lost line; the ways to begin pressed early
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`LINE ${what}: ${String(o).replace(/\s*\n\s*/g, ' // ').slice(0, 700)}`), FIT = readFileSync(new URL('./site-fit.js', import.meta.url), 'utf8');
const c = await chromium.launch(), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const open = async (w, h, more = {}) => {
  const phone = w < 700, context = await c.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block', ...(phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}), ...more });
  await context.route(/google|doubleclick/, (r) => r.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); page.on('pageerror', (e) => say('page error', e.message)); return page;
};
const shot = (page, name) => page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 72, scale: 'css' });
const stands = (page) => page.evaluate(() => { const ask = document.getElementById('munch-ask'), m = document.getElementById('munch'), list = document.querySelector('.mynotes-try-list'); return `key ${ask?.offsetHeight ? `"${ask.innerText}"` : 'gone'} | letter ${m.offsetHeight ? `${m.offsetHeight} high, ${'on' in m.dataset ? 'alive' : 'dead'}` : 'out of sight'} | the questions at ${Math.round(list.getBoundingClientRect().top + scrollY)} | says "${document.getElementById('mynotes-try-says')?.textContent}"`; });
for (const [name, how] of [['lost', 'lost'], ['late', 'late']]) {
  const page = await open(390, 800); let off = true;
  await page.route(/letter(-answer|-page)?[\w-]*\.(png|jpg|webp)/, async (r) => { if (!/film-letter/.test(r.request().url()) && off) { if (how === 'lost') return r.abort(); await wait(2500); } return r.continue(); });
  await page.goto('/', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1500); say(`${name}, before`, await stands(page));
  await page.locator('#munch-ask').scrollIntoViewIfNeeded(); await page.locator('#munch-ask').click(); await page.waitForTimeout(500); say(`${name}, half a second after the press`, await stands(page)); await shot(page, `${name}-1`);
  await page.waitForTimeout(3500); say(`${name}, four seconds after`, await stands(page)); await shot(page, `${name}-2`);
  off = false; const key = page.locator('#munch-ask'); if (await key.count() && await key.isVisible()) { await key.click(); await page.waitForTimeout(6000); say(`${name}, pressed again with the line back`, await stands(page)); await shot(page, `${name}-3`); }
}
{ // a page left open over a release: what holds their own letter is gone
  const page = await open(1366, 800); await page.route(/feed\.js/, (r) => r.fulfill({ status: 404, body: '' })); await page.goto('/', { waitUntil: 'load' }); await page.waitForTimeout(2500);
  const png = Buffer.from(await page.evaluate(() => { const k = document.createElement('canvas'); k.width = 600; k.height = 800; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 800); g.fillStyle = '#111'; g.font = '28px sans-serif'; g.fillText('Your bill is 14 pounds.', 60, 200); return k.toDataURL('image/png').split(',')[1]; }), 'base64'); writeFileSync('/tmp/a-letter.png', png);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.munch-yours:visible').first().click()]); await page.waitForTimeout(1200); await chooser.setFiles('/tmp/a-letter.png'); await page.waitForTimeout(2500);
  say('their own, with feed.js gone', await page.evaluate(() => { const l = document.getElementById('mynotes-list'); return `in the box's list, on show: ${l.offsetHeight > 0 && l.children.length} | feeding "${document.getElementById('make').dataset.feeding ?? ''}" | "${l.innerText.trim().slice(0, 120)}"`; })); await shot(page, 'yours-gone');
}
{ // Hear, on a slow line, pressed twice; and lost
  const page = await open(390, 800); let off = false; await page.route(/\.(mp3|m4a)|play\.json|voice-/, async (r) => { if (off) return r.abort(); await wait(1200); return r.continue(); });
  await page.goto('/how', { waitUntil: 'load' }); const hear = page.locator('button[data-hear]').first(); await hear.scrollIntoViewIfNeeded(); await page.waitForTimeout(800);
  const at = () => hear.evaluate((b) => `"${b.innerText}" ${b.className.includes('is-coming') ? 'blinking' : ''}`);
  say('Hear, before', await at()); await hear.click(); await page.waitForTimeout(700); say('Hear, pressed once', await at()); await shot(page, 'hear-1'); await hear.click(); await page.waitForTimeout(5000); say('Hear, pressed again', await at());
  off = true; const other = page.locator("button[data-hear]:visible").nth(1); if (await other.count()) { await other.scrollIntoViewIfNeeded(); await other.click(); await page.waitForTimeout(2500); say('Hear, no line', await other.evaluate((b) => b.innerText)); await shot(page, 'hear-lost'); }
}
for (const [to, w] of [['/', 320], ['/', 1280], ['/how', 320]]) { const p = await open(w, 780); await p.goto(to, { waitUntil: 'load' }); await p.waitForTimeout(1200); say(`fit ${to} ${w}`, await p.evaluate(FIT)); }
await c.close(); process.exit(0);
