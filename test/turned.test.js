import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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

// Turned on its side while a film plays, a phone asks for a bigger picture, as with any video: the film fills the screen, with its words and its keys,
// which were under the foot of it in every browser (24 Dec 2026). Turned upright, it gives the page back.
const turning = ({ refuses = false, watched = true, framed = false, full = false, phone = { width: 390, height: 844 } } = {}) => {
  const was = { screen: globalThis.screen, matchMedia: globalThis.matchMedia, document: globalThis.document, innerWidth: globalThis.innerWidth, innerHeight: globalThis.innerHeight }, classes = new Set(full ? ['is-full'] : []), asked = [], on = { type: 'portrait-primary', lock: async () => { asked.push('held on its side'); } };
  const page = { fullscreenElement: null, documentElement: { classList: { toggle() {} } }, exitFullscreen: async () => { page.fullscreenElement = null; player.filled(false); } };
  const root = {
    closest: (at) => (framed && at === '.embed-in' ? {} : null),
    classList: { contains: (name) => classes.has(name), toggle: (name, yes) => { if (yes) classes.add(name); else classes.delete(name); } },
    requestFullscreen: async () => { asked.push('fills'); if (refuses) throw new TypeError('Permissions check failed'); page.fullscreenElement = root; player.filled(true); }
  };
  const player = Object.assign(Object.create(ReelPlayer.prototype), { root, fullKey: { children: [], setAttribute() {} }, wake() {}, watched: () => watched });
  Object.assign(globalThis, { screen: { ...phone, orientation: on }, matchMedia: () => ({ matches: false }), document: page });   // an iPhone's screen keeps its upright size, on its side too
  return { player, asked, full: () => [...classes].join(' '), turn: async (type) => { on.type = type; const [short, long] = [phone.width, phone.height]; [globalThis.innerWidth, globalThis.innerHeight] = type.startsWith('landscape') ? [long, short] : [short, long]; await player.turned(); await null; }, done: () => { for (const [name, value] of Object.entries(was)) { if (value === undefined) delete globalThis[name]; else Object.defineProperty(globalThis, name, { configurable: true, writable: true, value }); } } };
};

test('a film that plays fills the screen as the phone is turned, and gives the page back as it is turned upright', async () => {
  for (const [refuses, filled] of [[false, 'is-full'], [true, 'is-full is-filling']]) {
    const it = turning({ refuses });
    try {
      await it.turn('landscape-primary');
      assert.equal(it.full(), filled, refuses ? 'laid over the page where the browser says no, as on an iPhone' : 'by the browser itself');
      assert.deepEqual(it.asked, ['fills'], 'and never held on its side, or it could not be turned back');
      await it.turn('landscape-secondary');
      assert.equal(it.full(), filled, 'over on its other side, it goes on');
      await it.turn('portrait-primary');
      assert.equal(it.full(), '');
    } finally { it.done(); }
  }
});

test('a phone turned back before the browser has filled the screen has its page', async () => {
  const it = turning(), fills = it.player.root.requestFullscreen;
  it.player.root.requestFullscreen = async () => { globalThis.screen.orientation.type = 'portrait-primary'; await fills(); };
  try { await it.turn('landscape-primary'); assert.equal(it.full(), ''); } finally { it.done(); }
});

test('a page never told that the browser left its full screen finds it out, as the leaving ends, and as its size changes', async () => {
  // a real Android phone, turned upright: the browser had let go, and the film lay over the page, empty (24 Dec 2026)
  const it = turning();
  try {
    const page = globalThis.document;
    page.exitFullscreen = async () => { page.fullscreenElement = null; };   // and says nothing
    await it.turn('landscape-primary');
    assert.equal(it.full(), 'is-full');
    await it.turn('portrait-primary');
    assert.equal(it.full(), '', 'as the leaving ends');
    await it.turn('landscape-primary');
    page.exitFullscreen = () => { setTimeout(() => { page.fullscreenElement = null; }, 600); return new Promise(() => {}); };   // nor does the leaving ever end
    await it.turn('portrait-primary');
    assert.equal(it.full(), 'is-full', 'the browser has it still');
    await new Promise((on) => { setTimeout(on, 1300); });
    assert.equal(it.full(), '', 'it had gone when the page looked');
    assert.equal(it.player.leaving, null);
    await it.turn('landscape-primary');
    page.fullscreenElement = null;   // left by the browser itself
    it.player.settle();
    assert.equal(it.full(), '', 'as the size of the page changes');
    it.player.filled(true, true);
    it.player.settle();
    assert.equal(it.full(), 'is-full is-filling', 'one laid over the page has no full screen of the browser\'s to leave');
  } finally { it.done(); }
  assert.match(readFileSync(new URL('../site/js/player.js', import.meta.url), 'utf8'), /addEventListener\?\.\('resize', \(\) => this\.settle\(\)\);/);
});

test('one played on a phone already on its side is let go of as it is turned upright, and one filled by its button is not', async () => {
  const played = turning({ refuses: true });
  try {
    [globalThis.innerWidth, globalThis.innerHeight] = [844, 340];
    played.player.fillOnItsSide();
    await new Promise(setImmediate);
    assert.equal(played.full(), 'is-full is-filling');
    await played.turn('portrait-primary');
    assert.equal(played.full(), '');
    await played.player.toggleFull();
    await played.turn('portrait-primary');
    assert.equal(played.full(), 'is-full is-filling', 'they asked for it');
  } finally { played.done(); }
});

test('nothing fills the screen that nobody is watching, on somebody else\'s page, or on a tablet', async () => {
  for (const [why, given] of Object.entries({ 'it is paused, scrolled past, or they are typing': { watched: false }, 'somebody else\'s page': { framed: true }, 'it fills it already': { full: true }, 'a tablet has the room': { phone: { width: 820, height: 1180 } } })) {
    const it = turning(given);
    try { await it.turn('landscape-primary'); assert.deepEqual(it.asked, [], why); } finally { it.done(); }
  }
});
