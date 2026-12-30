// Looks at the letters' pages: every size, shut and open, on paper, with no scripts, and by a link to one answer.
/* global document, innerWidth, innerHeight */
import { chromium, devices, firefox, webkit } from 'playwright';
import { keeps } from './scripts/once.mjs';

const [address, out] = process.argv.slice(2), site = new URL(address).origin, tax = '/watch/why-has-my-tax-code-gone-down';
const off = (context) => context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
const say = (...words) => console.log(...words), uk = { locale: 'en-GB', timezoneId: 'Europe/London' };
const [chrome, safari, fox] = await Promise.all([chromium.launch(), webkit.launch(), firefox.launch()]);
keeps(chrome);
const look = async (name, browser, how, work, path = tax) => {
  const context = await browser.newContext({ ...how, ...uk }); await off(context);
  const page = await context.newPage(); page.on('pageerror', (fault) => say(name, 'FAULT', fault.message));
  try { await page.goto(site + path, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(700); await work(page, name); } catch (fault) { say(name, 'FAILED', fault.message.split('\n')[0]); }
  await context.close();
};
const part = async (page, name) => { await page.locator('.besides').screenshot({ path: `${out}/${name}.png` }); };
const wide = (page) => page.evaluate(() => [document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight, Math.round(document.documentElement.scrollHeight / innerHeight * 10) / 10]);
const sizes = { 320: [320, 640], 390: [390, 664], 820: [820, 1180], 1280: [1280, 800], 1366: [1366, 650], 1920: [1920, 1080] };
await Promise.all([
  ...Object.entries(sizes).map(([w, [width, height]]) => look(`size-${w}`, chrome, { viewport: { width, height } }, async (page, name) => {
    say(name, 'wider by, high, screens', JSON.stringify(await wide(page)), 'list begins at', await page.evaluate(() => Math.round(document.querySelector('.besides').getBoundingClientRect().top)));
    await part(page, `${name}-shut`);
    if (width === 390 || width === 1366) await page.screenshot({ path: `${out}/${name}-whole.png`, fullPage: true });
    await page.locator('#also-1 > summary').click(); await page.locator('#also-5 > summary').click(); await page.locator('#also-5-2 > summary').click();
    await part(page, `${name}-open`);
  })),
  look('biggest-320', chrome, { viewport: { width: 320, height: 640 } }, async (page, name) => {
    await page.evaluate(() => { localStorage.setItem('pixelreel-comfort', JSON.stringify({ text: 'biggest' })); document.documentElement.style.fontSize = '200%'; }); await page.waitForTimeout(300);
    say(name, JSON.stringify(await wide(page))); await part(page, name);
  }),
  look('night-390', chrome, { viewport: { width: 390, height: 664 } }, async (page, name) => { await page.evaluate(() => { document.documentElement.dataset.paper = 'night'; }); await page.locator('#also-6 > summary').click(); await part(page, name); }),
  look('no-scripts', chrome, { viewport: { width: 390, height: 664 }, javaScriptEnabled: false }, async (page, name) => { await page.locator('#also-1 > summary').click(); await page.screenshot({ path: `${out}/${name}.png`, fullPage: false }); say(name, 'opens', await page.locator('#also-1 > p').isVisible()); }),
  look('paper', chrome, { viewport: { width: 1280, height: 800 } }, async (page, name) => { await page.pdf({ path: `${out}/${name}.pdf`, format: 'A4' }); say(name, 'after', JSON.stringify(await page.evaluate(() => [document.querySelectorAll('.besides details[open]').length, document.querySelector('.besides').nextElementSibling.className]))); }),
  ...[['iphone', safari, devices['iPhone 13']], ['firefox', fox, { viewport: { width: 1366, height: 650 } }]].map(([kind, browser, how]) => look(`${kind}-link`, browser, how, async (page, name) => {
    await page.waitForTimeout(500);
    say(name, JSON.stringify(await page.evaluate(() => { const one = document.getElementById('also-5-2'); return [one.open, one.parentElement.closest('details').open, Math.round(one.getBoundingClientRect().top), innerHeight]; })));
    await page.screenshot({ path: `${out}/${name}.png` }); await part(page, `${name}-part`);
  }, `${tax}#also-5-2`)),
  look('cold-390', chrome, { viewport: { width: 390, height: 664 } }, async (page, name) => { await part(page, name); }, '/watch/why-no-cold-weather-payment'),
  look('keys', chrome, { viewport: { width: 1280, height: 800 } }, async (page, name) => {
    await page.locator('#also-1 > summary').focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Tab');
    say(name, JSON.stringify(await page.evaluate(() => [document.getElementById('also-1').open, document.activeElement.textContent]))); await part(page, name);
  })
]);
await Promise.all([chrome, safari, fox].map((one) => one.close()));
