// A reel over the page on a laptop, three ways: as it is, its words beside its picture, and all that is not the reel made small
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`THEATRE ${what}: ${String(o).replace(/\s*\n\s*/g, ' // ').slice(0, 500)}`), c = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const WAYS = { a: '', b: `/* And on a laptop its words and buttons go beside its picture, as they do on a reel's own page there (data-short): one part under another, the picture was 496 pixels across a
   screen of 1366, and the way to make one was under the foot of it. The picture is as tall as leaves its name over it and the foot under it (--around), and no wider than on a
   bigger screen. (.theatre twice, to have the last word over what the end of a reel says of its columns) */
@media (min-width: 70rem) and (max-height: 60rem), (min-width: 62rem) and (max-height: 46rem) {
  .theatre { --around: 14.25rem; --beside: 22rem; width: min(100vw - 1.5rem, min(60rem, (100dvh - var(--around)) * 16 / 9) + var(--beside) + 3.5rem); }
  html .theatre.theatre .reel:not(.is-full) { display: grid; grid-template-columns: minmax(0, 1fr) var(--beside); grid-template-rows: auto minmax(0, 1fr) auto; }
  html .theatre.theatre .reel:not(.is-full) > .reel-screen { display: grid; align-content: center; grid-area: 1 / 1 / 3 / 2; background: var(--night); }
  html .theatre.theatre .reel:not(.is-full) > .reel-seek { grid-area: 3 / 1; }
  html .theatre.theatre .reel:not(.is-full) > :is(.reel-cap, .reel-keys, .reel-turn) { grid-column: 2; border-left: var(--u) solid var(--frame); }
  html .theatre.theatre .reel:not(.is-full) > .reel-cap { grid-row: 1; }
  html .theatre.theatre .reel:not(.is-full) > :is(.reel-keys, .reel-turn) { grid-row: 2 / 4; align-content: end; }
  html .theatre.theatre .reel.is-sorry:not(.is-full) > .reel-cap { grid-row: 1 / 4; }   /* with nothing to play there are no buttons */
  /* and there is room there for words that can be read from further back, and for the way to one's own (all of the first four readers of it asked for both) */
  html .theatre.theatre .reel:not(.is-full, .all-words) .reel-words { font-size: max(1.375rem, 28px); line-height: 1.35; }
  html .theatre.theatre .reel:not(.is-full) > .reel-turn > :is(button, .btn) { flex: 1 0 100%; }
  html .theatre.theatre .reel:not(.is-full) > .reel-turn > .btn { min-height: 4rem; font-size: max(1.125rem, 22px); }
}
`,
 c: `@media (min-width: 62rem) and (max-height: 60rem) and (orientation: landscape) {
  .theatre#theatre { width: min(100vw - 1.5rem, 62rem, max(34rem, (100dvh - 22rem) * 16 / 9)); }
  .theatre .theatre-kicker, .theatre #theatre-own { display: none; } .theatre .theatre-in { padding: 0.4rem 0.75rem 0.6rem; } .theatre .theatre-head { align-items: center; margin-bottom: 0.3rem; } .theatre .theatre-head h2 { margin: 0; font-size: 1.25rem; }
  .theatre .theatre-close { min-height: 2.25rem; padding-block: 0.1rem; } .theatre .reel-cap { padding-block: 0.4rem 0.2rem; } .theatre .reel-keys { padding-block: 0.3rem 0.5rem; } .theatre .theatre-foot { justify-content: center; margin-top: 0.4rem; } }` };
const LOOKS = { plain: null, big: { size: '3', space: '3', font: 'opendyslexic' } };
for (const [w, h] of [[1366, 650], [1280, 800], [1440, 900], [1024, 600]]) for (const [look, kept] of Object.entries(LOOKS)) for (const [way, css] of Object.entries(WAYS)) {
  if (look === 'big' && (w !== 1366 || way === 'c')) continue;
  const context = await c.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block', bypassCSP: true }); await context.route(/google|doubleclick/, (r) => r.abort());
  await context.addInitScript((look) => { localStorage.setItem('pixelreel-count', 'off'); if (look) localStorage.setItem('pixelreel-comfort', JSON.stringify(look)); }, kept);
  const page = await context.newPage(); page.on('pageerror', (e) => say('page error', e.message)); await page.goto('/privacy', { waitUntil: 'load' }); await wait(500); if (css) await page.addStyleTag({ content: css });
  const key = page.locator('button[data-reel]:visible, a[data-reel]:visible').first(); await key.evaluate((el) => { el.dataset.reel = 'volcano'; }); await key.click(); await wait(14500);
  const told = () => page.evaluate(() => { const t = document.querySelector('.theatre'), b = (q) => { const e = [...t.querySelectorAll(q)].find((x) => x.offsetWidth); if (!e) return 'none'; const r = e.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.left)},${Math.round(r.top)}`; }, words = [...t.querySelectorAll('.reel-words > p.on')][0];
    return `scrolls ${t.scrollHeight - t.clientHeight} | theatre ${Math.round(t.getBoundingClientRect().width)}x${Math.round(t.getBoundingClientRect().height)} | picture ${b('.reel-screen canvas')} | keys ${b('.reel-keys')} | words "${words?.innerText}" ${b('.reel-words')} | foot ${b('.theatre-foot')}`; });
  const at = `${way}-${look}-${w}x${h}`; say(at, await told()); if (['1366x650', '1280x800'].includes(`${w}x${h}`)) await page.screenshot({ path: `${out}/${at}.jpg`, type: 'jpeg', quality: 66, scale: 'css' });
  if (look === 'plain' && w !== 1024) { await page.evaluate(() => { const range = document.querySelector('.theatre .reel-seek input, .theatre [role="slider"]'); range?.focus(); }); await page.keyboard.press('End'); await wait(9000); say(`${at} at its end`, await told()); if ([1366, 1280].includes(w)) await page.screenshot({ path: `${out}/${at}-end.jpg`, type: 'jpeg', quality: 66, scale: 'css' }); }
  await context.close();
}
await c.close(); process.exit(0);
