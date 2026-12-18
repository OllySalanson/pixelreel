// Reels kept ready, so that nobody waits for one the service has made before.
//
// The things to try under the box on the home page (TRY_ONE and TRY_MORE in site.mjs) used to be made from
// nothing each time one was pressed: Claude wrote it and Peter recorded it, half a minute's
// wait and a few cents, for the same question, for every visitor. Now the service makes each
// of them once itself, with the most drawing there is, and keeps it under saved/ in the store.
// Pressing one gives the visitor a reel of their own, copied from the kept one: their own page, their own key to delete it
// with, and nothing written, drawn or recorded, so it plays at once and costs nothing.
//
// The things to try are made again when the reel maker changes. The service knows a print of what decides
// how a reel comes out (what Claude is told, the models, how the missing pictures are drawn and
// checked) and every kept reel says which print it was made under. The service never makes
// them itself, as each would be paid for with the website's Claude key (15 Dec 2026, the
// day the key ran out of credit with four of what were then eight to make): at each start it says which
// were made under another print (review()), and goes on handing those out as they are. They are
// made on a Claude Code login, on a maintainer's machine, by `npm run ready -- make`
// (scripts/ready.mjs), which runs this same code with the service's reel makers and keeps each
// in the live store, where the service finds it at the next press (build()). Each run makes each
// at most once, and the login's weekly use stops it (ready.mjs), so no fault can make them over
// and over. A day's makings are counted in the store, and a Saved stops at its `perDay` of them,
// which ready.mjs sets to no end, so a remake never waits for tomorrow.
//
// A question a visitor types is kept the same way, once its reel is made, if nothing in it
// is anybody's own and its answer does not hang on what day it is: the rules here say so of the
// question (impersonal, timeless) and Claude, who wrote the reel, says so of the reel (its
// "general", writer.mjs). Both must. The next visitor who types the same question, capitals,
// spaces and the last question mark aside, is given a reel of their own from it at once, and so
// is one who asks the same thing in other words (alike(), alike.mjs). What is kept is the reel,
// under a hash of the question, and the question's words, tidied, for another to be matched to:
// never who asked it. Only where the service is asked to (`typed`). A typed question's reel answers for where its visitor was (whenAndWhere in
// writer.mjs: who keeps birth certificates in Scotland is not who does in the United States), so
// it is kept for that place, and given only to a visitor in the same place, or to one in no place
// for a reel made for none; those kept before places were known were all made for the UK, and are
// the UK's. The things to try are general, and given to everyone.
//
// A change to the reel maker never throws a typed question's reel away (18 Dec 2026): it goes on being given, at once and
// for nothing. One made by the reel maker as it was that is weak by what is asked of a reel now is given as it is too, and
// a better one is made behind it, once, to take its place if it is better (improve()). Only a faulty one is taken away: one
// a change named (older.mjs), or whose question may no longer be shared by the rules here. One that no longer plays is
// never given, and the next one written for its question takes its place (sound()).
//
// A kept reel is in one narrator's voice. Whoever is to have another (they chose one, or the kept
// one is Peter's where Imogen is usual) is given the same scenes and pictures read afresh by that
// narrator (hand()), which costs the reading alone, and the reading is kept beside the reel
// (saved/<key>/<at>.<narrator>/) for the next person who has that voice, who is given it at once.
import { createHash } from 'node:crypto';
import { likely, wordsOf } from './alike.mjs';
import { plainCards } from './bank.mjs';
import { markFor, MARKS, needsReel, weakness, wontPlay } from './older.mjs';
import { BusyError, languageName, READING, readerOf } from './reels.mjs';

const hex = (text) => createHash('sha256').update(text).digest('hex');

/** A question as it is compared: capitals, spaces and the last question mark make no difference. */
export const tidy = (question) => String(question ?? '').normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim().replace(/[\s?!.]+$/u, '');

/**
 * Where a question's kept reel is, under saved/: a hash, so the store never has the question for a name. A typed one's is
 * for the place it was answered for (a country, or one of the UK's nations, as place.js has them; null for none): the
 * UK's is where every reel was kept before places were known, all of which were made for the UK, and where the things to
 * try are kept, which are for everyone.
 */
export const keyOf = (question, place = UK) => hex(place === UK ? tidy(question) : `${tidy(question)}\n${place ?? 'anywhere'}`).slice(0, 32);

/** A print of what decides how a reel comes out: the same parts give the same print, and any change another. */
export const printOf = (...parts) => hex(JSON.stringify(parts)).slice(0, 16);

