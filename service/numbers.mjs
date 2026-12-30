// The owner's numbers, at the top of their page (owner.mjs): who came, what they made, who joined and pays, what came in and what
// the reels cost, where people stopped on the way, and whether a reel somebody sends brings anybody, for today, 7 days or 30. Each is
// taken from the one place that already has it (the day book, the accounts, the day's money), and only what nothing else had is counted
// here, in the front door's database under numbers/<day>: people who came, pressed Make it and watched what they made, reels sent and who
// opened them, what was paid, and what failed; under links/<day>, who came by each link with a name, and who of them paid; and under
// watched/<day>, how far into reels people watched, and which were sent and made again, by topic, length and voice, never which reel; and
// under pages/<day>, how long people waited for a reel, and what went wrong on a page.
//
// Nobody is counted twice, and nothing says who anybody is. A device keeps the last day it did each thing (site/js/came.js), and says
// only how many days ago that was (`gap`): in the days from A to B it is counted on the first of them it came, which is the one day whose
// gap reaches back past A. So a day keeps how many came by each gap, and any number of days up to GAP_MOST can be added up.
//
// Only people: a page opened is counted apart (`opened`) from one where somebody moved, scrolled, pressed or stayed ten seconds
// (`came`). Google Analytics had 162 "people" in 28 days, 124 of them from the United States for 3 seconds each (24 Dec 2026).
import { AGAIN, MAILS_A_DAY, weekOf } from './accounts.mjs';
import { entriesFor, isOurs, TOPICS, topicsOf } from './daybook.mjs';
import { Rounds } from './db.mjs';
import { asItIs } from './keep-awake.mjs';
import { POUND_PER_DOLLAR } from './money.mjs';
import { languageName, NARRATORS } from './reels.mjs';

const DAY = 24 * 3600_000;

/** How many days the page can show, and a gap as long as this or longer, or a device that never came before. */
export const GAP_MOST = 30;

/** Of how many weeks of new accounts the page says whether they came back. */
const WEEKS = 8;

/** The one question somebody is asked once they have stopped paying (member.mjs), which nothing waits on: five answers to press, by the word each is counted as. */
export const WHY = { dear: 'It costs too much', done: 'I have what I needed', poor: 'The reels are not good enough', broke: 'Something did not work', other: 'Another reason' };
/** How many months the page shows the money of. */
const MONTHS = 6;

/** What a device tells of (site/js/came.js), in the order somebody does them; that they opened a reel somebody sent them (`guest`); that they saw the prices, chose a plan, went to
 * Stripe's page to pay and came back without paying; that they have no free reel left (`used`); that they pressed a question as the front page's film ended (`next`), or the one ready in its box on a phone (`idea`); and that they played one of the site's own reels (`ours`): each at most once a day, with how long since the last. */
export const STEPS = ['opened', 'came', 'ours', 'idea', 'next', 'pressed', 'watched', 'guest', 'prices', 'plan', 'stripe', 'unpaid', 'used'];
/** And what it tells of once: a reel sent, for each reel; of somebody whom a reel brought, that they made one of their own; and of somebody whose free reels were used up, what they did after. Each by what it is counted as. */
export const ONCE = { sent: 'reel_sent', made: 'reel_made', then_back: 'then_back', then_prices: 'then_prices', then_joined: 'then_joined', then_paid: 'then_paid' };
/** The kinds of email the site sends, by the word each is counted as (letters.mjs), and what may become of one: sent, here (it arrived), back (it did not), spam (marked so), used (its button pressed, or its number typed). */
export const LETTERS = { signin: 'To sign in', welcome: 'Welcome', used: 'No reels left', money: 'About money', news: 'Something new' };
const BECAME = ['sent', 'here', 'back', 'spam', 'used'];

/** What people did with a reel (site/js/came.js), in the order they do it: played it, watched a quarter of it, half, three quarters, and to its end; and sent it, and had it made again. */
const DID = ['played', 'quarter', 'half', 'three', 'ended', 'sent', 'again'];
/** What each of those is counted by, and the words it may be: what the reel is about, how long it is, and who reads it. */
export const REELS_BY = {
  topic: Object.fromEntries(TOPICS.map((topic) => [topic, topic === 'other' ? 'something else' : topic])),
  length: { short: 'Under 45 seconds', usual: '45 to 75 seconds', long: 'Over 75 seconds' },
  voice: Object.fromEntries(['peter', ...Object.keys(NARRATORS)].map((name) => [name, languageName(name)]))
};
const did = (by, word, what) => `${by}_${word.replaceAll(' ', '_')}_${what}`;

