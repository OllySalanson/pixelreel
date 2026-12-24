// Signing in to buy, three ways: today's, the price said, and what they chose carried with them. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
const [out, port] = process.argv.slice(2), site = `http://localhost:${port}`, find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const browser = await chromium.launch(), SIZES = { 390: [390, 844, 2], 1366: [1366, 650, 1], 320: [320, 640, 2], '390-big': [390, 844, 2, '3'], 820: [820, 1180, 1], '390-night': [390, 844, 2, null, 'night'], '1366-big': [1366, 650, 1, '3'] };
const draw = ([way, n, price]) => {
  const says = document.getElementById('account-says'), foot = [...document.querySelectorAll('#account p')].find((p) => p.checkVisibility() && /No password, and no card/.test(p.textContent));
  if (foot) for (const node of foot.childNodes) if (node.nodeType === 3) node.data = node.data.replace('No password, and no card.', 'No password.');
  if (way === 'words') { says.textContent = `Sign in first. Then it is ${n} new films a month, for ${price} a month. We call them reels. Nothing is paid yet.`; return; }
  const across = 20, long = (k) => k * 28 - 4, rows = Math.ceil(n / across), art = '/site/art/plan-wall.png', ticket = document.createElement('div');
  ticket.style.cssText = 'display:grid;gap:.5rem;margin:var(--u) var(--u) .25rem;padding:.8rem 1rem .9rem;background:var(--night);color:var(--cream);box-shadow:0 0 0 var(--u) var(--frame),0 0 0 calc(var(--u)*2) var(--deep)'; ticket.style.margin = 'calc(var(--u)*2)';
  ticket.innerHTML = `<p style="margin:0;font-weight:800;font-size:1.25rem;line-height:1.3;color:inherit">${n} new films a month, ${price}</p><svg viewBox="0 0 ${long(across)} ${rows * 26 - 4}" width="278" style="display:block;max-width:100%;height:auto;image-rendering:pixelated">${Array.from({ length: rows }, (_, r) => `<svg y="${r * 26}" width="${long(across)}" height="22" viewBox="0 ${r * 26} ${long(across)} 22"><image href="${art}" width="556" height="256"/></svg>`).join('')}</svg><p style="margin:0;color:inherit;font-size:1.125rem;line-height:1.4">Sign in first. Nothing is paid yet.</p>`;
  says.replaceWith(ticket);
};
const jobs = Object.keys(SIZES).flatMap((size) => ['today', 'words', 'ticket'].flatMap((way) => (size === '390' || size === '1366' ? ['small', 'big'] : ['big']).map((who) => [size, way, who]))).filter(([size, way]) => ['390', '1366'].includes(size) || way !== 'today');
await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = jobs.shift());) {
  const [size, way, who] = job, [width, height, scale, big, paper] = SIZES[size], context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, ...(scale > 1 ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript(([size, paper]) => { localStorage.setItem('pixelreel-count', 'off'); if (size || paper) localStorage.setItem('pixelreel-comfort', JSON.stringify({ ...(size ? { size } : {}), ...(paper ? { paper } : {}) })); }, [big, paper]);
  await context.route('**/turnstile/v0/api.js*', (route) => route.fulfill({ contentType: 'text/javascript', body: `let o; window.turnstile = { render: (at, how) => { o = how; return 'one'; }, reset() {}, remove() {}, execute: () => setTimeout(() => o.callback('XXXX.DUMMY.TOKEN.XXXX'), 50) };` }));
  const page = await context.newPage(), dir = `${out}/${way}-${who}-${size}`; mkdirSync(dir, { recursive: true }); page.setDefaultTimeout(12_000);
  try {
    await page.goto(`${site}/plans`); await wait(700); await page.click(`[data-plan=${who}] [data-choose]`); await page.waitForSelector('#account[open]'); await wait(500); if (way !== 'today') await page.evaluate(draw, [way, ...(who === 'big' ? [80, '£6'] : [20, '£2'])]); await page.evaluate(() => document.activeElement.blur()); await wait(400);
    await page.screenshot({ path: `${dir}/page.png` }); writeFileSync(`${dir}/page.json`, JSON.stringify({ ...await page.evaluate(find), scale, from: 'ticket' }, null, 1));
    console.log(`${way} ${who} ${size}: ${await page.evaluate(() => { const it = document.getElementById('account'), key = [...it.querySelectorAll('button')].find((b) => /Email me a number/.test(b.innerText))?.getBoundingClientRect(), one = [...it.querySelectorAll('button,a')].find((b) => /Google/.test(b.innerText))?.getBoundingClientRect(); return `Google ${Math.round(one?.top)}, email key ends ${Math.round(key?.bottom)} of ${innerHeight}, all ${it.scrollHeight}${it.scrollWidth > it.clientWidth ? ' WIDER' : ''}`; })}`);
  } catch (err) { console.log(`STUCK ${way} ${who} ${size}: ${err.message.split('\n')[0].slice(0, 160)}`); }
  await context.close();
} }));
await browser.close();