/**
 * True if a typed question says nothing of whoever asks it, by rule: short, one line, no "I",
 * "my", "we" or "our", no address of a page or of a person, and no number that could be a
 * phone, an account or a postcode (five figures or more, or figures and letters in one word).
 * It errs towards false: a question it is wrong about is only made afresh, as it would have been.
 */
export function impersonal(question) {
  const words = tidy(question);
  if (words.length < 8 || words.length > 120 || /[\n\r]/.test(String(question).trim())) return false;
  if (/(^|[^\p{L}\p{N}])(i|i'm|i’m|i've|i’ve|i'd|i’d|i'll|i’ll|me|my|mine|myself|we|we're|we’re|we've|we’ve|us|our|ours|ourselves)(?![\p{L}\p{N}])/u.test(words)) return false;
  if (/@|:\/\/|www\.|\p{L}\.\p{L}/u.test(words)) return false;
  if (/\d{5,}|\d[\s-]\d|\p{L}\d|\d\p{L}/u.test(words)) return false;
  return true;
}

/**
 * True if a typed question's answer stays right from one day to the next, by rule: it names no
 * time that moves on, such as today, tomorrow, now, the latest, this week, next or last, a day
 * of the week, or how long until or ago. Claude is told what day it is (writer.mjs), so "how
 * many days until Christmas?" is answered for the day it was asked, and must not be handed to
 * whoever asks it a week later. It errs towards false, as impersonal does.
 */
export function timeless(question) {
  return !/(^|[^\p{L}\p{N}])(today|today's|today’s|tonight|tonight's|tonight’s|tomorrow|tomorrow's|tomorrow’s|yesterday|yesterday's|yesterday’s|now|nowadays|currently|current|latest|recent|recently|this (morning|afternoon|evening|week|month|year|season|spring|summer|autumn|winter|christmas)|next|last|ago|until|till|til|(days|weeks|months|years|hours|minutes|sleeps) (left|to go)|so far|monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend)(?![\p{L}\p{N}])/u.test(tidy(question));
}

const SAVED = 'saved';
/** The most readings of kept reels in other voices made in one day: each is paid for by the letter where Speechify reads (about a US cent, some 650 letters), out of a month's allowance that new reels need too. */
const READ_PER_DAY = 60;
/** The most better reels made in one day to take the place of weak ones (improve()): each costs what a visitor's does, and is one of the day's. */
const BETTER_PER_DAY = 10;
/** How long a question waits for the kept questions to be read from the store after a start, in ms, before it is matched to those read so far: thousands take a while. */
const LISTING_WAIT = 1500;
/** How long kept reels are handed out as they are once Speechify could not read one, in ms, rather than each be waited for in vain. */
const AWAY = 10 * 60_000;
/** How many things to try that are out of date the log names at a start; `npm run ready` lists every one. */
const NAMED = 10;
/** The place every typed question's reel was kept for before places were known (keyOf). */
const UK = 'GB';

/** Who a kept reel may be given to: a thing to try to everyone (undefined), a typed question's to its place (placeOf). */
const placeOf = (entry) => (entry.example ? undefined : Object.hasOwn(entry, 'place') ? entry.place : UK);

/** True if kept `entry` may be given to a visitor in `place`. */
const isFor = (entry, place) => entry.example === true || placeOf(entry) === place;

/** How many of the kept reels' entries are read from the store at once, where all of them are looked through. */
const AT_ONCE = 16;

/** What `read` gives for each of `list`, in its order, at most AT_ONCE of them being read at a time. */
async function readEach(list, read) {
  const got = new Array(list.length);
  let at = 0;
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, list.length) }, async () => {
    while (at < list.length) { const i = at++; got[i] = await read(list[i]); }
  }));
  return got;
}

const waitFor = (ms) => new Promise((done) => { setTimeout(done, ms); });

