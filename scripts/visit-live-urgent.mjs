// The emergency line on the live site, by typing only: nothing is pressed and nothing is asked of the service, so no reel is made or counted.
import { chromium, devices, webkit } from 'playwright';
import { mkdirSync } from 'node:fs';
const out = process.argv[3]; mkdirSync(out, { recursive: true });
let wrong = 0; const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
for (const [name, engine, is] of [['iphone', webkit, { ...devices['iPhone 13'], locale: 'en-GB', timezoneId: 'Europe/London' }], ['laptop', chromium, { viewport: { width: 1280, height: 800 }, locale: 'en-GB', timezoneId: 'Europe/London' }]]) {
  const browser = await engine.launch(), page = await (await browser.newContext(is)).newPage(); let asked = 0;
  await page.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/try')) asked++; });
  await page.goto('https://pixelreel.pro/'); await wait(1500);
  for (const [words, want] of [['why is the sea salty', ''], ['my lips are swelling up after eating nuts', 'Call 999 or go to A&E now.'], ['i dont want to be here anymore', 'Samaritans'], ['who invented the ambulance', '']]) {
    await page.fill('#mynotes-box', words); await wait(1500);
    const at = page.locator('#mynotes-urgent'), says = await at.isVisible() ? (await at.innerText()).replace(/\s+/g, ' ') : '';
    const right = want ? says.includes(want) : says === ''; if (!right) wrong++;
    console.log(`${name} ${right ? 'right' : 'WRONG'}: "${words}" -> "${says}"`);
    if (want) await page.screenshot({ path: `${out}/live-${name}-${want.slice(0, 4).trim()}.png` });
  }
  await page.fill('#mynotes-box', ''); console.log(`${name}: asked the service for ${asked} reels`); if (asked) wrong++;
  await browser.close();
}
console.log(wrong ? `${wrong} WRONG` : 'ALL FINE');
