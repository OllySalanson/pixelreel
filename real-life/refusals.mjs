// She presses Make it, and it cannot be done: no internet, a file that changed, the hour's reels all used up. Is the line that says so on the screen, on the windows people really have, or under its bottom edge?
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AS_LIVE, browserOf, finish, IPHONE, PHONE, sleep, stand, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '1', PIXELREEL_TRIES_PER_HOUR: '500' });
const WINDOWS = { 'laptop 1366 by 650': { viewport: { width: 1366, height: 650 } }, 'Windows laptop at 125%, 1536 by 695': { viewport: { width: 1536, height: 695 } }, 'MacBook Air 1440 by 789': { viewport: { width: 1440, height: 789 } }, 'small laptop at 150%, 1280 by 585': { viewport: { width: 1280, height: 585 } }, 'big screen 1920 by 970': { viewport: { width: 1920, height: 970 } }, 'iPad 820 by 1100': { viewport: { width: 820, height: 1100 }, hasTouch: true }, 'iPhone 390 by 664': IPHONE, 'Android 412 by 732': { ...PHONE, viewport: { width: 412, height: 732 } }, 'small Android 360 by 560': { ...PHONE, viewport: { width: 360, height: 560 } } };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FAAhKDveksOjmAAAAAElFTkSuQmCC', 'base64');
const where = (page) => page.evaluate(() => { const line = [...document.querySelectorAll('.mynotes [role=status], .mynotes [aria-live], .mynotes-says, dialog[open] h2')].filter((e) => e.offsetWidth && e.innerText.trim()).sort((a, b) => b.innerText.length - a.innerText.length)[0]; if (!line) return 'NOTHING IS SAID'; const r = line.getBoundingClientRect(), seen = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / r.height; return `${seen > 0.95 ? 'in sight' : seen > 0.05 ? `HALF SEEN (${Math.round(seen * 100)}%)` : `OUT OF SIGHT, ${Math.round(r.top - innerHeight)} under the edge`}: "${line.innerText.replace(/\s+/g, ' ').slice(0, 90)}"`; });
const go = (name, device) => async () => {
  const b = await browserOf(), tell = async (what, before, words = 'How do I look after a tomato plant') => {
    const c = await b.newContext({ ...device, locale: 'en-GB' }), page = await c.newPage(); page.setDefaultTimeout(8000);
    try { await page.goto(here.url); await sleep(1100); if (words) await page.locator('.mynotes textarea').first().fill(words); await before(page, c); await page.locator('#mynotes-make').click(); await sleep(3500); console.log(`[refused] ${name}, ${what}: ${await where(page)}`); if (/1366|iPhone/.test(name)) await page.screenshot({ path: join(out, `${name}-${what}`.replace(/\W+/g, '-') + '.jpg'), type: 'jpeg', quality: 60 }); } catch (e) { console.log(`[refused] ${name}, ${what}: !! ${e.message.split('\n')[0]}`); }
    await c.close();
  };
  await tell('no internet', (page, c) => c.setOffline(true));
  await tell('no internet, with a photo on', async (page, c) => { await page.locator('input[type=file]').first().setInputFiles({ name: 'letter.png', mimeType: 'image/png', buffer: PNG }); await sleep(600); await c.setOffline(true); });
  await tell('a photo cropped since', async (page) => { const p = join(mkdtempSync(join(tmpdir(), 'r-')), 'letter.png'); writeFileSync(p, PNG); await page.locator('input[type=file]').first().setInputFiles(p); await sleep(600); writeFileSync(p, Buffer.concat([PNG, PNG])); }, '');
  await tell('long words, no internet', (page, c) => c.setOffline(true), 'My mother has had a letter from the council about her garden and I do not understand it at all. '.repeat(6));
};
await together(...Object.entries(WINDOWS).map(([n, d]) => go(n, d)));
await finish(out); await here.stop(); process.exit(0);
