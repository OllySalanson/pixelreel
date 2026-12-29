// A visit: "Ask your own" and "Put your letter in" pressed: where the box is as time goes by, and how the row that holds the key fits in the biggest letters.
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), engines = { safari: await webkit.launch(), chrome: await chromium.launch() }, BIG = { size: '3', space: '3', font: 'opendyslexic' };
const PAGES = ['why-does-dwp-say-i-owe-money', 'how-do-vending-machines-know-a-coin', 'blue-sky'];
await Promise.all([['safari', 390, 664, {}, 'iphone'], ['chrome', 360, 640, {}, 'android'], ['chrome', 360, 640, BIG, 'biggest'], ['safari', 390, 664, BIG, 'iphone-biggest']].map(async ([engine, width, height, comfort, way]) => {
  for (const name of PAGES) try {
    const context = await engines[engine].newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' }); await context.addInitScript((c) => { localStorage.setItem('pixelreel-count', 'off'); if (Object.keys(c).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(c)); }, comfort);
    const page = await context.newPage(); page.setDefaultTimeout(15000); await page.goto(`${site}/watch/${name}`); await page.waitForTimeout(900);
    const row = await page.evaluate(() => { const p = document.querySelector('.answer-own'), r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right)]; }; return { row: r(p), key: r(p.querySelector('a')), words: r(p.querySelector('span')), whole: [...p.querySelectorAll('.whole')].map(r), screen: innerWidth }; });
    await page.locator('.answer-own').scrollIntoViewIfNeeded(); await page.locator('.answer-own').screenshot({ path: `${out}/row-${way}-${name.slice(0, 10)}.jpg`, type: 'jpeg', quality: 70 });
    await page.locator('.answer-own a').tap(); const seen = [];
    for (const wait of [400, 800, 1300, 2000]) { await page.waitForTimeout(wait); seen.push(await page.evaluate(() => { const b = document.getElementById('mynotes-box').getBoundingClientRect(); return `${Math.round(b.top)}-${Math.round(b.bottom)}${document.activeElement?.id === 'mynotes-box' ? '*' : ''}`; })); }
    await page.screenshot({ path: `${out}/box-${way}-${name.slice(0, 10)}.jpg`, type: 'jpeg', quality: 60 });
    console.log(`PRESS ${way} ${name}: box at ${seen.join(', ')} of ${height}; row ${JSON.stringify(row)}`); await context.close();
  } catch (f) { console.log(`PRESS WRONG ${way} ${name}: ${f.message.split('\n')[0]}`); }
}));
for (const b of Object.values(engines)) await b.close(); process.exit(0);
