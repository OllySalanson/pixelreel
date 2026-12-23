// A visit to a reel's page as whoever made it, on the stand, to change a line of it (scripts/visit.mjs): a picture of every step
// from each place it is begun, and what there is to press in each (steps.json), at a phone's width.
//   node scripts/visit.mjs scripts/visit-line.mjs <folder> --stand
/* global document, innerHeight, innerWidth, getComputedStyle, scrollTo, scrollY, NodeFilter, visualViewport */
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const [site, out] = process.argv.slice(2);
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const steps = {};

/** What there is to press on the screen as it stands, with its words and where it is. */
const pressables = (page) => page.evaluate(() => [...document.querySelectorAll('a, button, textarea, input, summary, .reel-seek, .reel-words > p.on, .watch-what')].flatMap((at) => {
  const box = at.getBoundingClientRect(), style = getComputedStyle(at);
  if (box.width < 4 || box.height < 4 || style.visibility === 'hidden' || at.disabled || box.bottom < 60 || box.top > innerHeight - 8 || box.left >= innerWidth) return [];
  const middle = document.elementFromPoint(box.left + box.width / 2, Math.min(innerHeight - 2, Math.max(1, box.top + box.height / 2)));
  if (!middle || !(at === middle || at.contains(middle) || middle.contains(at))) return [];
  const says = (at.getAttribute('aria-label') || at.innerText || at.value || at.placeholder || at.className).replace(/\s+/g, ' ').trim();
  return [{ is: at.tagName.toLowerCase(), says: says.slice(0, 140), at: [box.left, box.top, box.width, box.height].map(Math.round) }];
}));

async function made(page) {
  await page.goto(site);
  const answer = await page.evaluate(async () => {
    const got = await (await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: ['first morning at the cafe, for new staff'] }) })).json();
    localStorage.setItem('pixelreel-mine', JSON.stringify([{ id: got.id, title: got.title, key: got.key, made: Date.now(), seen: 0 }]));
    return got;
  });
  for (;;) {
    const { state } = await page.evaluate(async (id) => (await fetch(`/r/${id}/play.json`)).json(), answer.id);
    if (state === 'ready') return answer;
    if (state === 'failed') throw new Error('the reel was not made');
    await page.waitForTimeout(1000);
  }
}

async function open(name, more = {}) {
  const context = await browser.newContext({ ...PHONE, locale: 'en-GB', timezoneId: 'Europe/London', ...more });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  page.on('pageerror', (fault) => console.log(`FAULT ${name}: ${fault.message}`));
  page.on('console', (line) => { if (line.type() === 'error') console.log(`${name}: ${line.text()}`); });
  const { id } = await made(page);
  const shot = async (step) => {
    await page.screenshot({ path: `${out}/${step}.png` });
    steps[step] = { press: await pressables(page) };
  };
  const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 30_000 });
  const scene = (n) => until((number) => document.querySelector('.reel-title').textContent.startsWith(`${number}.`), n);
  const settled = () => page.waitForTimeout(400);
  await page.goto(`${site}/r/${id}`);
  await until(() => document.querySelector('.reel.can-change'));
  await settled();
  return { context, page, id, shot, until, scene, settled };
}

/** Where a word stands on the screen, inside what `selector` names. */
const wordIn = (page, selector, word) => page.evaluate(([at, looked]) => {
  const walker = document.createTreeWalker(document.querySelector(at), NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const from = node.textContent.indexOf(looked);
    if (from < 0) continue;
    const range = document.createRange();
    range.setStart(node, from); range.setEnd(node, from + looked.length);
    const box = range.getBoundingClientRect();
    return [box.left + box.width / 2, box.top + box.height / 2];
  }
  return null;
}, [selector, word]);
const pickedOut = (page) => page.locator('.line-box').evaluate((box) => box.value.slice(box.selectionStart, box.selectionEnd));

