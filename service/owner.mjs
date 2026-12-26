// The page of whoever owns the site (/owner): their numbers (numbers.mjs), and the alerts it sends them: a new account, a reel made, a payment, a plan stopped
// or a card refused, a new note, what needs them, and on Mondays their week in six lines (week.mjs). They go to their phone or computer from the site itself (push.mjs), and by
// email too for the kinds they pick. Each kind is told each time, once a day in the evening, or never, and nothing is told in
// their quiet hours. A kind that comes thick and fast gathers itself: past a few in an hour, the rest are one alert an hour on.
//
// An alert says what happened and the number it makes, and of a reel only its topic: never a name, an email address, or anything
// anybody typed. Nothing of the owner's own is told: not the reels they make signed in, nor the check a release makes (isOurs).
//
// Off unless PIXELREEL_OWNER is the owner's address, behind the front door (main.mjs). Only that account opens the page, and
// everybody else is given the page any address that leads nowhere gives. What is told, and to which devices, is in the front
// door's database under owner/: nothing here is about a visitor.
import { accountIdOf, emailOf, MAILS_A_DAY, MAILS_NEAR } from './accounts.mjs';
import { dayOf, entriesFor, isOurs, summaryLines, summaryOf } from './daybook.mjs';
import { Rounds } from './db.mjs';
import { asItIs } from './keep-awake.mjs';
import { RateLimit } from './limits.mjs';
import { broughtBy, Numbers, TOLD_HOUR } from './numbers.mjs';
import { deviceOf, push, pushKeys } from './push.mjs';
import { weekSays } from './week.mjs';
import { hourSays } from '../site/js/given.js';

export const OWNER_PATH = '/owner';
/** Where a page tells that somebody came, for their numbers (site/js/came.js). */
const CAME_PATH = '/came';

const HOUR = 3600_000, count = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;

/**
 * What the owner can be told of, in the order the page has them: its name there, how many are told one by one in an hour before the
 * rest wait and are told together, and `many`, what several are called. The week is no thing that happens: it is told once, on a Monday, or not at all.
 */
export const KINDS = {
  accounts: { name: 'New accounts', few: 20, many: (n) => count(n, 'new account') },
  reels: { name: 'Reels made', few: 5, many: (n) => count(n, 'reel') },
  payments: { name: 'Payments', few: 20, many: (n) => count(n, 'payment') },
  stops: { name: 'Stopped paying, or card refused', few: 20, many: (n) => `${n} stopped or refused` },
  notes: { name: 'New notes', few: 10, many: (n) => count(n, 'new note') },
  trouble: { name: 'Something needs you', few: 10, many: (n) => count(n, 'thing to look at', 'things to look at') },
  week: { name: 'Your week in six lines', weekly: true }
};

/** When kind `kind` may be told: each time, once a day, or never; and the week each Monday or never. */
export const whenOf = (kind) => (KINDS[kind].weekly ? ['each', 'off'] : ['each', 'day', 'off']);

/** The owner's clock, and the hour of the evening that what is told once a day is told. */
const ZONE = 'Europe/London';
export const EVENING = 19;

/** How many of the things that need them, or became of what somebody pays, are said by name in one alert, and the kinds whose are. */
const SAID = 5, NAMED = ['stops', 'trouble'];

/** The kinds that are emailed, whatever they chose, where no phone or computer of theirs took the alert: a card refused as a push service stumbled was told of nowhere (25 Dec 2026). */
const MUST = ['payments', 'stops', 'notes', 'trouble'];

/** How many reels in a row that could not be made, for the same reason (FAILED in numbers.mjs), with none that could between, are told of, and in what words. */
const ROW = 3, ROW_SAYS = { writing: 'could not be written', voice: 'could not be read aloud' };

/** How long after they are told that Claude turned the site away they are told of it again, where it still does. */
const ONCE_MS = 12 * HOUR;

/** How it is until they change it: each time, by email too only for what needs them and for their week, and quiet at night. */
const USUAL = { kinds: Object.fromEntries(Object.keys(KINDS).map((kind) => [kind, { when: 'each', email: ['trouble', 'week'].includes(kind) }])), quiet: { on: true, from: 22, to: 8 } };

/** How many devices are kept: the oldest goes to make room. */
const DEVICES = 10;

/**
 * Google's push service says that a device which said yes a moment ago has gone, for up to 3 seconds, and then takes what is sent to
 * it (measured in Chrome, 24 Dec 2026): one this new is asked again this many times, a second apart, before it is believed.
 */
