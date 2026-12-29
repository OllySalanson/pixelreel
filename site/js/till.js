// The till on the page (service/till.mjs), where the service has it on: the plans page (/plans, startPlans), with what may be paid
// for by the month and what is about to be paid, said in full before Pay; and the plan on the account's own page (/you,
// startPlan), with how it stands and one press to stop. Pay goes to Stripe's own page, which takes the card: nothing of Stripe's
// is loaded here. Only those two pages bring this in (door.js, you.js), so with the till off none does. The words here are the
// service's too.

import { count, countPaid, mention } from './count.js';
import { addressBits } from './door.js';
import { backWhen, dayEnds, untilWhen, zoneHere } from './given.js';
import { placeHeaders, uncounted } from './place.js';
import { unreached } from './mine.js';
import { ANSWER_MS, reach, within } from './older.js';
import { hears, restsOn } from './onepress.js';
import { saidIn, sayIn } from './says.js';
import { toStop } from './stored.js';
import { tearOff, ticketOf } from './ticket.js';

/** What the page says when a press of the till's was not done. None says nothing was taken where that is not known: pressing again never pays twice. */
export const TILL_SAYS = {
  out: 'Sign in first.',
  check: 'First, check your email address.',
  have: 'You pay for that one already.',
  late: 'Change your card first.',
  changed: 'That price has changed. This is the new one.',
  refused: 'Your bank said no to that card. Nothing was taken.',
  bank: 'Your bank wants to check it is you. Nothing is taken until you say yes. Then come back here.',
  sure: 'Tick the box first. No box? Load this page again.',
  old: 'That sum was from a while ago. Here is today\'s.',
  none: 'You are not paying for anything.',
  soon: 'This month\'s payment is on its way. Try again in an hour.',
  lost: 'Sorry, that did not work. Try again in a minute.'
};

/** Back with a new card for a dearer plan: the plan is chosen still, but for whoever was gone for long, who has no box to tick. */
const FRESH_SAYS = 'Your new card is in. Nothing is taken yet.';
/** What it says on the way back from Stripe's page (#paid=...), by how that went (Till.back, service/till.mjs). */
export const PAID_SAYS = { yes: 'Thank you. That is paid.', wait: 'Your payment is on its way. Look again in a minute.', no: 'Nothing was taken.', card: TILL_SAYS.refused, bank: TILL_SAYS.bank, fresh: `${FRESH_SAYS} Tick the box, then press Pay.`, lost: 'No answer came about your card. If this month is still not paid in a minute, press Change card again.', seen: '' };

/** What the account page says to somebody who pays where how it stands could not be asked: with no plan on it and no Stop paying, nothing said that anything was missing. */
export const UNSHOWN_SAYS = 'Your plan did not load. Open this page again to see it, or to stop paying.';

/** The one key of a month that was not paid: to a new card, or, where their bank only wants their yes (`asks`), to where it can ask them (Till.card). */
const lateKey = ({ asks }) => (asks ? 'Go to the check' : 'Change card');

/**
 * What the step before Pay says where nobody can have a new reel made just now (`none`, Door.noneNow). Told "That is all the new reels for today", somebody
 * paid for ten more, and was told the same again (24 Dec 2026). When the day ends is said on their own clock, as the box says it:
 * midnight here is 7 in the evening in New York, and "from midnight" had somebody there wait five hours too long.
 */
export const noneSays = (none, { now = Date.now(), zone = undefined } = {}) => ({ stop: `All of today's new reels are made. You can make yours ${backWhen(dayEnds(now), { now, zone })}.`, paused: 'Sorry, no new reels can be made just now. Yours will wait for you.' })[none] ?? '';

/**
 * A day in words, "23 January", in time zone `zone`, or on the visitor's own clock. A day about money is always said in the zone it
 * was bought in (`pay.zone`), on every page and in every email (letters.mjs), wherever they look at it from: at the ends of a day two
 * zones have two names for one moment, and the page said 27 February where the email said 28 (24 Dec 2026).
 */
export const daySays = (at, zone = undefined) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: zoneHere(zone) }).format(at);
/** The same with its month cut short, "23 Jan", for a seat on the sofa, which on a phone has no room for a September. */
const shortDay = (at, zone = undefined) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: zoneHere(zone) }).format(at);

/** The moment the next month is paid, or the one `many` on, as Stripe bills: the same day a month on from `at` in Greenwich, or that month's last, at the same time of day. */
export function monthOn(at, many = 1) {
  const day = new Date(at), last = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + many + 1, 0)).getUTCDate();
  return Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + many, Math.min(day.getUTCDate(), last)) + (at % 86_400_000);
}

/** What the till says once nothing more will be taken. */
const STOPPED = 'You have stopped', NO_MORE = 'Nothing more will be taken.', STOPPED_SAYS = `${STOPPED}. ${NO_MORE}`;

const reelsSay = (n) => `${n} new reel${n === 1 ? '' : 's'}`;

/** The big words where a card did not pay, over how it stands (paySays): the one thing that matters until it does. */
export const LATE_SAYS = 'Your card did not pay';
/** And where their bank asks first whether it is them (Till.#waitsOnBank), when there is no card to change. */
export const ASKS_SAYS = 'Your bank wants to check it is you';
const lateSays = ({ asks }) => (asks ? ASKS_SAYS : LATE_SAYS);

/** Until when somebody who has stopped may go on, and with how much. */
const lastsSay = ({ left, until, zone }, now) => `${left > 0 ? `${left} reel${left === 1 ? '' : 's'} left,` : 'What you paid for lasts'} until ${untilWhen(until, { now, kept: zone })}.`;

