// The day's question once on the page, whatever is done on it: never twice, never gone
import { chromium, firefox, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), say = (what, o) => console.log(`GUESSBEGUN ${what}: ${o}`);
const CASES = [[390, 700, {}, 'begun'], [320, 568, {}, 'begun'], [390, 780, { size: '3' }, 'begun'], [412, 780, {}, 'sent']];
for (const engine of [chromium, webkit]) {
  const c = await engine.launch(), name = engine.name();
  for (const [w, h, look, called] of CASES) {
    const context = await c.newContext({ viewport: { width: w, height: h }, ...(engine === firefox ? {} : { hasTouch: true, isMobile: true }), locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block' });
    await context.route(/google|doubleclick/, (r) => r.abort());
    await context.addInitScript(([look, called]) => { localStorage.setItem('pixelreel-count', 'off'); if (Object.keys(look).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(look)); localStorage.setItem('pixelreel-mine', JSON.stringify([{ id: 'abcdefghijklmnopqrstuv', title: 'Tea', at: Date.now(), ...(called === 'begun' ? { key: 'k'.repeat(22), made: true } : {}) }])); }, [look, called]);
    const page = await context.newPage(), at = `${name} ${called} ${w}x${h}`; page.on('pageerror', (e) => say(`${at} PAGE ERROR`, e.message));
    await page.goto('/', { waitUntil: 'load' }); await wait(1800);
    const told = () => page.evaluate(() => { const seen = (e) => Boolean(e) && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden', y = (e) => (seen(e) ? Math.round(e.getBoundingClientRect().top + scrollY) : 'no'); const s = seen(document.querySelector('.first-guess')), b = seen(document.querySelector('.asked-cut > .today')); return `${s && b ? 'TWICE' : s ? 'under the box' : b ? 'over the wall' : 'GONE'} | link ${y(document.querySelector('.promise-today'))} | arrow ${y(document.querySelector('#mynotes-turn'))} | things ${[...document.querySelectorAll('.mynotes-try-list > li')].filter(seen).length} | examples ${y(document.querySelector('#examples .asked-head'))} | begun ${document.documentElement.dataset.begun ?? 'no'}`; });
    say(`${at} opens`, await told());
    if (true) await page.screenshot({ path: `${out}/${name}-${called}-${w}-1.jpg`, type: 'jpeg', quality: 70 });
    if (await page.locator('.first-who').first().isVisible().catch(() => false)) {
      await page.locator('.first-who').first().click(); await wait(2500); say(`${at} guessed`, await told());
      if (true) await page.screenshot({ path: `${out}/${name}-${called}-${w}-2.jpg`, type: 'jpeg', quality: 70 });
    }
    if (await page.locator('#mynotes-turn').isVisible().catch(() => false)) { await page.locator('#mynotes-turn').click(); await wait(700); say(`${at} arrow`, await told()); }
    await page.reload({ waitUntil: 'load' }); await wait(1500);
    await page.locator('#mynotes-box').fill('why is the sea salty and the rivers not'); await wait(900); say(`${at} typed`, await told());
    await page.locator('#mynotes-box').fill(''); await wait(900); say(`${at} emptied`, await told());
    await context.close();
  }
  await c.close();
}
process.exit(0);
