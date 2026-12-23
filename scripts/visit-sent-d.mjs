// The live site on an older iPhone's Safari: does a sent reel play, and can one be made. Nothing is made.
/* global document, navigator */
import { createRequire } from 'node:module';
const { webkit, devices } = createRequire('/work/visit.mjs')('playwright');
const [site, out] = process.argv.slice(2);
const browser = await webkit.launch();
console.log('NOTE WebKit', browser.version());
for (const [name, path] of [['reel', process.env.REEL ?? '/r/G8a0ZQ94uCg6uGhiqAwxiw'], ['home', '/'], ['embed', '/r/G8a0ZQ94uCg6uGhiqAwxiw/embed'], ['example', '/watch/volcano']]) {
  const context = await browser.newContext({ ...devices['iPhone SE'], locale: 'en-GB', timezoneId: 'Europe/London', viewport: { width: 375, height: 667 } });
  await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); });
  const page = await context.newPage();
  page.on('pageerror', (fault) => console.log(`NOTE   ${name} FAULT ${fault.message.slice(0, 200)}`));
  page.on('console', (said) => { if (said.type() === 'error' && !/stylesheet/.test(said.text())) console.log(`NOTE   ${name} CONSOLE ${said.text().slice(0, 200)}`); });
  try {
    await page.goto(site + path);
    await page.waitForTimeout(5000);
    await page.screenshot({ path: `${out}/${name}-1-opens.png` });
    if (name === 'home') {
      await page.locator('#mynotes-box').fill('why is the sky blue');
      await page.waitForTimeout(500);
      console.log(`NOTE   ${name} Make it can be pressed: ${await page.locator('#mynotes-make').isEnabled()}`);
      await page.screenshot({ path: `${out}/${name}-2-typed.png` });
    } else {
      await page.locator(name === 'embed' ? '.reel-big' : 'main .reel-big').first().tap({ timeout: 5000 });
      await page.waitForTimeout(4000);
      await page.screenshot({ path: `${out}/${name}-2-after-play.png` });
    }
    console.log(`NOTE   ${name} ${JSON.stringify(await page.evaluate(() => ({ ready: document.documentElement.dataset.ready ?? null, playing: document.querySelector('.reel')?.pixelreel?.player?.playing ?? 'no player', time: document.querySelector('.reel-time')?.textContent, words: document.querySelector('.reel-words p.on')?.textContent, agent: navigator.userAgent.slice(-60) })))}`);
  } catch (fault) {
    console.log(`NOTE   ${name} STOPPED ${fault.message.split('\n')[0]}`);
  }
  await context.close();
}
await browser.close();
