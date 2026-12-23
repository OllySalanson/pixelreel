// One question asked on a phone: how long until it plays, and each scene as it looks once everything has landed.
/* global document, getComputedStyle */
import { devices, visitor } from './kit.mjs';
export const askAll = (list) => Promise.all(list.map(async ([name, words]) => {
  const [site, out] = process.argv.slice(2);
  const v = await visitor(out, name, { look: devices['Pixel 7'], film: false });
  await v.land(site); await v.page.waitForTimeout(1500);
  await v.press('#mynotes-box'); await v.page.keyboard.insertText(words); await v.page.waitForTimeout(400);
  await v.press('#mynotes-make');
  const from = Date.now(); let last = '', since = 0, shot = true, n = 0, playing = 0, ended = false;
  while (Date.now() - from < 170_000) {
    const now = await v.page.evaluate(() => {
      const seen = (e) => e && e.offsetParent !== null && getComputedStyle(e).visibility === 'visible';
      const first = (sel) => [...document.querySelectorAll(sel)].find(seen), box = (e) => { const b = e?.getBoundingClientRect(); return b ? [b.left, b.top, b.right, b.bottom] : null; };
      const words = first('.reel-words');
      return { end: !!first('.reel-end'), words: words?.innerText.replace(/\s+/g, ' ').trim() ?? '', clock: first('.reel-clock, .reel-time')?.innerText ?? '', canvas: box([...document.querySelectorAll('canvas')].find(seen)), text: box(words) };
    }).catch(() => null);
    if (now) {
      const is = /\d:\d\d \/ \d:\d\d/.test(now.clock);
      if (is && !playing) { playing = Date.now(); v.say(`PLAYS after ${((playing - from) / 1000).toFixed(1)} s`); }
      if (now.words !== last) { last = now.words; since = Date.now(); shot = !is; v.say(`(${now.clock}) ${now.words.slice(0, 240)}`); }
      if (/could not be made|cannot be played/.test(now.words)) break;
      if (now.end) { v.say(`ENDS after ${((Date.now() - from) / 1000).toFixed(1)} s`); ended = true; break; }
      if (!shot && Date.now() - since > 4200 && now.canvas && now.text) {
        shot = true; const [l, t, r] = now.canvas, foot = now.text[3] + 8;
        await v.page.screenshot({ path: `${out}/${name}/scene${++n}.jpg`, type: 'jpeg', quality: 80, clip: { x: l, y: t, width: r - l, height: foot - t } }).catch((e) => v.say(`! no picture ${e.message.slice(0, 60)}`));
      }
    }
    await v.page.waitForTimeout(400);
  }
  if (!ended) await v.see('no-end');
  const play = await (await fetch(`${v.page.url().split(/[?#]/)[0]}/play.json`)).json().catch(() => null);
  if (play?.reel) { v.say(`REEL ${v.page.url().split(/[?#]/)[0]}`); v.say(`TITLE ${play.reel.title} TAUGHT ${play.about?.taught ?? play.taught ?? ''}`); for (const s of play.reel.scenes) v.say(`SCENE ${s.caption} || ${s.say}`); }
  await v.leave();
}));