/** What somebody was on, as the page says it: a tablet is as a phone is. */
const ON = { phone: 'Phone or tablet', computer: 'Computer' };
/** How long somebody waited for a reel, in seconds, as it is counted: to the second for a minute, then to five, and over five minutes as one. */
const WAITED_MOST = 305;
const waitOf = (secs) => (secs <= 60 ? Math.max(1, secs) : Math.min(WAITED_MOST, Math.ceil(secs / 5) * 5));
/** What went wrong (site/js/came.js): the page, the script and its line, "front__notes_1229". And how many different ones are counted in a day, as anybody can write one. */
const WRONG = /^([a-z0-9_]{1,24}?)__([a-z0-9_]{1,30})_(\d{1,5})$/;
export const WRONG_DAY = 60;
/** The page somebody came in on, in one word (pageOf, site/js/came.js), and how many different ones are counted in a day, for the same reason. */
const PAGE = /^[a-z0-9_]{1,40}$/;
export const PAGES_DAY = 150;

/** The name of a link (linkOf, site/js/came.js), and how many of them are counted in a day: a brake, as anybody can write one. */
const LINK = /^[a-z0-9][a-z0-9_]{0,39}$/;
export const LINKS_DAY = 60;

/** Where somebody new was before they came, as site/js/came.js works it out: the only words it may send, so no address is ever kept. */
export const FROM = {
  google: 'Google', search: 'Another search', facebook: 'Facebook', instagram: 'Instagram', reddit: 'Reddit', x: 'X', linkedin: 'LinkedIn', youtube: 'YouTube', email: 'An email',
  tiktok: 'TikTok', whatsapp: 'WhatsApp', claude: 'Claude', chatgpt: 'ChatGPT', github: 'GitHub', reel: 'A reel somebody sent', site: 'Another website', straight: 'Straight here'
};

/** What can fail for somebody who wanted a reel, in plain words. */
export const FAILED = {
  writing: 'The reel could not be written', voice: 'It could not be read aloud', given: 'What they gave could not be read', full: 'No reels left for anybody', robot: 'The robot check said no', busy: 'Too many at once'
};

/** A robot that says it is one. */
const ROBOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|curl|python|wget/i;

/** How many things a connection may tell of in an hour, and everybody in a day: a brake, as each is a write. Past them they are not counted. One person making a reel and watching it tells of about ten, so at 60 a class of 30 came, and none of them was seen to make anything (25 Dec 2026). */
export const TOLD_HOUR = 600, TOLD_DAY = 20_000;

/** What brought somebody, of what their device told ({ from, sent, link }): only the words this knows, and the name of a link only as linkOf writes one. */
export function broughtBy({ from, sent, link } = {}) {
  const known = Object.hasOwn(FROM, from), named = typeof link === 'string' && LINK.test(link);
  return { ...(known ? { from } : {}), ...(known && sent === true ? { sent } : {}), ...(named ? { link } : {}) };
}

/** Whether what a page says was done with a reel, { did, topic, length, voice }, is all in words this knows, each once. */
const isOfReel = ({ did: list, ...of }) => Array.isArray(list) && list.length > 0 && list.length <= DID.length && new Set(list).size === list.length && list.every((what) => DID.includes(what))
  && Object.entries(REELS_BY).every(([by, words]) => typeof of[by] === 'string' && Object.hasOwn(words, of[by]));

/** Whether what a device tells (Numbers.came) is something to count. `by` is what brought them (broughtBy). */
function isTold({ step, gap, why, mail, on, secs, what, ...given }, by) {
  switch (step) {
    case 'joined': return Boolean(by.from || by.link);
    case 'link': return Boolean(by.link);
    case 'why': return Object.hasOwn(WHY, why);
    case 'mail': return Object.hasOwn(LETTERS, mail);
    case 'reel': return isOfReel(given);
    case 'waited': return Object.hasOwn(ON, on) && Number.isInteger(secs) && secs >= 0;
    case 'broke': return Object.hasOwn(ON, on) && WRONG.test(what ?? '');
    default: return Object.hasOwn(ONCE, step) || STEPS.includes(step) && Number.isInteger(gap) && gap >= 1 && gap <= GAP_MOST;
  }
}

const dayAt = (at) => new Date(at).toISOString().slice(0, 10);
const sum = (list) => list.reduce((all, n) => all + n, 0);

