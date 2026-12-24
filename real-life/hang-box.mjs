// Inside an older Playwright box: which page, opened after which, hangs in this Safari? Each try in a fresh browser.
/* global document */
import { createRequire } from 'node:module';
const { webkit, devices } = createRequire('/work/visit.mjs')('playwright');
const [site, tag] = process.argv.slice(2), within = (p, ms) => Promise.race([p.then(() => true, () => false), new Promise((r) => setTimeout(() => r(null), ms))]);
async function once(name, first, second, { sw = 'allow', stay = 5000 } = {}, i) {
  const browser = await webkit.launch(), context = await browser.newContext({ ...devices['iPhone SE'], locale: 'en-GB', timezoneId: 'Europe/London', viewport: { width: 375, height: 553 }, serviceWorkers: sw }), page = await context.newPage(); let crash = '';
  page.on('crash', () => { crash = ' CRASHED'; }); await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* nowhere */ } });
  let said = ''; const t0 = Date.now();
  try {
    await page.goto(site + first, { timeout: 12000 }); const opened = Date.now() - t0, answers = [];
    for (const till = Date.now() + stay; Date.now() < till; await new Promise((r) => setTimeout(r, 900))) { const a = Date.now(), ok = await within(page.evaluate(() => document.title), 3000); answers.push(ok ? Date.now() - a : 'NO ANSWER'); }
    const slow = answers.filter((a) => typeof a !== 'number' || a > 400), b = Date.now(); let went = 'opened';
    await page.goto(site + second, { timeout: 9000 }).catch((e) => { went = `HUNG (${e.message.split('\n')[0].slice(0, 60)})`; });
    said = `first ${opened} ms; page answers ${slow.length ? slow.join(',') : 'at once'}; second ${went} ${Date.now() - b} ms`;
  } catch (e) { said = `the FIRST did not open: ${e.message.split('\n')[0].slice(0, 80)}`; }
  console.log(`[hang ${tag} ${browser.version()}] ${name} ${i}: ${said}${crash}`); await within(browser.close(), 4000);
}
const KINDS = [['front then front', '/', '/'], ['front then front, no service worker', '/', '/', { sw: 'block' }], ['front then prices', '/', '/plans'], ['prices then prices', '/plans', '/plans'], ['prices then front', '/plans', '/'], ['version then version', '/version', '/version'], ['front then front at once', '/', '/', { stay: 100 }]];
const all = [1, 2].flatMap((i) => KINDS.map(([n, a, b, o]) => [n, a, b, o, i]));
await Promise.all([0, 1].map(async (lane) => { for (let k = lane; k < all.length; k += 2) await once(...all[k]); }));