export class Saved {
  /**
   * @param {object} o
   * @param {import('./reels.mjs').Reels} o.reels   the reels, and through them the store
   * @param {string[]} [o.examples]   the things to try: each is kept ready
   * @param {string} [o.print]        the print of the reel maker as it is now (printOf)
   * @param {(question: string) => Promise<string | null>} [o.make]   has the service's own writer make a
   *   reel of a question with the most drawing, and gives its id once it is written (or has failed to be):
   *   only where `npm run ready -- make` makes the things to try (build()), never in the service itself
   * @param {number} [o.perDay]       the most reels made to be kept in one day
   * @param {boolean} [o.typed]       whether a visitor's own general question is kept too (later())
   * @param {number} [o.typedPerDay]  the most of those kept in one day
   * @param {(question: string, how: { place: string | null, narrator: string, allow: () => Promise<boolean> }) => Promise<{ id: string, fit: boolean } | null>} [o.again]
   *   has a reel of a question written behind a weak one (improve()), as a visitor's is and as one of the day's: its id once it is
   *   written (or has failed to be), and whether it is fit to be kept, or null if none can be made now. `allow` counts it
   * @param {(reel: object, source: object) => string[]} [o.weak]   what a reel lacks by what is asked of one now (weakness in older.mjs)
   * @param {object[]} [o.marks]      the saved reels a change wants made better or deleted (MARKS in older.mjs)
   * @param {number} [o.betterPerDay] the most better reels made in one day
   * @param {number} [o.readPerDay]   the most kept reels read afresh in another voice in one day (hand())
   * @param {number} [o.patience]     how long to wait for one to be recorded and its video made, in ms
   * @param {number} [o.every]        how often to look whether it is, in ms
   * @param {Function} [o.judge]      says which kept question, if any, asks the same as one typed (createJudge in
   *   alike.mjs): with it, and where typed questions are kept, a question is given a reel kept for one that means the same
   */
  constructor({ reels, examples = [], print = '', make = null, perDay = 16, typed = false, typedPerDay = 200, again = null, weak = weakness, marks = MARKS, betterPerDay = BETTER_PER_DAY, readPerDay = READ_PER_DAY, patience = 600_000, every = 1000, judge = null, now = () => Date.now(), wait = waitFor, log = () => {} }) {
    Object.assign(this, { reels, store: reels.store, examples, print, make, perDay, typed, typedPerDay, again, weak, marks, betterPerDay, readPerDay, patience, every, judge, now, wait, log });
    this.making = null;
    this.looking = null;   // a look at which are ready, while it is going on (state())
    this.keeping = new Set();
    this.away = 0;         // until when kept reels are handed out as they are, as Speechify could not read one (AWAY)
    this.improving = new Set();   // the kept reels a better one is being made for, by key (improve())
    this.index = new Map();   // every question a reel is kept for, by its key, for matching by meaning: what is read of them so far (indexed())
    this.meant = new Map();   // a question, tidied, that was found to mean the same as a kept one: that one's key
  }

  /**
   * Lists every question a reel is kept for whose words are kept with it (`index`), by key: { key, words, question,
   * entry }; and takes away those that are faulty (faultOf()). Read from the store once, the first time it is needed, and kept up to date as
   * reels are kept and go: the service is one copy (docs/deploy.md), and the one other thing that
   * changes them, build() on a maintainer's machine, only makes things to try again, which give() reads afresh.
   * Resolves with how many went.
   */
  indexed() {
    this.loading ??= (async () => {
      const keys = (await this.store.folders(SAVED)).filter((key) => key !== 'made');
      const went = await readEach(keys, async (key) => {
        const entry = await this.entryAt(key);
        if (!entry) return false;   // one being kept this moment, or cut short: never handed out, and its place is taken when the question is next kept
        const why = this.faultOf(entry, needsReel(this.marks, 'faulty', entry) ? await this.json(`${SAVED}/${key}/${entry.at}/reel.json`) : null);
        if (why) return this.gone(key, why, entry);
        if (entry.question && !this.index.has(key)) this.index.set(key, this.listing(entry));   // one kept while these were read is listed already
        return false;
      });
      return went.filter(Boolean).length;
    })().catch((err) => {
      this.loading = null;
      throw err;
    });
    return this.loading;
  }

  /** Every question a reel is kept for (`index`), for somebody who is waiting: all of them, or those read by LISTING_WAIT. */
  async listed() {
    await Promise.race([this.indexed(), this.wait(LISTING_WAIT)]);
    return this.index;
  }

  /** What the index keeps of a kept reel's entry. */
  listing(entry) { return { key: entry.key, words: wordsOf(entry.question), question: entry.question, entry }; }

  /** Takes a kept reel out of the index, if it is there, and out of what is known to mean the same as it. */
  unlist(key) {
    this.index.delete(key);
    for (const [question, meant] of this.meant) if (meant === key) this.meant.delete(question);
  }

  /**
   * Why kept `entry` may not be handed out again, in a few words for the log, or null if it may: a change marked it faulty
   * (MARKS in older.mjs; a mark that looks at the reel needs `reel`), or it is a typed question that the rules here no
   * longer let be shared. Whichever reel maker made it makes no difference.
   */
  faultOf(entry, reel = null) {
    const mark = markFor(this.marks, 'faulty', entry, reel);
    if (mark) return mark.why;
    if (entry.example || !entry.question) return null;
    return !impersonal(entry.question) ? 'its question may be somebody\'s own' : !timeless(entry.question) ? 'its answer hangs on the day' : null;
  }

