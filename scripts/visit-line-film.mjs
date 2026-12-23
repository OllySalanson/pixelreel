// The film of a line being changed (scripts/visit.mjs), on the stand: whoever made the reel hears the wrong word, presses it, types the right one and
// hears that line again; and somebody else, on a phone of their own, opens the link they were sent the day before. Each is one film without
// sound, with the moments its lines are said in marks.json, to put the voice to.
//   node scripts/visit.mjs scripts/visit-line-film.mjs <folder> --stand
/* global document, addEventListener, requestAnimationFrame */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [site, out] = process.argv.slice(2);
const PHONE = { viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-GB', timezoneId: 'Europe/London' };
execFileSync('sudo', ['apt-get', 'install', '-y', '-q', '--no-install-recommends', 'ffmpeg'], { stdio: 'ignore' });
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const marks = {};

/** Films a page: { mark, stop }, every frame it draws kept with its moment, and put together at 30 a second. */
async function film(page, name) {
  const cdp = await page.context().newCDPSession(page), frames = [], dir = join(out, `frames-${name}`);
  mkdirSync(dir);
  let from = null, over = false;   // over: a last frame may come after it is stopped
  marks[name] = {};
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    if (over) return;
    const file = `${String(frames.length).padStart(5, '0')}.jpg`;
    writeFileSync(join(dir, file), Buffer.from(data, 'base64'));
    from ??= metadata.timestamp;
    frames.push({ file, at: metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 780, maxHeight: 1520 });
  return {
    mark(what) { marks[name][what] = Number((Date.now() / 1000 - (from ?? Date.now() / 1000)).toFixed(2)); },
    async stop() {
      over = true;
      await cdp.send('Page.stopScreencast');
      const end = Date.now() / 1000;
      const list = frames.flatMap(({ file, at }, i) => [`file '${file}'`, `duration ${Math.max(0.001, (frames[i + 1]?.at ?? end) - at).toFixed(4)}`]);
      writeFileSync(join(dir, 'list.txt'), `${list.join('\n')}\nfile '${frames.at(-1).file}'\n`);
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), '-vf', 'fps=30,scale=780:1520:flags=neighbor,format=yuv420p', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', join(out, `${name}.mp4`)]);
      rmSync(dir, { recursive: true });
      marks[name].frames = frames.length;
    }
  };
}

/** A thumb on the glass: a ring where it presses, which goes as it lifts. */
const thumb = (page) => page.addInitScript(() => {
  addEventListener('pointerdown', ({ clientX, clientY }) => {
    const ring = document.createElement('i');
    ring.setAttribute('aria-hidden', 'true');
    Object.assign(ring.style, { position: 'fixed', zIndex: 999, left: `${clientX - 27}px`, top: `${clientY - 27}px`, width: '54px', height: '54px', boxSizing: 'border-box', borderRadius: '50%', border: '4px solid #ff6b4a', background: 'rgba(255,107,74,.35)', pointerEvents: 'none', transition: 'opacity .5s .35s' });
    document.documentElement.append(ring);
    requestAnimationFrame(() => requestAnimationFrame(() => { ring.style.opacity = 0; }));
    setTimeout(() => ring.remove(), 1000);
  }, { capture: true });
});
const title = (page, n) => page.waitForFunction((number) => document.querySelector('.reel-title').textContent.startsWith(`${number}.`), n, { timeout: 30_000 });
const wordAt = (page, selector, word) => page.evaluate(([at, looked]) => {
  const node = [...document.querySelector(at).childNodes].flatMap((one) => (one.nodeType === 3 ? [one] : [...one.childNodes])).find((one) => one.textContent.includes(looked)), range = document.createRange();
  range.setStart(node, node.textContent.indexOf(looked)); range.setEnd(node, node.textContent.indexOf(looked) + looked.length);
  const box = range.getBoundingClientRect();
  return [box.left + box.width / 2, box.top + box.height / 2];
}, [selector, word]);
async function phone(mine) {
  const context = await browser.newContext(PHONE);
  await context.addInitScript((one) => { localStorage.setItem('pixelreel-count', 'off'); if (one) localStorage.setItem('pixelreel-mine', JSON.stringify([one])); }, mine);
  const page = await context.newPage();
  page.on('pageerror', (fault) => console.log(`FAULT: ${fault.message}`));
  await thumb(page);
  return page;
}

