import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { lastFrames, paintLastStrip } from '../site/js/laststrip.js';
import { createKit, H, W } from '../src/kit.js';
import { fakeContext } from './fake-canvas.js';

const ended = (t, more = {}) => {
  const g = fakeContext(), pictures = [];
  paintLastStrip(createKit(g), { t, n: 6, words: 'Air bounces blue light the most.', picture: (i, x, y, w, h) => pictures.push({ i, x, y, w, h }), ...more });
  return { pictures, words: [...new Set(g.texts.map(({ str }) => str))].join(' ') };
};

// a typed question's reel ended on a black screen with two buttons (25 Dec 2026)
describe('the end of a reel nobody comes back on for: its own pictures, on their film (laststrip.js)', () => {
  it('begins as the last picture was, whole, so that nothing jumps as it ends', () => {
    const { pictures, words } = ended(0);
    assert.deepEqual(pictures, [{ i: 5, x: 0, y: 0, w: W, h: H }]);
    assert.equal(words, '', 'nor are there any words across it');
  });

  it('comes to rest with a frame for every scene, in order, and what it said over them', () => {
    const { pictures, words } = ended(2), row = [...pictures].sort((a, b) => a.i - b.i);
    assert.deepEqual(row.map(({ i }) => i), [0, 1, 2, 3, 4, 5]);
    assert.deepEqual(row.map(({ x, y, w, h }) => [x, y, w, h]), lastFrames(6));
    assert.equal(words, 'Air bounces blue light the most.');
    assert.deepEqual(ended(0, { still: true }), ended(2), 'at once, where nothing is to move');
  });

  it('keeps its frames in the picture, clear of the words over them and the buttons under them, however many scenes there are', () => {
    for (const n of [1, 2, 4, 6, 8, 12, 16]) {
      const frames = lastFrames(n);
      assert.ok(frames.every(([x, y, w, h]) => x >= 4 && x + w <= W - 4 && y - 7 >= 72 && y + h + 7 <= 128 && Math.abs(w * 9 / 16 - h) <= 0.5), `${n}`);
      assert.ok(frames.every(([x], i) => !i || x > frames[i - 1][0] + frames[i - 1][2]), `${n}: apart`);
    }
  });

  it('is only where nothing is wrong: never over who to ring, where people died, or an ending somebody has of their own', () => {
    const watch = readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8'), [, film] = /const film = ([^;]+);/.exec(watch);
    for (const never of ["!root.querySelector('.reel-end .reel-by')", '!moment.rung', '!(moment.trouble && !moment.quietly)', '!moment.danger', '!urgent', '!helped', "moment.told !== 'grave'"]) assert.ok(film.includes(never), never);
  });
});
