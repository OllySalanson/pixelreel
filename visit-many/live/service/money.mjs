// The front door's money (door.mjs): what the service spends in a day on the companies that make reels (the writer,
// the critic, the matcher, the voice), counted as it is spent, against two settings in pounds. The day's safety stop:
// nothing that costs money is begun once what was spent and what reels under way may yet spend would pass it, whoever
// asks and however (the website, the browser button, Claude's connector), with an alarm when three quarters is spent.
// And the free pot: what reels for people without an account may spend in a day; past it, they are asked to make a
// free account first, never turned away. A reel holds the most it could cost before it is begun (hold), then each
// cost of it is counted as it comes (spend), and what it held and did not spend goes back when it ends (end).
// Each day's sums are kept in the database (days/<day>: spent, free, and what reels under way hold), where every copy
// of the service counts against them, so neither a restart nor two copies at once can pass the stop. Days are UTC.
import { periodOf } from './accounts.mjs';
import { MemoryDb, Rounds } from './db.mjs';
import { UNSURE_SHARE } from './tally.mjs';

/** Pounds for a US dollar, as the business plan counts them. */
export const POUND_PER_DOLLAR = 0.75;

/** Pence for US cents. */
export const penceOf = (cents) => cents * POUND_PER_DOLLAR;

/** Sums are kept in hundredths of a penny, whole numbers, so that adding up never drifts. */
const UNIT = 100;
const units = (pence) => Math.ceil(pence * UNIT);

/** What Speechify bills a letter, in US cents: $15 for a million on its paid plans (simba-3.5; its free 333,000 a month are not counted). */
export const SPEECHIFY_CENTS = 15 / 1_000_000 * 100;

/**
 * The most a reel may cost, in pence, held while it is made, by what is known of it before it is begun, so that reels
 * made at once cannot pass a stop between them (measured 18 Dec 2026: an everyday reel 1.8p, a question about now 5.5p,
 * a letter Claude writes 4.8p; a long paper Claude reads whole, more than once, and has checked, 20p and more). A website
 * reel asked in words of the visitor's own, which may still be looked up (`question`), and one made from anything given
 * or a careful paper (`given`: websiteHold). A connector reel and a kept reel read afresh have their words before they are
 * begun, so they hold what reading them costs (voiceHold) and `around` it, for the critic, the matcher and the picker.
 */
export const HOLD = { question: 12, given: 30, around: 1 };

/** How many letters a reel's scenes have to be read aloud: each scene's words, or its caption where it has none, as the voice reads them. */
export const lettersOf = (scenes) => (Array.isArray(scenes) ? scenes.reduce((sum, scene) => sum + String(scene?.say ?? scene?.caption ?? '').length, 0) : 0);

/** What a reel of `scenes` holds when its words are known: Speechify's price for every letter (Peter costs nothing, so this is the most), and HOLD.around. */
export const voiceHold = (scenes) => penceOf(lettersOf(scenes) * SPEECHIFY_CENTS) + HOLD.around;

/** What a website reel made from `from` (fromOf, writer.mjs; null for a reel made again from one) holds: a question's, or, `careful` or given anything to read, more. */
export const websiteHold = (from, { careful = false } = {}) => (!careful && (!from || from.what === 'question') ? HOLD.question : HOLD.given);

/** How long a reel holds what it might cost, at most, if nobody says it ended. */
const HOLD_MS = 60 * 60_000;

/** While the day's sums cannot be read, they are read again after this long. */
const READ_AGAIN_MS = 30_000;

/** Pence as words: "£1.50", "40p". */
export const moneySaid = (pence) => (pence >= 100 ? `£${(pence / 100).toFixed(2)}` : `${Math.round(pence * 10) / 10}p`);

const nothing = () => ({ spent: 0, free: 0, held: 0, heldFree: 0 });
const sumOf = (data, name) => Number(data?.[name]) || 0;
const unitsOf = (asks) => asks.reduce((sum, { want }) => sum + want, 0);
/** How far below nought a day's sum is, with what could not be written of it. */
const below = (data, missed, name) => Math.max(0, -(sumOf(data, name) + missed[name]));