/** How what somebody pays stands (`pay`, Till.shown), in words; `headed` where that they have stopped, and how many reels are left, is over them, big, as on their account. */
export function paySays(pay, { now = Date.now(), zone = pay?.zone, headed = false } = {}) {
  if (!pay) return '';
  const day = pay.until ? daySays(pay.until, zone) : '', till = (at) => untilWhen(at, { now, kept: zone });
  if (pay.state === 'ends') return `${headed ? NO_MORE : `${STOPPED_SAYS} ${lastsSay({ ...pay, zone }, now)}`}${backSays({ ...pay, zone }, now)}`;
  if (pay.state === 'over') return `${STOPPED_SAYS}${pay.until > now ? ` What you paid for lasts until ${till(pay.until)}.` : ''}`;
  if (pay.state === 'late') return `We could not take this month's ${pay.price}. ${pay.asks ? 'Say yes to your bank' : 'Change your card'}, or you go back to free.${pay.left ? ` You can still make ${reelsSay(pay.left)}${pay.holds ? ` until ${till(pay.holds)}` : ''}, unless you stop.` : ''}`;
  return `${pay.name}, ${pay.price} a month. ${pay.until > now ? `${pay.reels} more on ${day}.` : 'This month\'s payment is on its way.'}`;
}

/**
 * How long whoever changed their mind has to ask for their money back, from the moment they pressed Pay: for a first plan, and for a dearer one. It was
 * counted from the first alone, so somebody who had paid for three weeks was promised it back as they moved up, and never could have it (24 Dec 2026).
 */
export const MIND_MS = 14 * 86_400_000;
/** The last moment of it for whoever pressed Pay `at`: the end of that day where they paid (`zone`), as only its day is ever said. Told "by 19 January", somebody who stopped that afternoon was told nothing of it (25 Dec 2026). */
export function mindEnds(at, zone) {
  const days = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: zoneHere(zone) ?? 'Europe/London' }), last = at + MIND_MS, day = days.format(last), quarter = 15 * 60_000;   // every zone's midnight is on a quarter of an hour
  let ends = Math.floor(last / quarter) * quarter + quarter;
  while (days.format(ends) === day) ends += quarter;
  return ends - 1;
}

const PLAN_ENDS = ' Your plan then ends at once.';   // but as an account is deleted (`closing`), which ends it itself
/** Until when somebody may have what they paid back (`back`, the sum), and whom to ask: said wherever they stop, as long as they still may (`refund`), with what it does to what they have: beside "until 5 February", it read as both (25 Dec 2026). */
export const backSays = ({ refund = null, back = 'money', seller, zone }, now = Date.now(), { closing = false } = {}) => (refund > now ? ` Want your ${back} back? Email ${seller} by ${daySays(refund, zone)}.${closing ? '' : PLAN_ENDS}` : '');

/** What is said once somebody who paid has deleted their account, with what Till.close gave, and until when they may have the money back: they can look no more, so all of it is said here, and by email. */
export const closedSays = (ended, now) => ({ said: 'Nothing more will be taken. Your email address and the list of your reels are deleted.', back: backSays(ended, now, { closing: true }).trim() });

/** What leads to who sells, at the end of the terms, the one place that says their name and address (whoSells, service/site.mjs). */
export const WHO_SAYS = 'Who you buy from';
export const WHO_AT = '/terms#who';

/** How often, and how long before a payment, whoever pays is reminded that it goes on (Till.look, service/till.mjs): said before Pay, in the first email and in the terms, and so to be kept to. */
export const REMIND = { months: 6, first: 14, last: 5 };
export const REMIND_SAYS = `We email you a reminder every ${REMIND.months} months, ${REMIND.last} to ${REMIND.first} days before a payment.`;

/** What a plan with an ending of its payer's own gives besides its reels (Door.ownOf). */
export const OWN_FACTS = ['Your own name and logo at the end of your reels.', 'When it is busy, yours are made first.'];

/**
 * What a press of Pay for `plan` will do, before it is pressed: `pay` is what they pay already, if anything. What they get
 * (`title`), what is taken on each of the first two days (`days`, { on, price, gets }, and `was`, what would have been), what else there is to know of what they get (`more`), and
 * the plain facts of paying again and again, a line each (`lines`), in a card of their own by Pay, read straight after "Stop any time in your account.": that it goes on, the least they pay,
 * when we remind them, and their money back. The law asks for them all together, apart from the rest (Digital Markets, Competition and Consumers Act 2024, section 256 and schedule 23, from 1 January 2027). `seller` is the address to write to for the money back: 25 of 40 made-up customers asked
 * where they would stop, and 15 what address "Email us" was (24 Dec 2026).
 * `today` is the sum taken today from somebody moving up, once it is known (Till.sum).
 */
