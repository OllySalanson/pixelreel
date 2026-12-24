// Moving up a plan in Safari's engine, with everything it says and asks. A visit, never merged.
import { mkdirSync } from 'node:fs';
import * as engines from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); }); mkdirSync(out, { recursive: true });
const jobs = [['webkit', 390, 664, 'click photo'], ['webkit', 390, 664, 'click nowait'], ['webkit', 390, 664, 'click photo nowait'], ['webkit', 390, 664, 'click'], ['webkit', 390, 664, 'click photo nowait '], ['webkit', 390, 664, 'click nowait ']];
await Promise.all([jobs.slice(0, 3), jobs.slice(3)].map(async (mine, half) => { for (const [i, [engine, width, height, how]] of mine.entries()) {
  const phone = width < 500, browser = await engines[engine].launch(), context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, ...(phone ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' }), said = [];
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(); page.setDefaultTimeout(9_000); page.on('pageerror', (err) => said.push(`THREW ${err.message.slice(0, 160)}`)); page.on('response', (res) => { if (/\/account\/plan/.test(res.url())) said.push(`${new URL(res.url()).pathname} ${res.status()}`); });
  const state = async (when) => said.push(`${when}: ${await page.evaluate(() => { const sure = document.getElementById('till-sure'), go = document.getElementById('till-go'); return sure ? `tick ${sure.checked ? 'on' : 'off'}${sure.disabled ? ' disabled' : ''}, Pay ${go.disabled ? 'disabled' : go.getAttribute('aria-disabled') ?? 'live'} "${go.innerText}", says "${document.getElementById('till-pay-says')?.innerText}", at ${Math.round(scrollY)}, keyboard ${document.activeElement?.id || document.activeElement?.tagName}` : location.href; })}`);
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `up${half}${i}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400);
    await page.click('[data-plan=small] [data-choose]'); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(400);
    await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await wait(300); await page.click('#till-plans'); await page.waitForSelector('[data-plan=big] [data-choose]:visible'); await page.click('[data-plan=big] [data-choose]'); await page.waitForFunction(() => !document.querySelector('#till-sure').disabled); await state('shown'); await wait(500); if (how.includes('photo')) await page.screenshot({ path: `${out}/before-${how.replaceAll(' ', '-')}.png` });
    const press = (sel) => (how === 'tap' ? page.tap(sel) : how.startsWith('click') ? page.click(sel) : page.focus(sel).then(() => page.keyboard.press(sel === '#till-go' ? 'Enter' : 'Space')));
    await press(how === 'keys' ? '#till-sure' : '#till-move'); if (!how.includes('nowait')) { await wait(300); await state('ticked'); }
    await press('#till-go'); await wait(300); await state('paid'); await wait(2500); await state('after'); await page.screenshot({ path: `${out}/${engine}-${width}x${height}-${how}-after.png` });
  } catch (err) { said.push(`STUCK ${err.message.split('\n')[0].slice(0, 160)} at ${page.url()}`); }
  console.log(`${engine} ${width}x${height} ${how}: ${said.join(' || ')}`); await browser.close();
} }));
