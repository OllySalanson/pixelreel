// The same, two ways of having no internet: the test's switch, and the site really gone (its server stopped). What moves the page is written in the browser's own store, as a page on its way out can tell nobody.
import { AS_LIVE, ask, finish, PHONE, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], env = { ...AS_LIVE, PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' }, a = await stand(8800, env), b = await stand(8820, env); let ready = 0; const MANY = 5;
const tale = (name, here, gone) => () => story(name, { who: gone ? 'the site really gone' : 'the test switch', out, url: here.url, device: PHONE, browser: 'chromium', film: false }, async (s) => {
  const p = s.page;
  await s.context.addInitScript(() => { const put = (w) => { try { localStorage.setItem('seen', `${localStorage.getItem('seen') ?? ''} | ${Math.round(performance.timeOrigin + performance.now()) % 100000} ${w}`); } catch { /* a blank page */ } }; put(`opens ${location.pathname.slice(0, 6)}`); for (const k of ['online', 'offline']) addEventListener(k, () => put(`"${k}", onLine ${navigator.onLine}`)); globalThis.navigation?.addEventListener('navigate', (e) => put(`${e.navigationType} to ${new URL(e.destination.url).pathname.slice(0, 6)}`)); });
  await s.step('Asks, watches, saves', async () => { await p.goto(here.url); await sleep(1000); await ask(p, 'My first morning at the cafe'); await p.waitForURL(/\/r\//, { timeout: 30000 }); await sleep(15000); await p.locator('button:visible').filter({ hasText: /^Save/ }).first().click(); await p.waitForFunction(() => /Saved\./.test(document.body.innerText), null, { timeout: 15000, polling: 200 }); await sleep(2500); return 'saved'; }, { shot: false });
  const link = p.url().split('#')[0]; await p.evaluate(() => localStorage.removeItem('seen')); await p.goto('about:blank'); await sleep(1500);
  if (gone) { ready += 1; while (ready < MANY) await sleep(200); if (name.endsWith('-1')) await here.stop(); await sleep(2500); } else await s.context.setOffline(true);
  await p.goto(`${here.url}/yours`).catch(() => {}); await sleep(3000); await p.evaluate((to) => { location.href = to; }, link).catch(() => {}); await sleep(5000);
  const film = await p.evaluate(() => Boolean(document.querySelector('#watch .reel'))).catch(() => false), seen = await p.evaluate(() => localStorage.getItem('seen')).catch((e) => e.message.split('\n')[0]); console.log(`[${name}] ${film ? 'FILM' : 'NO FILM'} at ${new URL(p.url()).pathname.slice(0, 6)} ||${seen}`); s.end(film ? 'fine' : 'lost', film ? 'the film' : 'not the film');
});
const n = [1, 2, 3, 4, 5]; await together(...n.map((i) => tale(`switch-${i}`, a, false)), ...n.map((i) => tale(`gone-${i}`, b, true)));
await finish(out); await a.stop(); process.exit(0);
