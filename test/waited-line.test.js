// What a press on the player does to a line that is not there yet, or not there any more: two readers of the code, 25 December 2026.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createNarrator } from '../src/narrator.js';
import { Player } from '../src/player.js';
import { placedWords } from '../site/js/aloud.js';
import { addTalker, soundElsewhere } from '../site/js/player.js';
import { SOUND_KEPT } from '../site/js/reels.js';
import { watching } from './watched.js';

const id = 'abcdefghijklmnopqrstuv', BASE = 'https://reels.example';
const reelOf = (lines) => ({ format: 'pixelreel/1', title: 'Tea', scenes: lines.map((say, i) => ({ title: `S${i + 1}`, caption: `cap ${i + 1}`, say, picture: { type: 'big', text: `S${i + 1}` } })) });
const clipsOf = (lines, n = lines.length) => lines.slice(0, n).map((text, i) => ({ text, file: `${BASE}/r/${id}/audio/s${i + 1}.mp3`, seconds: 4 }));
const FOUR = ['One is here now.', 'Two is here now.', 'Three is here now.', 'Four is here now.'];

describe('a line still being recorded', () => {
  it('is said from its top, however long it was waited for before a pause', () => {
    let now = { state: 'recording', title: 'Tea', reel: reelOf(FOUR), clips: clipsOf(FOUR, 2), playable: true, lines: 4, recorded: 2, guesses: [] };
    return watching({ id, answer: () => now }, async ({ page, said, pass }) => {
      page.start();
      await pass(500);
      page.onward();
      await pass(300);
      page.onward();
      await pass(6000);
      page.toggle();
      now = { state: 'ready', title: 'Tea', reel: reelOf(FOUR), clips: clipsOf(FOUR) };
      await pass(4000);
      page.toggle();
      await pass(9000);
      assert.deepEqual(said.map(({ by }) => /s\d/.exec(by)[0]), ['s1', 's2', 's3', 's4']);
    });
  });

  it('keeps its picture still until it comes', () => {
    let now = { state: 'recording', title: 'Tea', reel: reelOf(FOUR), clips: clipsOf(FOUR, 1), playable: true, lines: 4, recorded: 1, guesses: [] };
    return watching({ id, answer: () => now }, async ({ page, pass }) => {
      page.start();
      await pass(8500);
      assert.deepEqual([page.player.index, page.narrator.lastSource], [1, 'waiting']);
      assert.ok(page.player.elapsedMs < 100, `${page.player.elapsedMs} ms into a picture with nobody saying a word`);
      assert.ok(page.sceneTime() >= 3, 'and whole, not the empty place it begins with');
      now = { state: 'ready', title: 'Tea', reel: reelOf(FOUR), clips: clipsOf(FOUR) };
      await pass(4000);
      assert.equal(page.narrator.lastSource, 'clip');
      assert.ok(page.player.elapsedMs > 500, 'and goes on with it');
    });
  });

  it('that is put right while it is paused in the middle is said again from its top, as it is now', () => {
    const wrong = [FOUR[0], 'You have fourteen days to pay.', ...FOUR.slice(2)], right = wrong.with(1, 'You have twenty eight days to pay.');
    let now = { state: 'recording', title: 'Tea', reel: reelOf(wrong), clips: clipsOf(wrong, 4), playable: true, lines: 4, recorded: 4, guesses: [] };
    return watching({ id, answer: () => now }, async ({ page, said, pass }) => {
      page.start();
      await pass(500);
      page.onward();
      await pass(1500);
      page.toggle();
      now = { state: 'ready', title: 'Tea', reel: reelOf(right), clips: clipsOf(right).with(1, { text: right[1], file: `${BASE}/r/${id}/audio/s9.mp3`, seconds: 4 }) };
      await pass(6000);
      page.toggle();
      await pass(500);
      assert.deepEqual([page.player.index, page.show.reel.scenes[1].say], [1, right[1]]);
      assert.ok(page.player.elapsedMs <= 600, 'from its top');
      await pass(9000);
      assert.deepEqual(said.map(({ by }) => /s\d/.exec(by)[0]).slice(0, 4), ['s1', 's2', 's9', 's3']);
      // and one that nobody has touched goes on from where it was
      page.toggle();
      const at = page.player.elapsedMs;
      await pass(1000);
      page.toggle();
      assert.ok(at > 500 && page.player.elapsedMs >= at);
    });
  });

  it('that is put right after it was heard is never said again as it was, where somebody goes back in it with a key of the bar', () => {
    const wrong = [FOUR[0], 'You have fourteen days to pay.', ...FOUR.slice(2)], right = wrong.with(1, 'You have twenty eight days to pay.');
    let now = { state: 'recording', title: 'Tea', reel: reelOf(wrong), clips: clipsOf(wrong, 4).map((clip) => ({ ...clip, seconds: 9 })), playable: true, lines: 4, recorded: 4, guesses: [] };
    return watching({ id, answer: () => now, seconds: () => 9 }, async ({ page, said, pass }) => {
      page.start();
      await pass(500);
      page.onward();
      await pass(4000);
      now = { state: 'ready', title: 'Tea', reel: reelOf(right), clips: now.clips.with(1, { text: right[1], file: `${BASE}/r/${id}/audio/s9.mp3`, seconds: 9 }) };
      await pass(3500);
      for (const does of page.seek.heard.keydown) does({ key: 'ArrowLeft', target: page.seek, preventDefault() {} });
      await pass(1000);
      assert.deepEqual([page.player.index, page.player.playing, /s9/.test(said.at(-1).by)], [1, true, true]);
    });
  });

  it('that is put right after it was heard is never said again as it was, where somebody drags back to it', () => {
    const wrong = [FOUR[0], 'You have fourteen days to pay.', ...FOUR.slice(2)], right = wrong.with(1, 'You have twenty eight days to pay.');
    let now = { state: 'recording', title: 'Tea', reel: reelOf(wrong), clips: clipsOf(wrong, 4), playable: true, lines: 4, recorded: 4, guesses: [] };
    return watching({ id, answer: () => now }, async ({ page, said, pass }) => {
      page.start();
      await pass(500);
      page.onward();
      await pass(500);
      now = { state: 'ready', title: 'Tea', reel: reelOf(right), clips: clipsOf(right).with(1, { text: right[1], file: `${BASE}/r/${id}/audio/s9.mp3`, seconds: 4 }) };
      await pass(2500);
      assert.equal(page.player.index, 1);
      page.seek.setPointerCapture = () => {};
      const bar = page.seek.getBoundingClientRect;
      page.seek.getBoundingClientRect = () => ({ left: 0, width: 1000, top: 0, height: 10 });
      const { total } = page.timeline ?? { total: 16000 }, at = { clientX: (4100 / total) * 1000, clientY: 5, pointerId: 1, button: 0, preventDefault() {} };
      for (const name of ['pointerdown', 'pointerup']) page.seek.dispatchEvent(Object.assign(new Event(name), at));
      page.seek.getBoundingClientRect = bar;
      await pass(1000);
      assert.deepEqual([page.player.index, /s9/.test(said.at(-1).by)], [1, true]);
    });
  });

  for (const [what, press] of [['a pause', (p) => { p.pause(); p.play(); }], ['the sound switched off', (p) => p.setMuted(true)]]) {
    it(`goes on from the top of its scene after ${what}`, (t) => {
      t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 0 });
      const scenes = [{ say: 'Pay it by the ninth of January.' }, { say: 'Ring the number.' }], audio = { play() {}, pause() {} };
      const narrator = createNarrator({ scenes, clipFor: () => null, audio, expecting: () => true });
      const player = new Player({ count: 2, narrator, durations: [5000, 5000], now: () => Date.now() });
      player.play();
      t.mock.timers.tick(6000);
      press(player);
      t.mock.timers.tick(500);
      assert.equal(player.index, 0);
      assert.ok(player.elapsedMs <= 500);
    });
  }
});