  /**
   * What is kept of `entry`'s reel, { reel, manifest }, if it may be handed out; null if not, and the question is written
   * afresh, as if none were kept. A faulty one (faultOf()) is taken away. One that no longer plays (wontPlay in older.mjs) is
   * left where it is, for the one written afresh to take its place (later()): so a player that turned good ones away by
   * mistake would lose none but those asked for while it did.
   */
  async sound(entry) {
    const at = `${SAVED}/${entry.key}/${entry.at}`;
    const [reel, manifest, files] = await Promise.all([this.json(`${at}/reel.json`), this.json(`${at}/audio/manifest.json`), this.store.list(at)]);
    const fault = this.faultOf(entry, reel);
    if (fault) {
      await this.gone(entry.key, fault, entry);
      return null;
    }
    const broken = wontPlay(reel, manifest, files.map((key) => key.slice(at.length + 1)));
    if (!broken) return { reel, manifest };
    this.log(`saved: the reel kept under ${entry.key} is not given, as it no longer plays: ${broken}`);
    return null;
  }

  /** What is kept for a question, or null: { key, at, print, made, title, scenes, seconds, cards } (keep()). A typed one's for `place`. */
  kept(question, place = UK) { return this.entryAt(keyOf(question, place)); }

  /** What is kept for a question asked in `place` that may be given there: one kept for that place, or a thing to try. */
  async keptFor(question, place) {
    const own = await this.kept(question, place);
    if (own || place === UK) return own;
    const shared = await this.kept(question);
    return shared?.example ? shared : null;
  }

  /** What is kept under `key` in saved/, or null. */
  entryAt(key) { return this.json(`${SAVED}/${key}/entry.json`); }

  /** True if `entry` is a thing to try made by the reel maker as it is now: one that need not be made again. */
  madeNow(entry) { return entry?.example === true && entry.print === this.print; }

  /**
   * A reel of the asker's own from the one kept for `question`, ready at once: its status,
   * with the `key` to delete it with. `notes` are what they asked, as they wrote it. Null if
   * none is kept, so it is made the usual way. Whichever reel maker made it, it is given if it still plays (sound()); a weak
   * one from before has a better one made behind it (improve()). With none kept
   * for its own words, one kept for a question that means the same is given (alike()), and
   * `onCheck(cents)` is told what a check of meaning cost when one was made and found none, for
   * the reel made instead to count it. Only one kept for the asker's `place` (a typed question's) is given (keyOf). `made` is
   * where the reel given is made from, for its status and the day book (madeOf in daybook.mjs). `narrator` is who is to
   * read it, by first name (Reels.reader), the usual one if not said: one kept in another voice is read afresh (hand()),
   * so its status may say it is still to be recorded. Never throws.
   */
  async give(question, { notes = [question], place = null, made = null, narrator = this.reels.usual, onCheck = () => {} } = {}) {
    try {
      const own = await this.keptFor(question, place), copy = own && await this.sound(own);
      if (copy) {
        const given = await this.hand(own, copy, narrator, { notes, owned: true, made, kept: { match: 'same words' } });
        if (given) this.improve(own, copy.reel, narrator, question);
        return given;
      }
      const meant = await this.alike(question, place);
      // as it is in the store now: a thing to try may have been made again since it was listed (build(), on another machine)
      const now = meant?.entry ? await this.entryAt(meant.entry.key) : null, same = now && await this.sound(now);
      if (meant?.entry && !now) this.unlist(meant.entry.key);
      const given = same ? await this.hand(now, same, narrator, { notes, owned: true, made, kept: { match: 'same meaning', ...(meant.cents ? { cents: meant.cents } : {}) } }) : null;
      if (given) {
        this.improve(now, same.reel, narrator, question);
        return given;
      }
      if (meant?.cents) onCheck(meant.cents);
      return null;
    } catch (err) {
      this.log(`saved: the reel kept for a question could not be given: ${err.stack ?? err}`);
      return null;
    }
  }