// ---- hears the wrong word, and presses it, under the picture
async function hears() {
  const { context, page, id, shot, until, scene, settled } = await open('hears');
  await shot('before-play');
  await page.tap('.reel-play'); await page.tap('.reel-next'); await page.tap('.reel-next');
  await scene(3);
  await page.waitForTimeout(4500);
  await shot('hears');
  for (const [n, top] of [[1, 700], [2, 1400], [3, 2100]]) { await page.evaluate((y) => scrollTo(0, y), top); await page.waitForTimeout(250); await shot(`down-${n}`); }
  await page.evaluate(() => scrollTo(0, 0));
  await settled();
  if (await page.evaluate(() => document.querySelector('.reel').classList.contains('is-playing'))) await page.tap('.reel-play');
  while (!(await page.evaluate(() => document.querySelector('.reel-title').textContent)).startsWith('3.')) await page.tap('.reel-back');
  // by the key, with nothing picked out; then a tap on the word in the box, as a phone gives it
  await page.tap('.reel-change');
  await until(() => document.querySelector('.line-form'));
  await settled();
  await shot('opened-by-key');
  console.log(`by the key, picked out: "${await pickedOut(page)}"`);
  const spot = await page.evaluate(() => {   // where Monday stands in the box: measured on a copy of it, as a box gives no place of its words
    const box = document.querySelector('.line-box'), style = getComputedStyle(box), copy = document.createElement('div'), at = box.getBoundingClientRect();
    for (const name of ['font', 'padding', 'letterSpacing', 'wordSpacing', 'lineHeight', 'boxSizing']) copy.style[name] = style[name];
    Object.assign(copy.style, { position: 'fixed', left: `${at.left}px`, top: `${at.top}px`, width: `${at.width}px`, whiteSpace: 'pre-wrap' });
    copy.textContent = box.value; document.body.append(copy);
    const range = document.createRange(), from = box.value.indexOf('Monday');
    range.setStart(copy.firstChild, from); range.setEnd(copy.firstChild, from + 6);
    const word = range.getBoundingClientRect(); copy.remove();
    return [word.left + word.width / 2, word.top + word.height / 2];
  });
  await page.touchscreen.tap(...spot);
  await settled();
  console.log(`one tap on it in the box, picked out: "${await pickedOut(page)}"`);
  await shot('word-tapped');
  await page.tap('.line-leave');
  // and by the word itself, under the picture
  await page.touchscreen.tap(...await wordIn(page, '.reel-words > p.on', 'Monday'));
  await until(() => document.querySelector('.line-form'));
  await settled();
  console.log(`by the word, picked out: "${await pickedOut(page)}"`);
  await shot('opened-by-word');
  await page.tap('.line-go'); await settled();
  console.log(`Change it with nothing typed: the box ${await page.evaluate(() => (document.querySelector('.line-form') ? 'stays' : 'goes'))}, picked out: "${await pickedOut(page)}"`);
  await page.keyboard.type('Tuesday', { delay: 60 });
  await page.waitForTimeout(300);
  await shot('typed');
  // a careless thumb: on the picture, on the strip, on the space bar with the box left, and on another line under the reel
  const now = () => page.evaluate(() => `${document.querySelector('.reel').classList.contains('is-playing') ? 'playing' : 'still'}, ${document.querySelector('.reel-title').textContent}, "${document.querySelector('.line-box')?.value.slice(0, 40)}"`);
  await page.touchscreen.tap(195, 240); await page.waitForTimeout(500);
  console.log(`typed, then the picture pressed: ${await now()}`);
  await page.touchscreen.tap(60, 355); await page.waitForTimeout(500);
  console.log(`then the strip: ${await now()}`);
  await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press('Space'); await page.waitForTimeout(500);
  console.log(`then Space: ${await now()}`);
  await page.evaluate(() => document.querySelector('#sheet-list > li:nth-child(1) .sheet-line').scrollIntoView({ block: 'center' }));
  await page.tap('#sheet-list > li:nth-child(1) .sheet-line'); await page.waitForTimeout(900);
  console.log(`then another line under the reel: ${await now()}, writing in ${await page.evaluate(() => document.activeElement.className)}`);
  await shot('gone-back-to');
  // a phone's keyboard, which the page knows only by its view growing smaller
  await page.evaluate(() => { Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => 500 }); visualViewport.dispatchEvent(new Event('resize')); });
  await page.waitForTimeout(700);
  await shot('typed-over-keyboard');
  console.log(`the foot of the box and its keys, over a keyboard whose top is at 500: ${await page.evaluate(() => Math.round(document.querySelector('.line-form').getBoundingClientRect().bottom))}, and its top ${await page.evaluate(() => Math.round(document.querySelector('.line-form').getBoundingClientRect().top))}`);
  await page.evaluate(() => { delete visualViewport.height; scrollTo(0, 0); });
  await settled();
  await page.tap('.line-go');
  await page.waitForTimeout(250);
  await shot('saving');
  const pressed = Date.now();
  await until(() => !document.querySelector('.line-form'));
  console.log(`heard ${((Date.now() - pressed + 250) / 1000).toFixed(1)} s after the press`);
  await page.waitForTimeout(1500);
  await shot('heard');
  await page.waitForTimeout(6500);
  await shot('after');
  console.log(`still playing: ${await page.evaluate(() => document.querySelector('.reel').classList.contains('is-playing'))}, at ${await page.evaluate(() => document.querySelector('.reel-title').textContent)}`);
  const play = await page.evaluate(async (at) => (await fetch(`/r/${at}/play.json`)).json(), id);
  console.log(`everybody with the link: ${play.reel.scenes[2].say} / ${play.reel.scenes[2].caption} / ${JSON.stringify(play.reel.scenes[2].picture.things?.map((thing) => thing.label))}`);
  await page.tap('.reel-putback');
  await until(() => /Back as it was/.test(document.querySelector('.reel-change-says').textContent));
  await page.waitForTimeout(1200);
  await shot('put-back');
  const playing = () => page.evaluate(() => document.querySelector('.reel').classList.contains('is-playing'));
  const first = await playing(); await page.keyboard.press('k'); await page.waitForTimeout(400); const then = await playing();
  await page.keyboard.press('k'); await page.waitForTimeout(400);
  console.log(`the reel's own key K, once it is done: ${first} ${then} ${await playing()}, and its picture ${await page.evaluate(() => (document.querySelector('.reel canvas').inert ? 'STILL HELD' : 'let go'))}`);
  await context.close();
}

