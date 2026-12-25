// A visit after a release (scripts/visit.mjs): every page of the site at a phone's width and a laptop's, whole, with
// what each complained of, whether anything is wider than the screen or missing, and the site's own two checks
// (site-fit.js, site-press.js) on each. The line at the end of the terms that says who sells is hidden before its
// picture is taken: what a visit brings back is public.
/* global document, getComputedStyle, innerHeight, innerWidth, screen, scrollTo, scrollY */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium, devices } from 'playwright';
import { keeps } from './once.mjs';

const [site, out] = process.argv.slice(2), base = site.replace(/\/$/, '');
const here = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const FIT = here('site-fit.js'), PRESS = here('site-press.js');
const map = await (await fetch(`${base}/sitemap.xml`)).text();
const PAGES = [...new Set([...[...map.matchAll(/<loc>([^<]+)/g)].map(([, at]) => new URL(at).pathname), '/you', '/yours', '/stop', '/offline', '/account/delete', '/no-such-page', '/r/aaaaaaaaaaaaaaaaaaaaaa'])].filter((path) => path !== '/terms');   // never opened here: it ends with who sells
const day = 24 * 60 * 60_000, until = Date.now() + 30 * day, plan = { name: 'Small', price: '£3', taken: '£3', state: 'on', until, reels: 40, left: 40 };
const ACCOUNT = { signedIn: true, email: 'jo@example.org', via: 'google', plan: 'small', called: 'Small', emails: { used: true, news: false }, left: 40, most: 40, period: 'paid', back: until };
/** What a page is with somebody signed in, or just back from paying: the service's answers stood in for, on this browser only. */
const STAGED = [['paid', '/#paid=yes', true], ['you-in', '/you', true], ['home-in', '/', true], ['not-paid', '/#paid=no', false]];
// each says what it is, as a real one does: /app lay under a cover on every phone and computer, and a phone's width alone drew it as it should be (24 Dec 2026)
const LOOKS = { phone: { userAgent: devices['iPhone 15'].userAgent, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, laptop: { viewport: { width: 1280, height: 800 } }, android: { userAgent: devices['Pixel 7'].userAgent, viewport: { width: 412, height: 839 }, isMobile: true, hasTouch: true } };
/** Which keys that can be seen now cannot be pressed: asked of the browser, what is at the middle of each. A picture cannot tell, as what lies over a page may be clear. */
const COVERED = () => [...document.querySelectorAll('a[href], button, input, textarea, select, summary')].flatMap((key) => {
  const box = key.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2, style = getComputedStyle(key);
  if (box.width < 8 || box.height < 8 || x < 0 || y < 0 || x > innerWidth || y > innerHeight || key.disabled || style.pointerEvents === 'none' || style.visibility !== 'visible' || !key.checkVisibility({ opacityProperty: true })) return [];
  const hit = document.elementFromPoint(x, y);
  if (!hit || key.contains(hit) || hit.closest('label')?.contains(key) || (hit.contains(key) && hit !== document.body && hit !== document.documentElement)) return [];
  for (let e = hit; e && e !== document.body; e = e.parentElement) if (/fixed|sticky/.test(getComputedStyle(e).position) && !e.matches('dialog, [role="dialog"]')) return [];   // it is behind the bar, and a scroll away
  return [`"${(key.textContent.trim() || key.getAttribute('aria-label') || key.name || key.tagName).replace(/\s+/g, ' ').slice(0, 30)}" is under ${hit.tagName.toLowerCase()}${hit.id ? `#${hit.id}` : ''}${typeof hit.className === 'string' && hit.className ? `.${hit.className.split(' ')[0]}` : ''}`];
});
const browser = keeps(await chromium.launch()), lines = [], slow = [];

async function look(size, name, path, signedIn = false, staged = false) {
  const context = await browser.newContext({ ...LOOKS[size], locale: 'en-GB', timezoneId: 'Europe/London' }), said = [];
  await context.addInitScript((inside) => { localStorage.setItem('pixelreel-count', 'off'); if (inside) localStorage.setItem('pixelreel-account', 'in'); }, signedIn);
  const page = await context.newPage();
  if (signedIn) {
    await page.route('**/account', (route) => (route.request().method() === 'GET' ? route.fulfill({ json: ACCOUNT }) : route.abort()));
    await page.route('**/account/reels', (route) => route.fulfill({ json: { reels: [] } }));
    await page.route('**/account/plans', (route) => route.fulfill({ json: { signedIn: true, plans: [], seller: { name: 'Pixel Reel', email: 'hello@pixelreel.pro' }, pay: plan } }));
  }
  page.on('pageerror', (fault) => said.push(`FAULT ${fault.message.slice(0, 200)}`));
  page.on('console', (line) => line.type() === 'error' && !/google|ERR_|status of 40[14]/.test(line.text()) && said.push(`console: ${line.text().slice(0, 200)}`));
  page.on('response', (res) => res.status() >= 400 && res.url().startsWith(base) && res.url() !== `${base}${path}` && said.push(`${res.status()} ${new URL(res.url()).pathname}`));
  // an answer that took over two seconds, by its address: how long until its first byte, which is the site's doing, and how long it was read, which may be this machine's (25 Dec 2026)
  page.on('requestfinished', (asked) => {
    const { startTime, requestStart, responseStart, responseEnd } = asked.timing();
    if (asked.url().startsWith(base) && responseEnd > 2000) slow.push(`${new Date(startTime + responseEnd).toISOString().slice(11, 19)} ${new URL(asked.url()).pathname}: first byte after ${Math.round(responseStart - Math.max(requestStart, 0))} ms, whole after ${Math.round(responseEnd)} ms, on ${size} ${name}`);
  });
  const answer = await page.goto(`${base}${path}`, { waitUntil: 'load', timeout: 45_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  // what was paid comes a moment after the page: a picture taken before it looks like a fault (24 Dec 2026), and never coming is one
  if (name === 'paid') await page.waitForFunction(() => document.getElementById('just-paid-has')?.textContent, null, { timeout: 15_000 }).catch(() => said.push('what was paid was never said'));
  const seen = await page.evaluate(() => {
    for (const who of document.querySelectorAll('[data-nosnippet]')) who.textContent = 'Name and address.';
    const wide = document.documentElement.scrollWidth - Math.min(innerWidth, screen.width);   // a phone's innerWidth grows with a page too wide for it
    const lost = [...document.images].filter((img) => img.complete && !img.naturalWidth && img.offsetWidth).map((img) => img.getAttribute('src'));
    return { title: document.title, high: document.documentElement.scrollHeight, wide, lost, robots: document.querySelector('meta[name="robots"]')?.content, name: /oliver|salanson/i.test(document.body.innerText) };
  });
  // can it be pressed, and does it move under somebody's own finger or wheel?
  const under = await page.evaluate(COVERED); if (under.length) said.push(`cannot be pressed: ${under.slice(0, 5).join('; ')}${under.length > 5 ? ` and ${under.length - 5} more` : ''}`);
  if (seen.high > LOOKS[size].viewport.height + 200) {
    await page.mouse.move(LOOKS[size].viewport.width / 2, LOOKS[size].viewport.height - 40); await page.mouse.wheel(0, 500); await page.waitForTimeout(500);
    const moved = await page.evaluate(() => scrollY); if (moved < 50) said.push(`it does not scroll: ${moved} px after 500`); await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(200);
  }
  // a screen at a time, as somebody scrolls: a poster is drawn only while it is in view, and the picture bank is too long for one picture
  const { height } = LOOKS[size].viewport, screens = size === 'android' ? 1 : Math.min(Math.ceil(seen.high / height), 14);
  for (let i = 0; i < screens; i += 1) {
    if (i) { await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), i * height); await page.waitForTimeout(450); }
    await page.screenshot({ path: `${out}/${size}-${name}-${String(i + 1).padStart(2, '0')}.png` });
  }
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  let fit = '', press = '';
  // (the picture bank has thousands of names: every one of them, at 27 settings, takes minutes)
  if (!staged && size !== 'android') {
    const run = async (code) => { try { return await Promise.race([page.evaluate(code), new Promise((ok) => setTimeout(() => ok('took over 60 s'), 60_000))]); } catch (fault) { return `could not run: ${fault.message.slice(0, 160)}`; } };
    if (path !== '/bank') fit = await run(FIT);
    if (['/', '/how', '/plans', '/privacy', '/watch/volcano', '/bank', '/claude'].includes(path)) press = await run(PRESS);
  }
  const wrong = [seen.wide > 0 && `${seen.wide} px too wide`, seen.lost.length && `no picture: ${seen.lost.join(' ')}`, seen.name && 'a name in the open', ...said, fit && !/^All well/.test(fit) && `fit: ${fit}`, press && !/^All well/.test(press) && `press: ${press}`].filter(Boolean);
  lines.push(`${size} ${name.padEnd(22)} ${answer?.status() ?? '-'} ${String(seen.high).padStart(5)} high | ${seen.robots} | ${seen.title}${wrong.length ? `\n    ${wrong.join('\n    ')}` : ' | well'}`);
  await context.close();
}

const named = (path) => (path === '/' ? 'home' : path.slice(1).replace(/\//g, '-'));
const jobs = Object.keys(LOOKS).flatMap((size) => [...PAGES.map((path) => [size, named(path), path]), ...STAGED.map(([name, path, inside]) => [size, name, path, inside, true])]);
await Promise.all(Array.from({ length: 9 }, async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await look(...job).catch((fault) => lines.push(`${job[0]} ${job[1]} COULD NOT BE LOOKED AT: ${fault.message.slice(0, 200)}`)); }));
writeFileSync(`${out}/found.txt`, `${lines.sort().join('\n')}\n`);
writeFileSync(`${out}/slow.txt`, `${slow.length} answers took over two seconds\n${slow.sort().join('\n')}\n`);
console.log(lines.join('\n'));
await browser.close();