  /**
   * A reel of the asker's own from kept `entry` (`copy` is what sound() gave of it), read by `narrator`: at once where it was kept in their voice, or has been
   * read by them since; otherwise the same scenes read afresh (Reels.adopt), and that reading kept for the next
   * (keepReading). It is handed out as it is, in the voice it has, where it cannot be read now: the day's readings are
   * all made, too much is waiting, or Speechify could not read one a moment ago. Null where its words name whoever
   * read it, as somebody else cannot say those: it is written afresh for them. `options` go to Reels.adopt.
   */
  async hand(entry, copy, narrator, options) {
    const at = `${SAVED}/${entry.key}/${entry.at}`, asIs = () => this.reels.adopt(at, entry, options);
    const own = readerOf(copy.manifest);
    if (narrator === own) return asIs();
    const read = await this.json(`${at}.${narrator}/${READING}`);
    const before = read ? await this.reels.adopt(`${at}.${narrator}`, read, options) : null;
    if (before) return before;
    const name = new RegExp(`\\b${languageName(own)}\\b`);
    if (copy.reel.scenes.some((scene) => name.test(`${scene.title ?? ''} ${scene.caption ?? ''} ${scene.say ?? ''}`))) return null;
    if (this.now() < this.away || this.reels.queue.length >= this.reels.maxQueue || !(await this.allowed('read', this.readPerDay))) return asIs();
    let given;
    try {
      given = await this.reels.adopt(at, entry, { ...options, reader: narrator });
    } catch (err) {
      if (!(err instanceof BusyError)) throw err;
      return asIs();
    }
    if (given) this.keepReading(entry, narrator, given.id);
    return given;
  }

  /** Keeps reel `id`, kept `entry` read afresh by `narrator` (hand()), for the next person who has that voice, once it is recorded. After returning, as later() does. */
  keepReading(entry, narrator, id) {
    this.afterwards(async () => {
      const status = await this.finished(id);
      if (status?.state !== 'ready') return;
      if ((status.narrator ?? 'peter') !== narrator) {   // Speechify could not read it, so Peter did
        this.away = this.now() + AWAY;
        return;
      }
      const to = `${SAVED}/${entry.key}/${entry.at}.${narrator}`;
      if ((await this.entryAt(entry.key))?.at !== entry.at || (await this.json(`${to}/${READING}`))) return;   // made again meanwhile, or read for somebody else
      const of = await this.reels.lend(id, to);
      if (!of) return;
      await this.store.put(`${to}/${READING}`, JSON.stringify(of));   // last, so that only a whole reading is ever handed out
      this.log(`saved: a kept reel is kept in ${languageName(narrator)}'s voice too (${of.scenes} scenes, ${of.seconds} seconds)`);
    }, 'a reading of a kept reel could not be kept');
  }

  /**
   * Has a better reel made behind kept `entry` as it is handed out, where the reel maker has changed since it was made and its
   * `reel` is weak by what is asked of one now (`weak`), or a change marked it 'better' (older.mjs). Made as a visitor's
   * is, in the voice asked for, as one of the day's, and after every visitor's own; it takes the old one's place only if it
   * is fit to be shared and lacks nothing itself. Once: whatever comes of it, the same reel maker is not asked again, which
   * `tried` in its entry says. Only a typed question's: the things to try are made by npm run ready alone. After returning, as later() does.
   */
  improve(entry, reel, narrator, asked) {
    if (!this.typed || !this.again || entry.example || entry.print === this.print || entry.tried === this.print || this.improving.has(entry.key)) return;
    const question = entry.question ?? tidy(asked), source = { kind: 'notes', notes: [question] };   // its words were not kept at first
    const lacks = this.weak(reel, source), mark = lacks.length ? null : markFor(this.marks, 'better', entry, reel);
    if (!lacks.length && !mark) return;
    this.improving.add(entry.key);
    this.afterwards(async () => {
      let id = null;
      try {
        const place = placeOf(entry), made = await this.again(question, { place, narrator, allow: () => this.allowed('better', this.betterPerDay) });
        if (!made) return;   // none can be made today, or just now: the next to ask may have it made
        id = made.id;
        const status = await this.finished(id);
        if (!status || status.paused) return;   // it was nothing to do with this reel
        const still = status.state === 'ready' ? this.weak(await this.reels.reel(id), source) : [];
        const why = status.state !== 'ready' ? 'it could not be made' : !made.fit ? 'it is not one to share' : still.join(', ');
        const now = await this.entryAt(entry.key);
        if (now?.at !== entry.at) return;   // gone, or another took its place, meanwhile
        if (!why && await this.keep(question, id, { place })) {
          this.log(`saved: a typed question's reel made by the reel maker as it was has a better one in its place (${mark?.why ?? lacks.join(', ')}; now ${status.scenes} scenes, ${status.seconds} seconds)`);
          return;
        }
        await this.store.put(`${SAVED}/${entry.key}/entry.json`, JSON.stringify({ ...now, tried: this.print }));
        this.log(`saved: a typed question's reel made by the reel maker as it was stays, as the one made to better it did not (${why})`);
      } finally {
        this.improving.delete(entry.key);
        if (id) await this.reels.remove(id);   // what is kept is a copy
      }
    }, 'a better reel could not be made for a typed question');
  }

