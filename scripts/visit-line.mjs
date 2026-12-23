// A visit to a reel's page as whoever made it, on the stand, to change a line of it (scripts/visit.mjs): each way of doing it, a picture of every
// step, and what there is to press in each (steps.json), at a phone's width.
//   node scripts/visit.mjs scripts/visit-line.mjs <folder> --stand
/* global document, innerHeight, innerWidth, getComputedStyle, scrollTo, scrollY */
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

async function walk(way) {
  const context = await browser.newContext({ ...PHONE, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  page.on('pageerror', (fault) => console.log(`FAULT ${way}: ${fault.message}`));
  page.on('console', (line) => { if (line.type() === 'error') console.log(`${way}: ${line.text()}`); });
  const { id } = await made(page);
  const shot = async (name, more = {}) => {
    await page.screenshot({ path: `${out}/${way}-${name}.png` });
    steps[`${way}-${name}`] = { press: await pressables(page), ...more };
  };
  const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 20_000 });
  const scene = (n) => until((number) => document.querySelector('.reel-title').textContent.startsWith(`${number}.`), n);
  const words = () => page.evaluate(() => document.querySelector('.reel-words > p.on')?.innerText);
  await page.goto(`${site}/r/${id}?way=${way}`);
  await until(() => document.querySelector('.reel.can-change'));
  await page.waitForTimeout(500);
  await shot('1-before-play');
  await page.tap('.reel-play');
  await page.tap('.reel-next'); await page.tap('.reel-next');
  await scene(3);
  await page.waitForTimeout(4500);
  await shot('2-hears-it');
  // the scenes under the reel, a screen at a time
  for (const [n, top] of [[3, 700], [4, 1400], [5, 2100]]) {
    await page.evaluate((y) => scrollTo(0, y), top);
    await page.waitForTimeout(250);
    await shot(`${n}-further-down`);
  }
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(300);
  if (await page.evaluate(() => document.querySelector('.reel').classList.contains('is-playing'))) await page.tap('.reel-play');
  while (!(await page.evaluate(() => document.querySelector('.reel-title').textContent)).startsWith('3.')) await page.tap('.reel-back');
  if (way === 'b') {
    await page.locator('#sheet-list > li').nth(2).scrollIntoViewIfNeeded();
    await page.locator('#sheet-list > li').nth(2).evaluate((li) => scrollTo(0, li.getBoundingClientRect().top + scrollY - 140));
    await page.waitForTimeout(300);
    await shot('6-the-line');
    await page.locator('#sheet-list > li').nth(2).locator('.sheet-line').tap();
  } else if (way === 'a') {
    // the word itself, under the picture
    const at = await page.evaluate(() => {
      const p = document.querySelector('.reel-words > p.on'), range = document.createRange(), node = [...p.childNodes].flatMap((n) => (n.nodeType === 3 ? [n] : [...n.childNodes])).find((n) => n.textContent.includes('Monday'));
      range.setStart(node, node.textContent.indexOf('Monday')); range.setEnd(node, node.textContent.indexOf('Monday') + 6);
      const box = range.getBoundingClientRect();
      return [box.left + box.width / 2, box.top + box.height / 2];
    });
    await page.touchscreen.tap(...at);
  } else await page.tap('.reel-change');
  await until(() => document.querySelector('.line-form'));
  await page.waitForTimeout(400);
  await shot('7-opened');
  if (way === 'c') {
    await page.locator('.line-word', { hasText: 'Monday' }).tap();
    await page.waitForTimeout(300);
    await shot('8-one-word');
    await page.locator('.line-word-box').pressSequentially('Tuesday', { delay: 60 });
  } else {
    if (way === 'b') await page.locator('.line-box').evaluate((box) => { const from = box.value.indexOf('Monday'); box.setSelectionRange(from, from + 6); });
    console.log(`${way}: picked out: ${await page.locator('.line-box').evaluate((box) => box.value.slice(box.selectionStart, box.selectionEnd))}`);
    await page.keyboard.type('Tuesday', { delay: 60 });
  }
  await page.waitForTimeout(300);
  await shot('9-typed');
  await page.tap('.line-go');
  await page.waitForTimeout(500);
  await shot('10-reading');
  const pressed = Date.now();
  await until(() => !document.querySelector('.line-form'));
  console.log(`${way}: heard ${((Date.now() - pressed + 500) / 1000).toFixed(1)} s after the press`);
  await page.waitForTimeout(1500);
  await shot('11-heard');
  console.log(`${way}: now under the picture: ${await words()}`);
  await page.waitForTimeout(6500);
  await shot('12-after');
  console.log(`${way}: still playing: ${await page.evaluate(() => document.querySelector('.reel').classList.contains('is-playing'))}, at ${await page.evaluate(() => document.querySelector('.reel-title').textContent)}`);
  const play = await page.evaluate(async (at) => (await fetch(`/r/${at}/play.json`)).json(), id);
  console.log(`${way}: everybody with the link: ${play.reel.scenes[2].say} / ${play.reel.scenes[2].caption} / ${play.reel.scenes[2].picture.heading}`);
  await context.close();
}

const ways = await Promise.allSettled(['a', 'b', 'c'].map(walk));
for (const [i, one] of ways.entries()) if (one.status === 'rejected') console.log(`FAULT ${'abc'[i]}: ${one.reason.message}`);
writeFileSync(`${out}/steps.json`, JSON.stringify(steps, null, 1));
await browser.close();
