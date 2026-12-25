// Counts that outlast the service. Every cap on what the service does (the website's reels for everyone and for each
// visitor, Claude's connector, videos, searches, the critic, the fact check, the matcher, the picker, the drawer, the judge
// of alike questions and its few checks for each connection turned away, and the front door's counts for each connection) is counted here, and the counts are kept in the
// reels' store (store.mjs) under counts/. A restart (the service starts afresh many times a day: on a deploy, and after
// it has been idle) begins where the last copy left off, not at nought (18 Dec 2026: 26 starts in 15 hours had each begun
// every day's count again).
//
// Each copy of the service writes only its own file, counts/<copy>.json, a moment after each change (WRITE_MS), so no
// two copies ever write the same file and none can undo another's counts, which a bucket without conditional writes
// could not otherwise promise. A copy reads every other copy's file when it starts: one still running (it wrote within
// LIVE_MS) is read again every LOOK_MS and counted beside its own; one gone quiet is taken into its own counts, and its
// file deleted once those are written, so there are seldom more than two files. So a copy that finds it has written
// nothing for so long that another may have taken it for gone, as one whose processor was stopped may, never writes that
// file again: what it counts from then on goes in a new one (`#afresh`). Written again, it was missed by the copy that had
// taken it in, and counted twice by the one after (24 Dec 2026).
//
// A visitor's address (or anything else counted for somebody) is never written: what is written is a number of
// NAME_BITS bits it falls in with about 4,000 other IPv4 addresses, keyed with counts/key so that nobody outside can
// aim another address at somebody's number, and what is written cannot say whose it was. Two visitors who fall in one
// number share its count; with fewer than a few thousand counted in a day that is seldom.
//
// Until the counts so far are read (the store could not be reached when the copy started), each day's allowance lets
// through a quarter of itself (UNSURE_SHARE, `allowed`), and the read is tried again every RETRY_MS: fail safe, but
// never every reel stopped. A counter made without a tally (memoryCounter) counts in memory only, as tests and the
// tools that make reels by hand want.
import { createHmac, randomBytes } from 'node:crypto';
import { asItIs } from './keep-awake.mjs';

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;

/** The share of a day's allowance let through while the counts so far are unread. */
export const UNSURE_SHARE = 0.25;

const FOLDER = 'counts';
const KEY_FILE = `${FOLDER}/key`;
const COPY_FILE = /^counts\/([a-z0-9-]+)\.json$/;
const NAME_BITS = 20;
const WRITE_MS = 2000;
const LOOK_MS = 60_000;
const LIVE_MS = 15 * 60_000;
const OWN_MS = LIVE_MS - 60_000;   // how long after it was last written a copy's file is still surely its own: a minute less, for the write itself and two clocks that differ
const READ_MS = 5000;
const RETRY_MS = 30_000;

/** The start of the UTC day that `at` is in. */
export const dayStart = (at) => at - (((at % DAY) + DAY) % DAY);

/** What `most` lets through while `counter`'s counts so far are unread: all of it once they are read. */
export function allowed(most, counter) {
  return counter.sure || !Number.isFinite(most) ? most : Math.ceil(most * UNSURE_SHARE);
}

/** Resolves as `promise` does, or rejects after `ms`. */
function within(promise, ms) {
  let timer;
  const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`no answer in ${ms / 1000} s`)), ms); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

/** A copy's file, read: { at, counts: { counter: { name: [times] } } }, or null if it is not one. */
function docOf(bytes) {
  let doc;
  try {
    doc = JSON.parse(String(bytes ?? ''));
  } catch {
    return null;
  }
  if (!Number.isFinite(doc?.at) || typeof doc.counts !== 'object' || !doc.counts) return null;
  const counts = {};
  for (const [counter, names] of Object.entries(doc.counts)) {
    if (typeof names !== 'object' || !names) continue;
    counts[counter] = {};
    for (const [name, times] of Object.entries(names)) if (Array.isArray(times)) counts[counter][name] = times.filter(Number.isFinite);
  }
  return { at: doc.at, counts };
}

