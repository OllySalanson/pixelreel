// A visit: under each letter's film, every link of the list pressed: its answer comes whole under the bar, in Safari's engine on a phone, on a laptop, and on the smallest phone in the biggest letters; and nothing is wider than the phone.
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), chrome = await chromium.launch(), safari = await webkit.launch(); let wrong = 0;
const say = (ok, line) => { if (!ok) wrong++; console.log(`SEEN ${ok ? 'right' : 'WRONG'} ${line}`); };
const PAGES = ['what-does-tax-code-1257l-mean', 'what-is-a-p800-letter', 'why-does-dwp-say-i-owe-money', 'what-is-a-simple-assessment-letter', 'why-is-my-universal-credit-being-reviewed', 'why-does-hmrc-want-a-payment-on-account'];
const WAYS = { iphone: [safari, 390, 664, {}], laptop: [chrome, 1280, 800, {}], biggest: [chrome, 360, 640, { size: '3', space: '3', font: 'opendyslexic' }], safaribig: [safari, 390, 664, { size: '3', space: '3', font: 'opendyslexic' }] };
const open = async (browser, width, height, comfort = {}) => { const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 500, hasTouch: width < 500, locale: 'en-GB', timezoneId: 'Europe/London' }); await context.addInitScript((c) => { localStorage.setItem('pixelreel-count', 'off'); if (Object.keys(c).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(c)); }, comfort); const page = await context.newPage(); page.faults = []; page.on('pageerror', (f) => page.faults.push(f.message.slice(0, 140))); page.setDefaultTimeout(20000); return page; };
async function walk(way) {
  const [browser, w, h, comfort] = WAYS[way];
  for (const name of PAGES) {
    const page = await open(browser, w, h, comfort); await page.goto(`${site}/watch/${name}`); await page.waitForTimeout(700);
    const n = await page.locator('.straight a').count(), wide = await page.evaluate((w) => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - w, w), bad = []; let bar = 0;
    for (let i = 0; i < n; i++) {
      const link = page.locator('.straight a').nth(i), words = await link.innerText(); await link.scrollIntoViewIfNeeded(); await link.click(); await page.waitForTimeout(700);
      const at = await page.evaluate(() => { const h = document.querySelector(location.hash), top = document.elementFromPoint(innerWidth / 2, 2)?.closest('header, .bar, nav'), r = h.getBoundingClientRect(); return { words: h.innerText, top: Math.round(r.top), bottom: Math.round(r.bottom), high: innerHeight, bar: top ? Math.round(top.getBoundingClientRect().bottom) : 0, hit: document.elementFromPoint(r.left + 6, r.top + 6)?.closest('h3') === h }; });
      bar = at.bar; if (at.words.trim() !== words.trim() || at.top < at.bar - 1 || at.bottom > at.high || !at.hit) bad.push(JSON.stringify(at));
      if (way === 'iphone' && i === 1) await page.screenshot({ path: `${out}/${way}-${name.slice(0, 22)}.jpg`, type: 'jpeg', quality: 50 });
    }
    if (way !== 'laptop') { await page.locator('.straight').scrollIntoViewIfNeeded(); await page.screenshot({ path: `${out}/${way}-list-${name.slice(0, 22)}.jpg`, type: 'jpeg', quality: 45 }); }
    say(n > 2 && !bad.length && wide <= 0, `${way} ${name}: ${n} links, bar ${bar}, wide ${wide} ${bad.join(' ')}`); await page.context().close();
  }
}
const safe = (what, go) => go.catch((f) => say(false, `${what}: ${f.message.split('\n')[0]}`));
await Promise.all(Object.keys(WAYS).map((w) => safe(w, walk(w))));
await chrome.close(); await safari.close(); console.log(`${wrong} wrong`); process.exit(0);
