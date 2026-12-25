// The front door on the page (service/door.mjs), where the service has it on: its page says so on <html> (data-door,
// the robot check's site key). Asking for a new reel carries a token from Cloudflare's robot check (Turnstile), which
// most people never see: it is fetched as soon as somebody starts on the box, and shown only if Cloudflare wants a press.
// A reel kept ready needs none. And the account panel (#account): what somebody joins, a button for each company they may
// sign in with, or a link sent by email with a number to type. Signed in, what is theirs is on a page of its own (/you, you.js).
// The words here are the service's too.

import { deviceName } from './app.js';
import { countJoined, mention } from './count.js';
import { backWhen, untilWhen } from './given.js';
import { keptReels, letGoOf } from './kept.js';
import { bringBack, keepKeys } from './keys.js';
import { startPerson } from './menu.js';
import { awayMine, MINE_KEPT, MINE_LEARNT, MINE_TOGETHER, mineStorage, readMine, readWith, rememberMine, unreached, WRITING_TITLE } from './mine.js';
import { ANSWER_MS, reach } from './older.js';
import { hears } from './onepress.js';
import { placeHeaders, uncounted } from './place.js';
import { deviceStorage, MAY_CLOSE_MS, OUT_ELSEWHERE, tabStorage, toClose, toStop } from './stored.js';
import { claimWanted, forgetWords, SIGN_IN_KEEP_MS, tabWord } from './unsent.js';

/**
 * What the box says when the robot check did not pass, or could not be made: `blocked` where the page could not reach
 * Cloudflare at all, as a school's or an office's filter, or a blocker, stops it (outside hunt, 18 Dec 2026): "try again
 * in a minute" was said there at every press, for ever.
 */
export const ROBOT_SAYS = { check: 'That did not work. Try again.', unreached: 'That did not work. Try again in a minute.', blocked: 'This network blocks a check Pixel Reel needs. Try on another network.' };

/** What the box says as it opens the account panel: more reels need an account, or the day's free ones are gone. */
export const SIGN_UP_SAYS = { more: 'Sign in to make more.', one: 'Sign in to make one.' };

/** What each company somebody may sign in with is called (service/ways.mjs), in the order of their buttons. */
export const COMPANIES = { google: 'Google', facebook: 'Facebook', microsoft: 'Microsoft' };

/** What the account panel is called, and the way to it; and the account's own page (/you), where that way leads once signed in. */
export const PANEL_SAYS = { out: 'Join or sign in', in: 'Your account' };

/** What it says, and all it does, where the browser is set to refuse cookies: being signed in is one, so no way in could work. */
export const COOKIES_SAYS = 'Signing in needs one small cookie, and your browser is set to refuse them. Allow cookies for this site, then load this page again. Reels play without one.';

/**
 * What a free account gives, in words for its panel: "5 free reels every month." `free` is its plan's allowance as the
 * service is set (Door.page, service/door.mjs), never a number of the page's own; empty where it has none.
 */
export function offerSays(free) {
  if (!free || !Number.isInteger(free.most) || !['day', 'month'].includes(free.period)) return '';
  return `${free.most} free reel${free.most === 1 ? '' : 's'} every ${free.period}.`;
}

/**
 * What the panel adds where what is in the box is kept nowhere as its page goes, as words that bring up who to ring are not (unkept, notes.js; `leaves`): whoever pressed Google with "why does
 * my back hurt" typed came back to an empty box, and nothing said (25 Dec 2026).
 */
export const GOES_SAYS = 'With your email, what you wrote stays here. The other ways leave this page, and it goes.';
/** The same where their number may never come, and leaving is the way in (cameBackSays). */
export const COPY_SAYS = 'Copy what you wrote first. It goes when you leave this page.';

/** What it adds where what they asked for is made by itself once they are in (keepWanted, notes.js): of the box, or of a button beside a reel. Three of eight strangers who typed a question and met the panel thought it was lost (25 Dec 2026). */
export const MADE_SAYS = { box: 'What you wrote is kept. Your reel is made as soon as you sign in.', again: 'Your reel is made as soon as you sign in.' };

/**
 * What the panel says as it opens for somebody signed out: why it opened (`why`, what the box said: SIGN_UP_SAYS) and
 * what a free account gives (`offer`, offerSays), in one line: on a phone it covers the box, and the box's words with it
 * (people hunt, 18 Dec 2026). Opened from the menu, only what it gives.
 */
export function panelSays(why = '', offer = '') {
  if (!why || !offer) return why || offer;
  return `${why.replace(/\.$/, '')}: ${offer}`;
}

/**
 * How many new reels an account has left (`now`, GET /account's answer), as the pages say it to somebody signed in, each in the
 * places marked with its name (data-reels-left beside Make it; data-refilled and data-used on the home page with none left; the
 * others on the account page and the plans, member.mjs); with `none`, `paid` for a month paid for, `more` where they could buy more
 * (what the cheapest plan gives and costs where they are, Till.offer), `nomore` where the plans page has nothing for them (Till.nothingMore), `late` where this month's payment did
 * not go through, which only an email had told them, and a page they had no reason to open (25 Dec 2026), and `until` when it holds good no longer; null for an account
 * with no allowance. One who has stopped paying is told when what they paid for ends, and then (`then`) what a free account gets
 * (fresh eyes 6, 23 Dec 2026: it said a hundred more came).
 */
export function leftHere(now, at = {}) {
  if (!Number.isInteger(now?.left)) return null;
  const { left, most, back, period, called = 'Free', more = null } = now, when = backWhen(back, { ...at, kept: now.zone }), today = period === 'day', stopped = Number.isInteger(now.then), next = stopped ? now.then : most;
  const lasts = stopped && left > 0 && when ? `, until ${untilWhen(back, { ...at, kept: now.zone })}` : '', asked = at.now ?? Date.now();
  return {
    none: left === 0, paid: period === 'paid', more: Boolean(more), ...(now.nomore ? { nomore: true } : {}), ...(now.late ? { late: true } : {}),
    until: Number.isFinite(back) ? back : asked + LEFT_KEEP_MS, ...(when.endsWith(' tomorrow') ? { turns: new Date(asked).setHours(24, 0, 0, 0) } : {}),   // when that is today: drawn from here the next morning, it was a day late (boot.js)
    says: {
      'reels-left': `${left} reel${left === 1 ? '' : 's'} left`, refilled: when ? `${next} more ${when}` : 'No new reels left', used: `You made all ${most} ${today ? 'today' : 'this month'}.`,
      // "free" only where there are others to pay for
      'left-says': `${left || 'No'} ${more ? 'free ' : ''}reel${left === 1 ? '' : 's'} left${lasts || (today ? ' today' : ' this month')}`, 'left-more': when && !lasts ? `${next} more ${when}.` : '',
      'plan-more': more ? `Get ${more.reels} for ${more.price} a month.` : '',
      ...(now.late ? { 'reels-left': LATE_DO[now.late], used: LATE_USED[now.late], 'left-more': LATE_USED[now.late], 'late-do': LATE_DO[now.late] } : {}),
      'plan-name': called, 'plan-most': String(most), 'plan-period': today ? 'day' : 'month'
    }
  };
}

/** What somebody whose payment did not go through is told in the place of how many are left, as that lasts only days, and what to press: their card (`card`), or a yes to their bank (`bank`). */
const LATE_DO = { card: 'Change your card', bank: 'Say yes to your bank' }, LATE_USED = { card: 'Your card did not pay.', bank: 'Your bank wants to check it is you.' };

/** And with nothing to say, signed out or with no allowance: no number anywhere, and the plan as the page itself has it. */
const LEFT_UNSAID = { 'reels-left': '', refilled: '', used: '', 'left-says': '', 'left-more': '', 'plan-more': '', 'late-do': '' };

/** How long after it last asked who is signed in a page asks again, as somebody comes back to it. */
const ASK_AGAIN_MS = 3 * 60_000;

/** How long that is kept where there is no saying when more come (a month paid for whose card has failed). */
const LEFT_KEEP_MS = 24 * 60 * 60_000;

/** An email address to put on the page: too long for its line, it breaks after its @, and before a dot where that is not enough, not in the middle of a word. */
export function addressBits(email) {
  const at = email.lastIndexOf('@') + 1, where = document.createElement('span');
  const parts = (words) => (words.match(/\.?[^.]+|\./g) ?? []).flatMap((bit, n) => (n ? [document.createElement('wbr'), bit] : [bit]));
  where.className = 'whole'; where.append(...parts(email.slice(at)));
  return [...parts(email.slice(0, at)), where];
}

/** The root's marks of it, for site.css, as boot.js puts them there before the page is drawn: `data-left` none, `data-plan` paid, `data-more` where they pay for nothing and could buy more, `data-nomore` where there is nothing more to buy: on the biggest plan, or where none is sold, and `data-late` where their payment did not go through. */
export function markLeft(root, here) {
  for (const [name, value] of [['left', here?.none && 'none'], ['paid', here?.paid && 'yes'], ['more', here?.more && 'yes'], ['nomore', here?.nomore && 'yes'], ['unpaid', here?.late && 'yes']]) if (value) root.dataset[name] = value; else delete root.dataset[name];
}

/** Where this device keeps it (leftHere), for the next page to be drawn with it from the first (boot.js): never who the account is. */
export const REELS_LEFT = 'pixelreel-left';

/**
 * Where a device keeps when more new reels come to it without an account (a time), once its last until then is made: boot.js has
 * the page of a reel made here ask them to join beside it (`data-last`). `told` is what the service said as one was begun (Door.told).
 */
export const LAST = 'pixelreel-last';
export function keepLast(told, storage = deviceStorage()) {
  if (!('last' in told)) return;
  if (told.last) mention('last_free');
  try { if (told.last) storage.setItem(LAST, String(told.last)); else storage.removeItem(LAST); } catch { /* not asked, until they press Make it */ }
}

