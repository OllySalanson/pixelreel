// Somebody types the thing they can tell nobody. What stands beside it while it is made: who to ring, or thirty-six cartoon faces asking which one they are. And what is left of the faces when the reel's first scene says who to ring.
import { AS_LIVE, ask, finish, IPHONE, LAPTOP, PHONE, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '90/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const look = (p) => p.evaluate(() => { const seen = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden', t = (q) => { const el = document.querySelector(q); return seen(el) ? el.innerText.replace(/\s+/g, ' ').trim().slice(0, 170) : ''; }; return `help "${t('#watch-help')}" | red "${t('.urgent')}" | faces ${[...document.querySelectorAll('.which-one')].filter(seen).length} | beside "${t('.which')}"`; });
const says = (name, words, device, more = {}) => () => story(name, { who: words, out, url: here.url, device, ...more }, async (s) => {
  if (more.late) { let polls = 0; await s.page.route(/\/r\/[^/]+\/play\.json/, async (route) => { const res = await route.fetch(), play = await res.json(); if (++polls >= 2) play.help = { says: 'Ask the NHS. {111|for advice} {999|in danger}', page: { name: 'NHS 111', site: 'NHS', url: 'https://www.nhs.uk/nhs-services/urgent-and-emergency-care-services/when-to-use-111/' }, unchecked: true }; await route.fulfill({ response: res, json: play }); }); }
  await s.page.goto(here.url); await sleep(1500);
  await s.step('Asks', async () => { await ask(s.page, words); await s.page.waitForURL(/\/r\//, { timeout: 25000 }); await sleep(900); return look(s.page); });
  if (more.late) await s.step('The first scene is written, and says who to ring', async () => { await s.until(() => /111/.test(document.querySelector('#watch-help')?.innerText ?? ''), null, 25000).catch(() => {}); await sleep(300); return look(s.page); });
  if (more.press) { await s.step('Presses a face', async () => { await s.page.locator('.which-one').nth(20).tap(); await sleep(2600); return look(s.page); }); }
  if (more.late || more.press) await s.step('It is ready', async () => { await s.until(() => document.querySelector('main .reel')?.pixelreel?.player && !document.querySelector('main .reel').matches('.is-waiting'), null, 60000).catch(() => {}); await sleep(1500); return look(s.page); });
  const faces = await s.page.evaluate(() => document.querySelectorAll('.which-one').length); s.end(faces ? 'faces' : 'look', '');
});
await together(
  says('uncle', 'my uncle keeps coming into my room', PHONE, { press: true }), says('cutting', 'my daughter is cutting herself', IPHONE, { browser: 'webkit', film: false }),
  says('baby', 'we lost the baby', LAPTOP, { film: false }), says('eaten', 'she has not eaten for 3 days and wont get up', PHONE, { late: true })
);
await finish(out); await here.stop(); process.exit(0);
