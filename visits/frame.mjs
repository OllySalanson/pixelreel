// A reel in another website's frame, filling the screen: are its words there?
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch();
for (const [name, width, height] of [['laptop', 1366, 768], ['board', 1920, 1080], ['tablet', 1180, 820], ['side', 844, 390], ['phone', 390, 844]]) {
  const { context, page } = await open(browser, width, { more: { serviceWorkers: 'block', viewport: { width, height } } });
  await page.goto('http://localhost:8790/watch/the-big-bang/embed', { waitUntil: 'load' }); await wait(2500);
  await page.keyboard.press('Tab'); await page.locator('.reel-play, .reel-big').first().click().catch(() => {}); await wait(5000);
  const b = await page.evaluate(() => { const e = document.querySelector('.reel-full'), b = e?.getBoundingClientRect(); return b?.width ? [b.x + b.width / 2, b.y + b.height / 2] : null; }); if (!b) { console.log(name, 'no key to fill the screen'); await context.close(); continue; }
  await page.screenshot({ path: `${out}/${name}-in.jpg`, type: 'jpeg', quality: 60 }); await page.mouse.move(b[0] - 60, b[1] - 40); await page.mouse.move(b[0], b[1], { steps: 5 }); await wait(300); await page.mouse.click(b[0], b[1]); await wait(2500);
  if (!(await page.evaluate(() => document.querySelector('.reel').classList.contains('is-full')))) { console.log(name, 'a press did not fill it: by the keyboard'); await page.locator('.reel-full').focus(); await page.keyboard.press('Enter'); await wait(2500); }
  console.log(name, JSON.stringify(await page.evaluate(() => { const at = (q) => { const e = document.querySelector(q), b = e?.getBoundingClientRect(); return b && [b.x, b.y, b.width, b.height].map(Math.round); }; const cap = document.querySelector('.reel-cap'), b = cap.getBoundingClientRect(), on = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return { full: Boolean(document.fullscreenElement), page: [innerWidth, innerHeight], canvas: at('.reel canvas'), cap: at('.reel-cap'), keys: at('.reel-keys'), overTheWords: cap.contains(on) ? 'the words' : on?.tagName + '.' + on?.className }; })));
  await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 70 });
  await context.close();
}
await browser.close();
