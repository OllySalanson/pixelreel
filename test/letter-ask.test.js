// Took the place of the tests of Count Dracula's letter among the things to try, which a press brought there to be eaten: it is a film now, that begins by itself (first-film.test.js).
// Somebody's own letter, asked for by "Feed me yours" on the film on the home page's first screen, or dropped on it (site/js/letter.js), for Reelie to hold up and eat (feed.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { sitePage } from '../service/site.mjs';
import { fakeContext } from './fake-canvas.js';

const css = readFileSync(new URL('../site/css/first.css', import.meta.url), 'utf8');

/** The page as letter.js sees it: where he would hold their letter, the film, the key for it, the box, and whatever is done to them, in `did`. */
async function onThePage({ feeds = null } = {}) {
  const did = [], heard = new Map();
  const node = (name) => ({
    name, dataset: {}, setAttribute() {}, append: (one) => { did.push(`${name} has ${one.name}`); }, getContext: () => fakeContext(), focus: () => { did.push(`${name} has the keyboard`); },
    addEventListener: (type, fn, how) => { heard.set(`${name} ${type}`, fn); how?.signal?.addEventListener('abort', () => heard.delete(`${name} ${type}`)); }
  });
  const holder = Object.assign(node('his place'), { parentElement: node('hero') }), yours = node('yours');
  const parts = { 'mynotes-files': Object.assign(node('photos'), { click: () => { did.push('photos asked for'); } }), 'mynotes-box': node('box'), 'first-film': node('film') };
  const was = ['document', 'matchMedia'].map((one) => [one, Object.getOwnPropertyDescriptor(globalThis, one)]);
  const set = (one, value) => Object.defineProperty(globalThis, one, { value, configurable: true, writable: true });
  set('document', undefined);
  const { startLetter } = await import('../site/js/letter.js');
  set('matchMedia', (asks) => ({ matches: /hover: hover/.test(asks), addEventListener() {} }));
  const doc = Object.assign(new EventTarget(), { querySelectorAll: () => [yours], getElementById: (id) => parts[id] ?? null, createElement: (tag) => node(tag), documentElement: { dataset: {} } });
  set('document', doc);
  startLetter(holder, feeds ?? (async () => ({ startFeed: () => ({ hold: (clip) => { did.push(`he holds ${clip.type}`); } }) })));
  const gives = (clip) => { const e = new CustomEvent('boxfile', { detail: clip, cancelable: true }); doc.dispatchEvent(e); return e; };
  return { did, holder, gives, hero: holder.parentElement, press: (name, how = 'click') => heard.get(`${name} ${how}`)(), back: () => { for (const [one, had] of was) { if (had) Object.defineProperty(globalThis, one, had); else delete globalThis[one]; } } };
}

describe('a letter of somebody\'s own, on the home page', () => {
  it('is asked for by a key on the film, and has nothing on the page until there is one', () => {
    const home = sitePage('home', 'https://reels.example', { values: { here: 'on' } });
    assert.match(home, /<button class="btn btn-paper ff-yours munch-yours" type="button">Feed me yours<span class="sr-only">: a photo or a PDF of a letter<\/span><\/button>/);
    assert.match(home, /<div class="munch" id="munch"><\/div>/);
    assert.match(css, /\n\.munch \{ display: none; /);
    assert.match(css, /\n\.munch\[data-own\] \{ display: block; /);
  });

  it('is chosen as by the box\'s own key for one, and he holds it up, and the box says nothing of it', async () => {
    const page = await onThePage();
    try {
      assert.deepEqual(page.did.splice(0), ['his place has canvas']);
      page.press('yours');
      assert.deepEqual(page.did.splice(0), ['photos asked for'], 'and nothing is made by itself');
      await new Promise(setImmediate);   // what holds it has come (feed.js)
      const given = page.gives({ type: 'image/jpeg' });
      assert.deepEqual([given.defaultPrevented, page.hero.dataset.feeding, page.did.splice(0)], [true, 'held', ['he holds image/jpeg']]);
      page.press('yours');
      page.press('photos', 'cancel');
      assert.deepEqual([page.gives({ type: 'image/jpeg' }).defaultPrevented, page.did.at(-1)], [false, 'box has the keyboard'], 'nothing chosen: he waits for nothing, and whoever is at a computer can paste it in the box');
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
        page.press('yours');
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