/**
 * The day's money: `stop` and `pot` in pence (null for none), `db` where each day's sums are kept, `alarm` the share of
 * the stop at which `tell(subject, words)` is told (once a day; it is told when the stop is reached too).
 *
 * The day's sums in `db` (days/<day>) are the one place every copy of the service counts against, so that two running at
 * once (a new one starts before the old one stops, at every deploy) cannot each go up to the stop: `spent` and `free`,
 * what was spent, all of it and on reels for people without an account, and `held` and `heldFree`, what reels under way
 * hold and have not spent yet. A hold reads them, and where there is room has the database add it and say what the sums came
 * to with it: past the stop by then (another copy's came between), it is given back and turned away. One copy decides its own
 * holds in rounds (Rounds, db.mjs): those asked together are decided in the order asked against one read, each counting those
 * let in before it, and added in one, so a crowd waits for two rounds, not for each other; what is spent and what a reel ends
 * without spending are added to them. Nothing is ever read and written back on condition that nobody wrote between: every reel
 * under way writes its spending here, and that race alone, with no line for the voice, turned over half of 200 pressing within
 * 20 seconds away as busy (23 Dec 2026).
 * A copy that stops without ending its reels leaves what they held counted for the rest of the day: fail safe.
 *
 * While the database cannot be read, what this copy spends and holds is counted from nought against a quarter of the
 * stop and the pot (UNSURE_SHARE, tally.mjs), and never past the whole of them with what was last read today, so a stop that
 * was reached stays reached; and it is read again every READ_AGAIN_MS: fail safe, but never every reel stopped. What could not be added in `db` is added later. With no `db`, the sums are this copy's own, in memory.
 */
export class Money {
  constructor({ stop = null, pot = null, db = null, alarm = 0.75, now = () => Date.now(), log = () => {}, tell = async () => {} } = {}) {
    Object.assign(this, { stop, pot, alarm, now, log, tell });
    this.db = db ?? new MemoryDb();
    this.days = new Map();     // today: { day, seen, since, unwritten, unsure, again, told }, all sums in UNITs
    this.holds = new Map();    // each reel under way: { units, spent, free, day, shared, reel, until }
    this.reels = new Map();    // a reel's id to its hold
    this.rounds = new Rounds((asks) => this.#holdAll(asks));   // this copy's holds, decided together
  }

  /**
   * Today, as this copy knows it: `seen` the day's sums when last read, `since` what this copy has spent since, `unwritten`
   * what it could not add in `db` yet, `unsure` while `db` cannot be read (read again from `again`), `told` what the owner
   * has been told today.
   */
  #today() {
    const day = periodOf(this.now());
    if (!this.days.has(day)) {
      this.days.clear();
      this.days.set(day, { day, seen: null, since: { spent: 0, free: 0 }, unwritten: nothing(), unsure: false, again: 0, told: new Set() });
    }
    return this.days.get(day);
  }

  /** The day's sums as `db` has them, {} where there are none yet; null while it cannot be read. */
  async #read(today) {
    if (this.now() < today.again) return null;
    let found;
    try {
      found = await this.db.get(`days/${today.day}`);
    } catch (err) {
      this.#lost(today, err);
      return null;
    }
    if (today.unsure) this.log('money: the day\'s sums are read again');
    const data = found?.data ?? {};
    Object.assign(today, { unsure: false, again: 0, seen: this.#seenIn(data), since: { spent: 0, free: 0 } });
    for (const flag of ['alarmed', 'stopped']) if (sumOf(data, flag) > 0) today.told.add(flag);
    return data;
  }

  /** What a read of the day's sums says, to go on while they cannot be read: what was spent, and what other copies' reels hold. */
  #seenIn(data) {
    const others = (name, free) => Math.max(0, sumOf(data, name) - this.#waiting(free, { shared: true }));
    return { spent: sumOf(data, 'spent'), free: sumOf(data, 'free'), held: others('held', false), heldFree: others('heldFree', true) };
  }

  #lost(today, err) {
    if (!today.unsure) this.log(`money: the day's sums could not be read, so a quarter of the stop and the pot is allowed until they are: ${err.message}`);
    Object.assign(today, { unsure: true, again: this.now() + READ_AGAIN_MS });
  }

