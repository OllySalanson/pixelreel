// Deleting an account, from the account page to the end: what is on the screen, where Yes opens, a shaky double tap, and what is said and emailed. A visit, never merged.
import { mkdirSync, readFileSync } from 'node:fs';
import * as engines from 'playwright';
const [out, port, log] = process.argv.slice(2), site = `http://localhost:${port}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const SIZES = { 390: [390, 844, 2], '390-big': [390, 844, 2, '3'], 320: [320, 640, 2], 820: [820, 1180, 1], 1366: [1366, 650, 1], '1366-big': [1366, 650, 1, '3'], '390-night': [390, 844, 2, null, 'dark'] };
const jobs = [...(process.argv[5]?.split(',') ?? Object.keys(SIZES)).flatMap((size) => ['pays', 'free'].map((who) => ['chromium', size, who])), ...(process.argv[5] ? [] : ['firefox', 'webkit']).flatMap((engine) => [[engine, '390', 'pays'], [engine, '390', 'free']])];
const open = {}; let people = 0; mkdirSync(out, { recursive: true });
const one = async ([engine, size, who]) => {
  const [width, height, scale, big, night] = SIZES[size], name = `${who}-${size}${engine === 'chromium' ? '' : `-${engine}`}`, email = `delete${++people}@example.org`, dir = `${out}/${name}`; mkdirSync(dir, { recursive: true });
  const context = await (open[engine] ??= engines[engine].launch()).then((b) => b.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: scale, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London', colorScheme: night ? 'dark' : 'light' })), page = await context.newPage(); page.setDefaultTimeout(15_000);
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort()); await context.addInitScript((big) => { localStorage.setItem('pixelreel-count', 'off'); if (big) localStorage.setItem('pixelreel-comfort', JSON.stringify({ size: big })); }, big);
  const go = async (to) => { for (let tries = 0; ; tries++) try { await page.goto(`${site}${to}`); return; } catch (err) { if (tries > 2) throw err; await wait(500); } };
  const said = [];
  try {
    await go(`/account/google/back?${new URLSearchParams({ email, checked: 'on', back: '/plans' })}`); await page.waitForSelector('html[data-account=in]'); await wait(400);
    if (who === 'pays') {
      await page.click('[data-plan=small] [data-choose]'); await wait(300); await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(400);
      const made = await page.evaluate(async () => (await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB', 'x-reel-check': 'XXXX.DUMMY.TOKEN.XXXX' }, body: JSON.stringify({ notes: ['Why does popcorn pop?'] }) })).json()); if (!made.id) throw new Error(`no reel ${JSON.stringify(made)}`);
      await page.evaluate(({ id, key }) => localStorage.setItem('pixelreel-mine', JSON.stringify([{ id, title: 'Popcorn', at: Date.now(), key }])), made); await wait(500);
    }
    await go('/you'); await page.waitForSelector('[data-settled]'); await wait(400); await page.screenshot({ path: `${dir}/you.png`, fullPage: true });
    const link = page.locator('#you-delete'), at = await page.evaluate(() => { const [a, b] = ['#you-out', '#you-delete'].map((id) => document.querySelector(id).getBoundingClientRect()); return `Sign out to Delete ${Math.round(b.left >= a.right ? b.left - a.right : b.top - a.bottom)} px ${b.left >= a.right ? 'beside' : 'under'}, ${Math.round(b.height)} high`; });
    await link.click(); await page.waitForSelector('#leave-in[data-ready]'); await wait(600);
    const first = await page.evaluate(() => { const skip = document.querySelector('.tip-skip').getBoundingClientRect(), key = document.getElementById('leave-go').getBoundingClientRect(); return `skip ends ${Math.round(skip.bottom)}, key ends ${Math.round(key.bottom)} of ${innerHeight}${document.documentElement.scrollWidth > innerWidth ? ' WIDER' : ''}`; });
    await page.screenshot({ path: `${dir}/page.png` });
    // a shaky double tap: the second lands 30 px to the side, and then where Yes is nearest to the finger that asked
    const key = page.locator('#leave-go'); await key.scrollIntoViewIfNeeded(); await wait(500); const box = await key.boundingBox(), from = [box.x + box.width / 2, box.y + box.height / 2];
    await page.touchscreen.tap(...from); await page.waitForSelector('#leave-ask:visible'); await wait(120);
    const yes = await page.locator('#leave-yes').boundingBox(), over = Math.max(0, Math.min(box.x + box.width, yes.x + yes.width) - Math.max(box.x, yes.x)) * Math.max(0, Math.min(box.y + box.height, yes.y + yes.height) - Math.max(box.y, yes.y));
    const near = Math.round(Math.hypot(Math.max(yes.x - from[0], 0, from[0] - yes.x - yes.width), Math.max(yes.y - from[1], 0, from[1] - yes.y - yes.height)));
    await page.screenshot({ path: `${dir}/ask.png` }); await page.touchscreen.tap(from[0] + 30, from[1] + 8); await wait(60); await page.touchscreen.tap(from[0] - 60, from[1] + 40); await wait(900);
    const still = await page.evaluate(async () => (await (await fetch('/account')).json()).signedIn);
    said.push(`${still ? 'right' : 'WRONG'} | taps 30 and 72 px off: ${still ? 'still theirs' : 'DELETED'} | Yes opens ${near} px from the finger, ${Math.round(over)} square px of it where the key was | ${at} | ${first}`);
    if (still) {
      if (!(await page.locator('#leave-ask').isVisible())) { await key.click(); await wait(900); }
      const pay = (await page.locator('#leave-ask').innerText()).replace(/\s+/g, ' '); await page.click('#leave-no'); if (who === 'pays') await page.locator('label:has(#leave-too)').click(); await key.click(); await wait(800);
      await page.locator('#leave-yes').click(); await page.waitForSelector('#leaving[data-gone]'); await wait(900); await page.screenshot({ path: `${dir}/gone.png` });
      const lead = (await page.locator('#leave-lead').innerText()).replace(/\s+/g, ' '), after = await page.evaluate(async () => (await (await fetch('/account')).json()).signedIn), mail = readFileSync(log, 'utf8').split(/(?=door: (?:the sign-in|an) email to )/).filter((one) => one.startsWith(`door: an email to ${email}:\nYour account is deleted.`));
      said.push(`${!after && mail.length === (who === 'pays' ? 1 : 0) ? 'right' : 'WRONG'} | asks: ${pay} | after: ${lead} | ${mail.length} email: ${(mail[0] ?? '').replace(/\s+/g, ' ').slice(0, 330)}`);
    }
  } catch (err) { said.push(`STUCK ${err.message.split('\n')[0]}`); await page.screenshot({ path: `${dir}/stuck.png` }).catch(() => {}); }
  for (const words of said) console.log(`${name}: ${words}`); await context.close();
};
await Promise.all(Array.from({ length: 4 }, async () => { for (let job; (job = jobs.shift());) await one(job); }));
for (const browser of Object.values(open)) await (await browser).close();
