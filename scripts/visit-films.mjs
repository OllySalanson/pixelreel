// Watches two of the site's films as a visitor does, by a laptop's Chromium and an iPhone's WebKit, and takes the picture just before each
// thing's words are heard and just after, by the clock of the sound itself.
import { readFileSync } from 'node:fs';
import { chromium, devices, webkit } from 'playwright';
import { spokenAt } from '../src/said.js';

const [site, out] = process.argv.slice(2);
const FILMS = [['explain-a-github-repo', '/watch/explain-a-github-repo']], SCENES = 1;   // the first scene only: the rest were seen the time before
const read = (name, file) => JSON.parse(readFileSync(new URL(`../reels/${name}/${file}`, import.meta.url), 'utf8'));

async function watch(browser, kind, look, [name, at]) {
  const context = await browser.newContext({ ...look, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => {
    localStorage.setItem('pixelreel-count', 'off');
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) { if (/\.mp3/.test(this.currentSrc || this.src)) window.heard = this; return play.apply(this, args); };
  });
  const page = await context.newPage(), wrong = [];
  page.on('pageerror', (err) => wrong.push(err.message));
  await page.goto(new URL(at, site).href, { waitUntil: 'load' });
  if (name === 'site-offline') await page.locator('.poster[data-reel="site-offline"]').click();
  const reel = name === 'site-offline' ? page.locator('.reel:visible').first() : page.locator(`.reel[data-reel="${name}"]`);
  await page.waitForTimeout(1500);
  const big = reel.locator('.reel-big:visible, .reel-play:visible').first();   // where the page has its one Play in the panel, that one
  const heard = () => page.evaluate(() => Boolean(window.heard));
  if (!(await heard())) {
    const there = await big.waitFor({ state: 'visible', timeout: 15_000 }).then(() => true, () => false);
    console.log(`${kind} ${name}: Play is ${there ? 'there' : 'not there'}, class "${await reel.getAttribute('class')}"`);
    if (there && !(await heard())) await big.click();
    if (!(await page.waitForFunction(() => window.heard, null, { timeout: 12_000, polling: 50 }).then(() => true, () => false))) { await page.screenshot({ path: `${out}/unheard-${kind}-${name}.png` }); console.log(`${kind} ${name}: no sound 6 s after Play; class "${await reel.getAttribute('class')}", keys "${(await reel.locator('.reel-keys').innerText()).replace(/\s+/g, ' ')}", asked ${await page.evaluate(() => document.documentElement.dataset.asked ?? 'no')}`); }
  }
  const { scenes } = read(name, 'reel.json'), { clips } = read(name, 'audio/manifest.json');
  let shots = 0;
  for (const [i, scene] of scenes.slice(0, SCENES).entries()) {
    const say = scene.say ?? scene.caption, clip = clips.find(({ text }) => text === say), moves = scene.picture.moves ?? [];
    const words = spokenAt(moves.map((m) => m.cue ?? ''), say, clip.seconds, { inOrder: false, said: clip.said });
    const times = moves.flatMap((m, j) => (words[j] === null ? [] : [[Math.max(0.1, words[j] - 0.45), 'before', m], [Math.min(clip.seconds - 0.2, words[j] + 0.9), 'after', m]])).sort((a, b) => a[0] - b[0]);
    const began = await page.waitForFunction((file) => window.heard?.currentSrc.includes(file) && window.heard.currentTime > 0, clip.file, { timeout: i ? 30_000 : 15_000, polling: 50 }).then(() => true, () => false);
    if (!began) { console.log(`${kind} ${name} scene ${i + 1}: its sound was never heard`); continue; }
    for (const [time, when, move] of times) {
      const now = () => page.evaluate((file) => (window.heard.currentSrc.includes(file) ? window.heard.currentTime : -1), clip.file);
      await page.waitForFunction(([file, t]) => !window.heard.currentSrc.includes(file) || window.heard.currentTime >= t, [clip.file, time], { timeout: 30_000, polling: 30 }).catch(() => {});
      const from = await now();
      await reel.locator('.reel-screen').screenshot({ path: `${out}/${kind}-${name}-${i + 1}-${String(Math.round(time * 10)).padStart(3, '0')}-${when}-${move.do}.jpg`, type: 'jpeg', quality: 55 }).catch((err) => console.log(err.message.split('\n')[0]));
      console.log(`${kind} ${name} ${i + 1} "${move.cue}" ${move.do} ${when}: words at ${words[moves.indexOf(move)]}, taken between ${from.toFixed(2)} and ${(await now()).toFixed(2)}`);
      shots++;
    }
  }
  console.log(`${kind} ${name}: ${shots} pictures, page errors: ${wrong.length ? wrong.join(' | ') : 'none'}`);
  await context.close();
}

const laptop = await chromium.launch(), phone = await webkit.launch();
for (const film of FILMS) await Promise.all([watch(laptop, 'laptop', { viewport: { width: 1000, height: 800 } }, film), watch(phone, 'iphone', devices['iPhone 13'], film)].map((one) => one.catch((err) => console.log(`did not finish: ${err.message.split('\n')[0]}`))));
await Promise.all([laptop.close(), phone.close()]);
