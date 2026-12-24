// A visit (scripts/visit.mjs, --page=): words left in the box, what the site keeps cleared as signing out clears it, then the browser's Back.
// Nobody's words may come back into the box for whoever has the device next.
/* global document */
import { chromium, firefox, webkit } from 'playwright';

const [address, out] = process.argv.slice(2), base = new URL(address).origin, wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), WORDS = 'What do bees do in the winter, made up for a test';
await Promise.all(Object.entries({ chromium, firefox, webkit }).map(async ([name, kind]) => {
  const browser = await kind.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-GB', timezoneId: 'Europe/London' });
    await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
    await context.addInitScript(() => { try { localStorage.setItem('pixelreel-count', 'off'); } catch { /* none */ } });
    const page = await context.newPage(), box = () => page.evaluate(() => document.querySelector('#mynotes-box')?.value ?? 'no box');
    page.on('pageerror', (fault) => console.log(`BACK ${name}: FAULT at ${page.url()} ${fault.name} "${fault.message.slice(0, 160)}" ${String(fault.stack).slice(0, 200).replace(/\n/g, ' ')}`));
    await page.goto(`${base}/`, { waitUntil: 'load' }); await wait(1500);
    await page.locator('#mynotes-box').fill(WORDS); await wait(700);
    const typed = await box(), own = await page.evaluate(() => document.querySelector('#mynotes-box').closest('form')?.getAttribute('autocomplete') ?? 'not said');
    await page.goto(`${base}/privacy`, { waitUntil: 'load' }); await wait(600);
    const kept = await page.evaluate(() => { const names = Object.keys(localStorage).filter((key) => key.startsWith('pixelreel-notes')); for (const key of names) localStorage.removeItem(key); sessionStorage.clear(); return names.length; });
    await page.goBack({ waitUntil: 'load' }); await wait(1800);
    const after = await box(); await page.screenshot({ path: `${out}/back-${name}.png` });
    console.log(`BACK ${name}: form's autocomplete ${own} | typed ${typed.length} letters | kept by the site under ${kept} names, cleared | after Back the box holds: ${after ? `"${after}"` : 'nothing'}`);
  } catch (err) { console.log(`BACK ${name}: STOPPED ${err.message.slice(0, 200).replace(/\n/g, ' ')}`); }
  await browser.close();
}));
