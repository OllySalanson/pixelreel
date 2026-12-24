// A visit (scripts/visit.mjs, --stand): what lands together in one release, walked together, on a phone and a laptop. A worried question,
// an ordinary one with somebody chosen in it, watched to its bow, each as a friend gets it, and one of the front page's own questions.
/* global document, location, innerWidth */
import { chromium } from 'playwright';

const [address, out] = process.argv.slice(2), base = new URL(address).origin, wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const LOOKS = { phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, laptop: { viewport: { width: 1280, height: 800 } } };
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

async function somebody(name, size) {
  const context = await browser.newContext({ ...LOOKS[size], locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(), who = `${size}-${name}`, say = (line) => console.log(`TEN ${who}: ${line}`);
  let n = 0;
  page.on('pageerror', (fault) => say(`FAULT ${fault.message.slice(0, 200)}`));
  const look = async (what) => {
    await page.screenshot({ path: `${out}/${who}-${String(n += 1).padStart(2, '0')}-${what}.png` });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (wide > 0) say(`${what}: ${wide} wider than the screen`);
  };
  const reads = (at) => page.evaluate((sel) => { const e = document.querySelector(sel); return e && e.getClientRects().length ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, at);
  const until = async (test, most) => { for (const end = Date.now() + most; Date.now() < end; await wait(250)) if (await page.evaluate(test).catch(() => false)) return true; return false; };
  return { page, look, say, reads, until, done: () => context.close() };
}
const over = () => [...document.querySelectorAll('.reel button')].some((b) => b.textContent.trim() === 'Again' && b.getClientRects().length);
const canPlay = () => Boolean(document.querySelector('.reel-play:not([disabled])'));

/** Asks `words` in the front page's box, and gives the reel's plain address once its page is open. */
async function ask(me, words) {
  await me.page.goto(`${base}/`, { waitUntil: 'load' });
  await wait(1200);
  await me.page.locator('#mynotes-box').fill(words);
  await me.page.locator('#mynotes-make').click();
  await me.page.waitForURL(/\/r\/[\w-]{22}/, { timeout: 30_000 });
  return me.page.evaluate(() => location.origin + location.pathname);
}

async function worried(size) {
  const me = await somebody('worried', size), at = await ask(me, 'I got a letter saying I owe £2,340 and they will send bailiffs');
  await wait(1500); await me.look('asked'); me.say(`as it is made: ${await me.reads('#watch-help')} | which: ${await me.reads('.which-title') || 'not asked'}`);
  me.say(`playable: ${await me.until(canPlay, 45_000)}`); await wait(1500); await me.look('ready'); me.say(`ready: ${await me.reads('#watch-help')}`);
  await me.done();
  const friend = await somebody('worried-friend', size); await friend.page.goto(at, { waitUntil: 'load' }); await wait(3000); await friend.look('sent'); friend.say(`a friend is told: ${await friend.reads('#watch-help') || 'nothing'}`);
  await friend.done();
}
async function chooses(size) {
  const me = await somebody('chooses', size), at = await ask(me, 'How do vaccines work, and what do they do to you');
  await wait(1500); await me.look('asked'); me.say(`is asked: ${await me.reads('.which-title') || 'nothing'}, of ${await me.page.locator('.which-one').count()}`);
  const one = me.page.locator('.which-one').nth(7);
  if (await one.count()) { await one.scrollIntoViewIfNeeded(); await me.look('board'); await one.click(); await wait(700); await me.look('drops'); await wait(1600); await me.look('chosen'); me.say(`then: ${await me.reads('.which-you')}`); }
  await me.until(canPlay, 45_000); await wait(1000); await me.look('ready');
  if (!(await me.page.evaluate(() => document.querySelector('.reel-play')?.textContent.trim() === 'Pause'))) await me.page.locator('.reel-play:not([disabled])').first().click();
  for (let i = 0; i < 3; i += 1) { await wait(4500); await me.look('plays'); }
  const skip = async (who) => { for (let i = 0; i < 12 && !(await who.page.evaluate(over)); i += 1) { await who.page.locator('.reel-next:not([disabled])').first().click({ timeout: 1500 }).catch(() => {}); await wait(600); } await who.until(over, 30_000); };
  await skip(me); await wait(4500); await me.look('end'); me.say(`end: ${await me.reads('.reel-end')}`);
  await me.done();
  const friend = await somebody('sent', size); await friend.page.goto(at, { waitUntil: 'load' }); await wait(3000); await friend.look('opens'); friend.say(`the keys: ${await friend.page.evaluate(() => [...document.querySelectorAll('.reel button, .watch-do button, main .btn')].filter((b) => b.getClientRects().length).map((b) => b.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 14).join(' / '))}`);
  await friend.page.locator('.reel-play:not([disabled])').first().click(); await wait(3500); await friend.look('plays'); await skip(friend); await wait(4500); await friend.look('end'); friend.say(`end: ${await friend.reads('.reel-end')}`);
  await friend.done();
}
async function popcorn(size) {
  const me = await somebody('popcorn', size); await me.page.goto(`${base}/`, { waitUntil: 'load' }); await wait(1200);
  await me.page.getByRole('button', { name: /why does popcorn pop/i }).first().click(); await me.page.waitForURL(/\/r\/[\w-]{22}/, { timeout: 30_000 }).catch(() => {});
  await me.until(canPlay, 45_000); await wait(1500); await me.look('opens');
  for (let i = 0; i < 4; i += 1) { await wait(3500); await me.look('plays'); }
  await me.done();
}
await Promise.all(Object.keys(LOOKS).flatMap((size) => [worried, chooses, popcorn].map((walk) => walk(size).catch((err) => console.log(`TEN ${size} ${walk.name}: STOPPED ${err.message.slice(0, 260).replace(/\n/g, ' ')}`)))));
await browser.close();