  /** Does `work` after whoever asked has been answered (settled() waits for it); if it goes wrong, the log says so, after `what`. Never throws. */
  afterwards(work, what) {
    const job = work().catch((err) => { this.log(`saved: ${what}: ${err.stack ?? err}`); }).finally(() => { this.keeping.delete(job); });
    this.keeping.add(job);
  }

  /** The JSON kept under `key` in the store, parsed, or null. */
  async json(key) {
    const bytes = await this.store.get(key);
    if (!bytes) return null;
    try { return JSON.parse(bytes); } catch { return null; }
  }

  /**
   * The question of the reel kept ready nearest to what was `asked` (words, or a link): for whoever asked for a reel when no
   * reel could be made for anyone (no credit left), so their reel's page plays it at once instead of sending them back to
   * the home page, where the things to try had nothing to do with what they asked (flow round, 16 Dec 2026). Nearest is
   * the one sharing the most of its key words (wordsOf in alike.mjs); where as many are shared, a thing to try, in their
   * order, before a question somebody typed. Only one that could be handed over (give()).
   * Claude is not asked: no reel could be made just then, and it is a nearest topic, not the same question. Null with
   * none sharing a key word: a reel about why cats knead blankets, offered to a parent asking about a school letter, was
   * marked a poor next step (flow round 1216d, Rosa), so the page only says the words are kept. A question somebody typed
   * only where its reel was made for the asker's `place`, as give() would give no other. Never throws.
   */
  async nearest(asked = '', { place = null } = {}) {
    try {
      const mine = new Set(wordsOf(asked)), shared = (question) => wordsOf(question).filter((word) => mine.has(word)).length;
      // the things to try as they are in the store now: they are made on another machine (build()), so the index may not know them
      const tried = await readEach(this.examples, async (question) => ((await this.kept(question)) ? question : null));
      let best = null;
      tried.forEach((question) => {
        if (question && shared(question) > (best?.shared ?? 0)) best = { question, shared: shared(question) };
      });
      for (const one of (await this.listed()).values()) {
        if (!one.entry.example && isFor(one.entry, place) && shared(one.question) > (best?.shared ?? 0)) best = { question: one.question, shared: shared(one.question) };
      }
      return best?.question ?? null;
    } catch (err) {
      this.log(`saved: the nearest reel kept ready could not be found: ${err.stack ?? err}`);
      return null;
    }
  }

  /**
   * Takes away what is kept under `key`, for good, saying `why` in the log (never the question): true if it did. Not if
   * another has taken the place of `entry`, what was found at fault, since it was read.
   */
  async gone(key, why, entry) {
    if ((await this.entryAt(key))?.at !== entry.at) return false;
    await this.store.remove(`${SAVED}/${key}`);
    this.unlist(key);
    this.log(`saved: the reel kept under ${key} was taken away: ${why}`);
    return true;
  }

  /**
   * The reel kept for a question that means the same as `question`: { entry, cents } (what the check cost, 0 if none was needed), { cents }
   * when a check found none, or null when no check was made. Only where typed questions are
   * kept and there is a judge, and only for a question that is nobody's own and timeless by
   * rule, as one is that may be kept: the few kept questions most like it (likely() in
   * alike.mjs) are set beside it by Claude (the judge), and it is matched to one only if Claude
   * says it asks the same thing. Only those that may be given in the asker's `place` are looked at.
   */
  async alike(question, place = null) {
    if (!this.typed || !this.judge || !impersonal(question) || !timeless(question)) return null;
    const index = await this.listed(), mine = `${place ?? ''}\n${tidy(question)}`;
    const enough = (one) => one && isFor(one.entry, place);
    const known = index.get(this.meant.get(mine));
    if (enough(known)) return { entry: known.entry, cents: 0 };   // found before, so not asked again
    const few = likely(wordsOf(question), [...index.values()].filter((one) => enough(one) && one.question !== tidy(question)));
    if (!few.length) return null;
    const judged = await this.judge(question, few.map((one) => one.question));
    if (!judged) return null;
    const same = few[judged.same];
    if (!same) return { cents: judged.cents };
    if (this.meant.size >= 1000) this.meant.delete(this.meant.keys().next().value);
    this.meant.set(mine, same.key);
    this.log(`saved: a typed question was given the reel kept for one that means the same (${same.entry.scenes} scenes, ${same.entry.seconds} seconds)`);
    return { entry: same.entry, cents: judged.cents };
  }

