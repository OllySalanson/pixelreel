// The front door's money (door.mjs): what the service spends in a day on the companies that make reels (the writer,
// the critic, the matcher, the voice), counted as it is spent, against two settings in pounds. The day's safety stop:
// nothing that costs money is begun once what was spent and what reels under way may yet spend would pass it, whoever
// asks and however (the website, the browser button, Claude's connector), with an alarm when three quarters is spent.
// And the free pot: what reels for people without an account may spend in a day; past it, they are asked to make a
// free account first, never turned away. A reel holds the most it could cost before it is begun (hold), then each
// cost of it is counted as it comes (spend), and what it held and did not spend goes back when it ends (end).
// Each day's sums are kept in the database (days/<day>: spent, free), so a restart forgets nothing. Days are UTC.
import { periodOf } from './accounts.mjs';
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
 * The most a reel may cost, in pence, held while it is made: well over what one costs (about 1p, 5p at the dearest,
 * measured 18 Dec 2026), so that reels made at once cannot pass a stop between them. Claude's connector writes its
 * own reels, so only their voice and pictures are paid for, and a kept reel read afresh in another voice only its voice.
 */
export const HOLD = { website: 8, connector: 3, better: 8, read: 2 };

/** How long a reel holds what it might cost, at most, if nobody says it ended. */
const HOLD_MS = 60 * 60_000;

/** While the day's sums cannot be read, they are read again after this long. */
const READ_AGAIN_MS = 30_000;

/** Pence as words: "£1.50", "40p". */
export const moneySaid = (pence) => (pence >= 100 ? `£${(pence / 100).toFixed(2)}` : `${Math.round(pence * 10) / 10}p`);

/**
 * The day's money: `stop` and `pot` in pence (null for none), `db` where each day's sums are kept, `alarm` the share of
 * the stop at which `tell(subject, words)` is told (once a day; it is told when the stop is reached too). The sums are
 * read from `db` once a day, so a restart goes on where the last copy left off. While they cannot be read, what this copy
 * spends is counted from nought against a quarter of the stop and the pot (UNSURE_SHARE, tally.mjs), and they are read
 * again every READ_AGAIN_MS: fail safe, but never every reel stopped. What could not be added in `db` is added later.
 */
export class Money {
  constructor({ stop = null, pot = null, db = null, alarm = 0.75, now = () => Date.now(), log = () => {}, tell = async () => {} } = {}) {
    Object.assign(this, { stop, pot, db, alarm, now, log, tell });
    this.days = new Map();     // the day's sums, once read: { spent, free, alarmed, stopped } in UNITs
    this.holds = new Map();    // each reel under way: { units, spent, free, reel, until }
    this.reels = new Map();    // a reel's id to its hold
  }

