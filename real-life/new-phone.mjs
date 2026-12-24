// Christmas morning. Margaret has a new phone. Her films are on the old one, made with no account, and the old one goes to her grandson by lunchtime. Does she get them across, and what does he find?
import { AS_LIVE, ask, finish, IPHONE, PHONE, signIn, sleep, stand, story, together } from './kit.mjs';
const out = process.argv[3], here = await stand(8800, { ...AS_LIVE, PIXELREEL_REELS_WITHOUT_ACCOUNT: '3/month', PIXELREEL_REELS_PLAN_FREE: '9/month', PIXELREEL_REELS_PER_CONNECTION: '500', PIXELREEL_TRIES_PER_HOUR: '500' });
const FIRST = 'My first morning at the cafe', NEXT = 'What does my new boiler letter mean';
const says = (p, n = 330) => p.evaluate((most) => `[${document.documentElement.dataset.account ?? '?'}] ${(document.querySelector('main')?.innerText ?? '').replace(/\s+/g, ' ').slice(0, most)}`, n);
const list = async (p) => { await p.goto(`${here.url}/yours`); await sleep(3500); return says(p); };
const makes = async (p, words) => { await p.goto(here.url); await sleep(1200); await ask(p, words); await p.waitForURL(/\/r\//, { timeout: 20000 }); await sleep(12000); return p.title(); };
const tale = (name, order) => () => story(name, { who: order, out, url: here.url, device: PHONE, film: false }, async (s) => {
  const old = s.page, mail = `${name}@example.org`, box = await s.context.browser().newContext({ ...IPHONE, locale: 'en-GB', timezoneId: 'Europe/London' }), fresh = await box.newPage(), n = { page: fresh, context: box, url: here.url };
  await s.step('In December, on the old phone, with no account', () => makes(old, FIRST));
  if (order === 'new phone first') {
    await s.step('The new phone: opens Your reels', () => list(fresh), { on: fresh });
    await s.step('The new phone: joins, and makes one', async () => { await signIn(n, mail); return makes(fresh, NEXT); }, { on: fresh });
    await s.step('Finds the old phone: opens Your reels there', () => list(old));
  }
  await s.step('The old phone: signs in', async () => { await signIn(s, mail); await sleep(1500); return list(old); });
  if (order !== 'new phone first') await s.step('The new phone: signs in', async () => { await signIn(n, mail); await sleep(1500); return 'in'; }, { on: fresh, shot: false });
  const both = await s.step('The new phone: Your reels', () => list(fresh), { on: fresh });
  await s.step('Saves one on the new phone, for the train', async () => { await fresh.locator('main a[href*="/r/"]:visible').first().click(); await sleep(3500); const k = fresh.locator('button:visible').filter({ hasText: /^Save/ }).first(); if (!(await k.count())) return 'no Save key'; await k.click(); await sleep(4500); return fresh.evaluate(() => (/Saved\.[^\n]*/.exec(document.body.innerText) ?? ['does not say Saved'])[0]); }, { on: fresh });
  await s.step('The old phone goes to her grandson: she presses Sign out on it', async () => { await old.goto(`${here.url}/you`); await sleep(2000); await old.locator('button:visible').filter({ hasText: /^Sign out/ }).last().click(); await sleep(2500); return says(old, 220); });
  await s.step('What her grandson finds in Your reels', () => list(old));
  await s.step('On the train: her new phone, opened again', async () => `${await list(fresh)} | saved files: ${await fresh.evaluate(async () => { let k = 0; for (const c of await caches.keys()) if (/reels/.test(c)) k += (await (await caches.open(c)).keys()).length; return k; })}`, { on: fresh });
  await s.step('She signs in on it again', async () => { await signIn(n, mail); await sleep(1500); return list(fresh); }, { on: fresh });
  await box.close(); const got = /cafe/i.test(String(both)); s.end(got ? 'fine' : 'lost', got ? 'the December film came across' : 'the December film never reached the new phone');
});
await together(tale('old-first', 'old phone first'), tale('new-first', 'new phone first')); await finish(out); await here.stop(); process.exit(0);