/**
 * Times at which something was done, each under a name: '' for everyone, or whoever it was done for (a caller, a
 * connection), which a tally keeps only as a shared number. Kept for `keep` ms. add() counts one and gives what
 * remove() takes back; times(from, key) and since(from, key) are those after `from`, this copy's and every other's.
 */
export class Counter {
  constructor({ keep, now = () => Date.now(), tally = null, name = '' }) {
    Object.assign(this, { keep, now, tally, name });
    this.mine = new Map();
    this.adds = 0;
  }

  /** False while the counts other copies made are unread. */
  get sure() {
    return this.tally ? this.tally.sure : true;
  }

  #name(key) {
    return this.tally ? this.tally.nameOf(key) : String(key);
  }

  add(key = '', at = this.now()) {
    const name = this.#name(key), times = this.mine.get(name) ?? [];
    times.push(at);
    this.mine.set(name, times);
    if (++this.adds % 256 === 0) this.prune(at);
    this.tally?.changed();
    return { name, at };
  }

  remove(counted) {
    const times = counted ? this.mine.get(counted.name) : null, i = times ? times.lastIndexOf(counted.at) : -1;
    if (i < 0) return;
    times.splice(i, 1);
    if (!times.length) this.mine.delete(counted.name);
    this.tally?.changed();
  }

  times(from, key = '') {
    const name = this.#name(key);
    return [...(this.mine.get(name) ?? []), ...(this.tally?.othersOf(this.name, name) ?? [])].filter((t) => t > from).sort((a, b) => a - b);
  }

  since(from, key = '') {
    return this.times(from, key).length;
  }

  /** Takes in counts another copy made, already named. */
  absorb(names) {
    for (const [name, times] of Object.entries(names ?? {})) this.mine.set(name, [...(this.mine.get(name) ?? []), ...times].sort((a, b) => a - b));
  }

  /** Counts `names` no more: what it wrote in a file that is no longer its own. What it has counted since stays. */
  leave(names) {
    for (const [name, times] of Object.entries(names)) {
      const left = [...(this.mine.get(name) ?? [])];
      for (const time of times) { const i = left.indexOf(time); if (i >= 0) left.splice(i, 1); }
      if (left.length) this.mine.set(name, left); else this.mine.delete(name);
    }
  }

  prune(at = this.now()) {
    for (const [name, times] of this.mine) {
      const kept = times.filter((t) => t > at - this.keep);
      if (kept.length) this.mine.set(name, kept); else this.mine.delete(name);
    }
  }

  /** What is kept, pruned, to be written. */
  kept(at = this.now()) {
    this.prune(at);
    return Object.fromEntries(this.mine);
  }
}

/** A counter kept in memory only, for `keep` ms. */
export const memoryCounter = (keep, now = () => Date.now()) => new Counter({ keep, now });

/** A tally's counter `name`, kept `keep` ms, or one in memory only where there is no tally. */
export const counterOf = (tally, name, keep, now = () => Date.now()) => (tally ? tally.counter(name, keep) : memoryCounter(keep, now));

/**
 * The counts of every copy of the service, kept in `store` under counts/ (see the top of this file). `during(what, promise)` is told of
 * what is still to be written, so that the service stays awake until it is (keep-awake.mjs); a look at the other copies' counts is no such thing.
 * While `alone()`, with nobody there to count, it does not look at all.
 */
