// A visit (scripts/visit.mjs, with --stand) to the pages of letters people search for (service/letter-pages.mjs): how each stands on a small phone, a phone and a laptop,
// whether its cartoon plays to its end, what a printer has, what the layout check (site-fit.js) finds in them and in Examples, and what the page complained of.
/* global document, getComputedStyle, innerWidth */
import { readFileSync } from 'node:fs';
import { chromium, firefox, webkit } from 'playwright';
import { LETTERS } from '../service/letter-pages.mjs';

const [address, out] = process.argv.slice(2), site = new URL(address).origin, fit = readFileSync(new URL('./site-fit.js', import.meta.url), 'utf8');
const LOOKS = { 320: { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }, 390: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, 820: { viewport: { width: 820, height: 1180 } }, 1366: { viewport: { width: 1366, height: 650 } }, 1920: { viewport: { width: 1920, height: 1080 } } };
const still = (page, name, how = {}) => page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 55, ...how });
const opened = async (browser, look, path) => {
  const context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  page.on('pageerror', (fault) => console.log(`${path}: ${fault.message}`));
  page.on('console', (said) => said.type() === 'error' && console.log(`${path}: ${said.text()}`));
  await page.goto(site + path, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  // every picture that waits to be scrolled to
  await page.evaluate(async () => { for (const img of document.images) img.loading = 'eager'; await Promise.all([...document.images].map((img) => img.decode().catch(() => {}))); });
  await page.waitForTimeout(400);
  return page;
};
const browser = await chromium.launch();
const paths = [...LETTERS.map((name) => `/watch/${name}`), '/examples'];
const looks = () => Promise.all(Object.entries(LOOKS).map(async ([width, look]) => { for (const [i, path] of paths.entries()) {
  if (i && !['390', '1366'].includes(width)) continue;
  const page = await opened(browser, look, path);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), h1 = await page.evaluate(() => { const at = document.querySelector('h1').getBoundingClientRect(), play = document.querySelector('.reel-big')?.getBoundingClientRect(); return { h1: Math.round(at.height), play: play && Math.round(play.bottom) }; });
  console.log(`${width} ${path}: ${wide > 0 ? `WIDER BY ${wide}` : 'fits'}, heading ${h1.h1} high, Play ends at ${h1.play}`);
  if (path !== '/examples') { await still(page, `${width}-${i}-first`); await still(page, `${width}-${i}-whole`, { fullPage: true }); } else { const end = page.locator('.asked-letters'); await end.scrollIntoViewIfNeeded(); await still(page, `${width}-${i}-letters`); }
  if (['320', '390', '1366'].includes(width)) console.log(`  layout check: ${JSON.stringify(await page.evaluate(fit)).slice(0, 700)}`);
  await page.context().close();
} }));
// night paper, the biggest letters, and paper
const easier = async () => {
  const page = await opened(browser, LOOKS[390], paths[0]);
  await page.evaluate(() => Object.assign(document.documentElement.dataset, { paper: 'night', size: '3', space: '3', font: 'opendyslexic' }));
  await page.waitForTimeout(600); await still(page, '390-easier-whole', { fullPage: true });
  await page.context().close();
  const printed = await opened(browser, LOOKS[1366], paths[2]);
  await printed.emulateMedia({ media: 'print' }); await printed.setViewportSize({ width: 794, height: 1123 }); await still(printed, 'paper', { fullPage: true });
  await printed.context().close();
};
// each plays, from one press to its end, in three browsers' hands
const plays = () => Promise.all([[chromium, 'chromium'], [firefox, 'firefox'], [webkit, 'webkit']].map(async ([kind, name]) => {
  const own = kind === chromium ? browser : await kind.launch();
  await Promise.all(paths.slice(0, name === 'chromium' ? 3 : 1).map(async (path, i) => {
    const page = await opened(own, { viewport: { width: 1000, height: 700 } }, path);
    await page.locator('#main :is(.reel-big, .reel-play):visible').first().click();
    const from = Date.now(), seen = [];
    for (let n = 0; Date.now() - from < 120_000; n++) {
      await page.waitForTimeout(name === 'chromium' ? 4000 : 6000);
      const words = await page.evaluate(() => document.querySelector('#main .reel-words p.on')?.textContent.trim() ?? ''), over = await page.evaluate(() => { const end = document.querySelector('.reel-end'); return Boolean(end && !end.hidden && getComputedStyle(end).display !== 'none' && end.getClientRects().length); });
      if (words && words !== seen.at(-1)) seen.push(words);
      if (name === 'chromium' && n < 26) await page.locator('.reel-screen, .reel').first().screenshot({ path: `${out}/play-${i}-${String(n).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 50 });
      if (over) { await still(page, `${name}-${i}-end`); break; }
    }
    console.log(`${name} ${path}: ${Math.round((Date.now() - from) / 1000)} s, ${seen.length} captions, the last "${seen.at(-1)}"`);
    await page.context().close();
  }));
  if (own !== browser) await own.close();
}));
// what a link to each shows, and a letter pressed under Examples: it plays as its page opens
const pressed = async () => {
  const page = await opened(browser, LOOKS[390], paths[0]);
  for (const [i, path] of paths.slice(0, 3).entries()) { await page.goto(`${site}${path}/card.png`); await page.locator('img').screenshot({ path: `${out}/card-${i}.jpg`, type: 'jpeg', quality: 60 }); }
  await page.goto(`${site}/examples`); await page.locator('.asked-letters a.asked-one').nth(1).click(); await page.waitForURL('**/watch/**'); await page.waitForTimeout(6000);
  console.log(`pressed under Examples, after 6 s: ${page.url().split('/').pop()}, ${await page.evaluate(() => `Play ${document.querySelector('#main .reel-big')?.getClientRects().length ? 'still waits' : 'is gone'}, "${document.querySelector('#main .reel-words p.on')?.textContent.trim()}"`)}`);
  await still(page, 'pressed'); await page.context().close();
  // every word said, beside the picture: is a strip of the first picture left under the rest?
  for (const [i, path] of ['/watch/why-does-popcorn-pop', paths[2]].entries()) {
    const whole = await opened(browser, { viewport: { width: 1000, height: 700 } }, path);
    await whole.evaluate(() => { document.documentElement.dataset.words = 'all'; });
    await whole.locator('#main :is(.reel-big, .reel-play):visible').first().click(); await whole.waitForTimeout(9000);
    console.log(`all words, ${path}: ${await whole.evaluate(() => { const [screen, canvas] = ['', ' canvas'].map((at) => document.querySelector(`#main .reel-screen${at}`).getBoundingClientRect()), left = document.querySelector('#main .reel-still'); return `screen ${Math.round(screen.height)} high, picture ${Math.round(canvas.height)}, the first picture ${getComputedStyle(left).visibility}`; })}`);
    await whole.locator('#main .reel').first().screenshot({ path: `${out}/all-words-${i}.jpg`, type: 'jpeg', quality: 60 }); await whole.context().close();
  }
};
await Promise.all([looks(), easier(), pressed()]);   // the plays by themselves after, as a busy machine makes a reel stutter
await plays();
await browser.close();
