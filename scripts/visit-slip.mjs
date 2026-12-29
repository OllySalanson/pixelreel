// A visit (scripts/visit.mjs): the letter's own long sentence beside its reel, on three laptops and a phone. The stand's writer says other words than the letter, so the slip is put in the reel's answer as the service hands it to its maker.
import { chromium } from 'playwright';
import { keeps } from './once.mjs';
const [site, out] = process.argv.slice(2), browser = keeps(await chromium.launch()); let wrong = 0;
const LONG = 'Our records show that your instalment of £84.10 for Council Tax at the address above, which should have been paid by Friday 5 June, has still not reached us, and unless we have the whole of it within seven days of the date of this letter you will lose the right to pay by instalments.';
for (const [name, width, height] of [['first', 1024, 768], ['1024', 1024, 768], ['1100', 1100, 720], ['1280', 1280, 720], ['1440', 1440, 900], ['phone', 390, 664]]) {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London', ...(name === 'phone' ? { isMobile: true, hasTouch: true } : {}) }); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(), faults = []; page.on('pageerror', (fault) => faults.push(fault.message.slice(0, 160)));
  let shapes = null; await page.route(/\/r\/[^/]+\/play\.json/, async (route) => { const answer = await route.fetch(), play = await answer.json(); shapes = play.slips ?? 'none'; if (play.reel?.scenes) play.slips = play.reel.scenes.map((_, i) => (i === 1 ? { said: LONG } : i === 2 ? { said: 'Pay £84.10 by 5 June.' } : null)); await route.fulfill({ response: answer, json: play }); });
  try {
    await page.goto(site); await page.waitForTimeout(800); await page.locator('#mynotes-box').fill('Dear Mr Potts, Your instalment of £84.10 has not reached us. Please pay £84.10 by 14 January 2027. Yours sincerely, Revenues team'); await page.waitForTimeout(1200); await page.locator('#mynotes-make').click(); await page.waitForURL('**/r/**');
    await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.show && document.querySelector('.reel-play')?.checkVisibility(), null, { timeout: 60000 }); await page.waitForTimeout(2500); await page.locator('.reel-next').click({ timeout: 3000 }).catch(() => page.evaluate(() => document.querySelector('.reel').pixelreel.player.go?.(1))); await page.waitForTimeout(1200);
    const got = await page.evaluate(() => { const holder = document.querySelector('[data-at]'), one = [...document.querySelectorAll('.slip')].sort((a, b) => b.innerText.length - a.innerText.length)[0], box = document.getElementById('mynotes').getBoundingClientRect(), at = one?.getBoundingClientRect(); return { at: holder?.dataset.at ?? null, slips: document.querySelectorAll('.slip').length, words: one?.innerText.length, shown: one?.checkVisibility(), paper: at && [at.left, at.top, at.right, at.bottom].map(Math.round), box: [box.left, box.top, box.right, box.bottom].map(Math.round), wide: document.documentElement.scrollWidth <= innerWidth }; });
    const ok = got.slips > 0 && got.wide && (got.at !== 'box' || got.paper[3] <= got.box[3]) && !faults.length; if (!ok) wrong++;
    console.log(`${ok ? 'right' : 'WRONG'} ${name}: ${JSON.stringify(got)} service's own: ${JSON.stringify(shapes)?.slice(0, 200)} ${faults.join(' / ')}`);
  } catch (fault) { wrong++; console.log(`WRONG ${name}: ${fault.message.split('\n')[0]}`); }
  await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 55, fullPage: name === 'phone' }); await context.close();
}
await browser.close(); console.log(`${wrong} wrong`); process.exit(wrong ? 1 : 0);
