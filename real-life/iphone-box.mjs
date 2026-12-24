// Inside one of Playwright's older boxes: somebody on an old iPhone is sent a reel, watches it to its end, sends it on, asks for their own, asks who to ring, feeds the letter, and gives a letter of their own with two sides.
/* global document */
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
const { webkit, devices } = createRequire('/work/visit.mjs')('playwright');
const [site, sent, tag] = process.argv.slice(2), browser = await webkit.launch(), name = `iphone-${browser.version()}`;
const photos = ['front', 'back'].map((n) => `/work/${n}.jpg`).filter(existsSync).map((f, i) => ({ name: `IMG_402${i}.jpeg`, mimeType: 'image/jpeg', buffer: readFileSync(f) }));
for (const [w, h] of [[375, 553], [320, 454]]) {   // an iPhone 7 or 8, and the first SE, with Safari's bars there
  const began = Date.now(), context = await browser.newContext({ ...devices['iPhone SE'], locale: 'en-GB', timezoneId: 'Europe/London', viewport: { width: w, height: h } }), page = await context.newPage(), faults = [];
  await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* nowhere */ } });
  page.on('pageerror', (e) => faults.push(e.message.slice(0, 160)));
  const comes = async (what, seconds) => { for (const till = Date.now() + seconds * 1000; Date.now() < till; await page.waitForTimeout(400)) if (await page.evaluate(what).catch(() => false)) return true; return false; };
  let n = 0;
  const step = async (words, fn) => { const from = Date.now(); let saw = ''; try { saw = await fn(); } catch (e) { saw = `!! ${e.message.split('\n')[0].slice(0, 200)}`; } n += 1; await page.screenshot({ path: `/out/${tag}-${w}-${String(n).padStart(2, '0')}.png` }).catch(() => {}); const wide = await page.evaluate(() => (document.documentElement.scrollWidth > innerWidth ? ` | TOO WIDE ${document.documentElement.scrollWidth} of ${innerWidth}` : '')).catch(() => ''); console.log(`[${name} ${w}] ${((from - began) / 1000).toFixed(0)}s ${words} -> ${saw ?? ''}${wide}`); };
  const look = () => page.evaluate(() => {
    const seen = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && Number(getComputedStyle(el).opacity) > 0.01, t = (q) => { const el = document.querySelector(q); return seen(el) ? el.innerText.replace(/\s+/g, ' ').trim().slice(0, 170) : ''; };
    const plays = [...document.querySelectorAll('main .reel-big, main .reel-play')].filter(seen).map((b) => { const r = b.getBoundingClientRect(); return `${b.className.split(' ')[0]} "${b.innerText.replace(/\s+/g, ' ').trim()}" ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)}`; });
    return `h1 "${t('h1')}" | plays [${plays.join('; ')}] of ${innerHeight} | clock ${t('main .reel-time')} | words "${t('main .reel-words')}" | help "${t('#watch-help')}" | end "${t('main .reel-end')}" | box says "${t('#mynotes-says')}" | in the box "${t('#mynotes-list')}" | faces ${[...document.querySelectorAll('.which-one')].filter(seen).length} ${t('.which-title')}`;
  });
  await step('Opens the reel a friend sent', async () => { await page.goto(sent); await comes(() => Boolean(document.querySelector('main .reel')?.pixelreel?.player), 15); await page.waitForTimeout(800); return look(); });
  await step('Presses the Play there is', async () => { await page.locator('main .reel :is(.reel-big, .reel-play):visible').first().tap({ timeout: 8000 }); const went = await comes(() => /^0:0[3-9] \//.test(document.querySelector('main .reel-time')?.textContent ?? ''), 20); return `plays ${went} | ${await look()}`; });
  await step('Next, to the end', async () => { for (let i = 0; i < 30; i++) { if (await page.evaluate(() => document.querySelector('main .reel').pixelreel.player.ended)) break; await page.locator('main .reel .reel-next:visible').first().tap({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(500); } await page.waitForTimeout(5000); return look(); });
  await step('Goes down to the box under it', async () => { await page.evaluate(() => document.querySelector('.mynotes')?.scrollIntoView({ block: 'start' })); await page.waitForTimeout(600); return look(); });
  await step('Asks something fun', async () => { await page.locator('.mynotes textarea').first().fill('why do cats purr'); await page.locator('.mynotes button[type=submit]').first().tap(); await comes(() => document.querySelectorAll('.which-one').length > 0, 20); await page.waitForTimeout(500); return `${page.url().replace(site, '').slice(0, 12)} ${await look()}`; });
  await step('Presses the one that is them', async () => { await page.locator('.which-one').nth(13).tap({ timeout: 5000 }); await page.waitForTimeout(2600); return look(); });
  await step('It is ready, and plays', async () => { await comes(() => document.querySelector('main .reel')?.pixelreel?.player && !document.querySelector('main .reel').matches('.is-waiting'), 60); await page.waitForTimeout(1500); return look(); });
  await step('Front page', async () => { await page.goto(site); await page.waitForTimeout(3500); return look(); });
  await step('Feeds the letter', async () => { await page.locator('.munch-press').first().tap({ timeout: 5000 }); await page.waitForTimeout(6000); return page.evaluate(() => `fed ${document.getElementById('munch')?.hasAttribute('data-fed')} "${document.getElementById('munch')?.innerText.replace(/\s+/g, ' ').slice(0, 200)}"`); });
  if (photos.length) await step('Both sides of a letter of their own', async () => { await page.locator('#mynotes-files').setInputFiles(photos); await comes(() => /added|could not/i.test(document.querySelector('#mynotes-says')?.textContent ?? ''), 60); await page.waitForTimeout(800); return look(); });
  await step('Asks who to ring', async () => { await page.goto(site); await page.waitForTimeout(1500); await page.locator('#mynotes-box').fill('my landlord wont give my deposit back who do I ring'); await page.waitForTimeout(400); await page.locator('#mynotes-make').tap(); await comes(() => location.pathname.startsWith('/r/') && document.querySelector('#watch-help')?.innerText.length > 5, 25); await page.waitForTimeout(500); return look(); });
  for (const path of ['/plans', '/yours', '/how']) await step(path, async () => { await page.goto(site + path); await page.waitForTimeout(1500); return page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 160)); });
  console.log(`[${name} ${w}] == faults: ${[...new Set(faults)].join(' ; ') || 'none'}`);
  await context.close();
}
await browser.close();