export class Tally {
  constructor({ store, now = () => Date.now(), log = () => {}, copy = null, writeMs = WRITE_MS, lookMs = LOOK_MS, readMs = READ_MS, retryMs = RETRY_MS, during = asItIs, alone = () => false }) {
    Object.assign(this, { store, now, log, writeMs, lookMs, readMs, retryMs, during, alone });
    this.copy = copy ?? `${now().toString(36)}-${randomBytes(4).toString('hex')}`;
    this.file = `${FOLDER}/${this.copy}.json`;
    this.counters = new Map();
    this.others = new Map();     // a copy still running, or an older file of this one's own (`past`): its file to { at, counts }
    this.past = new Set();       // files of this copy's own that it writes no more, as another may have taken them in
    this.folded = new Map();     // a quiet copy's file, taken into this one's counts: the `at` it had then
    this.key = randomBytes(32);  // until counts/key is read
    this.keyRead = false;
    this.sure = false;
    this.dirty = false;
    this.failing = false;
    this.written = 0;
    this.last = null;            // what it last wrote in `file`, as it was written
    this.timer = null;
    this.looking = null;
    this.flushing = Promise.resolve();
    this.closed = false;
  }

  /** The counter `name`, kept `keep` ms (a day, until somebody says): one for each name, however often it is asked for. */
  counter(name, keep = undefined) {
    const counter = this.counters.get(name) ?? new Counter({ keep: keep ?? DAY, now: this.now, tally: this, name });
    if (keep) counter.keep = keep;
    this.counters.set(name, counter);
    return counter;
  }

  /** The shared number `key` is counted under ('' stays ''). */
  nameOf(key) {
    if (key === '' || key === null || key === undefined) return '';
    const number = createHmac('sha256', this.key).update(String(key)).digest().readUIntBE(0, 3) >>> (24 - NAME_BITS);
    return number.toString(16).padStart(NAME_BITS / 4, '0');
  }

  othersOf(counter, name) {
    const times = [];
    for (const doc of this.others.values()) {
      const theirs = doc.counts[counter]?.[name];
      if (theirs) times.push(...theirs);
    }
    return times;
  }

  /**
   * Reads the counts so far: true once they are, else false, with the read tried again every `retryMs`. Never throws,
   * and gives up a read after `readMs`, so the service starts whatever the store does.
   */
  async load() {
    try {
      await within(this.#read({ saved: false }), this.readMs);
    } catch (err) {
      if (!this.closed) {
        this.log(`counts: the counts so far could not be read, so each day's allowance lets through a quarter of itself until they are: ${err.message}`);
        this.#later(() => this.during('the counts so far being read', this.load()), this.retryMs);
      }
      return false;
    }
    if (!this.sure) {
      this.sure = true;
      this.log(`counts: read, from ${this.others.size + this.folded.size} other ${this.others.size + this.folded.size === 1 ? 'copy' : 'copies'} of the service (${this.others.size} still running)`);
    }
    this.#later(() => this.#look(), this.lookMs);
    return true;
  }

  /**
   * Reads what is there, and takes in the counts of a copy gone quiet, which it waits to have written down unless `saved` is false: as the service
   * wakes, whoever woke it is waiting, the counts are to hand already, and the quiet copy's file stays until they are written.
   */
  async #read({ saved: written = true } = {}) {
    const [files, saved] = await Promise.all([this.store.list(FOLDER), this.keyRead ? null : this.store.get(KEY_FILE)]);
    if (!this.keyRead) {
      if (saved?.length === 32) this.key = Buffer.from(saved); else await this.store.put(KEY_FILE, this.key);
      this.keyRead = true;
    }
    const at = this.now();
    await Promise.all(files.map(async (file) => {
      if (!COPY_FILE.test(file) || file === this.file || this.past.has(file)) return;   // its own older files it knows, and leaves for another to take in
      const known = this.others.get(file);
      // taken in already, and its file goes once this copy's is written: whoever wrote it never writes it again
      if (!known && this.folded.has(file)) return;
      const doc = docOf(await this.store.get(file));
      if (!doc) return;
      if (known && doc.at === known.at) return;
      if (doc.at > at - LIVE_MS) { this.others.set(file, doc); return; }
      // gone quiet: its counts become this copy's own, and its file is deleted once they are written
      this.others.delete(file);
      this.folded.set(file, doc.at);
      for (const [counter, names] of Object.entries(doc.counts)) this.counter(counter).absorb(names);
      this.dirty = true;
    }));
    for (const file of this.others.keys()) if (!files.includes(file)) this.others.delete(file);
    if (!this.dirty) return;
    const saving = this.during('counts to save', this.flush());
    if (written) await saving;
  }

