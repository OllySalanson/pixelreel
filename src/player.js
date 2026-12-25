// The player's state and timing: which scene is showing, whether it is playing, how far
// into the scene it is, and when to move on. It knows nothing about the page; a narrator
// does the talking and main.js draws. That keeps every timing rule testable without a browser.
import { GAP_MS, locate, timeline } from './timing.js';

/** How far a scene's clock may be from its narrator before it is set to where the narrator is, in ms. */
export const RESYNC_MS = 150;

/**
 * @typedef {object} Narrator
 * @property {(index: number, opts: { muted: boolean, from: number }, done: () => void) => ({ stop: () => void, from: number } | (() => void))} speak
 *   Narrates scene `index` starting `from` ms in, calls `done` once when it has finished, and
 *   returns how to stop it early and where it really started: a voice that can only say a
 *   line from the top reports from: 0. With `muted`, it should stay quiet but take as long.
 */

/**
 * What a screen reader is told of a scene as it comes, for a player's polite live line: all of it while nobody says it
 * (paused, or the sound off); its number and name when a key moved to it while the narrator says it; and nothing as the
 * reel plays on with the narrator saying its words. Told them then too, a screen reader said them over the narrator, two
 * voices at once (round 139, Lee, with a screen reader). `heading` is "Scene 2 of 6", in the player's own language.
 */
export function sceneNews({ heading, title, caption, saying, asked = false }) {
  if (saying && !asked) return '';
  const named = `${heading}: ${title}${/[.?!]$/.test(title.trim()) ? '' : '.'}`;   // "Why bother?", not "Why bother?."
  return saying ? named : `${named} ${caption}`;
}

export class Player {
  /**
   * @param {object} o
   * @param {number} o.count            how many scenes
   * @param {Narrator} o.narrator
   * @param {(state: object) => void} [o.onChange]  called after every change
   * @param {{ set: Function, clear: Function }} [o.timer]  setTimeout and clearTimeout
   * @param {number} [o.gapMs]          pause between scenes
   * @param {number[]} [o.durations]    how long each scene's narration lasts, in ms: for seeking
   * @param {() => number} [o.now]      a clock in milliseconds
   * @param {() => (number | null)} [o.again]  asked as each scene is over: the number of one to say again before the reel goes on, or null
   */
  constructor({ count, narrator, onChange = () => {}, timer, gapMs = GAP_MS, durations = null, now, again = () => null, longer = () => 0 }) {
    if (!(count > 0)) throw new Error('a player needs at least one scene');
    this.count = count;
    this.narrator = narrator;
    this.onChange = onChange;
    this.again = again;
    this.longer = longer;
    this.timer = timer ?? { set: (fn, ms) => setTimeout(fn, ms), clear: (id) => clearTimeout(id) };
    this.gapMs = gapMs;
    this.durations = durations;
    this.timeline = timeline(durations ?? Array(count).fill(0), gapMs);
    this.now = now ?? (() => (globalThis.performance ?? Date).now());
    this.index = 0;
    this.playing = false;
    this.muted = false;
    this.ended = false;
    this.started = false;
    this._base = 0;          // the clock time the current scene started, while it plays
    this._held = null;       // paused part of the way through: how far, in ms
    this._gapLeft = null;    // paused in the pause after the words: how much of it is left
    this._gapEnds = 0;
    this._stalled = null;    // the clock held while a recording is still coming: how far, in ms
    this._stop = null;
    this._gap = null;
    this._turn = 0;
    this._one = false;       // playing one scene by itself (playOne): it stops where that ends
    this._then = null;       // saying a scene again (`again`): the one the reel goes on with after it
  }

  get state() {
    return { index: this.index, playing: this.playing, muted: this.muted, ended: this.ended, count: this.count, started: this.started };
  }

  /** How far into the current scene, in ms. It runs while playing (and on past the end) and holds while paused. */
  get elapsedMs() {
    if (this._stalled !== null) return this._stalled;
    if (this.playing || this.ended) return Math.max(0, this.now() - this._base);
    return this._held ?? 0;
  }

  /** True while the scene's recording is still on its way (narrator.js): nothing of it has been said, however long it has been waited for. */
  get _waits() { return this._gap === null && this.narrator.lastSource === 'waiting'; }

  /** True when paused part of the way through a scene: Play carries on from there. */
  get held() { return this._held !== null; }

  /** How far into the whole reel, in ms. */
  get positionMs() {
    return this.timeline.starts[this.index] + Math.min(this.timeline.spans[this.index], this.elapsedMs);
  }

  play() {
    if (this.playing) return;
    if (this.ended) { this.index = 0; this._held = null; this._gapLeft = null; }
    this.ended = false;
    this.playing = true;
    this.started = true;
    const from = this._held ?? 0, gapLeft = this._gapLeft;
    this._held = null;
    this._gapLeft = null;
    if (gapLeft !== null) this._rest(from, gapLeft);
    else this._narrate(from);
  }

  /**
   * Pauses where the scene is, or `at` ms into it: where the narrator's sound stopped when the device stopped it by itself
   * (a call, headphones out), as the scene's clock ran on without it.
   */
  pause(at) {
    if (!this.playing) return;
    this._one = false;
    const held = Number.isFinite(at) ? Math.max(0, at) : this._waits ? null : this._gap === null && Number.isFinite(this.durations?.[this.index]) ? Math.min(this.elapsedMs, this.durations[this.index] + this.longer() - 1) : this.elapsedMs;   // never past its end while it is still being said: Play then left out the rest of the line
    const gapLeft = this._gap !== null ? Math.max(0, this._gapEnds - this.now()) : null;
    this.playing = false;
    this._silence();
    this._held = held;
    this._gapLeft = gapLeft;
    this._changed();
  }