it('a paused line is put in the player again where something else was played in it since', () => {
  const put = [], audio = { currentTime: 0, set src(url) { put.push(url); this.now = url; }, get src() { return this.now; }, play() {}, pause() {} }, clip = { url: 'a.mp3', seconds: 4 };
  const narrator = createNarrator({ scenes: [{ say: 'Tea is ready.' }], clipFor: () => clip, audio, timer: { set() {}, clear() {} } });
  narrator.speak(0, { muted: false }, () => {}).stop();
  narrator.speak(0, { muted: false, from: 1000 }, () => {}).stop();
  assert.deepEqual(put, ['a.mp3'], 'paused and played, it is not fetched again');
  audio.src = 'silence.mp3';   // unlock(), in the press on a line nobody has heard
  narrator.speak(0, { muted: false, from: 1000 }, () => {}).stop();
  assert.deepEqual([put.at(-1), audio.currentTime], ['a.mp3', 1]);
});

it('the sound is as it was last left in another tab, and nothing that is playing starts to talk by itself', () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'document'), dataset = {}, heard = [], kept = {}, storage = { getItem: (key) => kept[key] ?? null };
  Object.defineProperty(globalThis, 'document', { value: { documentElement: { dataset } }, configurable: true });
  const one = { player: { playing: false }, hearSound: (muted) => heard.push(muted), pause() {} };
  addTalker(one);
  try {
    kept[SOUND_KEPT] = 'off';
    soundElsewhere(storage);
    assert.deepEqual([heard, dataset.sound], [[true], 'off']);
    delete kept[SOUND_KEPT];
    one.player.playing = true;
    soundElsewhere(storage);
    assert.deepEqual([heard, dataset.sound], [[true], 'off'], 'switched on there, it stays quiet here while it plays');
    one.player.playing = false;
    soundElsewhere(storage);
    assert.deepEqual([heard, dataset.sound], [[true, false], undefined]);
    dataset.sound = 'off';
    soundElsewhere(null);
    assert.equal(dataset.sound, 'off', 'where the browser keeps nothing, what this page was told stands');
  } finally { if (was) Object.defineProperty(globalThis, 'document', was); else delete globalThis.document; }
});

it('words pressed to be heard are those on the screen, of a heading with one form for a phone and one for a computer', () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, 'getComputedStyle'), text = (data) => ({ nodeType: 3, data }), part = (tagName, childNodes, display) => ({ nodeType: 1, tagName, childNodes, display });
  const heading = part('H2', [part('SPAN', [text('Any letter')], 'none'), part('SPAN', [text('Any letter, any question')], 'inline')], 'block');
  Object.defineProperty(globalThis, 'getComputedStyle', { value: (one) => ({ display: one.display }), configurable: true });
  try { assert.equal(placedWords(heading).words, 'Any letter, any question.'); } finally { if (was) Object.defineProperty(globalThis, 'getComputedStyle', was); else delete globalThis.getComputedStyle; }
});
