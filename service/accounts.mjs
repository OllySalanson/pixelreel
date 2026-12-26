// Accounts, for the front door (door.mjs): free ones, with no password. Somebody signs in with a company they have an account
// with already (Google in google.mjs, Facebook and Microsoft in ways.mjs), or with a link sent to their email, which also
// carries a number to type where the link opens in another browser. One small record each, in the database (db.mjs): the email address, how they signed in, their plan, and how many new reels they
// have made in the allowance's day or month. A plan names an allowance (door.mjs), so a paid plan is one more name.
// Signed in, a browser holds one cookie, signed by the service, which says whose it is, until when, and how many times
// the account had signed out when it was made: signing out counts one more, so every copy of an older cookie ends.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { resolveMx } from 'node:dns/promises';
import { readFileSync } from 'node:fs';
import { Records } from './db.mjs';

/** The plan an account starts on. */
export const FIRST_PLAN = 'free';

/** How long a sign-in link and its number work, and how many wrong tries each number has. */
export const SIGN_IN_MS = 30 * 60_000, NUMBER_TRIES = 5;

/** How many sign-in emails one address may be sent: in an hour, and in a day; and how soon after the last. */
export const EMAILS_AN_HOUR = 3, EMAILS_A_DAY = 6, EMAIL_GAP_MS = 30_000;

/**
 * How long a browser stays signed in since it was last on the site: each visit to a page renews it (Sessions.renewed),
 * at most once in RENEW_MS, so somebody who comes back every week is never signed out (18 Dec 2026).
 */
export const SIGNED_IN_DAYS = 180, RENEW_MS = 86_400_000;

/** The cookie a signed-in browser holds. */
export const ACCOUNT_COOKIE = 'pixelreel_account';

/** The throwaway email domains (service/throwaway.txt, npm run throwaway). */
export const THROWAWAY = new Set(readFileSync(new URL('./throwaway.txt', import.meta.url), 'utf8').split('\n').filter((line) => line && !line.startsWith('#')));

/** The day (YYYY-MM-DD) or month (YYYY-MM) a time falls in, in UTC: an allowance's period. */
export const periodOf = (ms, period = 'day') => new Date(ms).toISOString().slice(0, period === 'month' ? 7 : 10);

/** The Monday of the week that `day` is in. */
export const weekOf = (day) => periodOf(Date.parse(day) - (new Date(day).getUTCDay() + 6) % 7 * 86_400_000);

/** The weeks after the one it was made in that an account keeps whether it made a reel in: the next, and the fourth (reeled). */
export const AGAIN = [1, 4];

/**
 * How long past the end of the month somebody paid for its reels still work while the next is not paid: Stripe asks the card
 * about an hour after a month begins, and one it refuses has a week to be seen to. No new month's reels come of it.
 */
export const LATE_MS = 7 * 86_400_000;

/** Something wrong with what somebody gave, in words for the box. */
export class AccountError extends Error {}

/** The mail companies most people are with: what an address one slip of the finger from one of them was meant to be (meantBy). */
const EVERYDAY = ['gmail.com', 'hotmail.com', 'hotmail.co.uk', 'outlook.com', 'yahoo.com', 'yahoo.co.uk', 'icloud.com'];
const NEVER_THERE = new Map([['gmail.co.uk', 'gmail.com'], ['icloud.co.uk', 'icloud.com'], ...['gmail', 'hotmail', 'outlook', 'yahoo', 'icloud'].map((name) => [name, `${name}.com`])]);

/** Whether `typed` is `right` with one letter more, one less, one wrong, or two the wrong way round, its first letter right. */
function oneSlip(typed, right) {
  const least = Math.min(typed.length, right.length);
  let head = 0, tail = 0;
  while (head < least && typed[head] === right[head]) head++;
  while (tail < least - head && typed.at(-1 - tail) === right.at(-1 - tail)) tail++;
  const [a, b] = [typed, right].map((one) => one.slice(head, one.length - tail));
  return head > 0 && ((a.length <= 1 && b.length <= 1) || (a.length === 2 && b.length === 2 && a === b[1] + b[0]));
}

/** The mail company a mistyped `domain` was meant to be (gmial.com: gmail.com), or null. mail.com and ymail.com are companies of their own: a slip has the first letter right. */
export const meantBy = (domain) => (EVERYDAY.includes(domain) ? null : NEVER_THERE.get(domain) ?? EVERYDAY.find((right) => oneSlip(domain, right)) ?? null);

/** What the box asks of one. "Use your own email address." baffled somebody who had: gmial.com is on the list of throwaway ones (fresh eyes, 23 Dec 2026). */
export const didYouMean = (right) => `Did you mean ${right}?`;

/**
 * What follows EMAIL_SAYS.fromHere and .full, where no email will be sent today: to Google's button, only where there is one
 * (launch hunt F8, 23 Dec 2026: the 101st to sign up on a day was sent to a button that was not there), else to the next day.
 */
export const noMoreToday = (said, company) => `${said} ${company ? `Continue with ${company}, or come back tomorrow.` : 'Come back tomorrow.'}`;

/** A wait of `ms`, never shorter than it is: "1 minute", "57 minutes", "20 hours". */
const waitOf = (ms) => {
  const minutes = Math.ceil(ms / 60_000), hours = minutes > 120;
  return `${hours ? Math.ceil(minutes / 60) : minutes} ${hours ? 'hours' : minutes === 1 ? 'minute' : 'minutes'}`;
};

/** What the box says when an address cannot be used: one label each (door.js shows them). */
export const EMAIL_SAYS = {
  bad: 'That is not an email address.',
  throwaway: 'Use your own email address.',
  nowhere: 'That address cannot get email.',
  often: 'Sent already. Wait a minute.',
  // the hour's and the day's, with when the next can be sent: an hour's three said "today", so somebody who pays was sent away until tomorrow by a wait of
  // minutes (24 Dec 2026). `still` is what of the last one sent still works: its 'number', only its 'button', as the number's tries are used up, or nothing
  many: (emails, wait, still = '') => `We sent ${emails} emails. ${{ number: 'Use the newest, or try', button: 'Press the button in the newest, or try' }[still] ?? 'Try'} again in ${waitOf(wait)}.`,
  fromHere: 'Sign-in emails from here have run out for today.',
  full: 'Sign-in emails have run out for today.',
  number: 'That number is not right. Use the newest email.',   // the last one's, or one digit out
  gone: 'That link has run out. Send another.',
  numberGone: 'That number has run out. Send another.',
  used: 'That email was used to sign in already. Send another to sign in here.',
  // an earlier email's number, its tries used up, where a newer one's are not; then where no number has any left, and another may be sent, or may not yet
  older: 'Too many tries. Use the number in the newest email.',
  tries: 'Too many tries. Send another.',
  held: (wait) => `Too many tries. Press the button in the newest email, or try again in ${waitOf(wait)}.`,
  busy: 'Please try again.'
};

