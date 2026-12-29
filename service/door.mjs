// The front door: what stands between a visitor and a new reel the website pays for, behind one switch
// (PIXELREEL_DOOR=1), off unless set. Saved reels, the things to try, reel pages and videos never meet it. In order:
//   1. The robot check (robot.mjs): the page sends a token from Cloudflare's Turnstile, which the service checks before
//      anything is spent. The browser button cannot run one, so its reels are counted as those of somebody without an account.
//   2. Who is asking: a free account (accounts.mjs, signed in with Google or an emailed link), or nobody in particular.
//   3. Their allowance, each a setting of how many new reels in a day or a month: a plan's for an account (PLAN_FREE
//      for a free one), and for nobody in particular, counted on the device (a cookie listing the reels it made) and,
//      for that day only, on the internet connection (a few, as a home, a school or a phone network share one). Unset,
//      as live is, there is none, and the hour's and the day's limits that were there before still hold (limits.mjs),
//      the day's until there is a safety stop (triesPerDay).
//      Past it, somebody without an account is asked to make a free one, never turned away.
//   4. The money (money.mjs): the free pot that reels for people without an account come out of (past it, they too are
//      asked to make an account), and the day's safety stop in pounds that nothing passes, whoever pays (till.mjs).
// docs/service.md, "The front door", says what each setting does, and docs/deploy.md how to switch it on.
import { AccountError, accountIdOf, Accounts, cookieLine, cookiesOf, didYouMean, EMAIL_SAYS, emailOf, mailable, MailBudget, meantBy, noMoreToday, periodOf, QUIET_A_DAY, Sessions, SignIns, STOPS_A_DAY } from './accounts.mjs';
import { readBody } from './body.mjs';
import { endFor, ENDING_BYTES, Endings } from './ending.mjs';
import { createGoogle, GOOGLE_UNCHECKED } from './google.mjs';
import { asItIs } from './keep-awake.mjs';
import { keepKeys, KEYS_BYTES, keysOf } from './keys.mjs';
import { createLetters, Post, stopsWho } from './letters.mjs';
import { connectionOf } from './limits.mjs';
import { AccountReels, REELS_BYTES, whoseMark } from './mine.mjs';
import { HOLD } from './money.mjs';
import { createRobotCheck, isTestSecret, isTestSiteKey } from './robot.mjs';
import { counterOf, DAY, dayStart } from './tally.mjs';
import { whereOf } from './try.mjs';
import { ACCOUNT_FULL_SAYS, CLOSE_NOT_IN_SAYS, DOOR_LOST_SAYS, ROBOT_SAYS, SIGN_UP_SAYS, SIGNED_SAYS } from '../site/js/door.js';
import { COMPANIES, createFacebook, createMicrosoft, createPending, WayError } from './ways.mjs';
import { ENDING_SAYS, EndingError } from '../site/js/ending.js';
import { TILL_SAYS } from '../site/js/till.js';
import { BUSY_SAYS, dayEnds, FULL_SAYS, PAUSED_SAYS, periodEnds, RELOAD_SAYS } from '../site/js/given.js';

export { connectionOf };   // counted as every limit counts a visitor (limits.mjs)

/** The cookie that lists the new reels a device made without an account, in the allowance's day or month. */
export const MADE_COOKIE = 'pixelreel_made';

/**
 * How many new reels one internet connection may have without an account in a day, all its devices together, unless set: a class, and a few more. A school,
 * and thousands on one phone network, share an address, and with five the sixth of them was told to sign in at the first press of their life (24 Dec 2026).
 */
export const PER_CONNECTION = 40;

/** How many new accounts one internet connection may make in a day. */
export const ACCOUNTS_PER_CONNECTION = 200;

/**
 * And how many sign-in emails it may ask for: enough for a class, and never so many that one connection can leave nobody else any of the hundred a day there
 * are (MailBudget). Past the first EMAILS_ALWAYS each goes only while the day has most of its emails left ('crowd').
 */
export const EMAILS_PER_CONNECTION = 40, EMAILS_ALWAYS = 20;

/** How long after a month that is paid for ends the next one's reels are there, with a little over: Stripe makes its bill then, and asks the card for it about an hour later. */
export const ASKED_MS = 70 * 60_000;
const DAY_MS = 86_400_000;

/**
 * An allowance as set: "3/day" or "40/month", how many new reels in what period; null where it is unset (no limit).
 * Throws an Error for anything else, saying which setting is wrong.
 */
export function allowanceOf(value, name) {
  const said = String(value ?? '').trim();
  if (!said) return null;
  const found = /^(\d{1,6})\s*\/\s*(day|month)$/.exec(said);
  if (!found) throw new Error(`${name} must be a number of reels and a period, such as 3/day or 40/month, not "${said}"`);
  return { most: Number(found[1]), period: found[2] };
}

/** Pounds as set ("5", "2.50") as pence; null where it is unset. Throws for anything else. */
export function poundsOf(value, name) {
  const said = String(value ?? '').trim().replace(/^£/, '');
  if (!said) return null;
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(said)) throw new Error(`${name} must be pounds, such as 5 or 2.50, not "${value}"`);
  return Math.round(Number(said) * 100);
}

/** How many emails may go in a day, as set (`value`); undefined where it is not, or is no number of them, as on Resend's free plan: never the end of the door, through which whoever pays stops paying. */
export const mailsOf = (value, log = () => {}) => {
  const said = String(value ?? '').replace(/[\s,]/g, '');
  if (/^[1-9]\d{1,5}$/.test(said)) return Number(said);
  if (said) log(`PIXELREEL_MAILS_A_DAY must be a whole number of emails, such as 1000, not "${said}": 100 a day it is`);
  return undefined;
};

/**
 * The front door's settings, from `env`: null where it is off. Throws an Error that says what is missing or wrong, for
 * the service to say in its log, where it is switched on but cannot work: then it stays off, as live is now.
 */
export function doorSettings(env, log) {
  if (env.PIXELREEL_DOOR !== '1') return null;
  const need = (name) => {
    if (!env[name]) throw new Error(`${name} is not set`);
    return env[name];
  };
  const plans = {};
  for (const [name, value] of Object.entries(env)) {
    const plan = /^PIXELREEL_REELS_PLAN_([A-Z0-9_]{1,30})$/.exec(name)?.[1];
    if (plan) plans[plan.toLowerCase()] = allowanceOf(value, name);
  }
  plans.free ??= null;
  const connection = String(env.PIXELREEL_REELS_PER_CONNECTION ?? '').trim();
  if (connection && !/^\d{1,4}$/.test(connection)) throw new Error(`PIXELREEL_REELS_PER_CONNECTION must be a whole number, not "${connection}"`);
  const secret = need('PIXELREEL_DOOR_SECRET');
  if (secret.length < 32) throw new Error('PIXELREEL_DOOR_SECRET must be at least 32 letters long');
  const db = env.PIXELREEL_DOOR_DB === 'memory' ? { memory: true } : { project: need('PIXELREEL_FIRESTORE_PROJECT') };
  const sitekey = need('PIXELREEL_TURNSTILE_SITEKEY'), robotSecret = need('PIXELREEL_TURNSTILE_SECRET');
  // live (the image sets NODE_ENV=production), never Cloudflare's test keys, whose check passes everyone (or nobody), nor a
  // database in memory, which a restart empties and which two copies at once do not share (money.mjs): this machine's only
  if (env.NODE_ENV === 'production') {
    if (isTestSecret(robotSecret)) throw new Error('PIXELREEL_TURNSTILE_SECRET is one of Cloudflare\'s test keys, whose check passes everyone: set the site\'s own');
    if (isTestSiteKey(sitekey)) throw new Error('PIXELREEL_TURNSTILE_SITEKEY is one of Cloudflare\'s test keys: set the site\'s own');
    if (db.memory) throw new Error('PIXELREEL_DOOR_DB=memory keeps accounts and the day\'s money only until a restart: set PIXELREEL_FIRESTORE_PROJECT instead');
  }
  return {
    sitekey, robotSecret, secret, db,
    google: env.PIXELREEL_GOOGLE_CLIENT_ID || env.PIXELREEL_GOOGLE_SECRET ? { clientId: need('PIXELREEL_GOOGLE_CLIENT_ID'), clientSecret: need('PIXELREEL_GOOGLE_SECRET') } : null,
    facebook: env.PIXELREEL_FACEBOOK_APP_ID || env.PIXELREEL_FACEBOOK_SECRET ? { appId: need('PIXELREEL_FACEBOOK_APP_ID'), appSecret: need('PIXELREEL_FACEBOOK_SECRET') } : null,
    microsoft: env.PIXELREEL_MICROSOFT_CLIENT_ID || env.PIXELREEL_MICROSOFT_SECRET ? { clientId: need('PIXELREEL_MICROSOFT_CLIENT_ID'), clientSecret: need('PIXELREEL_MICROSOFT_SECRET') } : null,
    mailFrom: env.PIXELREEL_SIGN_IN_FROM || null,
    mails: mailsOf(env.PIXELREEL_MAILS_A_DAY, log),
    without: allowanceOf(env.PIXELREEL_REELS_WITHOUT_ACCOUNT, 'PIXELREEL_REELS_WITHOUT_ACCOUNT'),
    plans,
    perConnection: connection ? Number(connection) : PER_CONNECTION,
    pot: poundsOf(env.PIXELREEL_FREE_POT, 'PIXELREEL_FREE_POT'),
    stop: poundsOf(env.PIXELREEL_STOP, 'PIXELREEL_STOP')
  };
}

