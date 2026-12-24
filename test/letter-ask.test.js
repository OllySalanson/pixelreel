// On a phone, Count Dracula's letter is the first of the things to try, and a press brings it there to be eaten (site/js/letter.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { sitePage } from '../service/site.mjs';
import { fakeContext } from './fake-canvas.js';

const css = readFileSync(new URL('../site/css/letter.css', import.meta.url), 'utf8');

/** The page as letter.js sees it: the letter, its key among the things to try, and whatever is done to them, in `did`. */
async function onThePage({ calm = false } = {}) {
  const did = [], frames = [], heard = new Map(), marks = new Set();
  const node = (name) => ({
    name, style: { setProperty() {} }, hidden: true, complete: true, naturalWidth: 704, naturalHeight: 985, dataset: {}, setAttribute() {}, append() {},
    addEventListener: (type, fn) => { heard.set(`${name} ${type}`, fn); }, focus: () => { did.push(`${name} has the keyboard`); }, getBoundingClientRect: () => ({ width: 343, height: 112 }), getContext: () => fakeContext()
  });
  const parts = Object.fromEntries(['.munch-page', '.munch-press', '.munch-watch', '.munch-answer', '.munch-mine', '.munch-photo'].map((part) => [part, node(part)]));
  parts['.munch-page'].dataset.answer = '/site/art/letter-answer.png';
  const holder = Object.assign(node('letter'), {
    querySelector: (part) => parts[part], querySelectorAll: () => [], matches: () => false, scrollIntoView: (how) => { did.push(`scrolled ${how.block} ${how.behavior}`); },
    hasAttribute: (mark) => marks.has(mark), toggleAttribute: (mark, on) => { marks[on ? 'add' : 'delete'](mark); }
  });
  const ask = Object.assign(node('ask'), { replaceWith: (other) => { did.push(`${other.name} in the place of ask`); } });
  const box = { 'mynotes-file': Object.assign(node('camera'), { click: () => { did.push('camera pressed'); } }), 'mynotes-files': node('photos'), 'munch-ask': ask };
  const was = ['document', 'Image', 'ResizeObserver', 'requestAnimationFrame', 'cancelAnimationFrame', 'getComputedStyle', 'matchMedia', 'devicePixelRatio'].map((one) => [one, Object.getOwnPropertyDescriptor(globalThis, one)]);
  const set = (one, value) => Object.defineProperty(globalThis, one, { value, configurable: true, writable: true });
  set('Image', function Image() { return node('answer'); });
  set('ResizeObserver', class { observe() {} });
  set('requestAnimationFrame', (fn) => frames.push(fn)); set('cancelAnimationFrame', () => {});
  set('getComputedStyle', () => ({ position: 'absolute' })); set('devicePixelRatio', 1);
  set('matchMedia', () => ({ matches: calm, addEventListener() {} }));
  set('document', undefined);
  const { startLetter } = await import('../site/js/letter.js');
  set('document', { getElementById: (id) => box[id] ?? null, createElement: (tag) => node(tag), documentElement: { dataset: calm ? { motion: 'off' } : {} } });
  startLetter(holder);
  await new Promise(setImmediate);
  return { did, holder, press: (name, how = 'click') => heard.get(`${name} ${how}`)(), back: () => { for (const [one, had] of was) { if (had) Object.defineProperty(globalThis, one, had); else delete globalThis[one]; } } };
}

describe('the letter among the things to try, on a phone', () => {
  it('is first of them, a question as they are, with an envelope, and no name on it', () => {
    const home = sitePage('home', 'https://reels.example', { values: { here: 'on' } });
    const [, between] = /<div class="mynotes-try" id="mynotes-try">[\s\S]*?Easier reading<\/span><\/button>\s*<\/div>([\s\S]*?)<ul class="mynotes-try-list"/.exec(home);
    assert.match(between, /^\s*<button class="mynotes-try-one munch-ask" id="munch-ask" type="button"><svg class="px"[^>]*aria-hidden="true"[\s\S]*?<\/svg><span>What does this letter want\?<\/span><\/button>\s*$/);
    assert.equal(home.split('id="munch-ask"').length, 2);
  });

  it('is on a phone alone, where the letter itself waits out of sight', () => {
    assert.match(css, /\n\.mynotes-try-one\.munch-ask \{ display: none; \}/);
    const phone = css.split('@container hero not (min-width: 34rem) {\n')[1].split('\n}')[0];
    assert.match(phone, /> \.mynotes:not\(\[data-closed\]\) ~ \.munch \{ display: none; \}/);
    assert.match(phone, /> \.mynotes:not\(\[data-closed\]\) \.munch-ask \{ display: flex;/);
    assert.equal(phone.split(':root[data-scripts]:not([data-account="in"]) #make[data-here="on"]').length, 3, 'neither with no scripts, nor signed in, nor where no reels are made');
  });

  it('pressed, has the letter come there in its place, with the keyboard on it, to be eaten at once', async () => {
    const page = await onThePage();
    try {
      page.press('ask');
      await new Promise(setImmediate);
      assert.deepEqual(page.did, ['letter in the place of ask', '.munch-press has the keyboard', 'scrolled nearest smooth']);
      assert.equal(page.holder.dataset.going, '', 'eaten from that press, not from another');
    } finally { page.back(); }
  });

  it('then asks for a photo of their own, with a thumb over the name, by the box\'s own camera', async () => {
    // on a phone there was nothing after the letter but popcorn: Now do mine was on a computer alone (24 Dec 2026)
    const home = sitePage('home', 'https://reels.example', { values: { here: 'on' } });
    assert.match(home, /<button class="btn btn-gold munch-photo" type="button" data-fed-only hidden><svg class="ico[^>]*aria-hidden="true"[\s\S]*?<\/svg><span>Now do mine <small>Put your thumb over your name\.<\/small><\/span><\/button>/);
    assert.match(css, /\n\.munch-photo \{ display: none; \}\n\.mynotes-try > \.munch > \.munch-photo \{ display: flex;/, 'where a computer has its own, in the film');
    assert.match(css, /\n\.mynotes-try > \.munch > \.munch-photo\[hidden\] \{ display: flex !important; visibility: hidden; \}/, 'its room kept from the first, so nothing under it moves');
    const page = await onThePage();
    try {
      page.press('.munch-photo');
      assert.deepEqual(page.did.splice(0), ['camera pressed'], 'and makes nothing by itself');
      page.press('photos', 'change');
      assert.deepEqual(page.did, ['camera has the keyboard'], 'as the key they pressed goes with the letter');
    } finally { page.back(); }
  });

  it('puts what it said under the film where the page is narrow, its room kept from the first, so nothing under it moves', async () => {
    const { pictureIn, placesOf } = await import('../site/js/letter.js');
    const at = placesOf(288, 112), beside = pictureIn(at), under = pictureIn(at, true);
    assert.ok(under.w > beside.w * 1.4, `the picture has the film to itself: ${under.w}, not ${beside.w}`);
    assert.ok(under.x + under.w <= at.film.x + at.film.w, 'and stays on it');
    assert.match(css, /@container hero not \(min-width: 21rem\) \{[\s\S]*?\.munch-answer \{ position: static;[\s\S]*?\.munch-answer\[hidden\] \{ display: block !important; visibility: hidden; \}/);
  });
});