  /**
   * Reads the other copies' counts again, and says that this one is still running, if it has not for a while. The service is not kept awake for either:
   * it has counted nothing new, and what is cut short is done at the next look. Held for, saying so every five minutes was most of what a quiet
   * site was paid for (25 Dec 2026).
   */
  async #look() {
    this.looking = null;
    if (this.closed) return;
    if (!this.alone()) {
      try {
        await within(this.#read(), this.readMs);
      } catch {
        // what was known stays counted, and the next look tries again
      }
      if (this.now() - this.written > LIVE_MS / 3) { this.dirty = true; await this.flush(); }   // still running, for the others to see
    }
    this.#later(() => this.#look(), this.lookMs);
  }

  #later(job, ms) {
    if (this.closed) return;
    clearTimeout(this.looking);
    this.looking = setTimeout(job, ms);
    this.looking.unref?.();
  }

  /** Something was counted: this copy's file is written a moment from now. */
  changed() {
    this.dirty = true;
    if (this.timer || this.closed) return;
    let written;
    this.during('counts to save', new Promise((ok) => { written = ok; }));
    this.timer = setTimeout(() => { this.timer = null; this.flush().then(written); }, this.writeMs);
    this.timer.unref?.();
  }

  /** Writes this copy's counts now, after any write under way. Never throws. */
  flush() {
    this.flushing = this.flushing.then(() => this.#write());
    return this.flushing;
  }

  /** Leaves its file, which another may have taken into its own counts by now, as it is, and goes on in a new one, with only what it has counted since. */
  #afresh() {
    const were = docOf(this.last);
    for (const [name, names] of Object.entries(were.counts)) this.counters.get(name)?.leave(names);
    this.others.set(this.file, were);   // counted beside its own until another has taken it in, whose file then has it
    this.past.add(this.file);
    this.file = `${FOLDER}/${this.copy}-${this.past.size}.json`;
    this.last = null;
  }

  async #write() {
    if (!this.dirty) return;
    this.dirty = false;
    const at = this.now(), counts = {};
    if (this.last && at - this.written > OWN_MS) this.#afresh();
    for (const [name, counter] of this.counters) {
      const kept = counter.kept(at);
      if (Object.keys(kept).length) counts[name] = kept;
    }
    const doc = JSON.stringify({ at, counts });
    try {
      await this.store.put(this.file, doc);
      Object.assign(this, { written: at, last: doc });
      if (this.failing) { this.failing = false; this.log('counts: written again'); }
    } catch (err) {
      this.dirty = true;
      if (!this.failing) this.log(`counts: could not be written, and are tried again every ${this.retryMs / 1000} s: ${err.message}`);
      this.failing = true;
      if (!this.timer && !this.closed) {
        this.timer = setTimeout(() => { this.timer = null; this.during('counts to save', this.flush()); }, this.retryMs);
        this.timer.unref?.();
      }
      return;
    }
    // an older file of its own with nothing in it that is still counted, where no other copy has come to take it in, goes too
    for (const file of this.past) if (this.others.get(file)?.at < at - DAY) { this.others.delete(file); this.folded.set(file, at); }
    await Promise.all([...this.folded].map(async ([file, was]) => {
      if (was === null) return;
      try {
        await this.store.remove(file);
        this.folded.set(file, null);   // gone: kept by name, so that it is never taken in twice
      } catch {
        // tried again after the next write
      }
    }));
  }

  /** Writes what is left and stops: for the service as it stops. */
  async stop() {
    clearTimeout(this.timer);
    this.timer = null;
    await this.flush();
    this.close();
  }

  /** Stops every timer, writing nothing more. */
  close() {
    this.closed = true;
    clearTimeout(this.timer);
    clearTimeout(this.looking);
  }
}
