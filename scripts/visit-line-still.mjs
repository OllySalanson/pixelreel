// Whether anything on a reel's page moves as it opens, for whoever made it and for whoever was sent it: every change in where the player, its
// buttons, the box and Send it stand, frame by frame.
//   node scripts/visit.mjs scripts/visit-line-still.mjs <folder> --stand
/* global document, innerHeight, requestAnimationFrame, performance */
import { chromium } from 'playwright';

const [site, out] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

/** Kept in the page from its first moment: each new place of the parts, with when. */
function watchPlaces() {
  const seen = globalThis.places = [];
  let was = '';
  const foot = (at) => { const one = document.querySelector(at), box = one?.getBoundingClientRect(); return box?.width ? Math.round(box.bottom) : 0; };
  const look = () => {
    if (document.querySelector('.reel-keys')) {
      const box = document.querySelector('.watch-pair > .mynotes')?.getBoundingClientRect();
      const now = `player ${foot('main .reel')} keys ${foot('.reel-keys button')} send ${foot('.watch-foot [data-send-it]')} box ${box?.width ? `${Math.round(box.left)},${Math.round(box.top)}` : 'none'}${document.documentElement.dataset.short === undefined ? '' : ' SHORT'}`;
      if (now !== was) seen.push(`${Math.round(performance.now())} ms ${document.getElementById('watch')?.dataset.state ?? ''}${document.querySelector('.reel-change-row') ? ' +key' : ''}: ${now}`);
      was = now;
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}

const screens = [['phone', 390, 844, true], ['narrow', 360, 640, true], ['laptop', 1280, 720, false], ['small-laptop', 1366, 650, false], ['least', 1366, 641, false]];
const jobs = [];
for (const screen of screens) for (const [reel, comfort] of [['cafe', {}], ...(screen[3] ? [] : [['cafe-dyslexic', { font: 'opendyslexic' }], ['cafe-big', { size: '3' }]])]) jobs.push([reel, 'first morning at the cafe, for new staff', 'maker', screen, comfort]);
const print = [];
async function look([reel, asks, who, [size, width, height, isMobile], comfort]) {
  const name = `${size} ${width}x${height} ${reel} ${who}`;
  const context = await browser.newContext({ viewport: { width, height }, isMobile, hasTouch: isMobile, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript((chosen) => { localStorage.setItem('pixelreel-count', 'off'); localStorage.setItem('pixelreel-comfort', JSON.stringify(chosen)); }, comfort);
  const page = await context.newPage();
  page.on('pageerror', (fault) => console.log(`FAULT ${name}: ${fault.message}`));
  await page.goto(site);
  const { id } = await page.evaluate(async ([words, mine]) => {
    const got = await (await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: [words] }) })).json();
    if (mine) localStorage.setItem('pixelreel-mine', JSON.stringify([{ id: got.id, title: got.title, key: got.key, made: Date.now(), seen: 0 }]));
    return got;
  }, [asks, who === 'maker']);
  for (; reel !== 'making';) {
    const { state } = await page.evaluate(async (one) => (await fetch(`/r/${one}/play.json`)).json(), id);
    if (state === 'ready') break;
    await page.waitForTimeout(500);
  }
  await page.addInitScript(watchPlaces);
  await page.goto(`${site}/r/${id}`);
  await page.waitForFunction((key) => (key ? document.querySelector('.reel-change-row') : document.querySelector('#watch')?.dataset.state === 'ready'), who === 'maker', { timeout: 90_000 });
  await page.waitForTimeout(1200);
  const tag = `${size}-${reel}-${who}`;
  await page.screenshot({ path: `${out}/${tag}.png` });
  let after = '';
  if (reel.startsWith('cafe')) {   // a line changed: whether the player's buttons are still on the screen, with what it says under the words
    await page.evaluate(() => { document.querySelector('.reel-play').click(); document.querySelector('.reel-next').click(); });
    await page.waitForTimeout(500);
    await page.evaluate(() => document.querySelector('.reel-change').click());
    await page.fill('.line-box', 'Come in at the side door at half past six, not seven.');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('.reel-change-says')?.textContent, undefined, { timeout: 30_000 });
    await page.waitForTimeout(500);
    await page.waitForTimeout(700);
    const closed = await page.evaluate(() => document.querySelector('.reel-keys button').getBoundingClientRect().bottom);
    await page.evaluate(() => document.querySelector('.reel-change').click()); await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/${tag}-again.png` });
    await page.click('.line-leave'); await page.waitForTimeout(400);
    if (Math.abs(await page.evaluate(() => document.querySelector('.reel-keys button').getBoundingClientRect().bottom) - closed) > 1) after = ' | LEFT IT, AND IT MOVED';
    after += ` | changed: ${await page.evaluate(() => `keys end ${Math.round(document.querySelector('.reel-keys button').getBoundingClientRect().bottom)} of ${innerHeight}`)}`;
    await page.screenshot({ path: `${out}/${tag}-changed.png` });
  }
  const places = await page.evaluate(() => globalThis.places);
  print.push(`${name}${after}\n${places.slice(0, 16).map((one) => `    ${one}`).join('\n')}`);
  await context.close();
}
await Promise.all(Array.from({ length: 5 }, async () => { while (jobs.length) { const job = jobs.shift(); await look(job).catch((e) => console.log(`FAULT ${job[0]} ${job[3][0]}: ${e.message.split('\n')[0]}`)); } }));
console.log(print.sort().join('\n'));
await browser.close();
