// The step the number from the email is typed on: today's, with help in words, and as the email it is in (a visit, never merged).
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const { chromium, webkit } = createRequire(`${process.env.GITHUB_WORKSPACE}/`)('playwright');
const out = process.argv[2], find = readFileSync(`${import.meta.dirname}/in-page.js`, 'utf8'), wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const BIG = { 'pixelreel-comfort': '{"size":"3","space":"3","font":"opendyslexic"}' }, NIGHT = { 'pixelreel-comfort': '{"paper":"night"}' };
const SIZES = [['320', 320, 568, {}], ['390', 390, 844, {}], ['390-big', 390, 844, BIG], ['320-big', 320, 568, BIG], ['390-night', 390, 844, NIGHT], ['820', 820, 1106, {}], ['1280', 1280, 800, {}], ['1366', 1366, 650, {}], ['1366-big', 1366, 650, BIG], ['1920', 1920, 1000, {}]];
const chrome = await chromium.launch(), safari = await webkit.launch();
const one = async (which, port, browser, [name, width, height, kept]) => {
  const phone = width < 1000, context = await browser.newContext({ bypassCSP: true, viewport: { width, height }, deviceScaleFactor: width < 700 ? 2 : 1, ...(phone ? { isMobile: true, hasTouch: true } : {}), locale: 'en-GB', timezoneId: 'Europe/London' });
  const page = await context.newPage(), dir = `${out}/${which}-${name}`; mkdirSync(dir, { recursive: true });
  page.setDefaultTimeout(20000); page.on('pageerror', (err) => console.log(`FAULT ${which} ${name}: ${err.message}`));
  await context.addInitScript((all) => { for (const [k, v] of Object.entries(all)) localStorage.setItem(k, v); }, kept);
  await context.route('**/turnstile/v0/api.js*', (route) => route.fulfill({ contentType: 'text/javascript', body: `let o; window.turnstile = { render: (at, how) => { o = how; return 'one'; }, reset() {}, remove() {}, execute: () => setTimeout(() => o.callback('XXXX.DUMMY.TOKEN.XXXX'), 50) };` }));
  try {
    await page.goto(`http://localhost:${port}/plans`); await wait(500); await page.click('[data-plan=small] [data-choose]');
    await page.fill('#account-address', `margaret.jones${name === '390' ? '' : name.replace('-', '')}@gmail.com`); await page.click('#account-email button[type=submit]'); await page.waitForSelector('#account-digits:visible'); await wait(500);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${dir}/page.png` });
    writeFileSync(`${dir}/page.json`, JSON.stringify({ ...(await page.evaluate(find)), scale: width < 700 ? 2 : 1, from: `${which}-${name}` }, null, 1));
    const at = await page.evaluate(() => { const box = document.querySelector('#account .comfort-in') ?? document.querySelector('#account'), keys = [...document.querySelectorAll('#account-number .btn')].map((k) => { const r = k.getBoundingClientRect(); return `${k.textContent.trim()} ${Math.round(r.top)}-${Math.round(r.bottom)}`; }); return { wide: Math.max(document.documentElement.scrollWidth, box.scrollWidth) - innerWidth, over: [...document.querySelectorAll('#account-number *')].filter((el) => el.getBoundingClientRect().right > innerWidth + 1).length, keys }; });
    console.log(`${which} ${name}: ${at.keys.join(', ')} of ${height}${at.over ? `; ${at.over} THINGS PAST THE EDGE` : ''}`);
    if (['320', '390', '1366'].includes(name) && which !== 'today') {
      await page.click('#account-again'); await wait(1200); console.log(`${which} ${name}: send again says "${await page.innerText('#account-says')}"`);
      await page.screenshot({ path: `${dir}/again.png` });
      await page.fill('#account-digits', '000000'); await page.click('#account-number button[type=submit]'); await wait(900); console.log(`${which} ${name}: a wrong number says "${await page.innerText('#account-digits-says')}"`); await page.screenshot({ path: `${dir}/wrong.png` });
      await page.click('#account-other'); await wait(400); console.log(`${which} ${name}: Change address leads to ${await page.evaluate(() => document.activeElement.id)}, "${await page.inputValue('#account-address')}"`);
    }
  } catch (err) { console.log(`STUCK ${which} ${name}: ${err.message.split('\n')[0]}`); await page.screenshot({ path: `${dir}/stuck.png` }).catch(() => {}); }
  await context.close();
};
for (const [which, port] of [['today', 8790], ['words', 8800], ['gap', 8810]]) {
  for (const size of SIZES) await one(which, port, chrome, size);
  await one(which, port, safari, ['390-iphone', 390, 664, {}]);
}
await chrome.close(); await safari.close();
