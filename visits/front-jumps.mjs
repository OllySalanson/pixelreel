// The page as it plays by itself, one whole round: does what is under the film move as its words change. Nothing is written by this script.
import { chromium } from 'playwright';
const site = process.argv[2], browser = await chromium.launch();
await Promise.all([[360, 640], [390, 664], [1280, 720], [1366, 600], [1366, 768], [320, 568]].map(async ([w, h]) => {
  const page = await browser.newPage({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await page.addInitScript(() => localStorage.setItem('pixelreel-count', 'off')); await page.goto(site);
  await page.waitForSelector('.ff[data-on]', { timeout: 20000, state: 'attached' }); await page.evaluate(() => document.fonts.ready);
  const said = await page.evaluate(async () => { const says = document.querySelector('.ff-says'), seen = new Map(), began = performance.now(), at = (q) => Math.round(document.querySelector(q).getBoundingClientRect().top + scrollY); while (performance.now() - began < 40000) { seen.set(says.textContent, `${says.textContent.slice(0, 22)}: box ${at('#mynotes-box')}, tries ${at('#mynotes-try-title')}${says.hasAttribute('data-long') ? ' (small)' : ''}`); await new Promise((ok) => setTimeout(ok, 250)); } return [...seen.values()]; });
  console.log('chromium', `${w}x${h}`, said.join(' | ')); await page.close();
}));
await browser.close();
