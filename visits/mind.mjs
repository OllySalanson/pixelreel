// The fourteen days: what is promised before Pay, in each email and on the account, for somebody who moves up after three weeks, stops, and starts again. A visit, never merged.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium, webkit } from 'playwright';
const [out, port, name, log, clock] = process.argv.slice(2), site = `http://localhost:${port}`, wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
mkdirSync(out, { recursive: true });
const engines = { chromium: await chromium.launch(), webkit: await webkit.launch() }, flat = (words) => words.replace(/\s+/g, ' ').trim();
const fresh = async (engine, width, height, days, kept = {}, state = undefined) => {
  const context = await engines[engine].newContext({ bypassCSP: true, viewport: { width, height }, locale: 'en-GB', timezoneId: 'Europe/London', storageState: state }), page = await context.newPage(); page.setDefaultTimeout(12_000);
  await context.route(/google-analytics|googletagmanager/, (route) => route.abort());
  await context.addInitScript(([ahead, all]) => { for (const [k, v] of Object.entries({ 'pixelreel-count': 'off', ...all })) localStorage.setItem(k, v); const Real = Date; globalThis.Date = class extends Real { constructor(...given) { if (given.length) super(...given); else super(Real.now() + ahead); } static now() { return Real.now() + ahead; } }; }, [days * 86_400_000, kept]);
  page.on('pageerror', (err) => console.log(`FAULT ${name}: ${err.message}`)); return page;
};
const mails = (to) => readFileSync(log, 'utf8').split(/door: (?:an|the sign-in) email to /).filter((one) => one.startsWith(`${to}:`)).map((one) => one.slice(to.length + 2).split(/\nPixel Reel\n/)[0]);
const back = (words) => (flat(words).match(/(Changed your mind\? (?:Email|Reply)|Want your)[^.]*\./g) ?? ['NOTHING']).join(' ');
const you = async (page) => { await page.goto(`${site}/you`); await page.waitForSelector('[data-settled]'); await wait(400); };
const BIG = { 'pixelreel-comfort': '{"size":"3"}' };
const people = await Promise.all([['390', 'chromium', 390, 844, {}], ['320', 'webkit', 320, 640, {}], ['1366', 'chromium', 1366, 650, {}], ['390-big', 'chromium', 390, 844, BIG]].map(async ([size, engine, width, height, kept]) => {
  const to = `jo.mind.${size}@example.org`, page = await fresh(engine, width, height, 0, kept), one = { size, engine, width, height, kept, to };
  try {
    for (let tries = 0; ; tries++) try { await page.goto(`${site}/account/google/back?${new URLSearchParams({ email: to, checked: 'on', back: '/plans' })}`); break; } catch (err) { if (tries > 2) throw err; await wait(600); }
    await page.waitForSelector('html[data-account=in]'); await page.click('[data-plan=small] [data-choose]'); await wait(400); one.first = back(await page.innerText('#till-pay')); await page.screenshot({ path: `${out}/${name}-${size}-1-first.png` });
    await page.click('#till-go'); await page.click('#pays'); await page.waitForFunction(() => location.pathname === '/'); await wait(700); one.firstMail = back(mails(to).at(-1) ?? '');
    one.state = await page.context().storageState();
  } catch (err) { console.log(`${name} ${size}: STUCK ${err.message.split('\n')[0]}`); }
  await page.context().close(); return one;
}));
writeFileSync(clock, '20'); await wait(700);
for (const { size, engine, width, height, kept, to, first, firstMail, state } of people) {
  const page = await fresh(engine, width, height, 20, kept, state), say = (what, words) => console.log(`${name} ${size} ${what}: ${words}`);
  try {
    say('first plan, before Pay', first); say('first plan, its email', firstMail);
    await page.goto(`${site}/plans`); await page.click('[data-plan=big] [data-choose]'); await page.waitForFunction(() => !document.getElementById('till-sure').disabled); await wait(300);
    say('three weeks on, moving up, before Pay', back(await page.innerText('#till-pay'))); await page.screenshot({ path: `${out}/${name}-${size}-2-moving.png`, fullPage: true });
    const wide = await page.evaluate(() => document.scrollingElement.scrollWidth - document.documentElement.clientWidth); if (wide > 0) say('SIDEWAYS', wide);
    await page.check('#till-sure', { force: true }); await page.click('#till-go'); await page.waitForFunction(() => location.pathname === '/'); await wait(800);
    say('its email', back(mails(to).at(-1))); await you(page); await page.click('#till-stop'); await page.waitForFunction(() => /You have stopped/.test(document.querySelector('main').innerText)); await wait(700);
    say('stopped, on the page', back(await page.innerText('#you-plan'))); say('stopped, its email', back(mails(to).at(-1))); await page.screenshot({ path: `${out}/${name}-${size}-3-stopped.png` });
    const before = mails(to).length; await page.click('#till-keep'); await page.waitForFunction(() => document.querySelector('#till-keep').hidden); await wait(900);
    say('started again', mails(to).length === before ? 'NO EMAIL, and the last says: ' + flat(mails(to).at(-1)).slice(0, 60) : `${mails(to).length - before} email: ${flat(mails(to).at(-1)).slice(0, 330)}`);
  } catch (err) { say('STUCK', err.message.split('\n')[0]); await page.screenshot({ path: `${out}/${name}-${size}-stuck.png` }).catch(() => {}); }
  await page.context().close();
}
for (const one of Object.values(engines)) await one.close();
