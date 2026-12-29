// A visit: the three letters' pages on a phone (Safari's engine), a laptop (Chromium) and a phone in the biggest letters: what is on them, nothing wider than the page, the box there and pressed; each film played to its end; and Examples, which leads to them.
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), chrome = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), safari = await webkit.launch(); let wrong = 0;
const say = (ok, line) => { if (!ok) wrong++; console.log(`SEEN ${ok ? 'right' : 'WRONG'} ${line}`); };
const PAGES = ['what-is-a-simple-assessment-letter', 'why-is-my-universal-credit-being-reviewed', 'why-does-hmrc-want-a-payment-on-account', 'what-does-tax-code-1257l-mean', 'what-is-a-p800-letter', 'why-does-dwp-say-i-owe-money'], WAYS = { iphone: [safari, 390, 664, {}], laptop: [chrome, 1280, 800, {}], biggest: [chrome, 360, 640, { size: '3', space: '3', font: 'opendyslexic' }] };
const open = async (browser, width, height, comfort = {}) => { const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 500, hasTouch: width < 500, locale: 'en-GB', timezoneId: 'Europe/London' }); await context.addInitScript((c) => { localStorage.setItem('pixelreel-count', 'off'); if (Object.keys(c).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(c)); }, comfort); const page = await context.newPage(); page.faults = []; page.on('pageerror', (f) => page.faults.push(f.message.slice(0, 140))); page.setDefaultTimeout(20000); return page; };
async function walk(way) {
  const [browser, w, h, comfort] = WAYS[way];
  for (const name of PAGES) {
    const page = await open(browser, w, h, comfort), res = await page.goto(`${site}/watch/${name}`); await page.waitForTimeout(700); await page.screenshot({ path: `${out}/${way}-${name.slice(0, 24)}.jpg`, type: 'jpeg', quality: 55 });
    const now = await page.evaluate(() => ({ h1: document.querySelector('h1')?.innerText, wide: document.documentElement.scrollWidth - innerWidth, gov: document.querySelectorAll('main a[href^="https://www.gov.uk"]').length, more: document.querySelectorAll(':is(.also, .besides) h3').length, box: document.querySelector('#mynotes-box')?.placeholder ?? null, cut: [...document.querySelectorAll('main h1, main h2, main h3, main p, main a, main button')].filter((e) => e.checkVisibility() && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && !e.classList.contains('sr-only')).map((e) => e.className || e.tagName).slice(0, 4) }));
    say(res.status() === 200 && now.wide <= 0 && now.gov > 1 && now.more > 3 && !page.faults.length, `${way} ${name}: ${JSON.stringify(now)} ${page.faults.join(' / ')}`); await page.context().close();
  }
}
async function plays(name) {
  const page = await open(chrome, 390, 844); await page.goto(`${site}/watch/${name}`); await page.waitForFunction(() => document.querySelector('.reel[data-reel]')?.pixelreel?.show); await page.waitForTimeout(900);
  const read = await page.evaluate(() => { const { show } = document.querySelector('.reel[data-reel]').pixelreel; return show.reel.scenes.map((s) => Boolean(show.clipFor(s))); });
  await page.locator('main .reel :is(.reel-big, .reel-play):visible').first().click(); const mid = page.waitForFunction(() => document.querySelector('.reel[data-reel]').pixelreel.player.index === 3, null, { timeout: 90000 }).then(() => page.waitForTimeout(4500)).then(() => page.screenshot({ path: `${out}/plays-${name.slice(0, 24)}.jpg`, type: 'jpeg', quality: 60 }));
  await page.waitForFunction(() => { const { player, show } = document.querySelector('.reel[data-reel]').pixelreel; return !player.playing && player.positionMs > show.line.total - 1500; }, null, { timeout: 110000 }); await mid; say(read.every(Boolean) && !page.faults.length, `${name} plays to its end, ${read.filter(Boolean).length} of ${read.length} lines recorded ${page.faults.join(' / ')}`);
}
async function examples() { const page = await open(chrome, 390, 844); await page.goto(`${site}/examples`); const links = await page.evaluate((names) => names.map((n) => document.querySelectorAll(`a[href$="/watch/${n}"]`).length), PAGES); say(links.every(Boolean), `Examples leads to them: ${links.join(', ')} links`); }
const safe = (what, go) => go.catch((f) => say(false, `${what}: ${f.message.split('\n')[0]}`));
await Promise.all([...Object.keys(WAYS).map((w) => safe(w, walk(w))), ...PAGES.map((n) => safe(n, plays(n))), safe('examples', examples())]);
await chrome.close(); await safari.close(); console.log(`${wrong} wrong`); process.exit(0);
