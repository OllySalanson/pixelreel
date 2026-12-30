// The front page's own keys, pressed before the scripts that hear them have come (site/js/boot.js, site/js/onepress.js). On a slow phone they are drawn 4 seconds
// in, and heard nothing until 16: Easier reading, the voice, a photo, a question to try, each press was lost without a word (24 Dec 2026).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { runInNewContext } from 'node:vm';
import { droppedFile } from '../site/js/notes.js';
import { hears, wakes } from '../site/js/onepress.js';
import { FORGOTTEN, TAB_WORDS_AT, wordsAt } from '../site/js/unsent.js';
import { frontSideHtml } from '../service/front.mjs';
import { sitePage } from '../service/site.mjs';
import { onPage } from './small-page.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const home = sitePage('home', 'https://reels.example', { values: { here: 'on' }, narrators: ['anna', 'vera'] });
const settle = () => new Promise((done) => { setImmediate(done); });

/** Runs boot.js on `document` as a page is read, and gives a press of one of its keys before anything else has come. */
function boots(document, { tab = {}, device = {}, path = '/', page = {} } = {}) {
  const clicks = [], heard = {}, all = {}, timers = [], watchers = [], still = () => ({ matches: false, addEventListener() {} });
  const store = (kept) => ({ getItem: (key) => kept[key] ?? null, setItem: (key, value) => { kept[key] = value; }, removeItem: (key) => { delete kept[key]; } });
  const listens = (type, run) => { if (type === 'click') clicks.push(run); else heard[type] = run; (all[type] ??= []).push(run); };
  for (const [name, usual] of Object.entries({ scrollY: 0, innerWidth: 1280, innerHeight: 800 })) page[name] ??= usual;
  runInNewContext(read('site/js/boot.js'), Object.assign(page, {
    document: Object.assign(document, { addEventListener: listens }), addEventListener: listens, fetch: async () => {}, TypeError, PointerEvent: class { constructor(type, more) { Object.assign(this, { type, ...more }); } },
    location: { pathname: path, host: 'reels.example', search: '', hash: '', reload() {} }, navigator: { onLine: true }, localStorage: store(device), sessionStorage: store(tab), matchMedia: still,
    setTimeout: (run, ms) => { timers.push({ run, ms }); }, URL, URLSearchParams, MutationObserver: page.MutationObserver ?? class { constructor(run) { watchers.push(run); } observe() {} disconnect() {} }
  }));
  return Object.assign(async (key) => { await key.press(); for (const run of clicks) run({ target: key, preventDefault() {} }); }, {
    all, heard, timers, isRead: (changes = []) => { for (const run of watchers) run(changes); }, hears: (type, event = {}) => { for (const run of all[type] ?? []) run(event); }
  });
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

describe('a key held as a lift\'s is, by a finger', () => {
  it('is pressed as the finger leaves it, once, where a phone makes a long press of it', async () => {
    await onPage(home, { address: '/' }, async ({ document }) => {
      const { all } = boots(document), said = (type, e) => { let kept = true, on = true; for (const run of all[type]) if (on) run({ preventDefault() { kept = false; }, stopImmediatePropagation() { on = false; }, ...e }); return kept; };
      const pressed = [], key = { closest: (which) => (/summary/.test(which) ? key : null), contains: (one) => one === key, dispatchEvent: (e) => { pressed.push([e.type, e.detail]); } };
      const hold = (target, { under = target, pointerType = 'touch', menu = true } = {}) => {
        document.elementFromPoint = () => under;
        said('pointerdown', { target, pointerType });
        const kept = menu ? said('contextmenu', { target }) : true;
        said('pointerup', { target, clientX: 5, clientY: 5, timeStamp: 3000 });
        return kept;
      };
      assert.equal(hold(key), false, 'and the phone offers to copy nothing');
      assert.deepEqual(pressed, [['click', 1]]);
      assert.equal(said('click', { target: key, isTrusted: true, timeStamp: 3010 }), false, 'the browser\'s own press after it is the same one');
      assert.equal(said('click', { target: key, isTrusted: true, timeStamp: 3400 }), true, 'and the next is another');
      hold(key, { menu: false });
      hold(key, { under: {} });
      assert.equal(hold(key, { pointerType: 'mouse' }), true, 'a mouse\'s right button has its menu');
      assert.equal(hold({ closest: () => null }), true, 'and so has a link, or words');
      const label = (type) => { const it = { closest: () => it, control: { type }, contains: () => true, dispatchEvent: () => pressed.push(type) }; return it; };
      hold(label('checkbox'));
      assert.equal(hold(label('email')), true, 'and the words over a box to type in');
      assert.equal(pressed.pop(), 'checkbox', 'a tick is a key too');
      assert.equal(pressed.length, 1, 'a short press is the browser\'s, and a finger that slides off presses nothing');
    });
  });
});

describe('a question pressed on the examples wall', () => {
  const kept = (words, ago = 0) => ({ [`${TAB_WORDS_AT.asked}wall`]: JSON.stringify({ at: Date.now() - ago, words }) });

  it('is in sight, big, from the first moment of the home page to its reel, and never for long, nor on another page, nor for one pressed a while ago', async () => {
    for (const [tab, path, shown] of [[kept(["Why can't you tickle yourself?", 'why-cant-you-tickle-yourself']), '/', true], [kept(['Why?', 'why'], 20_000), '/', false], [kept(['Why?', 'why']), '/how', false], [kept(['Why?', 'x");']), '/', false], [kept(['Why?']), '/', false], [{}, '/', false]]) {
      await onPage(home, { address: path }, async ({ document }) => {
        const root = document.documentElement, said = {};
        root.style = { setProperty: (name, value) => { said[name] = value; } };
        const { timers } = boots(document, { tab, path });
        assert.equal(root.dataset.curtain, shown ? 'wall' : undefined, JSON.stringify([tab, path]));
        assert.deepEqual(said['--way-film'], shown ? 'url("/site/art/film-why-cant-you-tickle-yourself.png")' : undefined);
        if (!shown) return;
        assert.equal(said['--way-words'], `"Why can't you tickle yourself?"`);
        timers.find(({ ms }) => ms === 8000).run();
        assert.equal(root.dataset.curtain, undefined, 'and the page is there, whatever became of its scripts');
      });
    }
  });

  it('has a mark of its own for that dark, which no other page or script has for anything', () => {
    // it was `data-way`, which /app has for the kind of phone held (whichphone.js): a cover nobody could see lay over the whole of that page, for good, and nothing on it could be pressed (24 Dec 2026)
    const over = [...read('site/css/site.css').matchAll(/:root\[data-([a-z-]+)\] body::(?:before|after) \{[^}]*position: fixed/g)].map(([, name]) => name);
    assert.deepEqual(over, ['curtain', 'curtain']);
    for (const folder of ['site/js', 'site/pages', 'service']) for (const file of readdirSync(new URL(`../${folder}`, import.meta.url)).filter((one) => /\.(?:m?js|html)$/.test(one) && one !== 'boot.js' && one !== 'notes.js')) assert.doesNotMatch(read(`${folder}/${file}`), /dataset\.curtain|data-curtain/, `${folder}/${file}`);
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
    // and on How it works, a voice to hear, which says so on its own key, and an accent, which has no room to
    for (const [which, said] of [['[data-hear-mine]', 'One moment.'], ['[data-accent]', null]]) {
      await onPage(sitePage('how', 'https://reels.example', { values: { here: 'on' }, narrators: ['imogen', 'hugh', 'catriona'], usual: 'imogen' }), { address: '/how' }, async ({ document }) => {
        const click = boots(document, { path: '/how' }), key = document.querySelector(which);
        assert.ok(key, which);
        const words = key.textContent;
        let pressed = 0;
        await click(key);
        assert.deepEqual([key.classList.contains('is-pressed'), key.textContent], [true, said ?? words], which);
        key.addEventListener('click', () => { pressed++; });
        wakes(key);
        await settle();
        assert.deepEqual([pressed, key.classList.contains('is-pressed'), key.textContent], [1, false, words], which);
      });
    }
    for (const [file, how] of [['theatre', /\n {4}wakes\(button\);/], ['voice', /for \(const accent of accents\) hears\(accent, /]]) assert.match(read(`site/js/${file}.js`), how);
    const blinks = /\n:is\(([^)]+)\)\.is-pressed \{ animation: starting/.exec(read('site/css/site.css'))[1].split(', ');
    for (const one of ['.mynotes-comfort', '.mynotes-key', '.foot-key', '.mynotes-try-one', '.starter', '.poster']) assert.ok(blinks.includes(one), one);
  });

  it('is kept beside the box of somebody signed in too, to begin with or to watch', async () => {
    // "A letter I got", the first thing there, did nothing and said nothing until the scripts had come: the list of what is kept left these out (25 Dec 2026)
    await onPage(`<main>${frontSideHtml([{ name: 'gas-meter', scene: 1, title: 'A gas meter' }], { till: true })}</main>`, { address: '/' }, async ({ document }) => {
      for (const which of ['[data-starter]', '.starter[data-reel]']) {
        const click = boots(document), key = document.querySelector(which), pressed = [];
        await click(key);
        assert.ok(key.classList.contains('is-pressed'), which);
        key.click = () => { pressed.push(which); };
        wakes(key);
        await settle();
        assert.deepEqual([pressed, key.classList.contains('is-pressed')], [[which], false]);
      }
    });
    assert.match(read('site/js/notes.js'), /\n {4}wakes\(start\);\n/);
    assert.match(read('site/js/theatre.js'), /for \(const button of document\.querySelectorAll\('button\[data-reel\], button\[data-reels\]'\)\) wakes\(button\);/);
  });

  it('makes what is in the box as it wakes, by a press or by Enter, and with nothing in it has the cursor put there', async () => {
    await onPage(home, { address: '/' }, async ({ $, document }) => {
      assert.match(home, /id="mynotes-make"[^>]* disabled>/, 'off where no script runs');
      const click = boots(document), make = $('mynotes-make'), box = $('mynotes-box'), words = make.textContent, made = [], focused = [];
      assert.equal(make.disabled, false, 'and on from the moment it is read');
      box.focus = () => focused.push('box');
      await click(make);
      assert.deepEqual([focused, make.textContent], [['box'], words], 'nothing to make a reel of yet');
      const film = document.querySelector('#first-film .ff-press');
      Object.defineProperty(film, 'offsetWidth', { value: 300, configurable: true });
      await click(make);
      assert.deepEqual([focused.length, make.textContent], [1, 'One moment.'], 'the film beside it is in sight: the press is kept for it, and seen to be');
      click.hears('input', { target: box });
      assert.deepEqual([make.textContent, make.pixelreelPressed, film.pixelreelPressed], [words, undefined, undefined], 'and is let go of once they write: no reel of half a question');
      await click(make);
      $('mynotes-files').click = () => {};
      await click($('mynotes-file'));
      assert.deepEqual([make.textContent, film.pixelreelPressed], [words, undefined], 'or go for a photo');
      let played = 0;
      film.click = () => { played += 1; };
      make.click = () => made.push('a reel nobody asked for');
      await click(make);
      box.value = 'What was in the box last time';   // put back as the box wakes, so nothing is heard of it
      wakes(make); wakes(film);
      await settle();
      assert.deepEqual([played, made, make.textContent], [1, [], words], 'the film, and never a reel');
      for (const key of [make, film]) delete key.pixelreel;
      delete make.click;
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
      assert.equal(enter(''), false);
      assert.deepEqual(pressed, ['Why?'], 'and with nothing in it, no film: the cursor is there already');
      $('mynotes-files').files = [{ name: 'letter.jpg' }];
      enter('');
      assert.deepEqual(pressed, ['Why?', ''], 'but a photo chosen is something to make one of');
      $('mynotes-files').files = [];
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
    for (const [file, how] of [['comfort', /hears\(opener,/], ['place', /hears\(opener,/], ['voice', /hears\(opener,/], ['notes', /hears\(filer,[\s\S]*hears\(one,[\s\S]*if \(turn\) hears\(turn,/]]) assert.match(read(`site/js/${file}.js`), how, file);
  });
});

describe('a page whose scripts do not come', () => {
  const lostScript = { target: { localName: 'script', src: 'https://reels.example/v/abcdefghijkl/site/js/main.js' } }, reload = (document) => document.querySelector('.reload a');

  it('has the key say One moment. no longer, and where to go, once it says it may not be working', async () => {
    await onPage(home, { address: '/' }, async ({ $, document }) => {
      const click = boots(document), make = $('mynotes-make'), words = make.textContent, led = [], made = [];
      reload(document).focus = () => { led.push('Load it again'); };
      $('mynotes-box').value = 'Why is the sky blue?';
      await click(make);
      assert.equal(make.textContent, 'One moment.');
      click.timers.find(({ ms }) => ms === 20_000).run();
      assert.deepEqual([make.textContent, make.classList.contains('is-pressed'), document.documentElement.dataset.lost], [words, false, 'yes'], 'only slow, as far as anybody knows');
      await click(make);
      assert.deepEqual([make.textContent, led], [words, ['Load it again']]);
      make.click = () => { made.push($('mynotes-box').value); };
      wakes(make);
      await settle();
      assert.deepEqual([made, make.textContent], [['Why is the sky blue?'], words], 'and the press is made where it wakes after all');
    });
    await onPage(home, { address: '/' }, async ({ $, document }) => {
      const click = boots(document), make = $('mynotes-make'), words = make.textContent, led = [];
      reload(document).focus = () => { led.push('Load it again'); };
      $('mynotes-box').value = 'Why is the sky blue?';
      await click(make);
      click.hears('error', lostScript);
      assert.deepEqual([make.textContent, make.classList.contains('is-pressed'), make.pixelreelPressed], [words, false, undefined], 'known to be lost: no press will be heard');
      await click(make);
      assert.deepEqual([make.textContent, make.pixelreelPressed, led], [words, undefined, ['Load it again']]);
    });
  });

  it('gives back what was typed as it is loaded again, from this tab alone, till the box is awake', async () => {
    const tab = {}, device = {}, typed = 'Can a letter from the council\nbe wrong?', at = 'pixelreel-early:make';
    assert.ok(at.startsWith(TAB_WORDS_AT.early), 'let go of with the rest (unsent.js)');
    await onPage(home, { address: '/' }, async ({ $, document }) => {
      const page = boots(document, { tab, device });
      $('mynotes-box').value = typed;
      page.hears('input');   // and not as it is left: Safari says nothing then, where the page is still coming
      assert.deepEqual([JSON.parse(tab[at]).words, Object.keys(tab), device], [[typed], [at], {}]);
      assert.deepEqual(wordsAt({ getItem: (key) => tab[key] ?? null }, at), [typed], 'as the others are kept');
    });
    await onPage(home, { address: '/' }, async ({ $, document }) => {
      const page = boots(document, { tab, device });
      page.isRead();
      assert.equal($('mynotes-box').value, typed);
      assert.ok(tab[at], 'its scripts may be lost again');
      document.documentElement.dataset.account = 'in';
      page.hears('input');
      assert.ok(JSON.parse(tab[at]).theirs, 'typed signed in, it goes with that account');
      delete document.documentElement.dataset.account;
      $('mynotes-box').value = '';
      page.hears('input');
      assert.deepEqual(tab, {}, 'rubbed out, it is gone');
      $('mynotes-make').pixelreel = true;
      $('mynotes-box').value = typed;
      page.hears('input');
      assert.deepEqual(tab, {}, 'awake, the box keeps its own');
    });
    assert.match(read('site/js/notes.js'), /\n {2}keepWords\(tab, `\$\{TAB_WORDS_AT\.early\}\$\{id\}`, \[\]\);/, 'and lets go of these as it wakes, so none is there once a reel is made');
  });

  it('gives back nothing that was let go of, is a day old, or is under what is there', async () => {
    const at = 'pixelreel-early:make', now = Date.now(), kept = (when) => ({ [at]: JSON.stringify({ at: when, words: ['Why?'] }) });
    const read = async (tab, { device = {}, there = '' } = {}) => {
      let has;
      await onPage(home, { address: '/' }, async ({ $, document }) => { $('mynotes-box').value = there; boots(document, { tab, device }).isRead(); has = $('mynotes-box').value; });
      return has;
    };
    assert.equal(await read(kept(now - 1000)), 'Why?');
    assert.equal(await read(kept(now - 1000), { device: { [FORGOTTEN]: `${now - 500}` } }), '', 'signed out since, in another tab');
    assert.equal(await read(kept(now - 1000), { device: { [FORGOTTEN]: `${now - 500} theirs 0` } }), '', 'or somebody else signed in');
    assert.equal(await read(kept(now - 1000), { device: { [FORGOTTEN]: `${now - 5000}` } }), 'Why?');
    assert.equal(await read(kept(now - 25 * 3600_000)), '');
    assert.equal(await read(kept(now - 1000), { there: 'What moves in a wire?' }), 'What moves in a wire?');
    assert.equal(await read({ [at]: 'not what is kept there' }), '');
  });

  it('remembers what kind of file was with it, which is too big to keep, so the box can say so as it wakes', async () => {
    await onPage(home, { address: '/' }, async ({ $, document }) => {
      const tab = {}, page = boots(document, { tab });
      $('mynotes-files').files = [{ type: 'image/jpeg' }];
      page.hears('change');
      assert.deepEqual([Object.keys(tab), droppedFile({ getItem: (key) => tab[key] ?? null }, 'make')], [['pixelreel-file:make'], 'picture']);
    });
    assert.match(read('site/js/notes.js'), /const dropped = cameWith \|\| files\.files\?\.length \? null : droppedFile\(tab, id\);/, 'and not where it is there still');
  });
});

describe('the bar across the top, its words put into another language by the browser', () => {
  it('is measured again as they change, and watches nothing it changes itself', async () => {
    await onPage(home, { address: '/' }, async ({ document }) => {
      const watched = [], bar = document.querySelector('.top-in');
      const page = { MutationObserver: class { constructor(run) { this.run = run; } observe(what, how) { watched.push({ run: this.run, what, how }); } disconnect() {} } };
      boots(document, { page });
      for (const { run, what, how } of [...watched]) if (what === document.documentElement && how.childList) run([]);
      const [mine, ...more] = watched.filter(({ what }) => what === bar);
      assert.deepEqual([more.length, { ...mine.how }], [0, { childList: true, characterData: true, subtree: true }], 'its words, and none of the marks it puts on itself');
      let measured = 0;
      bar.parentElement.getBoundingClientRect = () => { measured++; return { top: 0, bottom: 72, height: 72 }; };
      mine.run([]);
      assert.ok(measured > 0);
    });
  });
});

describe('a phone turned on its side', () => {
  it('has what was being read back under the bar, and one made taller or shorter alone is left as it is', async () => {
    await onPage(home, { address: '/' }, async ({ document }) => {
      const page = { innerWidth: 412, innerHeight: 783, scrollY: 0 }, moved = [];
      const words = { isConnected: true, children: [], at: { top: 40, height: 200 }, getBoundingClientRect() { return { ...this.at, bottom: this.at.top + this.at.height }; } };
      const whole = { isConnected: true, children: [{ children: [], getBoundingClientRect: () => ({ top: -900, height: 400, bottom: -500 }) }, words], getBoundingClientRect: () => ({ top: -900, height: 5000, bottom: 4100 }) };
      const bar = document.querySelector('.top'), asks = [];
      bar.getBoundingClientRect = () => ({ top: 0, height: 72, bottom: 72 });
      document.elementFromPoint = (x, y) => { asks.push([x, y]); return whole; };
      const { hears: tells } = boots(document, { page: Object.assign(page, { scrollBy: (to) => moved.push(to) }) });
      tells('scrollend'); page.innerWidth = 863; tells('resize');
      assert.deepEqual([asks, moved], [[], []], 'at the top of the page there is no place to keep');
      page.innerWidth = 412; page.scrollY = 3000; tells('scrollend');
      page.innerHeight = 420; tells('resize');
      assert.deepEqual([asks, moved], [[[206, 80]], []], 'the keyboard up, or the address bar gone, is no turn');
      Object.assign(page, { innerWidth: 863, innerHeight: 364, scrollY: 0 }); words.at = { top: 2000, height: 100 }; tells('resize');
      assert.deepEqual(moved.map(({ top, behavior }) => [Math.round(top), behavior]), [[1940, 'instant']], 'a fifth of the way down the words that were there, not the whole they are in');
      tells('resize');
      assert.equal(moved.length, 1, 'once for each turn');
      page.scrollY = 0; tells('scrollend');
      Object.assign(page, { innerWidth: 412, innerHeight: 783 }); words.at = { top: 500, height: 200 }; tells('resize');
      assert.deepEqual([asks.length, Math.round(moved[1].top)], [1, 460], 'upright again, by the words he was reading, and not by what the turn had put there');
      document.fullscreenElement = {}; page.innerWidth = 863; tells('resize');
      assert.equal(moved.length, 2, 'and a film that fills the screen is no page to be read');
      delete document.fullscreenElement;
    });
  });
});

describe('a reel asked for again', () => {
  it('has its recordings where they were lost once, or never answered, and is asked for no more once it is all here', async (t) => {
    // the loss was kept for good: Try again on a Hear key asked for nothing, and never had a voice to play (25 Dec 2026)
    const { loadReel } = await import('../site/js/reels.js'), kept = globalThis.fetch, asked = [];
    const files = { json: JSON.parse(readFileSync(new URL('../reels/pixel-reel/reel.json', import.meta.url), 'utf8')), manifest: { voice: 'peter', clips: [] } };
    let how = 'lost';
    globalThis.fetch = (url, { signal } = {}) => {
      asked.push(url);
      if (how === 'lost' && url.endsWith('manifest.json')) return Promise.reject(new TypeError('gone'));
      if (how === 'hangs') return new Promise((_, no) => { signal.addEventListener('abort', () => no(Object.assign(new Error('stopped'), { name: 'AbortError' }))); });
      return Promise.resolve(Response.json(url.endsWith('manifest.json') ? files.manifest : files.json));
    };
    try {
      await loadReel('lost-once');
      how = 'comes';
      await loadReel('lost-once');
      await loadReel('lost-once');
      assert.equal(asked.filter((url) => url === '/reels/lost-once/audio/manifest.json').length, 2);
      t.mock.timers.enable({ apis: ['setTimeout'] });
      how = 'hangs';
      const hung = assert.rejects(loadReel('hangs-once'));
      t.mock.timers.tick(15_000);
      await hung;
      how = 'comes';
      assert.equal((await loadReel('hangs-once')).name, 'hangs-once');
    } finally { t.mock.timers.reset(); globalThis.fetch = kept; }
  });
});

describe('bigger letters, chosen half way down a page', () => {
  it('leave what was being read under the bar, and again as the letters come, and never take back somebody who has read on', async () => {
    await onPage(home, { address: '/' }, async ({ document }) => {
      const page = { innerWidth: 1280, innerHeight: 800, scrollY: 0 }, moved = [];
      const words = { isConnected: true, children: [], at: { top: 80, height: 200 }, getBoundingClientRect() { return { ...this.at, bottom: this.at.top + this.at.height }; } };
      document.querySelector('.top').getBoundingClientRect = () => ({ top: 0, height: 72, bottom: 72 });
      document.elementFromPoint = () => words;
      let come;
      document.fonts = { addEventListener() {}, load: () => new Promise((done) => { come = done; }) };
      Object.assign(page, { scrollBy: ({ top }) => { page.scrollY += top; words.at.top -= top; moved.push(Math.round(top)); } });
      const { hears: tells, isRead: chooses } = boots(document, { page }), bigger = [{ attributeName: 'data-size' }], letters = async () => { come(); await new Promise((done) => { setImmediate(done); }); };
      page.scrollY = 3000;
      tells('click', { target: { closest: (which) => (which === '[data-open="comfort"]' ? {} : null) } });   // an older Safari, which has said nothing of the scroll ending
      chooses([{ attributeName: 'data-account' }]);
      assert.deepEqual(moved, [], 'who is signed in moves no words');
      words.at = { top: 2580, height: 300 };
      chooses(bigger);
      assert.deepEqual([moved, words.at.top], [[2500], 80], 'where they were, whatever the browser did');
      words.at.top = 140;
      page.scrollY += 7;
      document.querySelector = ((was) => (which) => (which === 'dialog[open]' ? {} : was.call(document, which)))(document.querySelector);
      await letters();
      assert.equal(words.at.top, 80, 'and again once the letters are here, though the browser moved the page as they came');
      delete document.querySelector;
      document.querySelector('.top').getBoundingClientRect = () => ({ top: 0, height: 72, bottom: 72 });
      chooses(bigger);
      const so_far = moved.length;
      page.scrollY += 400;
      await letters();
      assert.equal(moved.length, so_far, 'reading on, with the panel shut');
    });
  });
});
