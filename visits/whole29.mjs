// The whole of making a reel to coming back, on what is about to go out: a question on a phone, a letter on a laptop, a friend sent it, and the next day.
import { launch, open, wait } from './lib.mjs';
const out = process.argv[2], browser = await launch(), SITE = 'http://localhost:8790';
let n = 0;
/** What stands on the page as somebody sees it, with anything that sticks out, is cut or is too small to press. */
const look = async (page, who, name) => {
  const seen = await page.evaluate(() => {
    const shown = (e) => { const b = e.getBoundingClientRect(), c = getComputedStyle(e); return e.getClientRects().length && c.visibility !== 'hidden' && Number(c.opacity) > 0.05 && b.width > 1 && b.height > 1; };
    const on = (e) => { const b = e.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; };
    const keys = [...document.querySelectorAll('button, a[href], summary, [role=button]')].filter((e) => shown(e) && on(e));
    const top = (e) => { const b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = Math.min(Math.max(b.y + b.height / 2, 1), innerHeight - 1), at = document.elementFromPoint(x, y); return !at || e.contains(at) || at.contains(e) ? null : `${at.tagName}.${String(at.className?.baseVal ?? at.className).slice(0, 30)}`; };
    return {
      at: location.pathname.replace(/[\w-]{22}/, '<id>') + location.hash.replace(/key=.*/, 'key'), wide: document.documentElement.scrollWidth - innerWidth, tall: document.documentElement.scrollHeight,
      out: [...document.querySelectorAll('main *')].filter((e) => shown(e) && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1) && !e.closest('svg, canvas, .sr, [aria-hidden=true]')).slice(0, 4).map((e) => `${e.tagName}.${String(e.className).slice(0, 40)}`),
      cut: [...document.querySelectorAll('main p, main h1, main h2, main button, main a, dialog[open] *')].filter((e) => shown(e) && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible').slice(0, 4).map((e) => `${e.tagName} "${e.innerText?.slice(0, 40)}"`),
      covered: keys.map((e) => [e.innerText?.trim().slice(0, 24) || e.getAttribute('aria-label'), top(e)]).filter(([, by]) => by).slice(0, 6),
      small: matchMedia('(pointer: coarse)').matches ? keys.filter((e) => { const b = e.getBoundingClientRect(); return (b.height < 30 || b.width < 24) && !e.closest('p, li, footer'); }).slice(0, 5).map((e) => `${e.innerText?.slice(0, 20)} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`) : [],
      says: [...document.querySelectorAll('h1, .reel-title, .reel-words, .mynotes-title, .mynotes-ask, #mynotes-says, .watch-foot .row > *, dialog[open]')].filter((e) => shown(e)).map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 90)).filter(Boolean)
    };
  });
  console.log(`${who} ${++n} ${name}`, JSON.stringify(seen));
  await page.screenshot({ path: `${out}/${String(n).padStart(2, '0')}-${who}-${name}.jpg`, type: 'jpeg', quality: 62 });
};
const ready = (page) => page.waitForFunction(() => document.querySelector('.reel')?.pixelreel?.player && !document.querySelector('.reel').classList.contains('is-waiting'), null, { timeout: 150000 });
const toEnd = async (page) => {
  if (!(await page.evaluate(() => document.querySelector('.reel').pixelreel.player?.playing))) await page.locator('.reel-keys .reel-play').click({ timeout: 6000 }).catch(async () => page.locator('.reel-play').first().click({ timeout: 4000 }).catch((e) => console.log('Play:', e.message.split('\n')[0]))); await wait(2500);
  for (let i = 0; i < 60; i++) { if (await page.evaluate(async () => (await (await fetch(`${location.pathname}/play.json`)).json()).state === 'ready')) break; await wait(2000); }
  await wait(4000); await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; r.seekTo(r.show.line.total - 1500); });
  await page.waitForFunction(() => document.querySelector('.reel').pixelreel.player.ended, null, { timeout: 60000 }).catch(async () => console.log('did not end', await page.evaluate(() => { const r = document.querySelector('.reel').pixelreel; return [r.player.playing, r.player.state?.index, r.audio.src.slice(-24), r.audio.paused]; }))); await wait(5000);
};
const make = async (page, words, who) => {
  await page.goto(`${SITE}/`, { waitUntil: 'load' }); await wait(1500); await look(page, who, 'home');
  await page.locator('#mynotes-box, #make textarea').first().fill(words); await wait(1800); await look(page, who, 'typed');
  await page.locator('#mynotes-make').click({ timeout: 8000 });
  await page.waitForURL(/\/r\//, { timeout: 40000 }); await wait(1200); await look(page, who, 'wait-1s'); await wait(5000); await look(page, who, 'wait-6s');
  await ready(page); await wait(2500); await look(page, who, 'first-lines');
};
const asks = async (page, who) => {   // what stands under the picture and beside it, and Send it
  await page.evaluate(() => document.querySelector('.watch-foot').scrollIntoView({ block: 'center' })); await wait(600); await look(page, who, 'foot');
  await page.locator('.watch-foot [data-send-it]').first().click({ timeout: 6000 }).catch((e) => console.log(who, 'Send it:', e.message.split('\n')[0])); await wait(2500); await look(page, who, 'send');
  await page.keyboard.press('Escape'); await wait(500);
};

{ // a question, on a phone
  const { page } = await open(browser, 390, { more: { serviceWorkers: 'block' } });
  await make(page, 'Why do cats purr?', 'phone');
  await toEnd(page); await look(page, 'phone', 'end'); await asks(page, 'phone');
  await page.evaluate(() => document.querySelector('.mynotes').scrollIntoView({ block: 'center' })); await wait(700); await look(page, 'phone', 'box-under');
  if (await page.locator('.mynotes textarea').first().isVisible()) { await page.locator('.mynotes textarea').first().fill('And why do they knead?'); await wait(1500); await page.locator('#mynotes-make').click({ timeout: 5000 }).catch((e) => console.log(e.message.split('\n')[0])); await wait(2500); await look(page, 'phone', 'asked-more'); } else console.log('phone: no box beside it');
  await page.keyboard.press('Escape'); await page.goto(`${SITE}/yours`, { waitUntil: 'load' }); await wait(2500); await look(page, 'phone', 'yours');
  await page.goto(`${SITE}/`, { waitUntil: 'load' }); await wait(2500); await look(page, 'phone', 'back-home');
}
{ // a letter, on a laptop, and the friend who is sent it
  const { page } = await open(browser, 1366, { more: { serviceWorkers: 'block', viewport: { width: 1366, height: 768 } } });
  await make(page, 'Anytown Council\nCouncil Tax bill\nDear resident,\nYour Council Tax for the year is £1,009.20. You pay it in twelve parts. The next is £84.10, and it is due by 14 January. If you cannot pay, write to us before that day and we will talk about other ways to pay.\nYours faithfully,\nThe Council Tax team', 'laptop');
  await toEnd(page); await look(page, 'laptop', 'end'); await asks(page, 'laptop');
  const link = (await page.url()).split('#')[0];
  for (const [who, size, easier] of [['friend', 390, null], ['narrow-friend', 320, { size: '3', space: '3', font: 'opendyslexic' }], ['tablet-friend', 820, null]]) {
    const { page: theirs } = await open(browser, size, { more: { serviceWorkers: 'block' }, comfort: easier });
    await theirs.goto(link, { waitUntil: 'load' }); await wait(2500); await look(theirs, who, 'opens');
    await theirs.locator('.reel-play').first().click({ timeout: 6000 }).catch((e) => console.log(who, e.message.split('\n')[0])); await wait(3000); await look(theirs, who, 'plays');
    await toEnd(theirs); await look(theirs, who, 'end');
    await theirs.evaluate(() => scrollTo(0, document.querySelector('.watch-foot')?.getBoundingClientRect().top + scrollY - 200)); await wait(700); await look(theirs, who, 'under');
  }
}
await browser.close();
