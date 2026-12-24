// The prices three ways: today's, a picture for each film on its own line, and one real film. First screen and whole. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port, only] = process.argv.slice(2), find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 320: [320, 640, 2], 390: [390, 844, 2], '390-big': [390, 844, 2, '3'], 820: [820, 1180, 1], 1366: [1366, 650, 1], 1920: [1920, 1080, 1], '390-night': [390, 844, 2, null, 'night'], '1366-big': [1366, 650, 1, '3'], 1280: [1280, 800, 1] };
const film = () => { const wall = document.getElementById('plans-wall'); wall.innerHTML = '<a href="/examples" style="display:block;color:inherit;text-decoration:none"><img src="/site/art/press-a-volcano.png" alt="" style="display:block;width:556px;max-width:100%;height:auto;image-rendering:pixelated"><p style="margin:0.6rem 0 0">Why does a volcano erupt?</p></a>'; };
const WAYS = { today: [0], rows: [10], film: [0, film] };
const jobs = Object.keys(SIZES).filter((size) => !only || only.split(',').includes(size)).flatMap((size) => Object.keys(WAYS).filter((way) => way !== 'film' || ['390', '1366'].includes(size)).map((way) => [size, way]));
await Promise.all(Array.from({ length: 6 }, async () => { for (let job; (job = jobs.shift());) {
  const [size, way] = job, [width, height, scale, big, paper] = SIZES[size], [add, how] = WAYS[way], site = `http://localhost:${Number(port) + add}`, context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(([size, paper]) => { localStorage.setItem('pixelreel-count', 'off'); if (size || paper) localStorage.setItem('pixelreel-comfort', JSON.stringify({ ...(size ? { size } : {}), ...(paper ? { paper } : {}) })); }, [big, paper]);
  const page = await context.newPage(), dir = `${out}/${way}-${size}`; mkdirSync(dir, { recursive: true });
  try {
    await page.goto(`${site}/plans`); await page.evaluate(() => document.fonts.ready); await wait(900); if (how) { await page.evaluate(how); await wait(600); }
    await page.screenshot({ path: `${dir}/page.png` }); writeFileSync(`${dir}/page.json`, JSON.stringify({ ...await page.evaluate(find), scale, from: 'prices' }, null, 1)); await page.screenshot({ path: `${dir}/whole.png`, fullPage: true });
    const keys = await page.evaluate(() => [...document.querySelectorAll('#plans-pick a.btn, #plans-pick button.btn')].filter((k) => k.checkVisibility()).map((k) => { const r = k.getBoundingClientRect(); return `${k.innerText.trim()} ${Math.round(r.width)}x${Math.round(r.height)} at ${Math.round(r.y)}`; }).join(', '));
    const wide = await page.evaluate(() => (document.documentElement.scrollWidth > innerWidth ? 'WIDER' : 'fits'));
    if (way === 'rows' && ['390', '1366'].includes(size)) { await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `free-${size}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForFunction(() => document.documentElement.dataset.account === 'in'); await wait(1000); await page.screenshot({ path: `${dir}/in.png` }); }
    console.log(`${way} ${size}: ${wide} | ${keys}`);
  } catch (err) { console.log(`STUCK ${way} ${size}: ${err.message.slice(0, 200)}`); }
  await context.close();
} }));
await browser.close();
