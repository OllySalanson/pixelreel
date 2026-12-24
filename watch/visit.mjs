// A visit that watches each page given from Play to its end on a phone, and keeps a still every two seconds (scripts/visit.mjs).
/* global document */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const [address, out] = process.argv.slice(2), names = ['wire', 'time', 'riemann'];
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
await Promise.all(names.map(async (name) => {
  mkdirSync(`${out}/${name}`, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' });
  const page = await context.newPage(), faults = [];
  page.on('pageerror', (fault) => faults.push(fault.message));
  page.on('console', (said) => said.type() === 'error' && faults.push(said.text()));
  await page.goto(address.replace(/[^/]*$/, `${name}.html`), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${out}/${name}/000.jpg`, type: 'jpeg', quality: 80 });
  await page.locator('#bigplay').click();
  const begun = Date.now(); let last = '';
  for (let i = 1; i <= 60; i++) {
    await page.waitForTimeout(Math.max(0, begun + i * 2000 - Date.now()));
    await page.screenshot({ path: `${out}/${name}/${String(i * 2).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 80 });
    const now = await page.evaluate(() => document.querySelector('main')?.innerText.replace(/\s+/g, ' ').slice(0, 200) ?? '');
    if (now !== last) console.log(`${name} ${i * 2}s: ${now}`);
    last = now;
    if (i > 5 && await page.locator('#bigplay').isVisible()) { console.log(`${name}: played to its end in ${i * 2} seconds`); break; }
  }
  console.log(`${name}: faults ${faults.length ? faults.join(' | ') : 'none'}`);
  await context.close();
}));
// the three on one page: a press on one stops another, each is as tall as it needs, and nothing hangs over the side
for (const [name, viewport] of [['phone', { width: 390, height: 844 }], ['desk', { width: 1280, height: 720 }]]) {
  const context = await browser.newContext({ viewport, isMobile: name === 'phone', hasTouch: name === 'phone', locale: 'en-GB' }), tab = await context.newPage(), faults = [];
  tab.on('pageerror', (e) => faults.push(e.message)); tab.on('console', (m) => m.type() === 'error' && faults.push(m.text()));
  await tab.goto(address.replace(/[^/]*$/, 'all.html'), { waitUntil: 'load' }); await tab.waitForTimeout(2000);
  const inside = (reel) => tab.frameLocator(`iframe[data-reel="${reel}"]`), says = (reel) => inside(reel).locator('#play .on').innerText();
  const press = async (reel) => { await inside(reel).locator('#bigplay').scrollIntoViewIfNeeded(); await inside(reel).locator('#bigplay').click(); await tab.waitForTimeout(3000); };
  await press('wire'); const first = await says('wire'); await tab.screenshot({ path: `${out}/all-${name}-playing.png` });
  await press('time'); console.log(`all ${name}: the wire's key while it plays says ${first}, and once time began ${await says('wire')}; time's says ${await says('time')}`);
  console.log(`all ${name}: shown and needed heights`, await tab.evaluate(() => [...document.querySelectorAll('iframe')].map((f) => `${f.offsetHeight}/${Math.ceil(f.contentDocument.querySelector('main').getBoundingClientRect().height)}`).join(' ')), '| over the side by', await tab.evaluate(() => document.documentElement.scrollWidth - innerWidth), '| faults', faults.length ? faults.join(' | ') : 'none');
  await tab.screenshot({ path: `${out}/all-${name}.png`, fullPage: true }); await context.close();
}
await browser.close();