/**
 * Counts of something for each internet connection, for the UTC day only, in `counter` (a Tally's, tally.mjs, which
 * outlasts a restart and keeps a connection only as a number it shares with thousands of others; else in memory).
 */
class ByConnection {
  constructor(counter, now) {
    Object.assign(this, { counter, now });
  }

  count(address) { return this.counter.since(dayStart(this.now()) - 1, connectionOf(address)); }

  /** Counts one for `address`: what to give remove() to take that one back. */
  add(address) { return this.counter.add(connectionOf(address), this.now()); }

  /**
   * Takes back the one add() counted, and only it: taking back the connection's newest instead gave a reel begun before
   * midnight, failed after it, the new day's count (time hunt, 18 Dec 2026).
   */
  remove(counted) { this.counter.remove(counted); }
}

/**
 * How many reels a day go back because what was given could not be read: to an account, and to all without one on a connection, together. A class that
 * each pastes one link its teacher gave, to a page that wants signing in, has every one back.
 */
export const UNREAD_A_DAY = 10, UNREAD_PER_CONNECTION = PER_CONNECTION;

/** And how many Claude would not write, to one visitor: an account, or a device without one (Door.refused). */
export const REFUSED_A_DAY = 1;

const json = (res, status, value, headers = {}) => res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex, nofollow', ...headers }).end(JSON.stringify(value));

/** Whether `req` is somebody opening an address, and not a page's script asking for it: a browser says so, and an older one asks for a page. */
const opened = (req) => (req.headers['sec-fetch-mode'] ? req.headers['sec-fetch-mode'] === 'navigate' : /text\/html/.test(req.headers.accept ?? ''));

/** The reels listed in a device's cookie, for the period `now`: the ids, or none if they are for another day or month. */
export function madeOn(value, now) {
  const [period, ...ids] = String(value ?? '').split('.');
  return period === now ? ids.filter((id) => /^[A-Za-z0-9_-]{22}$/.test(id)) : [];
}

/**
 * The front door, from doorSettings' `settings`: `db` (db.mjs) keeps the accounts and the day's sums, `money` (money.mjs)
 * counts what is spent, `reels` says how each reel a device made went, `mail(message)` sends a sign-in email (resend(),
 * or a stand-in), and `budget` (MailBudget) keeps sign-in emails first: both send the rest of an account's emails too (letters.mjs). `robot`, `google`, `facebook` and `microsoft` may be
 * given, for tests; else they are made from the settings. `tally` (tally.mjs) keeps the day's counts for each connection where a restart cannot
 * forget them. `till` (till.mjs), where it is on, is where somebody signed in pays by the month for more, made from this door's
 * own accounts: till(accounts). `during(what, promise)` is told of the emails nobody waits for, so that the service stays awake until
 * they have gone (keep-awake.mjs). `owner` (owner.mjs), where there is one, is told of new accounts and payments. `secure` sends cookies only over https.
 */
export class Door {
  constructor({ settings, db, money = null, reels, baseUrl, mail, budget = new MailBudget({ db }), robot = null, google = undefined, facebook = undefined, microsoft = undefined, till = null, fit = null, owner = null, during = asItIs, fetch = globalThis.fetch, resolve = undefined, tally = null, now = () => Date.now(), log = () => {} }) {
    const secure = baseUrl.startsWith('https:');
    Object.assign(this, { settings, db, money, reels, baseUrl: baseUrl.replace(/\/$/, ''), mail, budget, resolve, now, log, secure, owner });
    this.origin = new URL(baseUrl).origin;
    this.sessions = new Sessions({ secret: settings.secret, secure, now });
    this.lists = new AccountReels({ db });   // the reels each account made or opened, for every device it is signed in on
    this.accounts = new Accounts({ db, lists: this.lists, now });
    // the emails an account is sent (letters.mjs): the till says when somebody has paid, or not
    this.during = during;
    this.tidied = new Map();   // the day each account was last looked over for reels that are gone (#forgetGone)
    const post = new Post({ accounts: this.accounts, mail, budget, secret: settings.secret, plan: (...who) => this.till?.more(...who) ?? null, owner, during, now, log });
    this.till = till?.(this.accounts, post) ?? null;
    post.letters = createLetters({ baseUrl: this.baseUrl, free: settings.plans.free, seller: this.till?.page.seller ?? null, who: Boolean(this.till?.page.who) });
    this.making = new Map();   // the reels of each account still being made here, and the email that waits for the last of them (under, over)
    this.post = post;
    this.paused = () => false;   // whether no reel can be written just now, which the service knows (createService)
    this.tries = null;           // and the day's number of reels, where there is one (RateLimit, limits.mjs)
    if (owner) owner.post = post;
    this.endings = new Endings({ db, fit, log });   // what members whose plan gives it have at the end of their reels
    this.signIns = new SignIns({ db, secret: settings.secret, now });
    this.robot = robot ?? createRobotCheck({ secret: settings.robotSecret, hostname: new URL(baseUrl).hostname, fetch, now, log });
    // the companies somebody may sign in with (ways.mjs), by name: only those switched on, in the order their buttons are shown
    const made = (given, set, create) => (given !== undefined ? given : set ? create({ ...set, baseUrl, sessions: this.sessions, fetch, secure, now }) : null);
    this.ways = new Map(Object.entries({ google: made(google, settings.google, createGoogle), facebook: made(facebook, settings.facebook, createFacebook), microsoft: made(microsoft, settings.microsoft, createMicrosoft) }).filter(([, way]) => way));
    this.pending = createPending({ sessions: this.sessions, secure, now });   // whoever came from one with an address to prove
    this.connections = new ByConnection(counterOf(tally, 'door-reels', DAY, now), now);    // new reels without an account, for the day
    this.quietBy = new ByConnection(counterOf(tally, 'door-quiet', DAY, now), now);        // those that showed who to ring, and so are not counted (unlisted)
    this.unreadBy = new ByConnection(counterOf(tally, 'door-unread', DAY, now), now);      // those given back as nobody could read what was given, or no whole reel was written of it (mayGoBack)
    this.refusedBy = new ByConnection(counterOf(tally, 'door-refused', DAY, now), now);    // those given back as Claude would not write them (refused)
    this.emailsBy = new ByConnection(counterOf(tally, 'door-emails', DAY, now), now);      // sign-in emails asked for
    this.joinedBy = new ByConnection(counterOf(tally, 'door-accounts', DAY, now), now);    // accounts made
  }

