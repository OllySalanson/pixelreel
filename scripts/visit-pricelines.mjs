// The front page on a phone, three ways: the price and sign-up lines over the things to try (today), under them, and in two short words over them with the rest under
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`LINES ${what}: ${String(o).replace(/\s*\n\s*/g, ' // ').slice(0, 900)}`), c = await chromium.launch(), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const WAYS = { a: () => {}, b: () => { const s = document.createElement('style'); s.textContent = '#make#make#make .promises { order: 3 !important; margin-top: 0.35rem; }'; document.head.append(s); },
  c: () => { const s = document.createElement('style'), list = document.querySelector('#make .promises'), [gift, person] = list.children; s.textContent = '#make#make#make .promises { flex-wrap: nowrap; gap: 1.5rem; } #make .more-line { order: 3; margin: 0.35rem 0 0; font-size: 1.125rem; font-weight: 700; color: var(--box-ink); }'; document.head.append(s);
    const more = /or (\d+) for (\S+)/.exec(gift.textContent); gift.querySelector('span').textContent = gift.textContent.trim().split(',')[0]; person.querySelector('span').textContent = 'No card'; const p = Object.assign(document.createElement('p'), { className: 'more-line', textContent: `Want more? ${more[1]} for ${more[2]} a month.` }); list.after(p); } };
for (const [w, h] of [[390, 664], [360, 640], [320, 568], [390, 1000]]) for (const [way, change] of Object.entries(WAYS)) {
  const context = await c.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block', bypassCSP: true });
  await context.route(/google|doubleclick/, (r) => r.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); page.on('pageerror', (e) => say('page error', e.message)); await page.goto('/', { waitUntil: 'load' }); await wait(1200); await page.evaluate(change); await wait(900);
  say(`${way} ${w}x${h}`, await page.evaluate(() => { const at = (q) => { const el = [...document.querySelectorAll(q)].find((e) => e.checkVisibility()); if (!el) return 'none'; const b = el.getBoundingClientRect(); return `${Math.round(b.top)}-${Math.round(b.bottom)}`; }; return `box ${at('.mynotes-add')} | what it is ${at('.mynotes-get')} | lines ${at('#make .promises')} | tries ${at('#make .mynotes-try')} | more ${at('.more-line')} | sideways ${document.documentElement.scrollWidth - innerWidth}`; }));
  await page.screenshot({ path: `${out}/${way}-${w}x${h}.png` }); await context.close();
}
await c.close(); process.exit(0);