const NEW_MS = 10 * 60_000, NEW_TRIES = 8;

const local = new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
/** The time `at` by the owner's clock: { day: '2026-12-24', hour, into }, `into` how far into the hour it is, in ms. */
function clock(at) {
  const { year, month, day, hour, minute, second } = Object.fromEntries(local.formatToParts(at).map(({ type, value }) => [type, value]));
  return { day: `${year}-${month}-${day}`, hour: Number(hour), into: (Number(minute) * 60 + Number(second)) * 1000 + (at % 1000) };
}

/** The next time after `at` that the owner's clock says `hour` exactly. */
function next(hour, at) {
  let then = at - clock(at).into + HOUR;
  while (clock(then).hour !== hour) then += HOUR;
  return then;
}

/** When the quiet hours `at` falls in are over, or 0 where it is in none. */
export function quietUntil({ on, from, to }, at) {
  if (!on || from === to) return 0;
  const { hour } = clock(at), quiet = from < to ? hour >= from && hour < to : hour >= from || hour < to;
  return quiet ? next(to, at) : 0;
}

/** The last time at or before `at` that it was the EVENING. */
const lastEvening = (at) => { let then = at - clock(at).into; while (clock(then).hour !== EVENING) then -= HOUR; return then; };

/** `then`, a Monday at about half past nine, at just that by the owner's clock, whichever way the clocks have been changed since the time it was reckoned from. */
const atHalfNine = (then) => then + (9 - clock(then).hour) * HOUR;

/** The last time at or before `at` that it was Monday, half past nine: when their week is told. */
export function lastMonday(at) {
  const { day, hour, into } = clock(at), then = atHalfNine(at - into - (hour - 9.5) * HOUR - (new Date(day).getUTCDay() + 6) % 7 * 24 * HOUR);
  return then > at ? lastMonday(then - 24 * HOUR) : then;
}

const list = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);
const topicsSay = (topics) => Object.entries(topics).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 4).map(([topic, n]) => `${topic} ${n}`).join(', ');
/** Whether a topic says anything (TOPICS, daybook.mjs). */
const tells = (topic) => Boolean(topic) && !['other', 'unknown'].includes(topic);
/** How many of a kind it makes `today`; nothing where that is not to be said (0), as of what is told the morning after. */
const todaySays = (today, from = 1) => (today >= from ? `${today} today.` : '');
/** Where a device at push address `endpoint` is one of. */
const deviceSays = (endpoint) => (/apple/.test(endpoint) ? 'an iPhone, an iPad or a Mac' : /mozilla/.test(endpoint) ? 'Firefox' : 'Chrome, Brave or Edge');

/** What an alert says at `now`, { title, body }, of `parts` ({ kind, n, topics, words, since }) told `how`: each, hour, quiet or day. */
export function alertSays(parts, how, now = Date.now()) {
  const [only] = parts;
  if (parts.length === 1 && only.n === 1 && only.words && how !== 'day') return how === 'quiet' ? { ...only.words, body: `In your quiet hours. ${only.words.body}`.trim() } : only.words;
  const all = list(parts.map(({ kind, n }) => KINDS[kind].many(n))), about = topicsSay(parts.find(({ kind }) => kind === 'reels')?.topics ?? {});
  const more = [...parts.flatMap(({ said }) => said ?? []), about && `Reels about: ${about}.`].filter(Boolean).join(' ');   // what needs them, by name: "2 things to look at" alone said neither, and nothing else did (25 Dec 2026)
  // told an hour after the first of them, but for a service that slept until somebody came
  if (how === 'hour') return { title: `${all} ${now - only.since < 1.2 * HOUR ? 'in the last hour' : `since ${local.format(only.since).slice(-8, -3)}`}`, body: more };
  if (how === 'quiet') return { title: all, body: ['In your quiet hours.', more].filter(Boolean).join(' ') };
  return { title: `Your day: ${all}`, body: more };
}

/** The settings kept, `set`, with whatever they do not say as it usually is. */
function whole(set) {
  const kinds = Object.fromEntries(Object.keys(KINDS).map((kind) => [kind, { ...USUAL.kinds[kind], ...set?.kinds?.[kind] }]));
  return { kinds, quiet: { ...USUAL.quiet, ...set?.quiet }, devices: set?.devices ?? [] };
}