  /**
   * What the pages are told (sitePage, service/site.mjs): the robot check's site key, the companies to sign in with (`ways`), and
   * whether somebody without an account may be asked to make one (an allowance without one, or a free pot), which the
   * box's promise under it says, and a free account's allowance (`free`: { most, period }, or null for none), which the
   * account panel says it gives; whether people are counted for the owner's numbers (`counts`, numbers.mjs), and how many emails a day there may be, where it is set (`mails`); whether hello@ goes through the email company (`hello`, hello.mjs); and the till's own (`till`, Till.page), where it is on.
   */
  get page() {
    return { sitekey: this.settings.sitekey, ways: [...this.ways.keys()], signUp: Boolean(this.settings.without) || (Boolean(this.money) && this.settings.pot !== null), free: this.settings.plans.free ?? null, ...(this.owner ? { counts: true, ...(this.settings.mails ? { mails: this.settings.mails } : {}) } : {}), ...(this.hello ? { hello: true } : {}), ...(this.till ? { till: this.till.page } : {}) };
  }

  /** The allowance of `account`'s plan: a plan not set is held to a free account's. One that pays has its month's (`until` and `from` say which), and, where it has stopped paying and so that is its last, what a free account gets after it (`then`), and the time zone its days are said in (`zone`). */
  allowanceOf(account) {
    if (this.till && this.accounts.paid(account)) {
      const { until, from, state, zone } = account.pay, free = this.settings.plans.free?.most;
      return { most: this.till.reelsOf(account), period: 'paid', until, from, ...(zone ? { zone } : {}), ...(state === 'on' ? { goes: true } : {}), ...(free && ['ends', 'over'].includes(state) ? { then: free } : {}) };
    }
    return Object.hasOwn(this.settings.plans, account.plan) ? this.settings.plans[account.plan] : this.settings.plans.free;
  }

