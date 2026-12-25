// Your reels, with none: a picture house with nothing on (site/js/seats.js). Reelie is asleep in it, and the longer it is looked at the more turn up.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { readShelf, seatPictures } from '../service/shelf.mjs';
import { SCENES } from '../site/js/landscape.js';
import { EVERYBODY } from '../site/js/seats.js';
import { createKit } from '../src/kit.js';
import { fakeContext } from './fake-canvas.js';

const { pictures } = seatPictures(readShelf());
const LAPTOP = [320, 179, 75], PHONE = [98, 194, 82], SMALL = [80, 144, 84];
/** The house drawn `how`, on a screen [w, h, where its words end]: { drawn, spot }. */
const house = ([w, h, end], how = {}) => {
  const g = fakeContext(), spot = SCENES.seats(createKit(g), w, h, how.met ?? 0, { words: [[4, 6, Math.min(w - 8, 90), end - 6]], pictures, ...how });
  return { g, spot, much: g.rects.length };
};

describe('Your reels, with none', () => {
  it('has a picture of everybody who may turn up, from the bank', () => {
    assert.deepEqual(EVERYBODY.filter((name) => !pictures[name]), []);
    assert.ok(JSON.stringify({ pictures }).length < 40000, 'and they come in one small file');
  });

  it('has only Reelie in it as the page opens, and more the longer it is looked at', () => {
    for (const screen of [LAPTOP, PHONE, SMALL]) {
      const counts = [0, 2, 6, 12, 60].map((met) => house(screen, { met }).much);
      assert.equal(counts[0], house(screen, { met: 0, pictures: null }).much, 'nobody at first, as where their pictures have not come');
      assert.equal(counts[1], counts[0]);
      assert.ok(counts[2] > counts[1] && counts[3] > counts[2], `${screen}: then one, and another`);
      assert.ok(counts[4] >= counts[3], 'and nobody leaves: the smallest phone, with one row, is full by then');
    }
  });

  it('has the rest hurry in once somebody goes for the key, and they stay when they think better of it', () => {
    const all = house(LAPTOP, { met: 60 }).much;
    assert.ok(house(LAPTOP, { met: 3.4, keen: true, called: 2 }).much > all * 0.95, 'within a second and a half');
    assert.ok(house(LAPTOP, { met: 9, called: 2 }).much > all * 0.95);
  });

  it('is one picture where nothing is to move: everybody in, and Reelie asleep', () => {
    assert.deepEqual(house(LAPTOP, { still: true, met: 0 }).g.rects, house(LAPTOP, { still: true, met: 40 }).g.rects);
    assert.ok(house(LAPTOP, { still: true }).much > house(LAPTOP, { met: 0 }).much * 1.5);
  });

  it('keeps its seats off the page\'s words, and what Reelie says on the screen', () => {
    for (const screen of [LAPTOP, PHONE, SMALL]) {
      const [w, h, end] = screen, { g, spot } = house(screen, { met: 60 });
      const seats = g.rects.filter((r) => ['#c4453d', '#a03540', '#77293a', '#552035'].includes(r.c));
      assert.ok(seats.length && seats.every((r) => r.y >= end), `${screen}: the back row is under the words`);
      assert.ok(spot.reelie[0] > 0 && spot.reelie[0] + 26 < w && spot.reelie[1] + 27 < h);
      const said = house(screen, { met: 2, poked: 1 }).g.texts.filter(({ str }) => str.length > 1);
      assert.deepEqual(said.map(({ str }) => str), ['Is it on yet?']);
      assert.ok(said[0].y >= end, `${screen}: and it is said under the words, never over the way to sign in`);
    }
  });

  it('has one more in it for every reel there is, all of them in sight, with Reelie awake among them', () => {
    // whoever sits there now that did not before: each has its own colours, painted from where it sits
    for (const [w, h, most] of [[320, 68, 16], [98, 92, 6], [80, 92, 3]]) {
      const drawn = (full) => house([w, h, 0], { full, met: 1, words: [] }), alone = drawn(1).much, counts = Array.from({ length: most }, (_, i) => drawn(i + 1).much);
      assert.ok(alone > house([w, h, 0], { full: 1, met: 1, words: [], pictures: null }).much, `${w}: the first reel brings somebody`);
      assert.ok(counts.every((much, i) => !i || much > counts[i - 1]), `${w}: and so does each after it, never one sitting off the side of the screen`);
      assert.equal(drawn(most).much, drawn(500).much, `${w}: until the house is full`);
      assert.equal(drawn(3).much, house([w, h, 0], { full: 3, met: 90, words: [] }).much, 'they are in their seats from the first, and nobody else turns up');
    }
    const said = (how) => house([98, 68, 0], { met: 2, poked: 1, words: [], ...how }).g.texts.map(({ str }) => str);
    assert.ok(said({}).includes('Is it on yet?'));
    assert.deepEqual(said({ full: 2 }), ['Shh!'], 'there is something on, so nobody is asleep, or asks');
    // the only one deleted, with the word of it still on the page: half of the projector's light was cut off at the top of the hall (25 Dec 2026)
    const lit = (screen, how) => house(screen, { met: 0, ...how }).g.rects.some(({ c }) => c.startsWith('rgba(255,226,150'));
    assert.deepEqual([lit([320, 68, 0], { words: [] }), lit([98, 92, 0], { words: [] }), lit(LAPTOP)], [false, false, true], 'a window only where all of its light has room');
    const mine = readFileSync(new URL('../site/js/mine.js', import.meta.url), 'utf8');
    assert.match(mine, /seats\.dataset\.full = reels\.length/, 'as many as are listed on the page: one on no list brings nobody');
  });

  it('knows nothing of what anybody made, or typed', () => {
    const seats = readFileSync(new URL('../site/js/seats.js', import.meta.url), 'utf8');
    assert.doesNotMatch(seats, /mine|storage|notes|title/i, 'who is in is the same for everybody: a seat could tell on a reel that is on no list');
  });
  it('empties once the last of their reels is deleted, and they come in again one by one', () => {
    // counted from when the page was opened, the hall filled at once as the only reel went: where one had sat there were twenty-six
    const scenery = readFileSync(new URL('../site/js/scenery.js', import.meta.url), 'utf8'), gone = scenery.indexOf('if (scene.full && !full) scene.met = scene.called = null;');
    assert.ok(gone > 0 && gone < scenery.indexOf('if (scene.met === null && scene.visible && whole) scene.met = now;'), 'before it is said when they were first seen');
    assert.match(readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), /\n {2}:root\[data-mine\] \.yours \{ min-height: calc\(100svh - var\(--bar, 5\.25rem\)\);/, 'and is as tall as the window, whatever is in it');
  });
});
