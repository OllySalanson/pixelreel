import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { ReelPlayer } from '../site/js/player.js';

// A phone turned on its side, or opened out, or with half its glass given to a map, while a film plays: the film stays before
// their eyes (24 Dec 2026: on the front page a fifth of it was left on the glass, its voice going on).
const names = ['innerWidth', 'innerHeight', 'IntersectionObserver', 'addEventListener', 'requestAnimationFrame', 'document'], real = new Map(names.map((n) => [n, Object.getOwnPropertyDescriptor(globalThis, n)]));
afterEach(() => { for (const [n, was] of real) { if (was) Object.defineProperty(globalThis, n, was); else delete globalThis[n]; } });

const phone = ({ playing = true, seen = 1, focus = false } = {}) => {
  let resized, told, asked = 0;
  const set = (n, value) => Object.defineProperty(globalThis, n, { configurable: true, writable: true, value });
  set('innerWidth', 412); set('innerHeight', 800);
  set('IntersectionObserver', class { constructor(fn) { told = fn; } observe() {} });
  set('addEventListener', (name, fn) => { if (name === 'resize') resized = fn; });
  set('requestAnimationFrame', (fn) => fn());
  set('document', { activeElement: { matches: () => focus } });
  const place = { top: 280, bottom: 500, height: 220 };
  ReelPlayer.prototype.stayInSight.call({ player: { playing }, canvas: { getBoundingClientRect: () => place, scrollIntoView: () => { asked++; } } });
  told([{ intersectionRatio: seen }]);
  return (wide, tall, top, height, safari = false) => { asked = 0; if (safari) told([{ intersectionRatio: 0.1 }]); Object.assign(place, { top, height, bottom: top + height }); set('innerWidth', wide); set('innerHeight', tall); resized(); return asked; };
};

test('a film that plays is brought back before the eyes of whoever turns their phone, or gives half its glass away', () => {
  assert.equal(phone()(800, 360, 250, 400), 1, 'turned on its side, under the edge');
  assert.equal(phone()(412, 380, 280, 220), 1, 'half the glass given to a map');
  assert.equal(phone()(800, 360, 250, 400, true), 1, 'and where the browser says that it went before it says that the phone was turned, as Safari does');
  assert.equal(phone()(800, 360, 10, 340), 0, 'still all there: left where it is');
});

test('the page is never moved under somebody who did not lose the film', () => {
  assert.equal(phone({ playing: false })(800, 360, 250, 400), 0, 'nothing plays');
  assert.equal(phone({ seen: 0.2 })(800, 360, 250, 400), 0, 'they had gone on past it');
  assert.equal(phone({ focus: true })(412, 380, 280, 220), 0, 'the phone put its keyboard up');
  assert.equal(phone()(412, 744, 700, 220), 0, 'only the address bar came back');
});