  /**
   * Keeps ready reel `id` as the one for `question`, under the print the reel maker has now.
   * The copy it takes the place of stays until the next one is kept, as somebody may be being
   * given it this moment; any older than that go. Its `cards` are the things in it that
   * nobody had a picture of and nobody could draw, which stand as plain cards. Null if the
   * reel is not ready. A typed question's is kept for the `place` it was made for (keyOf).
   */
  async keep(question, id, { example = false, place = null } = {}) {
    const key = example ? keyOf(question) : keyOf(question, place), at = String(this.now()), before = await this.entryAt(key);
    const of = await this.reels.lend(id, `${SAVED}/${key}/${at}`);
    if (!of) return null;
    const cards = plainCards(await this.reels.reel(id));
    // a thing to try is the site's own words; a typed question's are kept, tidied, for another that means the same to be
    // matched to it (alike()): it is nobody's own, by rule and by Claude, or it would not be kept at all
    const entry = { key, at, print: this.print, made: new Date(this.now()).toISOString(), ...(example ? { example: true, question } : { question: tidy(question), place }), ...of, ...(cards.length ? { cards } : {}) };
    await this.store.put(`${SAVED}/${key}/entry.json`, JSON.stringify(entry));
    for (const old of await this.store.folders(`${SAVED}/${key}`)) {
      if (old !== at && old !== before?.at) await this.store.remove(`${SAVED}/${key}/${old}`);
    }
    this.index.set(key, this.listing(entry));
    return entry;
  }

  /**
   * How many of the things to try are kept ready, made by the reel maker as it is now, and its
   * print: { ready, of, print }. `npm run ready` makes them for this print only (scripts/ready.mjs).
   * Anyone may ask (/version), and each look reads them all from the store, so those who ask while one is at it share it.
   */
  state() {
    this.looking ??= this.stale().then((stale) => ({ ready: this.examples.length - stale.length, of: this.examples.length, print: this.print }))
      .finally(() => { this.looking = null; });
    return this.looking;
  }

  /**
   * The things to try with none kept, or one made by the reel maker as it was, or kept only as
   * somebody's typed question (later()): [{ question, entry }], entry null where none is kept.
   */
  async stale() {
    const all = await readEach(this.examples, async (question) => ({ question, entry: await this.kept(question) }));
    return all.filter(({ entry }) => !this.madeNow(entry));
  }

  /** What a thing to try that is not ready has kept for it (stale()), in a few words. */
  static why({ entry }) {
    if (!entry) return 'none kept';
    const day = String(entry.made ?? '').slice(0, 10) || 'some time';
    return entry.example ? `made ${day} under ${entry.print}` : `kept only as a question typed ${day}`;
  }

  /**
   * What the service does at each start: takes away the kept reels that are faulty (sweep()), and no
   * others, and says in the log which things to try were made by the reel maker as it was, or are
   * not kept at all. It makes none of them: each one kept goes on being handed out as it is, and
   * one not kept is written as anything typed is, until `npm run ready -- make` keeps them
   * (scripts/ready.mjs). The things to try it found so; never throws.
   */
  async review() {
    await this.sweep();
    try {
      const stale = await this.stale();
      if (stale.length) {
        const each = stale.slice(0, NAMED).map((one) => `"${one.question}" (${Saved.why(one)})`);
        if (stale.length > NAMED) each.push(`and ${stale.length - NAMED} more`);
        this.log(`saved: ${stale.length} of the ${this.examples.length} things to try ${stale.length === 1 ? 'is' : 'are'} not made by the reel maker as it is now (${this.print}): ${each.join(', ')}. npm run ready -- make makes them on a Claude Code login; until then each kept one plays as it is`);
      }
      return stale;
    } catch (err) {
      this.log(`saved: the things to try could not be looked at: ${err.stack ?? err}`);
      return [];
    }
  }

  /** True if another reel may be made to be kept today, which counts it: at most `perDay` in a day (`most` of the `what` there are counted). */
  async allowed(what = 'made', most = this.perDay) {
    const key = `${SAVED}/made/${new Date(this.now()).toISOString().slice(0, 10)}.json`;
    let count = {};
    try { count = JSON.parse(await this.store.get(key) ?? '{}') ?? {}; } catch { /* counted afresh */ }
    const made = Number(count[what]) || 0;
    if (made >= most) return false;
    await this.store.put(key, JSON.stringify({ ...count, [what]: made + 1 }));
    return true;
  }

