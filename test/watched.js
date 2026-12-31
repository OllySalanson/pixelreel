// A made reel's own page (/r/<id>) with somebody watching it, in Node: the page as the service sends it, its real script
// (site/js/watch.js) and its real player, with the clock in the test's hands. Every line is written down as it is said, whoever
// says it, with the words and the picture that were up at the time.
import { mock } from 'node:test';
import { sitePage } from '../service/site.mjs';
import { pageOf } from './small-page.js';

/** Something to draw with that draws nothing: which picture is up is read off the scene, not the paint. */
const pen = new Proxy({}, {
  get: (set, name) => (name in set ? set[name] : name === 'measureText' ? () => ({ width: 0 }) : () => ({ addColorStop() {}, data: [] })),
  set: (set, name, value) => { set[name] = value; return true; }
});

/** Something that watches a part of the page and never has anything to say; and, as a browser's does, will not watch what is not there. */
const still = class { observe(part) { if (!part) throw new TypeError('nothing to observe'); } disconnect() {} };

/**
 * Runs `work(watch)` with the page of reel `id` open. `answer(path, body)` is what the service answers (a value, sent as JSON), and
 * `seconds(file)` how long a recording lasts, or null for one that is not there. The watch is { page, said, asked, pass }: its
 * player; [{ by, words, scene, title, under, draw }], where `by` is the recording's file, or 'THE DEVICE' with the `words` it was given;
 * what was asked of the service, [path, body]; and pass(ms), which lets time go by. `titled` is its name as the page was sent, and
 * `kept` what this device has kept, by its key, and `tab` what this tab alone has. `out` is what the styles have out of the way, a plain selector. `browser` is what this one has that is not as below.
 */
export async function watching({ id, answer, seconds = () => 4, state = 'recording', titled = 'Tea', kept: has = {}, tab = {}, browser = {}, out = null }, work) {
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  const document = pageOf(sitePage('reel', 'https://reels.example', { values: { reelid: id, reelstate: state, reeltitle: titled, reelwho: '', reellang: '' } })), said = [], asked = [];
  if (out) for (const part of document.querySelectorAll(out)) part.getClientRects = () => [];
  for (const canvas of document.querySelectorAll('canvas')) canvas.getContext = () => pen;
  const root = document.querySelector('.reel');
  const up = () => {
    const page = root.pixelreel, at = page.player.index;
    return { scene: at + 1, title: page.title.textContent, under: page.lines.find((line) => line.classList.contains('on')).textContent, draw: page.show.reel.scenes[at].draw };
  };
  /** An <audio> that plays each file for as long as it lasts by the test's clock, at the rate it is given, and each new file at its default one, as a browser's does. */
  class Sound {
    constructor() { Object.assign(this, { file: '', rate: 1, defaultPlaybackRate: 1, readyState: 4, paused: true, ended: false, at: 0, since: 0, timer: null, telling: null }); }
    get src() { return this.file; }
    set src(file) { this.file = file; this.rate = this.defaultPlaybackRate; }
    get playbackRate() { return this.rate; }
    set playbackRate(rate) { this.at = this.currentTime; this.since = Date.now(); this.rate = rate; if (!this.paused) this.endsIn(); }
    get currentTime() { return this.paused ? this.at : this.at + (Date.now() - this.since) / 1000 * this.rate; }
    set currentTime(at) { this.at = at; this.since = Date.now(); }
    play() {
      const lasts = seconds(this.src);
      if (lasts === null) return Promise.reject(Object.assign(new Error('not there'), { name: 'NotSupportedError' }));
      Object.assign(this, { paused: false, ended: false, since: Date.now() });
      this.endsIn();
      const tell = () => { this.ontimeupdate?.(); this.telling = setTimeout(tell, 250); };   // where it is, about four times a second, as a browser says
      clearTimeout(this.telling);
      this.telling = setTimeout(tell, 250);
      const top = this.at === 0;
      queueMicrotask(() => { this.onplaying?.(); if (top && root.pixelreel?.player) said.push({ by: this.src, ...up() }); });   // not the silence it asks with, before there is a reel, whether it may make a sound
      return Promise.resolve();
    }
    endsIn() {
      const lasts = seconds(this.src);
      clearTimeout(this.timer);
      this.timer = setTimeout(() => { clearTimeout(this.telling); Object.assign(this, { at: lasts, paused: true, ended: true }); this.onended?.(); }, (lasts - this.at) * 1000 / this.rate);
    }
    pause() { this.at = this.currentTime; this.paused = true; clearTimeout(this.timer); clearTimeout(this.telling); }
  }
  const kept = (all = {}) => ({ getItem: (key) => all[key] ?? null, setItem() {}, removeItem() {} });
  const given = {
    document, performance: { now: () => Date.now() }, devicePixelRatio: 1, innerWidth: 1280, innerHeight: 800, navigator: { onLine: true },
    location: { pathname: `/r/${id}`, hash: '', search: '', href: `https://reels.example/r/${id}`, origin: 'https://reels.example', assign() {} }, history: { replaceState() {} },
    localStorage: kept(has), sessionStorage: kept(tab), Audio: Sound,
    speechSynthesis: { getVoices: () => [], cancel() {}, speak(line) { queueMicrotask(() => said.push({ by: 'THE DEVICE', words: line.text, ...up() })); setTimeout(() => line.onend?.(), 4000); } },
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    IntersectionObserver: still, ResizeObserver: still, MutationObserver: still,
    requestAnimationFrame: () => 0, cancelAnimationFrame() {}, addEventListener() {}, removeEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {} }), getComputedStyle: () => ({ getPropertyValue: () => '' }),
    fetch: async (path, init) => { const body = init?.body ? JSON.parse(init.body) : null; asked.push([path, body]); const value = answer(path, body); return { ok: true, status: 200, json: async () => structuredClone(value?.then ? await value : value) }; }
  };
  Object.assign(given, browser);
  given.window = given;
  const were = Object.keys(given).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  for (const [name, value] of Object.entries(given)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  try {
    (await import('../site/js/watch.js')).startWatching();
    const pass = async (ms) => { for (let gone = 0; gone < ms; gone += 50) { mock.timers.tick(50); for (let i = 0; i < 12; i++) await Promise.resolve(); } };
    await pass(50);
    await work({ page: root.pixelreel, said, asked, pass });
  } finally {
    root.pixelreel?.stop();   // or the next test's reel would have this one to hush
    for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
    mock.timers.reset();
  }
}
