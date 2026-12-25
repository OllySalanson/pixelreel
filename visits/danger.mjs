// The box and the reel's own page, for a danger typed: what is said, whether all of it is on the screen, and how it looks.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
const site = process.argv[2], out = process.argv[3];
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(), said = [];
const LINES = [['wayout', 'theres smoke coming under my bedroom door'], ['onto', 'a power line has come down on my car'], ['adrift', 'im drifting out to sea on a paddleboard'], ['fire', 'my kitchen is on fire'], ['pan', 'chip pan fire what do i do'], ['gas', 'i can smell gas'], ['fumes', 'the carbon monoxide alarm is going off'], ['wire', 'the power line is down in our road'], ['cab', 'a wire is on top of my car and im sat inside it shall i get out'], ['water', 'my son has fallen in the river'], ['crime', 'someone is breaking into my house'], ['none', 'how do fire engines work']];
for (const [name, width, height, zone] of [['320', 320, 568, 'Europe/London'], ['390', 390, 844, 'Europe/London'], ['1280', 1280, 800, 'Europe/London'], ['us', 390, 844, 'America/New_York']]) {
  const context = await browser.newContext({ viewport: { width, height }, timezoneId: zone, hasTouch: width < 800, isMobile: width < 800 }), page = await context.newPage();
  page.on('pageerror', (err) => said.push(`${name}: ERROR ${err.message}`));
  await page.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  await page.goto(site);
  await page.waitForTimeout(1500);
  const box = page.locator('#make textarea').first();
  for (const [kind, words] of LINES) {
    if (name === 'us' && !['gas', 'fire', 'fumes'].includes(kind)) continue;
    await box.fill('');
    await page.waitForTimeout(700);
    const from = Date.now();
    await box.fill(words);
    if (kind === 'none') await page.waitForTimeout(1800);
    else await page.waitForSelector(`#mynotes-urgent[data-kind="${kind}"]:not([hidden])`, { timeout: 4000 }).catch(() => said.push(`${name} ${kind}: NOT SAID`));
    const took = Date.now() - from;
    await page.waitForTimeout(400);
    const seen = await page.evaluate(() => { const one = document.getElementById('mynotes-urgent'), r = one.getBoundingClientRect(); return { kind: one.dataset.kind ?? null, text: one.innerText, top: Math.round(r.top), bottom: Math.round(r.bottom), high: innerHeight, wide: document.documentElement.scrollWidth - innerWidth, keys: [...one.querySelectorAll('a')].map((a) => `${a.textContent} ${a.getAttribute('href')} ${Math.round(a.getBoundingClientRect().height)}px`) }; });
    said.push(`${name} ${kind}: after ${took} ms ${JSON.stringify(seen)}`);
    await page.locator('#mynotes-urgent').scrollIntoViewIfNeeded({ timeout: 500 }).catch(() => {});
    await page.screenshot({ path: `${out}/${name}-${kind}.png` });
  }
  if (name === '390' || name === '1280') {
    await box.fill('my kitchen is on fire');
    await page.waitForTimeout(1200);
    await page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first().click().catch((err) => said.push(`${name}: press ${err.message.split('\n')[0]}`));
    await page.waitForURL(/\/r\//, { timeout: 20000 }).catch(() => said.push(`${name}: no reel's page`));
    await page.waitForTimeout(3000);
    said.push(`${name} its page: ${page.url().replace(/r\/[^#]+.*/, 'r/...')} ${JSON.stringify(await page.evaluate(() => { const one = document.getElementById('watch-urgent'); return { kind: one?.dataset.kind, text: one?.innerText, title: document.title, away: document.querySelector('.watch-in')?.dataset.away !== undefined }; }))}`);
    await page.screenshot({ path: `${out}/${name}-reel.png` });
    await page.goto(new URL('/yours', site).href);
    await page.waitForTimeout(1200);
    said.push(`${name} your reels: ${(await page.evaluate(() => document.querySelector('main')?.innerText.slice(0, 160))).replace(/\n+/g, ' / ')}`);
  }
  await context.close();
}
await browser.close();
writeFileSync(`${out}/said.txt`, said.join('\n'));
console.log(said.join('\n'));
