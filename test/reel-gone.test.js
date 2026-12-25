// A reel that goes, or a line of it that cannot be had, while somebody watches: two readers of the code, 25 December 2026.
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { guessFor } from '../service/guess.mjs';
import { watching } from './watched.js';

const id = 'abcdefghijklmnopqrstuv', BASE = 'https://reels.example', GONE = 'This reel has gone: whoever made it has deleted it.';
const reelOf = (lines, title = 'Tea') => ({ format: 'pixelreel/1', title, scenes: lines.map((say, i) => ({ title: `S${i + 1}`, caption: `cap ${i + 1}`, say, picture: { type: 'big', text: `S${i + 1}` } })) });
const clipsOf = (lines, n = lines.length) => lines.slice(0, n).map((text, i) => ({ text, file: `${BASE}/r/${id}/audio/s${i + 1}.mp3`, seconds: 4 }));
const heard = (said) => said.map(({ by }) => /s\d/.exec(by)[0]);
const shown = (page) => page.words.children.filter((line) => line.classList.contains('on')).map((line) => line.textContent);
const part = (name) => globalThis.document.getElementById(name);
const FIVE = ['One is here now.', 'Two is here now.', 'Three is here now.', 'Four is here now.', 'Five is here now.'];

it('a reel guessed at still ends on its answer though one recording has to be asked for again', () => {
  const lines = ['Popcorn pops because water inside turns to steam.', 'A kernel has a hard, tight shell.', 'Heat makes the water boil.', 'The shell splits.', 'Foam rushes out.', 'Shake the pan.'], reel = reelOf(lines, 'Popcorn');
  let failed = false;
  const answer = (path) => (path.includes('/play.json') ? { state: 'ready', title: reel.title, reel, clips: clipsOf(lines), playful: true, taught: 'Steam bursts it.', from: { what: 'question' }, guess: guessFor('Why does popcorn pop?', reel) } : { next: [] });
  /** The page's new parts, laid out: the names of the line-up fit in it. */
  const laid = (path) => {
    const { document } = globalThis, make = document.createElement.bind(document);
    if (!document.laid) document.createElement = (tag) => Object.assign(make(tag), { scrollWidth: 80, clientWidth: 80, offsetHeight: 20 });
    document.laid = true;
    document.querySelector('.reel-screen').offsetHeight = 300;
    return answer(path);
  };
  return watching({ id, state: 'ready', answer: laid, seconds: (src) => { if (src.endsWith('/s4.mp3') && !failed) { failed = true; return null; } return 4; } }, async ({ page, said, pass }) => {
    page.root.querySelectorAll('.guess-key')[2].click();
    const last = page.show.reel.scenes.at(-1).draw;
    await pass(45_000);
    assert.deepEqual(heard(said), ['s2', 's3', 's4', 's5', 's6', 's1']);
    assert.equal(said.at(-1).draw, last, 'with who did it in its picture');
  });
});

it('a reel deleted as a friend watches it says so at the first line that cannot be had', () => {
  let gone = false;
  return watching({ id, state: 'ready', seconds: (src) => (gone && !/s[12]\.mp3/.test(src) ? null : 4), answer: (path) => (path.includes('/next') ? { next: [] } : gone ? { state: 'gone' } : { state: 'ready', title: 'Tea', reel: reelOf(FIVE), clips: clipsOf(FIVE) }) }, async ({ page, said, pass }) => {
    page.start();
    await pass(1000);
    gone = true;
    await pass(12_000);
    assert.deepEqual([heard(said), shown(page), globalThis.document.querySelector('.watch-foot [data-send-it]').hidden, part('sheet').hidden, part('watch-kept').hidden], [['s1', 's2'], [GONE], true, true, true]);
  });
});

// a reader of that mend, the same night: only a recording that could not be had told the page, so with them all here already it played on, and offered Send it at its end
it('and where every recording of it is here already, says so as it ends', () => {
  let gone = false;
  const ready = { state: 'ready', title: 'Tea', reel: reelOf(FIVE), clips: clipsOf(FIVE) };
  return watching({ id, state: 'ready', seconds: () => 4, answer: (path) => (path.includes('/next') ? { next: [] } : path.includes('/play.json') ? (gone ? { state: 'gone' } : ready) : {}) }, async ({ page, pass }) => {
    page.start();
    await pass(1000);
    gone = true;
    await pass(30_000);
    const sends = () => globalThis.document.querySelectorAll('.watch-foot [data-send-it]').some((send) => !send.hidden);
    assert.deepEqual([shown(page), sends(), part('sheet').hidden], [[GONE], false, true]);
  });
});