  /** Today's sums, read from the database the first time, and again every READ_AGAIN_MS while they cannot be (`unsure`). */
  async #today() {
    const day = periodOf(this.now());
    if (!this.days.has(day)) {
      this.days.clear();
      this.days.set(day, { day, spent: 0, free: 0, alarmed: false, stopped: false, unsure: true, again: 0, unwritten: { spent: 0, free: 0 }, reading: null });
    }
    const today = this.days.get(day);
    if (today.unsure && this.now() >= today.again) {
      today.reading ??= this.#read(today).finally(() => { today.reading = null; });
      await today.reading;
    }
    return today;
  }

  async #read(today) {
    let found;
    try {
      found = this.db ? await this.db.get(`days/${today.day}`) : null;
    } catch (err) {
      if (!today.again) this.log(`money: the day's sums could not be read, so a quarter of the stop and the pot is allowed until they are: ${err.message}`);
      today.again = this.now() + READ_AGAIN_MS;
      return;
    }
    // what was spent while they could not be read, and could not be added there, is in them now
    const { spent, free } = today.unwritten;
    Object.assign(today, {
      spent: (Number(found?.data.spent) || 0) + spent, free: (Number(found?.data.free) || 0) + free,
      alarmed: today.alarmed || Number(found?.data.alarmed) > 0, stopped: today.stopped || Number(found?.data.stopped) > 0, unsure: false, unwritten: { spent: 0, free: 0 }
    });
    if (today.again) this.log('money: the day\'s sums are read again');
    if (spent) this.#add(today, { spent, free });
  }

  /** Adds `sums` to the day's in the database; what cannot be is kept, and added with the next. */
  #add(today, sums) {
    if (!this.db) return;
    this.db.add(`days/${today.day}`, sums).catch((err) => {
      today.unwritten.spent += sums.spent ?? 0;
      today.unwritten.free += sums.free ?? 0;
      this.log(`money: what was spent could not be counted in the database, and is added later: ${err.message}`);
    });
  }

  /** `most` (pence, or null for none) as it stands today: a quarter of it while the day's sums are unread. */
  #most(most, today) {
    return most === null ? null : units(today.unsure ? most * UNSURE_SHARE : most);
  }

  /** What reels under way may yet spend, in UNITs, all of them or only those for people without an account. */
  #waiting(free = false) {
    const at = this.now();
    let sum = 0;
    for (const [ticket, hold] of this.holds) {
      if (hold.until < at) { this.#drop(ticket); continue; }
      if (!free || hold.free) sum += Math.max(0, hold.units - hold.spent);
    }
    return sum;
  }

  #drop(ticket) {
    const hold = this.holds.get(ticket);
    if (!hold) return;
    this.holds.delete(ticket);
    if (hold.reel) this.reels.delete(hold.reel);
  }

  /**
   * Holds `pence` (the most a reel could cost) for a reel about to be begun: { ticket }, or { refused } with 'stop'
   * (the day's safety stop would be passed) or 'pot' (`free`, and the free pot would be).
   */
  async hold(pence, { free = false } = {}) {
    const today = await this.#today(), want = units(pence), stop = this.#most(this.stop, today), pot = this.#most(this.pot, today);
    if (stop !== null && today.spent + this.#waiting() + want > stop) {
      if (!today.unsure) this.#stopped(today);   // a quarter of it reached, while unread, is not the day's stop
      return { refused: 'stop' };
    }
    if (free && pot !== null && today.free + this.#waiting(true) + want > pot) return { refused: 'pot' };
    const ticket = Symbol('hold');
    this.holds.set(ticket, { units: want, spent: 0, free, reel: null, until: this.now() + HOLD_MS });
    return { ticket };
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
    this.#drop(typeof ticketOrReel === 'symbol' ? ticketOrReel : this.reels.get(ticketOrReel));
  }

  /** Counts `cents` (US cents) spent, for reel `reel` if it is known: against its hold, and the free pot if it is a free one. */
  async spend(cents, { reel = null } = {}) {
    if (!(cents > 0)) return;
    const today = await this.#today(), u = units(penceOf(cents));
    const hold = this.holds.get(this.reels.get(reel));
    if (hold) hold.spent += u;
    today.spent += u;
    if (hold?.free) today.free += u;
    const sums = hold?.free ? { spent: u, free: u } : { spent: u };
    if (!today.unsure && today.unwritten.spent) {   // added now with what could not be before; while unsure, the read adds them
      sums.spent += today.unwritten.spent;
      sums.free = (sums.free ?? 0) + today.unwritten.free;
      today.unwritten = { spent: 0, free: 0 };
    }
    this.#add(today, sums);
    if (this.stop !== null && !today.unsure && !today.alarmed && today.spent >= units(this.stop * this.alarm)) {
      today.alarmed = true;
      this.db?.add(`days/${today.day}`, { alarmed: 1 }).catch(() => {});
      const words = `${moneySaid(today.spent / UNIT)} of the day's ${moneySaid(this.stop)} safety stop is spent (${today.day}, UTC). New reels stop once the rest is.`;
      this.log(`money: ALARM: ${words}`);
      this.tell('Pixel Reel: three quarters of the day\'s money is spent', words).catch((err) => this.log(`money: the alarm could not be sent: ${err.message}`));
    }
  }

  /** Says once a day that the stop was reached. */
  #stopped(today) {
    if (today.stopped) return;
    today.stopped = true;
    this.db?.add(`days/${today.day}`, { stopped: 1 }).catch(() => {});
    const words = `The day's ${moneySaid(this.stop)} safety stop is reached (${today.day}, UTC): ${moneySaid(today.spent / UNIT)} spent, the rest held by reels being made. No new reel is begun until tomorrow; reels kept ready are still given.`;
    this.log(`money: STOP: ${words}`);
    this.tell('Pixel Reel: the day\'s safety stop is reached', words).catch((err) => this.log(`money: the stop could not be told: ${err.message}`));
  }

  /** The day so far, in pence: { spent, free, waiting, stop, pot, unsure }, for the log and the attack test. */
  async sums() {
    const today = await this.#today();
    return { spent: today.spent / UNIT, free: today.free / UNIT, waiting: this.#waiting() / UNIT, stop: this.stop, pot: this.pot, unsure: today.unsure };
  }
}
