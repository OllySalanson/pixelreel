// The words under the picture on a phone, before (8791) and now (8792): how big, how many lines, whether anything moves as the wait ends, and where the keys are
import { launch, open, wait, webkit, SIZES } from './lib8.mjs';
const out = process.argv[2], phone = (width, height) => ({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
Object.assign(SIZES, { a: phone(390, 664), b: phone(320, 568), c: phone(430, 780), d: phone(360, 640), t: phone(820, 1180) });
const letters = { usual: null, bigger: { size: '2' }, most: { font: 'opendyslexic', size: '3', space: '3' }, all: { words: 'all' } };
const seen = () => { const y = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.top + scrollY), Math.round(r.bottom + scrollY)]; }, on = document.querySelector('.reel-words > p.on'), r = document.createRange(); r.selectNodeContents(on); return { px: parseFloat(getComputedStyle(on).fontSize).toFixed(1), text: Math.round(r.getBoundingClientRect().height), words: y('.reel-words'), cap: y('.reel-cap'), reel: y('.reel'), under: y('.watch-foot'), wide: [document.documentElement.scrollWidth, innerWidth], of: innerHeight }; };
const go = async (browser, who, port, size, as) => {
  const name = `${who}-${size}-${as}-${port === 8791 ? 'before' : 'now'}`, { context, page } = await open(browser, size, { comfort: letters[as] });
  try {
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(700);
    await page.locator('#make textarea').first().fill('why has my gas bill gone up'.replace('my gas bill', size === 'a' || size === 'b' ? 'the sky' : 'my gas bill')); await wait(300); await page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click();
    await page.waitForURL(/\/r\//, { timeout: 30000 });
    await page.evaluate(() => { window.at = []; let was = ''; const look = () => { const reel = document.querySelector('.reel'), foot = reel.getBoundingClientRect(), now = `${reel.classList.contains('is-waiting') ? 'wait' : 'reel'} ${Math.round(foot.height)}`; if (now !== was) { was = now; window.at.push(now); } requestAnimationFrame(look); }; look(); });
    await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 90000 }); await wait(700);
    console.log(name, 'tall as it opens:', (await page.evaluate(() => window.at)).slice(-4).join(' > '));
    await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; if (!r.player.playing) r.start(); }); await wait(6500);
    await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel, all = r.show.reel.scenes.map((s) => s.caption.length); r.player.goTo?.(all.indexOf(Math.max(...all))); }); await wait(900);
    console.log(name, 'its longest', JSON.stringify(await page.evaluate(seen))); await page.screenshot({ path: `${out}/${name}-1.png` });
    await page.goto(page.url().split('#')[0]); await wait(1800); await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; r.start?.(); }); await wait(3500);
    console.log(name, 'opened again', JSON.stringify(await page.evaluate(seen))); await page.screenshot({ path: `${out}/${name}-2.png` });
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${name}-stopped.png` }).catch(() => {}); }
  await context.close();
};
const chrome = await launch(), jobs = [];
for (const port of [8791, 8792]) { for (const size of ['a', 'c', 't']) jobs.push([chrome, 'chrome', port, size, 'usual']); jobs.push([chrome, 'chrome', port, 'a', 'all']); }
await Promise.all(Array.from({ length: 3 }, async () => { while (jobs.length) await go(...jobs.shift()); }));
// a reel over the page (Examples), and one as whoever is sent it sees it, on a phone; and a phone turned on its side and back, and a full screen and back, after a wait
for (const port of [8791, 8792]) for (const size of ['a', 'b']) {
  const name = `over-${size}-${port === 8791 ? 'before' : 'now'}`, { context, page } = await open(chrome, size);
  try {
    await page.goto(`http://localhost:${port}/examples`, { waitUntil: 'load' }); await wait(900);
    await page.locator('a[href*="/watch/"], [data-reel]').filter({ visible: true }).first().click({ timeout: 8000 }); await wait(6000);
    console.log(name, page.url(), JSON.stringify(await page.evaluate(seen))); await page.screenshot({ path: `${out}/${name}.png` });
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); }
  await context.close();
}
for (const port of [8791, 8792]) {
  const name = `turned-${port === 8791 ? 'before' : 'now'}`, { context, page } = await open(chrome, 'a'), tall = () => page.evaluate(() => Math.round(document.querySelector('.reel').getBoundingClientRect().height));
  try {
    await page.goto(`http://localhost:${port}/`, { waitUntil: 'load' }); await wait(700); await page.locator('#make textarea').first().fill('why has the sky gone up'); await wait(300); await page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click(); await page.waitForURL(/\/r\//, { timeout: 30000 });
    await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 90000 }); await wait(2500);
    const said = [await tall()]; await page.locator('.reel-full').first().click({ timeout: 8000 }); await wait(1200); await page.screenshot({ path: `${out}/${name}-full.png` }); await page.keyboard.press('Escape'); await wait(1200); said.push(await tall());
    await page.setViewportSize({ width: 664, height: 390 }); await wait(1200); said.push(await tall()); await page.setViewportSize({ width: 390, height: 664 }); await wait(1200); said.push(await tall());
    console.log(name, 'opened, back from full, on its side, back', said.join(' > '));
  } catch (err) { console.log('STOPPED', name, err.message.split('\n')[0]); }
  await context.close();
}
await chrome.close();
