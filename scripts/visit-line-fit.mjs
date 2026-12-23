// Whether changing a line fits (scripts/visit.mjs), on the stand: on small phones, on a phone on its side and on a laptop, at every setting of
// Easier reading, as the page stands, with the box open and once it is changed. The site's own two checks look at each (scripts/site-fit.js,
// scripts/site-press.js), and a picture is kept of each.
//   node scripts/visit.mjs scripts/visit-line-fit.mjs <folder> --stand
/* global document, innerHeight */
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const [site, out] = process.argv.slice(2);
const FIT = readFileSync(new URL('./site-fit.js', import.meta.url), 'utf8'), PRESS = readFileSync(new URL('./site-press.js', import.meta.url), 'utf8');
const SCREENS = { small: [320, 568], phone: [390, 844], side: [844, 390], tablet: [820, 1180], laptop: [1366, 768], wide: [1920, 1080] };
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

const setUp = await (await browser.newContext()).newPage();
await setUp.goto(site);
const reel = await setUp.evaluate(async () => (await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: ['first morning at the cafe, for new staff'] }) })).json());
for (;;) {
  const { state } = await setUp.evaluate(async (id) => (await fetch(`/r/${id}/play.json`)).json(), reel.id);
  if (state === 'ready') break;
  if (state === 'failed') throw new Error('the reel was not made');
  await setUp.waitForTimeout(1000);
}

await Promise.all(Object.entries(SCREENS).map(async ([name, [width, height]]) => {
  const phone = width < 900, context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone, locale: 'en-GB' });
  await context.addInitScript((mine) => {
    localStorage.setItem('pixelreel-count', 'off');
    localStorage.setItem('pixelreel-mine', JSON.stringify([mine]));
  }, { id: reel.id, title: reel.title, key: reel.key, made: Date.now(), seen: 0 });
  const page = await context.newPage();
  page.on('pageerror', (fault) => console.log(`FAULT ${name}: ${fault.message}`));
  await page.goto(`${site}/r/${reel.id}`);
  await page.waitForFunction(() => document.querySelector('.reel-change-row'));
  const looks = async (when) => {
    await page.screenshot({ path: `${out}/${name}-${when}.png` });
    const fit = await page.evaluate(FIT), press = when === 'shown' ? await page.evaluate(PRESS) : 'not asked';
    console.log(`${name} ${when}: fit ${JSON.stringify(fit).slice(0, 700)} | press ${JSON.stringify(press).slice(0, 500)}`);
    // the biggest letters, whose pictures are looked at too
    await page.evaluate(() => { document.documentElement.dataset.size = '3'; });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${out}/${name}-${when}-big.png` });
    await page.evaluate(() => { delete document.documentElement.dataset.size; });
    await page.waitForTimeout(200);
  };
  await page.click('.reel-play');
  await page.click('.reel-next'); await page.click('.reel-next');
  await page.waitForTimeout(600);
  await page.click('.reel-play');
  await looks('shown');
  await page.click('.reel-change');
  await page.waitForSelector('.line-form');
  await page.waitForTimeout(800);   // the page has gone to it
  const at = await page.evaluate(() => {
    const seen = [...document.querySelectorAll('.line-form :is(button, textarea):not([hidden])')].map((one) => { const box = one.getBoundingClientRect(); return `${one.textContent.slice(0, 16) || 'box'} ${Math.round(box.width)}x${Math.round(box.height)} foot ${Math.round(box.bottom)}`; });
    return `${seen.join(', ')}; screen ${innerHeight}`;
  });
  console.log(`${name} open: ${at}`);
  await looks('open');
  await page.click('.line-leave');
  await context.close();
}));
await browser.close();
