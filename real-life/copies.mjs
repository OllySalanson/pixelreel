// The site as others hand it on: Google's own translated copy of it, which its search offers to anybody whose phone is in another
// language. Only looked at: every POST is stopped here, so nothing is asked of the site but its pages.
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, PHONE, sleep } from './kit.mjs';
const out = process.argv[3]; mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
for (const [name, path] of [['front', '/'], ['plans', '/plans'], ['how', '/how']]) {
  const page = await (await browser.newContext({ ...PHONE, locale: 'es-ES' })).newPage(), wrong = [], sent = [], lost = [];
  page.on('console', (m) => { if (m.type() === 'error') wrong.push(m.text().slice(0, 220)); }); page.on('pageerror', (e) => wrong.push(e.message.slice(0, 200)));
  page.on('requestfailed', (r) => lost.push(`${r.resourceType()} ${new URL(r.url()).host}${new URL(r.url()).pathname.slice(0, 60)}`));
  await page.route('**/*', (route) => (route.request().method() === 'GET' && !/google-analytics|googletagmanager/.test(route.request().url()) ? route.continue() : (sent.push(`${route.request().method()} ${route.request().url().slice(0, 90)}`), route.abort())));
  await page.goto(`https://pixelreel-pro.translate.goog${path}?_x_tr_sl=en&_x_tr_tl=es&_x_tr_hl=es`, { waitUntil: 'load', timeout: 30000 }).catch((e) => console.log(`[copies] ${name} ${e.message.split('\n')[0]}`));
  await sleep(6000); await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 75 });
  console.log(`[copies] ${name}: scripts ${await page.evaluate(() => document.documentElement.dataset.scripts ?? 'not running')}; ${await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 200))}`);
  if (name === 'front') { const chip = page.locator('button[data-try-note]').first(); await chip.click({ timeout: 5000 }).catch((e) => console.log(`[copies] ${e.message.split('\n')[0]}`)); await sleep(3000); await page.screenshot({ path: join(out, 'front-pressed.jpg'), type: 'jpeg', quality: 75 }); console.log(`[copies] pressed a question: box "${await page.locator('.mynotes textarea').first().inputValue().catch(() => '')}"; ${page.url().slice(0, 100)}`); }
  console.log(`[copies] ${name} wrong: ${[...new Set(wrong)].slice(0, 6).join(' | ')}`); console.log(`[copies] ${name} lost: ${[...new Set(lost)].slice(0, 8).join(' | ')} of ${lost.length}`); console.log(`[copies] ${name} stopped here: ${[...new Set(sent)].slice(0, 5).join(' | ')}`);
}
await browser.close(); process.exit(0);
