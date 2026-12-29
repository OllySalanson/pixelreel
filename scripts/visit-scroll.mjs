// A visit: pressing the way to the box in Safari's engine: as it is, from the bar, with motion off, and with the box asked into sight as well.
import { webkit, chromium } from 'playwright';
const [site, out] = process.argv.slice(2), engines = { safari: await webkit.launch(), chrome: await chromium.launch() };
const TRIES = [['safari', 'row', {}], ['safari', 'bar', {}], ['safari', 'row', { reducedMotion: 'reduce' }], ['safari', 'mended', {}], ['safari', 'wide', {}], ['safari', 'mended-calm', { reducedMotion: 'reduce' }], ['chrome', 'bar', {}], ['chrome', 'mended', {}]];
await Promise.all(TRIES.flatMap((t) => ['how-do-vending-machines-know-a-coin', 'blue-sky'].map((n) => [...t, n])).map(async ([engine, way, more, name]) => {
  const tag = `${engine} ${way}${more.reducedMotion ? ' calm' : ''} ${name.slice(0, 10)}`;
  try {
    const wide = way === 'wide', context = await engines[engine].newContext({ viewport: wide ? { width: 1280, height: 800 } : { width: 390, height: 664 }, ...(wide ? {} : { isMobile: true, hasTouch: true }), locale: 'en-GB', timezoneId: 'Europe/London', ...more });
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const page = await context.newPage(); page.setDefaultTimeout(20000); await page.goto(`${site}/watch/${name}`); await page.waitForTimeout(1500);
    if (way.startsWith('mended')) await page.evaluate(() => document.getElementById('mynotes-box').addEventListener('focus', (e) => { const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; requestAnimationFrame(() => e.target.closest('.mynotes').scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' })); }));
    let key = page.locator('.answer-own a');
    if (way === 'bar') { await page.evaluate(() => scrollTo({ top: 700, behavior: 'instant' })); await page.waitForTimeout(900); key = page.locator('header.top a:visible', { hasText: 'Make a reel' }).first(); }
    if (wide) await key.click(); else await key.tap();
    const seen = []; for (const wait of [500, 1000, 2000]) { await page.waitForTimeout(wait); seen.push(await page.evaluate(() => { const b = document.getElementById('mynotes-box').getBoundingClientRect(); return `${Math.round(b.top)}-${Math.round(b.bottom)}${document.activeElement?.id === 'mynotes-box' ? '*' : ''} y${Math.round(scrollY)}`; })); }
    if (engine === 'safari') await page.screenshot({ path: `${out}/${way}${more.reducedMotion ? '-calm' : ''}-${name.slice(0, 8)}.jpg`, type: 'jpeg', quality: 50 });
    console.log(`SCROLL ${tag}: ${seen.join(', ')}`); await context.close();
  } catch (f) { console.log(`SCROLL WRONG ${tag}: ${f.message.split('\n')[0]}`); }
}));
for (const b of Object.values(engines)) await b.close(); process.exit(0);
