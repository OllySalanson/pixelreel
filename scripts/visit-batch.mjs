// What visit-batch.sh does there: signs in, pays, moves up, stops and starts again; asks about a bill, and opens its reel as somebody it was sent to; and looks at every page.
import { readFileSync } from 'node:fs';
import { chromium, devices, webkit } from 'playwright';
const [out] = process.argv.slice(2), pause = (ms) => new Promise((ok) => setTimeout(ok, ms)), one = (words) => words.replace(/\s+/g, ' ').trim();
const safari = await webkit.launch(), chrome = await chromium.launch(), at = { locale: 'en-GB', timezoneId: 'Europe/London' };
const WAYS = { iphone: [safari, devices['iPhone 13']], android: [chrome, devices['Pixel 7']], laptop: [chrome, { viewport: { width: 1280, height: 800 } }] };
let wrong = 0;
const sayFor = (name) => (ok, what) => { if (!ok) wrong++; console.log(`${name} ${ok ? 'right' : 'WRONG'} ${what}`); return ok; };
async function open(way) {
  const [browser, look] = WAYS[way], context = await browser.newContext({ ...look, ...at }); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(), faults = []; page.on('pageerror', (fault) => faults.push(fault.message.slice(0, 200))); page.setDefaultTimeout(20000); return { context, page, faults };
}
const main = async (page) => one(await page.locator('main').innerText());

