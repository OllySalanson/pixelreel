// Took the place of the tests of Count Dracula's letter among the things to try, which a press brought there to be eaten: it is a film now, that begins by itself (first-film.test.js).
// Somebody's own letter, dropped on the film on the home page's first screen (site/js/letter.js), for Reelie to hold up and eat (feed.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { sitePage } from '../service/site.mjs';
import { fakeContext } from './fake-canvas.js';

const css = readFileSync(new URL('../site/css/first.css', import.meta.url), 'utf8');

/** The page as letter.js sees it: where he would hold their letter, the film, the box, and whatever is done to them, in `did`. */
async function onThePage({ feeds = null } = {}) {
  const did = [], heard = new Map();
  const node = (name) => ({
    name, dataset: {}, setAttribute() {}, append: (one) => { did.push(`${name} has ${one.name}`); }, getContext: () => fakeContext(), focus: () => { did.push(`${name} has the keyboard`); },
    addEventListener: (type, fn, how) => { heard.set(`${name} ${type}`, fn); how?.signal?.addEventListener('abort', () => heard.delete(`${name} ${type}`)); }
  });
  const holder = Object.assign(node('his place'), { parentElement: node('hero') });
  const parts = { 'mynotes-files': Object.assign(node('photos'), { click: () => { did.push('photos asked for'); } }), 'mynotes-box': node('box'), 'first-film': node('film') };
  const was = ['document', 'matchMedia'].map((one) => [one, Object.getOwnPropertyDescriptor(globalThis, one)]);
  const set = (one, value) => Object.defineProperty(globalThis, one, { value, configurable: true, writable: true });
  set('document', undefined);
  const { startLetter } = await import('../site/js/letter.js');
  set('matchMedia', (asks) => ({ matches: /hover: hover/.test(asks), addEventListener() {} }));
  const doc = Object.assign(new EventTarget(), { getElementById: (id) => parts[id] ?? null, createElement: (tag) => node(tag), documentElement: { dataset: {} } });
  set('document', doc);
  startLetter(holder, feeds ?? (async () => ({ startFeed: () => ({ hold: (clip) => { did.push(`he holds ${clip.type}`); } }) })));
  const gives = (clip) => { const e = new CustomEvent('boxfile', { detail: clip, cancelable: true }); doc.dispatchEvent(e); return e; };
  return { did, holder, gives, hero: holder.parentElement, press: (name, how = 'click') => heard.get(`${name} ${how}`)(), back: () => { for (const [one, had] of was) { if (had) Object.defineProperty(globalThis, one, had); else delete globalThis[one]; } } };
}

describe('a letter of somebody\'s own, on the home page', () => {
  it('has no key of its own beside the film\'s and the box\'s, and nothing on the page until there is one', () => {
    const home = sitePage('home', 'https://reels.example', { values: { here: 'on' } });
    // a second key on the film, Feed me yours, was one of too many at once for 41 of 48 fresh readers (26 Dec 2026): the box takes a photo
    assert.doesNotMatch(home, /munch-yours|Feed me/);
    assert.match(home, /<div class="munch" id="munch"><\/div>/);
    assert.match(css, /\n\.munch \{ display: none; /);
    assert.match(css, /\n\.munch\[data-own\] \{ display: block; /);
  });

  it('is held up by him, and the box says nothing of it', async () => {
    const page = await onThePage();
    try {
      assert.deepEqual(page.did.splice(0), ['his place has canvas']);
      page.press('film', 'drop');
      await new Promise(setImmediate);   // what holds it has come (feed.js)
      const given = page.gives({ type: 'image/jpeg' });
      assert.deepEqual([given.defaultPrevented, page.hero.dataset.feeding, page.did.splice(0)], [true, 'held', ['he holds image/jpeg']]);
      assert.equal(page.gives({ type: 'image/jpeg' }).defaultPrevented, false, 'and the next, put in the box, is the box\'s');
    } finally { page.back(); }
  });

  it('leaves a second letter to the box while he has his mouth full, where it can be seen', async () => {
    const page = await onThePage();
    try {
      page.press('film', 'drop');
      await new Promise(setImmediate);
      page.holder.dataset.own = 'chewing';
      assert.deepEqual([page.gives({ type: 'image/jpeg' }).defaultPrevented, page.did.includes('he holds image/jpeg')], [false, false]);
      assert.match(css, /#make\[data-feeding\]:not\(\[data-feeding="chewing"\]\) #mynotes-list \{ display: none; \}/);
    } finally { page.back(); }
  });

  it('is the box\'s, on show there, where what would hold their own letter has not come', async () => {
    // on a page left open over a release feed.js was gone, and the photo sat in the box with nothing to show it (25 Dec 2026)
    for (const feeds of [async () => { throw new TypeError('Failed to fetch dynamically imported module'); }, () => new Promise(() => {})]) {
      const page = await onThePage({ feeds });
      try {
        page.press('film', 'drop');
        await new Promise(setImmediate);
        assert.deepEqual([page.gives({ type: 'image/jpeg' }).defaultPrevented, page.hero.dataset.feeding], [false, undefined]);
      } finally { page.back(); }
    }
  });

  it('is his where a letter is dropped on the film, or on him', async () => {
    for (const where of ['film', 'his place']) {
      const page = await onThePage();
      try {
        page.press(where, 'drop');
        await new Promise(setImmediate);   // what holds it has come (feed.js)
        assert.equal(page.gives({ type: 'image/jpeg' }).defaultPrevented, true, where);
        assert.equal((await onThePage()).gives({ type: 'image/jpeg' }).defaultPrevented, false, 'and not where it is put in the box');
      } finally { page.back(); }
    }
  });

  it('has what it said under its picture', () => {
    assert.match(css, /\n\.munch-own-answer \{[^}]*bottom: auto;[^}]*align-content: normal;/, 'in the middle of the room, at bigger letters, it was across his head');
  });
});
