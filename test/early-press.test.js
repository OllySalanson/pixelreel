// The front page's own keys, pressed before the scripts that hear them have come (site/js/boot.js, site/js/onepress.js). On a slow phone they are drawn 4 seconds
// in, and heard nothing until 16: Easier reading, the voice, a photo, a question to try, each press was lost without a word (24 Dec 2026).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { runInNewContext } from 'node:vm';
import { hears, wakes } from '../site/js/onepress.js';
import { sitePage } from '../service/site.mjs';
import { onPage } from './small-page.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const home = sitePage('home', 'https://reels.example', { values: { here: 'on' }, narrators: ['anna', 'vera'] });
const settle = () => new Promise((done) => { setImmediate(done); });

/** Runs boot.js on `document` as a page is read, and gives a press of one of its keys before anything else has come. */
function boots(document) {
  const clicks = [], heard = {}, still = () => ({ matches: false, addEventListener() {} }), store = { getItem: () => null, setItem() {}, removeItem() {} };
  runInNewContext(read('site/js/boot.js'), {
    document: Object.assign(document, { addEventListener() {} }), addEventListener: (type, run) => { if (type === 'click') clicks.push(run); else heard[type] = run; },
    location: { pathname: '/', search: '', hash: '' }, navigator: { onLine: true }, localStorage: store, sessionStorage: store, matchMedia: still,
    setTimeout() {}, URL, URLSearchParams, MutationObserver: class { observe() {} disconnect() {} }
  });
  return Object.assign(async (key) => { await key.press(); for (const run of clicks) run({ target: key, preventDefault() {} }); }, { heard });
}