  /** Whether `account` is a paying member's: on a plan that is not the free one, with a number of its own set. */
  #member(account) {
    return Boolean(this.till && this.accounts.paid(account)) || account.plan !== 'free' && Object.hasOwn(this.settings.plans, account.plan) && this.settings.plans[account.plan] !== null;
  }

  /** The account a request is signed in to, or null: none, or its cookie is from before the account last signed out. `buying` is Till.fresh's. */
  async who(req, { buying = false } = {}) {
    const session = this.sessions.of(req);
    const account = session ? await this.accounts.find(session.id) : null;
    if (!account || (account.outs ?? 0) !== session.outs) return null;
    return this.till ? this.till.fresh(account, { buying }) : account;
  }

  /** Whether a request comes from a device that was signed in until its account signed out on another: its cookie is good, and from before that. */
  async #outElsewhere(req) {
    const session = this.sessions.of(req), account = session ? await this.accounts.find(session.id) : null;
    return Boolean(account) && (account.outs ?? 0) > session.outs;
  }

  /** { closed } for a request whose account was deleted while it was signed in to it, by the mark its own devices have for it, {} for any other: the answer to deleting it may never have come. */
  async #closedHere(req) {
    const session = this.sessions.of(req);
    return session && (await this.accounts.closedOver(session.id, session.outs)) ? { closed: whoseMark(session.id) } : {};
  }

  /** The headers that renew a signed-in visitor's cookie on a visit to one of the site's pages (Sessions.renewed): none if it needs none. */
  renewal(req) {
    const cookie = this.sessions.renewed(req);
    return cookie ? { 'set-cookie': cookie, 'cache-control': 'private, no-cache' } : {};
  }

  /** How a device's own reels made without an account stand: { ids, counted }, `counted` leaving out those failed through no doing of theirs, and those that showed who to ring (unlisted). */
  async #device(req, period) {
    const ids = madeOn(cookiesOf(req)[MADE_COOKIE], periodOf(this.now(), period));
    let counted = 0;
    for (const id of ids) {
      const status = await this.reels.status(id).catch(() => null);
      if (!(status?.state === 'failed' && status.givenBack) && !this.reels.isUncounted(status)) counted++;   // one deleted still counts, or deleting would make room
    }
    return { ids, counted, period };
  }

  /**
   * Whether a new reel may be begun for request `req` from `caller` (its address), and counts it if so: { admitted }, to
   * give begun() once it is begun or release() if it is not (`member` true for a paying member, whom the hour's limit does
   * not hold); or { refused: { status, body } } to answer with. `button`:
   * asked by the browser button, which cannot run the robot check nor hold a cookie. `hold` is the most it may cost, in pence. `quiet` is the id
   * it is to have where what was typed plainly is somebody's own trouble (putsAway, moment.mjs): it is not counted, nor turned away for want of
   * one left, QUIET_A_DAY times a day (`admitted.quiet`).
   */
  async admit(req, { caller, button = false, hold = HOLD.question, quiet = null }) {
    const refuse = (status, body) => ({ refused: { status, body } });
    const none = {
      stop: () => refuse(503, { error: FULL_SAYS, full: true, back: dayEnds(this.now()) }),
      paused: () => refuse(503, { error: PAUSED_SAYS, full: true, paused: true })
    };
    // asked to sign in only where that would get them one: told "Sign in to make more." on a day whose reels were all made,
    // somebody did, and was told there were none (24 Dec 2026)
    const signUp = async (error) => none[await this.noneNow()]?.() ?? refuse(401, { error, signup: true });
    if (!button) {
      // A page that has the robot check always says so (throughDoor in site/js/door.js), with an empty one for a thing to try. One
      // that says nothing was opened while the door was off: a tab left open as the door was switched on, or an app a phone kept.
      // Told to try again, its visitor would fail at every press (bug hunt, 18 Dec 2026), so it is asked to reload, as an old page is.
      if (req.headers['x-reel-check'] === undefined) return refuse(409, { error: RELOAD_SAYS });
      const checked = await this.robot(req.headers['x-reel-check'], { address: caller, action: 'make' });
      if (!checked.ok) return refuse(403, { error: checked.why === 'unreached' ? ROBOT_SAYS.unreached : ROBOT_SAYS.check, check: true });
    }
    const admitted = { account: null, member: false, taken: null, period: null, quiet: null, device: null, connection: null, ticket: null, caller, counted: caller };
    try {
      // an account that cannot be read just now (the database out of reach) is counted as a visitor without one: fail
      // safe, as their device, their connection and the free pot then bound it, but nobody turned away for it
      let account = null;
      if (!button) account = await this.who(req).catch((err) => { this.log(`door: an account could not be read, so its visitor is counted as one without: ${err.message}`); return null; });
      const allowance = account ? this.allowanceOf(account) : null;
      if (account && allowance) {
        const counting = { ...allowance, at: this.now() };   // when, so that it is given back to the month it was counted in
        if (quiet && await this.accounts.quietly(account.id, { reel: quiet }).catch(() => false)) admitted.quiet = quiet;
        const taken = admitted.quiet ? null : await this.accounts.take(account.id, counting).catch((err) => { this.log(`door: an account's reels could not be counted, so its visitor is counted as one without: ${err.message}`); return null; });
        if (taken === false) {
          return refuse(429, { error: ACCOUNT_FULL_SAYS[allowance.period], full: true, account: true, back: this.#refilled(allowance) });
        }
        if (taken) admitted.taken = counting; else if (!admitted.quiet) account = null;
      }
      if (account) {
        admitted.account = account.id;
        admitted.member = this.#member(account);
        admitted.period = allowance?.period ?? null;
        admitted.counted = `account ${account.id}`;   // the hour's limit counts the account, not its connection (limits.mjs)
      } else if (this.settings.without && quiet && this.#mayBeQuiet(caller)) {
        Object.assign(admitted, { quiet, quietBy: this.quietBy.add(caller) });
      } else if (this.settings.without) {
        const { most, period } = this.settings.without;
        if (!button) {
          admitted.device = await this.#device(req, period);
          if (admitted.device.counted >= most) return await signUp(SIGN_UP_SAYS.more);
        }
        if (this.connections.count(caller) >= this.settings.perConnection) return await signUp(admitted.device?.counted ? SIGN_UP_SAYS.more : SIGN_UP_SAYS.one);
        admitted.connection = this.connections.add(caller);
      }
      if (this.money) {
        const held = await this.money.hold(hold, { free: !account });
        if (held.refused) {
          this.release(admitted);
          if (held.refused === 'pot') return await signUp(SIGN_UP_SAYS.one);
          if (held.refused === 'stop') return none.stop();
          if (held.refused === 'busy') return refuse(503, { error: BUSY_SAYS, full: true, busy: true });   // with the ready reels offered (notes.js)
          return none.paused();
        }
        admitted.ticket = held.ticket;
      }
      return { admitted };
    } catch (err) {
      this.log(`door: a reel could not be let in: ${err.message}`);
      this.release(admitted);
      return refuse(503, { error: DOOR_LOST_SAYS, full: true, paused: true });
    }
  }

  /** Why nobody can have a new reel made just now, whatever they pay: 'stop' with the day's money spent or its reels all made, 'paused' while none can be written, or null. The step before Pay says it, and whoever would be asked to sign in for one. */
  async noneNow() {
    if (this.paused()) return 'paused';
    const [day, spent] = await Promise.all([this.tries?.none(), this.money?.full(HOLD.question).catch(() => false)]);
    return day ?? (spent ? 'stop' : null);
  }

  /** The reel `admitted` was let in for is begun, as `id`: the headers to answer with (the device's cookie, with it listed). */
  begun(admitted, id) {
    if (admitted.ticket) this.money.bind(admitted.ticket, id);
    if (!admitted.device) return {};
    const { ids, period } = admitted.device;
    return this.#lists([...ids.slice(-40), id], period);
  }

  /** The header that has a device's cookie list `ids` as the reels made on it in this `period`. */
  #lists(ids, period) {
    return { 'set-cookie': cookieLine(MADE_COOKIE, [periodOf(this.now(), period), ...ids].join('.'), { days: period === 'month' ? 32 : 2, secure: this.secure }) };
  }

  /**
   * What the page is told of the reel just begun for a visitor without an account: `last`, when more come (as `back` says it), if it
   * was the last their device may make until then, so that the box beside it says what the next asks of them (askHtml, joining.mjs), else null.
   */
  told(admitted) {
    if (!admitted.device) return {};
    const { counted, period } = admitted.device;
    return { last: counted + 1 >= this.settings.without.most ? periodEnds(period, this.now()) : null };
  }

  /**
   * What goes with the answer for reel `id` when it is told a second time, its first telling lost on the way (one press, handleTry
   * in server.mjs): { headers, told }, as begun() and told() gave them. The cookie that lists it on a device without an
   * account was lost with that answer. Nothing is counted: it was, as the reel was begun.
   */
  async again(req, id) {
    if (!this.settings.without || await this.who(req).catch(() => null)) return { headers: {}, told: {} };
    const status = await this.reels.status(id);
    if (status?.copy || this.reels.isUncounted(status)) return { headers: {}, told: {} };   // `copy`, one that was ready: it was never counted
    const { ids, counted, period } = await this.#device(req, this.settings.without.period), listed = ids.includes(id);   // it had come, and only the rest was cut off
    const admitted = { device: { ids: ids.filter((one) => one !== id), counted: counted - (listed ? 1 : 0), period } };
    return { headers: this.begun(admitted, id), told: this.told(admitted) };
  }

  /**
   * Puts a reel just begun ({ id, title, key }) on the list of the account it was counted against, for whichever device they next open Your reels on: the page
   * does so too, once it hears of it (together.js), and one whose answer was lost, on a phone or in a window that keeps nothing, never did.
   */
  async listed(admitted, { id, title, key }) {
    if (!admitted?.account) return;
    try { await this.lists.add(admitted.account, { reels: [{ id, title, key, made: this.now() }] }); } catch (err) { this.log(`door: a reel could not be put on its account's list: ${err.message}`); }
  }

  /**
   * Reel `id` is about somebody's own trouble: it goes off the list of the account it was counted against, and so off every device's, and off the
   * count, `counted` being what that was (admit, or countedOf): unless whoever made it has asked to keep it (keepAway, site/js/mine.js). Once,
   * and QUIET_A_DAY times a day (Accounts.quietly); without an account, for each connection (`caller`, known only to the copy that let it in).
   */
  async unlisted(counted, id) {
    if (!counted) return;
    const { account, taken, connection, caller } = counted;
    try {
      if (account && !(await this.lists.takeOff(account, id, this.now()))) return;
    } catch (err) { this.log(`door: a reel could not be taken off its account's list: ${err.message}`); }
    try {
      if (account ? !taken || !(await this.accounts.quietly(account, { reel: id, taken })) : !connection || !caller || !this.#mayBeQuiet(caller)) return;
      Object.assign(counted, { taken: null, connection: null, quiet: id });   // nothing is left to give back
      if (!account) {
        this.quietBy.add(caller);
        this.connections.remove(connection);
      }
      await this.reels.uncount(id);
    } catch (err) { this.log(`door: a reel could not be taken off its account's count: ${err.message}`); }
  }

  /** Whether one more reel that showed who to ring, made without an account from `caller` today, may go uncounted. */
  #mayBeQuiet(caller) {
    return this.quietBy.count(caller) < QUIET_A_DAY;
  }

  /**
   * Whether the reel `admitted` was counted for goes back, where the page, the photo or the paper given could not be read, or no whole reel came back: UNREAD_A_DAY for
   * an account, wherever it is, and UNREAD_PER_CONNECTION for whoever has none. Any more count as every reel does. Counts it if so.
   */
  mayGoBack(admitted) {
    const who = admitted?.account ? `account ${admitted.account}` : admitted?.caller;
    if (!who) return true;
    if (this.unreadBy.count(who) >= (admitted.account ? UNREAD_A_DAY : UNREAD_PER_CONNECTION)) return false;
    this.unreadBy.add(who);
    return true;
  }

  /**
   * Claude would not write reel `id`, which `admitted` was counted for: whether that one goes back, REFUSED_A_DAY to a visitor. 'back' if so, 'kept' if it counts as every reel
   * does, or null where nothing was counted, or by the connection alone. Each was paid for, so without an account it goes back to the device and never to the connection: a
   * device that forgets what it made is a new visitor, and the connection's own number then holds them all, as it did. A device is known by the first reel it still lists.
   */
  refused(admitted, id) {
    const { account, taken, device } = admitted ?? {};
    if (account ? !taken : !device) return null;
    const who = account ? `account ${account}` : `device ${device.ids[0] ?? id}`;
    if (this.refusedBy.count(who) >= REFUSED_A_DAY) return 'kept';
    this.refusedBy.add(who);
    if (!account) admitted.connection = null;   // nothing for giveBack to take off it
    return 'back';
  }

  /** Lets go of everything `admitted` counted: its reel was never begun. */
  release(admitted) {
    if (!admitted) return;
    this.giveBack(admitted);
    if (admitted.quietBy) this.quietBy.remove(admitted.quietBy);
    if (admitted.quiet && admitted.account) this.accounts.notQuiet(admitted.account, admitted.quiet).catch((err) => this.log(`door: a reel never begun could not be forgotten: ${err.message}`));
    if (admitted.ticket) this.money.end(admitted.ticket);
  }

  /**
   * Gives back what `admitted` counted against the visitor: its reel was begun, but failed through no doing of theirs. A device's cookie leaves it out by itself (givenBack, Reels.fail). Resolves to whether it could be. `id` is the reel's, once it has one:
   * where its account cannot be reached just then, it is tried again behind until it can be, and the reel says so then. It was asked once, and a member was left
   * a reel short for one that nobody could watch (25 Dec 2026). An account is given a reel back once, however often it is asked (Accounts.giveBack).
   */
  async giveBack(admitted, id = null) {
    if (!admitted) return true;
    const { account, taken, connection } = admitted;
    Object.assign(admitted, { taken: null, connection: null, back: true });
    if (connection) this.connections.remove(connection);
    if (!taken) return true;
    const give = () => this.accounts.giveBack(account, taken, id);
    try {
      await give();
      return true;
    } catch (err) {
      this.log(`door: a reel could not be given back to its account${id ? ', and is tried again until it can' : ''}: ${err.message}`);
      if (id) {
        this.during('a reel being given back', this.reels.untilTaken(give, this.reels.againMs).then(() => this.reels.update(id, { givenBack: true })).then(() => this.log(`${id}: given back to its account now`),
          (last) => this.log(`${id}: could not be given back to its account: ${last.message}`)));
      }
      return false;
    }
  }

  /**
   * What `admitted` counted against the visitor, to be kept with its reel until it can be watched (Reels.begin): what giveBack() takes,
   * in this copy of the service or the next. Null where nothing was counted. A connection is only the number it shares with thousands (tally.mjs).
   */
  countedOf({ account, taken, connection }) {
    if (taken) return { account, taken: { period: taken.period, at: taken.at, ...(taken.from ? { from: taken.from } : {}) } };
    return connection ? { connection } : null;
  }

  /**
   * Reel `id` was stopped by whoever asked for it (request `req`), before it was written: gives back what it was `counted` against
   * (countedOf), as "Stop and change my question" left nobody a reel to ask the changed question with, and said nothing of it (four of four
   * testers, 24 Dec 2026). { headers, told } to answer with: `told.stopped` is { back } if it was given back, else { back: false, most } where
   * they have stopped `most` today, each with how many are `left` where that can be said, and `last` as told() says it. Without an account it
   * stays counted against the connection, which so says how often it can be done; an account's stops are counted (Accounts.stopped). One that was
   * not to be counted (`notCounted`, unlisted) goes from the device's cookie, whenever it is deleted, as one that is gone would count again.
   */
  async stopped(req, id, counted, { notCounted = false } = {}) {
    const nothing = { headers: {}, told: {} };
    try {
      if (notCounted && this.settings.without) {
        const { ids, period } = await this.#device(req, this.settings.without.period);
        if (ids.includes(id)) return { headers: this.#lists(ids.filter((one) => one !== id), period), told: {} };
      }
      const theirs = counted?.account ?? (await this.who(req))?.id;
      if (theirs) await this.accounts.forgetQuiet(theirs, [id]).catch((err) => this.log(`door: what is kept of a deleted reel could not be let go of: ${err.message}`));   // what it was counted as is given back all the same
      if (!counted) return nothing;
      const account = counted.account ? null : await this.who(req);
      if (counted.account) {
        const how = await this.accounts.stopped(counted.account, counted.taken, id);
        if (!how) return nothing;
        const now = await this.who(req), allowance = now?.id === counted.account ? this.allowanceOf(now) : null;
        const left = allowance ? { left: Math.max(0, allowance.most - this.accounts.made(now, allowance)) } : {};
        return { headers: {}, told: { stopped: how === 'back' ? { back: true, ...left } : { back: false, most: STOPS_A_DAY, ...left } } };
      }
      if (!this.settings.without) return nothing;
      const { most, period } = this.settings.without, { ids, counted: made } = await this.#device(req, period), listed = ids.includes(id);
      const left = most - made + (listed ? 1 : 0);
      return {
        headers: listed ? this.#lists(ids.filter((one) => one !== id), period) : {},
        told: { stopped: { back: true, ...(account ? {} : { left: Math.max(0, left) }) }, ...(left > 0 ? { last: null } : {}) }
      };
    } catch (err) {
      this.log(`door: a reel that was stopped could not be given back: ${err.message}`);
      return nothing;
    }
  }

  /** Reel `id`, counted against the account `admitted` names, is being made: nobody is told they have made all of a month's until it can be watched, or has failed (over). */
  under(admitted, id) {
    if (!admitted?.account || !admitted.taken) return;
    if (!this.making.has(admitted.account)) this.making.set(admitted.account, { ids: new Set(), due: null });
    this.making.get(admitted.account).ids.add(id);
  }

  /** Reel `id` can be watched, has failed, or is deleted: the email that waited for the last of its account's goes, if they are all made still (written). */
  over(id) {
    for (const [account, { ids, due }] of this.making) {
      if (!ids.delete(id) || ids.size) continue;
      this.making.delete(account);
      due?.();
    }
  }

  /**
   * The reel `admitted` was let in for, `id`, is written, asked for from `place`, in time zone `zone` (whereOf): the last of a month's is said by
   * email (Post.used), once none of theirs is still being made (over): sent as one was written, "All 2 made" went to somebody whose
   * other one then failed, and so had one left (24 Dec 2026). And not until it is `known` whether it is to count at all (unlisted): an email cannot
   * be called back. The owner's numbers count it, unless whoever asked is not to be `counted`.
   */
  written(admitted, { id = null, place = null, zone = null, counted = true, known = null } = {}) {
    if (!admitted?.account || !(admitted.taken || admitted.quiet)) return;
    this.owner?.reeled(this.accounts, admitted.account, { paid: (admitted.period ?? admitted.taken?.period) === 'paid', counted });
    if (!admitted.taken) return;
    const { account, taken } = admitted, making = this.making.get(account), say = () => Promise.resolve(known).then(() => this.post.used(account, taken, place, zone));
    if (making?.ids.has(id)) making.due = say; else say();
  }

  /**
   * What the plan of whoever asks for a reel (request `req`) gives that reel, for Reels.begin: { first, end }, to be read before
   * the others waiting, and to end with their own name and logo (endFor; `end` is null where it ends as every reel does); or
   * null for nobody signed in, or a plan without it. What cannot be read is left out: their reel is made all the same.
   */
  async ownOf(req) {
    if (!this.till) return null;
    try {
      const account = await this.who(req);
      if (!account || !this.till.ownOf(account)) return null;
      return { first: true, end: endFor(await this.endings.of(account.id), { alone: this.till.settings.alone }) };
    } catch (err) {
      this.log(`door: what a member's plan gives their reel could not be read: ${err.message}`);
      return null;
    }
  }

  /**
   * GET and POST /account/end: what a member has at the end of their reels, to see and to change ({ name, web, logo }, as
   * Endings.set takes them). `ours` says "Made with Pixel Reel" is under it, for the panel to draw it as it will be. Whoever's plan
   * for it has ended (`over`) sees what is kept of theirs, and takes it off, all at once: a business's name was kept with nowhere left to
   * take it off, though the privacy page said until they did (24 Dec 2026).
   */
  async #ending(req, res) {
    if (req.method === 'POST' && !this.own(req)) { json(res, 403, { error: 'Ask from the Pixel Reel website.' }); return; }
    const account = await this.who(req);
    // signed out on another device since, which is not to be told that what they pay for is not theirs
    if (!account) { req.resume(); json(res, 401, { error: TILL_SAYS.out }); return; }
    const over = !this.till.ownOf(account), shown = (ending) => json(res, 200, { ...ending, ours: !this.till.settings.alone, ...(over ? { over } : {}) });
    if (over && !(await this.endings.kept(account.id))) { req.resume(); json(res, 403, { error: ENDING_SAYS.plan }); return; }
    if (req.method === 'GET') { shown(await this.endings.of(account.id)); return; }
    const given = await this.body(req, ENDING_BYTES);
    if (!given || typeof given !== 'object') { json(res, 413, { error: ENDING_SAYS.logo }); return; }
    if (over) {
      if (given.name || given.web || given.logo !== null) { json(res, 403, { error: ENDING_SAYS.plan }); return; }
      await this.endings.forget(account.id);
      shown(await this.endings.of(account.id));
      return;
    }
    try {
      shown(await this.endings.set(account.id, given));
    } catch (err) {
      if (!(err instanceof EndingError)) throw err;
      json(res, 422, { error: err.message });
    }
  }

  /**
   * The reels kept with an account (AccountReels, mine.mjs; site/js/together.js on its devices): GET /account/reels, and POST
   * with what a device knows that the account does not, { reels, gone }. Each answers with the list as it then is.
   */
  async #reels(req, res) {
    if (req.method === 'POST' && !this.own(req)) { json(res, 403, { error: 'Ask from the Pixel Reel website.' }); return; }
    const account = await this.who(req);
    if (!account) { req.resume(); json(res, 401, { error: CLOSE_NOT_IN_SAYS, signedIn: false }); return; }
    this.during('what is kept of deleted reels being let go of', this.#forgetGone(account).catch((err) => this.log(`door: what is kept of deleted reels could not be let go of: ${err.message}`)));
    if (req.method === 'GET') { json(res, 200, await this.lists.of(account.id)); return; }
    const given = await this.body(req, REELS_BYTES);
    if (!given || typeof given !== 'object') { json(res, 400, { error: DOOR_LOST_SAYS }); return; }
    const list = await this.lists.add(account.id, given);
    // one that showed who to ring, and so was not counted, is once whoever made it presses Keep it
    for (const reel of Array.isArray(given.reels) ? given.reels : []) {
      if (reel?.kept && account.quietly?.some((one) => one.reel === reel.id && one.as === 'quiet')) await this.accounts.kept(account.id, reel.id, this.allowanceOf(account));
    }
    json(res, 200, list);
  }

  /**
   * Has `account` name no reel that showed who to ring (Accounts.quietly) once it is gone, wherever it was deleted: on a device that was signed out nobody said whose it was. Looked for once a day, and never of
   * today's, as one of those may not be begun yet. A reel only put away, off their list, is there still, and Keep it counts it.
   */
  async #forgetGone(account) {
    const day = periodOf(this.now(), 'day'), old = (account.quietly ?? []).filter((one) => one.day !== day);
    if (!old.length || this.tidied.get(account.id) === day) return;
    if (this.tidied.size > 10_000) this.tidied.clear();
    this.tidied.set(account.id, day);
    const gone = await Promise.all(old.map(({ reel }) => (reel ? this.reels.status(reel).then((status) => !status, () => false) : true)));
    if (gone.includes(true)) await this.accounts.forgetQuiet(account.id, old.filter((one, i) => one.reel && gone[i]).map(({ reel }) => reel));
  }

  /** A POST from the website's own page, as /try takes one: true if it is. */
  own(req) {
    return req.headers.origin === this.origin && (!req.headers['sec-fetch-site'] || req.headers['sec-fetch-site'] === 'same-origin');
  }

  /** What a POST says, as JSON: null for more than `most` bytes, or anything else. */
  async body(req, most = 4096) {
    try { return JSON.parse(await readBody(req, most)); } catch { return null; }
  }

  /**
   * When an account whose `allowance` is all made gets more: with the next month paid for, or the calendar's; none where a month past its end waits on its card. Of a plan that `goes` on, once that is near enough to be said by its hour (backWhen, given.js), when
   * its card will have paid: Stripe asks it about an hour after the month ends, and told "from 10:13 am" they came back to none, and no word of when (25 Dec 2026).
   */
  #refilled({ period, until, goes = false }) {
    if (period !== 'paid') return periodEnds(period, this.now());
    const comes = goes && until - this.now() < 2 * DAY_MS ? until + ASKED_MS : until;
    return comes > this.now() ? comes : undefined;
  }

  /** Whether another account may be made from `caller` today. */
  #room(caller) {
    return this.joinedBy.count(caller) < ACCOUNTS_PER_CONNECTION;
  }

  /**
   * Signs in the owner of `email` (emailOf), who typed its number or opened its link, on this response: the account, and the
   * cookies to set. Null if too many accounts were made from `caller` today. `news`, whether they ticked the box for emails
   * about new things; `from`, who a company said they are, where they came from one and this is the address to prove (#asked).
   */
  async #signIn(email, caller, { news = false, from = null } = {}) {
    if (!(await this.accounts.find(accountIdOf(email.key))) && !this.#room(caller)) return null;
    const account = from ? await this.accounts.prove(from.id, email, from.company, { news: news || from.news }) : await this.accounts.signIn(email, 'email', { news });
    return this.#signed(account, from?.company ?? 'email', caller);
  }

  /** Who a company said is in this browser (createPending), where `company` is the page's own word that this is that step, and `email` the address they are to prove, or one they are typing as it gave none. */
  #asked(req, email, company = '') {
    const from = this.pending.of(req);
    return from && from.company === company && (!from.address || from.address === accountIdOf(email.key)) ? from : null;
  }

  /** `account`, signed in to `via`: { account, cookies }, counted if it is new. */
  #signed(account, via, caller) {
    if (account.new) {
      this.joinedBy.add(caller);
      this.log(`door: a new free account, by ${via}`);
      this.post.welcome(account);   // and nobody waits for it
    } else if (account.proved) this.post.welcome(account);   // counted as they came, and not written to until now
    return { account, cookies: [this.sessions.cookie(account.id, account.outs ?? 0), this.pending.done()] };
  }

  /**
   * The front door's own addresses: GET /account (who is signed in, and what they have left), POST /account/email (send a
   * sign-in link), POST /account/in (use one, or its number), POST /account/out, /emails, /prove and /stop, and GET /account/google and its way back, and
   * the same for each other company (ways.mjs). True if `path` was one of them.
   */
  async handle(req, res, path, { caller }) {
    if (!/^\/account(\/|$)/.test(path) || path === '/account/delete') return false;   // a page of words, as any other (DOOR_PAGES, site.mjs)
    try {
      await this.#route(req, res, path, caller);
    } catch (err) {
      this.log(`door: ${req.method} ${path}: ${err.message}`);
      if (!res.headersSent) json(res, 503, { error: DOOR_LOST_SAYS });
    }
    return true;
  }

  async #route(req, res, path, caller) {
    if (this.till && (await this.till.handle(req, res, path, { door: this, ...whereOf(req.headers), json }))) return;
    if (this.till?.page.own && path === '/account/end' && ['GET', 'POST'].includes(req.method)) { await this.#ending(req, res); return; }
    if (path === '/account/reels' && ['GET', 'POST'].includes(req.method)) { await this.#reels(req, res); return; }
    if (path === '/account/keys' && req.method === 'POST') {
      if (!this.own(req)) { req.resume(); json(res, 403, { error: 'Ask from the Pixel Reel website.' }); return; }
      const said = await this.body(req, KEYS_BYTES);
      if (!Array.isArray(said?.reels)) { json(res, 400, { error: 'That could not be read.' }); return; }   // and what was kept stays
      const { reels, cookie } = keepKeys(req, said, { secure: this.secure });
      json(res, 200, { made: reels }, { 'set-cookie': cookie });
      return;
    }
    if (path === '/account' && req.method === 'GET') {
      // typed by hand, and not asked by a page's script: their account's own page, and not a line of code (24 Dec 2026)
      if (opened(req)) { res.writeHead(303, { location: '/you', 'cache-control': 'no-store' }).end(); return; }
      const account = await this.who(req), allowance = account && this.allowanceOf(account), made = keysOf(req);   // `made`: for a browser that has forgotten its list (keys.mjs)
      const { place } = whereOf(req.headers), more = allowance && this.till?.offer(account, allowance.most, place);   // what they could buy, and for how much where they are
      const nomore = allowance && this.till?.nothingMore(account, allowance.most, place);   // and whether there is nothing to lead them to the plans for
      json(res, 200, account
        ? { signedIn: true, ...(made.length ? { made } : {}), email: account.email, of: whoseMark(account.id), ...(this.owner?.is(account) ? { owner: true } : {}), via: account.via, ...(account.joined === periodOf(this.now()) ? { joined: true } : {}), plan: account.plan, called: this.till && this.accounts.paid(account) ? account.pay.name : 'Free', ...(account.unchecked ? { unchecked: true } : { emails: { used: !account.quiet, news: Boolean(account.news) } }), ...(allowance ? { left: Math.max(0, allowance.most - this.accounts.made(account, allowance)), period: allowance.period, most: allowance.most, back: this.#refilled(allowance), ...(allowance.zone ? { zone: allowance.zone } : {}), ...(allowance.then ? { then: allowance.then } : {}) } : {}), ...(more ? { more } : {}), ...(nomore ? { nomore } : {}), ...(this.till && account.pay?.state === 'late' ? { late: account.pay.asking ? 'bank' : 'card' } : {}) }
        : { signedIn: false, ...((await this.#outElsewhere(req)) ? { elsewhere: true } : await this.#closedHere(req)), ways: [...this.ways.keys()], ...(made.length ? { made } : {}) });
      return;
    }
    const [, company, isBack] = /^\/account\/([a-z]+)(\/back)?$/.exec(path) ?? [], way = req.method === 'GET' && this.ways.get(company);
    if (way) {
      const query = new URL(req.url, this.baseUrl).searchParams;
      if (isBack) { await this.#back(req, res, company, query, caller); return; }
      const { location, cookie } = way.start(query.get('back'), { news: query.get('news') === '1', req });
      // whoever came from a company before them in this browser is forgotten
      res.writeHead(302, { location, 'set-cookie': [cookie, this.pending.done()], 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }).end();
      return;
    }
    // an email's way to stop them (letters.mjs): the page it opens asks for it (stop.js), or a mail program's own Unsubscribe, from
    // wherever it is, so what the link carries is all that is asked for. Only a POST stops them: opening the link here goes to the page
    if (path === '/account/stop') {
      const words = new URL(req.url, this.baseUrl).searchParams.get('who') ?? '', id = stopsWho(this.settings.secret, words);
      req.resume();
      if (req.method !== 'POST') res.writeHead(303, { location: `/stop#${id ? words : ''}`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }).end();
      else if (id && (await this.accounts.stopMails(id))) json(res, 200, { stopped: true });
      else json(res, 404, { error: DOOR_LOST_SAYS });
      return;
    }
    if (req.method !== 'POST' || !['/account/email', '/account/in', '/account/out', '/account/close', '/account/emails', '/account/prove'].includes(path)) { json(res, 404, { error: 'There is nothing here.' }); return; }
    if (!this.own(req)) { json(res, 403, { error: 'Ask from the Pixel Reel website.' }); return; }
    if (path === '/account/out' || path === '/account/close') {
      req.resume();
      // signing out ends every cookie of the account, a copy taken from this browser too; one already ended changes nothing
      const account = await this.who(req);
      if (!account && path === '/account/close') {
        // nothing closed, so never answered as if it were: the visitor signs in to close it (tabs hunt F4, 18 Dec 2026)
        json(res, 401, { error: CLOSE_NOT_IN_SAYS, signedIn: false, ...(await this.#closedHere(req)) }, { 'set-cookie': this.sessions.out() });
        return;
      }
      if (account && path === '/account/close') {
        const ended = await this.till?.close(account);   // what it pays ends first: if it cannot be, the account stays open, and says so
        await this.endings.forget(account.id);
        await this.lists.forget(account.id);
        const paid = await this.accounts.close(account.id);
        await this.signIns.closed(account.id).catch((err) => this.log(`door: what is kept of a closed account's emails could not be let go of: ${err.message}`));
        this.owner?.closed(account.id, paid);
        if (ended && !account.unchecked) this.post.closed(account, ended);
        this.log('door: an account closed');
        json(res, 200, { signedIn: false, ...(ended ? { ended } : {}) }, { 'set-cookie': [this.sessions.out(), this.pending.done()] });
        return;
      } else if (account) await this.accounts.signOut(account.id);
      json(res, 200, { signedIn: false }, { 'set-cookie': [this.sessions.out(), this.pending.done()] });
      return;
    }
    const body = await this.body(req);
    if (!body || typeof body !== 'object') { json(res, 400, { error: EMAIL_SAYS.bad }); return; }
    if (path === '/account/email') await this.#email(res, body, caller);
    else if (path === '/account/emails') await this.#mails(req, res, body);
    else if (path === '/account/prove') await this.#prove(req, res);
    else await this.#in(req, res, body, caller);
  }

  /**
   * Somebody back from `company` (its way's finish(), ways.mjs): signed in, on the page they left, which is told so in its address
   * (#in=, read by door.js: what a device had last seen may be out of date), or on that page with the panel open (#signed=, read
   * by door.js) saying what happened (SIGNED_SAYS): `off` where they pressed Cancel there, `no` where it did not work, `many`
   * where too many accounts were made here today, and `ask` where they have an address to prove (`to`, or none where it gave
   * none). Never a dead end, nor a line of code: the panel has the other ways in it.
   */
  async #back(req, res, company, query, caller) {
    const page = (back, how, more = {}) => `${back.split('#')[0]}#${new URLSearchParams({ signed: how, by: company, ...more })}`;
    const cookies = [this.ways.get(company).done(req, query)];
    let to = page('/', 'no');
    try {
      const who = await this.ways.get(company).finish(req, query), back = who.back;
      to = page(back, 'no');
      const { account, ask, full } = await this.accounts.signInBy(who, () => this.#room(caller));
      if (account) {
        cookies.push(...this.#signed(account, company, caller).cookies);
        to = `${back.split('#')[0]}#in=${company}`;
      } else if (full) to = page(back, 'many');
      else if (ask) {
        cookies.push(this.pending.cookie({ company, id: ask.id, address: ask.address, news: who.news }));
        to = page(back, 'ask', ask.to ? { to: ask.to } : {});
      }
    } catch (err) {
      // anything else, such as the accounts' database out of reach, is said as the company's own failure is, back on the page: a
      // browser that came here by Google's link was answered in JSON, a white page with a line of code (outside hunt, 18 Dec 2026)
      if (err instanceof WayError) to = page(err.back, err.cancelled ? 'off' : err.message === GOOGLE_UNCHECKED ? 'unchecked' : 'no');
      else if (err instanceof AccountError) to = page(to.split('#')[0], 'own');   // an address nobody keeps (emailOf): their own is asked for
      else this.log(`door: a sign-in with ${COMPANIES[company]} could not be finished: ${err.message}`);
    }
    res.writeHead(303, { location: to, 'set-cookie': cookies, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }).end();
  }

  /** POST /account/emails, { used, news }, each true or false: which emails they are sent (Accounts.mails), and none to an address nobody has checked. */
  async #mails(req, res, body) {
    const account = await this.who(req), given = Object.fromEntries(['used', 'news'].filter((one) => typeof body[one] === 'boolean').map((one) => [one, body[one]]));
    if (!account) { json(res, 401, { error: CLOSE_NOT_IN_SAYS, signedIn: false }); return; }
    if (account.unchecked || !Object.keys(given).length) { json(res, 422, { error: DOOR_LOST_SAYS }); return; }
    await this.accounts.mails(account.id, given);
    json(res, 200, { saved: true });
  }

  /**
   * POST /account/prove: somebody signed in by a company that has not checked their address (`unchecked`) is to prove it, or
   * another of theirs. Answers { company, to } for the panel to go on from, as it does for one come back from that company with
   * an address to prove (#back's `ask`): the number typed then takes their account into the one that address has (Accounts.prove).
   */
  async #prove(req, res) {
    const account = await this.who(req);
    if (!account) { json(res, 401, { error: DOOR_LOST_SAYS, signedIn: false }); return; }
    if (!account.unchecked) { json(res, 409, { error: DOOR_LOST_SAYS }); return; }
    json(res, 200, { company: account.via, to: account.email }, { 'set-cookie': this.pending.cookie({ company: account.via, id: account.id }) });
  }

  /** Somebody whose sign-in email there is no room for today, as `said` has it: sent on to the first company's button, where there is one (`instead`, its way), which the panel then shows alone. */
  #noRoom(said) {
    const [instead = null] = this.ways.keys();
    return Object.assign(new AccountError(noMoreToday(said, COMPANIES[instead])), { instead });
  }

  /** Sends a sign-in email, once the robot check is passed and the address is one an account may have. */
  async #email(res, body, caller) {
    const checked = await this.robot(body.check, { address: caller, action: 'email' });
    if (!checked.ok) { json(res, 403, { error: checked.why === 'unreached' ? ROBOT_SAYS.unreached : ROBOT_SAYS.check, check: true }); return; }
    const meant = meantBy(String(body.email ?? '').trim().toLowerCase().split('@')[1] ?? '');
    let email, cameBack;   // and whether one sent there before came back, or was marked as spam: it may never come, whatever Resend says of it
    try {
      // a slip in a mail company's name is asked about; sent again just as it was (`sure`), it is that, if email can reach it
      if (meant && body.sure !== true) throw new AccountError(didYouMean(meant));
      email = emailOf(body.email);
      if (!(await mailable(email.domain, this.resolve ? { resolve: this.resolve } : {}))) throw new AccountError(EMAIL_SAYS.nowhere);
      // a connection's limit says so, not that the address has had too many (outside hunt, 18 Dec 2026)
      const asked = this.emailsBy.count(caller), kind = asked < EMAILS_ALWAYS ? 'sign-in' : 'crowd';
      if (asked >= EMAILS_PER_CONNECTION) throw this.#noRoom(EMAIL_SAYS.fromHere);
      // counted before anything is waited for, and taken back where none is sent: 120 asked for at one moment each saw none before it, and one
      // connection had the whole day's emails (24 Dec 2026)
      const counted = this.emailsBy.add(caller), notSent = (err) => { this.emailsBy.remove(counted); throw err; };
      const { code, number, back } = await this.signIns.ask(email).catch(notSent), taken = await this.budget.take(kind).catch(notSent);
      cameBack = back;
      if (!taken) {
        await this.signIns.unask(email).catch(notSent);
        notSent(this.#noRoom(kind === 'crowd' ? EMAIL_SAYS.fromHere : EMAIL_SAYS.full));
      }
      try {
        // the box ticked, the company they came from, and the word of the tab that asks (tabWord, unsent.js) go with the link, as it opens a page of its own (door.js)
        const more = new URLSearchParams({ ...(this.ways.has(body.way) ? { by: body.way } : {}), ...(body.news === true ? { news: '1' } : {}), ...(/^[\w.]{1,40}$/.test(body.asker ?? '') ? { asker: body.asker } : {}) }).toString();
        await this.mail({ to: email.to, ...this.post.letters.signIn({ number, link: `${this.baseUrl}/#signin=${code}${more && `&${more}`}` }) });
      } catch (err) {
        if (!err?.unsent) {
          // No answer, or a line that dropped, does not mean it was not sent: its number and link stay good, and it counts,
          // as it may yet arrive. Taken back, the email that came said its number had run out (outside hunt, 18 Dec 2026).
          this.log(`door: a sign-in email may not have been sent: ${err?.message}`);
          json(res, 200, { sent: true, to: email.to, unsure: true, ...(cameBack ? { back: true } : {}) });
          return;
        }
        // surely not sent: nothing of it counts, the day's emails, the connection's and the address's
        this.log(`door: a sign-in email could not be sent: ${err.message}`);
        this.emailsBy.remove(counted);
        await this.budget.refused(taken, err);
        await this.signIns.unask(email);
        if (err.full) throw this.#noRoom(EMAIL_SAYS.full);
        json(res, 503, { error: DOOR_LOST_SAYS });
        return;
      }
    } catch (err) {
      if (!(err instanceof AccountError)) throw err;
      // sent a moment ago, or enough of them and the last still good: its number is waited for, so the page asks for it (tabs hunt F3, 18 Dec 2026: a tab reloaded
      // while the visitor read the email had nowhere to type it, and asking again only said to wait)
      if (meant && [didYouMean(meant), EMAIL_SAYS.throwaway, EMAIL_SAYS.nowhere].includes(err.message)) { json(res, 422, { error: didYouMean(meant), meant }); return; }
      json(res, 422, { error: err.message, ...(err.sent ? { sent: true, to: email.to, ...(err.back ? { back: true } : {}) } : {}), ...(err.instead ? { instead: err.instead } : {}) });
      return;
    }
    this.owner?.mailed('signin', 'sent', email.to);
    json(res, 200, { sent: true, to: email.to, ...(cameBack ? { back: true } : {}) });
  }

  /**
   * Signs in with a link's code, or the number from its email. A link or number used already, in a browser signed in to
   * its own account (the email's link tapped again, or its number typed in another tab), says it is signed in, as it is;
   * elsewhere, that it was used, not that it has run out (tabs hunt F2, 18 Dec 2026). `other` where somebody else is signed in there.
   */
  async #in(req, res, body, caller) {
    const byLink = typeof body.code === 'string';
    let address = null, said = null, id = null;
    try {
      if (byLink) {
        id = body.code.split('.')[0];
        address = await this.signIns.byLink(body.code);
      } else {
        const email = emailOf(body.email);
        id = accountIdOf(email.key);
        address = await this.signIns.byNumber(email, body.number);
      }
    } catch (err) {
      if (!(err instanceof AccountError)) throw err;
      said = err.message;   // used, run out, its tries used up, or no address at all, says so (SignIns.byLink, byNumber)
    }
    let other = false;
    if (!address && id) {
      const already = await this.who(req);
      other = Boolean(already) && already.id !== id;
      if (already && !other) { json(res, 200, { signedIn: true, email: already.email }); return; }
    }
    if (!address) { json(res, 422, { error: said ?? (byLink ? EMAIL_SAYS.gone : EMAIL_SAYS.number), ...(other ? { other } : {}) }); return; }
    const email = emailOf(address), signed = await this.#signIn(email, caller, { news: body.news === true, from: this.#asked(req, email, body.way) });
    if (!signed) { json(res, 429, { error: SIGNED_SAYS.many }); return; }   // the connection's new accounts, not the address's emails
    if (req.headers['x-reel-count'] !== 'off') this.owner?.mailed('signin', 'used', email.to);   // placeHeaders, place.js
    json(res, 200, { signedIn: true, email: signed.account.email }, { 'set-cookie': signed.cookies });
  }
}
