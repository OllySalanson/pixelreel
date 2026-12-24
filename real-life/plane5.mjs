// The film asked for with no internet, and she is back on "You are not online". Nine phones, three ways in, and every page change written down with its time.
import { AS_LIVE, ask, finish, PHONE, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const tale = (name, from, how) => () => story(name, { who: `came from ${from}, then ${how}`, out, url: here.url, device: PHONE, browser: 'chromium', film: false }, async (s) => {
  const p = s.page, log = []; let t0 = Date.now(); const note = (w) => log.push(`${((Date.now() - t0) / 1000).toFixed(2)} ${w.replaceAll(here.url, '').replace(/[\w-]{22}/g, '<id>').slice(0, 110)}`);
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) note(`NOW AT ${f.url()}`); }); p.on('request', (r) => { if (r.isNavigationRequest()) note(`asks ${r.url()}`); }); p.on('requestfailed', (r) => { if (r.isNavigationRequest()) note(`failed ${r.url()} ${r.failure()?.errorText}`); }); p.on('console', (m) => { if (m.type() === 'error') note(`says ${m.text()}`); });
  await s.step('Asks, watches, saves', async () => { await p.goto(here.url); await sleep(1000); await ask(p, 'My first morning at the cafe'); await p.waitForURL(/\/r\//, { timeout: 20000 }); await sleep(15000); await p.locator('button:visible').filter({ hasText: /^Save/ }).first().click(); await p.waitForFunction(() => /Saved\./.test(document.body.innerText), null, { timeout: 15000, polling: 200 }); await sleep(2500); return p.url().replace(/[\w-]{22}/, '<id>'); }, { shot: false });
  const link = p.url().split('#')[0]; if (from !== 'the film') { await p.goto(from === 'nowhere' ? 'about:blank' : here.url); await sleep(6000); }
  log.length = 0; t0 = Date.now(); await s.context.setOffline(true); note('no internet');
  await p.goto(`${here.url}/yours`).catch((e) => note(`goto: ${e.message.split('\n')[0]}`)); await sleep(3000); note(how);
  if (how === 'opens the link') await p.goto(link).then(() => note('there, it says'), (e) => note(`goto: ${e.message.split('\n')[0]}`)); else await p.locator('main a[href*="/r/"]:visible').first().click().catch((e) => note(`press: ${e.message.split('\n')[0]}`));
  await sleep(4000); const film = await p.evaluate(() => Boolean(document.querySelector('#watch .reel'))).catch(() => false); console.log(`[${name}] ${film ? 'FILM' : 'NO FILM'} || ${log.join(' | ')}`);
  s.end(film ? 'fine' : 'lost', film ? 'the film' : 'not the film');
});
await together(...[1, 2, 3].flatMap((n) => [tale(`nowhere-link-${n}`, 'nowhere', 'opens the link'), tale(`nowhere-press-${n}`, 'nowhere', 'presses it'), tale(`front-link-${n}`, 'the front page', 'opens the link')]));
await finish(out); await here.stop(); process.exit(0);