describe('the scripts of a page', () => {
  it('are all asked for by boot.js, which a browser runs once the styles before it are in', async () => {
    await onPage(home, { address: '/' }, async ({ document }) => {
      const named = () => [...document.querySelectorAll('link')].filter((link) => /\/(?:site\/js|src)\//.test(link.getAttribute('href'))).map((link) => link.rel ?? link.getAttribute('rel'));
      const before = named();
      assert.ok(before.length > 80 && before.every((rel) => rel === 'ahead'), 'none before');
      boots(document);
      assert.deepEqual(named(), before.map(() => 'modulepreload'));
    });
  });
});

describe('a key of the front page, pressed before its script has come', () => {
  const KEYS = ['.mynotes-comfort', '.mynotes-voice', '#mynotes-turn', '.foot-key', '.mynotes-try-one'];

  it('shows that it was, and is pressed once as that wakes', async () => {
    for (const which of KEYS) {
      await onPage(home, { address: '/' }, async ({ document }) => {
        const click = boots(document), key = document.querySelector(which), words = key.textContent, pressed = [];
        await click(key);
        assert.ok(key.classList.contains('is-pressed'), which);
        assert.equal(key.textContent, words, `${which}: there is no room in it for more, so it blinks`);
        hears(key, () => { pressed.push(which); });
        await settle();
        assert.deepEqual([pressed, key.classList.contains('is-pressed')], [[which], false]);
        await click(key);
        assert.deepEqual([pressed.length, key.classList.contains('is-pressed')], [2, false], `${which}: awake, a press is a press`);
      });
    }
    const blinks = /\n:is\(([^)]+)\)\.is-pressed \{ animation: starting/.exec(read('site/css/site.css'))[1].split(', ');
    for (const one of ['.mynotes-comfort', '.mynotes-key', '.foot-key', '.mynotes-try-one', '.munch-ask']) assert.ok(blinks.includes(one), one);
  });

  it('makes what is in the box as it wakes, by a press or by Enter, and with nothing in it has the cursor put there', async () => {
    await onPage(home, { address: '/' }, async ({ $, document }) => {
      assert.match(home, /id="mynotes-make"[^>]* disabled>/, 'off where no script runs');
      const click = boots(document), make = $('mynotes-make'), box = $('mynotes-box'), words = make.textContent, made = [], focused = [];
      assert.equal(make.disabled, false, 'and on from the moment it is read');
      box.focus = () => focused.push('box');
      await click(make);
      assert.deepEqual([focused, make.textContent], [['box'], words], 'nothing to make a reel of yet');
      box.value = 'Why is the sky blue?';
      await click(make);
      assert.deepEqual([make.textContent, make.classList.contains('is-pressed')], ['One moment.', true]);
      make.click = () => { made.push(box.value); };
      wakes(make);
      await settle();
      assert.deepEqual([made, make.textContent, make.classList.contains('is-pressed')], [['Why is the sky blue?'], words, false]);
    });
    await onPage(home, { address: '/' }, async ({ $, document }) => {
      const { heard } = boots(document), box = $('mynotes-box'), pressed = [];
      $('mynotes-make').click = () => { pressed.push(box.value); };
      const enter = (value, more = {}) => { let kept = true; Object.assign(box, { value, selectionStart: value.length }); heard.keydown({ target: box, key: 'Enter', preventDefault() { kept = false; }, ...more }); return kept; };
      assert.deepEqual([enter('Why?'), enter('Why?', { repeat: true })], [false, false], 'held down, it is one press, and no new line');
      assert.deepEqual([enter('It says:'), enter('One', { shiftKey: true }), enter('Two', { isComposing: true })], [true, true, true], 'a new line, or a word being chosen');
      assert.deepEqual(pressed, ['Why?']);
      let sent = true;
      heard.submit({ target: $('mynotes-add'), preventDefault() { sent = false; } });
      assert.equal(sent, false, 'the page is never loaded again by it');
      $('mynotes-make').pixelreel = true;
      assert.equal(enter('Awake'), true, 'left to the box once it is awake');
    });
    const notes = read('site/js/notes.js');
    assert.ok(notes.indexOf('queueMicrotask(chose);') > 0 && notes.indexOf('\n  wakes(make);') > notes.indexOf('queueMicrotask(chose);'), 'a photo chosen before is clipped on first');
  });

  it('says so to a screen reader where only that is told, and leaves the line as hidden as it was', async () => {
    await onPage(home, { address: '/' }, async ({ $, document }) => {
      const click = boots(document), key = document.querySelector('.mynotes-comfort'), says = $('mynotes-try-says');
      await click(key);
      assert.deepEqual([says.textContent, says.classList.contains('sr-only')], ['One moment.', true]);
      hears(key, () => {});
      await settle();
      assert.deepEqual([says.textContent, says.classList.contains('sr-only')], ['', true]);
    });
  });

  it('opens the list of photos there and then, as a browser does it only in the press itself, and never asks for the microphone later', async () => {
    await onPage(home, { address: '/' }, async ({ $, document }) => {
      const click = boots(document), opened = [];
      $('mynotes-files').click = () => { opened.push('photos'); };
      await click($('mynotes-file'));
      assert.deepEqual([opened, $('mynotes-file').classList.contains('is-pressed')], [['photos'], false]);
      hears($('mynotes-file'), () => { opened.push('by its own script'); });
      await settle();
      assert.equal(opened.length, 1, 'once');
      await click($('mynotes-mic'));
      assert.equal($('mynotes-mic').classList.contains('is-pressed'), false);
    });
    assert.match(read('site/js/notes.js'), /\n {2}if \(files\.files\?\.length\) queueMicrotask\(chose\);/, 'and what was chosen meanwhile is taken as the box wakes');
  });

  it('is told of by every script that hears one', () => {
    for (const [file, how] of [['comfort', /hears\(opener,/], ['place', /hears\(opener,/], ['voice', /hears\(opener,/], ['letter', /if \(ask\) hears\(ask,/], ['notes', /hears\(filer,[\s\S]*hears\(one,[\s\S]*if \(turn\) hears\(turn,/]]) assert.match(read(`site/js/${file}.js`), how, file);
  });
});