async function pays(way, site, log, name) {
  const { context, page, faults } = await open(way), say = sayFor(name), who = `walker-${way}@pixelreel.pro`; let step = 'open';
  try {
    await page.goto(`${site}/plans`); step = 'ask for a number'; await page.waitForTimeout(800);
    await page.locator('.top-account').click();
    await page.locator('#account-address').fill(who); await page.locator('#account-address').press('Enter'); await page.locator('#account-digits').waitFor({ state: 'visible' });
    step = 'type it'; await page.waitForTimeout(700); const said = readFileSync(log, 'utf8'), number = /\b(\d{3} ?\d{3})\b/.exec(said.slice(said.lastIndexOf(who)))?.[1].replace(' ', '');
    if (!number) { say(false, `${way} pays: no number in the email: ${one(said.slice(said.lastIndexOf(who), said.lastIndexOf(who) + 300))}`); return; }
    await page.locator('#account-digits').pressSequentially(number); await page.waitForTimeout(400); if (await page.locator('#account-digits').isVisible()) await page.locator('#account-digits').press('Enter').catch(() => {}); await page.waitForFunction(() => document.documentElement.dataset.account === 'in'); say(true, `${way} pays: signed in with the number from the email`); await page.waitForTimeout(800);
    step = 'choose the small plan'; await page.goto(`${site}/plans`); await page.waitForTimeout(1200); const plans = await page.locator('[data-plan]').evaluateAll((all) => all.map((el) => el.dataset.plan)), small = plans.includes('small') ? 'small' : plans[0], big = plans.includes('big') ? 'big' : plans.at(-1);
    await page.locator(`[data-plan=${small}] [data-choose]`).click(); await page.locator('#till-go').waitFor({ state: 'visible' }); await page.waitForTimeout(600);
    say(true, `${way} pays: before Pay it says: ${one(await page.locator('#till-pay').innerText()).slice(0, 330)}`);
    step = 'pay'; if (await page.locator('#till-sure').isVisible()) await page.locator('#till-sure').check(); await page.locator('#till-go').click(); await page.locator('#pays').click(); await page.waitForURL(`${site}/**`); await page.waitForTimeout(2500);
    say(true, `${way} pays: back from the pretend Stripe at ${new URL(page.url()).pathname}: ${(await main(page)).slice(0, 170)}`);
    step = 'move up'; await page.goto(`${site}/plans`); await page.waitForTimeout(1500); await page.locator(`[data-plan=${big}] [data-choose]`).click(); await page.waitForFunction(() => document.querySelector('#till-move')?.hidden === false && !document.querySelector('#till-sure').disabled);
    const sum = one(await page.locator('#till-pay').innerText()); await page.locator('#till-sure').check(); await page.waitForFunction(() => document.querySelector('#till-go').getAttribute('aria-disabled') !== 'true'); say(true, `${way} pays: the dearer plan's box can be ticked: ${sum.slice(0, 260)}`);
    await page.locator('#till-go').click(); await page.waitForTimeout(3500);
    step = 'stop, Enter twice'; await page.goto(`${site}/you`); await page.locator('#till-stop').waitFor({ state: 'visible' }); const paying = await main(page); say(/big/i.test(paying), `${way} pays: moved up, their page says: ${paying.slice(0, 220)}`);
    await page.locator('#till-stop').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(350); await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
    const stopped = await main(page), from = stopped.search(/You have stopped/i); say(from >= 0 && !/undefined|NaN|\[object/.test(stopped), `${way} pays: stopped by Enter twice, it says: ${stopped.slice(Math.max(0, from), from + 330)}`); await page.screenshot({ path: `${out}/${name}-stopped-${way}.png` });
    step = 'start again'; await page.locator('#till-keep').click(); await page.locator('#till-stop').waitFor({ state: 'visible' }); say(!await page.locator('#till-keep').isVisible(), `${way} pays: started again`);
  } catch (fault) { say(false, `${way} pays, at "${step}": ${fault.message.split('\n')[0]}`); await page.screenshot({ path: `${out}/${name}-stuck-pays-${way}.png` }); }
  if (faults.length) say(false, `${way} pays: the page complained: ${faults.join(' / ')}`); await context.close();
}

const BILL = 'Dear Mr Potts,\n\nCouncil tax reminder. Our records show that your instalment of £84.10, which should have been paid by 1 December 2026, has not reached us. Please pay £84.10 by 14 January 2027. If you have already paid, thank you, and please ignore this letter.\n\nYours sincerely,\nRevenues team';
async function asks(way, kind, words, bits, site, name) {
  const { context, page, faults } = await open(way), say = sayFor(name); let step = 'ask';
  try {
    await page.goto(site); await page.waitForTimeout(1000); await page.locator('#mynotes-box').fill(words); await page.waitForTimeout(1300); await page.locator('#mynotes-make').click(); await page.waitForURL('**/r/**'); const reel = page.url();
    step = 'wait for it'; await page.waitForFunction(() => [...document.querySelectorAll('[data-send-it]')].some((el) => el.checkVisibility() && el.innerText.trim()), null, { timeout: 90000 }); await page.waitForTimeout(2500);
    const got = await page.evaluate(() => { const el = (id) => document.getElementById(id), root = document.documentElement; return { box: el('mynotes-box')?.checkVisibility() ?? null, key: el('mynotes-make')?.checkVisibility() ?? null, off: el('mynotes-make')?.disabled ?? null, panel: el('mynotes')?.hidden === false, made: root.dataset.made ?? null, kept: Object.keys(localStorage).join(','), mine: Object.values(localStorage).some((kept) => kept.includes(location.pathname.slice(3))), bar: document.querySelector('header').innerText.replace(/\s+/g, ' ').trim(), send: [...document.querySelectorAll('[data-send-it]')].filter((one) => one.checkVisibility()).map((one) => one.innerText.trim()), says: document.querySelector('.reel-cap')?.innerText.replace(/\s+/g, ' ').trim().slice(0, 80) }; });
    say(got.box && got.key && !got.off, `${way} ${kind}: ${JSON.stringify(got)}`);
    step = 'ask more in the box'; await page.locator('#mynotes-box').scrollIntoViewIfNeeded(); await page.locator('#mynotes-box').fill('and what if I am late'); await page.waitForTimeout(1300); await page.screenshot({ path: `${out}/${name}-maker-${way}-${kind}.png` });
    let tries = 0; for (; tries < 6 && page.url().split('#')[0] === reel.split('#')[0]; tries++) { await page.locator('#mynotes-make').click(); await page.waitForTimeout(3000); }
    say(page.url().split('#')[0] !== reel.split('#')[0], `${way} ${kind}: Make it beside the reel makes the next one, after ${tries} press${tries === 1 ? '' : 'es'}: ${new URL(page.url()).pathname.slice(0, 5)}`);
    step = 'open it as somebody else'; const other = await open(way); await other.page.goto(reel.split('#')[0]); await other.page.waitForTimeout(2500); const all = await other.page.content(), told = bits.filter((bit) => all.includes(bit)), title = await other.page.title(); say(!told.length && title === 'Pixel Reel', `${way} ${kind}: whoever is sent it finds ${told.length ? told.join(', ') : 'nothing typed'}, under the name "${title}"`);
    if (other.faults.length) say(false, `${way} ${kind}: their page complained: ${other.faults.join(' / ')}`); await other.context.close();
  } catch (fault) { say(false, `${way} ${kind}, at "${step}": ${fault.message.split('\n')[0]}`); await page.screenshot({ path: `${out}/${name}-stuck-${way}-${kind}.png` }); }
  if (faults.length) say(false, `${way} ${kind}: the page complained: ${faults.join(' / ')}`); await context.close();
}


/** Every page the lot changed, and its neighbours: nothing wider than the screen, nothing complained of. */
const PAGES = ['/', '/privacy', '/account/delete', '/claude', '/credits', '/app', '/press', '/plans', '/examples', '/how', '/terms', '/watch/dracula-letter', '/watch/how-chatgpt-talks'];
const SHOWN = ['/privacy', '/account/delete', '/claude', '/app', '/watch/dracula-letter'];
async function looks(way, wide, site, name) {
  const { context, page, faults } = await open(way), say = sayFor(name); if (wide) await page.setViewportSize({ width: wide, height: 640 });
  for (const path of PAGES) {
    try {
      const answer = await page.goto(site + path); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
      const got = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth, room: document.documentElement.clientWidth, title: document.title, broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.src).length, odd: /undefined|NaN|\[object|\{\{/.test(document.body.innerText) }));
      say(answer.status() === 200 && got.wide <= got.room + 1 && !got.broken && !got.odd && !faults.length, `${way} ${wide ?? ''} ${path} ${answer.status()} ${got.wide}/${got.room} "${got.title}"${faults.length ? ` complained: ${faults.splice(0).join(' / ')}` : ''}${got.broken ? ` ${got.broken} broken pictures` : ''}`);
      if (!wide && SHOWN.includes(path)) await page.screenshot({ path: `${out}/${name}-${way}${path.replaceAll('/', '-')}.jpg`, type: 'jpeg', quality: 45, scale: 'css', fullPage: path !== '/privacy' });
    } catch (fault) { say(false, `${way} ${path}: ${fault.message.split('\n')[0]}`); }
  }
  await context.close();
}

