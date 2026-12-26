// Numbers only: at many sizes, is something asked on the wall, whose head is its tail nearest, and are the keys on the first screen.
import { createRequire } from 'node:module';
const [site, engine = 'chromium'] = process.argv.slice(2);
let play; try { play = await import('playwright'); } catch { play = createRequire('/work/visit.mjs')('playwright'); }
const browser = await (play[engine] ?? play.default[engine]).launch(), tag = process.env.TAG ?? engine, rest = (ms) => new Promise((ok) => setTimeout(ok, ms));
const SIZES = [[320, 568], [360, 560], [360, 640], [375, 553], [375, 667], [390, 664], [390, 844], [393, 700], [412, 732], [430, 740], [540, 720], [600, 900], [768, 1024], [820, 1180], [844, 390], [1024, 768], [1180, 820], [1280, 640], [1440, 800], [1920, 960]];
const one = async ([w, h], easy) => {
  const context = await browser.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London' }), page = await context.newPage();
  try {
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off')); await page.goto(`${site}/plans`); await rest(2500);
    if (easy) { await page.evaluate(() => { const b = [...document.querySelectorAll('button, a')].find((el) => /Easier reading/i.test(el.textContent)); b?.click(); }); await rest(700); }
    const f = await page.evaluate(() => { const b = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, asks = document.querySelector('.sofa-asks'), keys = [...document.querySelectorAll('.seat .btn')].filter((el) => el.offsetWidth).map(b), seats = [...document.querySelectorAll('.seats [data-seat]')].filter((el) => el.offsetWidth).map((el) => [el.dataset.seat, Math.round(el.getBoundingClientRect().left + el.offsetWidth / 2)]);
      return { sideways: document.documentElement.scrollWidth - innerWidth, asks: asks.hidden ? 'NOTHING' : b(asks), words: asks.hidden ? '' : asks.textContent.trim(), keysBottom: Math.max(...keys.map((k) => k[3])), prices: [...document.querySelectorAll('.seat')].filter((el) => el.offsetWidth).map((el) => Math.round(el.getBoundingClientRect().top)), seats }; });
    console.log(tag, `${w}x${h}${easy ? ' easier' : ''}`, f.asks === 'NOTHING' ? 'NOTHING ASKED' : `asks ${f.asks} "${f.words}"`, `| seats ${f.seats.map((s) => s.join(' ')).join(', ')} | keys end ${f.keysBottom} of ${h}${f.keysBottom > h ? ' BELOW' : ''} | sideways ${f.sideways}`);
  } catch (e) { console.log(tag, `${w}x${h}`, 'STOPPED', e.message.split('\n')[0]); }
  await context.close();
};
const jobs = [...SIZES.map((s) => [s, false]), ...SIZES.slice(0, 12).map((s) => [s, true])]; let at = 0;
await Promise.all([1, 2, 3].map(async () => { while (at < jobs.length) await one(...jobs[at++]); }));
await browser.close();