const setUp = await phone(null);
await setUp.goto(site);
const reel = await setUp.evaluate(async () => (await fetch('/try', { method: 'POST', headers: { 'content-type': 'application/json', 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: ['first morning at the cafe, for new staff'] }) })).json());
for (;;) {
  const { state } = await setUp.evaluate(async (id) => (await fetch(`/r/${id}/play.json`)).json(), reel.id);
  if (state === 'ready') break;
  await setUp.waitForTimeout(1000);
}

// ---- hers
const hers = await phone({ id: reel.id, title: reel.title, key: reel.key, made: Date.now(), seen: 0 });
await hers.goto(`${site}/r/${reel.id}`);
await hers.waitForFunction(() => document.querySelector('.reel.can-change'));
await hers.evaluate(() => document.querySelector('.reel').pixelreel.player.goTo(1));
await hers.tap('.reel-play');
await title(hers, 3);
const one = await film(hers, 'hers');
await hers.waitForTimeout(150);
await hers.evaluate(() => { const { player } = document.querySelector('.reel').pixelreel; player.goTo(2); });   // from the top of its line
one.mark('monday');
await hers.waitForTimeout(3600);
await hers.touchscreen.tap(...await wordAt(hers, '.reel-words > p.on', 'Monday'));
one.mark('pressed');
await hers.waitForSelector('.line-form');
await hers.waitForTimeout(1100);
await hers.keyboard.type('Tuesday', { delay: 150 });
await hers.waitForTimeout(900);
await hers.tap('.line-go');
one.mark('sent');
await hers.waitForFunction(() => !document.querySelector('.line-form'), undefined, { timeout: 30_000 });
one.mark('tuesday');
await hers.waitForTimeout(7600);
await one.stop();
console.log(`changed ${(marks.hers.tuesday - marks.hers.sent).toFixed(1)} s after the press; ${(marks.hers.tuesday - marks.hers.pressed).toFixed(1)} s from the word to hearing it`);

// ---- and theirs, who were sent the link the day before
const theirs = await phone(null);
await theirs.goto(`${site}/r/${reel.id}`);
await theirs.waitForSelector('.reel-play');
await theirs.waitForTimeout(600);
await theirs.evaluate(() => document.querySelector('.reel').pixelreel.player.goTo(1));
await theirs.tap('.reel-play');
const two = await film(theirs, 'theirs');
await theirs.waitForTimeout(150);
await theirs.evaluate(() => { const { player } = document.querySelector('.reel').pixelreel; player.goTo(2); });
two.mark('tuesday');
await theirs.waitForTimeout(6400);
console.log(`theirs can change it: ${await theirs.evaluate(() => Boolean(document.querySelector('.reel.can-change, .reel-change, .sheet-line')))}, and says: ${await theirs.evaluate(() => document.querySelector('.reel-words > p.on').innerText)}`);
await two.stop();
// the few words beside the two phones, in the site's own letters
const words = await (await browser.newContext({ viewport: { width: 880, height: 300 } })).newPage();
await words.goto(site);
for (const [name, lines, size] of [['words-hers', ['Ten to six.', 'Monday is wrong.'], 78], ['words-theirs', ['Her new starter,', 'with the link', 'from yesterday'], 38]]) {
  await words.evaluate(([all, px]) => {
    const card = document.createElement('main');
    card.id = 'card';
    Object.assign(card.style, { width: 'max-content', background: '#8ad0f5', color: '#141b2d', font: `700 ${px}px/1.3 Lexend, sans-serif`, letterSpacing: '-0.01em' });
    card.append(...all.map((line) => Object.assign(document.createElement('div'), { textContent: line })));
    document.body.replaceChildren(card);
    document.body.style.background = '#8ad0f5';
    return document.fonts.ready;
  }, [lines, size]);
  await words.locator('#card').screenshot({ path: `${out}/${name}.png` });
}
writeFileSync(`${out}/marks.json`, JSON.stringify(marks, null, 1));
console.log(JSON.stringify(marks));
await browser.close();
