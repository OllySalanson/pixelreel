// The till in the account panel (service/till.mjs), where the service has it on: the plans somebody signed in may pay for by
// the month, what is about to be paid, said in full before Pay, and, once they pay, how it stands, with one press to stop. Pay
// goes to Stripe's own page, which takes the card: nothing of Stripe's is loaded here. door.js brings this in only where the
// panel says there is a till (data-till), so with it off no page loads it. The words here are the service's too.

import { placeHeaders } from './place.js';
import { unreached } from './mine.js';
import { startOwnEnd } from './ownend.js';

/** What the panel says when a press of the till's was not done. None says nothing was taken where that is not known: pressing again never pays twice. */
export const TILL_SAYS = {
  out: 'Sign in first.',
  have: 'You pay for that one already.',
  late: 'Change your card first.',
  changed: 'That price has changed. This is the new one.',
  refused: 'Your bank said no to that card. Nothing was taken.',
  none: 'You are not paying for anything.',
  lost: 'Sorry, that did not work. Try again in a minute.'
};

/** What it says on the way back from Stripe's page (#paid=...), by how that went (Till.back, service/till.mjs). */
export const PAID_SAYS = { yes: 'Thank you. That is paid.', wait: 'Your payment is on its way. Look again in a minute.', no: 'Nothing was taken.', card: TILL_SAYS.refused, seen: '' };

/** What it says as somebody who pays presses Close account, before their second press closes it. */
export const CLOSING_SAYS = 'This stops what you pay, and ends the month you paid for.';

/** A day in words, on the visitor's own clock: "23 January". */
export const daySays = (at, zone = undefined) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: zone }).format(at);

/** The same day a month on from `at`, or that month's last: when the next month is paid, as Stripe bills. */
export function monthOn(at) {
  const day = new Date(at), next = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 1, 12));
  next.setUTCDate(Math.min(day.getUTCDate(), new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 2, 0)).getUTCDate()));
  return next.getTime();
}

const reelsSay = (n) => `${n} new reel${n === 1 ? '' : 's'}`;

/** How what somebody pays stands (`pay`, Till.shown), in words. */
export function paySays(pay, { now = Date.now(), zone = undefined } = {}) {
  if (!pay) return '';
  const day = pay.until ? daySays(pay.until, zone) : '';
  if (pay.state === 'ends') return `You have stopped. No more will be taken. What you paid for lasts until ${day}.`;
  if (pay.state === 'over') return `You have stopped. No more will be taken.${pay.until > now ? ` What you paid for lasts until ${day}.` : ''}`;
  if (pay.state === 'late') return `Your card did not pay this month's ${pay.price}.${pay.left ? ` You can still make ${reelsSay(pay.left)}, for a few days.` : ''}`;
  return `${pay.name}: ${pay.price} a month. ${pay.until > now ? `Next payment on ${day}.` : "This month's payment is on its way."}`;
}

/** What a plan with an ending of its payer's own gives besides its reels (Door.ownOf). */
export const OWN_FACTS = ['Your own name and logo at the end of your reels.', 'When it is busy, yours are made first.'];

/** What a press of Pay for `plan` will do, line by line, before it is pressed: `pay` is what they pay already, if anything. */
export function factsOf(plan, pay = null, { now = Date.now(), zone = undefined } = {}) {
  return [
    `${reelsSay(plan.reels)} every month.`,
    ...(plan.own ? OWN_FACTS : []),
    pay ? `${plan.price} today, less what is left of this month's ${pay.price}. Then ${plan.price} a month.` : `${plan.price} today. Then ${plan.price} a month, from ${daySays(monthOn(now), zone)}.`,
    pay ? 'It is taken from the card you pay with now.' : 'You pay on the next page, with Stripe.',
    'Stop any time, in one press. You keep the month you paid for.',
    'Changed your mind? Email us in the first 14 days and you get it all back.'
  ];
}

/**
 * Wakes the till in the account panel `dialog`. `open(said)` opens the panel on the account, saying `said` and how many reels
 * are left; `says` is the panel's line. Gives { show(signedIn) }, for the panel to say which of its parts is showing.
 */
