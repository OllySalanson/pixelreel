// Inside an older Playwright box: does the page fall over after photos go in? Each kind of visit several times over, each in a fresh browser, with the same visit without photos beside it.
/* global document, location */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { webkit, devices } = createRequire('/work/visit.mjs')('playwright');
const [site, tag] = process.argv.slice(2), pic = (n) => ({ name: `${n}.jpeg`, mimeType: 'image/jpeg', buffer: readFileSync(`/work/${n}.jpg`) }), front = pic('front'), back = pic('back');
const wait = (page, ms) => page.waitForTimeout(ms);
async function once(kind, i) {
  const browser = await webkit.launch(), context = await browser.newContext({ ...devices['iPhone SE'], locale: 'en-GB', timezoneId: 'Europe/London', viewport: { width: 375, height: 553 } }), page = await context.newPage(); let crashed = '', at = 'opens';
  page.on('crash', () => { crashed ||= `CRASHED while: ${at}`; }); await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* nowhere */ } });
  const says = () => page.evaluate(() => document.querySelector('#mynotes-says')?.textContent ?? '').catch(() => '?'); let said = '', went = '';
  try {
    await page.goto(site); await wait(page, 1500);
    if (kind !== 'no photo') { at = 'the photos go in'; await page.locator('#mynotes-files').setInputFiles(kind === 'one photo' ? [front] : [front, back]); for (let n = 0; n < 100 && !/added|could not|blur/i.test(said); n++) { await wait(page, 300); said = await says(); } }
    at = 'sits there 8 seconds'; await wait(page, 8000);
    if (kind === 'two, and pressed') { at = 'presses Watch the answer'; await page.locator('#mynotes-make').tap(); for (let n = 0; n < 60 && !page.url().includes('/r/'); n++) await wait(page, 300); went = page.url().replace(site, '').slice(0, 12); await wait(page, 2500); at = 'the wait page'; await wait(page, 5000); }
    else { at = 'opens the front page again'; await page.goto(site, { timeout: 15000 }); await wait(page, 1500); at = 'types a question'; await page.locator('#mynotes-box').fill('why do cats purr'); went = 'typed'; await wait(page, 1000); }
  } catch (e) { crashed ||= `stopped while: ${at}: ${e.message.split('\n')[0].slice(0, 90)}`; }
  console.log(`[crash ${tag} ${browser.version()}] ${kind} ${i}: ${crashed || 'fine'} | said "${said}" | ${went}`); await browser.close().catch(() => {});
}
for (let i = 1; i <= 4; i++) for (const kind of ['no photo', 'one photo', 'two photos', 'two, and pressed']) await once(kind, i);
