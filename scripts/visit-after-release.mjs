// A visit (scripts/visit.mjs) after a release, as a visitor on a phone, on an iPhone's engine and on a laptop: the first screen,
// a thing to try pressed and its ready reel played aloud to its end, then an example's page. Says what it saw, with pictures.
/* global document */
import { chromium, devices, webkit } from 'playwright';

const [site, out] = process.argv.slice(2);
const wait = (ms) => new Promise((wake) => setTimeout(wake, ms));
const browsers = { chromium: await chromium.launch(), webkit: await webkit.launch() };
const visitors = [
  { name: 'phone', with: 'chromium', is: devices['Pixel 7'] },
  { name: 'iphone', with: 'webkit', is: devices['iPhone 13'] },
  { name: 'laptop', with: 'chromium', is: { viewport: { width: 1366, height: 768 } } }
];
const now = (page) => page.evaluate(() => {
  const it = document.querySelector('main .reel')?.pixelreel;
  return { playing: Boolean(it?.player?.playing), talking: Boolean(it && !it.audio.paused && it.audio.currentTime > 0 && !it.audio.src.includes('silence')), clock: document.querySelector('main .reel-time')?.textContent ?? '',
    title: document.querySelector('h1')?.textContent.trim(), words: [...document.querySelectorAll('main .reel-words p.on')].map((p) => p.textContent.trim()).join(' ').slice(0, 80), wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});

async function visit({ name, with: engine, is }) {
  const lines = [], wrong = [], context = await browsers[engine].newContext({ ...is, locale: 'en-GB', timezoneId: 'Europe/London' });
  await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
  const page = await context.newPage(), from = Date.now(), at = () => `${((Date.now() - from) / 1000).toFixed(1)} s`;
  const say = (text) => lines.push(`     ${at()} ${text}`), press = (where) => (is.hasTouch ? where.tap({ timeout: 15_000 }) : where.click({ timeout: 15_000 }));
  page.on('pageerror', (fault) => { wrong.push('a script broke'); say(`FAULT ${fault.message.slice(0, 200)}`); });
  page.on('response', (answer) => { if (answer.status() >= 400 && answer.url().startsWith(site)) { wrong.push('something refused'); say(`${answer.status()} ${answer.url().slice(site.length, site.length + 60)}`); } });
  const till = async (what, seconds) => { for (const end = Date.now() + seconds * 1000; Date.now() < end; await wait(150)) { const is = await now(page).catch(() => null); if (is && what(is)) return is; } return null; };
  const shot = (what) => page.screenshot({ path: `${out}/${name}-${what}.png` });
  const played = async (what) => {
    const well = await till((is) => is.playing && is.talking, 40);
    say(`${what}: ${well ? 'playing and read aloud' : `NOT PLAYING ${JSON.stringify(await now(page).catch(() => 'gone'))}`}`);
    if (!well) wrong.push(`${what} did not play`);
    return well;
  };
  try {
    await page.goto(site); await wait(1500); await shot('1-home');
    const home = await now(page); say(`home: ${home.title}${home.wide > 0 ? `, ${home.wide} PIXELS TOO WIDE` : ''}`); if (home.wide > 0) wrong.push('home is too wide');
    const thing = page.locator('.mynotes-try-one:visible').first(), words = (await thing.textContent()).trim();
    await press(thing); say(`pressed: ${words}`);
    if (!await page.waitForURL(/\/r\/[^/]+/, { timeout: 4000 }).then(() => true, () => false)) { await press(page.locator('#mynotes-make')); await page.waitForURL(/\/r\/[^/]+/, { timeout: 25_000 }); say('and Make it'); }
    let well = await till((is) => is.playing, 6);
    if (!well) { await press(page.locator('main .reel-big').first()); say('and Play'); }
    well = await played('the ready reel');
    await wait(6000); await shot('2-ready-reel'); const mid = await now(page); say(`"${mid.title}", ${mid.clock}: ${mid.words}${mid.wide > 0 ? `, ${mid.wide} PIXELS TOO WIDE` : ''}`); if (mid.wide > 0) wrong.push('the reel page is too wide');
    const ended = well && await till((is) => !is.playing, 110);
    say(ended ? `it ended: ${ended.clock}` : 'IT NEVER ENDED'); if (!ended) wrong.push('the ready reel never ended');
    await wait(1200); await shot('3-its-end');
    await page.goto(`${site}/watch/volcano`); await till((is) => is.title, 10);
    await press(page.locator('main .reel-big').first()); await played('the example'); await wait(3000); await shot('4-example');
  } catch (fault) { wrong.push(fault.message.split('\n')[0].slice(0, 160)); await shot('wrong').catch(() => {}); }
  await context.close();
  console.log(`${wrong.length ? 'WRONG' : 'ok   '} ${name}${wrong.length ? `: ${[...new Set(wrong)].join('; ')}` : ''}\n${lines.join('\n')}`);
  return !wrong.length;
}

const version = await fetch(`${site}/version`).then((answer) => answer.json()).catch(() => ({}));
console.log(`the version served: ${version.commit ?? 'not said'}`);
const went = await Promise.all(visitors.map(visit));
await Promise.all(Object.values(browsers).map((browser) => browser.close()));
process.exitCode = went.every(Boolean) ? 0 : 1;
