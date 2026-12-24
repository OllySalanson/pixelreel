// Two reels the real writer wrote, for a child and for somebody bereaved, from the question typed to the end of the reel: what walks on at the end, and to what.
process.env.STAND_FILE = 'real-life/stand-real.mjs';
import { AS_LIVE, finish, LAPTOP, PHONE, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '90/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const tale = (name, words, device, face) => () => story(name, { who: words, out, url: here.url, device }, async (s) => {
  const look = () => s.page.evaluate(() => { const seen = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden', t = (q) => { const el = document.querySelector(q); return seen(el) ? el.innerText.replace(/\s+/g, ' ').trim().slice(0, 200) : ''; }; const p = document.querySelector('main .reel')?.pixelreel?.player; return `title "${t('h1')}" | help "${t('#watch-help')}" | faces ${[...document.querySelectorAll('.which-one')].filter(seen).length} | ended ${p?.ended} | after ${document.querySelector('main .reel')?.dataset.after} | end says "${t('main .reel-end')}" | words "${t('main .reel-words')}"`; });
  await s.page.goto(here.url); await sleep(1500);
  await s.step('Asks', async () => { await s.page.locator('#mynotes-box').fill(words); await sleep(400); await s.page.locator('#mynotes-make').click(); await s.page.waitForURL(/\/r\//, { timeout: 25000 }); await sleep(1500); return look(); });
  if (face) await s.step('Presses a face', async () => { const f = s.page.locator('.which-one').nth(9); if (!await f.count()) return 'no faces'; await f.click(); await sleep(2600); return look(); });
  await s.step('It is ready', async () => { await s.until(() => document.querySelector('main .reel')?.pixelreel?.player && !document.querySelector('main .reel').matches('.is-waiting'), null, 60000).catch(() => {}); await sleep(2500); return look(); });
  await s.step('Next, to the last scene', async () => { for (let i = 0; i < 20 && !await s.page.evaluate(() => document.querySelector('main .reel').pixelreel.player.ended); i++) { await s.page.locator('main .reel .reel-next:visible').first().click({ timeout: 3000 }).catch(() => {}); await sleep(450); } await sleep(700); return look(); });
  await s.step('One second on', async () => { await sleep(900); return ''; }); await s.step('Two and a half', async () => { await sleep(1100); return ''; }); await s.step('Five seconds on, at rest', async () => { await sleep(2500); return look(); });
  s.end('look', '');
});
await together(tale('uncle-phone', 'my uncle keeps coming into my room', PHONE, true), tale('uncle-laptop', 'my uncle keeps coming into my room', LAPTOP, false), tale('dad-phone', 'Dad died this morning at home, what do I do first?', PHONE, false));
await finish(out); await here.stop(); process.exit(0);