  /**
   * Keeps a visitor's reel `id` as the one for the `question` they typed, once it is recorded,
   * if the question is nobody's own (impersonal) and does not hang on what day it is
   * (timeless), and Claude said the same of the reel it wrote (`general`); and only where
   * typed questions are kept, none is kept for it already that may be handed out (sound()), and not too
   * many have been today. It is kept for the `place` it was made for (keyOf). Their reel stays their own: what is kept is
   * a copy. Does its work after returning (settled() waits for it), and never throws.
   */
  later(question, id, { general = false, place = null } = {}) {
    if (!this.typed || !general || !impersonal(question) || !timeless(question)) return;
    this.afterwards(async () => {
      const before = await this.keptFor(question, place);
      if (before && await this.sound(before)) return;
      const status = await this.finished(id);
      if (status?.state !== 'ready' || !(await this.allowed('typed', this.typedPerDay))) return;
      if (await this.keep(question, id, { place })) this.log(`saved: a typed question's reel is kept for the next to ask it (${status.scenes} scenes, ${status.seconds} seconds)`);
    }, "a typed question's reel could not be kept");
  }

  /** Resolves once every reel and reading there is to keep (later(), keepReading()) is kept, or not. */
  async settled() { while (this.keeping.size) await Promise.all(this.keeping); }

  /**
   * Takes away every kept reel that is faulty (faultOf()), and the counts of days gone by: how many reels went. One made by the
   * reel maker as it was is not, for that. Whether each still plays is looked at when it is asked for (sound()). Never throws.
   */
  async sweep() {
    try {
      const today = new Date(this.now()).toISOString().slice(0, 10);
      for (const key of await this.store.list(`${SAVED}/made`)) if (!key.endsWith(`/${today}.json`)) await this.store.remove(key);
      this.loading = null;   // all of them are read, whether they were before or not
      return await this.indexed();
    } catch (err) {
      this.log(`saved: the kept reels could not all be looked at: ${err.stack ?? err}`);
      return 0;
    }
  }

  /** Reel `id` once it is recorded and its video is made, or has failed, or has gone: its status, or null. */
  async finished(id) {
    for (const until = this.now() + this.patience; ;) {
      const status = await this.reels.status(id);
      if (!status || status.state === 'failed') return status;
      if (status.state === 'ready' && !['queued', 'making'].includes(status.video)) return status;
      if (this.now() >= until) return { ...status, state: 'late' };
      await this.wait(this.every);
    }
  }

  /**
   * Makes each thing to try that has no reel kept, or one made by the reel maker as it was
   * before, and keeps it: one at a time, each waiting its turn among the visitors' reels. Only
   * `npm run ready -- make` does, on a Claude Code login (scripts/ready.mjs): the service never
   * has a `make` (keptReady in server.mjs). `only` names the questions to make, of those;
   * `more()` is asked (and waited for) before each whether to make it, and `sound()` before keeping one whether
   * it was made whole (scripts/ready.mjs: whether any Claude call of it was refused). How many
   * were kept. One call at a time: a second while the first is at work is given the first's
   * answer. Never throws.
   */
  prebuild(options = {}) {
    this.making ??= this.build(options).catch((err) => {
      this.log(`saved: the things to try could not all be made ready: ${err.stack ?? err}`);
      return 0;
    }).finally(() => { this.making = null; });
    return this.making;
  }

  async build({ only = null, more = () => true, sound = () => true } = {}) {
    let made = 0;
    if (!this.make) return made;
    for (const { question } of await this.stale()) {
      if (only && !only.includes(question)) continue;
      if (!(await more())) break;
      if (!(await this.allowed())) {
        this.log(`saved: no more of the things to try are made today (${this.perDay} have been): the ones kept go on playing`);
        break;
      }
      const id = await this.make(question);
      try {
        const status = id ? await this.finished(id) : null;
        const whole = status?.state === 'ready' && sound();
        const entry = whole ? await this.keep(question, id, { example: true }) : null;
        if (entry) {
          made += 1;
          this.log(`saved: "${question}" is kept ready (${status.scenes} scenes, ${status.seconds} seconds)${entry.cards ? `, with a plain card for ${entry.cards.join(', ')}` : ''}`);
        } else {
          this.log(`saved: "${question}" could not be made ready: ${!id ? 'too much is waiting' : !status ? 'its reel has gone' : status.state === 'late' ? 'it took too long' : status.state === 'ready' ? 'part of its making was refused' : status.error ?? status.state}`);
        }
      } finally {
        if (id) await this.reels.remove(id);   // the kept copy is what is handed out: this one was only the making of it
      }
    }
    return made;
  }
}