/**
 * `db` (db.mjs) is the front door's database, `store` has the day book, and `ours` is the id of the owner's own account, whose joining and
 * paying are nobody's. `during` keeps the service awake while something is written (keep-awake.mjs).
 */
export class Numbers {
  constructor({ db, store, ours = null, during = asItIs, mailsADay = MAILS_A_DAY, now = () => Date.now(), log = () => {} }) {
    Object.assign(this, { db, store, ours, during, mailsADay, now, log });
    this.rounds = new Rounds(async (asks) => {
      const docs = new Map();
      for (const { doc, counts } of asks) {
        const all = docs.get(doc) ?? { day: 0 };   // `day` is only for the days to be found by (having)
        for (const [name, by] of Object.entries(counts)) all[name] = (all[name] ?? 0) + by;
        docs.set(doc, all);
      }
      for (const [doc, counts] of docs) await this.db.add(doc, counts);
      return asks.map(() => null);
    });
    this.told = { day: '', many: 0, links: new Set(), wrong: new Set(), pages: new Set() };
    this.books = new Map();   // a day's reels, once it is over
    this.over = new Map();   // and who came by a link with a name then, and what was watched
  }

  /** Adds `counts` to today's, in `kept`. Nobody waits for it, and it never throws. */
  count(counts, kept = 'numbers') {
    return this.during('a number being counted', this.rounds.ask({ doc: `${kept}/${dayAt(this.now())}`, counts }).catch((err) => this.log(`numbers: something was not counted: ${err.message}`)));
  }