export function payingSays(plan, pay = null, { now = Date.now(), zone = pay?.zone, today = null, seller = 'us' } = {}) {
  const next = daySays(monthOn(now), zone);
  return {
    // moving up, from what and to what: with the new plan alone, one of eight could say that it is in the place of the old one, and not as well (24 Dec 2026)
    title: pay?.reels ? `From ${pay.reels} to ${plan.reels} reels a month` : `${reelsSay(plan.reels)} a month`,
    // somebody moving to another plan has a new month from today too (Till.start), and what is left of the old one taken off
    days: [
      { on: 'Today', price: today ?? plan.price, gets: pay ? `${today ? `${plan.price}, ` : ''}less what is left of your ${pay.price}` : reelsSay(plan.reels) },
      { on: next, price: plan.price, gets: `${plan.reels} more`, ...(pay && pay.state !== 'ends' ? { was: pay.price } : {}) }
    ],
    more: [
      'You keep each month you pay for. Unused reels do not carry over.',   // two in three made-up customers asked, and only the terms said (24 Dec 2026)
      ...(plan.own ? OWN_FACTS : [])
    ],
    lines: [
      `It goes on, at ${plan.price} a month, until you press Stop paying there.`,
      `Stop before ${next.replace(' ', '\u00a0')} and ${today ?? (pay ? 'what you pay today' : plan.price)} is all you pay${pay ? ' for it' : ''}.`,
      REMIND_SAYS,
      `Changed your mind? Email ${seller} by ${daySays(now + MIND_MS, zone).replace(' ', '\u00a0')} and you get ${backTogether(today || !pay ? `your ${today ?? plan.price}` : 'what you pay today', daySays(now + MIND_MS, zone), pay?.refund > now ? { sum: pay.back, day: daySays(pay.refund, zone) } : null)}.${pay ? PLAN_ENDS : ''}`
    ]
  };
}

/** What somebody may have back `by` a day, `sum`, with what they paid `before` that and may still have back too, by a day of its own ({ sum, day }): after "you get", in the step before Pay and its email. */
export const backTogether = (sum, by, before) => (!before ? `${sum} back` : before.day === by ? `back ${sum} and the ${before.sum} you paid before` : `${sum} back, and by ${before.day.replace(' ', '\u00a0')} the ${before.sum} you paid before too`);

/**
 * What the tick on the step to a dearer `plan` says yes to: [the words, the card]. `today` is what is taken now, where that is not a whole
 * month's price, and `card` the last four numbers of the card it is taken from, which may not be known (Till.sum).
 */
export const sureSays = (plan, { today = null, card = null } = {}) => [
  today && today !== plan.price ? `Yes, move me up: ${today} today, then ${plan.price} a month` : `Yes, move me up, ${plan.price} a month`,
  card ? `From your card ending ${card}` : 'From the card you pay with now'
];

/** How long the step to a dearer plan waits to hear what today takes, and what it says when it does not come. */
const SUM_MS = 10_000, UNSUMMED = 'Today\'s sum did not come. Press Pay to ask for it again.';

/** How many presses on nothing are too many, and how long with no press at all before they are forgotten. */
const LOST = 3, QUIET_MS = 10_000;

/**
 * Tells somebody who means their presses from a small hand, or a pocket, pressing all over: `press(nothing)` is each press, on
 * `nothing` or on a key, and `says()` why the tick cannot be ticked now, '' where it can. Three on nothing, and it rests for ten seconds with
 * no press at all; the second time, until the page is loaded again. A tick alone was not enough: a child of two moved her mother up a
 * plan in two taps, and a hand like hers finds a tick, and then Pay, within half an hour. With this it did in none of 5000 goes of an hour each, and
 * a hand that stops and starts, the worst there is, in 5 of 1000 (24 Dec 2026).
 */
export function restless(now = () => Date.now()) {
  let lost = 0, last = 0, times = 0;
  return {
    press(nothing) {
      if (now() - last >= QUIET_MS) lost = 0;
      if (nothing && ++lost === LOST) times++;
      last = now();
    },
    says: () => (times > 1 ? 'Load this page again, then tick the box.' : lost >= LOST && now() - last < QUIET_MS ? 'Wait 10 seconds, then tick the box.' : '')
  };
}

/** What a visitor may pay for, and what they do pay (Till.shown): null where it could not be asked. */
const tillNow = () => reach('/account/plans', { cache: 'no-store', headers: placeHeaders() }).then(({ ok, answer }) => (ok ? answer : null), () => null);

/** What came of a visit to Stripe's page (#paid=, Till.handle), taken out of the address: '' for none. */
export function paidNow() {
  const paid = new URLSearchParams(location.hash.slice(1)).get('paid') ?? '';
  if (!Object.hasOwn(PAID_SAYS, paid)) return '';
  history.replaceState(null, '', location.pathname + location.search);
  return PAID_SAYS[paid];
}

/** Leaves off a calendar, one a day: which day it is `on`, and what is said of it, `big` and `small`, and the sum that `big` is in the place of (`was`), crossed out. */
const leaves = (days) => days.map(({ on, big, small, was }) => {
  const day = document.createElement('li'), a = (tag, textContent, more = {}) => Object.assign(document.createElement(tag), { textContent }, more);
  day.append(a('span', on), a('strong', big), a('p', small));
  if (was) {
    const old = a('s', was);
    old.setAttribute('aria-hidden', 'true');   // no screen reader says that it is crossed out: the words do
    day.children[1].replaceChildren(old, ' ', big, a('b', ` in place of ${was}`, { className: 'sr-only' }));
  }
  return day;
});

/**
 * What the home page says to somebody who has just paid (`pay`, Till.shown), under "Paid. Thank you." (justPaidHtml, front.mjs): the two
 * leaves they paid under (`days`), each with its own news big, what they have today and what is taken again (£2 big on both was "another
 * £2 box, dunno why", 24 Dec 2026), and `next`, what each month is and how long today's reels last. Where nothing more
 * is taken, or its day is not known yet, no leaves, and what they have in words (`has`).
 */
