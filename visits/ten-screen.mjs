// A screen in a shop window, left alone; and a class's board, stopped half way to ask the class something.
/* global document, innerWidth, innerHeight, getComputedStyle, localStorage */
import { readFile } from 'node:fs/promises';
import { up } from './ten-up.mjs';
import { visitor } from './kit.mjs';
const { site, out, down } = await up(), jobs = JSON.parse(await readFile(new URL('./ten/asks.json', import.meta.url), 'utf8')), job = (n) => jobs.find((j) => j.name === n).notes[0];
const sizes = (v) => v.page.evaluate(() => { const box = (s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return null; const b = e.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), letters: getComputedStyle(e).fontSize }; }; return JSON.stringify({ screen: [innerWidth, innerHeight], full: !!document.fullscreenElement, picture: box('.reel canvas'), words: box('.reel-words p, .reel-words') }); });
const make = async (name) => {
  const v = await visitor(out, name, { look: { viewport: { width: 1920, height: 1080 } }, film: false });
  await v.land(site); await v.page.waitForTimeout(1200); await v.press('#mynotes-box'); await v.page.keyboard.insertText(job(name)); await v.press('#mynotes-make');
  await v.page.waitForSelector('.reel canvas', { state: 'visible', timeout: 60_000 }); await v.page.waitForTimeout(3500); return v;
};
await Promise.all([
  (async () => {
    const v = await make('bikes'); await v.see('on-the-page');
    await v.press(/Turn sound off|sound off/i); await v.press(/full screen/i); await v.page.waitForTimeout(3000); await v.see('window'); v.say(`sizes ${await sizes(v)}`);
    const from = Date.now(); let ended = 0;
    while (Date.now() - from < 150_000) {
      const end = await v.page.evaluate(() => /Play again/.test([...document.querySelectorAll('button')].filter((b) => b.getClientRects().length && getComputedStyle(b).visibility === 'visible').map((b) => b.innerText).join(' ')));
      if (end && !ended) { ended = Date.now(); v.say(`the reel has ended, ${((ended - from) / 1000).toFixed(0)} s after it filled the screen`); await v.see('just-ended'); }
      if (ended && Date.now() - ended > 65_000) break;
      await v.page.waitForTimeout(1000);
    }
    await v.see('a-minute-later'); v.say(`sizes ${await sizes(v)}`); await v.leave();
  })(),
  (async () => {
    const v = await make('teacher'); await v.press(/full screen/i); await v.page.waitForTimeout(12_000); await v.page.keyboard.press('Space'); await v.page.waitForTimeout(600); await v.see('stopped-to-ask'); v.say(`sizes ${await sizes(v)}`);
    await v.page.keyboard.press('ArrowRight'); await v.page.waitForTimeout(2500); await v.see('next-by-key'); await v.leave();
  })()
]);
down();