  /** Adds `sums` to day `day`'s in the database: true if it could; what it could not is kept, and added with the next hold. */
  async #add(day, sums) {
    try {
      await this.db.add(`days/${day}`, sums);
      return true;
    } catch (err) {
      const today = this.days.get(day);
      if (today) for (const [name, by] of Object.entries(sums)) today.unwritten[name] += by;
      this.log(`money: what was spent could not be counted in the database, and is added later: ${err.message}`);
      return false;
    }
  }

  /** What this copy's own reels under way may yet spend, in UNITs, all of them or only those for people without an account; and only those counted in the database, or not (`shared`). */
  #waiting(free = false, { shared = null } = {}) {
    let sum = 0;
    for (const hold of this.holds.values()) if ((!free || hold.free) && (shared === null || hold.shared === shared)) sum += Math.max(0, hold.units - hold.spent);
    return sum;
  }

  /** Lets go of every hold kept longer than HOLD_MS: its reel was never said to have ended. */
  #sweep() {
    const at = this.now();
    for (const [ticket, hold] of this.holds) if (hold.until < at) this.end(ticket);
  }

  /**
   * Holds `pence` (the most a reel could cost) for a reel about to be begun: { ticket }, or { refused } with 'stop'
   * (what was spent today leaves too little of the safety stop for it), 'pot' (`free`, and the same of the free pot) or
   * 'busy' (there is room, but reels under way hold it until they end).
   */
  hold(pence, { free = false } = {}) {
    return this.rounds.ask({ want: units(pence), free });
  }

  /** Whether what was spent today leaves too little of the safety stop for a reel of `pence`, as hold() would say 'stop' to it. It holds nothing. */
  async full(pence) {
    return this.stop !== null && (await this.sums()).spent + pence > this.stop;
  }

  /** Decides `asks` ([{ want, free }], in UNITs) together, in the order asked, as hold() says of each: a list of what each comes to. */
  async #holdAll(asks) {
    this.#sweep();
    const today = this.#today(), data = await this.#read(today);
    if (!data) return asks.map(({ want, free }) => this.#holdUnsure(today, want, free));
    // what could not be added before is counted now, and added with these holds
    const sums = { spent: sumOf(data, 'spent') + today.unwritten.spent, free: sumOf(data, 'free') + today.unwritten.free };
    // with what this copy's reels let in while it could not be read hold, which the database does not know of
    const unshared = (free) => this.#waiting(free, { shared: false });
    let held = Math.max(0, sumOf(data, 'held') + today.unwritten.held) + unshared(false), heldFree = Math.max(0, sumOf(data, 'heldFree') + today.unwritten.heldFree) + unshared(true);
    if (this.stop !== null && !today.told.has('alarmed') && sums.spent >= units(this.stop * this.alarm)) await this.#flag(today, 'alarmed');
    // each is decided against what was read and what those before it hold. Past the stop or the pot with what was spent alone, it
    // is reached; past it only with what reels under way hold, there is room again once they end, so the reel is asked for again
    // shortly and nobody is told the stop is reached
    const came = asks.map(({ want, free }) => {
      if (this.stop !== null && sums.spent + want > units(this.stop)) return { refused: 'stop' };
      if (free && this.pot !== null && sums.free + want > units(this.pot)) return { refused: 'pot' };
      if (this.stop !== null && sums.spent + held + want > units(this.stop)) return { refused: 'busy' };
      if (free && this.pot !== null && sums.free + heldFree + want > units(this.pot)) return { refused: 'busy' };
      held += want;
      if (free) heldFree += want;
      return null;   // let in, once added
    });
    if (came.some((one) => one?.refused === 'stop')) await this.#flag(today, 'stopped');
    if (came.every(Boolean)) return came;   // nobody let in: nothing to add
    // taken as it is added, so that what cannot be written meanwhile is kept for the next
    const missed = today.unwritten, letIn = asks.filter((_, i) => !came[i]);
    today.unwritten = nothing();
    let now;
    try {
      now = await this.db.add(`days/${today.day}`, {
        spent: missed.spent, free: missed.free,
        // a sum below nought (a write that was said to fail and had not) is put back to it, or it would make room past the stop
        held: missed.held + unitsOf(letIn) + below(data, missed, 'held'), heldFree: missed.heldFree + unitsOf(letIn.filter(({ free }) => free)) + below(data, missed, 'heldFree')
      });
      if (!Object.values(now).every(Number.isFinite)) throw new Error('it did not say what the sums came to');
    } catch (err) {
      for (const [name, by] of Object.entries(missed)) today.unwritten[name] += by;
      this.#lost(today, err);
      return asks.map(({ want, free }, i) => came[i] ?? this.#holdUnsure(today, want, free));
    }
    // another copy's holds, or spending, may have come between the read and that: past the stop or the pot as the sums now are,
    // the last asked are turned away, and what was added for them is given back
    let over = this.stop === null ? 0 : now.spent + now.held + unshared(false) - units(this.stop), overFree = this.pot === null ? 0 : now.free + now.heldFree + unshared(true) - units(this.pot);
    const back = { held: 0, heldFree: 0 };
    for (let i = asks.length - 1; i >= 0; i--) {
      const { want, free } = asks[i];
      if (came[i] || !(over > 0 || (free && overFree > 0))) continue;
      came[i] = { refused: 'busy' };
      over -= want;
      back.held -= want;
      if (free) { overFree -= want; back.heldFree -= want; }
    }
    if (back.held) await this.#add(today.day, back);
    return asks.map(({ want, free }, i) => came[i] ?? { ticket: this.#keep(want, free, today.day, true) });
  }

  /**
   * A hold while the day's sums cannot be read: against a quarter of the stop and the pot, counting only this copy's own; and
   * against all of them, counting what was last read today too, or a stop reached before the database was lost let in a quarter of
   * itself again: 60 reels at £49.90 of £50 (launch day F2, 23 Dec 2026).
   */
  #holdUnsure(today, want, free) {
    const past = (limit, spent, held) => {
      const mine = today.since[spent] + today.unwritten[spent] + this.#waiting(spent === 'free') + want;
      return mine > units(limit * UNSURE_SHARE) || (today.seen?.[spent] ?? 0) + (today.seen?.[held] ?? 0) + mine > units(limit);
    };
    // a quarter of it reached, while unread, is not the day's stop, so nobody is told
    if (this.stop !== null && past(this.stop, 'spent', 'held')) return { refused: 'stop' };
    if (free && this.pot !== null && past(this.pot, 'free', 'heldFree')) return { refused: 'pot' };
    return { ticket: this.#keep(want, free, today.day, false) };
  }

  /** A new hold of `want` UNITs: `shared` if it is counted in the day's sums in the database. */
  #keep(want, free, day, shared) {
    const ticket = Symbol('hold');
    this.holds.set(ticket, { units: want, spent: 0, free, day, shared, reel: null, until: this.now() + HOLD_MS });
    return ticket;
  }

  /** The reel a hold is for, once it is begun: what it spends is counted against what it held. */
  bind(ticket, reel) {
    const hold = this.holds.get(ticket);
    if (!hold || !reel) return;
    hold.reel = reel;
    this.reels.set(reel, ticket);
  }

  /** Lets go of what a hold held: the reel was never begun, or has ended. */
  end(ticketOrReel) {
    const ticket = typeof ticketOrReel === 'symbol' ? ticketOrReel : this.reels.get(ticketOrReel);
    const hold = this.holds.get(ticket);
    if (!hold) return;
    this.holds.delete(ticket);
    if (hold.reel) this.reels.delete(hold.reel);
    const rest = Math.max(0, hold.units - hold.spent);
    if (hold.shared && rest) this.#add(hold.day, { held: -rest, ...(hold.free ? { heldFree: -rest } : {}) });
  }

  /**
   * Counts `cents` (US cents) spent, for reel `reel` if it is known: against its hold, and the free pot if it is a free
   * one; for no reel, the free pot's if it was spent for somebody without an account (`free`).
   */
  async spend(cents, { reel = null, free = false } = {}) {
    if (!(cents > 0)) return;
    const today = this.#today(), u = units(penceOf(cents));
    const hold = this.holds.get(this.reels.get(reel)), freed = hold ? hold.free : free;
    const sums = freed ? { spent: u, free: u } : { spent: u };
    if (hold) {
      // what was held for it is spent now, so it is no longer held
      const from = Math.min(u, Math.max(0, hold.units - hold.spent));
      hold.spent += u;
      const unheld = hold.free ? { held: -from, heldFree: -from } : { held: -from };
      if (hold.shared && from && hold.day === today.day) Object.assign(sums, unheld);
      else if (hold.shared && from) this.#add(hold.day, unheld);
    }
    if (await this.#add(today.day, sums)) {
      today.since.spent += u;
      if (freed) today.since.free += u;
    }
    const known = (today.seen?.spent ?? 0) + today.since.spent + today.unwritten.spent;
    if (this.stop !== null && !today.unsure && !today.told.has('alarmed') && known >= units(this.stop * this.alarm)) await this.#flag(today, 'alarmed');
  }

  /**
   * Marks the day's sums `flag`, 'alarmed' (three quarters of the stop is spent) or 'stopped' (the stop is reached), and
   * tells the owner: once a day, by whichever copy marks it first.
   */
  async #flag(today, flag) {
    if (today.told.has(flag) || today.unsure) return;
    const doc = `days/${today.day}`;
    try {
      const data = (await this.db.get(doc))?.data ?? {}, spent = sumOf(data, 'spent') + today.unwritten.spent;
      if (flag === 'alarmed' && !(sumOf(data, flag) > 0) && spent < units(this.stop * this.alarm)) return;
      // marked by adding one, so of any that mark it at once only one is told it came to one, and tells the owner
      const first = !(sumOf(data, flag) > 0) && !((await this.db.add(doc, { [flag]: 1 }))[flag] > 1);
      today.told.add(flag);
      if (!first) return;
      const [subject, words] = flag === 'alarmed'
        ? ['Pixel Reel: three quarters of the day\'s money is spent', `${moneySaid(spent / UNIT)} of the day's ${moneySaid(this.stop)} safety stop is spent (${today.day}, UTC). New reels stop once the rest is.`]
        : ['Pixel Reel: the day\'s safety stop is reached', `The day's ${moneySaid(this.stop)} safety stop is reached (${today.day}, UTC): ${moneySaid(spent / UNIT)} spent, too little left for another reel. No new reel is begun until tomorrow but one small enough for the rest; reels kept ready are still given.`];
      this.log(`money: ${flag === 'alarmed' ? 'ALARM' : 'STOP'}: ${words}`);
      this.tell(subject, words).catch((err) => this.log(`money: the ${flag === 'alarmed' ? 'alarm' : 'stop'} could not be told: ${err.message}`));
    } catch (err) {
      this.log(`money: the day's sums could not be marked ${flag}: ${err.message}`);
    }
  }

  /**
   * The day so far, in pence: { spent, free, waiting, stop, pot, unsure }, for the log and the attack test: as the
   * database has it, every copy's together, or this copy's own while it cannot be read. What could not be added before is
   * added now.
   */
  async sums() {
    this.#sweep();
    const today = this.#today(), found = await this.#read(today), missed = today.unwritten;
    if (found && Object.values(missed).some(Boolean)) {
      today.unwritten = nothing();
      this.#add(today.day, missed);
    }
    const spent = (found ? sumOf(found, 'spent') : today.since.spent) + missed.spent, free = (found ? sumOf(found, 'free') : today.since.free) + missed.free;
    const waiting = found ? Math.max(0, sumOf(found, 'held') + missed.held) : this.#waiting();
    return { spent: spent / UNIT, free: free / UNIT, waiting: waiting / UNIT, stop: this.stop, pot: this.pot, unsure: today.unsure };
  }
}
