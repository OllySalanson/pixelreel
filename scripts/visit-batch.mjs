// What visit-batch.sh does there: signs in, pays, moves up, stops and starts again; asks about a bill, and opens its reel as somebody it was sent to; and looks at every page.
import { readFileSync } from 'node:fs';
import { chromium, devices, webkit } from 'playwright';
const [site, out] = process.argv.slice(2), pause = (ms) => new Promise((ok) => setTimeout(ok, ms)), one = (words) => words.replace(/\s+/g, ' ').trim();
const safari = await webkit.launch(), chrome = await chromium.launch(), at = { locale: 'en-GB', timezoneId: 'Europe/London' };
const WAYS = { iphone: [safari, devices['iPhone 13']], android: [chrome, devices['Pixel 7']], laptop: [chrome, { viewport: { width: 1280, height: 800 } }] };
let wrong = 0;
const say = (ok, what) => { if (!ok) wrong++; console.log(`${ok ? 'right' : 'WRONG'} ${what}`); return ok; };
async function open(way) {
  const [browser, look] = WAYS[way], context = await browser.newContext({ ...look, ...at }); await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(), faults = []; page.on('pageerror', (fault) => faults.push(fault.message.slice(0, 200))); page.setDefaultTimeout(20000); return { context, page, faults };
}
const main = async (page) => one(await page.locator('main').innerText());

