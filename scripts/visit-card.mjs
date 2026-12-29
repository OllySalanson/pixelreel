// A visit to the step before Pay, before and now: the site's own page, and the same page with this branch's style and script in place of its own. This browser alone is told that somebody is signed in, and nothing it would send is let out.
import { readFileSync } from 'node:fs';
import { chromium, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), chrome = await chromium.launch(), safari = await webkit.launch(); let wrong = 0;
const say = (ok, line) => { if (!ok) wrong++; console.log(`SEEN ${ok ? 'right' : 'WRONG'} ${line}`); };
const MINE = { '/site/css/site.css': 'text/css', '/site/js/till.js': 'text/javascript' }, BIG = { size: '3', space: '3', font: 'opendyslexic' };
async function look(which, name, browser, width, comfort) {
  const context = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, locale: 'en-GB', timezoneId: 'Europe/London', serviceWorkers: 'block' });
  await context.addInitScript((c) => { localStorage.setItem('pixelreel-count', 'off'); if (Object.keys(c).length) localStorage.setItem('pixelreel-comfort', JSON.stringify(c)); }, comfort); const page = await context.newPage(), faults = []; let swapped = 0; page.on('pageerror', (f) => faults.push(f.message.slice(0, 140))); page.setDefaultTimeout(25000);
  await page.route('**/*', async (route) => { const ask = route.request(), { pathname } = new URL(ask.url()), mine = Object.keys(MINE).find((path) => pathname.endsWith(path));
    if (ask.method() !== 'GET') return route.abort();
    if (pathname === '/account/plans') { const res = await route.fetch(); return route.fulfill({ response: res, json: { ...await res.json(), signedIn: true } }); }
    if (which === 'now' && mine) { swapped++; return route.fulfill({ contentType: MINE[mine], body: readFileSync(new URL(`..${mine}`, import.meta.url), 'utf8') }); }
    return route.continue(); });
  await page.goto(`${site}/plans`); await page.waitForTimeout(1800); await page.locator('[data-choose]:visible').first().click(); await page.locator('.till-key').waitFor({ state: 'visible' }); await page.waitForTimeout(1200);
  const at = await page.evaluate(() => { for (const el of document.querySelectorAll('body *')) if (['fixed', 'sticky'].includes(getComputedStyle(el).position)) el.style.position = 'static'; const c = document.querySelector('.till-key').getBoundingClientRect(), d = document.querySelector('#till-days').getBoundingClientRect(), p = [...document.querySelectorAll('#till-facts p')].at(-1), rows = []; for (const n of p.childNodes) { const r = document.createRange(); r.selectNodeContents(n); rows.push([n.textContent.slice(-16), Math.round(r.getBoundingClientRect().right)]); } return { left: Math.round(c.left), right: Math.round(c.right), days: Math.round(d.right), page: document.documentElement.clientWidth, text: p.innerText.replace(/\s+/g, ' '), rows }; });
  const fits = at.right <= at.page - 4 && at.rows.every(([, right]) => right <= at.right); say(which === 'before' || (fits && swapped === 2 && !faults.length), `${which} ${name}: ${fits ? 'fits' : 'does NOT fit'} ${JSON.stringify(at)} swapped ${swapped} ${faults.join(' / ')}`);
  await page.locator('.till-key').screenshot({ path: `${out}/${which}-${name}.jpg`, type: 'jpeg', quality: 70 }); await context.close();
}
const ALL = [['small-biggest', chrome, 360, BIG], ['smaller-biggest', safari, 320, BIG], ['iphone', safari, 390, {}], ['small', chrome, 320, {}], ['laptop', chrome, 1280, {}], ['laptop-biggest', chrome, 1280, BIG]];
for (const which of ['before', 'now']) await Promise.all(ALL.map(([name, ...how]) => look(which, name, ...how).catch((f) => say(false, `${which} ${name}: ${f.message.split('\n')[0]}`))));
await chrome.close(); await safari.close(); console.log(`${wrong} wrong`); process.exit(0);
