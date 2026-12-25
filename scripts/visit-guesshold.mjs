// Today's question on a slow line and a turned phone: what is looked at stays, and stays where it is
import { chromium, firefox, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), say = (what, o) => console.log(`GUESSHOLD ${what}: ${o}`);
for (const engine of [chromium, webkit, firefox]) {
  const c = await engine.launch(), name = engine.name();
  const open = async (slow = false) => {
    const context = await c.newContext({ viewport: { width: 390, height: 700 }, ...(engine === firefox ? {} : { hasTouch: true, isMobile: true }), locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block' });
    await context.route(/google|doubleclick/, (r) => r.abort());
    await context.addInitScript(() => { localStorage.setItem('pixelreel-count', 'off'); });
    let comes; const held = new Promise((ok) => { comes = ok; });
    if (slow) await context.route(/\/js\/today\.js/, async (r) => { await held; await r.continue(); });
    const page = await context.newPage(); page.on('pageerror', (e) => say(`${name} PAGE ERROR`, e.message));
    await page.goto('/', { waitUntil: slow ? 'domcontentloaded' : 'load' }); await wait(2500);
    return { page, context, comes };
  };
  const told = (page) => page.evaluate(() => { const y = (e) => (e && e.getClientRects().length ? Math.round(e.getBoundingClientRect().top) : 'none'), films = [...document.querySelectorAll('#examples > ul.asked-wall:not(.today) > li')]; return `question ${y(document.querySelector('.asked-cut > .today'))} | films ${y(films[0])}, fourth ${y(films[3])} | scrolled ${Math.round(scrollY)} | wall says "${document.querySelector('.asked-cut > .today [role=status]')?.textContent.trim().slice(0, 60)}" | small says "${document.querySelector('#first-says')?.textContent.trim().slice(0, 60)}"`; });
  { const { page, context, comes } = await open(true);
    await page.evaluate(() => { document.querySelector('.asked-cut > .today').scrollIntoView({ block: 'start', behavior: 'instant' }); scrollBy({ top: -90, behavior: 'instant' }); }); await wait(500);
    say(`${name} looked at before the script`, await told(page));
    await page.locator('.today-who').nth(1).click(); await wait(300); comes(); await wait(3500);
    say(`${name} pressed, and the script has come`, await told(page)); await page.screenshot({ path: `${out}/${name}-pressed.jpg`, type: 'jpeg', quality: 70 }); await context.close(); }
  { const { page, context, comes } = await open(true);
    await page.evaluate(() => { document.querySelector('#examples > ul.asked-wall:not(.today)').scrollIntoView({ block: 'start', behavior: 'instant' }); scrollBy({ top: 40, behavior: 'instant' }); }); await wait(500);
    say(`${name} among the films before the script`, await told(page)); comes(); await wait(3000);
    say(`${name} among the films, and it has come`, await told(page)); await context.close(); }
  { const { page, context } = await open();
    await page.evaluate(() => { document.querySelectorAll('#examples > ul.asked-wall:not(.today) > li')[3].scrollIntoView({ block: 'start', behavior: 'instant' }); scrollBy({ top: -90, behavior: 'instant' }); }); await wait(1200);
    say(`${name} upright`, await told(page));
    await page.setViewportSize({ width: 800, height: 390 }); await wait(1500); say(`${name} on its side`, await told(page));
    await page.setViewportSize({ width: 390, height: 700 }); await wait(1500); say(`${name} upright again`, await told(page));
    say(`${name} headings`, await page.evaluate(() => [...document.querySelectorAll('h1, h2, h3')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility === 'visible').map((e) => `${e.tagName} ${e.textContent.trim().slice(0, 40)}`).join(' / ')));
    await page.evaluate(() => scrollTo({ top: 430, behavior: 'instant' })); await wait(500); await page.screenshot({ path: `${out}/${name}-small.jpg`, type: 'jpeg', quality: 70 }); await context.close(); }
  await c.close();
}
process.exit(0);
