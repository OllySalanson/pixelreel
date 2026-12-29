// The sofa on the prices page (site/js/sofa.js): that nothing anybody asks is ever over a face, a word or the prices. What it looks like is looked at.
// Took the place of the tests of the heap that fell on everybody, and of the screen Reelie threw a film on, which went from the page on 26 Dec 2026.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { WALL } from '../service/wall.mjs';
import { CAST } from '../site/js/sofa-cast.js';
import { PACKS } from '../site/js/films.js';
import { ASKS, HEADS, MOUTHS, placeFor } from '../site/js/sofa.js';

/** A wall `wide` by `high` cells over a sofa with three on it, whose arms are `ends` wide, and the page's words in its corner: { wall, taken, mouths }, as measure() has them. */
const room = (wide, high, words, ends) => {
  const mid = Object.fromEntries(['cat', 'adult', 'child'].map((who, i) => [who, Math.round(ends + ((wide - 2 * ends) * (i + 0.5)) / 3)]));
  return {
    wall: { x: 2, y: 2, r: wide - 2, b: high },
    taken: [words, ...Object.keys(mid).flatMap((who) => HEADS[who].map(([a, b, up]) => ({ x: mid[who] + a, y: high - up, r: mid[who] + b, b: high })))],
    mouths: (who) => MOUTHS[who].map(([x, up]) => [mid[who] + x, high - up])
  };
};
const meet = (one, two) => one.x < (two.r ?? two.x + two.w) && one.x + one.w > two.x && one.y < (two.b ?? two.y + two.h) && one.y + one.h > two.y;
/** Phones, laptops, their windows with the browser's own bars, and a big screen: the wall, the box what one of them asks is in, the big words, and the arms of the sofa, in cells. */
const ROOMS = {
  phone: [195, 206, [109, 86], { x: 9, y: 5, r: 175, b: 35 }, 9], small: [180, 189, [82, 71], { x: 9, y: 3, r: 175, b: 34 }, 9], laptop: [427, 153, [74, 58], { x: 25, y: 7, r: 185, b: 40 }, 25],
  window: [455, 107, [56, 46], { x: 25, y: 5, r: 196, b: 37 }, 25], 'the least window': [427, 107, [56, 46], { x: 25, y: 5, r: 185, b: 37 }, 25], big: [384, 135, [67, 50], { x: 19, y: 5, r: 170, b: 32 }, 19]
};

describe('The sofa on the prices page', () => {
  it('has room over the cat for the first cartoon on every phone, from 312 to 480 wide, as nobody asked for anything on the commonest', () => {
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), film = (px) => [...css.matchAll(/@container plans \(([\d.]+)rem <= width < 40rem\) \{ \.sofa \{ --film: ([\d.]+)px/g)].filter(([, from]) => px >= from * 16).at(-1)?.[2];
    for (let px = 312; px <= 480; px++) {
      const wide = Math.ceil(px / 2), ends = Math.round(1.1 * 8), adult = Math.round(ends + (wide - 2 * ends) / 2), w = Math.ceil((film(px) * 107) / 2) + 2;
      assert.ok(2 + w <= adult + HEADS.adult[0][0] - 3, `${px} wide: ${w} cells`);
    }
  });

  it('has a place on the wall for what each of them asks, over or beside them, and never on a face, a word or a price', () => {
    for (const [name, [wide, high, [w, h], words, ends]] of Object.entries(ROOMS)) for (const who of ['cat', 'adult', 'child']) {
      const { wall, taken, mouths } = room(wide, high, words, ends), at = placeFor(w, h, mouths(who), taken, wall), said = `${who}, ${name}`;
      assert.ok(at, `${said}: a place`);
      assert.ok(at.x >= wall.x && at.x + w <= wall.r && at.y >= wall.y && at.y + h <= wall.b, `${said}: on the wall`);
      for (const one of taken) assert.ok(!meet(at, one), `${said}: on nothing`);
    }
  });

  it('gives each of the few they ask when pointed at a place of its own: three of them or more, or two where the window is short', () => {
    for (const [name, [wide, high, , words, ends]] of Object.entries(ROOMS)) for (const who of ['cat', 'adult', 'child']) {
      const { wall, taken, mouths } = room(wide, high, words, ends), all = [];
      for (let i = 0; i < ASKS[who].length; i++) { const at = placeFor(54, 31, mouths(who), [...taken, ...all.map(({ x, y, w, h }) => ({ x, y, r: x + w, b: y + h }))], wall, 260); if (at) all.push(at); }
      assert.ok(all.length >= (/window|small/.test(name) ? 2 : 3), `${who}, ${name}: ${all.length}`);
      for (const [i, one] of all.entries()) for (const two of [...taken, ...all.slice(0, i)]) assert.ok(!meet(one, two), `${who}, ${name}: ${i}`);
    }
  });

  it('asks nothing where there is no room for it', () => {
    const { wall, taken, mouths } = room(195, 100, { x: 9, y: 5, r: 150, b: 20 }, 9);
    assert.equal(placeFor(109, 86, mouths('adult'), taken, wall), null);
  });

  it('has a film for every word, of the first forty, which are all it fetches', () => {
    for (const [who, asks] of Object.entries(ASKS)) for (const [words, film] of asks) assert.ok(film < PACKS[1] && WALL[film] && words.length <= 8, `${who} ${words}`);
  });

  it('has everybody on its sheet in every way they are drawn', () => {
    const png = readFileSync(new URL('../site/art/sofa.png', import.meta.url)), [wide, high] = [png.readUInt32BE(16), png.readUInt32BE(20)];
    for (const [name, { x, y, w, h, poses }] of Object.entries(CAST)) {
      assert.ok(x + 9 * w <= wide && y + Object.keys(poses).length * h <= high, name);
      if (name !== 'reelie') for (const pose of ['rest', 'ask', 'sleep', 'blink']) assert.ok(pose in poses, `${name} ${pose}`);
    }
    assert.ok(png.length < 90_000, 'and light enough for a slow phone');
  });

  it('has three short questions to ask one after another, each with a reel of the most moments', () => {
    for (const { words, name } of WALL.slice(0, 3)) assert.ok(words.length <= 40 && existsSync(new URL(`../answers/${name}.json`, import.meta.url)), words);
  });
});
