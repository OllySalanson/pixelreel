// The scenes under a reel, as whoever made it prints them, and as anybody else does: the same words on paper.
//   node scripts/visit.mjs scripts/visit-line-print.mjs <folder> --stand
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


const { page, id, context } = await open('print');
const paper = async (on, name) => {
  await on.emulateMedia({ media: 'print' });
  await on.pdf({ path: `${out}/${name}.pdf`, preferCSSPageSize: true });
  await on.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  return on.evaluate(() => [...document.querySelectorAll('#sheet-list > li')].map((li) => { const p = li.querySelector('p:last-of-type'), box = p.getBoundingClientRect(), style = getComputedStyle(p.querySelector('span') ?? p); return `${p.innerText.trim()} | ${Math.round(box.width)}x${Math.round(box.height)} | ${style.fontSize} ${style.color} ${style.textDecorationLine}`; }));
};
const hers = await paper(page, 'hers');
const other = await browser.newContext({ ...PHONE, locale: 'en-GB', timezoneId: 'Europe/London' });
const theirs = await other.newPage();
await theirs.goto(`${site}/r/${id}`);
await theirs.waitForSelector('#sheet-list > li');
await theirs.waitForTimeout(800);
const others = await paper(theirs, 'theirs');
console.log(`on paper, hers and anybody else's are ${JSON.stringify(hers) === JSON.stringify(others) ? 'the same' : 'NOT the same'}`);
for (const [n, line] of hers.entries()) console.log(`${line}   ::   ${others[n]}`);
writeFileSync(`${out}/steps.json`, JSON.stringify(steps));
await context.close();
await browser.close();