export function startTill({ dialog, says, open }) {
  const $ = (id) => document.getElementById(id), inside = $('account-in'), till = $('till'), step = $('till-pay');
  const plans = $('till-plans'), how = $('till-says'), keys = { card: $('till-card'), stop: $('till-stop'), keep: $('till-keep') };
  const go = $('till-go'), title = $('till-title');
  let shown = null, chosen = null, busy = false;
  // the ending of their own a plan may give whoever pays for it (ownend.js), where the panel has its step
  const ending = $('own-end') && startOwnEnd({ says, opened: (is) => { inside.hidden = is; } });

  const post = (what, body = {}) => fetch(`/account/plan/${what}`, { method: 'POST', headers: { 'content-type': 'application/json', ...placeHeaders() }, body: JSON.stringify(body) })
    .then(async (res) => ({ ok: res.ok, answer: await res.json().catch(() => ({})) }));

  const paint = (now) => {
    shown = now;
    const { pay = null } = now;
    how.textContent = paySays(pay) || (now.sold ? `Paid plans are only in ${new Intl.ListFormat('en-GB').format(now.sold.map((place) => (/^United /.test(place) ? `the ${place}` : place)))} for now.` : '');
    plans.replaceChildren(...(pay?.state === 'late' ? [] : now.plans).map((plan) => {
      const key = Object.assign(document.createElement('button'), { type: 'button', className: 'btn btn-paper till-plan' });
      key.append(...[['strong', plan.name], ...(plan.own ? [['span', 'Your own name and logo at the end', 'till-whole']] : []), ['span', `${reelsSay(plan.reels)} a month`], ['strong', `${plan.price} a month`]].map(([kind, words, className = '']) => Object.assign(document.createElement(kind), { textContent: words, className })));
      key.addEventListener('click', () => choose(plan));
      return key;
    }));
    keys.card.hidden = !pay;
    keys.card.textContent = pay?.state === 'late' ? 'Change card' : 'Card and receipts';
    keys.card.classList.toggle('btn-gold', pay?.state === 'late');   // the one thing to press, then
    keys.card.classList.toggle('btn-paper', pay?.state !== 'late');
    keys.stop.hidden = !['on', 'late'].includes(pay?.state);
    keys.keep.hidden = pay?.state !== 'ends';
    if (ending) ending.key.hidden = !pay?.own;
    till.hidden = false;
  };

  /** Shows the panel's step before paying for `plan`, or, for none, its account again. */
  const choose = (plan) => {
    chosen = plan;
    inside.hidden = Boolean(plan);
    step.hidden = !plan;
    says.textContent = '';
    if (!plan) return;
    title.textContent = `${plan.name}: ${plan.price} a month`;
    $('till-facts').replaceChildren(...factsOf(plan, shown.pay ?? null).map((line) => Object.assign(document.createElement('li'), { textContent: line })));
    $('till-seller').textContent = `Sold by ${shown.seller.name}. ${shown.seller.email}`;
    go.textContent = `Pay ${plan.price} a month`;
    title.focus();   // for a screen reader to begin at, and the keyboard to go on from
  };

  /** Asks for `what`, one thing at a time with every key off meanwhile; `done(answer)` when it is done. Said in the panel's line if it is not. */
  const press = async (what, body, done) => {
    if (busy) return;
    busy = true;
    const every = [...dialog.querySelectorAll('#till button, #till-pay button')];
    for (const key of every) key.disabled = true;
    says.textContent = 'One moment.';
    let leaving = false;
    try {
      const { ok, answer } = await post(what, body);
      if (ok) { leaving = Boolean(answer.go); says.textContent = leaving ? 'One moment.' : ''; done(answer); return; }
      if (answer.changed || answer.have) { await load(); choose(null); }
      says.textContent = answer.error || TILL_SAYS.lost;
    } catch {
      says.textContent = unreached(navigator.onLine);
    } finally {
      // on its way to Stripe's page the keys stay off, so that a second press has nothing to press
      if (!leaving) { busy = false; for (const key of every) key.disabled = false; }
    }
  };

  const load = () => fetch('/account/plans', { cache: 'no-store', headers: placeHeaders() }).then((res) => (res.ok ? res.json() : null)).then((now) => { if (now) paint(now); }, () => { /* not reached: the account shows without its till */ });
  const back = () => location.pathname + (location.pathname === '/' ? '#make' : '');

  go.addEventListener('click', () => press('start', { plan: chosen.id, amount: chosen.amount, currency: chosen.currency, back: back() }, (answer) => {
    if (answer.go) { location.assign(answer.go); return; }
    choose(null);
    open(PAID_SAYS.yes);
  }));
  $('till-back').addEventListener('click', () => { choose(null); plans.querySelector('button')?.focus(); });
  keys.card.addEventListener('click', () => press('card', { back: back() }, (answer) => location.assign(answer.go)));
  for (const what of ['stop', 'keep']) keys[what].addEventListener('click', () => press(what, {}, (now) => { paint(now); $('account-close').focus(); }));
  dialog.addEventListener('close', () => { if (chosen) choose(null); ending?.close(); });
  // Close account asks twice (door.js), and says first what it ends. A month paid for goes with the account
  $('account-close-it').addEventListener('click', (e) => { if (shown?.pay && e.currentTarget.dataset.sure) says.textContent = CLOSING_SAYS; });
  // come back to with the browser's Back from Stripe's page, a page kept as it was has its keys off still
  addEventListener('pageshow', (e) => {
    if (!e.persisted || !busy) return;
    busy = false;
    for (const key of dialog.querySelectorAll('button')) key.disabled = false;
    says.textContent = '';
  });

  const hash = new URLSearchParams(location.hash.slice(1)), paid = hash.get('paid');
  if (Object.hasOwn(PAID_SAYS, paid ?? '')) {
    history.replaceState(null, '', location.pathname + location.search + (location.pathname === '/' ? '#make' : ''));
    open(PAID_SAYS[paid]);
  }
  return {
    show(signedIn) {
      step.hidden = true;
      ending?.close();
      chosen = null;
      if (signedIn) load(); else till.hidden = true;
    }
  };
}
