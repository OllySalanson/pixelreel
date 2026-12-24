// On a phone, Reelie asks for the letter first of the things to try, and a press puts it there to be eaten (site/js/letter.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { sitePage } from '../service/site.mjs';
import { fakeContext } from './fake-canvas.js';

const css = readFileSync(new URL('../site/css/letter.css', import.meta.url), 'utf8');

/** The page as letter.js sees it: the letter, Reelie asking for it, and whatever it is told to do, in `did`. */
async function onThePage({ calm = false } = {}) {
  const did = [], frames = [], heard = new Map(), marks = new Set();
  const node = (name) => ({
    name, style: { setProperty() {} }, hidden: true, complete: true, naturalWidth: 704, naturalHeight: 985, dataset: {}, setAttribute() {}, append() {},
    addEventListener: (type, fn) => { heard.set(`${name} ${type}`, fn); }, focus: () => { did.push(`${name} has the keyboard`); }, getBoundingClientRect: () => ({ width: 343, height: 112 }), getContext: () => fakeContext()
  });
  const parts = Object.fromEntries(['.munch-page', '.munch-press', '.munch-watch', '.munch-answer', '.munch-mine'].map((part) => [part, node(part)]));
  parts['.munch-page'].dataset.answer = '/site/art/letter-answer.png';
  const holder = Object.assign(node('letter'), {
    querySelector: (part) => parts[part], querySelectorAll: () => [], matches: () => false, scrollIntoView: (how) => { did.push(`scrolled ${how.block} ${how.behavior}`); },
    hasAttribute: (mark) => marks.has(mark), toggleAttribute: (mark, on) => { marks[on ? 'add' : 'delete'](mark); }
  });
  const ask = Object.assign(node('ask'), { replaceWith: (other) => { did.push(`${other.name} in the place of ask`); } });
  const was = ['document', 'Image', 'ResizeObserver', 'requestAnimationFrame', 'cancelAnimationFrame', 'getComputedStyle', 'matchMedia', 'devicePixelRatio'].map((one) => [one, Object.getOwnPropertyDescriptor(globalThis, one)]);
  const set = (one, value) => Object.defineProperty(globalThis, one, { value, configurable: true, writable: true });
  set('Image', function Image() { return node('answer'); });
  set('ResizeObserver', class { observe() {} });
  set('requestAnimationFrame', (fn) => frames.push(fn)); set('cancelAnimationFrame', () => {});
  set('getComputedStyle', () => ({ position: 'absolute' })); set('devicePixelRatio', 1);
  set('matchMedia', () => ({ matches: calm, addEventListener() {} }));
  set('document', undefined);
  const { startLetter } = await import('../site/js/letter.js');
  set('document', { getElementById: (id) => (id === 'munch-ask' ? ask : null), createElement: (tag) => node(tag), documentElement: { dataset: calm ? { motion: 'off' } : {} } });
  startLetter(holder);
  await new Promise(setImmediate);
  return { did, holder, press: (name) => heard.get(`${name} click`)(), back: () => { for (const [one, had] of was) { if (had) Object.defineProperty(globalThis, one, had); else delete globalThis[one]; } } };
}

describe('Reelie asking for the letter on a phone', () => {
  it('is first of the things to try, over the questions, and says whose letter it is', () => {
    const home = sitePage('home', 'https://reels.example', { values: { here: 'on' } });
    const [, between] = /<div class="mynotes-try" id="mynotes-try">[\s\S]*?Easier reading<\/span><\/button>\s*<\/div>([\s\S]*?)<ul class="mynotes-try-list"/.exec(home);
    assert.match(between, /^\s*<button class="munch-ask" id="munch-ask" type="button"><svg class="px"[\s\S]*?<\/svg><span><span class="sr-only">Reelie says: <\/span>Feed me <span class="whole">Dracula\u2019s letter<\/span><\/span><\/button>\s*$/);
    assert.equal(home.split('id="munch-ask"').length, 2);
  });

  it('is on a phone alone, where the letter itself waits out of sight, so there is one of him', () => {
    assert.match(css, /\n\.munch-ask \{ display: none; \}/);
    const phone = css.split('@container hero not (min-width: 34rem) {\n')[1].split('\n}')[0];
    assert.match(phone, /> \.mynotes:not\(\[data-closed\]\) ~ \.munch \{ display: none; \}/);
    assert.match(phone, /> \.mynotes:not\(\[data-closed\]\) \.munch-ask \{ display: flex;/);
    assert.equal(phone.split(':root[data-scripts]:not([data-account="in"]) #make[data-here="on"]').length, 3, 'neither with no scripts, nor signed in, nor where no reels are made');
  });

  it('pressed, has the letter come to him there, with the keyboard on it, and eats it', async () => {
    const page = await onThePage();
    try {
      page.press('ask');
      await new Promise(setImmediate);
      assert.deepEqual(page.did, ['letter in the place of ask', '.munch-press has the keyboard', 'scrolled nearest smooth']);
      assert.equal(page.holder.dataset.going, '', 'eaten from that press, not from another');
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
