// The prices page three ways, first screen and whole, phone and laptop. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 320: [320, 640, 2], 390: [390, 844, 2], '390-big': [390, 844, 2, '3'], 820: [820, 1180, 1], 1366: [1366, 650, 1], 1920: [1920, 1080, 1] };
const WAYS = {
  today: () => {},
  beside: () => {
    const row = document.querySelector('#plans-list > .for-out'), more = document.querySelector('[data-plan=big] small, [data-plan=big] .plan-more, [data-plan=big] .you-small');
    const free = [...row.querySelectorAll('*')].find((e) => !e.children.length && e.textContent.trim() === 'Free'), like = [...document.querySelectorAll('[data-plan=big] *')].find((e) => !e.children.length && /^Your name and logo/.test(e.textContent.trim()));
    const note = like ? like.cloneNode(false) : document.createElement('span'); note.textContent = 'No card needed.'; (like ? free.closest(like.parentElement.tagName.toLowerCase()) ?? free.parentElement : free.parentElement).append(note);
  },
  first: () => {
    const row = document.querySelector('#plans-list > .for-out'), list = row.parentElement, band = document.createElement('section');
    band.className = 'try-first'; band.innerHTML = '<h2>2 free a month</h2><p>No card needed.</p>'; const key = row.querySelector('a'); key.classList.replace('btn-paper', 'btn-gold'); band.append(key); row.remove();
    const more = document.createElement('h2'); more.className = 'try-more'; more.textContent = 'Want more?'; list.before(band, more);
    const s = new CSSStyleSheet(); s.replaceSync(`.try-first { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 0 1rem; margin: calc(var(--u) * 2); padding: 0.9rem 1.1rem; background: var(--night); color: var(--cream); box-shadow: 0 0 0 var(--u) var(--frame), 0 0 0 calc(var(--u) * 2) var(--deep), calc(var(--u) * 4) calc(var(--u) * 4) 0 calc(var(--u) * 1) var(--shade, rgb(0 0 0 / 15%)); }
      .try-first h2 { margin: 0; max-width: none; white-space: nowrap; font-size: 1.375rem; line-height: 1.15; letter-spacing: -0.01em; } .try-first p { margin: 0; font-size: 1.125rem; } .try-first .btn { grid-column: 2; grid-row: 1 / 3; } html[data-size='3'] .try-first { grid-template-columns: minmax(0, 1fr); gap: 0.6rem; } html[data-size='3'] .try-first .btn { grid-area: auto; } .try-more { margin: 1.4rem 0 0.5rem; font-size: 1.375rem; line-height: 1.2; }`); document.adoptedStyleSheets.push(s);
  }
};
for (const [size, [width, height, scale, big]] of Object.entries(SIZES)) await Promise.all(Object.entries(WAYS).map(async ([way, how]) => {
  const context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((size) => { localStorage.setItem('pixelreel-count', 'off'); if (size) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size })); }, big);
  const page = await context.newPage(), dir = `${out}/${way}-${size}`; mkdirSync(dir, { recursive: true });
  try { await page.goto(`${site}/plans`); await page.evaluate(() => document.fonts.ready); await wait(900); await page.evaluate(how); await wait(400); } catch (err) { console.log(`STUCK ${way} ${size}: ${err.message.slice(0, 200)}`); }
  await page.screenshot({ path: `${dir}/page.png` }); writeFileSync(`${dir}/page.json`, JSON.stringify({ ...await page.evaluate(find), scale, from: 'prices' }, null, 1)); await page.screenshot({ path: `${dir}/whole.png`, fullPage: true });
  console.log(`${way} ${size}: ${await page.evaluate(() => `${document.querySelector('#plans-pick').innerText.replace(/\s+/g, ' ').slice(0, 260)} ${document.documentElement.scrollWidth > innerWidth ? 'WIDER' : ''}`)}`); await context.close();
}));
await browser.close();