export function thanksSays(pay, { zone = pay.zone } = {}) {
  const day = pay.until ? daySays(pay.until, zone).replace(' ', '\u00a0') : '';
  return {
    days: pay.state === 'on' && day ? [{ on: 'Today', big: `${pay.left} ${pay.left === 1 ? 'reel' : 'reels'}`, small: pay.taken ? `${pay.taken} paid` : 'Paid' }, { on: day, big: pay.taken === pay.price ? `${pay.price} again` : pay.price, small: 'unless you stop' }] : [],
    has: `${pay.taken ? `You paid ${pay.taken}. ` : ''}You have ${reelsSay(pay.left)}${day ? `, to use any time until ${day}` : ''}.`,
    // a shop that pays for its own name and logo made its first reels without them, and nobody had said where they go (25 Dec 2026)
    next: pay.state === 'on' && day ? `It is ${pay.price} a month for ${pay.reels} fresh reels. Your ${pay.left} ${pay.left === 1 ? 'lasts' : 'last'} until ${day}.${pay.own ? ' Add your own name and logo in your account, before your first one.' : ''}` : ''
  };
}

/**
 * Back on the home page from paying: said over the box, once, in the place of its big words, which boot.js has put out of sight already
 * (`data-paying`). Where the service knows of no payment (an address typed, or kept), those words are back; and where it cannot be
 * asked, their account's page says the rest.
 */
export async function startThanks() {
  const root = document.documentElement, $ = (id) => document.getElementById(id), says = paidNow();
  if (says !== PAID_SAYS.yes) { delete root.dataset.paying; $('mynotes-says').textContent = says; return; }
  const now = await tillNow();
  if (now && !now.pay) { delete root.dataset.paying; return; }
  countPaid(now);
  const { days, has, next } = now ? thanksSays(now.pay) : { days: [], has: 'Your new reels are ready to use.', next: '' };
  $('just-paid').toggleAttribute('data-leaves', days.length > 0);
  if (days.length) {
    const list = Object.assign(document.createElement('ul'), { className: 'till-days' });
    list.setAttribute('role', 'list');
    list.append(...leaves(days));
    $('just-paid-has').replaceChildren(list);
  } else $('just-paid-has').textContent = has;
  $('just-paid-next').textContent = next;
}

/**
 * The till's keys in `area`, which says how a press goes in its line `says`: press(what, body, done) asks for `what`
 * (/account/plan/<what>), one thing at a time with every key off meanwhile, and `done(answer)` when it is done. Said if it is
 * not, and `stale(answer, lost)` where what was shown no longer holds: `lost` says that the answer to a press before this one never
 * came, so it may have been done all the same. Where nobody is signed in any more, `out(what)` is the way in, and whether it is.
 */
function tillKeys(area, says, stale = () => {}, out = async () => false) {
  let busy = false, lost = false;
  const off = (is) => { for (const key of area.querySelectorAll('button')) key.disabled = is; };
  // come back to with the browser's Back from Stripe's page, a page kept as it was has its keys off still
  addEventListener('pageshow', (e) => {
    if (!e.persisted || !busy) return;
    busy = false;
    off(false);
    says.textContent = '';
  });
  return async (what, body, done) => {
    if (busy) return;
    busy = true;
    off(true);
    says.textContent = 'One moment.';
    let ok = false, leaving = false, answer = {};
    try {
      const res = await reach(`/account/plan/${what}`, { method: 'POST', headers: { 'content-type': 'application/json', ...placeHeaders() }, body: JSON.stringify(body) }, ANSWER_MS.money);
      ({ ok } = res);
      answer = res.answer ?? {};
      leaving = ok && Boolean(answer.go);
      if (!leaving) says.textContent = ok ? '' : answer.error || TILL_SAYS.lost;
      if (!ok && !(res.status === 401 && await out(what))) await stale(answer, lost);
    } catch {
      lost = true;
      says.textContent = unreached(navigator.onLine);
    } finally {
      // on its way to Stripe's page the keys stay off, so that a second press has nothing to press
      if (!leaving) { busy = false; off(false); }
    }
    if (ok) done(answer);
  };
}

/**
 * Wakes the plan on the account page (youHtml, service/member.mjs). Gives { show(of), stop(), known(), waits() }: `show` asks how it stands, for the
 * account whose mark is `of`, and `stop` stops it, as its key does, where there is anything to stop, and says whether nothing is paid any more. `known` is whether what they pay has come, and `waits` whether a payment is on its way. `changed()` is told as they stop, or start again, for what the page says of the reels left, and `out(what)`
 * of a press of `what` where they are signed in no more: whether it has them sign in.
 */
