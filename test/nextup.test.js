// The end of a reel somebody was sent: what to watch next is on a key under everybody's bow, with a picture of what it is about, and the
// player's own Next, which stood there grey, plays it too (startNext in site/js/watch.js, site/js/nextup.js).
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { starsFor } from '../service/guess.mjs';
import { TRY_MORE, TRY_ONE } from '../service/site.mjs';
import { ReelPlayer } from '../site/js/player.js';
import { pictureFor } from '../site/js/nextup.js';

describe('the picture on the key to the next question', () => {
  let drawn;
  beforeEach(() => {
    drawn = [];
    globalThis.document = { createElement: () => ({ style: { setProperty() {} }, setAttribute() {}, getContext: () => ({ set fillStyle(hex) { drawn.push(hex); }, fillRect() {} }) }) };
  });
  afterEach(() => { delete globalThis.document; });

  it('is there for every question that can be offered, small enough for the stage of a phone', () => {
    const questions = [...TRY_ONE, ...TRY_MORE], stars = starsFor(questions);
    assert.deepEqual(questions.filter((question) => !stars[question]), []);
    for (const [question, star] of Object.entries(stars)) {
      const { width, height } = pictureFor(star);
      assert.ok(width >= 8 && width <= 30 && height >= 6 && height <= 26, `${question}: ${star.is}, ${width} by ${height}`);
      assert.ok(drawn.length > 40, `${question}: nothing to see of ${star.is}`);
      drawn = [];
    }
  });

  it('is left out where nothing draws it, and the question is there all the same', () => {
    assert.equal(pictureFor(undefined), null);
    assert.equal(pictureFor({ is: 'nothing anybody drew' }), null);
  });
});

describe('Next, at the end of a reel', () => {
  const at = (index, ended, past) => {
    const did = [], player = { index, count: 3, ended, playing: false, timeline: { total: 9000 }, next: () => did.push('next'), seek: () => did.push('end'), play: () => did.push('play') };
    const r = { player, intro: false, onPast: () => { if (past && ended) did.push('the next question'); return past && ended; }, hasPast: () => past };
    return { r, did };
  };
  it('rests where nothing comes after, and goes on where something does', () => {
    for (const past of [false, true]) assert.equal(ReelPlayer.prototype.nextRests.call(at(2, true, past).r, { ended: true }), !past);
    const { r, did } = at(2, true, true);
    ReelPlayer.prototype.onward.call(r);
    assert.deepEqual(did, ['the next question']);
  });
  it('is the end of the reel first, from its last scene: the answer is not gone past', () => {
    const { r, did } = at(2, false, true);
    ReelPlayer.prototype.onward.call(r);
    assert.deepEqual(did, ['end', 'play']);
  });
});
