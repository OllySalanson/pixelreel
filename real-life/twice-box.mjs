// Inside an older Playwright box: the live site's front page opened, and opened again, once in each age of Safari. Looked at only: no visit counted, nothing pressed.
import { createRequire } from 'node:module';
const { webkit, devices } = createRequire('/work/visit.mjs')('playwright'), [site, tag] = process.argv.slice(2), browser = await webkit.launch(), context = await browser.newContext({ ...devices['iPhone SE'], locale: 'en-GB', viewport: { width: 375, height: 553 } }), page = await context.newPage(); let crash = '';
page.on('crash', () => { crash = ', and the page fell over'; }); await context.route(/google|gstatic/, (r) => r.abort()); await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* nowhere */ } });
const t = Date.now(), first = await page.goto(site, { timeout: 20000 }).then(() => `opened in ${Date.now() - t} ms`, (e) => e.message.split('\n')[0]); await new Promise((r) => setTimeout(r, 3000)); await page.screenshot({ path: `/out/${tag}-first.png` }).catch(() => {});
const u = Date.now(), second = await page.goto(site, { timeout: 15000 }).then(() => `opened in ${Date.now() - u} ms`, (e) => `NEVER CAME (${e.message.split('\n')[0]})`);
console.log(`[twice ${tag} ${browser.version()}] the live site: first ${first}; second ${second}${crash}`); process.exit(0);
