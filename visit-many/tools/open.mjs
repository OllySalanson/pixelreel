// A browser for a script of yours, run with: look my-script.mjs
//   import { open, site, shots } from '/srv/tools/open.mjs';
//   const { page, context, browser } = await open();                        // a laptop, 1280 x 800
//   const { page } = await open({ like: 'phone' });                         // 390 x 844, touch, an iPhone's name
//   const { page } = await open({ width: 320, height: 700, mouse: false }); // any size
//   await page.goto(site + '/how'); await page.screenshot({ path: `${shots}/how.png` });
// Everything Playwright has is there (page.click, page.keyboard, page.evaluate, context.newPage, page.route, page.clock ...).
// open() again gives another visitor: a browser context with nothing kept. The browser closes when the script ends.
// Errors on the page and requests that fail are printed as they happen; open({ quiet: true }) keeps them to itself.
import { mkdirSync } from 'node:fs';
import pw from 'playwright';
export const site = process.env.SITE ?? `http://localhost:${process.env.PORT_HERE}`;
export const shots = '/srv/notes/shots';
mkdirSync(shots, { recursive: true });
let browser;
export async function open({ like = 'laptop', width, height, mouse = like === 'laptop', quiet = false, ...rest } = {}) {
  browser ??= await pw.chromium.launch({ headless: true, args: ['--no-sandbox', '--autoplay-policy=user-gesture-required'], ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
  const kind = like === 'phone' ? pw.devices['iPhone 14'] : like === 'android' ? pw.devices['Pixel 7'] : {};
  const { defaultBrowserType, ...device } = kind;
  const context = await browser.newContext({
    ...device, viewport: { width: width ?? device.viewport?.width ?? 1280, height: height ?? (like === 'phone' ? 844 : device.viewport?.height) ?? 800 },
    ...(mouse ? {} : { hasTouch: true, isMobile: true }), deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London', ...rest
  });
  await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* a page with none */ } });
  await context.route(/google-analytics|googletagmanager|pixelreel\.pro/, (route) => route.abort());
  const page = await context.newPage();
  if (!quiet) {
    page.on('pageerror', (err) => console.log(`[error on the page] ${err.message}`));
    page.on('console', (m) => m.type() === 'error' && console.log(`[console] ${m.text()}`));
    page.on('response', (r) => r.status() >= 400 && console.log(`[${r.status()}] ${r.request().method()} ${r.url()}`));
  }
  return { page, context, browser };
}
export const shut = async () => { await browser?.close(); };
process.on('SIGTERM', async () => { await shut(); process.exit(143); });
