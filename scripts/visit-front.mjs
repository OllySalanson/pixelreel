// A visit (scripts/visit.mjs, --stand or --page=): the front page on small phones, screen by screen: what is on the first one, whether anything runs off its side,
// is cut short or lies under another, and what each thing to try opens on.
/* global document, innerWidth, innerHeight, getComputedStyle, scrollTo, CSS */
import { chromium, webkit } from 'playwright';
import { keeps } from './once.mjs';

const [address, out] = process.argv.slice(2), base = new URL(address).origin, wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const PHONES = { tiny: [chromium, 320, 568], small: [chromium, 360, 640], se: [webkit, 375, 667], tall: [webkit, 390, 844], big: [chromium, 360, 640, true] };
const look = () => {
  const shown = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[aria-hidden="true"], .sr-only, dialog:not([open])'), name = (e) => `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${e.classList[0] ? `.${CSS.escape(e.classList[0])}` : ''} "${(e.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 40)}"`;
  const found = [], keys = [...document.querySelectorAll('a, button, textarea, summary')].filter(shown);
  for (const e of document.querySelectorAll('main *, header *')) {
    if (!shown(e) || e.closest('svg, canvas, .sky')) continue;
    const b = e.getBoundingClientRect();
    if (b.width && (b.right > innerWidth + 1 || b.left < -1) && !e.closest('[class*="cloud"], [class*="peek"]')) found.push(`off the side: ${name(e)} ${Math.round(b.left)} to ${Math.round(b.right)}`);
    if (e.childElementCount === 0 && e.scrollWidth > e.clientWidth + 1 && ['hidden', 'clip'].includes(getComputedStyle(e).overflowX) && e.clientWidth > 2) found.push(`cut short: ${name(e)}`);
  }
  for (const e of keys) { const b = e.getBoundingClientRect(); if (b.top < 0 || b.bottom > innerHeight || !b.width) continue; const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); if (top && !e.contains(top) && !top.contains(e)) found.push(`under another: ${name(e)} is under ${name(top)}`); }
  const first = keys.filter((e) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }).map((e) => (e.innerText || e.getAttribute('aria-label') || e.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 34));
  return { found: [...new Set(found)].slice(0, 6), first, wide: document.documentElement.scrollWidth - innerWidth, high: document.documentElement.scrollHeight };
};
await Promise.all(Object.entries(PHONES).map(async ([phone, [kind, width, height, large]]) => {
  const browser = keeps(await kind.launch()), say = (line) => console.log(`FRONT ${phone}: ${line}`);
  try {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' });
    await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
    await context.addInitScript((most) => { localStorage.setItem('pixelreel-count', 'off'); if (most) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: '3', space: '3' })); }, large);
    const page = await context.newPage(); page.on('pageerror', (fault) => say(`FAULT ${fault.name} ${fault.message.slice(0, 160)}`));
    for (const path of ['/', '/plans']) {
      const at = path === '/' ? 'home' : 'plans'; await page.goto(`${base}${path}`, { waitUntil: 'load' }); await wait(2200);
      const { found, first, wide, high } = await page.evaluate(look); say(`${at}: first screen: ${first.join(' | ')}${wide > 0 ? ` || ${wide} TOO WIDE` : ''}`); for (const one of found) say(`${at}: ${one}`);
      for (let i = 0; i * (height - 70) < Math.min(high, height * 4); i += 1) { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), i * (height - 70)); await wait(500); await page.screenshot({ path: `${out}/${phone}-${at}-${i + 1}.png` }); }
    }
  } catch (err) { say(`STOPPED ${err.message.slice(0, 200).replace(/\n/g, ' ')}`); }
  await browser.close();
}));
