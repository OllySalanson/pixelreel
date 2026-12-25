// the page closed before the answer to Make it: what whoever opens the site next is told, for somebody's own trouble and for an everyday question
import { SIZES, launch, open, wait } from './lib.mjs';
SIZES.phone = { viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const out = process.argv[2], browser = await launch();
for (const [which, HOME] of [['main', 'http://localhost:8790'], ['branch', 'http://localhost:8791']]) for (const [kind, ask] of [['trouble', 'my husband hits me'], ['everyday', 'Why do my jumpers shrink in the wash']]) {
  const { context, page } = await open(browser, 'phone', { more: { serviceWorkers: 'block' } }), at = `${which}-${kind}`; let id = null;
  try {
    await context.route(/\/try$/, async (route) => { if (route.request().method() !== 'POST') return route.fallback(); const got = await route.fetch(); id = (await got.json().catch(() => null))?.id ?? id; await wait(6000); await route.abort().catch(() => {}); });
    await page.goto(`${HOME}/`, { waitUntil: 'load' }); await wait(800); await page.locator('#make textarea').first().fill(ask); await wait(1500);
    const key = page.getByRole('button', { name: /^(Make it|Watch the answer)/ }).first(); await key.scrollIntoViewIfNeeded(); await key.click();
    for (let i = 0; i < 60 && !id; i++) await wait(200); await wait(300); await page.close(); await context.unroute(/\/try$/).catch(() => {}); await wait(9000);
    const next = await context.newPage(); await next.goto(`${HOME}/`, { waitUntil: 'load' }); await wait(5000); await next.screenshot({ path: `${out}/${at}.png` });
    const seen = await next.evaluate((its) => ({ says: document.getElementById('mynotes-says')?.textContent, box: document.querySelector('#make textarea')?.value, links: [...document.querySelectorAll(`a[href*="${its}"]`)].filter((a) => a.getClientRects().length).map((a) => a.textContent.trim()), presses: localStorage.getItem('pixelreel-presses') }), id);
    await next.goto(`${HOME}/yours`, { waitUntil: 'load' }); await wait(2500);
    console.log(at, '| begun', Boolean(id), '| next on the front page:', JSON.stringify(seen), '| on Your reels:', await next.evaluate((its) => [...document.querySelectorAll(`a[href*="${its}"]`)].filter((a) => a.getClientRects().length).length, id), '| the reel', (await fetch(`${HOME}/r/${id}`)).status);
  } catch (err) { console.log('STOPPED', at, err.message.split('\n')[0]); }
  await context.close();
}
await browser.close();