const EMAIL = /^[^\s@"(),:;<>[\]\\]{1,64}@[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;

/**
 * An email address as somebody typed it: { to, key }. `to` is where email goes (trimmed, small letters); `key` is the
 * one account it belongs to, the same for a@gmail.com, A.@gmail.com and a+reels@gmail.com, so one inbox is one account
 * (a "+word" is dropped from any address, and Gmail's dots too). Throws an AccountError for what is not an address,
 * or is a throwaway one.
 */
export function emailOf(raw) {
  const to = String(raw ?? '').trim().toLowerCase();
  if (to.length > 254 || !EMAIL.test(to)) throw new AccountError(EMAIL_SAYS.bad);
  let [name, domain] = to.split('@');
  // the domain, or one it is part of (mail.throwaway.example)
  const parts = domain.split('.');
  for (let i = 0; i <= parts.length - 2; i++) if (THROWAWAY.has(parts.slice(i).join('.'))) throw new AccountError(EMAIL_SAYS.throwaway);
  name = name.split('+')[0] || name;
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (domain === 'gmail.com') name = name.replace(/\./g, '');
  return { to, key: `${name}@${domain}`, domain };
}

/**
 * Whether email can reach `domain`: it names a mail server (an MX record) that is not a "null MX". A domain that is not
 * there, that has no MX record (ENODATA: one with a website and no mail server, such as münchen.de, is refused too,
 * as mail to one is so seldom delivered), or that says it takes no mail is refused. A slow or failed answer lets it through.
 */
export async function mailable(domain, { resolve = resolveMx, timeout = 3000 } = {}) {
  try {
    const servers = await Promise.race([resolve(domain), new Promise((_, no) => { setTimeout(() => no(Object.assign(new Error('slow'), { code: 'ETIMEOUT' })), timeout).unref?.(); })]);
    return !(servers.length === 1 && servers[0].exchange === '' && servers[0].priority === 0);   // a "null MX": it takes no mail
  } catch (err) {
    return !['ENOTFOUND', 'ENODATA', 'ENONAME', 'NXDOMAIN'].includes(err.code);
  }
}

/** The id of the account an address belongs to (its `key`, emailOf): a hash, so the id says nothing by itself. */
export const accountIdOf = (key) => createHash('sha256').update(`pixelreel-account:${key}`).digest('base64url').slice(0, 32);

const hashOf = (words) => createHash('sha256').update(words).digest('base64url');
const sameHash = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** The id a company's own name for somebody (`sub`) has among the accounts: never that of an address, as those all have an @ in them. */
export function wayIdOf(company, sub) {
  if (!/^[a-z]+$/.test(company) || typeof sub !== 'string' || !sub || sub.length > 300 || sub.includes('@')) throw new TypeError(`not a name ${company} gives anybody`);
  return accountIdOf(`${company}:${sub}`);
}

/** Of what two accounts of one person have made ({ period, count }), what they made between them (`both`), or the more of the two, in the later period. */
const madeBy = (a, b, both = false) => (!a?.period || !b?.period || a.period !== b.period ? ((a?.period ?? '') > (b?.period ?? '') ? a : b ?? a) : { period: a.period, count: both ? a.count + b.count : Math.max(a.count, b.count) });

/** How many reels an account may stop in a day, as they are written, and have back: enough for a slip or two, and not a way to have Claude write all day for nothing. */
export const STOPS_A_DAY = 3;

/** How many reels an account, or a connection without one, may have in a day that showed who to ring and so are not counted (Accounts.quietly), and how many of them it remembers. */
export const QUIET_A_DAY = 3;
const QUIET_KEPT = 12;

/** How many of the reels given back to it an account remembers (`given`): only those of the last few seconds matter, while a release has two copies up. */
const GIVEN_KEPT = 12;

/**
 * The accounts, kept in `db`. An account is { email, plan, via, joined, made: { period, count }, outs }: `made` counts the
 * new reels made in the allowance's period (periodOf), which take() and giveBack() change, one at a time even when two
 * ask at once (each read and written only if nobody wrote between); `outs` how many times it has signed out (or been
 * closed), which a signed-in cookie must match (Sessions). One that pays by the month has `pay` too, and `buy` while it is
 * paying, which are the till's (till.mjs): the reels of a month paid for (an allowance of period 'paid') are counted there,
 * by the month it paid for, not the calendar's. `via` is the way it was last signed in to. `news` is the day its owner ticked
 * the box for emails about new things, and `quiet` that they want none as their reels run out (mails). `from` is one word for where
 * whoever made it first came from, where that is known, `sent` that it was a reel somebody sent them, and `link` the name of the link they came by (cameBy). `reel` is
 * the last day it made one free and one paid for, `again` which of the weeks after it was made it made one in, and `uncounted` that whoever has it is not to be counted (reeled).
 * `given` is the last few reels given back to it, so that each is once, whichever copies of the service say so (#given).
 *
 * An account is kept under its address (accountIdOf), so every way of proving that address is the one account. A company that
 * does not say an address is checked (Facebook, and Microsoft at times) proves only who somebody is to that company, so its
 * people are kept under that (wayIdOf), in one of two ways: `unchecked: true`, an account of its own, whose address is only what
 * the company was told; or `{ to }`, once they have typed a number sent to an address, the account that address has (prove).
 */
export class Accounts {
  /** `lists` is what else is kept with an account and goes with it into another (AccountReels, mine.mjs): { copy(from, to), forget(id) }. */
  constructor({ db, lists = null, now = () => Date.now() }) {
    Object.assign(this, { db, lists, now, records: new Records({ db, collection: 'accounts' }) });
  }

  /** The account with id `id`, as { id, ...it }, or null (none, closed, or only the way to another). */
  async find(id) {
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{32}$/.test(id)) return null;
    const found = await this.db.get(`accounts/${id}`);
    return found && !found.data.closed && !found.data.to ? { id, ...found.data } : null;
  }

  /** Whether a cookie from when account `id` had signed out `outs` times was good until the very moment that account was closed. */
  async closedOver(id, outs) {
    const { data } = await this.db.get(`accounts/${id}`) ?? {};
    return Boolean(data?.closed) && data.outs === outs + 1;
  }

  /**
   * Signs in the owner of `email` (emailOf), who has proved it is theirs, by `via` (a company of ways.mjs's, or 'email'): their
   * account, made if it is new ({ ..., new: true } then, and `again` where it was closed before). `news`, whether they ticked the box for emails about new things.
   */
  signIn(email, via, { news = false } = {}) {
    return this.#enter(accountIdOf(email.key), { email: email.to, via, news });
  }

  /** Signs in to account `id`, made for `email` if there is none, or if it was closed: then the reels it made this day or month still count, or `made` if that is more. */
  async #enter(id, { email, via, news = false, unchecked = false, made = null }) {
    const today = periodOf(this.now()), none = { period: '', count: 0 };
    const fresh = { email, plan: FIRST_PLAN, via, joined: today, seen: today, made: made ?? none, ...(unchecked ? { unchecked } : {}), ...(news ? { news: today } : {}) };
    let is;
    const { data } = await this.records.change(id, (was) => {
      is = !was ? { new: true } : was.closed || was.to ? { new: true, again: true } : {};
      if (is.again) return { ...fresh, made: madeBy(was.made, made) ?? none, outs: was.outs ?? 0 };
      if (is.new) return fresh;
      // there already: kept as it is, but for the day it was last signed in to, and how, and a box ticked since
      return was.seen === today && was.via === via && (!news || was.news) ? null : { ...was, seen: today, via, ...(news && !was.news ? { news: today } : {}) };
    });
    return { id, ...data, ...is };
  }

  /**
   * Signs in somebody a company has named (a way's finish(), ways.mjs): { account }, or { ask: { id, address, to } } where they
   * must first type a number sent to an address: `to`, which has an account already, whose id is `address`, so nobody walks
   * into it by writing that address in a profile; or, where the company gave none to use, '' and '', for one they are to type.
   * prove(id, ...) then signs them in, and from then on the company's button is enough. An account is made only where `room()`
   * says there is room for one more: { full: true } where there is not.
   */
  async signInBy({ company, sub, email: given, checked, news = false }, room = () => true) {
    const id = wayIdOf(company, sub), way = (await this.db.get(`accounts/${id}`))?.data ?? null, own = way && !way.closed && !way.to ? way : null;
    const there = way?.to ? await this.find(way.to) : null;
    if (there) return { account: await this.#enter(there.id, { email: there.email, via: company, news }) };
    if (checked) {
      const email = emailOf(given);
      if (own) return { account: await this.prove(id, email, company, { news }) };
      return (await this.find(accountIdOf(email.key))) || room() ? { account: await this.signIn(email, company, { news }) } : { full: true };
    }
    if (own) return { account: await this.#enter(id, { email: own.email, via: company, news }) };
    let email = null;
    try { email = emailOf(given); } catch { /* none, or not one to write to */ }
    if (!email) return { ask: { id, address: '', to: '' } };
    const address = accountIdOf(email.key), has = (await this.db.get(`accounts/${address}`))?.data;
    if (has && !has.closed) return { ask: { id, address, to: email.to } };
    if (!room()) return { full: true };
    return { account: await this.#enter(id, { email: email.to, via: company, news, unchecked: true, made: has?.made }) };
  }

  /**
   * The person a company knows by `id` (wayIdOf) has proved that `email` (emailOf) is theirs: signs them in to the account that
   * address has, made if there is none, and that company's button opens it from now on. An account of their own until now
   * (`unchecked`) goes into it: the reels it made are counted there too, and listed there, and every browser signed in to it is signed out.
   */
  async prove(id, email, company, { news = false } = {}) {
    const account = await this.signIn(email, company, { news });
    for (let tries = 0; tries < 6; tries++) {
      const found = await this.db.get(`accounts/${id}`), was = found?.data, own = was && !was.closed && !was.to ? was : null;
      if (was?.to === account.id) return account;
      if (own) await this.lists?.copy(id, account.id);   // before it stops being an account, so that stopped here nothing is lost
      const way = { to: account.id, outs: (was?.outs ?? 0) + (own ? 1 : 0) };
      if (!(await (found ? this.db.put(`accounts/${id}`, way, { version: found.version }) : this.db.create(`accounts/${id}`, way)))) continue;
      if (!own) return account;
      await this.lists?.forget(id);
      await this.#change(account.id, (now) => ({ ...now, made: madeBy(now.made, own.made, true), joined: own.joined < now.joined ? own.joined : now.joined, ...(own.news && !now.news ? { news: own.news } : {}), ...(now.from || now.link ? {} : Object.fromEntries(['from', 'sent', 'link'].filter((name) => own[name]).map((name) => [name, own[name]]))) }));
      return { ...(await this.find(account.id)), ...(account.new && !account.again ? { proved: true } : {}) };
    }
    throw new Error('the account kept changing while an address was proved');
  }

  /** Has account `id` be what `change(account)` gives (Records): true, false where that is null and it is let be, or null if there is no such account. */
  async #change(id, change) {
    const { data, changed } = await this.records.change(id, (account) => (!account || account.to ? null : change(account)));
    return !data || data.to ? null : changed;
  }

  /** Everybody who asked for emails about new things, at an address that is checked, and has not had the one called `name` yet: { id, email } each. */
  async wanting(name) {
    const all = await this.db.having('accounts', 'news', ['email', 'unchecked', 'closed', 'to', 'told', 'had']);
    return all.filter(({ data }) => data.news && data.email && !data.unchecked && !data.closed && !data.to && ![data.had, data.told].includes(name)).map(({ id, data }) => ({ id, email: data.email }));
  }

  /**
   * Account `id` has had the email about something new called `name` (its `had`). It was kept in `told` until 24 Dec 2026, which is the month
   * they were last told their reels ran out (usedUp): each wiped the other, so either was sent twice.
   */
  hasHad(id, name) {
    return this.#change(id, (account) => (account.closed ? null : { ...account, had: name }));
  }

  /** Which emails account `id` is sent, but those it signs in and pays with: about new things (`news`), and as its reels run out (`used`). One not given stays as it is. */
  mails(id, { news, used }) {
    return this.#change(id, ({ news: since, quiet, ...account }) => {
      if (account.closed) return null;
      const wants = news ?? Boolean(since), told = used ?? !quiet;
      return { ...account, ...(wants ? { news: since || periodOf(this.now()) } : {}), ...(told ? {} : { quiet: true }) };
    });
  }

  /**
   * Account `id`, made today, keeps what brought whoever made it, as their device says (broughtBy, numbers.mjs): the word for where they
   * first came from (`from`, one of FROM in numbers.mjs), whether that was a reel somebody sent them (`sent`), and the name of the last link
   * with one they came by (`link`). Once, and never changed.
   */
  cameBy(id, { from, sent, link }) {
    const today = periodOf(this.now()), by = { ...(from ? { from } : {}), ...(from && sent === true ? { sent } : {}), ...(link ? { link } : {}) };
    return this.#change(id, (account) => (account.closed || account.from || account.link || account.joined !== today ? null : { ...account, ...by }));
  }

  /**
   * A reel of account `id` was written, one of a month `paid` for or a free one: it keeps the day, and which of the weeks AGAIN after the one it was made
   * in it has made one in. Resolves to how many days ago it last made such a one, for the owner's numbers (Numbers.reeled): 0 for today, Infinity for
   * never. Null where there is nothing to count: no such account, or one whose owner is not to be counted (`counted`), which keeps that alone.
   */
  async reeled(id, { paid = false, counted = true } = {}) {
    const today = periodOf(this.now()), kind = paid ? 'paid' : 'free';
    let gap = null;
    await this.#change(id, ({ reel = {}, again = [], uncounted, ...account }) => {
      if (account.closed || (!counted && uncounted)) return null;
      if (!counted) return { ...account, uncounted: true };
      const daysSince = (day) => (Date.parse(today) - Date.parse(day)) / 86_400_000, week = Math.floor(daysSince(account.joined) / 7);   // by the days since: whoever joined on a Sunday was back "the week after" on the Monday (25 Dec 2026)
      gap = reel[kind] ? daysSince(reel[kind]) : Infinity;
      return gap === 0 && !uncounted ? null : { ...account, reel: { ...reel, [kind]: today }, again: AGAIN.filter((one) => one === week || again.includes(one)) };
    });
    return gap;
  }

  /** Signs account `id` out everywhere: every signed-in cookie made before now ends (Sessions). */
  signOut(id) {
    return this.#change(id, (account) => (account.closed ? null : { ...account, outs: (account.outs ?? 0) + 1 }));
  }

  /** Until when what `account` paid for holds: the end of its month, or LATE_MS longer while the next month's payment is waited for; null for nothing paid. */
  holds({ pay }) {
    return pay?.until ? pay.until + (['on', 'late'].includes(pay.state) ? LATE_MS : 0) : null;
  }

  /** Whether it still does. */
  paid(account) {
    return this.now() < this.holds(account);
  }

  /** Counts one new reel against account `id`, if it has made fewer than `most` in the `period` it is `at`: true if it may, false if not, null if there is no such account. */
  take(id, { most, period, at = this.now() }) {
    return this.#change(id, (account) => this.#more(account, { most, period, at }));
  }

  /** `account` with one reel more in the `period` it is `at`, or null where it has made `most`. */
  #more(account, { most, period, at = this.now() }) {
    if (period === 'paid') return this.paid(account) && account.pay.count < most ? { ...account, pay: { ...account.pay, count: account.pay.count + 1 } } : null;
    const now = periodOf(at, period), count = account.made?.period === now ? account.made.count : 0;
    return count >= most ? null : { ...account, made: { period: now, count: count + 1 } };
  }

  /**
   * Gives back one reel (it was never made) to the `period` it was counted in, as take() was told, and to no other: one of December's that
   * failed in January was taken off January's (bug hunt, 24 Dec 2026). For a month paid for, only while that is still the month (`from`). Not
   * where `reel` was given back already, or is not to be (quietly).
   */
  giveBack(id, taken, reel = null) {
    return this.#change(id, (account) => (this.#quiet(account, reel)?.as === 'quiet' ? null : this.#given(account, taken, reel)));
  }

  /**
   * `account` with reel `reel`, counted as `taken`, given back, or null where it was already, or there is nothing to give. The account is the one
   * place two copies of the service share where one waits for the other: a reel stopped in two tabs as a release began, one press reaching each
   * copy, was deleted by both and given back by both (24 Dec 2026).
   */
  #given(account, taken, reel) {
    if (this.#wasGiven(account, reel)) return null;
    const less = this.#less(account, taken);
    return less && reel ? { ...less, given: [reel, ...(account.given ?? [])].slice(0, GIVEN_KEPT) } : less;
  }

  /** Whether reel `reel` of `account`'s has been given back. */
  #wasGiven(account, reel) {
    return Boolean(reel && account.given?.includes(reel));
  }

  /** What became of reel `reel` of `account`'s that showed who to ring: { reel, day, as }, or undefined for any other. */
  #quiet(account, reel) {
    return reel ? account.quietly?.find((one) => one.reel === reel) : undefined;
  }

  /**
   * Reel `reel` of account `id`'s showed who to ring, and is on no list, so it is not counted either: what it was `taken` as, if it was, is given
   * back. A child asked about their uncle on their dad's account, and "2 free reels left", with no reel listed, told him that somebody had made
   * one (24 Dec 2026). QUIET_A_DAY a day, and any more count as every reel does. True if it is not counted; the account keeps what became of
   * each (`as`: 'quiet', 'counted' or 'kept'), so that it is given back once, whoever says so, however late, and whatever becomes of it after.
   */
  async quietly(id, { reel, taken = null }) {
    const day = periodOf(this.now(), 'day');
    let as = null;
    const changed = await this.#change(id, (account) => {
      as = null;
      if (account.closed || this.#quiet(account, reel) || this.#wasGiven(account, reel)) return null;
      const less = taken ? this.#less(account, taken) : account;
      if (!less) return null;   // of a month that is over: there is nothing to give back
      as = (account.quietly ?? []).filter((one) => one.day === day && one.as !== 'counted').length < QUIET_A_DAY ? 'quiet' : 'counted';
      return { ...(as === 'quiet' ? less : account), quietly: [{ reel, day, as }, ...(account.quietly ?? [])].slice(0, QUIET_KEPT) };
    });
    return Boolean(changed) && as === 'quiet';
  }

  /**
   * `reels` were deleted by whoever made them: nothing here says any more that they showed who to ring. Deleted, one was gone everywhere else, and this went on naming it beside their account (25 Dec 2026). One of
   * today's goes on being counted, by no name, or deleting them would be a way round QUIET_A_DAY; and one not counted goes with those given back, which says nothing of why, so that it is not given back again that day.
   */
  forgetQuiet(id, reels) {
    return this.#change(id, (account) => {
      const day = periodOf(this.now(), 'day'), goes = (one) => (one.reel ? reels.includes(one.reel) : one.day !== day), was = (account.quietly ?? []).filter(goes);
      if (!was.length) return null;
      const quietly = account.quietly.flatMap((one) => (!goes(one) ? [one] : one.reel && one.day === day ? [{ day, as: one.as }] : []));
      return { ...account, quietly, given: [...was.filter((one) => one.reel && one.as === 'quiet' && one.day === day).map((one) => one.reel), ...(account.given ?? [])].slice(0, GIVEN_KEPT) };
    });
  }

  /** Reel `reel`, which was not to be counted, was never begun: as if it had not been asked for. */
  notQuiet(id, reel) {
    return this.#change(id, (account) => (this.#quiet(account, reel) ? { ...account, quietly: account.quietly.filter((one) => one.reel !== reel) } : null));
  }

  /** Whoever made reel `reel` asked to have it on their list after all (Keep it): it is counted now, as one of their `allowance`, where it was not, and was made in the month (or the day) that is for. */
  kept(id, reel, allowance) {
    return this.#change(id, (account) => {
      const was = this.#quiet(account, reel);
      if (was?.as !== 'quiet') return null;
      const since = allowance && periodOf(allowance.from ?? this.now(), allowance.period);
      return { ...(allowance && was.day >= since && this.#more(account, allowance) || account), quietly: account.quietly.map((one) => (one.reel === reel ? { ...one, as: 'kept' } : one)) };
    });
  }

  /** `account` with one reel fewer in the `period` it was counted in, or null where that has none, or is over. */
  #less(account, { period, from, at = this.now() }) {
    if (period === 'paid') return account.pay?.from === from && account.pay.count > 0 ? { ...account, pay: { ...account.pay, count: account.pay.count - 1 } } : null;
    const then = periodOf(at, period);
    return account.made?.period === then && account.made.count > 0 ? { ...account, made: { period: then, count: account.made.count - 1 } } : null;
  }

  /**
   * Gives back a reel its maker stopped before it was written, STOPS_A_DAY a day at most, as each has been paid for all the same:
   * 'back' (and where `reel` was already, as the other of two presses had it), 'many' where they have stopped that many today, or null where
   * there is nothing to give back.
   */
  async stopped(id, taken, reel = null) {
    const day = periodOf(this.now(), 'day');
    let many = false, already = false;
    const back = await this.#change(id, (account) => {
      already = this.#quiet(account, reel)?.as === 'quiet' || this.#wasGiven(account, reel);
      if (already) return null;
      const count = account.stops?.day === day ? account.stops.count : 0;
      many = count >= STOPS_A_DAY;
      const less = many ? null : this.#given(account, taken, reel);
      return less && { ...less, stops: { day, count: count + 1 } };
    });
    return back || already ? 'back' : many ? 'many' : null;
  }

  /**
   * Closes account `id`: its email address, plan and days go at once. Only how many reels it made, and in which day or
   * month, stays under its id (a hash of the address), so closing it and signing in again makes no new room, and how
   * many times it signed out, one more, so no cookie from before works again once it is opened again. It gives what it paid until then (`pay`), or null.
   */
  async close(id) {
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{32}$/.test(id)) return null;
    let paid = null;
    const closed = await this.#change(id, ({ closed: already, made, outs, pay }) => {
      if (already) return null;
      paid = pay ?? null;
      return { closed: true, made: made ?? { period: '', count: 0 }, outs: (outs ?? 0) + 1 };
    });
    return closed ? paid : null;
  }

  /**
   * Whether account `id` is to be told by email that it has made every reel of its `allowance` ({ most, period, from }): once a month at
   * most, a month paid for (`from`) being one of its own, and never where they want no such email, or nobody has checked the address. Nor where
   * that is not what they have any more, as they paid for more while the last was made: "All 2 made. Want more now?" came four seconds after
   * "Thank you. £1 paid." (24 Dec 2026). Told from then on, so it is asked only to tell them.
   */
  usedUp(id, { most, period, from = null }) {
    const month = period === 'paid' ? `paid ${from}` : periodOf(this.now(), 'month');
    const has = (account) => (period === 'paid' ? account.pay?.from === from : !this.paid(account));
    return this.#change(id, (account) => (account.closed || account.quiet || account.unchecked || account.told === month || !has(account) || this.made(account, { period }) < most ? null : { ...account, told: month }));
  }

  /** Stops every email to account `id` but those to sign in and about money, as the way to in each asks (stopsOf, letters.mjs): of the account it has gone into since, if it has. False where there is none. */
  async stopMails(id) {
    const found = (await this.db.get(`accounts/${id}`))?.data;
    if (found?.to) return this.stopMails(found.to);
    if (!found || found.closed) return false;
    await this.mails(id, { news: false, used: false });
    return true;
  }

  /** How many new reels `account` (find's) has made in this `period`. */
  made(account, { period }) {
    if (period === 'paid') return account.pay?.count ?? 0;
    return account.made?.period === periodOf(this.now(), period) ? account.made.count : 0;
  }
}

