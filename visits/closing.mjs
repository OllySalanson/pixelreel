// Closing an account, three ways, for somebody who pays and somebody who has stopped. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port, which = 'today,box,lists'] = process.argv.slice(2), site = `http://localhost:${port}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 390: [390, 844, 2], 1366: [1366, 650, 1], 320: [320, 640, 2], '390-big': [390, 844, 2, '3'], 820: [820, 1180, 1], '390-night': [390, 844, 2, null, 'night'], 1920: [1920, 1080, 1] };
const draw = ([how, stopped]) => {
  const $ = (id) => document.getElementById(id), row = $('you-in-line'), said = $('you-says').textContent, email = $('you-email').textContent, money = /Want your money back\?.*?\.(?=\n|$)/s.exec(said)?.[0] ?? '';
  const box = document.createElement('div'); box.style.cssText = 'grid-column:1/-1;display:grid;gap:0.75rem;padding:1.1rem 1.25rem 1.25rem;margin:var(--u);background:var(--card);color:var(--ink);box-shadow:0 calc(var(--u) * -1) 0 0 var(--line),0 var(--u) 0 0 var(--line),calc(var(--u) * -1) 0 0 0 var(--line),var(--u) 0 0 0 var(--line)';
  const p = (words) => `<p style="color:var(--ink)">${words}</p>`, keys = row.querySelector('.you-ends');
  const list = (head, all) => `<div><h3 style="margin:0 0 0.2rem;font-size:1.125rem">${head}</h3><ul style="margin:0;padding:0;list-style:none;font-size:1.125rem;line-height:1.5">${all.map((one) => `<li>${one}</li>`).join('')}</ul></div>`;
  box.innerHTML = `<h2>Close your account?</h2><p>${email}</p>${how === 'box'
    ? `${p(stopped ? 'It ends the month you paid for.' : 'It stops what you pay, and ends the month you paid for.')}${p(money)}${p('Your email address goes, and the list of your reels.')}${p('The reels on this device stay on it.')}`
    : `<div style="display:flex;flex-wrap:wrap;gap:0.75rem 3rem">${list('What goes', [stopped ? 'The month you paid for' : 'Your plan, and the month you paid for', 'Your email address', 'The list of your reels'])}${list('What stays', ['The reels on this device'])}</div>${p(money)}`}`;
  keys.style.cssText = 'display:flex;flex-wrap:wrap;gap:0.5rem;margin-top:0.25rem'; box.append(keys); row.replaceChildren(box); row.scrollIntoView({ block: 'nearest' });
};
const jobs = Object.keys(SIZES).flatMap((size) => which.split(',').flatMap((way) => ['pays', 'stopped'].map((who) => [size, way, who]))).filter(([size, way]) => ['390', '1366'].includes(size) || way !== 'today');
let people = 0;
await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = jobs.shift());) {
  const [size, way, who] = job, [width, height, scale, big, paper] = SIZES[size], context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(([size, paper]) => { localStorage.setItem('pixelreel-count', 'off'); if (size || paper) localStorage.setItem('pixelreel-comfort', JSON.stringify({ ...(size ? { size } : {}), ...(paper ? { paper } : {}) })); }, [big, paper]);
  await context.route('**/turnstile/v0/api.js*', (route) => route.fulfill({ contentType: 'text/javascript', body: `let o; window.turnstile = { render: (at, how) => { o = how; return 'one'; }, reset() {}, remove() {}, execute: () => setTimeout(() => o.callback('XXXX.DUMMY.TOKEN.XXXX'), 50) };` }));
  const page = await context.newPage(), dir = `${out}/${way}-${who}-${size}`; mkdirSync(dir, { recursive: true }); page.setDefaultTimeout(12_000); page.on('pageerror', (err) => console.log(`THREW ${dir}: ${err.message.slice(0, 160)}`));
  try {
    await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: `sam${++people}@example.org`, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(500);
    await page.click('[data-plan=small] [data-choose]'); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => /^\/(#.*)?$/.test(location.pathname + location.hash) && document.readyState !== 'loading'); await wait(600);
    await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await wait(300);
    if (who === 'stopped') { await page.click('#till-stop'); await page.waitForSelector('#till-keep:not([hidden])'); await wait(300); }
    await page.evaluate(() => { document.getElementById('you-email').textContent = 'sam@example.org'; });
    await page.click('#you-close'); await wait(500); if (way === 'built') await page.evaluate(() => { document.querySelector('[data-you-email]').textContent = 'sam@example.org'; }); else if (way !== 'today') await page.evaluate(draw, [way, who === 'stopped']); await wait(400);
    await page.screenshot({ path: `${dir}/page.png` }); writeFileSync(`${dir}/page.json`, JSON.stringify({ ...await page.evaluate(find), scale, from: 'closing' }, null, 1));
    const seen = await page.evaluate(() => { const on = (document.getElementById('you-yes') ?? document.getElementById('you-close')).getBoundingClientRect(); return `${Math.round(on.y)} to ${Math.round(on.bottom)} of ${innerHeight}, ${document.documentElement.scrollWidth > innerWidth ? 'WIDER' : 'fits'}, keyboard on ${document.activeElement?.id || document.activeElement?.tagName}`; });
    let then = '';
    if (way === 'built') { await page.keyboard.press('Tab'); const first = await page.evaluate(() => document.activeElement.innerText); await page.click('#you-keep'); await wait(200); const kept = await page.evaluate(() => `${document.activeElement?.id} ${document.getElementById('you-closing').hidden ? 'gone' : 'STILL THERE'}`);
      await page.click('#you-close'); await wait(900); await page.click('#you-yes'); await page.waitForFunction(() => document.getElementById('you-out-says')?.innerText); then = `, Tab goes to "${first}", Keep it: ${kept}, then Yes: "${await page.locator('#you-out-says').innerText()}"`; await page.screenshot({ path: `${dir}/after.png` }); }
    console.log(`${way} ${who} ${size}: key ${seen}${then}`);
  } catch (err) { console.log(`STUCK ${way} ${who} ${size}: ${err.message.split('\n')[0].slice(0, 120)} | at ${page.url().slice(0, 120)} | ${(await page.locator('main, body').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200)} | till: ${await page.locator('#till-pay-says').innerText().catch(() => '')}`); await page.screenshot({ path: `${dir}/stuck.png` }).catch(() => {}); }
  await context.close();
} }));
await browser.close();