/** Where a tab says, once, that the reel it is going to was made straight after signing in (its `id`): boot.js has its page say "You're in." */
export const JOINED = 'pixelreel-joined';

/**
 * The number from the email in what was typed or pasted: its digits alone, six at most. The box took six letters of whatever was
 * pasted, so a space in front cost the number its last digit, and it was called wrong (fresh eyes 8, 23 Dec 2026). A digit is one in
 * any script: typed on an Arabic, Persian or Hindi keyboard, each went as it was typed, with no word why (24 Dec 2026).
 */
export const numberIn = (words) => (String(words).match(/\p{Nd}/gu) ?? []).map(digitOf).join('').slice(0, 6);

/**
 * The email address in what was typed or pasted, with the slips a thumb and a keyboard make taken out: the space a phone puts after a word it offered,
 * a comma for a dot, a full stop at the end, the name and arrows a contact is copied with, "at" and "dot" as they are spoken. The browser stops each before
 * this site hears of it, and an iPhone says only "Enter an email address" to somebody who just has (24 Dec 2026). What is still no address is left as it was typed.
 */
export function addressIn(words) {
  let one = String(words).replace(/[\u200b-\u200d\u2060\ufeff]/g, '').trim();
  one = (/<([^<>]+)>/.exec(one)?.[1] ?? one).trim().replace(/^mailto:/i, '').replace(/^["'\u2018\u201c]+|["'\u2019\u201d.,;:]+$/g, '').trim();
  if (!one.includes('@')) one = one.replace(/ at /i, '@').replace(/ dot /gi, '.');
  const [name, ...rest] = one.split(/ ?@+ ?/);
  if (rest.length !== 1) return words;
  one = `${name.replace(/ ?\. ?/g, '.')}@${rest[0].replace(/ ?[.,] ?/g, '.')}`;
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*$/.test(one) ? one : words;
}

/** Which of 0 to 9 a digit of any script is: each script's ten are in order and side by side, so it is how many come straight before it, less any whole tens. */
function digitOf(digit) {
  let before = 0;
  while (/\p{Nd}/u.test(String.fromCodePoint(digit.codePointAt(0) - before - 1))) before += 1;
  return before % 10;
}

export function sayJoined(id, tab = tabStorage()) {
  try { tab.setItem(JOINED, id); } catch { /* not said */ }
}

/** What the box says when an account has made all its new reels. */
export const ACCOUNT_FULL_SAYS = { day: 'That is all your new reels for today.', month: 'That is all your new reels for this month.', paid: 'That is all your new reels for this month.' };

/** The way to the plans, in words, where more may be paid for. */
export const PLANS_SAYS = 'Get more now';

/** After what `says` says to somebody whose account's new reels are all made, the way to more, where there is a till (`data-till`, accountPanelHtml in service/site.mjs) and more to be had (markLeft). A link and no more: nothing opens by itself, as an emergency may be said over the box. */
export function sayPlans(says, doc = globalThis.document) {
  if (doc.getElementById('account')?.dataset.till === undefined || doc.documentElement.dataset.nomore) return;
  says.append(' ', Object.assign(doc.createElement('a'), { className: 'mynotes-ready', textContent: PLANS_SAYS, href: '/plans' }));
}

/** What the account panel says when a sign-in email may not have gone (Resend did not answer): its number is still asked for. */
export const MAYBE_SENT_SAYS = 'If no email comes, send another.';
/** Of an address that Resend holds every email back from, as one came back for good or was marked as spam: it was told "Sent" each time (25 Dec 2026). */
export const cameBackSays = (to, google) => `Our emails to ${to} may not reach you. ${google ? 'Continue with Google, or write to' : 'Write to'} hello@pixelreel.pro.`;

/**
 * What is said when signing out, or deleting the account, was not done: `how` is 'offline' (no signal), 'unreached'
 * (Pixel Reel could not be reached) or 'failed' (it went wrong there). The page stays on the account, still signed
 * in: the panel these were in closed as if signed out, and the next person on a borrowed phone had the account (phones hunt F2, 18 Dec 2026).
 */
export function notDoneSays(how, { closing = false } = {}) {
  const why = { offline: 'You are not online.', unreached: 'Pixel Reel could not be reached.' }[how] ?? 'That did not work.';
  return `${why} ${closing ? 'Your account is not deleted yet. Try again in a minute.' : 'You are still signed in.'}`;
}

/** What is said where no answer came to deleting an account, and it cannot be asked either: never that it is still there, as it may not be. */
export const UNSURE_SAYS = 'No answer came. Your account may be deleted, or still here. Open this page again to see.';

/** Where this device remembers whether it was signed in last ('in' or 'out'), to show it on the keys to the panel as a page opens. */
export const ACCOUNT_SEEN = 'pixelreel-account';

/**
 * Has a page that shows somebody's account opened afresh where Back brings it back and somebody else, or nobody, has been signed in here since it was left. A browser brings it back just as it was: signed out
 * on another page of ours, their address, the names of their reels and what they pay were on the screen again for whoever sat down next (25 Dec 2026). Out of sight until it has.
 */
export function afreshForOthers() {
  const who = () => { try { return `${deviceStorage().getItem(ACCOUNT_SEEN)} ${readWith(mineStorage()).of}`; } catch { return ''; } };
  let left = who();
  addEventListener('pagehide', () => { left = who(); });
  addEventListener('pageshow', (e) => {
    if (!e.persisted || who() === left) return;
    document.documentElement.style.visibility = 'hidden';
    location.reload();
  });
}

/**
 * What is said once signing out, or deleting the account, is done. It stays to say it, with the way to sign
 * in under it: the panel these were in closed without a word, and nobody could tell whether their address had gone (access hunt F4, 18 Dec 2026).
 */
export const OUT_SAYS = { out: 'Signed out, here and on your other devices.', reels: 'Signed out, here and on your other devices. Your reels are with your account.', close: 'Your email address and the list of your reels are deleted.' };

/** What a device says that was signed out as its owner signed out on another: `box`, once, where what they had typed was, and `out` where they come to look for their reels. */
export const ELSEWHERE_SAYS = { box: 'You signed out on another device. Sign in to see your reels.', out: 'You signed out on another device.' };

/**
 * Where this tab keeps a sign-in under way (sessionStorage): { to, code, at, open }, the address an email went to, the
 * code of a link opened from one, when, and whether the panel was open. A phone reloads a tab left for its mail app, and a
 * reload lost both: the number had nowhere to be typed, and asking again only said "Sent already" (tabs hunt F3, 18 Dec 2026).
 */
export const SIGN_IN_KEPT = 'pixelreel-sign-in';

/**
 * What deleting the account is answered with where the browser is not signed in (signed out in another tab, or on another device):
 * it closed nothing, and said "Account closed" all the same (tabs hunt F4, 18 Dec 2026).
 */
export const CLOSE_NOT_IN_SAYS = 'You are not signed in. Sign in to delete your account.';

/** What the box says when the front door itself could not answer (its database, say). */
export const DOOR_LOST_SAYS = 'Sorry, that did not work. Try again in a minute.';

/** Where Cloudflare's robot check comes from (the page's policy lets it in only where the door is on: sitePolicy, service/site.mjs). */
export const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/** How long a token is kept for a press to come: Cloudflare's last five minutes, less a minute to spare. */
export const TOKEN_KEEP_MS = 240_000;

/**
 * How long a token is waited for, Cloudflare's script loading too, unless Cloudflare has asked for a press: a network that
 * never answered left the box saying One moment for ever (outside hunt, 18 Dec 2026).
 */
export const CHECK_WAIT_MS = 10_000;

/**
 * And how long once Cloudflare's script is here: then no network blocks it, it is only slow. A busy computer took 13 seconds
 * over the check, and was told at 10 that its network blocks it (23 Dec 2026), as somebody on an old phone would have been.
 */
export const CHECK_SLOW_MS = 30_000;

/** What a press says while the robot check wants a tick in its box: "One moment." left somebody waiting on the page, and the page on them. */
export const TICK_SAYS = 'Tick the box to show you are not a robot.';

/** The least width Cloudflare draws its wide tick box in: with less room, on a phone 360 wide, it ran out of its panel, and at 320 off the screen, so there it is their narrow one. */
export const TICK_WIDE = 300;

/** The front door on this page: its robot check's site key, or null where it is off. */
export const doorKey = (doc = globalThis.document) => doc?.documentElement?.dataset?.door || null;

let loading = null, dropLoading = null;
/**
 * Cloudflare's script, loaded once, the first time a check is wanted. Refused, or answered with something else (a filter's
 * page saying it is blocked), it is 'unreached', and asked for again next time.
 */
function turnstile() {
  if (globalThis.turnstile) return Promise.resolve(globalThis.turnstile);
  loading ??= new Promise((done, failed) => {
    const script = Object.assign(document.createElement('script'), { src: TURNSTILE_SCRIPT, async: true });
    const lost = () => { if (dropLoading === lost) loading = dropLoading = null; script.remove(); failed(new Error('unreached')); };
    dropLoading = lost;
    script.addEventListener('load', () => (globalThis.turnstile ? done(globalThis.turnstile) : lost()));
    script.addEventListener('error', lost);
    document.head.append(script);
  });
  return loading;
}

/**
 * A robot check in `container` (hidden until Cloudflare wants a press), for `action` ('make' or 'email'). warm() fetches
 * a token ahead; token() gives one, kept or fresh, and forgets it, as each is used once. Cloudflare's script not had in `wait`
 * ms (CHECK_WAIT_MS) is given up on as 'unreached', and a token not had in `slow` more (CHECK_SLOW_MS), with no press asked
 * for, as 'check'; should it come later, it is kept for the next.
 * Where a press waits on a tick, its box is brought to the middle of the screen, and `wanted` told true, then false once it
 * is given (TICK_SAYS): it came under the foot of six of seven screens, and nothing said so (24 Dec 2026). Wanted while they
 * are still typing, it only shows, and nothing moves until they press.
 */
export class RobotCheck {
  constructor(container, sitekey, action, { now = () => Date.now(), wait = CHECK_WAIT_MS, slow = CHECK_SLOW_MS } = {}) {
    Object.assign(this, { container, sitekey, action, now, wait, slow });
    this.widget = null;
    this.kept = null;       // { token, at }
    this.waiting = null;    // { done, failed } while a token is on its way
    this.asked = null;      // that promise
    this.ticking = false;   // whether Cloudflare is waiting for a tick
    this.press = null;      // { wanted } while somebody's press waits on a token
  }

  /** Shows the box while Cloudflare wants a tick (`on`), and tells the press that waits on it. */
  #tick(on) {
    this.container.hidden = !on;
    if (on === this.ticking) return;
    this.ticking = on;
    if (this.press) this.#want(on);
  }

  /** Tells the press, then brings the box into sight: after what it says, which may be over the box, or a reel leaving the full screen (a promise). */
  async #want(on) {
    await this.press.wanted?.(on);
    if (on && this.ticking) this.container.scrollIntoView?.({ block: 'center', behavior: 'auto' });
  }

  async #render() {
    const api = await turnstile();
    if (this.widget !== null) return api;
    const { container } = this, { hidden } = container;
    container.hidden = false;   // for its room to be measured, before anything is drawn
    const room = container.clientWidth;
    container.hidden = hidden;
    this.widget = api.render(container, {
      // a token is fetched afresh when one is wanted and the kept one is old (TOKEN_KEEP_MS), so Cloudflare need not renew it by itself
      sitekey: this.sitekey, action: this.action, appearance: 'interaction-only', execution: 'execute', size: room && room < TICK_WIDE ? 'compact' : 'flexible', 'refresh-expired': 'never',
      theme: document.documentElement.dataset.paper === 'night' ? 'dark' : 'light',
      callback: (token) => { this.#tick(false); this.kept = { token, at: this.now() }; this.waiting?.done(token); this.waiting = null; },
      'error-callback': () => { this.#tick(false); this.waiting?.failed(new Error('check')); this.waiting = null; return true; },
      'expired-callback': () => { this.kept = null; },
      // a press asked for and never made: given up on, so the box is not left saying One moment
      'timeout-callback': () => { this.#tick(false); this.waiting?.failed(new Error('check')); this.waiting = null; },
      // a press asked for is waited for as long as Cloudflare waits (timeout-callback), not CHECK_WAIT_MS
      'before-interactive-callback': () => { this.#tick(true); clearTimeout(this.waiting?.timer); },
      'after-interactive-callback': () => { this.#tick(false); }
    });
    return api;
  }

  /** Starts on a token, if none is kept or on its way: for when somebody starts on the box, so one is ready by the press. */
  warm() {
    if (this.asked || (this.kept && this.now() - this.kept.at < TOKEN_KEEP_MS)) return;
    this.#ask().catch(() => {});
  }

  #ask() {
    this.kept = null;
    let waiting = null, giveUp = null;
    this.asked = new Promise((done, failed) => {
      giveUp = (why, wait) => setTimeout(() => { if (this.waiting === waiting) this.waiting = null; failed(new Error(why)); }, wait);
      waiting = {
        done: (token) => { clearTimeout(waiting.timer); done(token); },
        failed: (err) => { clearTimeout(waiting.timer); failed(err); },
        timer: null
      };
      this.waiting = waiting;
    });
    // as many times as it takes: only the last start of it counts, and only while it is still waited for
    waiting.start = () => {
      const start = waiting.last = {};
      waiting.lost = globalThis.navigator?.onLine === false;
      clearTimeout(waiting.timer);
      waiting.timer = giveUp('unreached', this.wait);
      this.#render().then((api) => {
        if (waiting.last !== start) return;
        if (this.waiting === waiting) {
          clearTimeout(waiting.timer);
          waiting.timer = giveUp('check', this.slow);
        }
        api.reset(this.widget);
        api.execute(this.container);
      }, (err) => { if (waiting.last === start) { this.waiting?.failed(err); this.waiting = null; } });
    };
    waiting.start();
    const asked = this.asked;
    asked.finally(() => { if (this.asked === asked) this.asked = null; }).catch(() => {});
    return asked;
  }

  /**
   * Asks again for a token that was asked for with no signal, now that there is one (or `sure`, as a press has just been sent and never got out). Cloudflare's own waits go on for half a
   * minute, so with full signal back the next press said "One moment." for 27 seconds, then that it did not work (24 Dec 2026, ten times in eleven).
   */
  again({ sure = false } = {}) {
    const { waiting } = this;
    if (!waiting || this.ticking || !(waiting.lost || sure)) return;
    if (!globalThis.turnstile) dropLoading?.();   // Cloudflare's script itself, still on its way to nowhere
    waiting.start();
  }

  /**
   * Told that the signal has gone: a token on its way is as good as asked for without one, and is asked for afresh once it is back (again). One half way there as the signal went held the
   * key for 26 seconds after, and then the press was refused (24 Dec 2026, twice of two).
   */
  cutOff() { if (this.waiting) this.waiting.lost = true; }

  /** A token to send: the one kept, while it is good and unless `fresh`, else a new one, `wanted` told of a tick it waits on. Throws if none can be had. */
  async token({ fresh = false, wanted = null } = {}) {
    const kept = this.kept;
    if (!fresh && kept && this.now() - kept.at < TOKEN_KEEP_MS) { this.kept = null; return kept.token; }
    if (!fresh && globalThis.navigator?.onLine !== false) this.again();
    const press = this.press = { wanted }, asked = !fresh && this.asked ? this.asked : this.#ask();
    if (this.ticking) this.#want(true);   // wanted since they were typing
    try {
      const token = await asked;
      this.kept = null;
      return token;
    } finally {
      if (this.press === press) this.press = null;
    }
  }
}

/** Where the presses no answer has come to are kept, for every tab of this browser. */
export const PRESSES = 'pixelreel-presses';
/** How long a press nobody heard back from is still the same press: past it, the same words are asked afresh, as "today" may be another day. */
export const PRESS_KEEP_MS = 6 * 60 * 60_000;
const PRESSES_MOST = 30;
/** What a page hears, on its window, when a reel this device never heard back about has been found and is in Your reels (lookIn): `detail` is that reel. */
export const FOUND = 'pixelreel-found';
let presses = [];   // this page's own copy, all there is in a browser that keeps nothing

function readPresses() {
  try {
    const kept = JSON.parse(deviceStorage().getItem(PRESSES));
    if (Array.isArray(kept)) presses = kept;
  } catch { /* nothing kept, or nothing that can be read: this page's own */ }
  return presses.filter((one) => one?.print && one.word && Number.isFinite(one.at));
}

/** Whether press `one` is still the same press if made again: not once its reel, found since (lookIn), has been opened, as somebody who has seen it wants another. */
const isFresh = (one) => Date.now() - one.at < PRESS_KEEP_MS && one.at <= Date.now() && !(one.id && readMine(mineStorage()).some((reel) => reel.id === one.id && reel.seen));

function writePresses(now) {
  presses = now.slice(-PRESSES_MOST);
  try { deviceStorage().setItem(PRESSES, JSON.stringify(presses)); } catch { /* this page remembers */ }
}

/** Lets go of every press nobody heard back from: Leave now (leave.js), or whoever opens the page next is shown its reel. */
export const forgetPresses = () => writePresses([]);

/**
 * What is sent (`asked`, or the words of it) for telling one press from another: its notes without their capitals, spaces and full stops, which people change when
 * something has not worked, and then press again (24 Dec 2026: two reels were counted). A link's capitals count, as they may lead elsewhere.
 */
function alike(asked) {
  const plain = (word) => { const bare = word.replace(/[.!?]+$/, ''); return /[/.]\w/.test(bare) ? bare : bare.toLowerCase(); };
  const same = (notes) => notes.join(' ').split(/\s+/).map(plain).filter(Boolean).join(' ');
  return typeof asked === 'string' ? asked : JSON.stringify(asked, (name, value) => (name === 'notes' && Array.isArray(value) ? same(value) : value));
}

/**
 * Which press of Make it this is, for `asked`, all that is sent: { word, answered }, or null in a browser that cannot make one up.
 * The word is made up here for that press, and nobody else knows it. The service gives the reel it began for a word to whoever
 * sends it again (Reels.pressed), so a press whose answer was lost, in a lift or a tunnel, is made and counted once: told to try
 * again, somebody with ten reels paid for had eight after seeing one (24 Dec 2026). So the word stays the same, in every tab and
 * on a page loaded again, for as long as the same thing is asked and no reel has come of it: answered() lets it go. Anything
 * changed in what is asked is another press, but for what `alike` lets by. Only a print of what was asked is kept, never the words;
 * and `away`, where they showed who to ring, so that its reel, found since, goes on no list either (awayMine).
 */
export async function pressOf(asked, { away = false } = {}) {
  try {
    const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(asked)));
    const hex = (all) => Array.from(all, (one) => one.toString(16).padStart(2, '0')).join('');
    const print = hex(bytes.subarray(0, 16)), known = readPresses();
    const word = known.find((one) => one.print === print && isFresh(one))?.word ?? hex(crypto.getRandomValues(new Uint8Array(24)));
    if (!known.some((one) => one.word === word)) writePresses([...known, { print, word, at: Date.now(), ...(away ? { away } : {}) }]);
    return { word, answered: () => writePresses(readPresses().filter((one) => one.word !== word)) };
  } catch {
    return null;   // an address with no lock, or a very old browser: it asks as pages always have
  }
}

