// A visit: the five answers that go on to the next question, on a phone (Safari's engine) and a laptop (Chromium), and in the biggest letters: the part is there, nothing is wider than the page; and the kettle's and the microwave's last scenes as they play.
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), live = process.argv[4] ?? '', chrome = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), safari = await webkit.launch(); let wrong = 0;
const say = (ok, line) => { if (!ok) wrong++; console.log(`SEEN ${ok ? 'right' : 'WRONG'} ${line}`); };
const PAGES = ["how-does-wi-fi-get-through-walls","why-do-bananas-ripen-everything-near-them","why-do-kettles-go-quiet-before-they-boil","why-dont-microwaves-heat-the-plate","how-do-vending-machines-know-a-coin"];
const names = [...(await (await fetch(`${site}/sitemap.xml`).catch(() => null))?.text() ?? '').matchAll(/\/watch\/([a-z0-9-]+)</g)].map(([, n]) => n);
const WAYS = { 'iphone': [safari, 390, 664, {}], 'laptop': [chrome, 1280, 800, {}], 'phone biggest': [chrome, 360, 640, { size: '3', space: '3', font: 'opendyslexic' }] };
const open = async (browser, width, height, comfort = {}) => { const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 500, hasTouch: width < 500, deviceScaleFactor: 1, locale: 'en-GB', timezoneId: 'Europe/London' }); await context.addInitScript((c) => { localStorage.setItem('pixelreel-count', 'off'); if (Object.keys(c).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(c)); }, comfort); const page = await context.newPage(); page.faults = []; page.on('pageerror', (f) => page.faults.push(f.message.slice(0, 140))); page.setDefaultTimeout(20000); return page; };
async function walk(way) {
  const [browser, w, h, comfort] = WAYS[way];
  for (const name of PAGES) {
    const at = names.find((n) => n === name) ?? name, page = await open(browser, w, h, comfort);
    const res = await page.goto(`${site}/watch/${at}`); if (res.status() !== 200) { say(false, `${way} ${at}: ${res.status()}`); await page.context().close(); continue; }
    await page.waitForTimeout(500);
    const now = await page.evaluate(() => { const part = document.querySelector('.also-part'); return { asks: [...document.querySelectorAll('.also h3')].map((e) => e.textContent), links: document.querySelectorAll('.also-from a[href^="https://"]').length, wide: document.documentElement.scrollWidth - innerWidth, cut: [...document.querySelectorAll('.also *')].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth).length, seen: Boolean(part?.offsetHeight), title: document.title }; });
    say(now.seen && now.asks.length > 1 && now.links === now.asks.length && now.wide <= 0 && !now.cut && !page.faults.length, `${way} ${at}: ${JSON.stringify(now)} ${page.faults.join(' / ')}`);
    if (name.includes('kettles') || name.includes('vending')) await page.locator('.also-part').screenshot({ path: `${out}/${way.replace(' ', '-')}-${name.slice(7, 20)}.jpg`, type: 'jpeg', quality: 60 });
    await page.context().close();
  }
}
async function ends(name, scene, words) {
  const page = await open(chrome, 390, 844); await page.goto(`${site}/watch/${name}`); await page.waitForFunction(() => document.querySelector('.reel[data-reel]')?.pixelreel?.show); await page.waitForTimeout(900);
  const says = await page.evaluate(() => document.querySelector('.reel[data-reel]').pixelreel.show.reel.scenes.map(({ say }) => say)); say(words.test(says[scene]), `${name} says: ${says[scene]}`);
  await page.locator('main .reel :is(.reel-big, .reel-play):visible').first().click();
  await page.waitForFunction((n) => { const { player } = document.querySelector('.reel[data-reel]').pixelreel; return player.index === n && player.positionMs > (globalThis.began ??= player.positionMs) + 4500; }, scene, { timeout: 80000 }); await page.screenshot({ path: `${out}/${name.slice(0, 22)}.jpg`, type: 'jpeg', quality: 60 });
  await page.waitForFunction(() => { const { player, show } = document.querySelector('.reel[data-reel]').pixelreel; return !player.playing && player.positionMs > show.line.total - 1500; }, null, { timeout: 40000 }); say(!page.faults.length, `${name} plays to its end ${page.faults.join(' / ')}`);
}
const last = (name, n, words) => ends(name, n, words).catch((f) => say(false, `${name}: ${f.message.split('\n')[0]}`));
await Promise.all([...Object.keys(WAYS).map((way) => walk(way).catch((f) => say(false, `${way}: ${f.message.split('\n')[0]}`))), last('why-do-kettles-go-quiet-before-they-boil', 5, /much softer sound/), last('why-dont-microwaves-heat-the-plate', 6, /useful test/)]);
await chrome.close(); await safari.close(); console.log(`${wrong} wrong`); process.exit(0);