export function startPlan({ changed = () => {}, out = async () => false } = {}) {
  const $ = (id) => document.getElementById(id), area = $('till'), says = $('till-says');
  const keys = { card: $('till-card'), stop: $('till-stop'), keep: $('till-keep') };
  const signIn = (what) => out(what).then((is) => { if (is) says.textContent = ''; return is; }), press = tillKeys(area, says, () => gone(), signIn);
  let shown = null, turn = 0, theirs = null, unshown = false;   // `unshown`: it says that their plan did not load
  // the one question, once they have stopped and for as long as they have: nothing waits on it, and it is asked only of somebody whose answer is counted (came.js)
  const why = $('till-why'), ask = (is) => { if (why) why.hidden = !is || document.documentElement.dataset.came === undefined || uncounted(); };
  for (const key of why?.querySelectorAll('[data-why]') ?? []) key.addEventListener('click', () => {
    count('why_stopped', { why: key.dataset.why });
    ask(false);
    says.textContent = 'Thank you.';
    restsOn(says);
  });
  // the ending of their own a plan may give whoever pays for it (ownend.js), where the page has its step: in the place of the cards
  const ending = $('own-end') && import('./ownend.js').then(({ startOwnEnd }) => startOwnEnd({ says, opened: (is) => { $('you-cards').hidden = is; }, out: () => signIn('ending') }));
  const plan = $('you-plan'), title = $('you-band-title'), first = plan.parentElement, cardAt = keys.card?.parentElement;

  const paint = (now) => {
    shown = now;
    const { pay = null } = now;
    const late = pay?.state === 'late', ends = pay?.state === 'ends';
    const big = $('you-stands');
    if (late || ends) big.textContent = late ? lateSays(pay) : `${STOPPED}.`;
    big.hidden = !late && !ends;   // over how many reels are left, which door.js writes, whenever it likes, or, where a card did not pay, in its place
    big.nextElementSibling.hidden = late;
    plan.textContent = paySays(pay, { headed: true });
    if (ends) {
      // that nothing more is taken, on a line of its own: with the rest in one block, nobody of eight read it (24 Dec 2026)
      const said = (tag, words) => Object.assign(document.createElement(tag), { textContent: words }), rest = plan.textContent.slice(NO_MORE.length).trim();
      plan.replaceChildren(said('strong', NO_MORE), ...(rest ? [' ', said('span', rest)] : []));
    }
    plan.hidden = !pay;
    $('you-when').hidden = ['on', 'late'].includes(pay?.state);   // when more come, said with what they cost instead
    $('till-plans').hidden = !pay || late || !now.plans.length;
    keys.card.hidden = !pay && !now.receipts;
    if (late) $('you-offer').after(keys.card); else cardAt.append(keys.card);   // on the first line, as nothing else there matters until it pays
    // whoever has paid keeps the way to their receipts, and to take their card away, once the plan has ended (24 Dec 2026)
    $('till-card-line').hidden = late || keys.card.hidden;
    $('till-card-line').classList.toggle('you-pays', !now.receipts);
    keys.card.textContent = late ? lateKey(pay) : 'Open';
    keys.card.classList.toggle('btn-gold', late);   // the one thing to press, then
    keys.card.classList.toggle('btn-paper', !late);
    keys.stop.hidden = !['on', 'late'].includes(pay?.state);
    keys.keep.hidden = !ends;
    return ending?.then((one) => { one.show(Boolean(pay?.own || now.ending), !pay?.own); });   // and to what they gave it, kept once their plan has ended
  };
  // refused as nothing is paid any more, its card having failed meanwhile: that stood beside the old price, and a Stop paying to press for ever (25 Dec 2026)
  const gone = () => look().then(() => { if (shown && !shown.pay && says.textContent) { first.append(says); restsOn(says); } });
  // what is said of a press is said on its own line, where it was pressed: on a phone the first line is long out of sight
  for (const key of Object.values(keys)) key.addEventListener('click', () => key.closest('li').firstElementChild.append(says));
  keys.card.addEventListener('click', () => press('card', {}, (answer) => location.assign(answer.go)));
  const change = (what) => press(what, {}, async (now) => {
    turn++;   // how it stood before this press is not put over how it stands now
    paint(now);
    // a month its card never paid for is over at once, with nothing left to start again: said, as there is no plan to say it of
    if (!now.pay) { first.append(says); says.textContent = STOPPED_SAYS; }
    restsOn(now.pay ? title : says);   // the big words, with how it stands under them read out too (TOLD in member.mjs)
    ask(what === 'stop');
    await changed(what);
  });
  for (const what of ['stop', 'keep']) keys[what].addEventListener('click', () => change(what));
  const waits = () => saidIn(says) === PAID_SAYS.wait;   // never by the words there: read in Polish, they were not these, and "Thank you" never came (25 Dec 2026)
  const back = paidNow();
  if (back) sayIn(says, back);
  for (const one of area.querySelectorAll('.you-offer')) one.hidden = waits();   // paid a moment ago, and not here yet: nothing is sold to them twice
  // asked at once where the page came signed in, and not after who they are: the page is still until this is in it (you.js)
  let early = document.documentElement.dataset.account === 'in' ? tillNow() : null;
  const show = async (of = null) => {
    if (of !== theirs) {   // somebody else is in now: what the last one pays, and was told of it, is not theirs
      if (shown) { turn++; paint({ plans: [] })?.catch(() => {}); shown = null; unshown = false; says.textContent = ''; }
      theirs = of;
    }
    return look();
  };
  const look = () => { const asking = early ?? tillNow(), mine = turn, first = early !== null; early = null; return asking.then((now) => (first && !now?.signedIn ? tillNow() : now)).then(async (now) => {
    if (mine !== turn) return;
    if (!now && !shown && document.documentElement.dataset.paid && !says.textContent) { unshown = true; says.textContent = UNSHOWN_SAYS; }
    if (!now?.signedIn) return;
    const asked = shown?.pay?.asks, waited = waits();
    await paint(now);
    if (unshown) { unshown = false; says.textContent = ''; }
    if (!(asked || waited) || now.pay?.state !== 'on') return;
    says.textContent = PAID_SAYS.yes;
    for (const one of area.querySelectorAll('.you-offer')) one.hidden = false;
    await changed();
  }).finally(() => { delete document.documentElement.dataset.paying; }); };   // boot.js
  // come back to with the browser's Back, as Stripe's page to say yes to their bank on leads nowhere
  addEventListener('pageshow', (e) => { if (e.persisted && shown?.pay?.asks) look(); });
  const paying = () => ['on', 'late'].includes(shown?.pay?.state);
  return { show, waits, known: () => Boolean(shown), stop: async () => {
    if (!shown) return false;
    if (!paying()) return true;
    first.append(says);
    await change('stop');
    return !paying();
  } };
}