/** A phone turned on its side while a film plays, and back. */
async function turns(way, site, name) {
  const { context, page, faults } = await open(way), say = sayFor(name); let step = 'open';
  const tall = { width: 390, height: 664 }, side = { width: 844, height: 340 };
  const seen = () => page.evaluate(() => { const reel = document.querySelector('.reel'), box = reel.getBoundingClientRect(), cap = reel.querySelector('.reel-cap')?.getBoundingClientRect(), play = reel.querySelector('.reel-play').getBoundingClientRect(); return { full: reel.classList.contains('is-full'), way: reel.classList.contains('is-filling') ? 'over the page' : document.fullscreenElement ? 'full screen' : 'in the page', box: [box.x, box.y, box.width, box.height].map(Math.round), captionIn: Boolean(cap) && cap.bottom <= innerHeight + 1, keysIn: play.bottom <= innerHeight + 1 && play.top >= 0, room: [innerWidth, innerHeight], type: screen.orientation?.type ?? String(globalThis.orientation), playing: reel.pixelreel.player.playing }; });
  try {
    await page.setViewportSize(tall); await page.goto(`${site}/watch/how-chatgpt-talks`); await page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.show); await page.waitForTimeout(700); await page.locator('.reel-big').click(); await page.waitForTimeout(1800);
    step = 'turn it'; await page.setViewportSize(side); await page.waitForTimeout(400); let got = await seen(); if (!got.full) { await page.evaluate(() => { globalThis.dispatchEvent(new Event('orientationchange')); screen.orientation?.dispatchEvent(new Event('change')); }); await page.waitForTimeout(900); got = await seen(); }
    say(!got.type.startsWith('landscape') || (got.full && got.captionIn && got.keysIn), `${way} turned: ${JSON.stringify(got)}`); await page.screenshot({ path: `${out}/${name}-turned-${way}.jpg`, type: 'jpeg', quality: 50, scale: 'css' });
    step = 'turn it back'; await page.setViewportSize(tall); await page.waitForTimeout(500); got = await seen(); if (got.full) { await page.evaluate(() => { globalThis.dispatchEvent(new Event('orientationchange')); screen.orientation?.dispatchEvent(new Event('change')); }); await page.waitForTimeout(1200); got = await seen(); }
    say(!got.full, `${way} turned back: ${JSON.stringify(got)}`);
  } catch (fault) { say(false, `${way} turned, at "${step}": ${fault.message.split('\n')[0]}`); }
  if (faults.length) say(false, `${way} turned: the page complained: ${faults.join(' / ')}`); await context.close();
}

const site = 'http://localhost:8790', log = process.env.NEW_LOG, name = 'lot', bits = ['Potts', '84.10', 'Council tax reminder'];
await Promise.all([pays('iphone', site, log, name), asks('iphone', 'bill', BILL, bits, site, name), looks('laptop', null, site, name), turns('android', site, name)]);
await Promise.all([pays('laptop', site, log, name), asks('laptop', 'bill', BILL, bits, site, name), looks('iphone', null, site, name), looks('android', 320, site, name), turns('iphone', site, name)]);
await pause(100); await safari.close(); await chrome.close(); console.log(`${wrong} wrong`); process.exit(wrong ? 1 : 0);
