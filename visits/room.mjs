// How much of the panel under the picture is empty, line by line, as a reel plays, after its wait and as its link opens
import { launch, open, wait, SIZES } from './lib8.mjs';
const out = process.argv[2], browser = await launch();
SIZES.a = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }; SIZES.b = { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }; SIZES.c = { viewport: { width: 430, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const seen = () => { const box = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.top + scrollY), Math.round(r.bottom + scrollY)]; }, cap = document.querySelector('.reel-cap'), lines = [...document.querySelectorAll('.reel-words > p')].map((p) => { p.style.position = 'absolute'; p.style.width = `${p.parentElement.clientWidth}px`; const h = Math.round(p.getBoundingClientRect().height); p.style.position = p.style.width = ''; return `${h}${p.className ? `(${p.className})` : ''}${Object.keys(p.dataset).join()}:${p.textContent.slice(0, 40)}`; }); return { screen: box('.reel-screen'), cap: box('.reel-cap'), title: box('.reel-title'), words: box('.reel-words'), keys: box('.reel-keys'), reel: box('.reel'), min: cap.style.cssText, how: document.querySelector('.reel').className, state: document.querySelector('#watch')?.dataset.state, lines }; };
for (const size of ['a', 'b', 'c', 1280]) {
  const { context, page } = await open(browser, size);
  try {
    await page.goto('http://localhost:8792/', { waitUntil: 'load' }); await wait(700);
    await page.locator('#make textarea').first().fill('why do cats purr'); await wait(300); await page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click();
    await page.waitForURL(/\/r\//, { timeout: 30000 }); await wait(4000); console.log(size, 'WAIT', JSON.stringify(await page.evaluate(seen)));
    await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 90000 }); await wait(800);
    await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; if (!r.player.playing) r.start(); }); await wait(9000);
    console.log(size, 'PLAYS', JSON.stringify(await page.evaluate(seen))); await page.screenshot({ path: `${out}/${size}-plays.png` });
    await page.goto(page.url().split('#')[0]); await wait(2500); console.log(size, 'AGAIN', JSON.stringify(await page.evaluate(seen))); await page.screenshot({ path: `${out}/${size}-again.png` });
  } catch (err) { console.log('STOPPED', size, err.message.split('\n')[0]); }
  await context.close();
}
await browser.close();
