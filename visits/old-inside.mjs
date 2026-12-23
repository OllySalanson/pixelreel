// Inside the old box: Safari's engine as it was at iOS 15.4 opens the pages, presses Play and types in the box.
/* global document, navigator */
import { createRequire } from 'node:module';
const { webkit, devices } = createRequire('/work/visit.mjs')('playwright');
const [site, reel, side] = process.argv.slice(2);
const browser = await webkit.launch();
console.log(`${side} WebKit ${browser.version()}`);
await Promise.all([['sent', reel], ['home', '/'], ['frame', `${reel}/embed`], ['example', '/watch/volcano']].map(async ([name, path]) => {
  const context = await browser.newContext({ ...devices['iPhone SE'], locale: 'en-GB', timezoneId: 'Europe/London', viewport: { width: 375, height: 667 } });
  await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); });
  const page = await context.newPage();
  page.on('pageerror', (fault) => console.log(`${side}  ${name} FAULT ${fault.message.slice(0, 200)}`));
  try {
    await page.goto(site + path);
    await page.waitForTimeout(5000);
    if (name === 'home') {
      await page.locator('#mynotes-box').fill('why is the sky blue');
      await page.waitForTimeout(600);
      console.log(`${side}  home Make it can be pressed: ${await page.locator('#mynotes-make').isEnabled()}`);
    } else {
      await page.locator(name === 'frame' ? '.reel-big' : 'main .reel-big').first().tap({ timeout: 5000 });
      await page.waitForTimeout(6000);
    }
    await page.screenshot({ path: `/out/${side}-${name}.png` });
    console.log(`${side}  ${name} ${JSON.stringify(await page.evaluate(() => ({ playing: document.querySelector('.reel')?.pixelreel?.player?.playing ?? 'no player', time: document.querySelector('.reel-time')?.textContent, words: document.querySelector('.reel-words p.on')?.textContent })))}`);
    if (name === 'sent' && side === 'after') {
      await page.locator('button[data-send-it]:visible').first().tap({ timeout: 5000 });
      await page.waitForTimeout(1200);
      console.log(`${side}  the link in Send it, in parts: ${JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('#send span')].map((bit) => bit.textContent).filter((words) => /\/r\/|^[\w-]{22}$/.test(words))))}`);
      await page.screenshot({ path: `/out/${side}-panel.png` });
    }
  } catch (fault) {
    console.log(`${side}  ${name} STOPPED ${fault.message.split('\n')[0]}`);
    await page.screenshot({ path: `/out/${side}-${name}.png` }).catch(() => {});
  }
  await context.close();
}));
await browser.close();
