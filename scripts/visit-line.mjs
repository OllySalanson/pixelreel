// A visit to a reel's page as whoever made it (scripts/visit.mjs), on the stand: makes one, and takes its page at a phone's width and a laptop's.
//   node scripts/visit.mjs scripts/visit-line.mjs <folder> --stand
/* global document, localStorage */
import { chromium } from 'playwright';

const [site, out] = process.argv.slice(2);
const browser = await chromium.launch();
for (const [name, look] of Object.entries({
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  laptop: { viewport: { width: 1366, height: 768 } }
})) {
  const context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  page.on('pageerror', (fault) => console.log(`${name}: ${fault.message}`));
  await page.goto(site);
  const made = await page.evaluate(async () => {
    const answer = await (await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: ['how do I read my gas meter for the bill'] }) })).json();
    localStorage.setItem('pixelreel-mine', JSON.stringify([{ id: answer.id, title: answer.title, key: answer.key, made: Date.now(), seen: 0 }]));
    return answer;
  });
  await page.goto(new URL(made.watch, site).href);
  await page.waitForFunction(() => document.querySelector('.reel-stop') && !document.getElementById('watch-kept').hidden, null, { timeout: 180_000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/${name}-1-ready.png` });
  await page.click('.reel-play');
  await page.waitForTimeout(12_000);
  await page.screenshot({ path: `${out}/${name}-2-playing.png` });
  await page.screenshot({ path: `${out}/${name}-3-whole.png`, fullPage: true });
  await context.close();
}
await browser.close();
