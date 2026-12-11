// Reels kept ready, so that nobody waits for one the service has made before.
//
// The things to try on the make page (TRY_ONE and TRY_MORE in site.mjs) used to be made from
// nothing each time one was pressed: Claude wrote it and Peter recorded it, half a minute's
// wait and a few cents, for the same question, for every visitor. Now the service makes each
// of them once itself, with the most drawing there is, and keeps it under saved/ in the store
// (which the bucket's 30-day rule for reels/ does not reach). Pressing one gives the visitor a
// reel of their own, copied from the kept one: their own page, their own key to delete it
// with, and nothing written, drawn or recorded, so it plays at once and costs nothing.
//
// They are made again by themselves when the reel maker changes. The service knows a print
// of what decides how a reel comes out (what Claude is told, the models, how the missing
// pictures are drawn and checked) and every kept reel says which print it was made under: at
// each start, any made under another is made again. The kept one goes on being handed out
// until the one that replaces it is ready, so there is never a gap. And at most so many are
// made in a day, counted in the store, so no fault can make them over and over.
import { createHash } from 'node:crypto';
import { plainCards } from './bank.mjs';

const hex = (text) => createHash('sha256').update(text).digest('hex');

/** A question as it is compared: capitals, spaces and the last question mark make no difference. */
export const tidy = (question) => String(question ?? '').normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim().replace(/[\s?!.]+$/u, '');

/** Where a question's kept reel is, under saved/: a hash, so the store never has the question for a name. */
export const keyOf = (question) => hex(tidy(question)).slice(0, 32);

/** A print of what decides how a reel comes out: the same parts give the same print, and any change another. */
export const printOf = (...parts) => hex(JSON.stringify(parts)).slice(0, 16);

const SAVED = 'saved';
const waitFor = (ms) => new Promise((done) => { setTimeout(done, ms); });

export class Saved {
  /**
   * @param {object} o
   * @param {import('./reels.mjs').Reels} o.reels   the reels, and through them the store
   * @param {string[]} [o.examples]   the things to try: each is kept ready
   * @param {string} [o.print]        the print of the reel maker as it is now (printOf)
   * @param {(question: string) => Promise<string | null>} [o.make]   has the service's own writer make a
   *   reel of a question with the most drawing, and gives its id once it is written (or has failed to be)
   * @param {number} [o.perDay]       the most reels made to be kept in one day
   * @param {number} [o.patience]     how long to wait for one to be recorded and its video made, in ms
   * @param {number} [o.every]        how often to look whether it is, in ms
   */
  constructor({ reels, examples = [], print = '', make = null, perDay = 16, patience = 600_000, every = 1000, now = () => Date.now(), wait = waitFor, log = () => {} }) {
    Object.assign(this, { reels, store: reels.store, examples, print, make, perDay, patience, every, now, wait, log });
    this.making = null;
  }

  /** What is kept for a question, or null: { key, at, print, made, title, scenes, seconds, cards } (keep()). */
  async kept(question) {
    const bytes = await this.store.get(`${SAVED}/${keyOf(question)}/entry.json`);
    if (!bytes) return null;
    try { return JSON.parse(bytes); } catch { return null; }
  }

  /**
   * A reel of the asker's own from the one kept for `question`, ready at once: its status,
   * with the `key` to delete it with. `notes` are what they asked, as they wrote it. Null if
   * none is kept, so it is made the usual way. Never throws.
   */
  async give(question, { notes = [question] } = {}) {
    try {
      const entry = await this.kept(question);
      return entry ? await this.reels.adopt(`${SAVED}/${entry.key}/${entry.at}`, entry, { notes, owned: true }) : null;
    } catch (err) {
      this.log(`saved: the reel kept for a question could not be given: ${err.stack ?? err}`);
      return null;
    }
  }

  /**
   * Keeps ready reel `id` as the one for `question`, under the print the reel maker has now.
   * The copy it takes the place of stays until the next one is kept, as somebody may be being
   * given it this moment; any older than that go. Its `cards` are the things in it that
   * nobody had a picture of and nobody could draw, which stand as plain cards. Null if the
   * reel is not ready.
   */
  async keep(question, id, { example = false } = {}) {
    const key = keyOf(question), at = String(this.now()), before = await this.kept(question);
    const of = await this.reels.lend(id, `${SAVED}/${key}/${at}`);
    if (!of) return null;
    const cards = plainCards(await this.reels.reel(id));
    // a thing to try is the site's own words, so it may be kept beside its reel; anything else is known by its hash alone
    const entry = { key, at, print: this.print, made: new Date(this.now()).toISOString(), ...(example ? { example: true, question } : {}), ...of, ...(cards.length ? { cards } : {}) };
    await this.store.put(`${SAVED}/${key}/entry.json`, JSON.stringify(entry));
    for (const old of await this.store.folders(`${SAVED}/${key}`)) {
      if (old !== at && old !== before?.at) await this.store.remove(`${SAVED}/${key}/${old}`);
    }
    return entry;
  }

  /** How many of the things to try are kept ready, made by the reel maker as it is now: { ready, of }. */
  async state() {
    let ready = 0;
    for (const question of this.examples) if ((await this.kept(question))?.print === this.print) ready += 1;
    return { ready, of: this.examples.length };
  }

  /** True if another reel may be made to be kept today, which counts it: at most `perDay` in a day. */
  async allowed() {
    const key = `${SAVED}/made/${new Date(this.now()).toISOString().slice(0, 10)}.json`;
    let made = 0;
    try { made = Number(JSON.parse(await this.store.get(key) ?? '{}').made) || 0; } catch { /* counted afresh */ }
    if (made >= this.perDay) return false;
    await this.store.put(key, JSON.stringify({ made: made + 1 }));
    return true;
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
   * before, and keeps it: one at a time, each waiting its turn among the visitors' reels. How
   * many were kept. One call at a time: a second while the first is at work is given the
   * first's answer. Never throws.
   */
  prebuild() {
    this.making ??= this.build().catch((err) => {
      this.log(`saved: the things to try could not all be made ready: ${err.stack ?? err}`);
      return 0;
    }).finally(() => { this.making = null; });
    return this.making;
  }

  async build() {
    let made = 0;
    if (!this.make) return made;
    for (const question of this.examples) {
      if ((await this.kept(question))?.print === this.print) continue;
      if (!(await this.allowed())) {
        this.log(`saved: no more of the things to try are made today (${this.perDay} have been): the ones kept go on playing`);
        break;
      }
      const id = await this.make(question);
      try {
        const status = id ? await this.finished(id) : null;
        const entry = status?.state === 'ready' ? await this.keep(question, id, { example: true }) : null;
        if (entry) {
          made += 1;
          this.log(`saved: "${question}" is kept ready (${status.scenes} scenes, ${status.seconds} seconds)${entry.cards ? `, with a plain card for ${entry.cards.join(', ')}` : ''}`);
        } else {
          this.log(`saved: "${question}" could not be made ready: ${!id ? 'too much is waiting' : !status ? 'its reel has gone' : status.state === 'late' ? 'it took too long' : status.error ?? status.state}`);
        }
      } finally {
        if (id) await this.reels.remove(id);   // the kept copy is what is handed out: this one was only the making of it
      }
    }
    return made;
  }
}
