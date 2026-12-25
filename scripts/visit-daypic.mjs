// the examples page as somebody meets it, for its before and after pictures
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), c = await chromium.launch(), say = (what, o) => console.log(`DAYPIC ${what}: ${JSON.stringify(o).slice(0, 500)}`);
for (const [w, h] of [[1280, 800], [390, 844]]) {
  const x = await c.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block' }), p = await x.newPage(); p.on('pageerror', (e) => say('PAGE ERROR', e.message));
  await x.route(/google-analytics|googletagmanager/, (r) => r.abort());
  await p.goto('/examples', { waitUntil: 'load' }); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(async () => { for (let y = 0; y < 3000; y += 400) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((ok) => setTimeout(ok, 150)); } scrollTo({ top: 0, behavior: 'instant' }); }); await p.waitForTimeout(500);
  const asked = await p.evaluate(() => [...document.querySelectorAll('[data-asked]')].map((e) => e.dataset.asked)); say(`${w}`, { named: asked.length, once: new Set(asked).size, head: document_head(await p.locator('h1').innerText()), tall: await p.evaluate(() => document.documentElement.scrollHeight) });
  await p.screenshot({ path: `${out}/page-${w}.jpg`, type: 'jpeg', quality: 70, clip: { x: 0, y: 0, width: w, height: w > 700 ? 1500 : 2000 }, fullPage: true });
  await x.close();
}
function document_head(words) { return words.replace(/\s+/g, ' '); }
await c.close(); process.exit(0);