  /** What was told today, and by which links, begun afresh each day. */
  #newDay() {
    const day = dayAt(this.now());
    if (this.told.day !== day) this.told = { day, many: 0, links: new Set(), wrong: new Set(), pages: new Set() };
  }

  /**
   * What a device tells (POST /came): { step, gap, from, sent }, and of somebody who came the `page` they did so on and what they were `on`; `sent` where a reel somebody sent them is what brought them; { step } alone (ONCE);
   * { step: 'link', link }, that they came by the link of that name; or { step: 'reel', did, topic, length, voice }, what they `did` (DID) with a reel for the first time, and three words of it;
   * { step: 'waited', on, secs }, how long they waited for a reel to play, on a phone or a computer (ON); or { step: 'broke', on, what }, what went wrong there (WRONG).
   * `caller` is counted by `limit` (a RateLimit), and `agent` is what its browser calls itself. True if it was something to count, or was
   * { step: 'joined', from, sent, link }, which is for their account to keep (Owner.handle). Nothing of it but the counts is kept here.
   */
  came(given, { caller = 'nobody', agent = '', limit = null } = {}) {
    const { step, gap, why, mail, on, secs, what } = given ?? {}, { from, sent, link } = broughtBy(given ?? {});
    if (!isTold(given ?? {}, { from, link })) return false;
    this.#newDay();
    if (++this.told.many > TOLD_DAY || limit?.hit(caller, { daily: false })) return false;
    if (step !== 'opened' && ROBOT.test(agent)) return false;
    if (step === 'joined') return true;
    if (step === 'why') { this.count({ [`why_${why}`]: 1 }); return true; }
    if (step === 'mail') { this.mailed(mail, 'used'); return true; }
    if (step === 'reel') {
      this.count(Object.fromEntries(given.did.flatMap((what) => [[`all_${what}`, 1], ...Object.keys(REELS_BY).map((by) => [did(by, given[by], what), 1])])), 'watched');
      return true;
    }
    if (step === 'waited') { this.count({ [`wait_${on}_${waitOf(secs)}`]: 1 }, 'pages'); return true; }
    if (step === 'broke') {
      if (!this.told.wrong.has(what) && this.told.wrong.size >= WRONG_DAY) return false;
      this.told.wrong.add(what);
      this.count({ [`broke_${on}_${what}`]: 1 }, 'pages');
      return true;
    }
    if (step === 'link') {
      if (!this.told.links.has(link) && this.told.links.size >= LINKS_DAY) return false;
      this.told.links.add(link);
      this.count({ [`came_${link}`]: 1 }, 'links');
      return true;
    }
    if (Object.hasOwn(ONCE, step)) { this.count({ [ONCE[step]]: 1 }); return true; }
    const fresh = step === 'came' && gap === GAP_MOST;
    if (step === 'came') this.#cameIn(given);
    this.count({ [`${step}${gap}`]: 1, ...(fresh && from ? { [`from_${from}`]: 1 } : {}), ...(fresh && sent ? { reel_new: 1 } : {}) });
    return true;
  }

  /** Somebody who came did so on `page`, on a phone or a computer (`on`): once for each they are counted. The page they moved, pressed or stayed on, which is the one they were on when they turned out to be a person. */
  #cameIn({ on, page }) {
    if (!Object.hasOwn(ON, on) || !PAGE.test(page ?? '') || (!this.told.pages.has(page) && this.told.pages.size >= PAGES_DAY)) return;
    this.told.pages.add(page);
    this.count({ [`in_${on}_${page}`]: 1 }, 'pages');
  }

  /** The owner made a link of this name (linkFor, site/js/came.js), so it has a line before anybody comes by it. Null for no name of a link. */
  made(link) {
    if (!LINK.test(link ?? '')) return null;
    this.#newDay();
    this.told.links.add(link);
    return this.count({ [`came_${link}`]: 0 }, 'links');
  }

  /** Somebody made a reel with their account, `paid` by the month or free, `gap` days after their last such one (Accounts.reeled). */
  reeled(gap, paid = false) {
    const kind = paid ? 'payer' : 'free';
    return this.count({ [`${kind}_reels`]: 1, ...(gap > 0 ? { [`${kind}${Math.min(gap, GAP_MOST)}`]: 1 } : {}) });
  }

  /** `why` (FAILED) kept somebody from a reel. */
  failed(why) {
    return Object.hasOwn(FAILED, why) ? this.count({ [`failed_${why}`]: 1 }) : null;
  }

  /** Somebody but the owner paid `amount`, in the smallest coin of `currency`: for the `first` time, or for another month. `account` is theirs, with what brought them ({ from, sent, link }: Accounts.cameBy). */
  paid(amount, currency, first = false, { from, sent, link } = {}) {
    const pence = Math.round(currency === 'usd' ? amount * POUND_PER_DOLLAR : amount);
    if (!(pence > 0)) return null;
    if (first && link) this.count({ [`paid_${link}`]: 1 }, 'links');
    return this.count({ payments: 1, pence, ...(first ? { buyers: 1, ...(sent ? { reel_paid: 1 } : {}), ...(from ? { [`paid_${from}`]: 1 } : {}) } : {}) });
  }

  /** What `became` (BECAME) of an email of `kind` (LETTERS) to somebody but the owner. */
  mailed(kind, became) {
    return Object.hasOwn(LETTERS, kind) && BECAME.includes(became) ? this.count({ [`mail_${kind}_${became}`]: 1 }) : null;
  }

  /** What somebody else became of paying: `stopped`, `ended` as their card never paid, `failed`, a card that did not pay, or `kept`, having stopped and started again. */
  plan(which) {
    return ['stopped', 'ended', 'failed', 'kept'].includes(which) ? this.count({ [`plan_${which}`]: 1 }) : null;
  }

  /** What was counted on `day` in `kept`: links, who came by each link with a name, and paid ({ came_<name>, paid_<name> }), watched (`did`), or pages (`wait_...`, `broke_...`). A day that is over is read once. */
  async #counts(kept, day) {
    const doc = `${kept}/${day}`;
    if (this.over.has(doc)) return this.over.get(doc);
    const counted = (await this.db.get(doc))?.data ?? {};
    if (day < dayAt(this.now() - 3600_000)) this.over.set(doc, counted);
    return counted;
  }

  /** The reels of `day`, but the site's own: { reels, topics, places }, and of everybody's, how many were `written`, which is what cost (a kept copy costs nothing). A day that is over never changes, so it is read once and kept. */
  async #book(day) {
    const over = day < dayAt(this.now() - 3600_000);   // an hour, for a reel begun as it ended
    if (this.books.has(day)) return this.books.get(day);
    const doc = `numbers/reels-${day}`, kept = over ? (await this.db.get(doc))?.data : null;
    if (kept && 'written' in kept) { this.books.set(day, kept); return kept; }   // one kept before what was written was counted is read again, once
    const everybodys = await entriesFor(this.store, day), entries = everybodys.filter((entry) => !isOurs(entry)), places = {};
    for (const { place } of entries) if (place && place !== 'unknown') places[place.slice(0, 2)] = (places[place.slice(0, 2)] ?? 0) + 1;
    const book = { reels: entries.length, written: everybodys.filter(({ how }) => how !== 'a kept copy').length, topics: Object.fromEntries(topicsOf(entries).map(({ topic, reels }) => [topic, reels])), places };
    if (!over) return book;
    const whole = { ...book, ...kept };   // what was kept of it stays as it is: a file that could not be read just now is left out without a word
    this.books.set(day, whole);
    await (kept ? this.db.put(doc, whole) : this.db.create(doc, whole)).catch(() => {});
    return whole;
  }

  /** The reels of each of `days`, five days at a time, as each reel is a file of its own to read, and how many of the days could not be read. */
  async #books(days) {
    const books = [];
    let unread = 0;
    for (let i = 0; i < days.length; i += 5) {
      books.push(...await Promise.all(days.slice(i, i + 5).map((day) => this.#book(day).catch((err) => {
        this.log(`numbers: the reels of ${day} could not be read: ${err.message}`);
        unread++;
        return { reels: 0, written: 0, topics: {}, places: {} };
      }))));
    }
    return { books, unread };
  }

  /** What is known of each of the last 30 days, the oldest first: { days, since, each, counted, mails, accounts, unread }. */
  async #days() {
    const now = this.now(), days = Array.from({ length: GAP_MOST }, (nothing, i) => dayAt(now - (GAP_MOST - 1 - i) * DAY));
    const [counted, spent, mails, accounts, { books, unread }, linked, watched, pages] = await Promise.all([
      this.db.having('numbers', 'day', null).then((all) => new Map(all.map(({ id, data }) => [id, data]))),
      this.db.having('days', 'spent').then((all) => new Map(all.map(({ id, data }) => [id, data.spent / 100]))),
      this.db.having('days', 'mails').then((all) => new Map(all.map(({ id, data }) => [id, data.mails]))),
      this.db.having('accounts', 'joined', ['to', 'closed', 'pay', 'from', 'sent', 'link', 'again', 'uncounted']).then((all) => all.filter(({ id, data }) => id !== this.ours && !data.to && !data.closed)),
      this.#books(days),
      ...['links', 'watched', 'pages'].map((kept) => Promise.all(days.map((day) => this.#counts(kept, day))))
    ]);
    const joined = new Map(days.map((day) => [day, []]));
    for (const { data } of accounts) joined.get(data.joined)?.push(data);
    const each = days.map((day, i) => ({ day, ...books[i], counted: counted.get(day) ?? {}, linked: linked[i], played: watched[i], pages: pages[i], accounts: joined.get(day), spent: spent.get(day) ?? 0 }));
    return { days, since: [...counted.keys()].sort()[0] ?? null, each, counted, mails, accounts, unread };
  }

  /**
   * Each of the last 30 days by itself, for a maintainer to work from (scripts/numbers.mjs): { since, unread, days }, each { day, counts, pence, links, pages }, `links` what
   * each link with a name brought, and `pages` how many came in on each page, { page: { phone, computer } }. Everybody is counted once a day, so days added up are not people. Before `since` nobody was counted, so a day before it does not say.
   */
  async daily() {
    const { each, since, counted, unread } = await this.#days();
    // counted from the day somebody first did (`next` on 29 Dec 2026, `ours` on the 30th, then `idea`): a day before that does not say
    const firsts = Object.fromEntries(['next', 'ours', 'idea'].map((step) => [step, [...counted].filter(([, one]) => Object.keys(one).some((name) => new RegExp(`^${step}\\d`).test(name))).map(([day]) => day).sort()[0]]));
    return {
      since, unread, days: each.map((one) => {
        const known = since && one.day >= since, of = (step) => stepped([one], step), all = (name) => one.counted[name] ?? 0, by = {}, pages = {}, later = (step) => (firsts[step] && one.day >= firsts[step] ? { [step]: of(step) } : {});
        const brought = (link, what, many) => { (by[link] ??= { came: 0, joined: 0, paid: 0 })[what] += many; };
        for (const [name, many] of Object.entries(one.linked)) { const [, what, link] = /^(came|paid)_(.+)$/.exec(name) ?? []; if (what) brought(link, what, many); }
        for (const { link } of one.accounts) if (link) brought(link, 'joined', 1);
        for (const [name, many] of Object.entries(one.pages)) { const [, on, page] = /^in_(phone|computer)_(.+)$/.exec(name) ?? []; if (page) (pages[page] ??= { phone: 0, computer: 0 })[on] += many; }
        return {
          day: one.day, counts: { ...(known ? { came: of('came'), ...later('ours'), ...later('idea'), ...later('next'), pressed: of('pressed') } : {}), reels: one.reels, ...(known ? { watched: of('watched'), sent: all('reel_sent') } : {}), joined: one.accounts.length, ...(known ? { prices: of('prices'), paid: all('buyers') } : {}) },
          pence: all('pence'), links: by, pages
        };
      })
    };
  }

  /**
   * The last whole week, its Monday to its Sunday, and the one before it, each added up as the page does (rangeOf): { from, to, earlier, since, unread, paying, last, before },
   * `earlier` the Monday that the one before it began on. For what is told on a Monday (weekSays, week.mjs).
   */
  async week() {
    const { each, since, accounts, unread } = await this.#days(), monday = Date.parse(weekOf(dayAt(this.now())));
    const [earlier, from, then] = [2, 1, 0].map((back) => dayAt(monday - back * 7 * DAY)), week = (first, after) => rangeOf(each.filter(({ day }) => day >= first && day < after));
    return { from, to: dayAt(monday - DAY), earlier, since, unread, paying: payingOf(accounts), last: week(from, then), before: week(earlier, from) };
  }

  /**
   * What the page shows: { days, since, unread, accounts, paying, ranges, lines }: `days` the last 30, the oldest first, `since` the first day people were
   * counted, `mails` how many emails went and came on each day, of the `most` there may be, `months`, `worth` and `why` how the money lasts (lasting), `weeks` whether those who joined in each of the last weeks came back (again), `each` the reels of 30 days by whoever made them, free and paying, `unread` how many days' reels could not be read just now, how many accounts there are and how many pay now, `ranges` each number for 1, 7 and 30 days (rangeOf), and `lines` some of them for each day.
   */
  async show() {
    const { days, since, each, counted, mails, accounts, unread } = await this.#days(), now = this.now(), paying = payingOf(accounts);
    return {
      days, since, unread, accounts: accounts.length, paying,
      ...lasting(counted),
      mails: { most: this.mailsADay, days: days.map((day) => mails.get(day) ?? 0) },
      weeks: again(accounts.map(({ data }) => data), counted, dayAt(now)),
      each: Object.fromEntries(['free', 'payer'].map((kind) => [kind, { people: stepped(each, kind), reels: sum(each.map((one) => one.counted[`${kind}_reels`] ?? 0)) }])),
      ranges: Object.fromEntries([1, 7, GAP_MOST].map((many) => [many, rangeOf(each.slice(-many))])),
      lines: {
        came: each.map((one) => stepped([one], 'came')), reels: each.map((one) => one.reels), joined: each.map((one) => one.accounts.length),
        taken: each.map((one) => one.counted.pence ?? 0), spent: each.map((one) => Math.round(one.spent))
      }
    };
  }
}

/** How many of `accounts` pay now: one whose card did not pay is still asked for a while. */
const payingOf = (accounts) => accounts.filter(({ data }) => ['on', 'late'].includes(data.pay?.state)).length;

/** How many stopped paying, in days of which `of(name)` says how many of each were counted: but for those who started again. */
const stoppedOf = (of) => Math.max(0, of('plan_stopped') + of('plan_ended') - of('plan_kept'));

/** How many devices did `step` in `days`, each once: on each day, those whose time before was earlier than the first of them. `days` begin at `first`. */
function stepped(days, step) {
  return sum(days.map(({ counted }, i) => sum(Array.from({ length: GAP_MOST }, (nothing, n) => (n + 1 > i ? counted[`${step}${n + 1}`] ?? 0 : 0)))));
}

/**
 * Of the accounts made in each of the last WEEKS, the latest first, how many made a reel again in the weeks AGAIN after: { week, joined, after }, `week` its Monday, and
 * each of `after` a number, 'later' while that is not over for whoever joined on its Sunday, or 'unknown' where it began before reels were counted so (`counted`, each day's counts by its day).
 */
function again(accounts, counted, today) {
  const from = [...counted].filter(([, one]) => one.free_reels || one.payer_reels).map(([day]) => day).sort()[0], later = (week, many) => dayAt(Date.parse(week) + many * 7 * DAY);
  return Array.from({ length: WEEKS }, (nothing, i) => later(weekOf(today), -i)).map((week) => {
    const those = accounts.filter((one) => !one.uncounted && weekOf(one.joined) === week);
    return { week, joined: those.length, after: AGAIN.map((many) => (later(week, many + 2) > today ? 'later' : !from || later(week, many) < from ? 'unknown' : those.filter((one) => one.again?.includes(many)).length)) };
  }).filter(({ joined }) => joined);
}

/**
 * How the money lasts, of all that was ever counted: `months`, each of the last MONTHS there is anything of, the latest first, with what came in, who was new,
 * who stopped (but for those who started again) and whose card did not pay; `worth`, what all who ever paid have paid: { people, payments, taken }; and `why`, what
 * those who stopped said (WHY), the most said first.
 */
function lasting(counted) {
  const of = (days, name) => sum(days.map((one) => one[name] ?? 0)), all = [...counted.values()], by = {};
  for (const [day, one] of counted) (by[day.slice(0, 7)] ??= []).push(one);
  const months = Object.entries(by).map(([month, days]) => ({
    month, taken: of(days, 'pence'), fresh: of(days, 'buyers'), stopped: stoppedOf((name) => of(days, name)), failed: of(days, 'plan_failed')
  })).filter(({ taken, fresh, stopped, failed }) => taken || fresh || stopped || failed).sort((a, b) => b.month.localeCompare(a.month)).slice(0, MONTHS);
  return { months, worth: { people: of(all, 'buyers'), payments: of(all, 'payments'), taken: of(all, 'pence') }, why: top(Object.fromEntries(Object.keys(WHY).map((why) => [why, of(all, `why_${why}`)])), WHY) };
}

/** The most of `of` ({ name: many }), in the words `names` has for them (or their own), at most `most` of them. */
const top = (of, names = null, most = 5) => Object.entries(of).filter(([, many]) => many > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, most).map(([name, many]) => ({ name: names?.[name] ?? name, many }));

const NOT_KNOWN = 'not_known';

/** What `came` ({ word: many }), the words of those who `joined`, and `paid` ({ word: many }) say of each word, by its name: the most who paid first, then who joined, then who came, and last any in `came` whom nobody came by (`made`). */
function ranked(came, joined, paid, names = null, most = 10) {
  const of = (word) => ({ name: names?.[word] ?? word.replaceAll('_', ' '), came: came[word] ?? 0, joined: joined.filter((one) => one === word).length, paid: paid[word] ?? 0 });
  return [...new Set([...Object.keys(came), ...joined, ...Object.keys(paid).filter((word) => paid[word] > 0)])].map(of)
    .sort((a, b) => b.paid - a.paid || b.joined - a.joined || b.came - a.came || a.name.localeCompare(b.name)).slice(0, most);
}

/** What people did with reels in `days`: { all, topic, length, voice }, `all` how many of each DID, and of each of the others the most played first (of lengths, the shortest), { name, played, ended, sent, again }. */
function reelsOf(days) {
  const many = (name) => sum(days.map(({ played }) => played[name] ?? 0)), of = (says, names) => Object.fromEntries(names.map((what) => [what, many(says(what))]));
  return {
    all: of((what) => `all_${what}`, DID),
    ...Object.fromEntries(Object.entries(REELS_BY).map(([by, words]) => [by, Object.entries(words)
      .map(([word, name]) => ({ name, ...of((what) => did(by, word, what), ['played', 'ended', 'sent', 'again']) }))
      .filter(({ name, ...one }) => name && sum(Object.values(one))).sort((a, b) => by === 'length' ? 0 : b.played - a.played || b.ended - a.ended || a.name.localeCompare(b.name)).slice(0, 10)]))
  };
}

/** How long the wait was that `share` of `waits` ({ seconds: many }) were no longer than. */
function waitAt(waits, share) {
  const all = Object.entries(waits).map(([secs, many]) => [Number(secs), many]).sort(([a], [b]) => a - b), last = share * sum(all.map(([, many]) => many));
  let so = 0;
  return all.find(([, many]) => (so += many) >= last)?.[0] ?? 0;
}

/** Of days' pages, by `named` (rangeOf): `waits`, { all, phone, computer }, each { many, middle, slow, longest }, how many waited for a reel, what half waited no longer than, what nine in ten did, and the longest, in seconds; and `wrong`, what went wrong, the most first, { name, phone, computer }. */
function pagesOf(named) {
  const [waits, broke] = ['wait', 'broke'].map((kind) => Object.fromEntries(Object.keys(ON).map((on) => [on, named(`${kind}_${on}`, 'pages')]))), all = {}, of = (them) => ({ many: sum(Object.values(them)), middle: waitAt(them, 0.5), slow: waitAt(them, 0.9), longest: waitAt(them, 1) });
  for (const one of Object.values(waits)) for (const [secs, many] of Object.entries(one)) all[secs] = (all[secs] ?? 0) + many;
  return {
    waits: { all: of(all), ...Object.fromEntries(Object.entries(waits).map(([on, them]) => [on, of(them)])) },
    wrong: [...new Set(Object.values(broke).flatMap(Object.keys))].map((what) => {
      const [, page, script, line] = WRONG.exec(what), name = { front: 'The front page', reel: 'A reel\'s page' }[page] ?? `/${page.replaceAll('_', '-')}`;
      return { name: `${name}: ${script.replaceAll('_', '-')}.js, line ${line}`, phone: broke.phone[what] ?? 0, computer: broke.computer[what] ?? 0 };
    }).sort((a, b) => b.phone + b.computer - a.phone - a.computer || a.name.localeCompare(b.name)).slice(0, 10)
  };
}

/** `days`, one after another (#days), added up. */
function rangeOf(days) {
  const accounts = days.flatMap((one) => one.accounts), named = (kind, where = 'counted') => {
    const all = {};
    for (const { [where]: counted } of days) for (const [name, n] of Object.entries(counted)) if (name.startsWith(`${kind}_`)) all[name.slice(kind.length + 1)] = (all[name.slice(kind.length + 1)] ?? 0) + n;
    return all;
  };
  const added = (what) => days.reduce((all, one) => { for (const [name, n] of Object.entries(one[what])) all[name] = (all[name] ?? 0) + n; return all; }, {});
  const came = stepped(days, 'came'), taken = sum(days.map(({ counted }) => counted.pence ?? 0)), spent = Math.round(sum(days.map((one) => one.spent)));
  const { unknown, other, ...topics } = added('topics'), all = (name) => sum(days.map(({ counted }) => counted[name] ?? 0));
  return {
    came, robots: Math.max(0, stepped(days, 'opened') - came), pressed: stepped(days, 'pressed'), watched: stepped(days, 'watched'),
    // how far those got who can be counted as they come: with everybody's accounts in it, Europe's too, more joined than had watched (25 Dec 2026)
    far: { joined: accounts.filter(({ from }) => from).length, paid: sum(Object.values(named('paid'))) + all('payers_back_known') },
    reels: sum(days.map(({ reels }) => reels)), written: sum(days.map(({ written }) => written)), joined: accounts.length, payments: all('payments'), buyers: all('buyers'), returned: all('payers_back'), plans: { stopped: stoppedOf(all), failed: all('plan_failed') },
    taken, spent, left: taken - spent,
    // reels sent, who opened one, and what those of them who were never here before did
    sent: { sent: all('reel_sent'), opened: stepped(days, 'guest'), fresh: all('reel_new'), made: all('reel_made'), joined: accounts.filter(({ sent }) => sent).length, paid: all('reel_paid') },
    // how far people got in the shop, and what those did who had no free reel left
    shop: { prices: stepped(days, 'prices'), plan: stepped(days, 'plan'), stripe: stepped(days, 'stripe'), paid: all('buyers') + all('payers_back'), unpaid: stepped(days, 'unpaid') },
    used: { used: stepped(days, 'used'), back: all('then_back'), prices: all('then_prices'), joined: all('then_joined'), paid: all('then_paid') },
    // each place people came from, and each link with a name: who came, and who of them made an account, and paid. An account that no word is kept with is not known
    ways: ranked(named('from'), accounts.map(({ from }) => from ?? NOT_KNOWN), { ...named('paid'), [NOT_KNOWN]: all('buyers') - sum(Object.values(named('paid'))) }, { ...FROM, [NOT_KNOWN]: 'Not known' }),
    // each kind of email sent: how many arrived, came back, were marked as spam, and were used
    letters: Object.entries(LETTERS).map(([kind, name]) => ({ name, ...Object.fromEntries(BECAME.map((became) => [became, all(`mail_${kind}_${became}`)])) })).filter(({ name, ...one }) => name && sum(Object.values(one))),
    reeled: reelsOf(days),
    ...pagesOf(named),
    links: ranked(named('came', 'linked'), accounts.flatMap(({ link }) => link ?? []), named('paid', 'linked'), null, 20),
    topics: top({ ...topics, ...((unknown ?? 0) + (other ?? 0) ? { 'something else': (unknown ?? 0) + (other ?? 0) } : {}) }), from: top(named('from'), FROM), places: top(added('places')), failed: top(named('failed'), FAILED)
  };
}