it('and no answer asked for before it went, and come after, brings Send it back', () => {
  let gone = false, come = null;
  const ready = { state: 'ready', title: 'Tea', reel: reelOf(FIVE), clips: clipsOf(FIVE) }, begun = { ...ready, state: 'recording', clips: clipsOf(FIVE, 3), playable: true, lines: 5, recorded: 3, guesses: [] };
  const answer = (path) => (path.includes('/next') ? { next: [] } : !path.includes('/play.json') ? {} : !gone ? begun : path.includes('seen=') ? new Promise((done) => { come = () => done(ready); }) : { state: 'gone' });
  return watching({ id, answer, seconds: (src) => (gone && !/s[12]\.mp3/.test(src) ? null : 4) }, async ({ page, pass }) => {
    page.start();
    await pass(1000);
    gone = true;
    await pass(12_000);
    const looks = () => [shown(page), globalThis.document.querySelectorAll('.watch-foot [data-send-it]').some((send) => !send.hidden)];
    assert.deepEqual([looks(), typeof come], [[[GONE], false], 'function']);
    come();
    await pass(3000);
    assert.deepEqual(looks(), [[GONE], false]);
  });
});

it('one deleted while the last of it is still recorded offers nothing to print or to copy', () => {
  let now = { state: 'recording', title: 'Tea', reel: reelOf(FIVE), clips: clipsOf(FIVE, 3), playable: true, lines: 5, recorded: 3, guesses: [] };
  return watching({ id, answer: () => now }, async ({ page, pass }) => {
    page.start();
    await pass(1000);
    now = { state: 'gone' };
    await pass(5000);
    assert.deepEqual([shown(page), part('sheet').hidden, part('watch-kept').hidden], [[GONE], true, true]);
  });
});

// one with every word of it chosen in Easier reading after it went: the pictures and the words of it were all drawn again under the sorry
it('and nothing chosen in Easier reading afterwards draws its pictures again', () => {
  let gone = false;
  const heardBy = {}, ready = { state: 'ready', title: 'Tea', reel: reelOf(FIVE), clips: clipsOf(FIVE) };
  return watching({ id, state: 'ready', answer: (path) => (path.includes('/next') ? { next: [] } : path.includes('/play.json') ? (gone ? { state: 'gone' } : ready) : {}), browser: { addEventListener: (name, fn) => { (heardBy[name] ??= []).push(fn); } } }, async ({ page, pass }) => {
    const { document } = globalThis, root = document.querySelector('.reel'), make = document.createElement.bind(document);
    document.createElement = (tag) => (tag === 'canvas' ? Object.assign(make(tag), { getContext: root.querySelector('canvas').getContext }) : make(tag));
    (await import('../site/js/sheet.js')).startSheet();
    const words = (which) => { document.documentElement.dataset.words = which; for (const fn of heardBy.comfort) fn(); };
    words('all');
    assert.deepEqual([part('sheet').hidden, part('sheet-list').children.length], [false, 5]);
    page.start();
    await pass(1000);
    gone = true;
    await pass(30_000);
    assert.deepEqual([shown(page), part('sheet').hidden], [[GONE], true]);
    words('few');
    assert.equal(part('sheet').hidden, true);
  });
});

it('the sorry is drawn again where its picture is made another size, as a phone is turned', () => {
  const sized = [];
  let frames = [];
  return watching({ id, state: 'writing', answer: () => ({ state: 'failed', error: 'It did not work.', title: 'Tea' }), browser: { requestAnimationFrame: (fn) => frames.push(fn), ResizeObserver: class { constructor(fn) { this.fn = fn; } observe(one) { sized.push([one, this.fn]); } disconnect() {} } } }, async ({ page, pass }) => {
    const run = () => { const now = frames; frames = []; for (const fn of now) fn(performance.now()); };
    run();
    await pass(500);
    run();
    run();
    const canvas = page.root.querySelector('canvas');
    for (const [one, fn] of sized) if (one === canvas) fn([]);
    assert.ok(frames.length > 0, 'and not only while it is waited for');
  });
});

for (const press of ['a key', 'a tap', 'the lock screen']) {
  it(`${press} plays nothing of a reel that has gone, and leaves what is said of it`, () => {
    let now = { state: 'recording', title: 'Tea', reel: reelOf(FIVE), clips: clipsOf(FIVE, 3), playable: true, lines: 5, recorded: 3, guesses: [] };
    const phone = { set: {}, setActionHandler(name, fn) { this.set[name] = fn; } };
    return watching({ id, answer: () => now, browser: { navigator: { onLine: true, mediaSession: phone }, MediaMetadata: class {} } }, async ({ page, said, pass }) => {
      page.start();
      await pass(1000);
      now = { state: 'gone' };
      await pass(4000);
      const before = said.length;
      if (press === 'a key') page.keyed({ key: ' ', target: page.root, preventDefault() {} });
      else if (press === 'a tap') page.canvas.onclick({ detail: 1 });
      else phone.set.play?.();
      await pass(3000);
      assert.deepEqual([said.length - before, shown(page)], [0, [GONE]]);
    });
  });
}