/** How often, and how many times, it is asked whether a payment their bank was asked about is paid, once they are back from saying yes (startPlans). */
export const LOOK_MS = { now: 3000 }, LOOK_TIMES = 20;

/** Where a tab keeps the plan chosen by somebody who has first to sign in, or check their address: { plan, at }. */
const CHOSEN = 'pixelreel-plan', CHOSEN_MS = 30 * 60_000;

/** Wakes the plans page (plansHtml, service/member.mjs). `door` is the front door (startDoor, door.js), for somebody who has to sign in first. */
export function startPlans(door) {
  const $ = (id) => document.getElementById(id), pick = $('plans-pick'), says = $('plans-says'), step = $('till-pay'), go = $('till-go'), change = $('till-change'), bank = $('till-bank'), account = $('plans-you'), card = $('plans-card');
  const cards = [...pick.querySelectorAll('[data-plan]')], move = $('till-move'), sure = $('till-sure'), hand = restless();
  const title = $('plans-title'), asks = [...title.childNodes], have = ['price', 'each', 'have'].map((part) => $(`plans-now-${part}`)), free = have.map((one) => one.textContent);
  let shown = null, chosen = null, from = null, sum = {}, asked = 0;   // `asked` is how often the plans have been asked for

  const paint = (now) => {
    shown = now;
    const { pay = null } = now, late = pay?.state === 'late';
    for (const one of cards) {
      const plan = late ? null : now.plans.find(({ id }) => id === one.dataset.plan);
      one.hidden = !plan;
      if (plan) one.querySelector('[data-price]').textContent = plan.price;
    }
    delete document.documentElement.dataset.priced;   // known now (boot.js)
    title.replaceChildren(...(late ? [lateSays(pay)] : asks));
    account.hidden = !pay;
    $('plans-mine').hidden = !pay;
    if (late) card.textContent = lateKey(pay);
    card.hidden = !late;   // the one thing to press, then: Get more now leads here, and there was nothing to press for it (23 Dec 2026)
    // what they have, said of a plan that goes on, and of one they stopped until what they paid for is over: its seat was empty, as if they had never had it (25 Dec 2026)
    const lasts = pay?.state === 'ends' && pay.until > Date.now();
    $('plans-now').hidden = Boolean(pay) && pay.state !== 'on' && !lasts;
    delete $('plans-now').dataset.styled;   // the script says now, and not the styles: with this left on it, hidden hides nothing
    // whose seat on the sofa what they have is: the one it is sold from, or, of a plan that is sold no longer, one nobody is in, as the first has the way to their account; and the first for the
    // free ones. A month not paid has the whole front to itself. (By its number, never by the words on its key: read in Polish, they had the first seat, under the way to their account)
    pick.dataset.mine = $('plans-now').dataset.seat = cards.find((one) => pay && Number(one.dataset.reels) === pay.reels)?.dataset.seat ?? (pay && cards.find((one) => one.hidden)?.dataset.seat) ?? 'cat';
    pick.toggleAttribute('data-late', late);
    // with nothing to buy and no plan going on, the keys left have the middle of the sofa: by itself in the cat's seat, the way to their account looked lost
    pick.toggleAttribute('data-alone', late || (Boolean(pay) && $('plans-now').hidden && cards.every((one) => one.hidden)));
    $('plans-now').toggleAttribute('data-lasts', lasts);   // smaller words: in the letters of a price "Stopped" is wider than its seat
    const said = !pay ? free : lasts ? ['Stopped', '', `Yours until ${shortDay(pay.until, pay.zone)}.`] : [pay.price, 'a month', 'You have this now.'];   // and as it was for whoever signs in next on the same page
    have.forEach((one, i) => { one.textContent = said[i]; });
    // nothing for sale where they are, or nothing dearer than what they have: said, never left out without a word, and gone once it is so no longer
    const line = now.sold ? `Paid plans are only in ${new Intl.ListFormat('en-GB').format(now.sold.map((place) => (/^United /.test(place) ? `the ${place}` : place)))} for now.`
      : pay && pay.state !== 'on' ? paySays(pay)
      : pay && !now.plans.length ? `That is the biggest plan there is.${pay.left ? '' : ` More come on ${daySays(pay.until, pay.zone)}.`}` : '';
    if (line) sayIn(says, line);
    else if (saidIn(says)) says.textContent = '';
  };

  const keep = (plan) => { try { if (plan) sessionStorage.setItem(CHOSEN, JSON.stringify({ plan: plan.id, at: Date.now() })); else sessionStorage.removeItem(CHOSEN); } catch { /* chosen again once they are signed in */ } };
  const kept = () => {
    try {
      const { plan, at } = JSON.parse(sessionStorage.getItem(CHOSEN) || '{}');
      return Date.now() - at < CHOSEN_MS ? shown?.plans.find((one) => one.id === plan) : undefined;
    } catch { return undefined; }
  };

  /** Has the step's gold key be Pay, or, where the card they pay with was `refused`, Change card. */
  const payable = (refused = false) => {
    go.classList.toggle('btn-gold', !refused);
    go.classList.toggle('btn-paper', refused);
    change.hidden = !refused;
    asksBank(null);
  };

  /**
   * Has the step's one gold key lead to `page`, Stripe's, where their bank asks them first (Till.#toBank); or, for none, be Pay again. It opens beside this
   * page, as nothing there leads back here: as they come back they are looked for, and thanked once it is paid.
   */
  const asksBank = (page) => {
    bank.hidden = !page;
    go.hidden = Boolean(page);
    if (page) { bank.href = page; bank.focus(); } else bank.removeAttribute('href');
  };
  let looking = false;
  const looked = async () => {
    if (looking || bank.hidden || document.visibilityState === 'hidden') return;
    looking = true;
    // its own message to us may be a moment behind them
    for (let times = 0; times < LOOK_TIMES && !bank.hidden && document.visibilityState !== 'hidden'; times++) {
      const now = await tillNow();
      if (now?.pay && now.pay.name === chosen?.name && !bank.hidden) { location.assign('/#paid=yes'); break; }
      await new Promise((done) => { setTimeout(done, LOOK_MS.now); });
    }
    looking = false;
  };
  document.addEventListener('visibilitychange', looked);
  addEventListener('focus', looked);

  /** What they pay now, which a dearer plan takes the place of: null for a first plan, or one after another has ended. */
  const paysNow = () => (shown.pay && shown.pay.state !== 'over' ? shown.pay : null);

  /** Has Pay wait for the tick, on the step that has one. It can still be pressed, and says what it waits for. */
  const waits = () => go.setAttribute('aria-disabled', String(!move.hidden && !sure.checked));

  /**
   * On the step to a dearer plan, asks for the tick Pay waits for, with what is taken today and from which card once the service has
   * asked (Till.sum): nothing can be ticked before that is there, and with no sum there is no paying. The first plan has none, as Stripe's page comes between.
   */
  const askSure = async (plan) => {
    sum = {};
    sure.checked = false;
    sure.disabled = true;
    move.hidden = !(plan && paysNow());
    waits();
    if (move.hidden) return;
    [$('till-sure-says').textContent] = sureSays(plan);
    $('till-sure-card').textContent = 'One moment.';
    const body = JSON.stringify({ plan: plan.id }), headers = { 'content-type': 'application/json', ...placeHeaders() };
    const said = await within(SUM_MS, (signal) => fetch('/account/plan/sum', { method: 'POST', headers, body, signal }).then((res) => (res.ok || res.status === 409 ? res.json() : {}))).catch(() => ({}));
    if (chosen !== plan) return;
    sum = said;
    if (!sum.today) { sum = { none: true }; $('till-sure-card').textContent = said.error || UNSUMMED; return; }
    [$('till-sure-says').textContent, $('till-sure-card').textContent] = sureSays(plan, sum);
    paintStep(plan, sum.today);
    sure.disabled = false;
  };

  /** Writes the step before paying for `plan`: with what is taken `today`, once that is known. */
  const seatOf = (plan) => cards.find((one) => one.dataset.plan === plan.id);
  let ticketed = '';
  const paintStep = (plan, today = null) => {
    const { title, days, more, lines } = payingSays(plan, paysNow(), { today, seller: shown.seller?.email }), a = (tag, textContent) => Object.assign(document.createElement(tag), { textContent });
    $('till-title').textContent = title;
    $('till-title').classList.toggle('sr-only', !paysNow());   // the ticket says it, all but that it is in the place of what they have
    if (ticketed !== plan.id + plan.price) { ticketed = plan.id + plan.price; $('till-ticket').replaceChildren(ticketOf(seatOf(plan))); }
    $('till-days').replaceChildren(...leaves(days.map(({ on, price, gets, was }) => ({ on, big: price, small: gets, was }))));
    for (const [id, said] of [['till-more', [more.join(' ')]], ['till-facts', lines]]) $(id).replaceChildren(...said.map((line) => { const p = a('p', ''); p.append(...line.split(/(\S+@\S+)/).flatMap((bit, n) => (n % 2 ? addressBits(bit) : [bit]))); return p; }));
    go.textContent = today && today !== plan.price ? `Pay ${today} today` : `Pay ${plan.price} a month`;   // what the press takes: the month's price is in the words beside its tick
  };

  /** Shows the step before paying for `plan`, or, for none, the plans again. */
  const choose = (plan) => {
    const at = plan && !pick.hidden && from?.getBoundingClientRect();
    chosen = plan;
    payable();
    pick.hidden = Boolean(plan);
    step.hidden = !plan;
    $('till-says').textContent = plan ? noneSays(shown.none) : '';
    // back on what was pressed, or, where that is for them no longer, on the way to their account
    if (!plan && globalThis.history?.scrollRestoration) history.scrollRestoration = 'auto';
    if (!plan) { askSure(null); (from?.closest('[data-plan]').hidden && !account.hidden ? account : from)?.focus(); return; }
    paintStep(plan);
    if ($('till-seller')) $('till-seller').textContent = `Sold by ${shown.seller.name}. ${shown.seller.email}`;   // else the way to who that is, in the terms
    askSure(plan);
    $('till-title').focus({ preventScroll: true });   // for a screen reader to begin at, and the keyboard to go on from
    if (globalThis.history?.scrollRestoration) history.scrollRestoration = 'manual';   // back from Stripe or their account by the browser's own Back, they are at the top of the sofa, not as far down it as Pay was
    globalThis.scrollTo?.({ top: 0, behavior: 'instant' });   // its key was low on a small phone, and the step opened with its head behind the bar
    if (at) tearOff(at, $('till-ticket').firstElementChild, seatOf(plan));
  };
  // signed in, or their address checked, since: on with the plan they chose
  const on = () => {
    const plan = kept();
    if (!plan || !shown.signedIn || shown.unchecked) return;
    keep(null);
    choose(plan);
    from ??= seatOf(plan).querySelector('[data-choose]');   // pressed before they signed in, on a page that has gone since: Back had nowhere to land
  };
  /** Opens the way in, over the page, with the ticket for what they are signing in to buy at its head. */
  const askIn = (plan, opener) => {
    const ticket = ticketOf(seatOf(plan));
    door.signUp('', { from: opener, said: 'Sign in first. Nothing is paid yet.', to: ticket });
    tearOff(opener.getBoundingClientRect(), ticket, seatOf(plan));
  };
  // signed out on another device as this page stood open: Pay said "Sign in first.", and there was nothing to sign in by (24 Dec 2026). In, they are back on this step
  const wayIn = async () => {
    const plan = chosen;
    if ((await door.now({ fresh: true }))?.signedIn !== false) return false;
    if (plan) { keep(plan); askIn(plan, go); } else door.signUp('', { from: card, said: TILL_SAYS.out });
    return true;
  };
  const load = () => { const turn = ++asked; return tillNow().then((now) => { if (now && turn === asked) paint(now); return now; }); };   // two asked for at once: the last is what is shown
  let asking = true;
  const loaded = load().then((now) => {
    asking = false;
    if (now) on();
    else if (document.documentElement.dataset.priced) says.textContent = unreached(navigator.onLine);   // no price is shown, so why is (boot.js)
  });

  for (const one of cards) hears(one.querySelector('[data-choose]'), async (e) => {
    from = e.currentTarget;
    says.textContent = '';
    const first = asking;   // asked for as the page opened, and waited for with this press: with no answer it is said, and not asked for all over again
    await loaded;
    const plan = (shown ?? (first ? null : await load()))?.plans.find(({ id }) => id === one.dataset.plan);
    if (!plan) { says.textContent = shown ? TILL_SAYS.lost : unreached(navigator.onLine); return; }
    if (!paysNow()) mention('shop', { step: 'plan' });   // whoever moves up goes to no page of Stripe's: counted here, they were as many who chose and gave up
    if (shown.signedIn && !shown.unchecked) { choose(plan); return; }
    keep(plan);
    if (shown.signedIn) says.textContent = await door.prove({ from });
    else askIn(plan, from);
  }, says);   // on a slow line what they cost is not here yet, and the press said nothing: the key says One moment. until it is
  addEventListener('pixelreel-account', () => { load().then((now) => { if (now) on(); }); });
  // their country put right, or another chosen: what is sold there, in its money, on the step before Pay too. Somebody taken to be abroad put it
  // right and was still told nothing is sold there, until they loaded the page again (24 Dec 2026)
  addEventListener('place', () => { load().then((now) => {
    if (!now || now !== shown || !chosen) return;
    const plan = now.plans.find(({ id }) => id === chosen.id);
    if (plan?.price !== chosen.price) choose(plan ?? null);
  }); });

  const press = tillKeys(step, $('till-says'), async (answer, lost) => {
    if (answer.card) payable(true);
    if (!answer.changed && !answer.have) return;
    // the plan as it is now, with why, on the step it was pressed on; one they pay for already is on their account's page. What the page says they
    // have now is asked for too (showLeft, door.js): it named the small plan just after the big one was paid for (24 Dec 2026)
    const [now] = await Promise.all([load(), door.now({ fresh: true })]), plan = now?.plans.find((one) => one.id === chosen?.id);
    choose(plan ?? null);
    // paid for by a press whose answer never came: they are thanked for it now, and it is counted as it would have been then
    const paid = answer.have && lost;
    if (paid) countPaid(now);
    (plan ? $('till-says') : says).textContent = paid ? PAID_SAYS.yes : answer.error;
    if (!plan) account.scrollIntoView?.({ block: 'end' });   // with what was said over it in sight too, and not under the bar: Pay was further down the page than this
  }, wayIn);
  document.addEventListener('pointerup', (e) => {
    hand.press(!e.target.closest?.('a, button, input, label, summary'));
    if (hand.says() && sure.checked) { sure.checked = false; waits(); }
  });
  sure.addEventListener('change', () => {
    const says = sure.checked ? hand.says() : '';
    if (says) sure.checked = false;
    $('till-says').textContent = says;
    waits();
  });
  go.addEventListener('click', () => {
    if (!move.hidden && !sure.checked) {
      if (sum.none) { askSure(chosen); return; }
      $('till-says').textContent = 'Tick the box first.';
      sure.focus();
      return;
    }
    $('till-ticket').firstElementChild.dispatchEvent(new Event('cheer'));
    toStop.done();   // what they last asked for is this
    press('start', { plan: chosen.id, amount: chosen.amount, currency: chosen.currency, ...(move.hidden ? {} : { sure: true, at: sum.at }) }, (answer) => {
      // the words first: said after, they would push the key it goes to off a small screen
      if (answer.bank) { $('till-says').textContent = TILL_SAYS.bank; asksBank(answer.bank); return; }
      if (answer.go) mention('shop', { step: 'stripe' });
      location.assign(answer.go ?? '/#paid=yes');
    });
  });
  change.addEventListener('click', () => { const plan = chosen; press('card', { change: true }, (answer) => { keep(plan); location.assign(answer.go); }); });   // back on this step, with the new card in or not
  const pressOver = tillKeys(pick, says, undefined, wayIn);
  card.addEventListener('click', () => pressOver('card', {}, (answer) => location.assign(answer.go)));
  addEventListener('pageshow', (e) => { if (e.persisted && shown?.pay?.asks) load(); });   // as on the account page (startPlan)
  $('till-back').addEventListener('click', () => { keep(null); choose(null); });
  const back = paidNow();
  if (back === PAID_SAYS.no) mention('shop', { step: 'unpaid' });
  if (back) loaded.then(() => { (chosen ? $('till-says') : says).textContent = chosen ? [back, noneSays(shown.none)].filter(Boolean).join(' ') : back === PAID_SAYS.fresh ? FRESH_SAYS : back; });
}
