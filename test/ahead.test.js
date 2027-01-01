import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MARGIN, readyTimes, secondsToStart, staysAhead, TOLD_S } from '../service/ahead.mjs';
import { askAgainIn } from '../site/js/reels.js';

// six lines of five seconds: the player spends 6.2 seconds on each (the line, and the pause after)
const reel = (ready) => Array.from({ length: 6 }, (_, i) => ({ seconds: 5, ready: i < ready }));

describe('starting a reel before its last line is recorded', () => {
  it('waits for the first line, whatever the pace', () => {
    assert.equal(staysAhead(reel(0), 0.1), false);
    assert.equal(staysAhead([], 0.5), false);
    assert.equal(staysAhead([{ seconds: 5, ready: false }, { seconds: 5, ready: true }], 0.5), false, 'a later line is no use without the first');
  });

  it('starts after one line when the recorder reads faster than the player plays', () => {
    // the second line is played at 6.2 seconds, and a page may hear of it 2 seconds after it is there: at 0.6 seconds a second of speech, with the margin, it is there after 3.75
    assert.equal(staysAhead(reel(1), 0.6), true);
    assert.equal(staysAhead(reel(1), 0.67), true, 'just fast enough: 4.19 and 2 seconds against 6.2');
    assert.equal(staysAhead(reel(1), 0.68), false, 'a hair too slow, with the margin');
    assert.deepEqual([MARGIN, TOLD_S * 1000], [1.25, askAgainIn('recording')]);
  });

  it('waits for more lines the slower the recorder is', () => {
    const needs = (pace) => [1, 2, 3, 4, 5, 6].find((ready) => staysAhead(reel(ready), pace));
    assert.deepEqual([0.5, 1, 1.2, 1.5, 3, 6].map(needs), [1, 2, 3, 3, 5, 6], 'at six times as long as the speech, nothing short of all of it will do');
    assert.equal(staysAhead(reel(6), 99), true, 'with every line recorded there is nothing to wait for');
  });

  it('counts the time already spent on the line in hand, and trusts nothing from a recorder that is overdue', () => {
    assert.equal(staysAhead(reel(1), 0.8), false);
    assert.equal(staysAhead(reel(1), 0.8, { spent: 1 }), true, 'a second into the line, it will be ready in time');
    assert.equal(staysAhead(reel(1), 0.6, { spent: 3.7 }), true);
    assert.equal(staysAhead(reel(1), 0.6, { spent: 3.8 }), false, 'the line should have been done: the pace it was judged by is not holding');
  });

  it('promises nothing with no pace to go by', () => {
    for (const pace of [NaN, 0, -1, Infinity, undefined]) assert.equal(staysAhead(reel(2), pace), false, String(pace));
  });

  // 25 Dec 2026: each was counted as the 4 seconds a scene with no voice lasts, so a reel of short lines began too soon, and stopped for its next one
  it('takes a short line to be over as soon as it has been said', () => {
    // one second lines give the recorder 2.2 seconds a scene, and the page 2 of them to hear of the next
    const short = Array.from({ length: 4 }, (_, i) => ({ seconds: 1, ready: i < 1 }));
    assert.equal(staysAhead(short, 0.15), true);
    assert.equal(staysAhead(short, 0.2), false);
  });

  it('says in how many seconds a player could start, as far as the pace goes, and that it could start as soon as it could', () => {
    // at 1.5 seconds a second of speech a line takes 9.375 seconds to record, and 6.2 to play: by the last, 15.875 behind, and 2 for the page to hear of it
    assert.equal(secondsToStart(reel(1), 1.5), 17.875);
    assert.equal(secondsToStart(reel(1), 1.5, { spent: 2 }), 15.875, 'two seconds into the line in hand, two seconds less');
    assert.equal(secondsToStart(reel(2), 1.5), 8.5, 'a line more recorded, less to catch up: the last line ready at 37.5 seconds, played at 31');
    assert.equal(secondsToStart(reel(3), 1.5), 0, 'and with three it could start now');
    for (const [ready, pace] of [[1, 0.6], [1, 0.67], [3, 1.2], [5, 3], [6, 99]]) assert.equal(secondsToStart(reel(ready), pace), 0, `${ready} at ${pace}`);
    // never a time where it could start, and always one where it could not
    for (const pace of [0.5, 1, 1.2, 1.5, 3, 6]) {
      for (const ready of [1, 2, 3, 4, 5, 6]) assert.equal(staysAhead(reel(ready), pace), secondsToStart(reel(ready), pace) === 0, `${ready} at ${pace}`);
    }
  });

  it('promises no time with nothing to go by, or a recorder that is overdue', () => {
    assert.equal(secondsToStart(reel(0), 1), null, 'no line recorded');
    assert.equal(secondsToStart([], 1), null);
    for (const pace of [NaN, 0, -1, Infinity, undefined]) assert.equal(secondsToStart(reel(2), pace), null, String(pace));
    assert.equal(secondsToStart(reel(1), 0.8, { spent: 5.1 }), null, 'the line should have been done');
  });
});

describe('when each line will be there', () => {
  it('is now for one recorded, and for the rest as long as those before it and itself take, a quarter slower, and the page is told', () => {
    assert.deepEqual(readyTimes(reel(4), 0.8), [0, 0, 0, 0, 5 + TOLD_S, 10 + TOLD_S]);
    assert.deepEqual(readyTimes(reel(4), 0.8, { spent: 3 }), [0, 0, 0, 0, 2 + TOLD_S, 7 + TOLD_S], 'less what the one in hand has had already');
  });

  it('is not said where the recorder is overdue, nor before there is a pace to go by', () => {
    assert.deepEqual(readyTimes(reel(4), 0.8, { spent: 6 }), [0, 0, 0, 0, null, null]);
    for (const pace of [0, NaN, undefined, Infinity]) assert.deepEqual(readyTimes(reel(5), pace), [0, 0, 0, 0, 0, null]);
  });
});