/**
 * Asks what became of every press this device never heard back about, and puts each reel begun for one in Your reels, with its key. Somebody who gave up when
 * the signal went, and came back that night, had one reel fewer and nothing to show for it (24 Dec 2026). What it finds stays the same press, should
 * it be made again, until that reel is opened. Not reached, it is asked again as the next page opens. `ask` is fetch, or a stand-in. Resolves to the newest reel found, or null.
 */
export async function lookIn(ask = globalThis.fetch) {
  let found = null;
  for (const { word, at } of readPresses().filter((one) => !one.id)) {
    const res = await ask('/try?pressed', { cache: 'no-store', headers: { ...placeHeaders(), 'x-reel-press': word } }).catch(() => null);
    const reel = res?.ok ? await res.json().catch(() => null) : null;
    if (!reel) break;
    const mine = mineStorage(), others = () => readPresses().filter((one) => one.word !== word), its = readPresses().find((one) => one.word === word);
    if (!its) continue;   // answered meanwhile
    const late = Date.now() - at >= PRESS_KEEP_MS, listed = readMine(mine).some((one) => one.id === reel.id && one.key);
    if (!reel.id) { if (late) writePresses(others()); continue; }   // it never got there
    // whose trouble it is may be known to Claude alone, some seconds on (tellable in service/server.mjs): till then nothing is said, and it is asked again as the next page opens
    if (reel.unsaid && !(late || listed || its.away)) continue;
    writePresses([...others(), { ...its, id: reel.id }]);
    if (listed) continue;
    // who to ring stood over its words: on no list, and nothing says it was made, as whoever opens this device next may be who it is about (25 Dec 2026)
    if (its.away || reel.away) { awayMine(mine, reel); continue; }
    if (reel.unsaid) { rememberMine(mine, { ...reel, title: WRITING_TITLE }); continue; }   // hours on, and Claude is away still: in Your reels with no name, as any such reel is (freshTitles)
    rememberMine(mine, reel);
    found = reel;
  }
  if (!found) return null;
  globalThis.document?.dispatchEvent?.(new Event(MINE_LEARNT));
  globalThis.dispatchEvent?.(new Event(MINE_TOGETHER));
  globalThis.dispatchEvent?.(new CustomEvent(FOUND, { detail: found }));
  return found;
}

