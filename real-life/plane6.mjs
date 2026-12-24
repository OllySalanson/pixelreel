// Who tells the "not online" page that the internet is back, when it is not? Eight phones: the page's own "online" event written down, with the test's own switch still at "no internet".
import { AS_LIVE, ask, finish, PHONE, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const tale = (name, how) => () => story(name, { who: how, out, url: here.url, device: PHONE, browser: 'chromium', film: false }, async (s) => {
  const p = s.page, log = []; let t0 = Date.now(), off = false; const note = (w) => log.push(`${((Date.now() - t0) / 1000).toFixed(2)} ${w}`);
  await s.context.exposeBinding('told', (_, w) => note(`${w}${off ? ' (the switch is still OFF)' : ''}`));
  await s.context.addInitScript(() => { for (const k of ['online', 'offline']) addEventListener(k, () => window.told?.(`"${k}" on ${location.pathname.slice(0, 6)}, navigator.onLine ${navigator.onLine}`)); });
  await s.step('Asks, watches, saves', async () => { await p.goto(here.url); await sleep(1000); await ask(p, 'My first morning at the cafe'); await p.waitForURL(/\/r\//, { timeout: 20000 }); await sleep(15000); await p.locator('button:visible').filter({ hasText: /^Save/ }).first().click(); await p.waitForFunction(() => /Saved\./.test(document.body.innerText), null, { timeout: 15000, polling: 200 }); await sleep(2500); return 'saved'; }, { shot: false });
  const link = p.url().split('#')[0]; await p.goto('about:blank'); await sleep(1500); log.length = 0; t0 = Date.now(); await s.context.setOffline(true); off = true;
  await p.goto(`${here.url}/yours`).catch(() => {}); await sleep(3000); note(how);
  if (how === 'typed in the bar') await p.goto(link).catch((e) => note(e.message.split('\n')[0])); else await p.evaluate((to) => { location.href = to; }, link).catch(() => {});
  await sleep(4000); const film = await p.evaluate(() => Boolean(document.querySelector('#watch .reel'))).catch(() => false); console.log(`[${name}] ${film ? 'FILM' : 'NO FILM'} || ${log.join(' | ')}`); s.end(film ? 'fine' : 'lost', film ? 'the film' : 'not the film');
});
await together(...[1, 2, 3, 4, 5].map((n) => tale(`bar-${n}`, 'typed in the bar')), ...[1, 2, 3, 4].map((n) => tale(`page-${n}`, 'the page goes there itself')));
await finish(out); await here.stop(); process.exit(0);
