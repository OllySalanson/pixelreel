// In one of Playwright's older boxes (visit-older-end.sh), on a stand: a reel made from the front page, watched to its end by whoever made
// it, the cast pressed there and what they asked played; then the same reel's end for whoever was sent it.
/* global document, innerWidth */
import { createRequire } from 'node:module';

const { webkit, devices } = createRequire('/work/visit.mjs')('playwright');
const [site, out] = process.argv.slice(2);
if (/pixelreel\.pro/.test(site)) throw new Error('This makes reels: on a stand only.');
setTimeout(() => { console.log('OLD ran over its time'); process.exit(1); }, 200000).unref();
const browser = await webkit.launch(), engine = browser.version(), say = (what) => console.log(`OLD ${engine}: ${what}`);
const phone = { ...devices['iPhone SE'], locale: 'en-GB', timezoneId: 'Europe/London', viewport: { width: 375, height: 667 } };
async function comes(page, what, seconds, arg) {
  for (const till = Date.now() + seconds * 1000; Date.now() < till; await page.waitForTimeout(400)) if (await page.evaluate(what, arg)) return true;
  return false;
}
async function open(who) {
  const context = await browser.newContext(phone), page = await context.newPage();
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  page.on('pageerror', (fault) => say(`${who}: FAULT ${fault.message.slice(0, 200)}`));
  return { page, shot: (name) => page.screenshot({ path: `${out}/${who}-${name}.png` }) };
}
const time = () => document.querySelector('main .reel-time')?.textContent ?? '';
const endOf = () => {
  const root = document.querySelector('main .reel'), seen = (one) => { const { width, height } = one.getBoundingClientRect(); return width > 0 && height > 0; };
  return { classes: root.className, after: root.dataset.after ?? '', off: document.documentElement.scrollWidth - innerWidth,
    keys: [...root.querySelectorAll('.reel-end button, .reel-end a')].filter(seen).map((one) => (one.getAttribute('aria-label') ?? one.textContent).replace(/\s+/g, ' ').trim()) };
};
/** Plays the reel on `page` to its end, on by Next, as a visitor in a hurry would. */
async function toEnd(page) {
  if (!await comes(page, () => /^0:0[1-9] \//.test(document.querySelector('main .reel-time')?.textContent ?? ''), 4)) await page.locator('main .reel :is(.reel-big, .reel-play):visible').first().tap({ timeout: 8000 });
  await comes(page, () => /^0:0[1-9] \//.test(document.querySelector('main .reel-time')?.textContent ?? ''), 12);
  const plays = await page.evaluate(time);
  for (let i = 0; i < 12 && !await page.evaluate(() => document.querySelector('main .reel').classList.contains('end-shown')); i++) {
    await page.locator('main .reel-next').first().tap({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(700);
  }
  return `${plays}, its end ${await comes(page, () => document.querySelector('main .reel').classList.contains('end-shown'), 25) ? 'came' : 'NEVER came'}`;
}
let link = '', wrong = 0;
try {
  const { page, shot } = await open('maker');
  await page.goto(site);
  await page.waitForTimeout(1500);
  await page.locator('#mynotes-box').fill('Why is the sky blue?');
  await comes(page, () => document.querySelector('#mynotes-make')?.disabled === false, 10);
  await shot('1-asked');
  await page.locator('#mynotes-make').tap();
  if (!await comes(page, () => /\/r\//.test(document.location.pathname), 40)) throw new Error('its reel never came');
  link = page.url().split('#')[0];
  if (!await comes(page, () => Boolean(document.querySelector('main .reel')?.pixelreel?.player), 60)) throw new Error('its reel could never be played');
  await page.waitForTimeout(3000);
  say(`maker: plays ${await toEnd(page)}`);
  await page.waitForTimeout(2500);
  await shot('2-end');
  say(`maker: the end: ${JSON.stringify(await page.evaluate(endOf))}`);
  const cast = page.locator('main .cast-key'), many = await cast.count();
  say(`maker: ${many} of the cast can be pressed`);
  for (let i = 0; i < Math.min(many, 3); i++) {
    await cast.nth(i).tap({ timeout: 5000 });
    await page.waitForTimeout(1800);
    await shot(`3-cast-${i + 1}`);
    say(`maker: ${await cast.nth(i).getAttribute('aria-label')}: "${await page.evaluate(() => document.getElementById('cast-says')?.textContent)}" | keys ${(await page.evaluate(endOf)).keys.join(' | ')}`);
  }
  const watch = page.locator('main [data-cast-watch]:visible');
  if (await watch.count()) {
    await watch.first().tap({ timeout: 5000 });
    const other = await comes(page, (was) => document.location.href.split('#')[0] !== was, 20, link);
    say(`maker: Watch it now: ${other ? 'another reel came' : 'NO other reel came'}, ${await comes(page, () => /^0:0[1-9] \//.test(document.querySelector('main .reel-time')?.textContent ?? ''), 15) ? 'and it plays' : 'and it does NOT play by itself'}`);
    await shot('4-watched');
  }
} catch (fault) { wrong = 1; say(`maker: STOPPED ${fault.message.split('\n')[0]}`); }
try {
  if (link) {
    const { page, shot } = await open('sent');
    await page.goto(link);
    await comes(page, () => Boolean(document.querySelector('main .reel')?.pixelreel?.player), 30);
    await shot('1-before');
    say(`sent it: plays ${await toEnd(page)}`);
    await page.waitForTimeout(2500);
    await shot('2-end');
    say(`sent it: the end: ${JSON.stringify(await page.evaluate(endOf))}, the cast to press: ${await page.locator('main .cast-key').count()}`);
  }
} catch (fault) { wrong = 1; say(`sent it: STOPPED ${fault.message.split('\n')[0]}`); }
await browser.close();
process.exitCode = wrong;
