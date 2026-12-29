// A visit: the pension letter's film played to its end on its own page and over the home page, on a phone, with its last scene seen as it moves; and the two letter pages that answer more.
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), chrome = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), safari = await webkit.launch(); let wrong = 0;
const say = (ok, line) => { if (!ok) wrong++; console.log(`SEEN ${ok ? 'right' : 'WRONG'} ${line}`); };
const open = async (browser, width, height, comfort = {}) => { const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 500, hasTouch: width < 500, locale: 'en-GB', timezoneId: 'Europe/London' }); await context.addInitScript((c) => { localStorage.setItem('pixelreel-count', 'off'); if (Object.keys(c).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(c)); }, comfort); const page = await context.newPage(); page.faults = []; page.on('pageerror', (f) => page.faults.push(f.message.slice(0, 140))); page.setDefaultTimeout(20000); return page; };
async function pension() {
  const page = await open(chrome, 390, 844); await page.goto(`${site}/watch/pension-letter`); await page.waitForFunction(() => document.querySelector('.reel[data-reel]')?.pixelreel?.show); await page.waitForTimeout(800);
  const read = await page.evaluate(() => { const { show } = document.querySelector('.reel[data-reel]').pixelreel; return show.reel.scenes.map((s) => Boolean(show.clipFor(s))); });
  await page.locator('main .reel :is(.reel-big, .reel-play):visible').first().click(); await page.waitForFunction(() => document.querySelector('.reel[data-reel]').pixelreel.player.index === 5, null, { timeout: 100000 });
  for (const [i, ms] of [1800, 2200, 1800, 2200].entries()) { await page.waitForTimeout(ms); await page.locator('main .reel').first().screenshot({ path: `${out}/pension-${i + 1}.jpg`, type: 'jpeg', quality: 60 }); }
  const text = (await page.locator('main .reel').first().innerText()).replace(/\s+/g, ' ');
  await page.waitForFunction(() => { const { player, show } = document.querySelector('.reel[data-reel]').pixelreel; return !player.playing && player.positionMs > show.line.total - 1500; }, null, { timeout: 40000 }); say(read.every(Boolean) && !page.faults.length, `pension film: every line read, played to its end; says "${text.slice(0, 220)}" ${page.faults.join(' / ')}`);
}
async function pages() {
  for (const [way, browser, w, h] of [['iphone', safari, 390, 664], ['laptop', chrome, 1280, 800]]) for (const name of ['why-does-dwp-say-i-owe-money', 'what-is-a-p800-letter', 'pension-letter']) {
    const page = await open(browser, w, h), res = await page.goto(`${site}/watch/${name}`); await page.waitForTimeout(700);
    const now = await page.evaluate(() => ({ wide: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth, bad: (document.querySelector('main').textContent.match(/[^.]*\b(ring|call|phone)\b[^.]*number on (the|your) letter[^.]*\./gi) ?? []).map((t) => t.trim().slice(0, 160)), more: [...document.querySelectorAll('h3[id^=also-]')].map((e) => e.innerText) }));
    say(res.status() === 200 && now.wide <= 0 && !page.faults.length, `${way} ${name}: ${JSON.stringify(now)} ${page.faults.join(' / ')}`); await page.context().close();
  }
}
const safe = (what, go) => go.catch((f) => say(false, `${what}: ${f.message.split('\n')[0]}`));
await Promise.all([safe('pension', pension()), safe('pages', pages())]); await chrome.close(); await safari.close(); console.log(`${wrong} wrong`); process.exit(0);
