// The letters' pages as somebody lands on them, on a phone: the first picture under its Play key, and the energy film's address.
/* global document, innerWidth, process, localStorage, URL, console */
import { chromium } from 'playwright';
import { keeps } from './scripts/once.mjs';
import { LETTERS } from './service/letter-pages.mjs';

const [address, out] = process.argv.slice(2), chrome = await chromium.launch(); keeps(chrome);
const open = async (name, width, height) => {
  const context = await chrome.newContext({ viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); await page.goto(`${new URL(address).origin}/watch/${name}`, { waitUntil: 'load' }); await page.waitForTimeout(900);
  return page;
};
for (const name of LETTERS) {
  const page = await open(name, 390, 844);
  await page.screenshot({ path: `${out}/${name.slice(0, 24)}.png` });
  await page.context().close();
}
const energy = LETTERS.find((name) => name.includes('household-energy'));
for (const [width, height] of [[320, 640], [390, 844], [1366, 768]]) {
  const page = await open(energy, width, height);
  await page.locator('.reel').first().scrollIntoViewIfNeeded();
  // each caption with an address, shown as the player shows it, and where its two parts stand
  console.log(width, JSON.stringify(await page.evaluate(() => {
    const lines = [...document.querySelectorAll('.reel-words > p')].filter((p) => p.querySelector('.whole') && p.textContent.includes('gov.uk/'));
    for (const p of lines) { p.parentElement.querySelectorAll('p.on').forEach((q) => q.classList.remove('on')); p.classList.add('on'); }
    return { over: document.documentElement.scrollWidth - innerWidth, lines: lines.map((p) => [p.textContent, p.querySelector('.whole').getClientRects().length, Math.round(p.querySelector('.whole').getBoundingClientRect().height)]) };
  })));
  await page.locator('.reel').first().screenshot({ path: `${out}/address-${width}.png` });
  await page.context().close();
}
// the pictures and words under the film, where the same words stand over a still
for (const name of LETTERS.filter((one) => /cold-weather|household-energy|gone-down/.test(one))) {
  const page = await open(name, 390, 844);
  await page.evaluate(() => { for (const img of document.querySelectorAll('.strip img')) img.loading = 'eager'; }); await page.waitForTimeout(1500);
  await page.locator('ol.strip').first().screenshot({ path: `${out}/strip-${name.slice(0, 12)}.png` });
  await page.context().close();
}
await chrome.close();
