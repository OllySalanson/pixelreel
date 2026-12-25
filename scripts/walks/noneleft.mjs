// A member whose new reels are all made: every page is there to be read, on a phone and a laptop, at once and come back to. With the live amounts, on the stand.
import { AS_LIVE, browserOf, closeAll, LAPTOP, PHONE, signIn, sleep, stand } from './kit.mjs';
import { mkdirSync } from 'node:fs';
const out = process.argv[3]; mkdirSync(out, { recursive: true }); const here = await stand(9980, { ...AS_LIVE, PIXELREEL_REELS_PLAN_FREE: '1/month', PIXELREEL_TRIES_PER_HOUR: '100' }), root = here.url.replace(/\/$/, ''), browser = await browserOf();
const say = (ok, what) => console.log(`NONE ${ok ? 'right' : 'WRONG'} ${what}`);
for (const [size, device] of [['phone', PHONE], ['laptop', LAPTOP]]) { const context = await browser.newContext({ ...device, locale: 'en-GB' }), page = await context.newPage(); page.setDefaultTimeout(30000); try {
  await signIn({ page, url: root, step: async (_, f) => f?.(), say: () => {}, note: () => {} }, `none-${size}@example.com`);
  await page.goto(root); await sleep(1500); await page.locator('#mynotes-box').fill('why do cats purr when they sleep'); await sleep(900); await page.locator('#mynotes-make').click(); for (let i = 0; i < 60 && !/\/r\//.test(page.url()); i++) await sleep(300); await sleep(9000);
  const reel = page.url(); for (const path of [reel, `${root}/`, `${root}/plans`, `${root}/examples`, `${root}/you`, `${root}/yours`, `${root}/how`, `${root}/`]) { await page.goto(path); await sleep(2500); const at = await page.evaluate(() => { const shown = [...document.querySelectorAll('main *, header *')].filter((e) => e.children.length === 0 && e.textContent.trim() && e.getClientRects().length && getComputedStyle(e).visibility === 'visible').length; return { left: document.documentElement.dataset.left ?? null, shown, title: document.title, says: document.body.innerText.replace(/\s+/g, ' ').slice(0, 90) }; });
    say(at.shown > 5, `${size} ${path.replace(root, '').slice(0, 12)}: left "${at.left}", ${at.shown} things to read, "${at.says}"`); await page.screenshot({ path: `${out}/${size}-${path.replace(root, '').replace(/\W/g, '').slice(0, 8) || 'home'}.jpg`, type: 'jpeg', quality: 50 }); }
} catch (e) { say(false, `${size} stopped: ${e.message.split('\n')[0].slice(0, 200)}`); } await context.close(); }
await closeAll(); await here.stop(); process.exit(0);
