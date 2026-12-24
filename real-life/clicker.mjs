// A teacher's clicker, a phone that unfolds, and a library kiosk that lets nothing be copied, opened or saved.
import { ask, AS_LIVE, finish, LAPTOP, PHONE, madeReel, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url);
const reel = (page) => page.evaluate(() => { const r = document.querySelector('#watch .reel, .reel'), b = r.querySelector('canvas').getBoundingClientRect(); return `${r.querySelector('.reel-time')?.innerText} "${r.querySelector('.reel-words')?.innerText.replace(/\s+/g, ' ').slice(0, 40)}" ${r.className.replace(/reel |is-rested/g, '').trim()} picture ${Math.round(b.width)}x${Math.round(b.height)} at ${Math.round(b.top)}, page scrolled ${Math.round(scrollY)}`; });
await together(
  ...[['on-the-page', false], ['filling-the-screen', true]].map(([how, full]) => () => story(`clicker-${how}`, { who: 'Ms Osei has the clicker in her hand and her back to the laptop', out, url: here.url, device: LAPTOP, film: full }, async (s) => {
    await s.step('Opens it and presses Play', async () => { await s.page.goto(made.url); await sleep(1200); await s.page.keyboard.press(' '); await sleep(1500); if (full) { await s.page.keyboard.press('f'); await sleep(1000); } return reel(s.page); });
    for (const [what, key] of [['Forward', 'PageDown'], ['Forward again', 'PageDown'], ['Back', 'PageUp'], ['The blank screen button (b)', 'b'], ['The blank screen button (.)', '.'], ['A clicker that sends the down arrow', 'ArrowDown'], ['One that sends Enter', 'Enter'], ['Its start button, F5', 'F5']]) await s.step(what, async () => { await s.page.keyboard.press(key); await sleep(1300); return reel(s.page); });
    s.end('look', 'what each of her presses does');
  })),
  () => story('unfolds', { who: 'Min-jun has a phone that folds: shut it is 280 wide, open 653', out, url: made.url, device: { ...PHONE, viewport: { width: 280, height: 653 } } }, async (s) => {
    const to = async (w, h) => { await s.page.setViewportSize({ width: w, height: h }); await sleep(1500); };
    const over = () => s.page.evaluate(() => { const wide = [...document.querySelectorAll('main *, header *, dialog[open] *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && r.right > innerWidth + 1 && getComputedStyle(e).position !== 'absolute' && !e.closest('.sr, [aria-hidden=true]'); }); return `sideways: ${document.documentElement.scrollWidth > innerWidth}, past the edge: ${wide.length}${wide[0] ? ` (${wide[0].className || wide[0].localName})` : ''}`; });
    await s.step('Shut, the front page', async () => { await s.page.goto(here.url); await sleep(1500); return over(); });
    await s.step('Types, then unfolds it', async () => { await s.page.locator('.mynotes textarea').first().fill('Why do my tomatoes split when it rains so much in August'); await to(653, 720); return `${await over()} box holds "${await s.page.locator('.mynotes textarea').first().inputValue()}"`; });
    await s.step('Folds it, a friend\'s reel, plays', async () => { await to(280, 653); await s.page.goto(made.url); await sleep(1200); await s.page.keyboard.press(' '); await sleep(2000); return `${await reel(s.page)}; ${await over()}`; });
    await s.step('Unfolds it as it plays', async () => { await to(653, 720); return `${await reel(s.page)}; ${await over()}`; });
    await s.step('Folds it again', async () => { await to(280, 653); return `${await reel(s.page)}; ${await over()}`; });
    await s.step('Prices, shut', async () => { await s.page.goto(`${here.url}/plans`); await sleep(1500); return over(); });
    await s.step('Sign in, shut', async () => { await s.page.goto(here.url); await sleep(900); await s.page.locator('.top-account:visible').first().click(); await sleep(900); return over(); });
    s.end('look', 'whether anything is lost at the fold');
  }),
  () => story('kiosk', { who: 'Malcolm is at the library kiosk: nothing can be copied, no new window opens, nothing can be saved', out, url: here.url, device: LAPTOP, film: false, context: { acceptDownloads: false }, setup: (c) => c.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new DOMException('no', 'NotAllowedError')) } }); document.execCommand = () => false; window.open = () => null; delete Navigator.prototype.share; }) }, async (s) => {
    await s.step('Opens the reel', async () => { await s.page.goto(made.url); await sleep(1500); });
    await s.step('Send it', async () => { await s.page.locator('button:visible').filter({ hasText: /^Send it/ }).first().click(); await sleep(1500); return s.page.evaluate(() => { const d = document.querySelector('dialog[open]'); return `${d?.innerText.replace(/\s+/g, ' ').slice(0, 160)} | chosen: "${String(getSelection()).slice(0, 60)}" ${document.activeElement?.value ?? ''}`; }); });
    await s.step('Put it on my website, and Copy', async () => { const b = s.page.locator('dialog[open] button:visible').filter({ hasText: /website/ }).first(); if (await b.count()) { await b.click(); await sleep(1200); } const c = s.page.locator('dialog[open] button:visible').filter({ hasText: /^Copy/ }).first(); if (await c.count()) { await c.click(); await sleep(1000); } return s.page.evaluate(() => document.querySelector('dialog[open]')?.innerText.replace(/\s+/g, ' ').slice(0, 260)); });
    s.end('look', 'whether it owns up');
  })
);
await finish(out); await here.stop(); process.exit(0);
