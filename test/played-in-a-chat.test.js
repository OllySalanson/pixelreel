// The one-page player (src/main.js, the player in a chat) played in Node, with the clock in the test's hands: what is said of a reel that is still being made, and put right meanwhile. The first test to run it (25 December 2026).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { it, mock } from 'node:test';
import { pageOf } from './small-page.js';

const WRONG = ['One is here now.', 'You have fourteen days to pay.', 'Three is here now.', 'Four is here now.'], RIGHT = WRONG.with(1, 'You have twenty eight days to pay.');
const reelOf = (lines) => ({ format: 'pixelreel/1', title: 'Tea', scenes: lines.map((say, i) => ({ title: `S${i + 1}`, caption: `cap ${i + 1}`, say, picture: { type: 'big', text: `S${i + 1}` } })) });
const clipsOf = (lines) => lines.map((text) => ({ text, file: `${text}.mp3`, seconds: 4 }));
/** Something to draw with that draws nothing. */
const pen = new Proxy({}, {
  get: (set, name) => (name in set ? set[name] : name === 'measureText' ? () => ({ width: 0 }) : () => ({ addColorStop() {}, data: [] })),
  set: (set, name, value) => { set[name] = value; return true; }
});

it('a line put right while it is paused is said again from its top, and one that is waited for has its picture whole', async () => {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  const document = pageOf(readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace('</body>', '<script type="application/json" id="reel-data"></script></body>'));
  const found = document.getElementById.bind(document), told = {}, said = [], add = document.addEventListener?.bind(document);
  document.getElementById = (id) => (id === 'reel-data' ? { textContent: JSON.stringify(reelOf(WRONG)) } : id === 'reel-audio' ? null : found(id));
  document.addEventListener = (name, does) => { (told[name] ??= []).push(does); add?.(name, does); };
  Object.getPrototypeOf(found('stage').classList).replace ??= function replace(one, other) { this.remove(one); this.add(other); };
  found('stage').getContext = () => pen;
  /** An <audio> that plays each file for four seconds by the test's clock, and writes down what it began, and where. */
  class Sound {
    constructor() { Object.assign(this, { src: '', paused: true, at: 0, since: 0 }); }
    get currentTime() { return this.paused ? this.at : this.at + (Date.now() - this.since) / 1000; }
    set currentTime(at) { this.at = at; this.since = Date.now(); }
    play() {
      Object.assign(this, { paused: false, since: Date.now() });
      if (this.src.includes(' ')) said.push([this.src.replace('.mp3', ''), this.at]);
      clearTimeout(this.timer);
      this.timer = setTimeout(() => { Object.assign(this, { at: 4, paused: true, ended: true }); this.onended?.(); }, (4 - this.at) * 1000);
      queueMicrotask(() => this.onplaying?.());
      return Promise.resolve();
    }
    pause() { this.at = this.currentTime; this.paused = true; clearTimeout(this.timer); }
  }
  const given = {
    document, performance: { now: () => Date.now() }, devicePixelRatio: 1, innerWidth: 1280, innerHeight: 800, location: { search: '', hash: '', pathname: '/' }, Audio: Sound, navigator: { onLine: true },
    matchMedia: () => ({ matches: false, addEventListener() {} }), getComputedStyle: () => ({ minHeight: '0', getPropertyValue: () => '' }), requestAnimationFrame: () => 0, addEventListener() {}, removeEventListener() {}, pixelreelClips: undefined
  };
  given.window = given;
  const were = Object.keys(given).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  for (const [name, value] of Object.entries(given)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  const hand = (lines, read = lines.length) => { given.pixelreelClips = globalThis.pixelreelClips = { clips: clipsOf(lines).slice(0, read), more: read < lines.length, guesses: [], reel: reelOf(lines) }; for (const does of told['pixelreel:clips']) does({}); };
  const pass = async (ms) => { for (let gone = 0; gone < ms; gone += 50) { mock.timers.tick(50); for (let i = 0; i < 12; i++) await Promise.resolve(); } };
  try {
    await import('../src/main.js');
    await pass(100);
    const { player } = given.pixelreel, press = () => found('play').onclick({});
    hand(WRONG);
    press();
    await pass(4_500);
    player.goTo(1);
    await pass(1_500);
    press();
    hand(RIGHT);
    await pass(1_000);
    press();
    await pass(1_000);
    assert.deepEqual(said.at(-1), [RIGHT[1], 0], 'never on from the middle of what was wrong');
    assert.ok(player.elapsedMs <= 1_050);
    press();
    await pass(200);
    press();
    assert.ok(said.at(-1)[1] >= 0.9, 'and one that nothing has changed in goes on from where it was');

    hand(RIGHT.with(1, 'You have thirty days to pay.'));
    await pass(1_500);
    assert.deepEqual(said.at(-1)[0], RIGHT[1], 'what is being said is not cut off');
    for (const does of found('seek').heard.keydown) does({ key: 'Home', preventDefault() {}, stopPropagation() {} });
    await pass(200);
    assert.deepEqual([player.index, player.playing], [0, true]);
    player.goTo(1);
    await pass(1_500);
    assert.deepEqual(said.at(-1), ['You have thirty days to pay.', 0]);

    hand(RIGHT.with(2, 'Three is not read yet.'), 2);
    player.goTo(2);
    await pass(2_000);
    assert.deepEqual([given.pixelreel.source, player.playing], ['waiting', true]);
    assert.ok(given.pixelreel.sceneTime() >= 3, 'its picture as it ends, and not the empty place it begins with');
  } finally {
    given.pixelreel?.player.pause();
    for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
    mock.timers.reset();
  }
});
