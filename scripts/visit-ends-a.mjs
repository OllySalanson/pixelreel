// A visit that only looks: which part of a sent reel's player grows as its reel arrives, on a short laptop screen, reel by reel (--stand, or live).
/* global document, requestAnimationFrame, performance, innerHeight */
import { chromium } from 'playwright';
const [site] = process.argv.slice(2);
const british = { locale: 'en-GB', timezoneId: 'Europe/London' };
const note = (...words) => console.log('NOTE', ...words);
const quiet = () => localStorage.setItem('pixelreel-count', 'off');
const live = !site.includes('localhost');
const browser = await chromium.launch();
let reels = ['/r/G8a0ZQ94uCg6uGhiqAwxiw', '/r/0wiBxWlRUe4FRjKhCf5BNw', '/r/TBq9hBJY1KxVKf52wvgG5w'];
if (!live) {
  reels = [];
  for (const words of ['how does a volcano work', 'how do I make a cup of tea', 'what does this gas bill mean', 'why is the sky blue', 'what is a black hole', 'explain my school letter', 'how do vaccines work', 'who built the pyramids']) {
    const res = await fetch(`${site}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: site, 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: [words] }) });
    const said = await res.json();
    if (said.watch) reels.push(said.watch);
    else note('not made', words, JSON.stringify(said));
  }
  await new Promise((done) => setTimeout(done, 70000));
}
const watcher = () => {
  const seen = globalThis.seen = [];
  let last = '';
  const look = () => {
    const at = (s) => { const r = document.querySelector(`#watch ${s}`)?.getBoundingClientRect(); return r ? `${Math.round(r.top)}-${Math.round(r.bottom * 10) / 10}` : '-'; };
    if (document.querySelector('#watch .reel-play')) {
      const box = document.querySelector('#mynotes-title')?.getBoundingClientRect(), screen = document.querySelector('#watch .reel-screen').getBoundingClientRect();
      const now = `short ${'short' in document.documentElement.dataset} ${box && box.left > screen.right - 5 ? 'beside' : 'under'} | reel ${at('.reel')} screen ${at('.reel-screen')} seek ${at('.reel-seek')} cap ${at('.reel-cap')} title ${at('.reel-title')} words ${at('.reel-words')} keys ${at('.reel-keys')} play ${at('.reel-play')}`;
      if (now !== last) seen.push(`${Math.round(performance.now())}ms ${last = now}`);
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
};
await Promise.all(reels.map(async (reel) => {
  const lines = [];
  for (const height of [641, 650, 653, 660, 670, 690]) {
    const context = await browser.newContext({ viewport: { width: 1366, height }, ...british });
    await context.addInitScript(quiet);
    await context.addInitScript(watcher);
    const page = await context.newPage();
    await page.goto(site + reel);
    await page.waitForTimeout(3000);
    const seen = await page.evaluate(() => globalThis.seen);
    if (height === 650) lines.push(`${await page.title()}`, ...seen.map((line) => `    ${line}`));
    else lines.push(`  ${height}: ${seen[0].match(/short \w+ \w+/)[0]} -> ${seen.at(-1).match(/short \w+ \w+ \| reel [\d.-]+/)[0]}`);
    await context.close();
  }
  for (const line of lines) note(line);
}));
await browser.close();