// ---- hears it, and by the time the thumb is there the next line has begun; and remembers it only at the end
async function late() {
  const { context, page, shot, until, scene, settled } = await open('late');
  await page.tap('.reel-play');
  for (let i = 0; i < 3; i++) await page.tap('.reel-next');
  await scene(4);
  await page.waitForTimeout(3000);
  await shot('late');
  await page.tap('.reel-change');
  await until(() => document.querySelector('.line-form'));
  await settled();
  await shot('late-opened');
  await page.tap('.line-leave');
  await page.tap('.reel-back');
  await page.waitForTimeout(1200);
  await shot('late-back');
  await page.tap('.reel-change');   // and at once, as the next line begins: the one meant is the one just gone
  await until(() => document.querySelector('.line-form'));
  await page.waitForTimeout(1200);
  await shot('late-back-opened');
  await page.tap('.line-leave');
  // Back while it plays, and at once the words: the line gone back to
  await page.tap('.reel-next'); await page.tap('.reel-play'); await page.waitForTimeout(2500);
  await page.tap('.reel-back'); await page.waitForTimeout(150);
  await page.tap('.reel-change');
  await until(() => document.querySelector('.line-form'));
  console.log(`Back, then at once: ${await page.locator('.line-box').inputValue()}`);
  await page.tap('.line-leave');
  // and the reel gone on by itself a moment ago: the line just gone
  await page.waitForTimeout(2200);
  await page.evaluate(() => { const { player } = document.querySelector('.reel').pixelreel; player.goTo(2, 5600); player.play(); });
  await scene(4);
  await page.waitForTimeout(500);
  await page.tap('.reel-change');
  await until(() => document.querySelector('.line-form'));
  await page.waitForTimeout(1200);
  console.log(`half a second into the bleach: ${await page.locator('.line-box').inputValue()}`);
  await shot('just-late-opened');
  await page.tap('.line-leave');
  await page.tap('.reel-next');
  await page.tap('.reel-next'); await page.tap('.reel-next');
  await page.tap('.reel-play');
  await until(() => document.querySelector('.reel').pixelreel.player.state.ended);
  await page.waitForTimeout(1500);
  await shot('end');
  await page.tap('.reel-change');
  await page.waitForTimeout(1200);
  await shot('end-pressed');
  await page.locator('#sheet-list > li').nth(2).evaluate((li) => scrollTo({ top: li.getBoundingClientRect().top + scrollY - 140, behavior: 'instant' }));
  await settled();
  await shot('end-the-line');
  await page.touchscreen.tap(...await wordIn(page, '#sheet-list > li:nth-child(3) .sheet-line', 'Monday'));
  await until(() => document.querySelector('.line-form'));
  await page.waitForTimeout(1200);
  console.log(`by the word under the reel, picked out: "${await pickedOut(page)}"`);
  await shot('end-opened');
  await context.close();
}

const ways = await Promise.allSettled([hears(), late()]);
for (const [i, one] of ways.entries()) if (one.status === 'rejected') console.log(`FAULT ${['hears', 'late'][i]}: ${one.reason.message}`);
writeFileSync(`${out}/steps.json`, JSON.stringify(steps, null, 1));
await browser.close();