/** Looks in as the page opens, and whenever it is come back to or the internet is: a phone keeps a page for days without loading it again. */
export function startLookingIn() {
  let looking = null;
  const look = () => { looking ??= lookIn().catch(() => null).finally(() => { looking = null; }); };
  addEventListener('online', look);
  addEventListener('pageshow', (e) => { if (e.persisted) look(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') look(); });
  look();
}

/** How long a press hears nothing before it says so (STILL_SAYS), and before it is taken as lost and sent again. */
export const ANSWER_SLOW_MS = 10_000, ANSWER_LOST_MS = 20_000;
const SENDS_MOST = 3;
export const STILL_SAYS = 'Still trying. Nothing is lost.';

/**
 * How long what is sent with a photo or a document, `size` letters in all, may go with nothing heard and none of it moving. The browser lets go of the last piece (`gone`) long before
 * the line has carried it: at 4 KB a second a photo was a minute and a half behind, and sent again from nothing it never got there (24 Dec 2026). So then it has a second more for every 2 KB.
 */
export const photoLost = (size) => (gone) => 60_000 + (gone ? size / 2 : 0);

/**
 * Sends what `send(headers, { signal, moved })` sends, and waits for its answer: { res, answer }. At the edge of a mast a press gets there and its answer never comes back, and nothing
 * tells the phone so: the box said "One moment." for as long as anybody looked (24 Dec 2026). So `still` is told once nothing has been heard for a while, and past that it is sent again,
 * SENDS_MOST times in all, where it says which press it is (`again`), as the service then gives the one reel for it. `moved(gone)` starts the wait afresh, as each piece of a photo goes, and
 * `lost` may be what says how long that wait is (photoLost). `found()`, where there is one, asks every `look` ms of quiet what became of the press, as { res, answer } or null: a reel begun
 * is given at once, and what is still on its way is left to come. In the end it throws as a browser does that could not reach the site. `stop` is the visitor's own, who has thought better of it.
 */
export async function answerTo(send, headers, { again = false, still = null, stop = null, slow = ANSWER_SLOW_MS, lost = ANSWER_LOST_MS, found = null, look = ANSWER_LOST_MS } = {}) {
  for (let left = again ? SENDS_MOST : 1; ; left--) {
    const go = new AbortController(), stopped = () => go.abort();
    let quiet = false, was = null, says = null, ends = null, looks = null;
    const settled = () => { clearTimeout(says); clearTimeout(ends); clearTimeout(looks); };
    const ask = async () => {
      const its = await found().catch(() => null);
      if (go.signal.aborted) return;
      if (its) { was = its; go.abort(); } else looks = setTimeout(ask, look);
    };
    const moved = (gone = false) => {
      if (go.signal.aborted) return;
      settled();
      says = setTimeout(() => still?.(), slow);
      ends = setTimeout(() => { quiet = true; go.abort(); }, typeof lost === 'function' ? lost(gone) : lost);
      if (found) looks = setTimeout(ask, look);
    };
    if (stop?.aborted) stopped();
    stop?.addEventListener('abort', stopped, { once: true });
    moved();
    try {
      const res = await send(headers, { signal: go.signal, moved });
      return { res, answer: await res.json().catch((err) => { if (quiet) throw err; return {}; }) };
    } catch (err) {
      if (was) return was;
      if (!quiet) throw err;
      if (left <= 1) throw new TypeError('No answer came.', { cause: err });
    } finally {
      go.abort();   // what is still being asked about it means nothing now
      settled();
      stop?.removeEventListener('abort', stopped);
    }
  }
}

/**
 * Asks for a new reel through the front door: `send(headers, { signal, moved })` makes the request with those headers too (answerTo, which `still` and `stop` are for). With a `check`,
 * it carries a token, unless `kept` (a thing to try, kept ready, which needs none); turned away for the check, it asks
 * once more with a fresh one. Resolves to { res, answer }. With no token to be had it asks all the same, with an empty
 * check, as a reel kept for the words asked needs none: a network that blocks Cloudflare had every question refused,
 * one kept and free too (outside hunt, 18 Dec 2026). Turned away for the check in the end, the answer is `full` and
 * `robot`, so the box offers the reels that are ready instead, as for a full day, and says why in ROBOT_SAYS.
 * `wanted` is told true while the check waits for a tick, and false once it has it (RobotCheck).
 * `size` is how many letters go with a photo or a document, which is given longer (photoLost), and asked about meanwhile.
 * `asked` is what is sent (before it is made a string, where it has notes: alike), for it to say which press it is (pressOf), so that one whose answer is lost is not made twice;
 * and `away` whether its reel is to be on no list.
 */
export async function throughDoor(send, { check = null, kept = false, asked = null, away = false, wanted = null, still = null, stop = null, size = 0 } = {}) {
  const press = asked ? await pressOf(`${placeHeaders()['x-reel-place']} ${alike(asked)}`, { away }) : null;
  // a photo is long on its way, and a press that got there can be asked about in a moment
  const found = async () => {
    const { ok, status, answer } = await reach('/try?pressed', { cache: 'no-store', headers: { ...placeHeaders(), 'x-reel-press': press.word } });
    return ok && answer?.watch ? { res: { ok, status }, answer } : null;
  };
  const waits = { again: Boolean(press), still, stop, ...(size ? { lost: photoLost(size), ...(press ? { found } : {}) } : {}) };
  const ask = async (headers) => {
    const { res, answer } = await answerTo(send, press ? { ...headers, 'x-reel-press': press.word } : headers, waits).catch((err) => {
      if (err instanceof TypeError) check?.again?.({ sure: true });   // it never got out: nor did the check that was asked for beside it
      throw err;
    });
    if (res.ok && answer.watch) press?.answered();   // and only then: turned away, or cut off part of the way, nothing was heard of a reel
    return { res, answer };
  };
  // a token's header, or none to be had: then an empty check, never none, as a request with none is from a page opened while the door was off (Door.admit)
  const token = async (fresh) => {
    let says = setTimeout(() => still?.(), ANSWER_SLOW_MS);   // it too may be waiting on a signal
    const tick = (on) => { clearTimeout(says); says = null; return wanted?.(on); };
    try { return { headers: { 'x-reel-check': await check.token({ fresh, wanted: tick }) } }; } catch (err) {
      return { headers: { 'x-reel-check': '' }, lost: err };
    } finally { clearTimeout(says); }
  };
  if (!check) return ask({});
  const refused = ({ res, answer }) => res.status === 403 && answer.check;
  const turnedAway = ({ res, answer }, lost) => ({
    res, answer: { ...answer, full: true, robot: true, ...(lost ? { error: lost.message === 'unreached' ? ROBOT_SAYS.blocked : ROBOT_SAYS.check } : {}) }
  });
  const sent = kept ? { headers: { 'x-reel-check': '' } } : await token(false);
  const first = await ask(sent.headers);
  if (!refused(first)) return first;
  if (sent.lost) return turnedAway(first, sent.lost);
  const fresh = await token(true);
  const second = fresh.lost ? first : await ask(fresh.headers);
  return refused(second) ? turnedAway(second, fresh.lost) : second;
}

/** What GET /account says: { signedIn, email, via, called, emails, left, most, period, back }, or null where it could not be asked. */
export async function accountNow() {
  try {
    const { ok, answer } = await reach('/account', { cache: 'no-store', headers: placeHeaders() });   // what more costs is said for where they are
    const now = ok ? answer : null;
    countJoined(now);
    return now;
  } catch {
    return null;
  }
}

/**
 * POSTs `body` to one of the door's addresses: { ok, status, answer }. `ok` only where the service itself said yes, in words that can be
 * read: a school's filter answers in its place with a page of its own and calls that well, which said "Sent to undefined", and would have
 * said they were signed in, or out (24 Dec 2026).
 */
async function post(path, body = {}, ms = ANSWER_MS.page) {
  const { ok, status, answer } = await reach(path, { method: 'POST', headers: { 'content-type': 'application/json', ...(uncounted() ? { 'x-reel-count': 'off' } : {}) }, body: JSON.stringify(body) }, ms);
  return { ok: ok && Boolean(answer), status, answer: answer ?? {} };
}

/** What the panel says to whoever opens the link in their email where no number was asked for: another device's page, or another app's on the same phone, still waits for it. */
export const LINK_SAYS = 'Asked somewhere else? Type the number there instead.';

/**
 * What the panel says on the page somebody comes back to from a company that did not sign them in (#signed=, Door.#back in
 * service/door.mjs), {company} its name: never a dead end, as the other ways are under it. `off`, they pressed Cancel there;
 * `no`, it did not work; `unchecked`, it does not know the address is theirs; `own`, an address no account may have; `many`, too
 * many accounts made on this connection today. And the two that go on by email: `ask`, it gave no address, and `prove`, it gave
 * one it has not checked, which an account has already.
 */
export const SIGNED_SAYS = {
  off: 'You are not signed in. Pick any way you like.',
  no: '{company} did not sign you in. Try again, or use another way.',
  many: 'Too many new accounts from here today. Come back tomorrow.',
  unchecked: '{company} has not checked that email address. Use your email instead.',
  own: 'Use an email address of your own.',
  ask: '{company} gave no email address. Type yours, and we will send you a number.',
  prove: 'One more step: we email you a number, to check this address is yours.'
};

/** What the panel says of `how` a sign-in with `company` went (SIGNED_SAYS): `no` for anything it does not know. */
export const signedSays = (how, company) => (Object.hasOwn(SIGNED_SAYS, how) ? SIGNED_SAYS[how] : SIGNED_SAYS.no).replace('{company}', Object.hasOwn(COMPANIES, company) ? COMPANIES[company] : 'That');

/**
 * What is said where no more sign-in emails can go today (`error`, which names the company `instead`) and that company's key is not on the page, as Google's is not inside another
 * app: the one that is there (`way`), or none of them.
 */
export const roomSays = (error, instead, way) => (way === instead ? error : way ? error.replace(COMPANIES[instead], COMPANIES[way]) : error.replace(`Continue with ${COMPANIES[instead]}, or come`, 'Come'));

/** Whether this is somebody else's app showing the page (a link pressed in Facebook or Instagram): Google signs nobody in there, and its key, the first and biggest, led to an error page of Google's with no way on but Back (25 Dec 2026). Not our own page on an iPhone's home screen (`standalone`), which names no Safari either; nor Google's own app (GSA). */
export const inApp = ({ userAgent = '', standalone = false } = {}) => !/\bGSA\//.test(userAgent) && (/\bFBA[NV]\b|FB_IAB|Instagram|; wv\)/.test(userAgent) || (/iPhone|iPad|iPod/.test(userAgent) && !/Safari\//.test(userAgent) && !standalone));

let door = null, doorOf = null;

/**
 * Wakes the front door on this page, if it is on: the account panel and anything that opens it ([data-open="account"]),
 * a sign-in link opened from its email (#signin=), and the way back from a company (#signed=); and the script of the account's
 * own page, or of the plans, where this is one. Gives back { check(container, action), signUp(), prove(), now(), leave(),
 * waiting() }, the same each time it is asked on the same page; null where the door is off.
 */
export function startDoor() {
  if (doorOf === document) return door || null;
  doorOf = document;
  const sitekey = doorKey();
  const dialog = document.getElementById('account');
  if (!sitekey || !dialog) { door = false; return null; }
  const $ = (id) => document.getElementById(id);
  const says = $('account-says');
  const emailForm = $('account-email'), address = $('account-address'), numberForm = $('account-number'), digits = $('account-digits');
  // what is wrong with an address or a number, beside the box it is typed in: over the whole panel, it was not seen (fresh eyes, 23 Dec 2026)
  const addressSays = $('account-address-says'), digitsSays = $('account-digits-says');
  const linkButton = $('account-link'), news = $('account-news'), title = $('account-title');
  const openers = [...document.querySelectorAll('[data-open="account"]')];
  if (inApp(navigator)) {
    for (const key of document.querySelectorAll('a[data-way="google"]')) key.remove();
    if (!$('account-companies')?.querySelector('a[data-way]')) $('account-companies')?.remove();
  }
  const companies = Object.keys(COMPANIES).map((name) => ({ name, button: $(`account-${name}`) })).filter(({ button }) => button);
  // the company somebody came back from with an address to prove (#signed=ask): the service puts the two together (Door.#asked)
  let cameBy = null;
  // the word of the tab an email's link was asked for in (tabWord), while the panel it opened is open: what waits for that sign-in is made here (claimWanted)
  let asker = null;
  // what goes with a sign-in: the box ticked for emails about new things, that company, and that word
  const more = () => ({ ...(news?.checked ? { news: true } : {}), ...(cameBy ? { way: cameBy } : {}), ...(asker ? { asker } : {}) });
  const emailCheck = new RobotCheck($('account-check'), sitekey, 'email');
  const everyCheck = () => [emailCheck, ...checks.values()];
  addEventListener('offline', () => { for (const check of everyCheck()) check.cutOff(); });
  addEventListener('online', () => { for (const check of everyCheck()) check.again(); });   // the signal is back: a check asked for without it is asked for afresh
  // with no signal, or Pixel Reel out of reach (a fetch that threw: `err`, or none given), the panel says so as the rest of
  // the site does (unreached), never "try again" or "this network blocks a check" (phones hunt F5, 18 Dec 2026); null otherwise
  const lostSays = (err = new TypeError('lost')) => (navigator.onLine === false || err instanceof TypeError ? unreached(navigator.onLine) : null);
  let sentTo = null, code = null, questioned = null, heldBack = false;   // `heldBack`: the email it says it sent may never come (cameBackSays), so the other ways in stand beside its number
  // a sign-in under way in this tab (SIGN_IN_KEPT), as it stands: null where there is none, or it is older than its email's half hour
  const waiting = () => {
    try {
      const kept = JSON.parse(sessionStorage.getItem(SIGN_IN_KEPT) || 'null');
      if (kept && Date.now() - kept.at < SIGN_IN_KEEP_MS && (kept.to || kept.code)) return kept;
      sessionStorage.removeItem(SIGN_IN_KEPT);
    } catch { /* a browser that keeps nothing: a reload starts again */ }
    return null;
  };
  // `change` made to it (null: forgotten, as once signed in), as of now unless it says when; with no address or code left, forgotten
  const keep = (change) => {
    const kept = change && { at: Date.now(), ...waiting(), ...change };
    try {
      if (kept?.to || kept?.code) sessionStorage.setItem(SIGN_IN_KEPT, JSON.stringify(kept));
      else sessionStorage.removeItem(SIGN_IN_KEPT);
    } catch { /* kept on this page all the same */ }
  };
  // the button that asked for the panel (the box's Make it), for the keyboard to be put back on once it closes: pressed, it
  // was busy and off, so the page itself had the keyboard when the panel opened, and closing it left it at the top of the page
  let back = null;

  // the keys to the panel, the bar's (personHtml in service/site.mjs) and a page's own, say whether this device is signed in
  // (data-account on <html>, which boot.js sets first, and fits the bar to), as it was last seen here; the service is asked as
  // the page opens unless it was signed out here last, so an account whose sign-in has run out, or one signed in by a company,
  // is shown as it is
  const root = document.documentElement, person = startPerson({ leave: (how) => leave(how) });
  const mark = (signedIn) => {
    root.dataset.account = signedIn ? 'in' : 'out';
    name();
    if (!signedIn) showLeft({ signedIn });
    try { localStorage.setItem(ACCOUNT_SEEN, signedIn ? 'in' : 'out'); if (signedIn) localStorage.removeItem(OUT_ELSEWHERE); } catch { /* shown on this page all the same */ }
  };
  // why this device is signed out, where somebody comes to look for their reels: a phone let go of all of them as its owner signed out of a
  // library's computer, and nothing said why (24 Dec 2026)
  const sayElsewhere = (elsewhere) => {
    for (const el of document.querySelectorAll('[data-out-says]')) el.textContent = elsewhere ? el.dataset.outElsewhere ?? ELSEWHERE_SAYS.out : el.dataset.outSays;
    for (const el of document.querySelectorAll('[data-out-why]')) el.hidden = !elsewhere;
    for (const el of document.querySelectorAll('[data-out-keep]')) el.hidden = elsewhere;
  };
  // each is written as a link to the account's page, and is one once signed in: until then it opens the panel, and says so. The
  // bar's opens the menu under it then (startPerson, menu.js)
  const name = () => {
    person?.name();
    for (const key of openers.filter((one) => one.href && one !== person?.key)) for (const [what, how] of [['role', 'button'], ['aria-haspopup', 'dialog']]) if (root.dataset.account === 'in') key.removeAttribute(what); else key.setAttribute(what, how);
  };
  const seen = () => { try { return localStorage.getItem(ACCOUNT_SEEN); } catch { return null; } };
  try { sayElsewhere(seen() === 'out' && localStorage.getItem(OUT_ELSEWHERE) !== null); } catch { /* not said */ }
  let whose = '';   // the account this page was last told it is, by the service's own mark for it (GET /account's `of`), or '' for nobody's
  let askedAt = 0, holds = Infinity;   // when it was last asked, and until when what this page says is left holds good (leftHere's `until`)
  // what it learnt: GET /account's answer, signed out where it was signed out here last, or null where it could not be asked
  const look = () => {
    const last = seen();
    root.dataset.account = last === 'in' ? 'in' : 'out';
    name();
    if (last !== 'out') return asked();
    const now = { signedIn: false };
    return hasTheirs() ? theyLeft().then(() => now) : Promise.resolve(now);
  };
  const ownDevice = () => deviceName(navigator) !== 'computer' || root.dataset.app === 'on';
  const asked = () => {
    askedAt = Date.now();
    const had = hasTheirs();   // before it is asked: whoever signs in meanwhile, in another tab, keeps what they bring
    return accountNow().then(async (now) => {
      if (!now) return now;
      // Yes to deleting it was pressed here and never answered. It has gone: noted afresh, for every tab to know as it lets go. Or it is there, long after: that Yes came to nothing
      if (now.closed && toClose.of(ownDevice() ? undefined : MAY_CLOSE_MS) === now.closed) toClose.keep(now.closed);
      else if (now.signedIn && toClose.of(MAY_CLOSE_MS) === null) toClose.done();
      whose = now.signedIn ? now.of ?? '' : '';
      bringBack(mineStorage(), now.made);   // before an account's list is put with it: it joins that
      mark(now.signedIn);
      showLeft(now);
      if (now.signedIn) together(now.of);
      else if (had && now.signedIn === false) await theyLeft(now);
      return now;
    });
  };
  // Signing out signs out every device, and this may be another of them. Somebody signed out on their phone to put right a library's
  // computer they had left signed in, and it still listed all their reels, to play and to delete (24 Dec 2026): it lets go of them as it finds out
  const hasTheirs = () => Boolean(readWith(mineStorage()).of);
  // but not under somebody part way through signing in by email, who may be the very one: what they asked for is made once they are in
  const theyLeft = async ({ elsewhere = false } = {}) => {
    // or it went as they pressed Yes to deleting it here, a moment ago, and its answer never came (asked): the reels stay, as they do where it comes
    const { of } = readWith(mineStorage()), closing = !elsewhere && Boolean(of) && toClose.of(ANSWER_MS.money) === of;
    if (hash.has('signin') || waiting()) return;
    const reels = await import('./together.js').catch(() => null);
    if (!reels) return;   // the next page lets go of them
    // what they saved to play with no internet stays on a phone or a tablet, or where Pixel Reel is an app, as each is somebody's own; not on a
    // computer, which may be the very one they are signing out from afar
    letGo(reels, { closing, here: false, elsewhere, stay: ownDevice() && !closing ? await keptReels().then((all) => all.map(({ id }) => id), () => []) : [] });
  };
  /**
   * Nobody is signed in here any more: lets go of what this device has of whoever was. What they typed and did not send goes, and the
   * reels their account has, with any copy of one kept here to play with no internet, and what became of a press of theirs, which is on
   * their account's list and not for whoever is next here. With `closing`, as they close the account here, the reels stay: they are
   * nowhere else. `reels` is together.js, and the page is told whether it was done `here`, or is known to have been done on another
   * device (`elsewhere`); the reels `stay` are left on it. Gives back the ids of the reels that went.
   */
  let wentOut = 0;   // how many times this page has let go of an account, and told of it
  const letGo = (reels, { closing = false, here = true, elsewhere = false, stay = [] } = {}) => {
    if (step === 'in') step = null;
    wentOut += 1;
    const { of } = readWith(mineStorage());
    const left = reels?.endTogether({ closed: closing, stay }) ?? [];   // first: another tab that hears of it (mark) lets go of what is still here
    mark(false);
    forgetWords();
    if (!closing) writePresses([]);
    letGoOf(left, of, { storage: mineStorage() }).catch(() => {});
    if (elsewhere) { try { localStorage.setItem(OUT_ELSEWHERE, 'yes'); } catch { /* said on this page all the same */ } }
    sayElsewhere(elsewhere);
    dispatchEvent(new CustomEvent('pixelreel-account', { detail: { signedIn: false, here, ...(elsewhere ? { elsewhere } : {}) } }));
    return left;
  };
  // their reels are kept with their account too, on every device: brought in only for somebody signed in (together.js)
  const together = (whose = null) => import('./together.js').then(({ startTogether }) => startTogether(whose)).catch(() => { /* asked again on the next page */ });
  addEventListener(FOUND, () => { if (seen() !== 'out') asked(); });   // a reel found was counted, so there is one fewer left than this page says
  // how many new reels are left, wherever this page says so, and kept for the next one to be drawn with
  const putLeft = (here) => {
    markLeft(root, here);
    holds = here?.until ?? Infinity;
    for (const [name, words] of Object.entries(here?.says ?? LEFT_UNSAID)) for (const el of document.querySelectorAll(`[data-${name}]`)) el.textContent = words;
    for (const el of document.querySelectorAll('[data-reels-left]')) { if (here?.late) el.href = '/you'; else el.removeAttribute('href'); }
  };
  const showLeft = (now) => {
    const here = now.signedIn ? leftHere(now) : null;
    putLeft(here);
    for (const el of document.querySelectorAll('.person-whose')) el.replaceChildren(...(now.signedIn && now.email ? addressBits(now.email) : []));   // whose account it is, for whoever is in another of theirs, and wonders where their reels are; never kept on the device
    if (here?.none && !here.paid) mention('last_free');
    try { if (here) localStorage.setItem(REELS_LEFT, JSON.stringify(here)); else localStorage.removeItem(REELS_LEFT); } catch { /* shown on this page all the same */ }
  };
  // back from paying, at the box they wanted more reels from (Till.handle): said over it, where there is a till
  if (dialog.dataset.till !== undefined && location.pathname === '/' && /^#paid=/.test(location.hash)) import('./till.js').then(({ startThanks }) => startThanks());
  // another country chosen: what more costs is said for there
  addEventListener('place', () => { if (root.dataset.account === 'in') asked(); });
  // what the address was opened with for this script alone (a link from an email, or how a company's sign-in went), taken out of it at once
  const hash = new URLSearchParams(location.hash.slice(1));
  const taken = () => history.replaceState(null, '', location.pathname + location.search + (location.pathname === '/' ? '#make' : ''));
  // back from a company, signed in there (#in=, Door.#back in service/door.mjs): the service says so, whatever this device had last seen.
  // The button used to have what was seen forgotten, so that the page would ask as it came back; but any other tab, open or
  // opened meanwhile, asked first, before they were in, and this one then said Sign in over somebody signed in (24 Dec 2026)
  const arrived = hash.has('in'), before = seen();
  if (arrived) {
    taken();
    keep(null);   // a number waited for in this tab is waited for no more: its panel stood again over whoever had just come in another way (25 Dec 2026)
    claimWanted();
    try { localStorage.setItem(ACCOUNT_SEEN, 'in'); } catch { /* nothing seen, so the service is asked */ }
  }
  // and said to the page, as signing in here is (signedIn), for what it was in the middle of; `here`, as it was in this tab, and not
  // heard of from another
  const first = look();
  // the keys to what is made here are kept in the service's cookie too, as they are now and whenever the list changes, one after another
  let keeping = first;
  const keysToo = () => { keeping = keeping.then(() => keepKeys(mineStorage())); };
  keysToo();
  document.addEventListener(MINE_KEPT, keysToo);
  first.then((now) => { if (now?.signedIn && (arrived || before !== 'in')) dispatchEvent(new CustomEvent('pixelreel-account', { detail: { signedIn: true, here: arrived } })); });
  // to a company, and back to this page, at the box on the home page, with the box ticked or not
  const companyKeys = [...document.querySelectorAll('a[data-way]')];   // in the panel, and beside a reel (askHtml, service/joining.mjs)
  const aim = () => {
    const back = encodeURIComponent(location.pathname + (location.pathname === '/' ? '#make' : ''));
    for (const key of companyKeys) key.href = `/account/${key.dataset.way}?back=${back}${news?.checked ? '&news=1' : ''}`;
  };
  aim();
  news?.addEventListener('change', aim);

  let step = null;
  const orLine = $('account-companies')?.querySelector('.join-or');
  const show = (state) => {
    if (state !== 'email') ticket();
    // which way in: any of them ('email'), a company's alone where the day's emails have gone ('company'), an address to prove for the
    // company they came from ('ask'), a number to type, or a link to use; none of them, where the browser refuses cookies ('refused');
    // or signed in ('in'), when the panel goes
    step = state;
    addressSays.textContent = digitsSays.textContent = '';
    for (const part of [$('account-companies'), $('account-joining')]) if (part) part.hidden = !['email', 'company'].includes(state) && !(state === 'number' && heldBack);
    if (orLine) orLine.hidden = state !== 'email';
    emailForm.hidden = !['email', 'ask'].includes(state);
    numberForm.hidden = state !== 'number';
    linkButton.hidden = state !== 'link';
    dialog.scrollTop = 0;   // each step from its first words: turned down to the email's box on a small phone, it hid "Sent to" and where, under its head
  };
  // what a free account gives, as the service is set (data-offer: offerSays, put there by service/site.mjs)
  const offer = dialog.dataset.offer ?? '';
  // Signed in: the panel goes, and they are back where they were, with a tick on the person in the bar, and the home page theirs
  // (front.mjs). It stood open on Sign out and Close account, over the very thing they had signed in to do (23 Dec 2026)
  // an address or a number typed is nobody's else: once out again on the same page, the last one's address was in the box, for whoever pressed Sign in next (25 Dec 2026)
  const empty = () => { address.value = digits.value = ''; sentTo = null; };
  const signedIn = (known = null, { here = true } = {}) => {
    if (here) claimWanted(asker);
    says.textContent = '';
    step = 'in';
    empty();
    mark(true);
    keep(null);
    together(known?.of);
    if (known) showLeft(known);
    // in to stop what they pay, by the link in their email, which opens the home page: on to their account, where it stops (you.js)
    (known ? Promise.resolve(known) : asked()).then((now) => { if (here && now?.of && now.of === toStop.of() && location.pathname !== '/you') location.assign('/you'); });
    // the number's field, which had the keyboard, goes with the panel: it goes to what opened it, or the bar's key, which says
    // they are signed in, never to the page (access hunt F2, 18 Dec 2026)
    const there = (key) => key?.getClientRects().length > 0;   // what opened it can go as they are in: the ask beside a reel
    if (!there(back)) back = [...document.querySelectorAll('.top-account')].find(there) ?? null;
    dialog.close();
    dispatchEvent(new CustomEvent('pixelreel-account', { detail: { signedIn: true, here } }));
  };
  // a sign-in refused (its link or number used, or run out) where this browser is signed in all the same, as another tab
  // used the same email: shown signed in, never told it failed (tabs hunt F2, 18 Dec 2026). True if it is. Not where it is somebody else
  // (`other`): on a shared computer the panel shut as if it had worked, and what they made next went to the other's account (25 Dec 2026)
  const inAlready = async ({ status, answer }) => {
    if (status !== 422 || answer.other) return false;
    const now = await accountNow();
    if (!now?.signedIn) return false;
    if (step !== 'in') signedIn(now);
    return true;
  };
  // signed in or out in another tab: the keys say so, and an open panel too, and the box's "Sign in to make more" goes. One opened signed in is told of it as well (25 Dec 2026)
  const follow = () => {
    const was = root.dataset.account === 'in', before = wentOut, last = whose;
    look().then((now) => {
      // the same as it was: not where one person is in for another, whose address and plan would stand over the new one's reels
      if (!now || now.signedIn === was && !(last && now.of && now.of !== last)) return;
      if (!now.signedIn && waiting()) return;   // part way through signing in: what they typed is theirs, and its number is on its way (theyLeft)
      if (now.signedIn && dialog.open) { signedIn(now, { here: false }); return; }
      step = now.signedIn ? 'in' : null;
      if (!now.signedIn) {
        empty();
        if (wentOut !== before) return;   // told already (letGo)
        showLeft(now);
      }
      dispatchEvent(new CustomEvent('pixelreel-account', { detail: { signedIn: now.signedIn, here: false } }));
    });
  };
  addEventListener('storage', (e) => {
    if (e.key === ACCOUNT_SEEN || e.key === null) follow();
    // how many are left, as the other tab says it: only shown here, as each that kept it again would have the other do the same
    else if (e.key === REELS_LEFT && e.newValue && root.dataset.account === 'in') { try { putLeft(JSON.parse(e.newValue)); } catch { /* as it was */ } }
  });
  // and asked again where Back brings the page back with an old count on it, or it is come back to past the day more reels come (it still said there were none, and sold some), or
  // a while after it last asked: signed out meanwhile on their phone, a library's computer left on their account went on showing it (25 Dec 2026)
  addEventListener('pageshow', (e) => { if (e.persisted) follow(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && root.dataset.account === 'in' && (Date.now() > holds || Date.now() - askedAt > ASK_AGAIN_MS)) follow();
  });
  /** What they are signing in to buy, over the ways in: the ticket for it (ticket.js). None, and it is as ever. */
  const ticket = (to = null) => {
    const top = says.parentElement;
    top.classList.toggle('account-ticket', Boolean(to));
    top.replaceChildren(...(to ? [to] : []), says);
  };
  let leaves = () => false;   // whether what is in the page's box goes as the page does (GOES_SAYS)
  const backSays = (to) => { const google = Boolean($('account-google')); return [cameBackSays(to, google), ...(google && leaves() ? [COPY_SAYS] : [])].join(' '); };
  const open = ({ state = 'email', said = state === 'email' ? offer : '', opener = null, to = null } = {}) => {
    if (navigator.cookieEnabled === false || !deviceStorage()) { state = 'refused'; said = COOKIES_SAYS; }   // a Chrome that refuses them all can say they are on
    says.textContent = state === 'email' && companies.length && leaves() ? [said, GOES_SAYS].filter(Boolean).join(' ') : said;
    ticket(state === 'email' ? to : null);
    back = opener;
    if (state === 'email') cameBy = null;
    aim();
    show(state);
    if (!dialog.open) dialog.showModal();
    if (['email', 'ask'].includes(state)) emailCheck.warm();
    // with buttons to press first, never in the line under them: on a phone that brought up the keyboard, over the buttons
    if (state === 'refused') title.focus();
    if (state === 'email') (companies.length ? title : address).focus();
    if (state === 'ask') (address.value ? emailForm.querySelector('button[type="submit"]') : address).focus();
    if (state === 'number') digits.focus();
  };

  // opens the panel on the step of a sign-in under way in this tab, the link's or the number's: true if there is one
  const resume = (opener = null) => {
    const kept = waiting();
    if (kept?.code) code = kept.code;
    else if (kept?.to) { sentTo = kept.to; address.value = kept.to; heldBack = Boolean(kept.heldBack); }
    else return false;
    if (news && kept.news) news.checked = true;
    cameBy = kept.way ?? null;
    asker = kept.asker ?? null;
    open({ state: kept.code ? 'link' : 'number', said: kept.code ? (kept.to ? '' : LINK_SAYS) : heldBack ? backSays(kept.to) : `Sent to ${kept.to}`, opener });
    keep({ open: true });
    return true;
  };

  for (const opener of openers) {
    const mine = opener === person?.key, link = () => root.dataset.account === 'in' && opener.href && !mine;
    const press = (e) => {
      if (link()) return;   // the link it is
      if (mine && root.dataset.account === 'in') { e.preventDefault(); person.press(); return; }
      if (mine) person.close();
      e.preventDefault();
      if (!resume()) open();   // at once, however slow the line; where they are signed in after all, on to their account
      asked().then((now) => { if (now?.signedIn) location.assign('/you'); });
    };
    hears(opener, press);
    if (opener.href) opener.addEventListener('keydown', (e) => { if (e.key === ' ' && !link()) press(e); });   // a button answers to Space, which a link does not
  }
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  $('account-close').addEventListener('click', () => dialog.close());

  /** A key that was off while it asked lets go of the keyboard, and what went wrong was said with the keyboard on nothing (25 Dec 2026): back on it, or on `else` where it has gone. Never into the field, which on a phone brings the keys up over what is said. */
  const holdOn = (button, otherwise = address) => {
    const at = document.activeElement;
    if (!dialog.open || at && at !== document.body && at !== dialog && at !== button) return;
    (button.getClientRects?.().length === 0 ? otherwise : button).focus();
  };
  /**
   * Sends the number to the address given, as `button` is pressed: the form's own, or, from where the number is typed, the one that sends
   * it `again`. What is wrong is said beside the address, so with that out of sight it is said over the number.
   */
  const send = async (button, again = false) => {
    const words = button.textContent, typedIn = cameBy ? 'ask' : 'email';
    button.disabled = true;
    button.textContent = 'Sending';
    addressSays.textContent = '';
    // an address asked about ("Did you mean gmail.com?") and sent again as it was is what they meant
    const given = () => ({ email: address.value, ...(questioned === address.value ? { sure: true } : {}), asker: tabWord(), ...more() });
    try {
      const wanted = (on) => { if (on && step === 'number') show(typedIn); addressSays.textContent = on ? TICK_SAYS : ''; };   // the tick is under the address
      let token = await emailCheck.token({ wanted });
      let sent = await post('/account/email', { ...given(), check: token });
      if (sent.status === 403 && sent.answer.check) {
        token = await emailCheck.token({ fresh: true, wanted });
        sent = await post('/account/email', { ...given(), check: token });
      }
      // no room for it today: the company's button is there to press, with nothing under it that cannot work
      const { instead } = sent.answer, there = instead && (companies.find(({ name }) => name === instead) ?? companies[0]);
      if (there) { says.textContent = roomSays(sent.answer.error, instead, there.name); show('company'); there.button.focus(); return; }
      if (instead) sent.answer.error = roomSays(sent.answer.error, instead);
      // sent a moment ago (sent: "Sent already. Wait a minute."), or as many as may be, the last still good: its number is asked for all the same
      if (!sent.ok && !sent.answer.sent) {
        if (step === 'number' && !sent.answer.meant) { says.textContent = sent.answer.error || ROBOT_SAYS.check; return; }
        if (step === 'number') show(typedIn);
        addressSays.textContent = sent.answer.error || ROBOT_SAYS.check;
        questioned = sent.answer.meant ? address.value : null;
        if (sent.answer.meant) address.focus();
        return;
      }
      sentTo = sent.answer.to || address.value;
      heldBack = sent.answer.back === true;
      keep({ to: sentTo, heldBack: heldBack || undefined, open: true, ...(sent.ok ? { at: Date.now() } : {}), way: undefined, news: undefined, asker: undefined, ...more() });
      says.textContent = heldBack ? backSays(sentTo) : !sent.ok ? sent.answer.error : sent.answer.unsure ? MAYBE_SENT_SAYS : `Sent ${again ? 'again ' : ''}to ${sent.answer.to}`;
      show('number');
      digits.value = '';
      digits.focus();
    } catch (err) {
      (step === 'number' ? says : addressSays).textContent = lostSays(err) ?? (err?.message === 'unreached' ? ROBOT_SAYS.blocked : ROBOT_SAYS.check);
    } finally {
      button.disabled = false;
      button.textContent = words;
      holdOn(button);
    }
  };
  // tidied as the key is pressed (Return in the box presses it too), as the browser looks at what is there before any submit
  const tidyAddress = () => { const tidied = addressIn(address.value); if (tidied !== address.value) address.value = tidied; };
  for (const [on, type] of [[address, 'change'], [emailForm.querySelector('button[type="submit"]'), 'click']]) on?.addEventListener?.(type, tidyAddress);
  emailForm.addEventListener('submit', (e) => { e.preventDefault(); return send(emailForm.querySelector('button[type="submit"]')); });
  const again = $('account-again');
  again.addEventListener('click', () => send(again, true));
  $('account-other').addEventListener('click', () => { says.textContent = ''; sentTo = null; heldBack = false; keep({ to: undefined, heldBack: undefined }); show(cameBy ? 'ask' : 'email'); address.select(); });
  // one sign-in asked at a time, its button off meanwhile: on a slow line a second press of Sign in sent the link again, and
  // its "That link has run out" was put over the panel the first had signed in (tabs hunt F1, 18 Dec 2026)
  const numberButton = numberForm.querySelector('button[type="submit"]');
  let asking = false;
  const signIn = async (button, body) => {
    if (asking) return undefined;
    asking = true;
    button.disabled = true;
    try {
      return await post('/account/in', body).catch(() => null);
    } finally {
      asking = false;
      button.disabled = false;
    }
  };
  digits.addEventListener('input', () => {
    const number = numberIn(digits.value);
    if (number !== digits.value) digits.value = number;
    // all of it in, there is only Sign in to press: on a small phone it was under the number pad, and with the biggest letters further down the panel
    if (number.length === 6) numberButton.scrollIntoView?.({ block: 'nearest', behavior: 'auto' });
  });
  numberForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    digitsSays.textContent = '';
    const done = await signIn(numberButton, { email: sentTo, number: digits.value, ...more() });
    if (done === undefined || step === 'in') return;   // a press while one is asked, or an answer once signed in
    if (done?.ok) signedIn();
    else if (!done) digitsSays.textContent = lostSays();
    else if (!(await inAlready(done))) digitsSays.textContent = done.answer.error || ROBOT_SAYS.unreached;
    if (step !== 'in') holdOn(numberButton);
  });
  linkButton.addEventListener('click', async () => {
    const done = await signIn(linkButton, { code, ...more() });
    if (done === undefined || step === 'in') return;
    // not reached, the link is kept, for a press once the signal is back
    if (!done) { says.textContent = lostSays(); holdOn(linkButton); return; }
    code = null;
    keep({ code: undefined });
    if (done.ok) signedIn();
    else if (!(await inAlready(done))) { says.textContent = done.answer.error || ROBOT_SAYS.unreached; show('email'); holdOn(linkButton, companies.length ? title : address); }
  });
  /**
   * Signs out, as the account page asks (you.js), or with `closing` deletes the account (delete.js): { out, closed, said, back }, whether nobody is signed in
   * here any more, that it is this that deleted it, what to say of it, and, to somebody who paid, until when they may have it back. Not done, it says so, and they are signed in still.
   */
  const leave = async ({ closing = false } = {}) => {
    const path = closing ? '/account/close' : '/account/out', reels = await import('./together.js').catch(() => null);
    if (!closing) await reels?.lastWord();
    const of = whose || readWith(mineStorage()).of, before = closing && toClose.of() === of;   // Yes was pressed here before this, and nothing came back
    if (closing) toClose.keep(of);
    const done = await post(path, {}, ANSWER_MS[closing ? 'money' : 'page']).catch(() => null);   // to close one that pays, the service asks Stripe
    // nobody signed in here, as they signed out elsewhere: said, with the way to sign in, and the account is left as it is
    const gone = done?.status === 401 && done.answer.signedIn === false;
    // no answer to deleting it may be all that was lost: it is asked whether the account has gone, and never said to be there where that is not known
    const now = closing && !done?.ok && !gone ? await accountNow() : null, went = Boolean(now?.closed) || Boolean(gone && before && of && done.answer.closed === of);
    if (!done?.ok && !gone && !went) return { out: false, said: closing && !now?.signedIn ? UNSURE_SAYS : notDoneSays(done ? 'failed' : navigator.onLine === false ? 'offline' : 'unreached', { closing }) };
    if (closing) toClose.done();
    if (went) { letGo(reels, { closing: true }); return { out: true, closed: true, unheard: true, said: OUT_SAYS.close }; }
    const left = letGo(reels, { closing: closing && !gone });
    const ended = closing && !gone && done.answer.ended, closed = ended && await import('./till.js').then(({ closedSays }) => closedSays(ended), () => null);
    return { out: true, ...(closing && !gone ? { closed: true } : {}), ...(closed?.back ? { back: closed.back } : {}), said: gone ? done.answer.error || CLOSE_NOT_IN_SAYS : closed?.said || OUT_SAYS[closing ? 'close' : left.length ? 'reels' : 'out'] };
  };
  dialog.addEventListener('close', () => {
    asker = null;   // opened again on the same link, it is read with it (resume); on an address, it may be anybody's
    if (waiting()) keep({ open: false });   // closed: a reload leaves it closed, and opening it again comes back to the step
    // the browser puts the keyboard back where it was before the panel opened, unless that was nowhere: then on what asked for it
    const lost = !document.activeElement || document.activeElement === document.body;
    if (back?.isConnected && lost) back.focus();
    back = null;
  });

  // opened from the email's link (#signin=<code>), or back from a company not signed in: the code is taken out of the address at once, and used only by a press, so a mail scanner that opens the link uses nothing
  if (hash.has('signin') || hash.has('signed')) {
    code = hash.get('signin');
    const how = hash.get('signed'), by = Object.hasOwn(COMPANIES, hash.get('by') ?? '') ? hash.get('by') : null;
    taken();
    if (code) {
      if (news && hash.get('news') === '1') news.checked = true;
      cameBy = by;
      asker = hash.get('asker');
      // pressed on their phone, it signs in the phone: the question waits on the computer, whose number is used up by it, and nothing said so (25 Dec 2026)
      const here = waiting()?.to;
      keep({ code, at: Date.now(), open: true, ...more() });
      open({ state: 'link', said: here ? '' : LINK_SAYS });
    } else if (how === 'ask' && by) {
      cameBy = by;
      address.value = hash.get('to') ?? '';
      open({ state: 'ask', said: signedSays(address.value ? 'prove' : 'ask', by) });
    } else {
      // Back pressed to Google, and chosen again: the first had signed them in, and this said it had not (25 Dec 2026). The service is asked, but not for long
      let said = false;
      const say = () => { if (!said) { said = true; open({ said: signedSays(how, by) }); } }, late = setTimeout(say, 1500);
      first.then((now) => { clearTimeout(late); if (!now?.signedIn) say(); else if (said && dialog.open && step === 'email') dialog.close(); });
    }
  } else if (waiting()?.open) {
    // reloaded with the panel open on a sign-in under way: it opens again on that step, unless signed in meanwhile
    accountNow().then((now) => {
      const { to = null } = waiting() ?? {};   // or somebody else is, on a computer they share, while its number is waited for
      if (now?.signedIn && (!to || to === String(now.email).toLowerCase())) keep(null);
      else if (!dialog.open) resume();
    });
  }

  const checks = new Map();
  door = {
    /** The robot check for asking for reels, shown in `container` if Cloudflare wants a press: one for each container. */
    check(container) {
      if (!container) return null;
      if (!checks.has(container)) checks.set(container, new RobotCheck(container, sitekey, 'make'));
      return checks.get(container);
    },
    /**
     * Opens the account panel, saying `why` (what the box said: SIGN_UP_SAYS) and what a free account gives, or on the step
     * of a sign-in under way in this tab; closed, the keyboard goes back to `from`, the button pressed. `asked` (MADE_SAYS) is what is made once they are in. `said`, instead of all that, and `to`, what they are signing in to buy (ticket).
     */
    signUp(why = '', { from: opener = null, asked = null, said = [panelSays(why, offer), MADE_SAYS[asked]].filter(Boolean).join(' '), to = null } = {}) {
      if (why) for (const one of document.querySelectorAll('.promise-start')) one.hidden = true;   // "No sign-up to start", under a box that asks for one
      if (!resume(opener)) open({ said, opener, to });
    },
    /** Opens the panel for somebody signed in to prove the address a company gave but has not checked (Door.#prove, service/door.mjs), or says why not. */
    async prove({ from: opener = null } = {}) {
      const done = await post('/account/prove').catch(() => null);
      if (!done?.ok) return done ? done.answer.error || DOOR_LOST_SAYS : unreached(navigator.onLine);
      cameBy = done.answer.company;
      address.value = done.answer.to;
      open({ state: 'ask', said: signedSays('prove', cameBy), opener });
      return '';
    },
    /** What GET /account says (accountNow), asked for once as the page opens, or again with `fresh`; { signedIn: false } where they were signed out here last. */
    now: ({ fresh = false } = {}) => (fresh ? asked() : first),
    leave,
    /** Has the panel ask `goes`, the box's, as it opens, however it was opened: the bar's own Sign in is one way. */
    leaves(goes) { leaves = goes; },
    /** Whether a sign-in by email is under way in this tab, its number or link not used yet. */
    waiting: () => Boolean(waiting())
  };
  if ($('you') || $('leaving') || $('plans')) afreshForOthers();
  if ($('you')) import('./you.js').then(({ startYou }) => startYou(door));
  if ($('leaving')) import('./delete.js').then(({ startLeaving }) => startLeaving(door));
  if ($('stop')) import('./stop.js').then(({ startStop }) => startStop());
  if ($('plans')) import('./till.js').then(({ startPlans }) => startPlans(door));
  return door;
}
