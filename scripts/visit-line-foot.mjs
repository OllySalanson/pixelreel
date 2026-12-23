// The buttons under a reel for whoever made it, with the row that changes its words and without it: what is on the screen at rest and as it ends.
//   node scripts/visit.mjs scripts/visit-line-foot.mjs <folder> --stand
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

async function made(page, asks) {
  await page.goto(site);
  const answer = await page.evaluate(async (ASKS) => {
    const got = await (await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: [ASKS] }) })).json();
    localStorage.setItem('pixelreel-mine', JSON.stringify([{ id: got.id, title: got.title, key: got.key, made: Date.now(), seen: 0 }]));
    return got;
  }, asks);
  for (;;) {
    const { state } = await page.evaluate(async (id) => (await fetch(`/r/${id}/play.json`)).json(), answer.id);
    if (state === 'ready') return answer;
    if (state === 'failed') throw new Error('the reel was not made');
    await page.waitForTimeout(1000);
  }
}

async function open(name, asks, more = {}) {
  const context = await browser.newContext({ ...PHONE, locale: 'en-GB', timezoneId: 'Europe/London', ...more });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage();
  page.on('pageerror', (fault) => console.log(`FAULT ${name}: ${fault.message}`));
  page.on('console', (line) => { if (line.type() === 'error') console.log(`${name}: ${line.text()}`); });
  const { id } = await made(page, asks);
  const shot = async (step) => {
    await page.screenshot({ path: `${out}/${step}.png` });
    steps[step] = { press: await pressables(page) };
  };
  const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 30_000 });
  const scene = (n) => until((number) => document.querySelector('.reel-title').textContent.startsWith(`${number}.`), n);
  const settled = () => page.waitForTimeout(400);
  await page.goto(`${site}/r/${id}`);
  await until(() => document.querySelector('.reel-change-row'));
  await settled();
  return { context, page, id, shot, until, scene, settled };
}


const jobs = [];
for (const [reel, words] of [['cafe', 'first morning at the cafe, for new staff'], ['sky', 'why does the sky look blue']]) for (const screen of [['small', 320, 568, true], ['short', 320, 700, true], ['narrow', 360, 640, true], ['seven', 375, 667, true], ['phone', 390, 844, true], ['laptop', 1280, 720, false], ['wide', 1366, 768, false]]) jobs.push([reel, words, screen]);
async function look([reel, words, [size, width, height, isMobile]]) {
  const name = `${reel}-${size}`;
  const { page, context, settled } = await open(name, words, { viewport: { width, height }, isMobile, hasTouch: isMobile });
  const feet = () => page.evaluate(() => {
    const foot = (at) => { const one = document.querySelector(at); if (!one) return null; const box = one.getBoundingClientRect(); return box.width && getComputedStyle(one).visibility === 'visible' ? Math.round(box.bottom + scrollY) : null; };
    return { player: foot('.reel'), sendIt: foot('.watch-foot [data-send-it]'), save: foot('#watch-keep'), site: foot('.watch-foot [data-website]'), endSend: foot('.reel-end [data-send-it]') };
  });
  const said = [];
  said.push(`rest ${JSON.stringify(await feet())}`);
  await page.screenshot({ path: `${out}/${name}-rest.png` });
  await page.evaluate(() => document.querySelector('.reel-play').click()); await page.waitForTimeout(300);
  for (let i = 0; i < 4; i++) { await page.evaluate(() => document.querySelector('.reel-next').click()); await page.waitForTimeout(250); }
  await page.waitForFunction(() => /Again/.test(document.querySelector('.reel-play').textContent), undefined, { timeout: 30_000 });
  await settled();
  said.push(`end ${JSON.stringify(await feet())} from ${await page.evaluate(() => scrollY)}`);
  await page.screenshot({ path: `${out}/${name}-end.png` });
  const at = await feet(), over = (size === 'laptop' || size === 'wide' ? Math.max(at.save, at.site) : at.sendIt) - height;
  console.log(`${name} ${width}x${height}: ${over > 0 ? `UNDER THE SCREEN BY ${over}` : `on it, ${-over} to spare`} | ${said.join(' | ')}`);
  await context.close();
}
// five at a time: where a button stands does not hang on how fast the page is
await Promise.all(Array.from({ length: 5 }, async () => { while (jobs.length) await look(jobs.shift()); }));
await browser.close();