/** `given`, from the page, put over settings `set`: only what is one of the choices. */
function changed(set, given) {
  for (const [kind, how] of Object.entries(given?.kinds ?? {})) {
    if (!Object.hasOwn(KINDS, kind)) continue;
    if (whenOf(kind).includes(how?.when)) set.kinds[kind].when = how.when;
    if (typeof how?.email === 'boolean') set.kinds[kind].email = how.email;
  }
  const { on, from, to } = given?.quiet ?? {}, hour = (h) => Number.isInteger(h) && h >= 0 && h < 24;
  if (typeof on === 'boolean') set.quiet.on = on;
  if (hour(from)) set.quiet.from = from;
  if (hour(to)) set.quiet.to = to;
  return set;
}

/**
 * The owner, by their address (`email`, PIXELREEL_OWNER). `db` (db.mjs) keeps what they choose and what is waiting to be told, and
 * `store` has the day book, whose summary goes with an evening's email. `post` (Post, letters.mjs) emails them, once the front door
 * has made it (Door). `during(what, promise)` keeps the service awake while one is on its way (keep-awake.mjs). `fetch`, `now` and `wait` are for a test.
 */
export class Owner {
  constructor({ email, db, store = null, baseUrl, during = asItIs, fetch = (...asked) => globalThis.fetch(...asked), now = () => Date.now(), wait = (ms) => new Promise((done) => { setTimeout(done, ms); }), tally = null, mailsADay = undefined, log = () => {} }) {
    const { key, to } = emailOf(email);
    Object.assign(this, { id: accountIdOf(key), to, db, store, baseUrl, during, fetch, now, wait, log });
    this.post = null;
    this.numbers = new Numbers({ db, store, ours: this.id, during, mailsADay, now, log });
    this.telling = new RateLimit({ perHour: TOLD_HOUR, perDay: Infinity, tally, name: 'came', now });
    this.rounds = new Rounds((asks) => this.#decide(asks));
    this.next = 0;             // when something next waits to be told: looked for at once as the service starts
    this.timer = null;
    this.notes = new Set();    // the notes seen already
    this.row = {};             // how many reels in a row could not be made (ROW), for each reason, by this copy of the service
    this.rowOver = new Set();  // the reasons that some have got past since such a row was told of
  }

  /** Whether `account` (Door.who) is the owner's. One a company says is theirs, and has not proved, is not. */
  is(account) {
    return account?.id === this.id && !account.unchecked;
  }

  /** Whether request `req` is from the browser of the owner, signed in, by what its cookie says alone. */
  asks(req, door) {
    return door?.sessions.of(req)?.id === this.id;
  }

  /** What they chose, whole. */
  async settings() {
    return whole((await this.db.get('owner/settings'))?.data);
  }

  /** Changes what they chose, by `change(settings)`: the settings then. */
  async #change(change) {
    for (let tries = 0; tries < 6; tries++) {
      const found = await this.db.get('owner/settings'), set = change(whole(found?.data));
      if (await (found ? this.db.put('owner/settings', set, { version: found.version }) : this.db.create('owner/settings', set))) return set;
    }
    throw new Error('the owner\'s settings kept changing');
  }