async function pays(way) {
  const { context, page, faults } = await open(way), who = `walker-${way}@pixelreel.pro`; let step = 'open';
  try {
    await page.goto(`${site}/plans`); step = 'ask for a number'; await page.waitForTimeout(800);
    await page.locator('a:visible, button:visible').filter({ hasText: /^\s*Sign in\s*$/ }).first().click();
    await page.locator('#account-address').fill(who); await page.locator('#account-address').press('Enter'); await page.locator('#account-digits').waitFor({ state: 'visible' });
    step = 'type it'; await page.waitForTimeout(700); const log = readFileSync(process.env.STAND_LOG, 'utf8'), number = /\b(\d{3} ?\d{3})\b/.exec(log.slice(log.lastIndexOf(who)))?.[1].replace(' ', '');
    if (!number) { say(false, `${way} pays: no number in the email: ${one(log.slice(log.lastIndexOf(who), log.lastIndexOf(who) + 300))}`); return; }
    await page.locator('#account-digits').pressSequentially(number); await page.waitForTimeout(2500);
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
    const stopped = await main(page), from = stopped.search(/You have stopped/i); say(from >= 0 && !/undefined|NaN|\[object/.test(stopped), `${way} pays: stopped by Enter twice, it says: ${stopped.slice(Math.max(0, from), from + 330)}`); await page.screenshot({ path: `${out}/stopped-${way}.png` });
    step = 'start again'; await page.locator('#till-keep').click(); await page.locator('#till-stop').waitFor({ state: 'visible' }); say(!await page.locator('#till-keep').isVisible(), `${way} pays: started again`);
  } catch (fault) { say(false, `${way} pays, at "${step}": ${fault.message.split('\n')[0]}`); await page.screenshot({ path: `${out}/stuck-pays-${way}.png` }); }
  if (faults.length) say(false, `${way} pays: the page complained: ${faults.join(' / ')}`); await context.close();
}

const BILL = 'Dear Mr Potts,\n\nCouncil tax reminder. Our records show that your instalment of £84.10, which should have been paid by 1 December 2026, has not reached us. Please pay £84.10 by 14 January 2027. If you have already paid, thank you, and please ignore this letter.\n\nYours sincerely,\nRevenues team';
async function asks(way, kind, words, bits) {
  const { context, page, faults } = await open(way); let step = 'ask';
  try {
    await page.goto(site); await page.waitForTimeout(1000); await page.locator('#mynotes-box').fill(words); await page.waitForTimeout(1300); await page.locator('#mynotes-make').click(); await page.waitForURL('**/r/**'); const reel = page.url();
    step = 'wait for it'; await page.locator('.reel button:visible', { hasText: /^\s*Play\s*$/ }).first().waitFor({ timeout: 60000 }); await page.waitForTimeout(2500);
    const box = await page.locator('#mynotes-box').isVisible() && await page.locator('#mynotes-make').isEnabled(), send = await page.locator('[data-send-it]:visible').allInnerTexts();
    say(box && send.length > 0 && send.every((key) => one(key) === (kind === 'bill' ? 'Send this reel' : 'Send it')), `${way} ${kind}: beside the reel stands the box (${box}); its key says "${send.map(one).join('", "')}"`);
    await page.screenshot({ path: `${out}/maker-${way}-${kind}.png` });
    step = 'open it as somebody else'; const other = await open(way); await other.page.goto(reel.split('#')[0]); await other.page.waitForTimeout(2500); const all = await other.page.content(), told = bits.filter((bit) => all.includes(bit)), title = await other.page.title(); say(!told.length && title === 'Pixel Reel', `${way} ${kind}: whoever is sent it finds ${told.length ? told.join(', ') : 'nothing typed'}, under the name "${title}"`);
    if (other.faults.length) say(false, `${way} ${kind}: their page complained: ${other.faults.join(' / ')}`); await other.context.close();
  } catch (fault) { say(false, `${way} ${kind}, at "${step}": ${fault.message.split('\n')[0]}`); await page.screenshot({ path: `${out}/stuck-${way}-${kind}.png` }); }
  if (faults.length) say(false, `${way} ${kind}: the page complained: ${faults.join(' / ')}`); await context.close();
}

const seen = new Set(), queue = ['/', '/plans', '/you', '/app', '/how', '/examples', '/privacy', '/terms', '/sign-in', '/account/delete', '/press', '/bank', '/stop', '/no-such-page'];
while (queue.length) { const path = queue.shift(); if (seen.has(path)) continue; const got = await fetch(site + path); if (!/html/.test(got.headers.get('content-type') ?? '')) continue; seen.add(path); if (path.startsWith('/watch')) continue; for (const [, to] of (await got.text()).matchAll(/href="(\/[^"#?]*)/g)) if (!/\.[a-z0-9]{2,5}$/.test(to) && !/^\/(?:r|bottle|v)\//.test(to)) queue.push(to); }
const films = [...seen].filter((path) => path.startsWith('/watch')), pages = [...[...seen].filter((path) => !path.startsWith('/watch')), ...films.filter((_, i) => i % 16 === 0)], jobs = ['iphone', 'laptop'].flatMap((way) => pages.map((path) => [way, path])), total = jobs.length; let well = 0;
const looks = async (way, path, base = site) => { const { context, page, faults } = await open(way); try {
  await page.goto(base + path); await page.evaluate(() => document.fonts.ready.then(() => 1)); await page.waitForTimeout(700);
  const got = await page.evaluate(() => { const root = document.documentElement, on = (el) => { const b = el.getBoundingClientRect(); return b.width > 4 && b.height > 4 && b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }); };
    return { over: root.scrollWidth - root.clientWidth, broken: [...document.images].filter((i) => i.complete && !i.naturalWidth && i.src).map((i) => i.src), words: document.querySelector('main')?.innerText.trim().length ?? 0, junk: (document.body.innerText.match(/\{\{|undefined|\bNaN\b|\[object/) ?? [])[0] ?? '',
      covered: [...document.querySelectorAll('a[href], button, input, textarea')].filter((el) => !el.disabled && on(el)).filter((el) => { const b = el.getBoundingClientRect(), top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return top && !(el === top || el.contains(top) || top.contains(el) || el.closest('label')?.contains(top)); }).map((el) => (el.id || el.className || el.textContent).toString().slice(0, 40)),
      widest: root.scrollWidth > root.clientWidth ? [...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > root.clientWidth + 1 && el.checkVisibility()).slice(0, 4).map((el) => `${el.tagName}.${el.className} to ${Math.round(el.getBoundingClientRect().right)}`) : [] }; });
  const bad = [...got.over > 0 ? [`${got.over} wider than the screen (${got.widest.join(', ')})`] : [], ...got.broken.length ? [`broken pictures ${got.broken}`] : [], ...got.words < 40 ? ['hardly a word'] : [], ...got.junk ? [`says ${got.junk}`] : [], ...got.covered.length ? [`covered: ${got.covered}`] : [], ...faults.length ? [`complained: ${faults.join(' / ')}`] : []];
  return bad;
} catch (fault) { return [fault.message.split('\n')[0]]; } finally { await context.close(); } };

await Promise.all([pays('iphone'), pays('laptop'), asks('iphone', 'bill', BILL, ['Potts', '84.10', 'Council tax reminder']), asks('laptop', 'bill', BILL, ['Potts', '84.10', 'Council tax reminder'])]);
await Promise.all([pays('android'), asks('iphone', 'question', 'how do bees find their way home', ['how do bees find']), asks('laptop', 'question', 'why do bees dance in a hive', ['why do bees dance in']), asks('android', 'bill', BILL, ['Potts', '84.10'])]);
await Promise.all(Array.from({ length: 5 }, async () => { for (let job; (job = jobs.shift());) { const bad = await looks(...job); if (bad.length) say(false, `${job.join(' ')}: ${bad.join('; ')}`); else well++; } }));
console.log(`looks: ${well} of ${total} well`);
console.log(`live's own /bank on a laptop: ${(await looks('laptop', '/bank', 'https://pixelreel.pro')).join('; ') || 'well'}`);
await pause(100); await safari.close(); await chrome.close(); console.log(`${wrong} wrong`); process.exit(wrong ? 1 : 0);
