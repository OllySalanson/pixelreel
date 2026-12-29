// A visit: "Ask your own" and "Put your letter in" pressed: where the box is as time goes by, and how the row that holds the key fits in the biggest letters.
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), engines = { safari: await webkit.launch(), chrome: await chromium.launch() }, BIG = { size: '3', space: '3', font: 'opendyslexic' };
const PAGES = ['why-does-dwp-say-i-owe-money', 'how-do-vending-machines-know-a-coin', 'blue-sky'];
await Promise.all([['safari', 390, 664, {}, 'iphone'], ['chrome', 360, 640, {}, 'android'], ['chrome', 360, 640, BIG, 'biggest'], ['safari', 390, 664, BIG, 'iphone-biggest'], ['chrome', 320, 568, BIG, 'smallest-biggest']].map(async ([engine, width, height, comfort, way]) => {
  for (const name of PAGES) try {
    const context = await engines[engine].newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' }); await context.addInitScript((c) => { localStorage.setItem('pixelreel-count', 'off'); if (Object.keys(c).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(c)); }, comfort);
    const page = await context.newPage(); page.setDefaultTimeout(15000); await page.goto(`${site}/watch/${name}`); await page.waitForTimeout(900);
    const row = await page.evaluate(() => { const p = document.querySelector('.answer-own'), r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right)]; }; return { row: r(p), key: r(p.querySelector('a')), words: r(p.querySelector('span')), whole: [...p.querySelectorAll('.whole')].map(r), screen: innerWidth }; });
    await page.locator('.answer-own').scrollIntoViewIfNeeded(); await page.locator('.answer-own').screenshot({ path: `${out}/row-${way}-${name.slice(0, 10)}.jpg`, type: 'jpeg', quality: 70 });
    await page.locator('.answer-own a').tap(); const seen = [];
    for (const wait of [400, 800, 1300, 2000]) { await page.waitForTimeout(wait); seen.push(await page.evaluate(() => { const b = document.getElementById('mynotes-box').getBoundingClientRect(); return `${Math.round(b.top)}-${Math.round(b.bottom)}${document.activeElement?.id === 'mynotes-box' ? '*' : ''}`; })); }
    await page.screenshot({ path: `${out}/box-${way}-${name.slice(0, 10)}.jpg`, type: 'jpeg', quality: 60 });
    const [top] = seen.at(-1).split('-').map(Number); console.log(`PRESS ${top > 0 && top < height - 60 && row.key[1] <= row.screen && seen.at(-1).endsWith('*') ? 'right' : 'WRONG'} ${way} ${name}: box at ${seen.join(', ')} of ${height}; row ${JSON.stringify(row)}`); await context.close();
  } catch (f) { console.log(`PRESS WRONG ${way} ${name}: ${f.message.split('\n')[0]}`); }
}));
await Promise.all([['safari', 390, 664, {}, 'iphone'], ['chrome', 360, 640, BIG, 'biggest'], ['chrome', 1366, 768, {}, 'laptop']].map(async ([engine, width, height, comfort, way]) => {
  try {
    const context = await engines[engine].newContext({ viewport: { width, height }, isMobile: width < 1000, hasTouch: width < 1000, locale: 'en-GB', timezoneId: 'Europe/London' }); await context.addInitScript((c) => { localStorage.setItem('pixelreel-count', 'off'); if (Object.keys(c).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(c)); }, comfort);
    const page = await context.newPage(), bad = []; page.setDefaultTimeout(15000); page.on('pageerror', (e) => bad.push(e.message)); page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${new URL(r.url()).pathname}`); });
    await page.goto(`${site}/blog/a-file-that-stops-a-server`); await page.waitForTimeout(1200); await page.screenshot({ path: `${out}/post-${way}.jpg`, type: 'jpeg', quality: 60 });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await page.locator('main .reel').first().scrollIntoViewIfNeeded(); await page.locator('main .reel :is(.reel-big, .reel-play):visible').first().click(); await page.waitForTimeout(6000); await page.locator('main .reel').first().screenshot({ path: `${out}/post-plays-${way}.jpg`, type: 'jpeg', quality: 60 });
    const cap = await page.evaluate(() => document.querySelector('main .reel .reel-cap')?.innerText.replace(/\s+/g, ' ').slice(0, 120));
    console.log(`PRESS ${wide <= 0 && !bad.length ? 'right' : 'WRONG'} post ${way}: wider by ${wide}, says "${cap}", faults ${JSON.stringify(bad)}`); await context.close();
  } catch (f) { console.log(`PRESS WRONG post ${way}: ${f.message.split('\n')[0]}`); }
}));
for (const b of Object.values(engines)) await b.close(); process.exit(0);
