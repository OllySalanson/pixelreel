// What the bar over the prices holds as it is first drawn, and once the page is awake. A visit, never merged.
import { chromium } from 'playwright';
const out = process.argv[2], sides = Object.fromEntries(process.argv.slice(3).map((one) => one.split('='))), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch();
const one = async (side, port, width, inside) => {
  const context = await browser.newContext({ viewport: { width, height: 800 }, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); });
  const page = await context.newPage();
  if (inside) { await page.goto(`http://localhost:${port}/account/google/back?${new URLSearchParams({ email: `bar${width}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForFunction(() => document.documentElement.dataset.account === 'in'); await wait(500); }
  await page.route(/\/site\/js\/main\.js/, async (route) => { await wait(2500); await route.continue(); });
  await page.goto(`http://localhost:${port}/plans`, { waitUntil: 'commit' }); await page.locator('#plans-title').waitFor(); await wait(900);
  const bar = () => page.evaluate(() => [...document.querySelectorAll('header.top a, header.top button')].filter((el) => el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().width > 2 && !el.closest('#person-menu')).map((el) => `${el.innerText.trim() || el.getAttribute('aria-label') || 'home'}@${Math.round(el.getBoundingClientRect().x)}`).join(' | '));
  const drawn = await bar(); await page.screenshot({ path: `${out}/${side}-${width}-${inside ? 'in' : 'out'}-drawn.png`, clip: { x: 0, y: 0, width, height: 300 } });
  await page.waitForFunction(() => document.documentElement.dataset.ready); await wait(900);
  const awake = await bar();
  console.log(`BAR ${inside ? 'signed in ' : 'signed out'} ${String(width).padStart(4)} ${side} | ${drawn === awake ? 'SAME' : 'CHANGES'} | ${drawn}${drawn === awake ? '' : `  =>  ${awake}`}`);
  await context.close();
};
for (const inside of [false, true]) await Promise.all(Object.entries(sides).flatMap(([side, port]) => [320, 390, 820, 1280].map((width) => one(side, port, width, inside).catch((err) => console.log(`STUCK ${side} ${width}: ${err.message.split('\n')[0].slice(0, 160)}`)))));
await browser.close();
