// The front page on a phone, three ways: the things to try as they are (a); today's question a row among them (b); and today's question to be guessed there and then, in the place of two of them (c)
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`FIRSTASK ${what}: ${String(o).replace(/\s*\n\s*/g, ' // ').slice(0, 900)}`), c = await chromium.launch(), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const WAYS = { a: () => {}, b: () => { const s = document.createElement('style'), row = document.querySelector('#make .mynotes-try-list > li:nth-child(1) > button'), board = document.querySelector('.today-now');
    s.textContent = '#make .today-row .film { display: grid; place-items: center; background: #dff1f4; overflow: hidden; } #make .today-row .film svg { height: 57px; width: auto; } #make .today-row b { display: block; font-size: 0.875rem; color: var(--box-ink); }'; document.head.append(s);
    const pic = document.createElement('span'); pic.className = 'film'; pic.append(board.querySelector('.today-about svg').cloneNode(true)); const words = document.createElement('span'); words.innerHTML = '<b>Today\'s question</b>'; words.append(board.querySelector('#today-asks').textContent); row.classList.add('today-row'); row.replaceChildren(pic, words); },
  c: () => { const s = document.createElement('style'), list = document.querySelector('#make .mynotes-try-list'), board = document.querySelector('.today-now'), li = document.createElement('li');
    s.textContent = `#make .today-here { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; padding: 10px 10px 12px; background: var(--box-chip); color: var(--box-ink); box-shadow: inset 0 0 0 2px var(--box-chip-line); }
      #make .today-here > p { grid-column: 1 / -1; margin: 0 0 2px; max-width: none; font-size: 1.0625rem; line-height: 1.25; } #make .today-here > p b { display: block; font-size: 0.875rem; }
      #make .today-here button { display: grid; justify-items: center; align-content: end; gap: 4px; min-height: 5.25rem; padding: 6px 4px; border: 0; font: inherit; font-weight: 700; font-size: 1rem; color: #141b2d; background: #fffcf2; box-shadow: 0 0 0 2px #141b2d, 0 4px 0 2px #141b2d; }
      #make .today-here svg { height: 44px; width: auto; }`; document.head.append(s);
    li.className = 'today-here'; const p = document.createElement('p'); p.innerHTML = '<b>Today\'s question. Which one did it?</b>'; p.append(board.querySelector('#today-asks').textContent); li.append(p);
    for (const who of board.querySelectorAll('.today-who')) { const key = document.createElement('button'); key.type = 'button'; key.append(who.querySelector('svg').cloneNode(true), who.querySelector('span').textContent); li.append(key); }
    for (const old of [...list.children]) old.style.display = 'none'; li.style.gridArea = '1 / 1 / 3 / 2'; list.prepend(li); } };
for (const [w, h] of [[390, 664], [412, 780], [360, 640]]) for (const [way, change] of Object.entries(WAYS)) {
  const context = await c.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block', bypassCSP: true });
  await context.route(/google|doubleclick/, (r) => r.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); page.on('pageerror', (e) => say('page error', e.message)); await page.goto('/', { waitUntil: 'load' }); await wait(1200); await page.evaluate(change).catch((e) => say('change', e.message)); await wait(900);
  say(`${way} ${w}x${h}`, await page.evaluate(() => { const at = (q) => { const el = [...document.querySelectorAll(q)].find((e) => e.checkVisibility()); if (!el) return 'none'; const b = el.getBoundingClientRect(); return `${Math.round(b.top)}-${Math.round(b.bottom)}`; }; return `lines ${at('#make .promises')} | letter ${at('#make .mynotes-try > :not(.mynotes-try-head):not(ul)')} | list ${at('#make .mynotes-try-list')} | today ${at('.today-row, .today-here')} | board ${at('.today-now')} | sideways ${document.documentElement.scrollWidth - innerWidth}`; }));
  await page.screenshot({ path: `${out}/${way}-${w}x${h}.jpg`, type: 'jpeg', quality: 70, scale: 'css' });
  if (h !== 640) { await page.evaluate(() => scrollBy(0, 250)); await wait(300); await page.screenshot({ path: `${out}/${way}-${w}x${h}-down.jpg`, type: 'jpeg', quality: 70, scale: 'css' }); }
  await context.close();
}
await c.close(); process.exit(0);
