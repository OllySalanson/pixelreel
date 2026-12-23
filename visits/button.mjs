// A visit: the browser button's window, turned away with "sign in", and the box it opens with the page in it.
import { chromium } from 'playwright';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { stand, camera, quiet, wait } from './kit.mjs';
const [, out] = process.argv.slice(2);
const here = await stand(8821, { PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/month', PIXELREEL_REELS_PLAN_FREE: '5/month' });
// a copy of the button that asks the stand, and is pressed on a page by being given its address (headless Chromium has no toolbar)
const copy = mkdtempSync(join(tmpdir(), 'button-')); cpSync('extension', copy, { recursive: true });
writeFileSync(join(copy, 'site.js'), `export const SITE = '${here.site}';\n`);
const manifest = JSON.parse(readFileSync(join(copy, 'manifest.json'), 'utf8')); manifest.host_permissions = ['<all_urls>']; writeFileSync(join(copy, 'manifest.json'), JSON.stringify(manifest));
writeFileSync(join(copy, 'popup.js'), readFileSync(join(copy, 'popup.js'), 'utf8').replace("tab.url ?? ''", "'https://example.com/tea?cup=1'"));
const context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'profile-')), { channel: 'chromium', headless: true, viewport: { width: 1280, height: 800 }, locale: 'en-GB', timezoneId: 'Europe/London', args: [`--disable-extensions-except=${copy}`, `--load-extension=${copy}`] });
context.setDefaultTimeout(12000);
await context.route('**/try', (route) => (route.request().headers()['x-reel-check'] === undefined ? route.fulfill({ status: 401, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"error":"Sign in to make one.","signup":true}' }) : route.continue()));
try {
  const ids = await context.newPage(); await ids.goto('chrome://extensions'); await wait(1200);
  const id = await ids.evaluate(async () => (await chrome.developerPrivate.getExtensionsInfo())[0].id); console.log('button', id.length);
  const popup = await context.newPage(); await popup.setViewportSize({ width: 340, height: 300 }); const look = camera(popup, out, 'popup');
  await popup.goto(`chrome-extension://${id}/popup.html`); await wait(1500); await look('says'); console.log('says', await popup.textContent('#says'), '|', await popup.textContent('#go'));
  const [box] = await Promise.all([context.waitForEvent('page'), popup.click('#go')]); await box.waitForLoadState('load'); await wait(1500); const see = camera(box, out, 'box');
  await see('box'); console.log('box', JSON.stringify(await box.evaluate(() => ({ at: location.href.replace(location.origin, ''), link: document.querySelector('#mynotes-list')?.innerText, y: scrollY }))));
  await box.click('#mynotes-make'); await wait(4000); await see('pressed'); console.log('pressed', JSON.stringify(await box.evaluate(() => ({ at: location.pathname, says: document.getElementById('mynotes-says')?.textContent }))));
} catch (err) { console.log('FAILED', err.message.split('\n').slice(0, 3).join(' ')); }
await context.close(); here.stop();
