// A teacher fills the board, then hits the space bar to stop and ask the class something. Twice with a mouse, once with the F key.
/* global document, getComputedStyle, innerHeight */
import { readFile } from 'node:fs/promises';
import { up } from './ten-up.mjs';
import { visitor } from './kit.mjs';
const { site, out, down } = await up(), words = JSON.parse(await readFile(new URL('./ten/asks.json', import.meta.url), 'utf8')).find((j) => j.name === 'teacher').notes[0];
for (const [name, how] of [['mouse', 'mouse'], ['mouse-again', 'mouse'], ['key-f', 'key']]) {
  const v = await visitor(out, name, { look: { viewport: { width: 1920, height: 1080 } }, film: false });
  const now = () => v.page.evaluate(() => { const p = document.querySelector('.reel-play'), w = document.querySelector('.reel-words p, .reel-words'); return JSON.stringify({ full: !!document.fullscreenElement, key: [...p.querySelectorAll('span')].find((s) => s.classList.contains('on'))?.textContent, clock: document.querySelector('.reel-clock, .reel-time')?.textContent, focus: document.activeElement?.className, words: getComputedStyle(w).fontSize, of: innerHeight }); });
  await v.land(site); await v.page.waitForTimeout(1200); await v.press('#mynotes-box'); await v.page.keyboard.insertText(words); await v.press('#mynotes-make');
  await v.page.waitForSelector('.reel canvas', { state: 'visible', timeout: 60_000 }); await v.page.waitForTimeout(4000);
  if (how === 'mouse') await v.press('.reel-full'); else await v.page.keyboard.press('f');
  await v.page.waitForTimeout(9000); v.say(`on the board: ${await now()}`); if (name === 'mouse') await v.see('on-the-board');
  await v.page.keyboard.press('Space'); await v.page.waitForTimeout(1500); v.say(`after the space bar: ${await now()}`); if (name === 'mouse') await v.see('after-space');
  await v.page.waitForTimeout(2000); v.say(`two seconds on: ${await now()}`); await v.leave();
}
down();
