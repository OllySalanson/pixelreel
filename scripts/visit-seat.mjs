// The prices page for somebody signed in: the free ones, a plan going on, one just stopped (the smaller and the biggest), and one not paid. A picture and a line of each.
import { chromium } from 'playwright';
const [site, out] = process.argv.slice(2), say = (what, o) => console.log(`SEAT ${what}: ${String(o).replace(/\s*\n\s*/g, ' // ').slice(0, 700)}`), c = await chromium.launch(), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const real = { seller: { name: 'A Seller', email: 'help@example.org' } }, plans = await (async () => { const p = await c.newPage({ locale: 'en-GB', timezoneId: 'Europe/London' }); await p.route(/google|doubleclick/, (r) => r.abort()); await p.goto(`${site}/plans`, { waitUntil: 'load' }); const them = await p.evaluate(() => [...document.querySelectorAll('[data-plan]')].map((e) => ({ id: e.dataset.plan, name: e.dataset.plan, reels: Number(e.querySelector('b').textContent), price: e.querySelector('[data-price]').textContent }))); await p.close(); return them; })(); say('sold', JSON.stringify(plans));
const [small, big] = plans, day = Date.now() + 9 * 86400e3, who = { signedIn: true, email: 'jo@example.org', via: 'google', plan: 'free', called: 'Free', emails: { used: true, news: false }, period: 'month' };
const pay = (plan, state, more) => ({ name: plan.name ?? plan.id, price: plan.price, reels: plan.reels, state, until: day, left: plan.reels - 1, zone: 'Europe/London', ...more });
const WAYS = {
  free: [{ ...who, left: 1, most: 2 }, { ...real, signedIn: true }], on: [{ ...who, left: small.reels - 1, most: small.reels, period: 'paid' }, { ...real, signedIn: true, plans: [big], pay: pay(small, 'on') }],
  stopped: [{ ...who, left: small.reels - 1, most: small.reels, period: 'paid', back: day, then: 2 }, { ...real, signedIn: true, plans: [big], pay: pay(small, 'ends') }],
  'stopped-big': [{ ...who, left: big.reels - 1, most: big.reels, period: 'paid', back: day, then: 2 }, { ...real, signedIn: true, plans: [], pay: pay(big, 'ends') }],
  tomorrow: [{ ...who, left: small.reels, most: small.reels, period: 'paid', back: Date.now() + 86400e3, then: 2 }, { ...real, signedIn: true, plans: [big], pay: pay(small, 'ends', { until: Date.now() + 86400e3 }) }],
  late: [{ ...who, left: 1, most: small.reels, period: 'paid' }, { ...real, signedIn: true, plans: [], pay: pay(small, 'late') }]
};
for (const [w, h, more = {}] of [[1280, 800], [390, 780], [320, 568], [820, 1100], [1920, 1000], [1280, 801, { font: 'opendyslexic', size: '3', space: '3', paper: 'night' }], [390, 781, { font: 'opendyslexic', size: '3', space: '3' }]]) for (const [name, [account, told]] of Object.entries(WAYS)) {
  const context = await c.newContext({ viewport: { width: w, height: h }, locale: 'en-GB', timezoneId: 'Europe/London', baseURL: site, serviceWorkers: 'block' }); await context.route(/google|doubleclick/, (r) => r.abort());
  await context.addInitScript((look) => { localStorage.setItem('pixelreel-count', 'off'); if (look.font) localStorage.setItem('pixelreel-comfort', JSON.stringify(look)); }, more);
  await context.route(/\/account(\?.*)?$/, (r) => r.fulfill({ json: account })); await context.route(/\/account\/plans/, (r) => r.fulfill({ json: told }));
  const page = await context.newPage(); page.on('pageerror', (e) => say(`${name} ${w} error`, e.message)); await page.goto('/plans', { waitUntil: 'load' }); await wait(2500);
  const at = `${name}-${w}x${h}`; say(at, await page.evaluate(() => { const seen = [...document.querySelectorAll('.seats > li')].filter((e) => e.offsetWidth), box = (e) => e.getBoundingClientRect(), over = []; for (const one of seen) { const parts = [...one.children].filter((e) => e.offsetWidth); parts.forEach((a, i) => { const p = box(a); if (p.right > box(one).right + 1 || p.left < box(one).left - 1) over.push(`${a.className} out`); for (const b of parts.slice(i + 1)) { const q = box(b); if (p.right > q.left + 1 && q.right > p.left + 1 && p.bottom > q.top + 1 && q.bottom > p.top + 1) over.push(`${a.className}/${b.className}`); } }); }
    return `${seen.map((e) => `[${e.dataset.seat ?? 'mine'}] ${e.innerText.replace(/\s+/g, ' ')}`).join(' | ')} || says "${document.getElementById('plans-says').innerText}" || sideways ${document.documentElement.scrollWidth - innerWidth} over ${over.join(' ') || 'none'}`; }));
  if (['stopped', 'tomorrow', 'stopped-big', 'on'].includes(name) && [1280, 390, 320].includes(w)) await page.screenshot({ path: `${out}/${at}.jpg`, type: 'jpeg', quality: 60, scale: 'css' }); await context.close();
}
await c.close(); process.exit(0);
