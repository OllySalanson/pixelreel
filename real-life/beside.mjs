// What stands beside somebody's own words while the numbers are open: as it is, and with the letter put out of sight. A laptop, a wide screen, a tablet, a phone.
import { AS_LIVE, finish, IPHONE, LAPTOP, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE }), RULE = 'body:has(#mynotes-urgent:not([hidden])) #munch { visibility: hidden; }';
const beside = (p) => p.evaluate(() => { const on = [...document.querySelectorAll('main *, header *')].filter((e) => e.children.length === 0 && e.textContent.trim() && e.getClientRects().length && getComputedStyle(e).visibility === 'visible' && !e.closest('#mynotes-urgent')).filter((e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 && r.width > 2; }).map((e) => e.textContent.trim().replace(/\s+/g, ' ')); return `numbers open: ${!document.querySelector('#mynotes-urgent').hidden} | also on the screen: ${[...new Set(on)].join(' / ').slice(0, 500)}`; });
const walk = (name, device, browser, cured) => () => story(name, { who: 'a child', out, url: here.url, device, browser, film: false }, async (s) => {
  await s.page.goto(here.url); await sleep(2500); if (cured) await s.page.addStyleTag({ content: RULE }).catch(() => s.page.evaluate((r) => { const c = new CSSStyleSheet(); c.replaceSync(r); document.adoptedStyleSheets = [...document.adoptedStyleSheets, c]; }, RULE));
  const b = s.page.locator('#mynotes-box'); const said = await s.step('Types', async () => { await b.click(); await b.pressSequentially('my dad hits me', { delay: 50 }); await sleep(1500); return beside(s.page); });
  await s.step('Wipes it', async () => { await b.fill(''); await sleep(900); return beside(s.page); }); s.end(/Phew|Dracula|Feed me/i.test(String(said)) ? 'look' : 'fine', 'what stands beside it');
});
const WIDE = { viewport: { width: 1920, height: 950 } }, TABLET = { viewport: { width: 820, height: 1100 }, hasTouch: true };
await together(...[false, true].flatMap((c) => [walk(`laptop-${c ? 'cured' : 'now'}`, LAPTOP, 'chromium', c), walk(`wide-${c ? 'cured' : 'now'}`, WIDE, 'chromium', c)]), walk('tablet-now', TABLET, 'webkit', false), walk('iphone-now', IPHONE, 'webkit', false), walk('laptop-fox-cured', LAPTOP, 'firefox', true));
await finish(out); await here.stop(); process.exit(0);
