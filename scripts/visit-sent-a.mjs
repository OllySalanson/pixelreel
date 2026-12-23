// A visit that only looks: a reel's link opened by somebody it was sent to, on four machines, live. Nothing is made or sent.
/* global document, innerHeight */
import { chromium, devices, firefox, webkit } from 'playwright';

const [site, out] = process.argv.slice(2);
const REEL = '/r/G8a0ZQ94uCg6uGhiqAwxiw';
const british = { locale: 'en-GB', timezoneId: 'Europe/London' };
const machines = [
  ['iphone', webkit, devices['iPhone 13'], true],
  ['old-iphone', webkit, { ...devices['iPhone SE'] }, false],
  ['android', chromium, devices['Pixel 7'], false],
  ['laptop', chromium, { viewport: { width: 1366, height: 650 } }, true],
  ['laptop-firefox', firefox, { viewport: { width: 1366, height: 650 } }, false]
];
const seen = () => {
  const inView = (el) => { if (!el || !el.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true })) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top), foot: Math.round(r.bottom), whole: r.top >= 0 && r.bottom <= innerHeight }; };
  const q = (s) => document.querySelector(s);
  const p = q('.reel')?.pixelreel;
  return {
    screen: innerHeight, page: document.documentElement.scrollHeight,
    what: inView(q('#watch-what')), bigPlay: inView(q('.reel-big')), playKey: inView(q('.reel-play')), sound: inView(q('.reel-sound')),
    box: inView(q('.mynotes-title')), boxWords: q('.mynotes-title')?.innerText, line: inView(q('.mynotes textarea, .mynotes input')),
    end: inView(q('.reel-end')), own: inView(q('.reel-end [data-own]')), ownWords: q('.reel-end [data-own]')?.innerText,
    words: q('.reel-words p.on')?.innerText, time: q('.reel-time')?.innerText,
    playing: p?.player?.playing, muted: p?.player?.muted, audio: p ? { paused: p.audio.paused, at: p.audio.currentTime, muted: p.audio.muted, volume: p.audio.volume } : null
  };
};
await Promise.all(machines.map(async ([name, engine, look, whole]) => {
  const browser = await engine.launch(name.startsWith('laptop') || engine === webkit ? {} : {});
  try {
    const context = await browser.newContext({ ...british, ...look, ...(whole ? { recordVideo: { dir: `${out}/film-${name}`, size: look.viewport } } : {}) });
    await context.addInitScript(() => localStorage.setItem('pixelreel-count', 'off'));
    const page = await context.newPage();
    page.on('pageerror', (fault) => console.log(`${name} FAULT ${fault.message}`));
    page.on('console', (said) => said.type() === 'error' && console.log(`${name} CONSOLE ${said.text()}`));
    const press = (s) => (look.hasTouch ? page.locator(s).first().tap() : page.locator(s).first().click());
    const say = async (when) => console.log(`${name} | ${when} | ${JSON.stringify(await page.evaluate(seen))}`);
    const began = Date.now();
    await page.goto(site + REEL, { waitUntil: 'commit' });
    for (const at of [1000, 3000]) {
      await page.waitForTimeout(Math.max(0, at - (Date.now() - began)));
      await page.screenshot({ path: `${out}/${name}-${at / 1000}s.png` });
      await say(`${at / 1000}s`);
    }
    await page.waitForTimeout(1500);
    await press('.reel-big');
    await page.waitForTimeout(700);
    await say('0.7 s after Play');
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${out}/${name}-playing.png` });
    await say('3.7 s after Play');
    if (whole) await page.waitForSelector('.reel-end:not([hidden])', { timeout: 90000 }).catch(() => console.log(`${name} the end did not come in 90 s`));
    else for (let i = 0; i < 12 && !(await page.locator('.reel-end').isVisible()); i++) { await press('.reel-next'); await page.waitForTimeout(900); }
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${name}-end.png` });
    await say('the end');
    await press('.reel-end [data-own]');
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `${out}/${name}-own.png` });
    await say('after Make your own now');
    console.log(`${name} | focus | ${await page.evaluate(() => `${document.activeElement?.tagName}#${document.activeElement?.id} "${document.activeElement?.placeholder ?? ''}"`)}`);
    await page.screenshot({ path: `${out}/${name}-whole.png`, fullPage: true });
    await context.close();
  } catch (fault) {
    console.log(`${name} STOPPED ${fault.message.split('\n')[0]}`);
  } finally {
    await browser.close();
  }
}));
