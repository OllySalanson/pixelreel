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

  it('has a beam from its projector, wider all the way down, wherever the projector has room', () => {
    const beam = (screen) => house(screen, { met: 0 }).g.rects.filter((r) => String(r.c).startsWith('rgba(255,232,170,'));
    const lit = beam(LAPTOP);
    assert.ok(lit.length > 20 && lit[0].w < lit.at(-1).w, 'a window lit and no beam was a lamp on a wall');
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

  it('knows nothing of what anybody made, or typed', () => {
    const seats = readFileSync(new URL('../site/js/seats.js', import.meta.url), 'utf8');
    assert.doesNotMatch(seats, /mine|storage|notes|title/i, 'who is in is the same for everybody: a seat could tell on a reel that is on no list');
  });
});