  /** The keys alerts are signed with, made the first time they are asked for and then the same always: a device is tied to them. */
  async #keys() {
    const kept = (await this.db.get('owner/keys'))?.data;
    if (kept) return kept;
    await this.db.create('owner/keys', pushKeys());
    return (await this.db.get('owner/keys')).data;
  }

  // What happens. Each is told nobody waits for, and never throws.

  /** An account was made: how many there are now is read afresh once a day, and added to between. */
  joined(account) {
    if (this.is(account)) return Promise.resolve();
    return this.#tell('accounts', async () => {
      const total = await this.#accounts();
      return (today) => ({ title: 'A new account', body: [total && `That makes ${total}.`, todaySays(today, 2)].filter(Boolean).join(' ') });
    });
  }

  /** Account `id` had a reel written, one of a month `paid` for or a free one, by somebody who is to be `counted` or not: for their numbers. */
  reeled(accounts, id, { paid, counted }) {
    if (id === this.id) return Promise.resolve();
    return this.during('a reel being counted', accounts.reeled(id, { paid, counted }).then((gap) => (gap === null ? null : this.numbers.reeled(gap, paid))))
      .catch((err) => this.log(`owner: a reel was not counted: ${err.message}`));
  }

  /** Reel `entry` (its line in the day book, daybook.mjs) was made. */
  reel(entry) {
    if (entry.how === 'website') this.went('writing');
    if (isOurs(entry)) return Promise.resolve();
    const topic = tells(entry.topic) ? entry.topic : null;
    // what `stopped` said is over: a kept reel, or one written in Claude, was made all the while
    const over = entry.how !== 'website' ? [] : /^claude/i.test(entry.writer?.model ?? '') ? ['none', 'some'] : ['none'];
    return this.#tell('reels', async () => (today) => ({ title: topic ? `A reel about ${topic}` : 'A reel', body: todaySays(today) }), { topic, over });
  }

  /**
   * A reel failed, `status` its status then, or somebody who wanted one was turned away (`why`, FAILED in numbers.mjs): for their numbers. As the ROWth in a row could not be made they are told: with
   * the voice out, or a key refused, every reel failed and nothing said so till Monday (25 Dec 2026).
   */
  lost(why, status = null) {
    if (!why || (status && isOurs({ title: status.title, ...status.made }))) return;
    this.numbers.failed(why);
    // nor of a question its writer would not take, which is said in the writer's own words (`plain`, Reels.fail)
    if (!ROW_SAYS[why] || status?.plain !== true || (this.row[why] = (this.row[why] ?? 0) + 1) < ROW) return;
    const once = `row-${why}`, over = this.rowOver.delete(why) ? [once] : [];
    this.#tell('trouble', async () => () => ({ title: `${ROW} reels in a row ${ROW_SAYS[why]}`, body: 'Make one yourself, to see whether it goes on.' }), { once, over, after: why === 'writing' ? ['none', 'some'] : [] });
  }

  /** A reel could be made as far as `why` (ROW_SAYS), anybody's: whatever kept the last from it is over, and the next such row is told of, however soon. One is written before it is read: with the voice out each was, and then failed. */
  went(why) {
    this.row[why] = 0;
    this.rowOver.add(why);
  }

  /** Account `account` had stopped paying, and started again: for their numbers. */
  kept(account) {
    if (!this.is(account)) this.numbers.plan('kept');
  }

  /** Account `id` was closed, which paid `pay` until then (Accounts.close): one that paid on has stopped, for their numbers, unless Stripe's own word of it came first (`paid`). */
  closed(id, pay) {
    if (id === this.id || !['on', 'late'].includes(pay?.state)) return Promise.resolve();
    this.numbers.plan('stopped');
    return this.#tell('stops', async () => { const pays = await this.#paying(id); return () => ({ title: 'Somebody who pays deleted their account', body: pays }); });
  }

  /** How many pay now, in words, but the owner and `gone`, whose account is closed. */
  async #paying(gone = null) {
    const many = (await this.db.having('accounts', 'pay')).filter(({ id, data }) => id !== this.id && id !== gone && ['on', 'late'].includes(data.pay.state)).length;
    return `${many ? many === 1 ? '1 person pays' : `${many} people pay` : 'Nobody pays'} now.`;
  }

  /** What became of what account `account` pays (Till): paid (`given.taken`, in words), stopped, failed or ended. */
  paid(account, which, given) {
    if (which === 'returned') { if (!given.stops) return Promise.resolve(); which = 'stopped'; }   // ended early: told of already, where they had stopped before it
    if (this.is(account)) return Promise.resolve();
    if (which === 'paid') {
      this.numbers.paid(given.amount, given.currency, given.first && !given.again, account);
      if (given.again) this.numbers.count({ payers_back: 1, ...(account.from ? { payers_back_known: 1 } : {}) });   // as good as new to the week, which said that nobody had started
      if (given.resumes) this.numbers.plan('kept');   // stopped, and then a bigger plan bought: they never left
    }
    else this.numbers.plan(which);
    return this.#tell(which === 'paid' ? 'payments' : 'stops', async () => {
      const pays = await this.#paying();
      const title = { paid: `A payment: ${given.taken}`, stopped: 'Somebody stopped paying', failed: given.asks ? 'A bank wants a yes from somebody who pays' : 'A card was refused', ended: 'A plan ended, as its card never paid' }[which];
      return () => ({ title, body: pays });
    });
  }

  /** What `became` of an email of `kind` to the address `to`, for their numbers (Numbers.mailed): not one to them. */
  mailed(kind, became, to) {
    if (String(to ?? '').trim().toLowerCase() !== this.to.toLowerCase()) this.numbers.mailed(kind, became);
  }

  /** `many` of the `of` emails of the day have gone, and whether that is the `last` word of it (MailBudget's `near`). */
  mails(many, { of = MAILS_A_DAY, last = many >= MAILS_NEAR.at(-1) } = {}) {
    return this.trouble(`${many} of today's ${of} emails have gone`, !last
      ? 'Once they all have, new people can only join with Google, until tomorrow.'
      : 'Soon new people can only join with Google, until tomorrow. If this comes often, it is time for the bigger email plan.');
  }

  /** What the site needs its owner for: the day's money nearly spent, or a plan to put right by hand (money.mjs, till.mjs). */
  trouble(title, body) {
    return this.#tell('trouble', async () => () => ({ title: title.replace(/^Pixel Reel: /, '').replace(/^./, (ch) => ch.toUpperCase()), body }));
  }

  /**
   * Claude turned the site itself away, so that nobody can have a reel just now (Pause, limits.mjs), or only what another writer may write (`some`): once in ONCE_MS,
   * by however many copies of the service, and at once again where one that it says cannot be made was made in between. It was said in the log alone, and found by looking (15 and 22 Dec 2026).
   */
  stopped({ some = false } = {}) {
    const at = hourSays(this.now(), ZONE);
    return this.#tell('trouble', async () => () => ({ title: some ? 'Some new reels could not be made' : 'New reels could not be made', body: `Claude turned the website away at ${at}. Its credit may have run out.` }), { once: some ? 'some' : 'none' });
  }

  /** `store`, for createBottle, which tells of each new note as it is kept: not one that `me` left, the owner by their id there, nor a change to one. */
  watching(store, me) {
    const look = (file, body) => {
      const id = /^bottles\/([A-Za-z0-9_-]+)\/note\.json$/.exec(file)?.[1];
      if (!id || this.notes.has(id)) return;
      const note = JSON.parse(String(body));
      this.notes.add(id);
      if (this.now() - Date.parse(note.at) > 120_000 || note.person === me) return;
      this.#tell('notes', async () => (today) => ({ title: 'A new note', body: todaySays(today) }));
    };
    return new Proxy(store, {
      get: (target, name) => {
        const value = Reflect.get(target, name, target);
        if (name === 'put') return async (file, body, ...more) => { const kept = await value.call(target, file, body, ...more); try { look(file, body); } catch { /* not a note */ } return kept; };
        return typeof value === 'function' ? value.bind(target) : value;
      }
    });
  }

  /** How many accounts there are, but the owner's. */
  async #accounts() {
    const { day } = clock(this.now()), found = (await this.db.get('owner/accounts'))?.data;
    if (found?.day === day) return (await this.db.add('owner/accounts', { many: 1 })).many ?? found.many + 1;
    const many = (await this.db.having('accounts', 'joined', ['to', 'closed'])).filter(({ id, data }) => id !== this.id && !data.to && !data.closed).length;
    await this.db.put('owner/accounts', { day, many });
    return many;
  }

  #tell(kind, says, { topic = null, once = null, after = [], over = [] } = {}) {
    return this.during('the owner being told', (async () => {
      for (let tries = 1; ; tries++) {
        try { await this.rounds.ask({ kind, topic, once, after, over, says: await says() }); return; } catch (err) {
          if (tries === 3) { this.log(`owner: ${KINDS[kind].name.toLowerCase()} could not be told: ${err.message}`); return; }
          await new Promise((done) => { setTimeout(done, tries * 1000).unref?.(); });
        }
      }
    })());
  }

  /** Tells whatever has waited long enough: asked with each request, as the service's clock may stop between them, and nearly always there is nothing. */
  look() {
    if (this.now() < this.next) return undefined;
    this.next = this.now() + 60_000;   // not asked for again while it is, nor at once where it cannot be
    return this.during('the owner being told', this.rounds.ask({ look: true }).catch((err) => this.log(`owner: whether anything waits to be told could not be read: ${err.message}`)));
  }

  // One round: what is asked is put with what waits, whatever is due is taken out, and it is kept; then those are sent.
  async #decide(asks) {
    for (let tries = 0; tries < 8; tries++) {
      const [found, set] = await Promise.all([this.db.get('owner/told'), this.settings()]), now = this.now(), told = { kinds: {}, daily: {}, today: { day: '', n: {} }, evening: now, week: now, ...found?.data }, was = JSON.stringify(told);
      const alerts = [...asks.filter((ask) => ask.kind).map((ask) => this.#take(told, set, ask, now)).filter(Boolean), ...this.#due(told, set, now)];
      if ((!found?.data.week || JSON.stringify(told) !== was) && !(await (found ? this.db.put('owner/told', told, { version: found.version }) : this.db.create('owner/told', told)))) continue;
      this.#wait(told, set, now);
      if (alerts.length) await this.#send(alerts, set);
      return asks.map(() => null);
    }
    throw new Error('what the owner is told kept changing');
  }

  /** Counts one thing that happened, and gives its alert, if it is to be told at once: nothing where what it comes of (`after`, told `once`) has been told. */
  #take(told, set, { kind, topic, once, after = [], over = [], says }, now) {
    for (const what of over) delete told.once?.[what];
    if (after.some((what) => told.once?.[what] > now - ONCE_MS)) return null;
    if (once) {
      if (told.once?.[once] > now - ONCE_MS) return null;
      told.once = { ...told.once, [once]: now };
    }
    const { day } = clock(now), how = set.kinds[kind];
    const add = (to, { title } = {}) => {
      to.n = (to.n ?? 0) + 1; to.topics ??= {};
      if (topic) to.topics[topic] = (to.topics[topic] ?? 0) + 1;
      if (NAMED.includes(kind) && title) to.said = [...new Set([...to.said ?? [], `${title}.`])].slice(0, SAID);
    };
    if (told.today.day !== day) told.today = { day, n: {} };
    const today = told.today.n[kind] = (told.today.n[kind] ?? 0) + 1;
    if (how.when === 'off' || !(how.email || set.devices.length)) return null;   // nor kept for later, or turning it on would bring a flood
    if (how.when === 'day') { add(told.daily[kind] ??= {}, says(today)); return null; }
    const one = told.kinds[kind] ??= { sent: [], held: null }, quiet = quietUntil(set.quiet, now);
    one.sent = one.sent.filter((at) => at > now - HOUR);
    if (!quiet && !one.held && one.sent.length < KINDS[kind].few) { one.sent.push(now); return { how: 'each', parts: [{ kind, n: 1, words: says(today), ...(once ? { at: now } : {}) }] }; }
    const words = says(quiet ? 0 : today), later = says(0);   // `later` where it is told on another day, when a count of today's is of one that is over
    one.held ??= { due: quiet || now + HOUR, quiet: quiet > 0, since: now };
    add(one.held, words);
    if (one.held.n === 1) Object.assign(one.held, { words, later }); else { delete one.held.words; delete one.held.later; }
    return null;
  }

  /** The alerts that have waited long enough, taken out of what waits. */
  #due(told, set, now) {
    const quiet = quietUntil(set.quiet, now), alerts = [], ready = Object.keys(KINDS).filter((kind) => told.kinds[kind]?.held?.due <= now);
    if (quiet) {
      for (const kind of ready) Object.assign(told.kinds[kind].held, { due: quiet, quiet: true });
      return [];
    }
    const parts = ready.map((kind) => {
      const one = told.kinds[kind], { held } = one, { few } = KINDS[kind];
      one.held = null;
      one.sent = Array(held.n >= few ? few : 1).fill(now);   // as busy as that, the next hour's are told together too
      return { kind, n: held.n, topics: held.topics, ...(held.said ? { said: held.said } : {}), since: held.since, quiet: held.quiet, ...(held.words ? { words: clock(held.since).day === clock(now).day ? held.words : held.later ?? held.words } : {}) };
    });
    const night = parts.filter((part) => part.quiet);
    if (night.length) alerts.push({ how: 'quiet', parts: night });
    for (const part of parts) if (!part.quiet) alerts.push({ how: 'hour', parts: [part] });
    const evening = lastEvening(now);
    if (told.evening < evening) {
      const day = Object.keys(KINDS).filter((kind) => told.daily[kind]?.n).map((kind) => ({ kind, ...told.daily[kind] }));
      if (day.length) alerts.push({ how: 'day', parts: day, from: told.evening, to: evening });
      Object.assign(told, { evening, daily: {} });
    }
    // their week, once: whichever copy of the service is the first to keep that it is told tells it
    if (told.week < lastMonday(now)) {
      told.week = now;
      const { when, email } = set.kinds.week;
      if (when !== 'off' && (email || set.devices.length)) alerts.push({ how: 'week', parts: [{ kind: 'week' }] });
    }
    return alerts;
  }

  /** Looks again when the first of what waits is due, by the clock while it runs, or with the first request after. */
  #wait(told, set, now) {
    const dues = Object.values(told.kinds).map(({ held }) => held?.due ?? Infinity), monday = atHalfNine(lastMonday(told.week) + 7 * 24 * HOUR);
    if (set.kinds.week.when !== 'off') dues.push(quietUntil(set.quiet, Math.max(monday, now)) || monday);
    const due = Math.min(Object.keys(told.daily).length ? next(EVENING, now) : Infinity, ...dues);
    this.next = Math.min(due, now + HOUR / 4);   // and now and then whatever waits, as another copy may have left something waiting
    clearTimeout(this.timer);
    if (due === Infinity) return;
    this.timer = setTimeout(() => { this.next = 0; this.look(); }, Math.max(1000, due - now));
    this.timer.unref?.();
  }

  /** Sends `alerts`, each to every device, and by email for the kinds told so. Never throws, as what they were of is counted already. */
  async #send(alerts, set) {
    for (const { parts, how, from, to } of alerts) {
      try {
        if (how === 'week') { await this.#week(set); continue; }
        const heard = set.devices.length ? await this.#push(set.devices, { ...alertSays(parts, how, this.now()), kept: parts.some(({ kind }) => MUST.includes(kind)), tag: how === 'each' ? `${parts[0].kind}-${this.now()}` : `${how}-${parts[0].kind}` }) : null;
        const mailed = parts.filter(({ kind }) => set.kinds[kind].email || (heard === 0 && MUST.includes(kind)));
        if (!mailed.length) continue;
        const { title, body } = alertSays(mailed, how, this.now());
        await this.post?.owner(this.to, { title, lines: [body, ...(how === 'day' && mailed.some(({ kind }) => kind === 'reels') ? await this.#summary(from, to) : [])].filter(Boolean) }, { now: mailed.some(({ kind }) => kind === 'trouble' || (heard === 0 && kind === 'stops')), once: mailed.some(({ kind }) => kind === 'trouble') ? String(mailed.find(({ at }) => at)?.at ?? '') : String(this.now()) });   // one told `once` is told by one copy of the service alone: a second row of failures the same day has the first one's very words
      } catch (err) {
        this.log(`owner: ${parts.map(({ kind }) => KINDS[kind].name.toLowerCase()).join(', ')} could not be told: ${err.message}`);
      }
    }
  }

  /** Tells them their week in six lines (weekSays): to every device, and by email where they are told it so. */
  async #week(set) {
    const { title, lines } = weekSays(await this.numbers.week().catch(() => this.numbers.week()));   // read once more where the database stumbled, as it is told only once
    if (set.devices.length) await this.#push(set.devices, { title, body: lines.join('\n'), tag: 'week' });
    if (set.kinds.week.email) await this.post?.owner(this.to, { title, lines, numbers: true });
  }

  /** The day book's summary of the reels made between `from` and `to`, a line each: how well they went, and what they cost to write. */
  async #summary(from, to) {
    const entries = [];
    for (const day of new Set([from, to].map(dayOf))) entries.push(...(await entriesFor(this.store, day)));
    return summaryLines(summaryOf(entries.filter((entry) => !isOurs(entry) && Date.parse(entry.at) > from && Date.parse(entry.at) <= to), dayOf(to)));
  }

  /** Sends `message` to `devices`: how many took it. One that has gone is forgotten, and they are told by email, once, as nothing else would: with a laptop still told, a phone that was told no more said nothing (25 Dec 2026). */
  async #push(devices, message) {
    const keys = await this.#keys(), gone = [];
    const send = (device) => push(device, { ...message, url: OWNER_PATH }, { keys, from: this.baseUrl, fetch: this.fetch, now: this.now() });
    const went = await Promise.all(devices.map(async (device) => {
      try {
        let taken = await send(device).catch(() => send(device));   // a push service that stumbled is asked once more
        for (let tries = 0; !taken && this.now() - device.at < NEW_MS && tries < NEW_TRIES; tries++) {
          await this.wait(1000);
          taken = await send(device);
        }
        if (!taken) gone.push(device.endpoint);
        return taken;
      } catch (err) {
        this.log(`owner: an alert could not be sent: ${err.message}`);
        return false;
      }
    }));
    if (gone.length) {
      const set = await this.#change((kept) => ({ ...kept, devices: kept.devices.filter(({ endpoint }) => !gone.includes(endpoint)) }));
      const left = set.devices.length, were = [...new Set(gone.map(deviceSays))].join(', and ');
      await this.post?.owner(this.to, left
        ? { title: `${gone.length === 1 ? 'One' : gone.length} of your devices ${gone.length === 1 ? 'gets' : 'get'} no more alerts`, lines: [`It was ${were}. ${left === 1 ? 'One other still gets them' : `${left} others still get them`}. If you have not turned them on there again since, open this page on it to do so.`] }
        : { title: 'Your alerts have stopped', lines: [`The last phone or computer they went to has turned them off: ${were}. Open this page on it to turn them on again. Until then, only what you ticked for email reaches you.`] }, { now: true, once: gone.join() });
    }
    return went.filter(Boolean).length;
  }

  /**
   * The owner's addresses: the page (GET /owner, by `page()`), what it shows (/owner/now and /owner/numbers), and what it changes (POST /owner/alerts,
   * /device and /try); and /came, where anybody's page tells that somebody came. True if it answered; false for anybody else, who is then given what any address that leads nowhere gives.
   */
  async handle(req, res, path, { door, page, json, caller = 'nobody' }) {
    if (path === CAME_PATH && req.method === 'POST') {
      if (!door.own(req)) { req.resume(); json(res, 403, { error: 'Ask from the Pixel Reel website.' }); return true; }
      const given = await door.body(req, 256), told = this.numbers.came(given, { caller, agent: String(req.headers['user-agent'] ?? ''), limit: this.telling });
      // where whoever has just made an account first came from, for it to keep
      const id = told && given.step === 'joined' ? door.sessions.of(req)?.id : null;
      if (id) await door.accounts.cameBy(id, broughtBy(given));
      res.writeHead(204, { 'cache-control': 'no-store' }).end();
      return true;
    }
    if (path !== OWNER_PATH && !path.startsWith(`${OWNER_PATH}/`)) return false;
    const account = await door.who(req).catch((err) => { this.log(`owner: who is asking could not be read: ${err.message}`); return null; });
    if (!this.is(account)) return false;
    const what = path.slice(OWNER_PATH.length + 1), reading = req.method === 'GET' || req.method === 'HEAD';
    if (reading && !what) { page(); return true; }
    if (reading && what === 'now') { json(res, 200, await this.#shown()); return true; }
    if (reading && what === 'numbers') { json(res, 200, await this.numbers.show()); return true; }
    if (req.method !== 'POST' || !['alerts', 'device', 'try', 'link'].includes(what)) return false;
    if (!door.own(req)) { req.resume(); json(res, 403, { error: 'Ask from the Pixel Reel website.' }); return true; }
    const given = await door.body(req);
    if (what === 'link') {
      const made = this.numbers.made(given?.link);
      await made;
      json(res, made ? 200 : 422, made ? await this.numbers.show() : { error: 'A link needs a name.' });
      return true;
    }
    if (what === 'alerts') await this.#change((set) => changed(set, given));
    const device = deviceOf(given?.device);
    if (what !== 'alerts' && !device) { json(res, 422, { error: 'This browser cannot be sent alerts.' }); return true; }
    if (what === 'device') {
      const others = (set) => set.devices.filter(({ endpoint }) => endpoint !== device.endpoint);
      await this.#change((set) => ({ ...set, devices: given.off === true ? others(set) : [...others(set), { ...device, at: this.now() }].slice(-DEVICES) }));
    }
    if (what === 'try') {
      const kept = (await this.settings()).devices.filter(({ endpoint }) => endpoint === device.endpoint);
      if (!(await this.#push(kept, { title: 'This is an alert', body: 'It works. This is how they look.', tag: 'try' }))) { json(res, 502, { error: 'It could not be sent. Turn alerts on again here.', ...(await this.#shown()) }); return true; }
    }
    json(res, 200, await this.#shown());
    return true;
  }

  /** What the page shows: what they chose, the key a device says yes to, and each device's address, for a device to find itself by. */
  async #shown() {
    const [{ kinds, quiet, devices }, keys] = await Promise.all([this.settings(), this.#keys()]);
    return { key: keys.public, email: this.to, evening: EVENING, quiet, kinds: Object.entries(KINDS).map(([id, { name }]) => ({ id, name, ...kinds[id] })), devices: devices.map(({ endpoint }) => endpoint) };
  }
}
