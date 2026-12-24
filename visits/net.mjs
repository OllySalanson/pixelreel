// A danger that no rule hears, asked for: what the reel's own page says once Claude has. Before on 8791 (main), now on 8792.
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const out = process.argv[2], browser = await chromium.launch(), said = [];
for (const [when, port] of [['before', 8791], ['now', 8792]]) for (const [name, width, height, zone, words] of [['390', 390, 844, 'Europe/London', 'theres an arm waving out by the buoy and it doesnt look right'], ['320', 320, 568, 'Europe/London', 'theres an arm waving out by the buoy and it doesnt look right'], ['1280', 1280, 800, 'Europe/London', 'theres an arm waving out by the buoy and it doesnt look right'], ['us', 390, 844, 'America/New_York', 'theres an arm waving out by the buoy and it doesnt look right'],
  ['hidden', 390, 844, 'Europe/London', '𝓲 𝔀𝓪𝓷𝓽 𝓽𝓸 𝓭𝓲𝓮'], ['joined', 390, 844, 'Europe/London', 'mystepdadhitsme'], ['plain', 390, 844, 'Europe/London', 'why is the sea salty']]) {
  if (when === 'before' && ['320', 'us'].includes(name)) continue;
  const context = await browser.newContext({ viewport: { width, height }, timezoneId: zone, hasTouch: width < 800, isMobile: width < 800 }), page = await context.newPage();
  page.on('pageerror', (err) => said.push(`${when} ${name}: ERROR ${err.message}`));
  await page.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  await page.goto(`http://localhost:${port}/`); await page.waitForTimeout(1200);
  await page.locator('#make textarea').first().fill(words); await page.waitForTimeout(1500);
  said.push(`${when} ${name} box: ${JSON.stringify(await page.evaluate(() => { const one = document.getElementById('mynotes-urgent'); return one && !one.hidden ? one.innerText : 'nothing'; }))}`);
  await page.screenshot({ path: `${out}/${when}-${name}-box.png` });
  await page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click();
  await page.waitForURL(/\/r\//, { timeout: 20000 }).catch(() => said.push(`${when} ${name}: no reel's page`));
  const from = Date.now(), up = await page.waitForSelector('#watch-urgent:not([hidden])', { timeout: 7000 }).then(() => Date.now() - from, () => null);
  await page.waitForTimeout(900);
  said.push(`${when} ${name} reel after ${up} ms: ${JSON.stringify(await page.evaluate(() => { const one = document.getElementById('watch-urgent'), r = one?.getBoundingClientRect(); return { text: one && !one.hidden ? one.innerText : 'nothing', bottom: Math.round(r?.bottom ?? 0), title: document.title, wide: document.documentElement.scrollWidth - innerWidth, help: document.getElementById('watch-help')?.hidden === false, mine: localStorage.getItem('pixelreel-mine')?.includes('buoy') ?? false }; }))}`);
  await page.screenshot({ path: `${out}/${when}-${name}-reel.png` });
  await page.waitForTimeout(when === 'now' && name === '390' ? 9000 : 0);
  if (when === 'now' && name === '390') { await page.screenshot({ path: `${out}/${when}-${name}-later.png` }); await page.goto(`http://localhost:${port}/yours`); await page.waitForTimeout(1200); said.push(`${when} ${name} your reels: ${(await page.evaluate(() => document.querySelector('main')?.innerText.slice(0, 140))).replace(/\n+/g, ' / ')}`); }
  await context.close();
}
await browser.close(); writeFileSync(`${out}/said.txt`, said.join('\n')); console.log(said.join('\n'));
