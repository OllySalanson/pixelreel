// A visit that only looks, live: the heights a reel's page jumps at on a laptop, where Make your own now lands on three iPhones,
// what a friend meets where a reel has gone, and the way from a sent reel to Claude. Nothing is made or sent.
/* global document, innerHeight, innerWidth, requestAnimationFrame, performance */
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2);
const REEL = '/r/G8a0ZQ94uCg6uGhiqAwxiw';
const british = { locale: 'en-GB', timezoneId: 'Europe/London' };
const quiet = () => localStorage.setItem('pixelreel-count', 'off');
const note = (...words) => console.log('NOTE', ...words);

const laptop = await chromium.launch();
for (const [width, height] of [[1366, 600], [1366, 625], [1366, 639], [1366, 641], [1366, 645], [1366, 650], [1366, 653], [1366, 655], [1366, 656], [1366, 657], [1280, 645], [1280, 650], [1536, 650]]) {
  const context = await laptop.newContext({ viewport: { width, height }, ...british });
  await context.addInitScript(quiet);
  await context.addInitScript(() => {
    const seen = globalThis.seen = [];
    let last = '';
    const look = () => {
      const box = document.querySelector('#mynotes-title'), reel = document.querySelector('#watch .reel-screen'), play = document.querySelector('#watch .reel-big');
      if (box && reel) {
        const now = `short ${'short' in document.documentElement.dataset}, box ${box.getBoundingClientRect().left > reel.getBoundingClientRect().right - 5 ? 'beside' : `under at ${Math.round(box.getBoundingClientRect().top)}`}, Play at ${Math.round(play.getBoundingClientRect().top)}`;
        if (now !== last) seen.push(`${Math.round(performance.now())}ms ${last = now}`);
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  const page = await context.newPage();
  await page.goto(site + REEL);
  await page.waitForTimeout(3500);
  note(`${width}x${height}`, (await page.evaluate(() => globalThis.seen)).join('  ->  '));
  await context.close();
}
await laptop.close();

const phone = await webkit.launch();
for (const name of ['iPhone 13', 'iPhone SE (3rd gen)', 'iPhone 15 Pro Max', 'iPhone SE']) {
  const look = devices[name];
  if (!look) { note(name, 'is not one Playwright knows'); continue; }
  const context = await phone.newContext({ ...look, ...british });
  await context.addInitScript(quiet);
  const page = await context.newPage();
  await page.goto(site + REEL);
  await page.waitForTimeout(2500);
  await page.locator('#watch .reel-big').tap();
  for (let i = 0; i < 12 && !(await page.locator('#watch .reel-end').isVisible()); i++) { await page.waitForTimeout(700); await page.locator('#watch .reel-next').tap({ timeout: 2000 }).catch(() => {}); }
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/${name.replaceAll(' ', '-')}-1-end.png` });
  await page.locator('#watch .reel-end [data-own]').tap();
  await page.waitForTimeout(2000);
  await page.screenshot({ path: `${out}/${name.replaceAll(' ', '-')}-2-own.png` });
  note(name, JSON.stringify(await page.evaluate(() => {
    const at = (s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? `${Math.round(r.top)} to ${Math.round(r.bottom)}` : null; };
    return { screen: `${innerWidth}x${innerHeight}`, title: at('#mynotes-title'), line: at('#mynotes-box'), makeIt: at('#mynotes-make'), keyboardIn: document.activeElement?.id };
  })));
  if (name === 'iPhone 13') {
    note('ways to Claude on a sent reel\'s page:', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('a[href*="claude"]')].map((a) => `${a.textContent.trim()} -> ${a.getAttribute('href')} (${a.checkVisibility() ? `${Math.round(a.getBoundingClientRect().top + scrollY)} down` : 'not in sight'})`))));
    for (const [what, path] of [['gone', '/r/AAAAAAAAAAAAAAAAAAAAAA'], ['claude', '/claude']]) {
      const res = await page.goto(site + path);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${out}/${what}.png` });
      note(what, res.status(), JSON.stringify((await page.locator('main').innerText()).replaceAll('\n', ' / ').slice(0, 600)));
    }
  }
  await context.close();
}
await phone.close();
