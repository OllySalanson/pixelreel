import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, test } from 'node:test';
import { ReelPlayer } from '../site/js/player.js';

// The film is drawn about twenty times a second, and on a screen's own beat: three of an ordinary one's pictures are 49.9 ms as often
// as 50.1, so with "not sooner than 50" one picture in six stayed a third too long in Chrome, and two in three in Firefox, and what
// walks trembled (24 Dec 2026).
const real = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame');
afterEach(() => { if (real) Object.defineProperty(globalThis, 'requestAnimationFrame', real); else delete globalThis.requestAnimationFrame; });

/** How many of the screen's pictures each of the film's stays for, on a screen that gives `many` a second, told the time in tenths as browsers tell it. */
const stays = (many) => {
  let next = null, i = 0;
  const drawn = [];
  Object.defineProperty(globalThis, 'requestAnimationFrame', { configurable: true, writable: true, value: (fn) => { next = fn; } });
  ReelPlayer.prototype.wake.call({ player: {}, ticking: false, visible: true, moving: true, paintProgress() {}, paint() { drawn.push(i); } });
  for (i = 1; i < many * 20; i++) next(Math.round((1234.56 + i * 1000 / many) * 10) / 10);
  return new Set(drawn.slice(1).map((at, k) => at - drawn[k]));
};

test('every picture of a film stays as long as the next, on any screen', () => {
  for (const [many, each] of [[30, 2], [60, 3], [75, 4], [100, 5], [120, 6], [144, 7], [240, 11]]) assert.deepEqual([...stays(many)], [each], `a screen that gives ${many} a second`);
});

test('every player keeps the same time, the one in a chat and the banner maker too', () => {
  for (const at of ['src/main.js', 'src/export.js', 'site/js/player.js', 'site/js/shots.js', 'site/js/daft.js']) {
    const script = readFileSync(new URL(`../${at}`, import.meta.url), 'utf8');
    assert.match(script, /import \{[^}]*\bFRAME_MS\b[^}]*\} from '[./]+(?:src\/)?kit\.js';/, `${at} has it from the kit`);
    assert.doesNotMatch(script, /const FRAME_MS/, `${at} has no other`);
  }
});