/** `email`, sealed with `secret` so that only the service can read it or make one: for a sign-in link. */
function seal(secret, email) {
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', sealKey(secret), iv);
  const sealed = Buffer.concat([cipher.update(email, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), sealed]).toString('base64url');
}

/** The address seal() sealed, or null for anything else. */
function unseal(secret, value) {
  try {
    const bytes = Buffer.from(String(value ?? ''), 'base64url');
    if (bytes.length < 29) return null;
    const decipher = createDecipheriv('aes-256-gcm', sealKey(secret), bytes.subarray(0, 12));
    decipher.setAuthTag(bytes.subarray(12, 28));
    return Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

const sealKey = (secret) => createHash('sha256').update(`sign-in links:${secret}`).digest();

/** How long an address whose emails are held back is said to be one: its owner may have it put right by then, and only one that arrives, or a sign-in, says so sooner. */
const CAME_BACK_MS = 90 * 86_400_000;

/**
 * Sign-in links, each with a number to type instead, kept in `db` for half an hour (SIGN_IN_MS): every one sent to an
 * address in that time works, until one of them is used, which uses them all. A slow email asked for again, then
 * opened, was told its number was "not right" and its link had run out while only the newest worked (people hunt,
 * 18 Dec 2026). Only hashes of each link's code and number are kept (`live`), under a hash of the address: the address
 * itself is sealed in the link (with `secret`), or typed again with the number, so nothing asked for and never used
 * leaves an address behind. Each address is sent no more than EMAILS_AN_HOUR in an hour and EMAILS_A_DAY in a day.
 *
 * Each number has NUMBER_TRIES wrong tries of its own, the oldest's used first, so the newest, typed rightly, works. They were
 * the address's, begun again only by another email: with an hour's three sent and five slips made, the box said to use the
 * newest, and refused it (24 Dec 2026). So whoever guesses has at most NUMBER_TRIES for every email sent, as before: 15 in an
 * hour, and 30 in a day.
 * The record's own `tries`, written as 0, is for the service as it was before that, which counts from it, if it is ever put back (rollback.mjs).
 */
export class SignIns {
  constructor({ db, secret, now = () => Date.now() }) {
    if (!secret || String(secret).length < 32) throw new Error('sign-in links need a secret of at least 32 letters (PIXELREEL_DOOR_SECRET)');
    Object.assign(this, { db, secret: String(secret), now });
  }

  /**
   * A new link for `email` (emailOf): { code, number, back }, the code for the link, the six-digit number for the email, and whether one sent there before came back (became).
   * Throws an AccountError when that address has been sent enough for now, `sent` where the last one sent still works, so that its number can be typed.
   */
  async ask(email, again = true) {
    const id = accountIdOf(email.key), at = this.now(), doc = `signins/${id}`;
    const found = await this.db.get(doc);
    const sent = (found?.data.sent ?? []).filter((time) => time > at - 86_400_000);
    const still = this.#still(found), held = found?.data.back, keeps = held?.at > at - CAME_BACK_MS, back = keeps && held.of === hashOf(`${id}:${email.to}`);
    const enough = (words, good = still === 'number') => Object.assign(new AccountError(words), good ? { sent: true, ...(back ? { back } : {}) } : {});
    if (sent.length && sent.at(-1) > at - EMAIL_GAP_MS) throw enough(EMAIL_SAYS.often, true);
    const { most, wait } = this.#wait(sent);
    if (wait) throw enough(EMAIL_SAYS.many(most, wait, still));
    const code = randomBytes(24).toString('base64url'), number = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const live = [...this.#live(found), { link: hashOf(code), number: hashOf(`${id}:${number}`), until: at + SIGN_IN_MS, tries: 0 }];
    const data = { live, spent: this.#live(found, 'spent'), tries: 0, sent: [...sent, at], ...(keeps ? { back: held } : {}) };
    if (!(await (found ? this.db.put(doc, data, { version: found.version }) : this.db.create(doc, data)))) {
      if (again) return this.ask(email, false);   // it changed as it was read, by another ask, which says so, or by what became of the last (became), which is no reason to send none
      throw enough(EMAIL_SAYS.often, true);
    }
    return { code: `${id}.${code}.${seal(this.secret, email.to)}`, number, back };
  }

  /**
   * Whether Resend holds back every email to `address` from now on (`held`), as it tells (mailed.mjs): it answers each as sent all the same, so the next asked for says so (ask). One that arrived
   * takes that away again (`held` false), as does signing in by one. Kept only with a sign-in asked for by email, by the print of the address as it was typed: jo+shop@ sent back says nothing of jo@.
   */
  async became(address, held, again = true) {
    const { key, to } = emailOf(address), id = accountIdOf(key), doc = `signins/${id}`, found = await this.db.get(doc), of = hashOf(`${id}:${to}`);
    if (!found || (!held && found.data.back?.of !== of)) return;
    if (held && !this.#live(found).length && (await this.db.get(`accounts/${id}`))?.data.closed) return;   // the email that says their account is closed, sent back: they are asking for nothing
    const data = { ...found.data, back: { at: this.now(), of } };
    if (!held) delete data.back;
    if (!(await this.db.put(doc, data, { version: found.version })) && again) await this.became(address, held, false);   // it changed as it was read
  }

  /** Account `id` is closed: that emails to it were held back goes with it, and so does any way in that was sent and not used. When some were sent stays, so that closing one is no way to have more sent. */
  async closed(id, again = true) {
    const doc = `signins/${id}`, found = await this.db.get(doc);
    if (!found || (!found.data.back && !this.#live(found).length)) return;
    const data = { ...found.data, live: [] };
    delete data.back;
    if (!(await this.db.put(doc, data, { version: found.version })) && again) await this.closed(id, false);
  }

  /** Takes back the last link asked for `email`: its email could not be sent, so it does not count. */
  async unask(email) {
    const doc = `signins/${accountIdOf(email.key)}`, found = await this.db.get(doc);
    if (found) await this.db.put(doc, { sent: found.data.sent.slice(0, -1), tries: 0, live: this.#live(found).slice(0, -1), spent: this.#live(found, 'spent'), ...(found.data.back ? { back: found.data.back } : {}) }, { version: found.version });
  }

  /**
   * The links of a sign-in record (`found`, as db.get gave it) that have not run out: [{ link, number, until, tries }], oldest
   * first; with `which` 'spent', those used up by a sign-in that would not have run out yet, so a link or number of
   * theirs says it was used, not that it ran out (tabs hunt F2, 18 Dec 2026).
   */
  #live(found, which = 'live') {
    const at = this.now(), data = found?.data ?? {};
    // a record from before several were kept held one, as link, number and until
    const kept = Array.isArray(data[which]) ? data[which] : which === 'live' && data.link ? [{ link: data.link, number: data.number, until: data.until }] : [];
    // and one from before each number had tries of its own held them for all
    return kept.filter((one) => one && one.until >= at && one.link && one.number).map((one) => ({ ...one, tries: one.tries ?? data.tries ?? 0 }));
  }

  /** What still signs somebody in, of the newest email in `found`: its 'number', only its 'button', with that number's tries used up, or '' once it has run out. */
  #still(found) {
    const newest = this.#live(found).at(-1);
    return !newest ? '' : newest.tries < NUMBER_TRIES ? 'number' : 'button';
  }

  /** How long until an address that was sent emails at each of `sent` may be sent another, and how many (`most`) it had when it reached its limit: { most, wait }, with a `wait` of 0 where it may be now. */
  #wait(sent) {
    const at = this.now(), until = (most, ms) => ({ most, wait: Math.max(0, (sent.at(-most) ?? -Infinity) + ms - at) });
    const day = until(EMAILS_A_DAY, 86_400_000), hour = until(EMAILS_AN_HOUR, 3_600_000);
    return day.wait > hour.wait ? day : hour;   // the longer: three sent as the day's first ran out are an hour's own wait
  }

  /**
   * The address a link's `code` was sent to, using the link up: or null if it is not one, or has run out. Throws an
   * AccountError that says so where it, or another of its address's links, was used to sign in already.
   */
  async byLink(code, again = true) {
    const [id, secret, sealed, ...more] = String(code ?? '').split('.');
    if (more.length || !/^[A-Za-z0-9_-]{32}$/.test(id ?? '') || !/^[A-Za-z0-9_-]{32}$/.test(secret ?? '')) return null;
    const email = unseal(this.secret, sealed);
    if (!email || accountIdOf(emailOf(email).key) !== id) return null;
    const found = await this.db.get(`signins/${id}`), hashed = hashOf(secret);
    if (!this.#live(found).some((one) => sameHash(one.link, hashed))) {
      if (this.#live(found, 'spent').some((one) => sameHash(one.link, hashed))) throw new AccountError(EMAIL_SAYS.used);
      return null;
    }
    if (await this.#use(id, found)) return email;
    return again ? this.byLink(code, false) : null;   // the record changed as it was read (another press, say): read it again, once
  }

  /**
   * The same for the `number` in the email sent to `email` (emailOf): null if it is wrong, which is one of the tries of the
   * oldest number that has any left. Throws an AccountError that says so where it has run out, was used, or its tries are used
   * up: told it was wrong, somebody who typed the right one 40 minutes on checked it and typed it again (time hunt, 18 Dec 2026).
   * A try is written down before it is answered: where another got there first, the record is read again and this one counts too.
   */
  async byNumber(email, number) {
    const id = accountIdOf(email.key), doc = `signins/${id}`, typed = String(number ?? '').replace(/\s/g, ''), hashed = hashOf(`${id}:${typed}`);
    for (let again = 0; again < 5; again++) {
      const found = await this.db.get(doc);
      if (!found) return null;
      const live = this.#live(found), of = (links) => links.find((one) => sameHash(one.number, hashed));
      const right = of(live), counts = live.find((one) => one.tries < NUMBER_TRIES);
      if (!right && of(this.#live(found, 'spent'))) throw new AccountError(EMAIL_SAYS.used);
      if (!live.length) throw new AccountError(EMAIL_SAYS.numberGone);
      if (!counts) {
        const { wait } = this.#wait(found.data.sent ?? []);
        throw new AccountError(wait ? EMAIL_SAYS.held(wait) : EMAIL_SAYS.tries);
      }
      if (!/^\d{6}$/.test(typed)) return null;   // no number is like it, so it guesses at none
      if (right?.tries < NUMBER_TRIES) {
        if (await this.#use(id, found)) return email.to;
        continue;
      }
      counts.tries++;
      if (!(await this.db.put(doc, { ...found.data, live }, { version: found.version }))) continue;
      if (right) throw new AccountError(EMAIL_SAYS.older);
      return null;
    }
    throw new AccountError(EMAIL_SAYS.busy);
  }

  /** Uses up every link of account `id` (codes and numbers), keeping them as spent: true if this did, false if another got there first. */
  #use(id, found) {
    const spent = [...this.#live(found, 'spent'), ...this.#live(found)];
    return this.db.put(`signins/${id}`, { sent: found.data.sent ?? [], tries: 0, live: [], spent }, { version: found.version });
  }
}

/** A signed value: `words` and the service's signature of them, which nobody without `secret` can make. */
const signed = (secret, words) => `${words}.${createHmac('sha256', secret).update(words).digest('base64url')}`;

/** The words a signed value (signed) holds, if `secret` signed them; else null. */
export function unsigned(secret, value) {
  const text = String(value ?? ''), at = text.lastIndexOf('.');
  if (at < 1) return null;
  const words = text.slice(0, at);
  return sameHash(signed(secret, words), text) ? words : null;
}

/**
 * Sessions: the cookie a signed-in browser holds, `v2.<account id>.<outs>.<until>.<signature>`, which says whose it is,
 * until when, and how many times the account had signed out when it was made (Accounts' `outs`): it works only while
 * that is still so, so signing out ends every copy of it, one taken from the browser too.
 */
export class Sessions {
  constructor({ secret, secure = true, now = () => Date.now() }) {
    if (!secret || String(secret).length < 32) throw new Error('signing in needs a secret of at least 32 letters (PIXELREEL_DOOR_SECRET)');
    Object.assign(this, { secret: String(secret), secure, now });
  }

  /** The Set-Cookie that signs a browser in to account `id`, which has signed out `outs` times. */
  cookie(id, outs = 0) {
    const until = this.now() + SIGNED_IN_DAYS * 86_400_000;
    return cookieLine(ACCOUNT_COOKIE, signed(this.secret, `v2.${id}.${outs}.${until}`), { days: SIGNED_IN_DAYS, secure: this.secure });
  }

  /**
   * The Set-Cookie that renews a request's signed-in cookie for SIGNED_IN_DAYS from now, if it is good and was made or
   * renewed more than RENEW_MS ago; else null. Read from the cookie alone, nothing asked of the database: one from before
   * its account signed out is renewed as it is, still ended (Door.who).
   */
  renewed(req) {
    const words = unsigned(this.secret, cookiesOf(req)[ACCOUNT_COOKIE]);
    const [v, id, outs, until, ...more] = words?.split('.') ?? [];
    if (v !== 'v2' || more.length || !/^[A-Za-z0-9_-]{32}$/.test(id ?? '') || !/^\d{1,9}$/.test(outs ?? '')) return null;
    const left = Number(until) - this.now();
    return left > 0 && left < SIGNED_IN_DAYS * 86_400_000 - RENEW_MS ? this.cookie(id, Number(outs)) : null;
  }

  /** The Set-Cookie that signs it out. */
  out() {
    return cookieLine(ACCOUNT_COOKIE, '', { days: 0, secure: this.secure });
  }

  /**
   * What a request's cookie says: { id, outs }, the account it is signed in to and how many times that had signed out,
   * if its signature is good and it has not run out; else null. Whether the account has signed out since is the door's
   * to ask (Door.who).
   */
  of(req) {
    const words = unsigned(this.secret, cookiesOf(req)[ACCOUNT_COOKIE]);
    const [v, id, outs, until, ...more] = words?.split('.') ?? [];
    return v === 'v2' && !more.length && /^[A-Za-z0-9_-]{32}$/.test(id ?? '') && /^\d{1,9}$/.test(outs ?? '') && Number(until) > this.now() ? { id, outs: Number(outs) } : null;
  }

  /** `words` signed, for a cookie of the service's own that must not be changed (the state of a Google sign-in). */
  sign(words) {
    return signed(this.secret, words);
  }

  /** The words a value signed by sign() holds, or null. */
  read(value) {
    return unsigned(this.secret, value);
  }
}

/** The cookies a request came with, by name. One that is not encoded as the service encodes its own (a stray %) is kept as it came. */
export function cookiesOf(req) {
  const found = {};
  for (const part of String(req.headers?.cookie ?? '').split(';')) {
    const at = part.indexOf('=');
    if (at <= 0) continue;
    const value = part.slice(at + 1).trim();
    try { found[part.slice(0, at).trim()] = decodeURIComponent(value); } catch { found[part.slice(0, at).trim()] = value; }
  }
  return found;
}

/** A Set-Cookie line: only the site's own pages can read or send it (HttpOnly, SameSite=Lax), kept for `days` (0 takes it away). */
export const cookieLine = (name, value, { days, secure = true, path = '/' }) => `${name}=${encodeURIComponent(value)}; Path=${path}; Max-Age=${Math.round(days * 86400)}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;

/** How many emails Resend's free plan sends in a UTC day, those that arrive counted too, where PIXELREEL_MAILS_A_DAY says no other number; and how much of them has gone, in hundredths, when the site's owner is told (MailBudget's `near`). */
export const MAILS_A_DAY = 100, MAILS_NEAR = [60, 90];
/** How many of `perDay` have gone when they are told. */
export const mailsNear = (perDay = MAILS_A_DAY) => MAILS_NEAR.map((part) => Math.ceil(perDay * part / 100));

/** How much of a day's emails may have gone before each kind stops: what matters most goes on longest. The last few are for those about money alone, as whoever paid is owed a word of it; signing in goes on until then, but for the many who ask from one connection (`crowd`, EMAILS_ALWAYS in door.mjs). */
const ROOM = { money: 1, 'sign-in': 0.95, welcome: 0.8, crowd: 0.6, other: 0.6 };

/**
 * The day's emails, everyone's together (sign-in numbers, those about money, Message in a Bottle's, the day's summary), as
 * Resend's free plan counts them: at most `perDay` (100) in a UTC day. Each kind may go only while fewer than its part of them
 * have (ROOM): so on a busy day the news and notes stop first, then welcomes, then signing in, which has other ways, and the last are kept
 * for those about money, which wait for the next day once those have gone too (Post.money, letters.mjs). take(kind) counts one and says if it may go. Each day's are kept in `db`
 * (days/<day>: mails), so a restart does not forget them. `near(many)` is told as a day first reaches each of MAILS_NEAR, once a
 * day by whichever copy of the service marks it first; of two reached at once, only the last.
 */
export class MailBudget {
  constructor({ db = null, perDay = MAILS_A_DAY, near = () => {}, now = () => Date.now(), log = () => {} }) {
    Object.assign(this, { db, perDay, near, now, log, nears: mailsNear(perDay) });
    this.days = new Map();
  }

  async #today() {
    const day = periodOf(this.now());
    if (!this.days.has(day)) {
      this.days.clear();
      this.days.set(day, (this.db ? this.db.get(`days/${day}`) : Promise.resolve(null)).then((found) => ({ mails: Number(found?.data.mails) || 0 })));
    }
    try {
      return { day, counts: await this.days.get(day) };
    } catch (err) {
      this.days.delete(day);
      throw err;
    }
  }

  /** Counts one email of `kind`: false if it may not be sent, else what to give giveBack() if it then is not. */
  async take(kind = 'other') {
    const { day, counts } = await this.#today();
    if (counts.mails >= this.perDay * ROOM[kind]) return false;
    await this.#add(day, counts, 1);
    return { day, kind };
  }

  /** Whether one of `kind` might go now. It counts nothing. */
  async room(kind) {
    return (await this.#today()).counts.mails < this.perDay * ROOM[kind];
  }

  /** Counts one email that arrived, which Resend counts as it does one sent, however many have gone. */
  async arrived() {
    const { day, counts } = await this.#today();
    await this.#add(day, counts, 1);
  }

  /** `by` more of `day`'s emails, whose count so far is `counts`: what every copy of the service has counted, where the database says so. */
  async #add(day, counts, by) {
    counts.mails += by;
    try {
      const all = await this.db?.add(`days/${day}`, { mails: by });
      if (all?.mails > counts.mails) counts.mails = all.mails;
    } catch (err) { this.log(`door: the day's emails could not be counted in the database: ${err.message}`); }
    this.#tellNear(day, counts).catch((err) => this.log(`door: that the day's emails are running out could not be told: ${err.message}`));
  }

  async #tellNear(day, counts) {
    const many = this.nears.findLast((one) => counts.mails >= one);
    if (!many || counts.told >= many) return;
    counts.told = many;
    // marked by adding one, so of any that mark it at once only one is told it came to one
    const marked = await this.db?.add(`days/${day}`, { [`mails_${many}`]: 1 });
    if (!(marked?.[`mails_${many}`] > 1)) await this.near(many, { of: this.perDay, last: many === this.nears.at(-1) });
  }

  /**
   * What becomes of the one take() counted (`taken`) once its mail() has thrown `err`: one surely not sent is taken back, and where
   * Resend says the day's emails have all gone, though fewer were counted here, they have, for everybody who asks after.
   */
  async refused(taken, err) {
    if (!err?.full) { if (err?.unsent) await this.giveBack(taken); return; }
    const { day, counts } = await this.#today();
    if (counts.mails < this.perDay) await this.#add(day, counts, this.perDay - counts.mails);
  }

  /**
   * Takes back the one email take() counted (`taken`, what it gave), on the day it was counted: it was surely not sent.
   * Each one Resend refused used up the day, so an hour of its trouble left nobody a sign-in email (outside hunt, 18 Dec 2026).
   */
  async giveBack(taken) {
    if (!taken) return;
    const counts = await this.days.get(taken.day)?.catch(() => null);
    if (counts) counts.mails = Math.max(0, counts.mails - 1);
    await this.db?.add(`days/${taken.day}`, { mails: -1 }).catch((err) => this.log(`door: an email not sent could not be taken off the day's in the database: ${err.message}`));
  }

  /** `mail` (as message-in-a-bottle/mail's resend() makes) held to this budget as `kind`: past it, it throws, and nothing is sent. */
  wrap(mail, kind = 'other') {
    return async (message) => {
      if (!(await this.take(kind))) throw new Error(`no more emails today (of ${this.perDay} a day, the last ${Math.round(this.perDay * (1 - ROOM[kind]))} kept for what matters more)`);
      return mail(message);
    };
  }
}

/** Answers that come from a gateway in front of Resend that gave up waiting on it, which may have taken the email all the same. */
const MAYBE_TAKEN = [502, 504, 522, 524];

/** How long a sign-in email may take to reach Resend before it is given up on: with none, a stuck Resend held the Send button five minutes (outside hunt, 18 Dec 2026). */
export const MAIL_MS = 10_000;

/**
 * A `mail(message)` through Resend for the emails of accounts (letters.mjs), { to, subject, text, html, headers, tag }, `tag` the kind Resend says it was as it tells what became of it (mailed.mjs), with the API
 * `key` of the account whose sending domain `from` is on, and a reply to one goes to `replyTo`: each is given up on after `ms`, and
 * carries an Idempotency-Key made from it, so Resend never sends the same email twice, but for one that is to be sent again though it says the same (`once`, Post in letters.mjs). What it throws says whether the
 * email surely did not go (`unsent`: Resend answered, and not with a yes), or may have (no answer, a line that dropped, or
 * a gateway that gave up waiting on Resend: MAYBE_TAKEN), when its number and link must stay good, as it may yet arrive; and
 * whether the emails of the day, or the month, have all gone (`full`), by Resend's own count.
 * Resend's own faults (500) are taken as not sent: an hour of them counted as sent would leave a school no email.
 */
export function signInSender({ key, from, replyTo = null, fetch = globalThis.fetch, ms = MAIL_MS }) {
  return async ({ to, subject, text, html, headers, tag, once = '' }) => {
    const body = JSON.stringify({ from, ...(replyTo ? { reply_to: [replyTo] } : {}), to: [to], subject, text, ...(html ? { html } : {}), ...(headers ? { headers } : {}), ...(tag ? { tags: [{ name: 'kind', value: tag }] } : {}) });
    let answered = null, full = false;
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST', body, signal: AbortSignal.timeout(ms),
        headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', 'idempotency-key': createHash('sha256').update(`${body}${once}`).digest('base64url') }
      });
      answered = res.status;
      if (!res.ok) {
        const why = await res.text().catch(() => '');
        full = answered === 429 && /"(daily|monthly)_quota_exceeded"/.test(why);
        throw new Error(`Resend would not send it: ${res.status} ${why.slice(0, 300)}`);   // never its subject, which may have the number in it
      }
      return { id: (await res.json().catch(() => null))?.id ?? null };
    } catch (err) {
      const said = err?.name === 'TimeoutError' || err?.cause?.name === 'TimeoutError' ? `Resend did not answer in ${ms / 1000} s` : err?.message ?? String(err);
      throw Object.assign(new Error(said, { cause: err }), { unsent: answered !== null && !MAYBE_TAKEN.includes(answered), full });
    }
  };
}
