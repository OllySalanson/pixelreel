// Five more: a phone saving its battery, a computer with no speakers (this one, in Firefox), a very long address, a reel's own link put back in the
// box, and the link in an email that an office's mail filter has cut the end off.
import { ask, AS_LIVE, finish, IPHONE, LAPTOP, madeReel, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3];
const here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const made = await madeReel(here.url);
const at = (s) => s.page.evaluate(() => { const r = document.querySelector('#watch .reel'), a = [...(window.__playing ?? [])].filter((x) => !x.paused)[0]; return `${r?.className ?? ''} ${r?.querySelector('.reel-time')?.innerText ?? ''} "${(r?.querySelector('.reel-words')?.innerText ?? '').slice(0, 60)}" sound at ${a ? a.currentTime.toFixed(1) : 'none'}`; });
const slowFrames = (ms) => (context) => context.addInitScript((gap) => { let id = 0; const waiting = new Map(); window.requestAnimationFrame = (fn) => { const n = ++id; waiting.set(n, setTimeout(() => { waiting.delete(n); fn(performance.now()); }, gap)); return n; }; window.cancelAnimationFrame = (n) => { clearTimeout(waiting.get(n)); waiting.delete(n); }; }, ms);
const plays = (name, who, more) => () => story(name, { who, out, url: here.url, ...more }, async (s) => {
  await s.step('Plays a reel a friend sent', async () => { await s.page.goto(made.url); await sleep(1200); await s.page.locator('#watch .reel-big').click(); const began = Date.now(); const rows = []; for (let i = 0; i < 5; i++) { await sleep(5000); rows.push(`${((Date.now() - began) / 1000).toFixed(0)}s: ${await at(s)}`); } return rows.join(' | '); });
  await s.step('The end', async () => { await sleep(9000); return at(s); });
  s.end('look', 'whether it keeps time, to the end');
});
await together(
  plays('battery-saver', 'Nia, at 6%, her phone drawing four pictures a second', { setup: slowFrames(250), film: false }),
  plays('no-speakers-firefox', 'A library computer with no speakers, in Firefox', { device: LAPTOP, browser: 'firefox', film: false }),
  plays('no-speakers-safari', 'The same, in Safari\'s engine', { device: IPHONE, browser: 'webkit', film: false }),
  () => story('long-address', { who: 'Somebody with a 58-letter address, on a phone', out, url: here.url, device: { ...PHONE, viewport: { width: 360, height: 740 } }, film: false }, async (s) => {
    await s.step('Signs in', async () => { await signIn(s, 'maximiliana.wolfeschlegelsteinhausen@housing-department.example.org'); await sleep(1500); return s.look(); });
    const wide = () => s.page.evaluate(() => { const over = [...document.querySelectorAll('main *, .person-menu *')].filter((e) => e.getClientRects().length && e.innerText?.includes('maximiliana')).map((e) => Math.round(e.getBoundingClientRect().right - innerWidth)); return `${document.documentElement.scrollWidth - innerWidth} sideways; the address ends ${Math.max(...over)} from the edge`; });
    await s.step('Her account', async () => { await s.page.goto(`${here.url}/you`); await sleep(1500); return wide(); });
    await s.step('The menu', async () => { await s.page.locator('.top-account:visible').first().click(); await sleep(700); return wide(); });
    s.end('look', 'whether it fits');
  }),
  ...['/stop', '/#signin=', '/#signin=abc'].map((path, i) => () => story(`cut-email-link-${i + 1}`, { who: `An office mail filter cut the end off the link: ${path}`, out, url: here.url, device: LAPTOP, film: false }, async (s) => {
    await s.step('Opens it', async () => { await s.page.goto(`${here.url}${path}`); await sleep(2000); return s.page.evaluate(() => `${document.title} | ${document.querySelector('dialog[open]')?.innerText.replace(/\s+/g, ' ').slice(0, 300) ?? document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 300)}`); });
    const press = s.page.locator('dialog[open] #account-link:visible, main button:visible').first();
    if (await press.count()) await s.step('Presses what is there', async () => { await press.click(); await sleep(2500); return s.page.evaluate(() => `${document.querySelector('dialog[open]')?.innerText.replace(/\s+/g, ' ').slice(0, 300) ?? document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 300)}`); });
    s.end('look', 'what it says');
  }))
);
await finish(out); await here.stop(); process.exit(0);
