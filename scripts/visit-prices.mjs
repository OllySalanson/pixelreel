// A visit to the prices page as a buyer sees it, up to the last key and never past it: this browser alone is told that somebody is signed in, and nothing it would send is let out, so no account is made and nothing can be paid.
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), chrome = await chromium.launch(), safari = await webkit.launch(); let wrong = 0;
const say = (ok, line) => { if (!ok) wrong++; console.log(`SEEN ${ok ? 'right' : 'WRONG'} ${line}`); };
const WAYS = { iphone: [safari, 390, 664, 'Europe/London', {}], laptop: [chrome, 1280, 800, 'Europe/London', {}], biggest: [chrome, 360, 640, 'Europe/London', { size: '3', space: '3', font: 'opendyslexic' }], newyork: [safari, 390, 664, 'America/New_York', {}] };
async function look(way) {
  const [browser, width, height, timezoneId, comfort] = WAYS[way], context = await browser.newContext({ viewport: { width, height }, isMobile: width < 500, hasTouch: width < 500, locale: way === 'newyork' ? 'en-US' : 'en-GB', timezoneId, serviceWorkers: 'block' });
  await context.addInitScript((c) => { localStorage.setItem('pixelreel-count', 'off'); if (Object.keys(c).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(c)); }, comfort); const page = await context.newPage(), faults = [], sent = []; page.on('pageerror', (f) => faults.push(f.message.slice(0, 140))); page.setDefaultTimeout(20000);
  await page.route('**/*', async (route) => { const ask = route.request(), url = new URL(ask.url());
    if (ask.method() !== 'GET') { sent.push(`${ask.method()} ${url.pathname}`); return route.abort(); }
    if (url.pathname === '/account/plans') { const res = await route.fetch(), said = await res.json(); return route.fulfill({ response: res, json: { ...said, signedIn: true } }); }
    return route.continue(); });
  await page.goto(`${site}/plans`); await page.waitForTimeout(2500); await page.screenshot({ path: `${out}/${way}-1-prices.jpg`, type: 'jpeg', quality: 60 });
  const wide = () => page.evaluate((w) => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - w, width), keys = page.locator('[data-choose]:visible'), n = await keys.count(), first = await page.evaluate(() => document.querySelector('main').innerText.replace(/\s+/g, ' ').slice(0, 420)); say(n === 2 && await wide() <= 0, `${way} prices: ${n} keys, "${first}"`);
  for (let i = 0; i < n; i++) {
    await page.goto(`${site}/plans`); await page.waitForTimeout(1800); await keys.nth(i).click(); await page.locator('.till-key').waitFor({ state: 'visible' }); await page.waitForTimeout(1800);
    const at = await page.evaluate(() => { const card = document.querySelector('.till-key'), pay = [...document.querySelectorAll('main button')].filter((b) => b.checkVisibility() && /^Pay/.test(b.innerText.trim()))[0], c = card.getBoundingClientRect(), p = pay?.getBoundingClientRect(); return { card: card.innerText.replace(/\s+/g, ' '), pay: pay?.innerText.trim(), under: p ? Math.round(p.top - c.bottom) : null, terms: card.querySelector('a')?.getAttribute('href') }; });
    say(Boolean(at.pay) && at.under >= 0 && at.under < 80 && await wide() <= 0 && /you press Stop paying/.test(at.card) && /every 6 months/.test(at.card) && /14|by /.test(at.card), `${way} plan ${i + 1}: ${JSON.stringify(at)}`);
    await page.locator('.till-key').scrollIntoViewIfNeeded(); await page.screenshot({ path: `${out}/${way}-2-step-${i + 1}.jpg`, type: 'jpeg', quality: 60, fullPage: true });
  }
  say(!faults.length, `${way} faults: ${faults.join(' / ') || 'none'}; kept in: ${[...new Set(sent)].join(', ') || 'nothing'}`); await context.close();
}
async function terms() { const page = await (await chrome.newContext()).newPage(); await page.goto(`${site}/terms#pay`); const got = await page.evaluate(() => { const t = document.querySelector('#pay')?.innerText ?? ''; return { remind: /remind you\s+by email every 6 months/.test(t), wrong: /If something is wrong,/.test(t), rights: /takes? away rights you have by law/.test(t) }; }); say(Object.values(got).every(Boolean), `the terms' own rule: ${JSON.stringify(got)}`); }
const safe = (what, go) => go.catch((f) => say(false, `${what}: ${f.message.split('\n')[0]}`));
await Promise.all([...Object.keys(WAYS).map((w) => safe(w, look(w))), safe('terms', terms())]); await chrome.close(); await safari.close(); console.log(`${wrong} wrong`); process.exit(0);