  toggle() { this.playing ? this.pause() : this.play(); }

  /** Plays scene `i` from its start and stops at its end, for a line heard by itself. Play carries on from there. */
  playOne(i) {
    if (this.playing) this.pause();
    this.goTo(i);
    this.play();
    this._one = true;
  }

  /** Shows scene `i` (clamped to the reel), `from` ms in. Narrates it if playing; otherwise holds there. */
  goTo(i, from = 0) {
    this.index = Math.max(0, Math.min(this.count - 1, Math.trunc(i) || 0));
    this.ended = false;
    this._one = false;
    this._then = null;
    this._gapLeft = null;
    from = Math.max(0, Number(from) || 0);
    if (!this.playing) {
      this._silence();
      this._held = from > 0 ? from : null;
      this._changed();
      return;
    }
    this._held = null;
    this._narrate(from);
  }

  next() {
    const to = this._then ?? this.index + 1;
    if (to < this.count || this._then === null || !this.playing) { this.goTo(to); return; }
    this._silence();
    this._advance();   // the last scene had been said when an earlier one was said again: what is next is the end
  }

  back() { this.goTo(this.index - 1); }

  /** Jumps to `ms` into the whole reel. */
  seek(ms) {
    const { index, offset } = locate(this.timeline, ms);
    this.goTo(index, offset);
  }

  /**
   * Takes new lengths for the scenes' narration (a recording that has just arrived is not the
   * length that was guessed for it). What is playing carries on; only where things are on the
   * reel's clock changes.
   */
  retime(durations) {
    this.durations = durations;
    this.timeline = timeline(durations ?? Array(this.count).fill(0), this.gapMs);
    this._changed();
  }

  /**
   * Sets the current scene's clock to `from` ms in, where the narrator really is, and lets a held clock run again: from
   * the top for a narrator that had to wait before it could begin, and wherever a recording's sound began or picked up
   * again after a slow connection kept it waiting. A clock already within RESYNC_MS of it carries on as it was.
   */
  resync(from = 0) {
    if (!this.playing || this._gap !== null) return;
    this._letGo();
    if (Math.abs(this.elapsedMs - from) >= RESYNC_MS) this._base = this.now() - from;
    this._changed();
  }

  /** Holds the scene's clock where it is while the narrator's recording is still coming, so the pictures wait for the words. */
  stall() {
    if (!this.playing || this._gap !== null || this._stalled !== null) return;
    this._stalled = this.elapsedMs;
    this._changed();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    // carry on from the same moment, so the change is heard (or silenced) at once
    if (this.playing && this._gap === null) this._narrate(this._waits ? 0 : this.elapsedMs);
    else this._changed();
  }

  toggleMuted() { this.setMuted(!this.muted); }

  /** A held clock runs again from where it was held. */
  _letGo() {
    if (this._stalled !== null) { this._base = this.now() - this._stalled; this._stalled = null; }
  }

  _silence() {
    this._turn++;
    this._stalled = null;
    if (this._stop) { this._stop(); this._stop = null; }
    if (this._gap !== null) { this.timer.clear(this._gap); this._gap = null; }
  }

  /** Narrates the current scene from `from` ms in; when the words end, rests, then moves on. */
  _narrate(from) {
    this._silence();
    const words = this.durations?.[this.index];
    if (words != null && from >= words + this.longer()) { this._rest(from, words + this.gapMs - from); return; }
    this._base = this.now() - from;
    this._changed();
    const turn = this._turn;
    let finished = false;
    const said = this.narrator.speak(this.index, { muted: this.muted, from }, () => {
      if (finished || turn !== this._turn || !this.playing) return;   // stale: the scene changed since
      finished = true;
      this._stop = null;
      this._letGo();
      this._wait(this.gapMs, turn);
    });
    const stop = typeof said === 'function' ? said : said?.stop;
    // a voice that can only say a line from the top starts the scene's clock again with it
    if (Number.isFinite(said?.from) && said.from !== from) this._base = this.now() - said.from;
    if (!finished && turn === this._turn) this._stop = stop ?? null;
  }

  /** The pause after a scene's words, `from` ms into the scene: waits `ms`, then moves on. */
  _rest(from, ms) {
    this._silence();
    this._base = this.now() - from;
    this._changed();
    this._wait(Math.max(0, ms), this._turn);
  }

  _wait(ms, turn) {
    this._gapEnds = this.now() + ms;
    this._gap = this.timer.set(() => { this._gap = null; if (turn === this._turn) this._advance(); }, ms);
  }

  _advance() {
    if (this._one) { this.pause(this.durations?.[this.index]); return; }
    const next = this._then ?? this.index + 1, again = this.again(next);
    this._then = again === null ? null : next;
    if (again !== null || next < this.count) { this.index = again ?? next; this._narrate(0); return; }
    this.index = this.count - 1;
    this.playing = false;
    this.ended = true;
    this._silence();
    this._changed();
  }

  _changed() { this.onChange(this.state); }
}
