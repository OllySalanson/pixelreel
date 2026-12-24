// A visit: ask something from the front page's own line, as a visitor would, on two phones and a laptop, and see the reel play.
// On a stand only (it makes a reel): node scripts/visit.mjs scripts/visit-ask.mjs <an empty folder> --stand
/* global document, getComputedStyle, innerHeight, innerWidth */
import { chromium, webkit } from 'playwright';

const [site, out] = process.argv.slice(2);
if (/pixelreel\.pro/.test(site)) throw new Error('This makes reels: on a stand only.');
const looks = [['phone', chromium, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }], ['iphone', webkit, { viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ['laptop', chromium, { viewport: { width: 1280, height: 800 } }]];
const LONG = 'My landlord has sent me a letter that says I have to be out in two weeks because the building is being sold, and I have paid my rent every month. What does it mean, and what should I do first?';
await Promise.all(looks.map(async ([name, engine, look]) => {
  const browser = await engine.launch(), context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  const page = await context.newPage(), say = (what) => console.log(`ASK ${name}: ${what}`);
  page.on('pageerror', (fault) => say(`FAULT ${fault.message.slice(0, 160)}`));
  let n = 0;
  const shot = (what) => page.screenshot({ path: `${out}/${name}-${n += 1}-${what}.png` });
  const box = () => page.evaluate(() => { const b = document.querySelector('#mynotes-box'), k = document.querySelector('#mynotes-make'), r = k.getBoundingClientRect(); return `letters ${getComputedStyle(b).fontSize}, all of it seen ${b.scrollHeight <= b.clientHeight + 2}, the key ${k.innerText.replace(/\s+/g, ' ').trim()} ${k.disabled ? 'cannot' : 'can'} be pressed and ${r.bottom <= innerHeight && r.top >= 0 ? 'is on the screen' : 'is OFF the screen'}, off the side ${document.documentElement.scrollWidth - innerWidth}`; });
  try {
    await page.goto(site); await page.waitForTimeout(1500); await shot('empty'); say(`empty: ${await box()}`);
    await page.locator('#mynotes-box').click(); await page.keyboard.type('Why do cats purr?', { delay: 40 }); await page.waitForTimeout(400); await shot('short'); say(`short: ${await box()}`);
    await page.locator('#mynotes-box').fill(LONG); await page.waitForTimeout(400); await shot('long'); say(`long: ${await box()}`);
    await page.locator('#mynotes-box').fill('Why do cats purr?'); await page.waitForTimeout(300);
    await page.locator('#mynotes-make').click(); const pressed = Date.now(); await page.waitForTimeout(700); await shot('pressed');
    await page.waitForURL(/\/r\//, { timeout: 30000 }); say(`its reel's page came ${((Date.now() - pressed) / 1000).toFixed(1)} s after the press`); await page.waitForTimeout(1500); await shot('reel-page');
    for (let i = 0; i < 60 && !await page.evaluate(() => /^0:0[2-9] \//.test(document.querySelector('main .reel-time')?.textContent ?? '')); i++) {
      if (i === 24) await page.locator('main .reel :is(.reel-big, .reel-play):visible').first().click({ timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    say(`it plays: ${await page.evaluate(() => document.querySelector('main .reel-time')?.textContent)}, ${((Date.now() - pressed) / 1000).toFixed(1)} s after the press`); await shot('plays');
    await page.goBack(); await page.waitForTimeout(1500); await shot('back'); say(`Back: words left in the box "${await page.evaluate(() => document.querySelector('#mynotes-box')?.value)}"`);
  } catch (fault) { say(`STOPPED ${fault.message.split('\n')[0]}`); await shot('stopped'); }
  await browser.close();
}));
