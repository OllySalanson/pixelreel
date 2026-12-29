// The till, behind the front door (door.mjs) and a switch of its own (PIXELREEL_TILL=1), off unless set: a signed-in visitor
// may pay by the month, with Stripe, for more new reels than a free account has. What is on sale, what each plan is called,
// what it costs in pounds and in dollars, and how many reels it gives, are one setting (PIXELREEL_PLANS). The visitor pays on
// Stripe's own page, so no card number ever reaches this service, and no script of Stripe's runs on the website.
//
// What an account has paid for is kept with it (`pay`), and is always read from Stripe, never worked out from what a message
// or a page says: a payment's way back to the website, a message from Stripe (its webhook) and each press all end in the same
// apply(), which asks Stripe how the subscription stands and writes that. So messages that come twice, late or out of order
// change nothing, and one that never comes is made up for by the next. A month's reels begin when that month is paid.
//
// Nobody pays twice for one press: an account has at most one page of Stripe's open to pay on (`buy`), which can be paid once,
// asked for with a key that gives the same page however often it is asked for; and an account that pays already never gets one.
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { countryOf, placeName } from '../site/js/place.js';
import { mindEnds, monthOn, REMIND, REMIND_SAYS, TILL_SAYS } from '../site/js/till.js';
import { asItIs } from './keep-awake.mjs';
import { createStripe, isPractice, signedByStripe, StripeError } from './stripe.mjs';

/** How the currencies a plan may be priced in are written. */
const SIGNS = { '£': 'gbp', $: 'usd' };
const signOf = (currency) => Object.keys(SIGNS).find((sign) => SIGNS[sign] === currency);

/** How often an account past the end of the month it paid for is looked up at Stripe, and how long whoever asked waits for that. */
const LOOK_EVERY_MS = 10 * 60_000, LOOK_MS = 3000;

/** The same, for an account sent to pay on a page nobody has said the end of: "Look again in a minute" has to be true. */
const BOUGHT_EVERY_MS = 20_000;

/** For how long the sum shown to somebody moving to a dearer plan is still the sum taken (sum): longer, and it is shown afresh. */
const SUM_S = 30 * 60;

/** What is left at `at` (seconds) of the month subscription `sub` is in, in the smallest coin: to the second and rounded, as Stripe itself works it out. */
const leftOf = (sub, at) => {
  const { price, current_period_start: from, current_period_end: until } = sub.items.data[0];
  return Math.round(price.unit_amount * Math.min(1, Math.max(0, (until - at) / (until - from))));
};

/** What Stripe says of a payment whose bank would have its customer say yes to it first, where it was asked in a way that cannot ask them; and how long its page for that lasts. */
const BANK_ASKS = ['subscription_payment_intent_requires_action', 'invoice_payment_intent_requires_action', 'authentication_required'], ASKING_MS = 24 * 3600_000;
/** The last four numbers of `way`, a way to pay as Stripe has it, or null for one with no card. */
const lastFour = (way) => /^\d{4}$/.exec(way?.card?.last4)?.[0] ?? null;

/** How long after its card was seen to on Stripe's page an unpaid month is tried again, once, as its owner comes back. */
const FIXING_MS = 60 * 60_000;

/** The most a message from Stripe may be, in bytes: theirs are a few thousand. */
const HOOK_MOST = 512 * 1024;

/** How often who is to be reminded is looked up (Till.look), and where it is kept that it was. */
const REMIND_EVERY_MS = 12 * 3600_000, REMINDED = 'till/reminded';

/** The plain facts of paying `price` again and again, as they stand by Stripe's own key: those of the step before it (payingSays, site/js/till.js), with no day named. `host` is where to stop. */
const factsBy = (price, { seller, host }) => `It goes on, and you pay ${price} a month, until you stop. Stop any time: open Your account at ${host}/you and press Stop paying. Stop before the second payment and ${price} is all you pay. ${REMIND_SAYS} Changed your mind? Email ${seller} within 14 days and you get your ${price} back.`;

/** A price in words: "£1", "$2.50". `amount` is in pence or cents. */
export const priceSays = (amount, currency) => `${signOf(currency) ?? `${currency.toUpperCase()} `}${amount % 100 ? (amount / 100).toFixed(2) : amount / 100}`;

/** A price as set ("£1", "$2.50"): { currency, amount }. Throws an Error for anything else, saying which setting is wrong. */
function priceOf(said, name) {
  const [, sign, sum] = /^([£$])\s*(\d{1,4}(?:\.\d{2})?)$/.exec(said) ?? [];
  if (!sign || !(Number(sum) > 0)) throw new Error(`${name}: "${said}" is not a price in pounds or dollars, such as £1 or $2.50`);
  return { currency: SIGNS[sign], amount: Math.round(Number(sum) * 100) };
}

/**
 * The plans, from their one setting: "small: Small, 10, £1, $2; big: Big, 20, £2, $3, off" is two, each its id (which never
 * changes once somebody has paid for it), its name, how many new reels a month, and its price a month in each currency. "off"
 * at its end takes it off sale: nobody new can have it, and whoever pays for it already keeps it. With every plan off, the
 * till sells nothing and still lets whoever pays see to their card, or stop. "own" there gives whoever pays for it an ending of
 * their own on their reels, and has them read first (Door.ownOf).
 */
export function plansOf(value, name = 'PIXELREEL_PLANS') {
  const plans = String(value ?? '').split(';').map((one) => one.trim()).filter(Boolean).map((one) => {
    const [, id, rest] = /^([a-z][a-z0-9-]{0,29})\s*:\s*(.+)$/.exec(one) ?? [];
    const [called, reels, ...prices] = (rest ?? '').split(',').map((part) => part.trim());
    const words = [];
    while (['off', 'own'].includes(prices.at(-1)?.toLowerCase())) words.push(prices.pop().toLowerCase());
    if (!id || !called || !/^[1-9]\d{0,4}$/.test(reels ?? '') || !prices.length) throw new Error(`${name}: "${one}" is not a plan, such as small: Small, 10, £1, $2`);
    return { id, name: called, reels: Number(reels), sale: !words.includes('off'), ...(words.includes('own') ? { own: true } : {}), prices: Object.fromEntries(prices.map((price) => priceOf(price, name)).map(({ currency, amount }) => [currency, amount])) };
  });
  if (new Set(plans.map((plan) => plan.id)).size !== plans.length) throw new Error(`${name} names a plan twice`);
  if (!plans.length) throw new Error(`${name} names no plan`);
  return plans;
}

/** Where plans may be bought and in which currency, as set: "GB £, US $" is { GB: 'gbp', US: 'usd' }. */
function placesOf(value, name = 'PIXELREEL_TILL_PLACES') {
  return Object.fromEntries(String(value).split(',').map((one) => {
    const [, country, sign] = /^\s*([A-Z]{2})\s*([£$])\s*$/.exec(one) ?? [];
    if (!country) throw new Error(`${name}: "${one.trim()}" is not a country and its currency, such as GB £`);
    return [country, SIGNS[sign]];
  }));
}

/**
 * The till's settings, from `env`: null where it is off. `door` is the front door's own (doorSettings), which it stands behind.
 * Throws an Error that says what is missing or wrong, for the log: then nothing is sold, and the site is as it was without it.
 */
export function tillSettings(env, door) {
  if (env.PIXELREEL_TILL !== '1') return null;
  if (!door) throw new Error('the front door is off (PIXELREEL_DOOR), and only somebody signed in can pay');
  const need = (name) => {
    if (!env[name]?.trim()) throw new Error(`${name} is not set`);
    return env[name].trim();
  };
  if (door.stop === null) throw new Error('PIXELREEL_STOP is not set, and nothing is sold without the day\'s safety stop');
  const { free } = door.plans;
  if (!free) throw new Error('PIXELREEL_REELS_PLAN_FREE is not set, so a free account has no end of reels and there is nothing to sell');
  const key = need('PIXELREEL_STRIPE_KEY'), hook = need('PIXELREEL_STRIPE_HOOK');
  if (!/^[sr]k_(test|live)_/.test(key)) throw new Error('PIXELREEL_STRIPE_KEY is not one of Stripe\'s secret or restricted keys (sk_ or rk_)');
  if (!hook.startsWith('whsec_')) throw new Error('PIXELREEL_STRIPE_HOOK is not a Stripe endpoint\'s signing secret (whsec_)');
  // live (the image sets NODE_ENV=production), never a practice key, whose cards that take no money would unlock real reels; and
  // anywhere else never a live one, so that nothing tried from a checkout takes anybody's money
  if ((env.NODE_ENV === 'production') === isPractice(key)) throw new Error(isPractice(key) ? 'PIXELREEL_STRIPE_KEY is a practice key, whose cards pay nothing: set the live one' : 'PIXELREEL_STRIPE_KEY is the live one, which takes real money: use a practice key here');
  const plans = plansOf(need('PIXELREEL_PLANS')), places = placesOf(env.PIXELREEL_TILL_PLACES?.trim() || 'GB £, US $');
  // in the shortest month, so that nobody ever pays for fewer than they would have had for nothing
  const least = free.most * (free.period === 'day' ? 28 : 1), less = plans.find((plan) => plan.reels <= least);
  if (less) throw new Error(`PIXELREEL_PLANS: ${less.id} gives ${less.reels} reels a month, no more than the ${least} a free account has`);
  for (const plan of plans.filter((one) => one.sale)) for (const currency of Object.values(places)) if (!plan.prices[currency]) throw new Error(`PIXELREEL_PLANS: ${plan.id} has no price in ${signOf(currency)}, which PIXELREEL_TILL_PLACES sells in`);
  // two settings, never one: the name goes on the pages that sell and in the emails, and whose name and address that is on the terms alone
  const seller = { name: need('PIXELREEL_SELLER'), email: need('PIXELREEL_SELLER_EMAIL') }, who = env.PIXELREEL_SELLER_WHO?.trim().replace(/\s+/g, ' ') || null;
  if (/[,\d]/.test(seller.name)) throw new Error('PIXELREEL_SELLER is the name alone, with no address in it: that goes in PIXELREEL_SELLER_WHO');
  // an ending of a member's own has Pixel Reel's name nowhere on it, unless this is 0: then "Made with Pixel Reel" is small under it
  return { key, hook, plans, places, alone: env.PIXELREEL_OWN_END_ALONE?.trim() !== '0', seller, who };
}

/** An answer for the page that is not a yes: its status and words. */
class Refused extends Error {
  constructor(status, says, more = {}) {
    super(says);
    Object.assign(this, { status, body: { error: says, ...more } });
  }
}

/** What Stripe's answer decides of what an account pays (`pay`, payOf): all of it but what the site keeps there of its own. While two are the same, no newer answer was written between. */
const saidOf = (pay) => (pay ? { ...pay, count: null, tries: null, fixing: null, asking: null, reminded: null, zone: null } : null);

/** How many months, as Stripe bills them, from `from` to `to`. */
const monthsTo = (from, to) => { const [a, b] = [new Date(from), new Date(to)]; return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth(); };

/**
 * Whether whoever pays `pay` is to be reminded `now` that it goes on: before every sixth payment since they last pressed Pay, or were last reminded (`pay.reminded`, the payment that was before), which is the last one in
 * each six months of theirs, as the law counts them (Digital Markets, Competition and Consumers Act 2024, section 258), and from two weeks before it. One missed is made good before the next. Never to somebody who has stopped, or whose card has not paid: nothing is on its way.
 */
export function remindDue(pay, now) {
  if (pay?.state !== 'on' || !(pay.until > now) || pay.until - now > REMIND.first * 86_400_000) return false;
  return monthsTo(Math.max(pressedOf(pay).at(-1)?.at ?? pay.from, pay.reminded ?? 0), pay.until) >= REMIND.months;
}

/** When the payment after the next one is: counted from their last press of Pay, whose day Stripe keeps to, as one paid for on the 31st is paid on 28 February and then on 31 March. */
export const paymentAfter = (pay) => { const { at } = pressedOf(pay).at(-1) ?? { at: pay.until }; return monthOn(at, monthsTo(at, pay.until) + 1); };

/** Whether a subscription of Stripe's may still take money. */
const isLive = (sub) => !['canceled', 'incomplete_expired'].includes(sub.status);
/** Whether the month `sub` is in is not paid for: its card did not pay, its bill is a draft yet, or was let go of. A dearer plan's bill, which waits on their bank while the month is theirs, is none of these. */
const isOwed = ({ latest_invoice: bill }) => bill?.billing_reason === 'subscription_cycle' && bill.status !== 'paid';
/** Whether `sub` was set to end with the month it is in: stopped, not by its seller, months ago, for a day that is in that month now, which an account that has it down as ending already, or as late with that month (`kept`, its `pay`), says. */
const isEnding = (sub, kept = null) => sub.cancel_at_period_end || Boolean(sub.cancel_at && sub.cancel_at <= sub.items.data[0].current_period_end && !['ends', 'late'].includes(kept?.state));
const idOf = (thing) => (typeof thing === 'string' ? thing : thing?.id ?? null);

/** The payments whoever pays `pay` pressed Pay for (payOf), a list of its own: one kept from before 24 Dec 2026 says only when the first was. */
const pressedOf = (pay) => [...pay?.pressed ?? (pay?.began ? [{ at: pay.began, plan: pay.plan, amount: pay.taken ?? pay.amount }] : [])];

/**
 * How subscription `sub` (Stripe's own, with its latest invoice whole) stands, as an account keeps it (`pay`), from what it
 * kept before (`was`): { customer, sub, plan, name, reels, amount, taken, currency, began, pressed, from, until, count, state, tries }. `taken` is what
 * was last paid, which is not `amount` where a plan was changed part way through its month. `began` is when it was first paid for, `pressed` each payment they pressed Pay for, { at, plan, amount }: the first, and each dearer plan, and never a month that came round by itself. `from` and `until` are the month last paid for, and `count` the reels made in it, which starts again only with a month that is paid:
 * as one begins, Stripe has moved the subscription's month on an hour before it asks the card. `state` is 'on', 'ends' (stopped,
 * so the month paid for is its last; not while the card is asked for that month, which it may pay yet: Till.#end), 'late' (the card did not pay for the next) or 'over'.
 */
export function payOf(sub, was = null) {
  const kept = was?.sub === sub.id ? was : null, item = sub.items.data[0], paid = sub.latest_invoice?.status === 'paid';
  const from = paid ? item.current_period_start * 1000 : kept?.from ?? null;
  let until = paid ? item.current_period_end * 1000 : kept?.until ?? null;
  if (!isLive(sub) && until && sub.ended_at) until = Math.min(until, sub.ended_at * 1000);   // ended at once, as by its seller giving the money back
  const state = !isLive(sub) ? 'over' : !['active', 'trialing'].includes(sub.status) ? 'late' : (sub.cancel_at_period_end || sub.cancel_at) && !(isEnding(sub, kept) && isOwed(sub)) ? 'ends' : 'on';
  const taken = paid ? sub.latest_invoice.amount_paid : kept?.taken, plan = sub.metadata.plan ?? null, pressed = pressedOf(kept);
  if (paid && taken > 0 && pressed.at(-1)?.plan !== plan) pressed.push({ at: from, plan, amount: taken });
  return {
    customer: idOf(sub.customer), sub: sub.id, plan, name: sub.metadata.name ?? null, reels: Number(sub.metadata.reels) || 0, ...(sub.metadata.own ? { own: true } : {}),
    amount: item.price.unit_amount, ...(taken > 0 ? { taken } : {}), currency: sub.currency, began: kept?.began ?? from, pressed, from, until, count: kept && kept.from === from ? kept.count : 0, state, tries: kept?.tries ?? 0,
    // when its owner went to Stripe's page to see to their card (Till.card): a message about that same card may come before they are back
    ...(kept?.fixing ? { fixing: kept.fixing } : {}),
    // when their bank was last left to ask them, on a page of Stripe's, about a dearer plan (Till.#toBank), or this month was first seen to wait on it (Till.#unpaid), until that is paid or given up
    ...(kept?.asking && kept.plan === sub.metadata.plan && kept.state === state ? { asking: kept.asking } : {}),
    // the payment they were last reminded of before it was taken (remindDue)
    ...(kept?.reminded ? { reminded: kept.reminded } : {}),
    // the time zone it was bought in, which every day about it is said in
    ...(kept?.zone ? { zone: kept.zone } : {})
  };
}

/**
 * The till, from tillSettings' `settings`: `db` and `accounts` are the front door's (accounts.mjs), `stripe` asks Stripe
 * (createStripe, or a stand-in's), `post` emails whoever pays (Post, letters.mjs), and `tell(subject, words)` tells the owner. `during(what, promise)` is told of
 * what it does after answering, so that the service stays awake until it is done (keep-awake.mjs).
 */
export class Till {
  constructor({ settings, db, accounts, baseUrl, post = null, tell = async () => {}, stripe = null, during = asItIs, fetch = globalThis.fetch, now = () => Date.now(), log = () => {} }) {
    Object.assign(this, { settings, db, accounts, post, tell, during, now, log, baseUrl: baseUrl.replace(/\/$/, '') });
    this.stripe = stripe ?? createStripe({ key: settings.key, fetch });
    this.practice = isPractice(settings.key);
    this.products = new Map();   // each plan's product at Stripe, once it is there
    this.next = 0;               // when who is to be reminded is looked at again (look)
    this.looked = new Map();     // when each account past its month was last looked up (fresh)
  }

  /**
   * What the pages say of it (Door.page): who sells, whose name and address that is where it is set (`who`, which only the terms may say), what the cheapest plan on sale costs in each currency sold in (null for none
   * on sale), whether any plan gives an ending of its payer's own (`own`), and the plans on sale, for the plans page to be drawn
   * with, at the first of those prices, until it has asked what they cost where its visitor is (till.js); `prices` is each one's in every country
   * it is sold in, for the page to be right before it has asked (boot.js). `least` is the cheapest of them, { reels, prices }, for the line under
   * the home page's box (costSays, site.mjs).
   */
  get page() {
    const currencies = [...new Set(Object.values(this.settings.places))], [usual] = currencies;
    const sale = this.settings.plans.filter((plan) => plan.sale).sort((a, b) => a.prices[usual] - b.prices[usual]);
    const everywhere = (prices) => Object.fromEntries(Object.entries(this.settings.places).map(([country, currency]) => [country, priceSays(prices[currency], currency)]));
    const plans = sale.map(({ id, name, reels, prices, own }) => ({ id, name, reels, price: priceSays(prices[usual], usual), prices: everywhere(prices), own: Boolean(own) }));
    return { seller: this.settings.seller, who: this.settings.who, plans, from: sale.length ? currencies.map((currency) => priceSays(Math.min(...sale.map((plan) => plan.prices[currency])), currency)) : null,
      ...(sale.length ? { least: { reels: sale[0].reels, prices: everywhere(sale[0].prices) } } : {}), ...(this.settings.plans.some((plan) => plan.own) ? { own: true } : {}) };
  }

  /** How many new reels a month what `account` pays for gives: what it was sold as, or what the plan gives now if that is more. */
  reelsOf(account) {
    return Math.max(account.pay.reels, this.settings.plans.find((plan) => plan.id === account.pay.plan)?.reels ?? 0);
  }

  /** Whether what `account` pays for gives it an ending of its own, and has its reels read first (`own` in its plan): as it was sold, or as the plan is now. */
  ownOf(account) {
    return this.accounts.paid(account) && Boolean(account.pay.own || this.settings.plans.find((plan) => plan.id === account.pay.plan)?.own);
  }

  /** The cheapest plan `account` could buy for more reels than the `most` it has, as an email says it to somebody in `place`: { reels, price }, or null for none. */
  more(account, most, place) {
    if (account.pay?.state === 'late' && this.#paying(account)) return null;   // the page sells them none either, till their card has paid
    const [plan] = this.#offers(account, place).filter((one) => one.reels > most);
    return plan ? { reels: plan.reels, price: priceSays(plan.amount, plan.currency) } : null;
  }

  /** What the pages put before `account` where it pays for nothing (GET /account): the cheapest plan it could buy, as more() has it; null for one that pays, however that stands. */
  offer(account, most, place) {
    return this.accounts.paid(account) || this.#paying(account) ? null : this.more(account, most, place);
  }

  /** Whether the plans page has nothing for `account`, whose plan gives it `most` reels: none that gives more, where they are, and no card of theirs to put right there. */
  nothingMore(account, most, place) {
    return !this.more(account, most, place) && account.pay?.state !== 'late';
  }

  /** The plans `account` (null for nobody signed in) may buy from `place`, cheapest first: [{ id, name, reels, amount, currency, own }]. One who pays already, only a dearer one, in the currency they pay in. */
  #offers(account, place) {
    const pay = this.#paying(account) ? account.pay : null;
    const currency = pay ? pay.currency : this.settings.places[place ? countryOf(place) : ''];
    return this.settings.plans
      .filter((plan) => plan.sale && plan.prices[currency] && (!pay || (plan.id !== pay.plan && plan.prices[currency] > pay.amount)))
      .map((plan) => ({ id: plan.id, name: plan.name, reels: plan.reels, amount: plan.prices[currency], currency, ...(plan.own ? { own: true } : {}) }))
      .sort((a, b) => a.amount - b.amount);
  }

  /** How many new reels `account` has left of the month it paid for. */
  #left(account) {
    return Math.max(0, this.reelsOf(account) - account.pay.count);
  }

  /**
   * Until when whoever pays `pay` may have back what they pressed Pay for, as they were told before they did, how much that is, and whom to ask: { refund,
   * back, seller }, or {} once that is over. Of two such payments not long apart, both, until the first has had its days, and then the second.
   */
  #refund(pay, pressed = pressedOf(pay)) {
    const still = pressed.filter(({ at }) => mindEnds(at, pay.zone) > this.now());
    return still.length ? { refund: mindEnds(still[0].at, pay.zone), back: priceSays(still.reduce((sum, { amount }) => sum + amount, 0), pay.currency), seller: this.settings.seller.email } : {};
  }

  /** Whether `account` has a subscription that may still take money. */
  #paying(account) {
    return Boolean(account?.pay?.sub) && account.pay.state !== 'over';
  }

  /** What the plans page and the account page show (site/js/till.js) `account`, or null for nobody signed in, asked from `place`. */
  shown(account, place) {
    const offer = ({ amount, currency, ...plan }) => ({ ...plan, amount, currency, price: priceSays(amount, currency) }), pay = account?.pay;
    const paid = Boolean(account) && this.accounts.paid(account), plans = this.#offers(account, place);
    return {
      signedIn: Boolean(account), ...(account?.unchecked ? { unchecked: true } : {}),
      plans: plans.map(offer), seller: this.settings.seller,
      // nothing for sale where they are: said, never left out without a word
      ...(!plans.length && !this.#paying(account) && this.settings.plans.some((plan) => plan.sale) ? { sold: Object.keys(this.settings.places).map((country) => placeName(country)) } : {}),
      ...(paid || this.#paying(account) ? { pay: { name: pay.name, price: priceSays(pay.amount, pay.currency), amount: pay.amount, currency: pay.currency, ...(pay.taken ? { taken: priceSays(pay.taken, pay.currency) } : {}), state: pay.state, ...(this.#asks(pay) ? { asks: true } : {}), until: pay.until, ...(paid && pay.state === 'late' ? { holds: this.accounts.holds(account) } : {}), ...(pay.zone ? { zone: pay.zone } : {}), reels: this.reelsOf(account), left: paid ? this.#left(account) : 0, ...this.#refund(pay), ...(this.ownOf(account) ? { own: true } : {}) } } : pay?.customer ? { receipts: true } : {})   // what they paid before is on Stripe's page still
    };
  }

  /** Writes what `change(account)` gives (null for nothing to write) to account `id`: the account as it then is, or null if there is none or it is closed. */
  async #write(id, change) {
    const { data } = await this.accounts.records.change(id, (account) => (!account || account.closed ? null : change(account)));
    return data && !data.closed ? data : null;
  }

  /**
   * Writes what `change(account)` gives to account `id`, but only while its money stands as in `read`, what was read of it before Stripe was asked: the
   * account as it then is, or null where somebody has written a newer answer, opened a page to pay on or closed it since, and it is all to be read again.
   * A reel counted meanwhile is no reason to: a class pressing Make it had what their teacher paid begin again each time, and turned away after the eighth (24 Dec 2026).
   */
  async #writeSince(read, id, change) {
    const same = (now) => now && !now.closed && !now.to && isDeepStrictEqual([saidOf(now.pay), now.buy ?? null], [saidOf(read.pay), read.buy ?? null]);
    const { data, changed } = await this.accounts.records.change(id, (now) => (same(now) ? change(now) : null));
    return changed ? data : null;
  }

  #subscription(id) {
    return this.stripe('GET', `subscriptions/${id}`, { expand: ['latest_invoice'] });
  }

  /**
   * Lets go of every bill of subscription `id` not paid yet, so that none ever can be. Once its plan has ended Stripe tries the card for one no more, but
   * leaves it open, to be paid on its own page, where Stripe's emails lead and a bank asks its yes (card). Tried on its practice side, 24 Dec 2026.
   * A month's bill is a draft for the hour after that month begins, and only one made final can be let go of: it is made so without asking the card.
   * Throws where Stripe did not answer; one it will not let go of, as its card is being asked in that very moment, is left open (#end).
   */
  async #letGo(id) {
    try {
      const { data: drafts } = await this.stripe('GET', 'invoices', { subscription: id, status: 'draft' });
      for (const bill of drafts) await this.stripe('POST', `invoices/${bill.id}/finalize`, { auto_advance: false }).catch((err) => { if (err.status !== 400) throw Object.assign(err, { unanswered: true }); });   // 400: final by itself, in the same moment
      const { data: bills } = await this.stripe('GET', 'invoices', { subscription: id, status: 'open' });
      for (const bill of bills) await this.stripe('POST', `invoices/${bill.id}/void`);
    } catch (err) {
      if (err.unanswered || [409, 429].includes(err.status)) throw err;
      this.log(`till: a bill of ${id} was not let go of: ${err.message}`);   // paid in the same moment, or being asked for: whoever asked looks again
    }
  }

  /**
   * Ends subscription `id` now, so it never takes money again. One that has ended already is as good. Not where a month's bill is open still, its card being asked: ended then, it paid all the same, and whoever stopped
   * had been told that nothing more would be taken, or their account was gone (25 Dec 2026). It takes no other month, and is refused, to be asked for again in a minute, once that card has answered.
   * `keeps`: whoever only stops, and whose month was paid after all, by its card or on the bill's own page a moment ago, has that month, as anybody who stops does.
   */
  async #end(id, { keeps = false } = {}) {
    await this.#letGo(id);
    const sub = await this.#subscription(id);
    if (keeps && isLive(sub) && sub.latest_invoice?.status === 'paid') {
      await this.stripe('POST', `subscriptions/${id}`, { cancel_at_period_end: true });
      return;
    }
    if (isLive(sub) && isOwed(sub) && sub.latest_invoice.status === 'open') {
      if (!isEnding(sub)) await this.stripe('POST', `subscriptions/${id}`, { cancel_at_period_end: true });
      throw new Refused(409, TILL_SAYS.lost);
    }
    try {
      await this.stripe('DELETE', `subscriptions/${id}`);
    } catch (err) {
      if (err.unanswered || isLive(await this.#subscription(id))) throw err;
    }
  }

  /**
   * Why the bill of `sub`, for a month not paid, was not: { waits, card }. `waits` is whether it is only for its payer's yes to their bank: its payment
   * says so from the first, and there is no card to change then (tried on Stripe's practice side, 24 Dec 2026). Null where it is not read, which stops
   * nothing. `card`, asked for only `first`, is the last four numbers of the very card that was tried, which are never kept, or null where that is not sure.
   */
  async #unpaid(sub, first) {
    if (sub.status !== 'past_due' || sub.latest_invoice?.status !== 'open') return { waits: null, card: null };
    try {
      const { payments } = await this.stripe('GET', `invoices/${sub.latest_invoice.id}`, { expand: ['payments.data.payment.payment_intent'] }), tries = payments.data.map(({ payment }) => payment.payment_intent).filter(Boolean);
      const last = tries.length === 1 ? tries[0] : null, refused = last?.last_payment_error?.payment_method, plans = first && last?.payment_method && !refused ? await this.#cardOf(sub.id) : null;
      return { waits: tries.some((one) => one.status === 'requires_action' || BANK_ASKS.includes(one.last_payment_error?.code)), card: !first ? null : refused ? lastFour(refused) : plans?.id === last?.payment_method ? lastFour(plans) : null };
    } catch (err) {
      this.log(`till: why a month was not paid could not be read: ${err.message}`);
      return { waits: null, card: null };
    }
  }

  /** The card that subscription `id` is paid from, as Stripe has it, or null: asked for by itself, so that a key which may not look at cards still has the rest. No customer is asked for: ours may not be read. */
  #cardOf(id) {
    return this.stripe('GET', `subscriptions/${id}`, { expand: ['default_payment_method'] }).then((sub) => sub.default_payment_method ?? null, (err) => { this.log(`till: which card is paid with was not said: ${err.message}`); return null; });
  }

  /**
   * Has the account of subscription `subscription` stand as Stripe says it does: that account, or null if it is not ours, or
   * its account has gone. Read from Stripe only after the account is, and written only if its money stands as it did (#writeSince), so an older
   * answer never goes over a newer one. One that would take money for an account that is closed, or pays for another already,
   * is ended there and then, and the owner told, as it may want its money back.
   */
  async apply(subscription) {
    let sub = await this.#subscription(subscription);
    const id = sub.metadata?.account;
    if (!/^[A-Za-z0-9_-]{32}$/.test(id ?? '')) { this.log(`till: ${sub.id} is not one of this website's`); return null; }
    if (!isLive(sub) && ['draft', 'open'].includes(sub.latest_invoice?.status)) await this.#letGo(sub.id);   // ended by Stripe itself, once it had tried the card enough, or by its seller there
    for (let tries = 0; tries < 8; tries++) {
      const found = await this.db.get(`accounts/${id}`), was = found?.data.pay ?? null;
      sub = await this.#subscription(subscription);
      // stopped, with a month not paid for: before 25 Dec 2026, by Stripe itself, or as its card was being asked, which has refused now (#end). It was asked for days after they had stopped
      // (one made final not to be paid, `auto_advance`, is one that was not let go of in time: #letGo)
      if (isLive(sub) && isEnding(sub, was?.sub === sub.id ? was : null) && isOwed(sub) && (sub.latest_invoice.status !== 'open' || sub.latest_invoice.auto_advance === false || sub.status === 'past_due')) {
        await this.#end(sub.id, { keeps: true });
        sub = await this.#subscription(subscription);
      }
      const other = was?.sub && was.sub !== sub.id && was.state !== 'over';
      if (!found || found.data.closed || other) {
        if (isLive(sub) && (!other || isLive(await this.#subscription(was.sub)))) {
          await this.#end(sub.id);
          this.log(`till: ${sub.id} was ended, as its account ${other ? 'pays already' : 'is closed'}`);
          this.tell('Pixel Reel: a plan was ended, and may want its money back', `${sub.id} was paid for by an account that ${other ? 'pays for another plan already' : 'is closed'}, so it was ended and takes no more. Look at it in Stripe, and give back what it took.`).catch((err) => this.log(`till: its owner could not be told: ${err.message}`));
          return found && !found.data.closed ? found.data : null;
        }
        if (!isLive(sub)) return found && !found.data.closed ? found.data : null;   // an old one's last word
      }
      const { waits, card } = await this.#unpaid(sub, was?.sub === sub.id && was.state === 'on');
      const next = await this.#writeSince(found.data, id, (now) => {
        const zone = now.pay?.sub === sub.id && now.pay.zone ? now.pay.zone : now.buy?.zone ?? now.pay?.zone, { asking, ...pay } = payOf(sub, now.pay);
        const asked = waits === null ? asking : waits && (asking ?? this.now());
        return { ...now, pay: { ...pay, ...(asked ? { asking: asked } : {}), ...(zone ? { zone } : {}) }, ...(isLive(sub) ? { buy: null } : {}) };
      });
      if (!next) continue;
      const { pay } = next, before = was?.sub === pay.sub ? was.state : null;
      if (pay.state !== before) this.log(`till: ${pay.plan} is ${pay.state}${before ? `, and was ${before}` : ''}`);
      this.#tell({ id, ...next }, was, pay, sub, card);
      return next;
    }
    throw new Error('the account kept changing while what it pays was written');
  }

  /**
   * `account` (find's) as it stands now: where the month it paid for is over and no message from Stripe has said more, Stripe is
   * asked, so that whoever paid for the next has it though no message ever comes. So it is where they were sent to a page to pay
   * on and nobody has said what came of it, as when they paid on another device, or shut it before they were sent back: they saw
   * the plans again, and not a word of what they had paid (23 Dec 2026). Not where they are `buying`, which asks that itself
   * (start). Not reached in time, it is as it was.
   */
  async fresh(account, { buying = false } = {}) {
    const paying = this.#paying(account);
    // sent to a page of Stripe's, to pay or to say yes to their bank, and not heard of since
    const bought = paying ? account.pay.asking > this.now() - ASKING_MS : !buying && Boolean(account.buy?.session);
    if (!bought && (!paying || account.pay.until > this.now())) return account;
    if (this.looked.get(account.id) > this.now() - (bought ? BOUGHT_EVERY_MS : LOOK_EVERY_MS)) return account;
    if (this.looked.size > 10_000) this.looked.clear();
    this.looked.set(account.id, this.now());
    let timer;
    const late = new Promise((done) => { timer = setTimeout(done, LOOK_MS, null); });
    // not answered in time, it is finished all the same, and the service stays awake for it (keep-awake.mjs)
    const asked = this.during('what somebody paid being asked', paying ? this.apply(account.pay.sub) : this.#bought(account));
    const now = await Promise.race([late, asked.catch((err) => { this.log(`till: whether a month is paid could not be asked: ${err.message}`); return null; })]);
    clearTimeout(timer);
    return now ? { id: account.id, ...now } : account;
  }

  /** What came of the page an account was sent to pay on (`buy`): the account as it then is, or null while the page is open still. One paid for, or out of time, is asked about no more. */
  async #bought({ id, buy }) {
    const page = await this.stripe('GET', `checkout/sessions/${buy.session}`);
    if (page.status === 'open') return null;
    const now = page.status === 'complete' ? await this.apply(idOf(page.subscription)) : null;
    return now && this.#paying(now) ? now : this.#write(id, (kept) => (kept.buy?.session === buy.session ? { ...kept, buy: null } : null));
  }

  /**
   * Emails account `id` about its money, as what it pays goes from `was` to `pay`, by `sub`, Stripe's own: a month paid for, a
   * card that did not pay, a plan they stopped, one its seller ended early, giving the money back, or one that ended as its card never paid (late, and nobody asked for it to end:
   * Stripe is not seen to say why, 23 Dec 2026). Each once, as only the one that wrote it tells of it. `card` is the last four numbers of one that did not pay.
   */
  #tell(account, was, pay, sub, card) {
    const before = was?.sub === pay.sub ? was : null, price = priceSays(pay.amount, pay.currency), invoice = sub.latest_invoice, count = this.reelsOf({ pay });   // as the pages say it, once their plan gives more than it was sold as
    const tell = (which, given) => { this.post?.money(account, which, given); };
    if (pay.state === 'on' && invoice?.status === 'paid' && invoice.amount_paid > 0 && (pay.from !== before?.from || pay.plan !== before.plan)) {
      tell('paid', { plan: pay.name, taken: priceSays(invoice.amount_paid, pay.currency), amount: invoice.amount_paid, currency: pay.currency, price, count, next: pay.until, first: !before, ...(was?.began && !before ? { again: true } : {}), ...(before?.state === 'ends' ? { resumes: true } : {}), ...(pay.plan === before?.plan ? {} : { ...(this.ownOf({ ...account, pay }) ? { own: true } : {}), ...this.#refund(pay, pressedOf(pay).slice(-1)), too: this.#refund(pay, pressedOf(pay).slice(0, -1)) }) });
    } else if (pay.state === 'late' && ['on', 'ends'].includes(before?.state)) tell('failed', { plan: pay.name, price, left: this.accounts.paid(account) ? this.#left(account) : 0, holds: this.accounts.holds(account), count, asks: this.#asks(pay), card });
    else if (pay.state === 'over' && before?.state === 'late' && sub.cancellation_details?.reason !== 'cancellation_requested') tell('ended', { plan: pay.name, price });
    else if (pay.state === 'over' && ['on', 'ends'].includes(before?.state) && pay.until < before.until) tell('returned', { stops: before.state === 'on' });
    else if (before?.state === 'ends' && pay.state === 'on') this.post?.kept(account, { price, count, next: pay.until });
    else if (before?.state !== pay.state && ['on', 'late'].includes(before?.state)) tell('stopped', { until: pay.until > this.now() ? pay.until : null, ...(pay.state === 'ends' ? this.#refund(pay) : {}) });
  }

  /**
   * Reminds whoever pays, every six months, that it goes on (remindDue): asked with each request, as the service's clock may stop between them, and looked at twice a day at most, by one copy of the service for all of
   * them, as it reads everybody who pays. Stripe sends reminders of its own, but not every six months, and not known to say all of this.
   */
  look() {
    if (this.now() < this.next) return undefined;
    this.next = this.now() + REMIND_EVERY_MS;
    return this.during('whoever pays being reminded', this.#remind().catch((err) => this.log(`till: who is to be reminded could not be read: ${err.message}`)));
  }

  async #remind() {
    const marked = await this.db.get(REMINDED), at = this.now();
    if (marked?.data.at > at - REMIND_EVERY_MS || !(await (marked ? this.db.put(REMINDED, { at }, { version: marked.version }) : this.db.create(REMINDED, { at })))) return;
    for (const { id, data } of await this.db.having('accounts', 'pay', ['closed', 'to'])) {
      if (data.closed || data.to || !remindDue(data.pay, at)) continue;
      // written first, so that nobody is told twice: from then on the email is sent, or waits until it can be (Post)
      const { data: account, changed } = await this.accounts.records.change(id, (now) => (now && !now.closed && !now.to && remindDue(now.pay, at) ? { ...now, pay: { ...now.pay, reminded: now.pay.until } } : null));
      if (!changed) continue;
      const { pay } = account, says = (amount) => priceSays(amount, pay.currency);
      if (pay.until - at < REMIND.last * 86_400_000) this.log(`till: a reminder went later than ${REMIND.last} days before its payment`);
      await this.post?.remind({ id, ...account }, { plan: pay.name, price: says(pay.amount), next: pay.until, then: paymentAfter(pay), last: pay.taken ? says(pay.taken) : null, ...(pay.taken && pay.amount > pay.taken ? { dearer: says(pay.amount - pay.taken) } : {}) });
    }
  }

  /** Has plan `plan` be a product of Stripe's, by the name it has now: its id there. */
  #product(plan) {
    const id = `pixelreel-${plan.id}`, named = `${id}:${plan.name}`;
    if (!this.products.has(named)) {
      const words = { name: `Pixel Reel ${plan.name}` };
      this.products.set(named, this.stripe('POST', 'products', { id, ...words })
        .catch((err) => { if (err.code !== 'resource_already_exists') throw err; return this.stripe('POST', `products/${id}`, words); })
        .then(() => id, (err) => { this.products.delete(named); throw err; }));
    }
    return this.products.get(named);
  }

  /** The one thing bought: a month of `plan` at `amount`, again each month, in Stripe's words. The price said is the price paid, any tax in it. */
  async #item(plan) {
    return { quantity: 1, price_data: { currency: plan.currency, unit_amount: plan.amount, tax_behavior: 'inclusive', recurring: { interval: 'month' }, product: await this.#product(plan) } };
  }

  /** The page of Stripe's to pay on for what `buy` says: the same one however often it is asked for (`buy.once`). */
  async #page(id, buy) {
    const metadata = { account: id, plan: buy.id, name: buy.name, reels: buy.reels, ...(buy.own ? { own: '1' } : {}) }, back = `${this.baseUrl}/account/plan/back`;
    return this.stripe('POST', 'checkout/sessions', {
      mode: 'subscription', line_items: [await this.#item(buy)], client_reference_id: id, metadata, subscription_data: { metadata },
      ...(buy.customer ? { customer: buy.customer } : { customer_email: buy.email }),
      allowed_payment_method_types: ['card'],   // and the phone's own ways to pay by one: each pays, or does not, there and then
      // Both said each time, as left out each is whatever Stripe's own settings say that day. The price on our page is the price
      // paid: never offered in the visitor's own currency at a rate with 2 to 4% added. And no Onelink (`link`), which a page
      // that takes cards may offer though only cards are named above: Stripe's own account for a card, not ours
      adaptive_pricing: { enabled: false }, wallet_options: { link: { display: 'never' } },
      // the plain facts again by Stripe's own key, the last there is to press: with no day in them, as one page asked for twice is asked for in the same words
      custom_text: { submit: { message: factsBy(priceSays(buy.amount, buy.currency), { seller: this.settings.seller.email, host: new URL(this.baseUrl).host }) } },
      success_url: `${back}?session={CHECKOUT_SESSION_ID}`, cancel_url: `${back}?no=1`
    }, { once: `buy-${buy.once}` });
  }

  /**
   * A press of Pay by account `id`, for the plan it was shown (`asked`: { plan, amount, currency }) from `place`, in time zone `zone`: { go }, the
   * page of Stripe's to pay on, or { paid: true } where it is paid for, as one who pays already and takes a dearer plan pays
   * with the card Stripe has, or { bank }, the page of Stripe's where their bank asks them first. Throws a Refused for the page. However often it is pressed, one thing is paid for at most once.
   */
  async start(id, asked, { place, zone = null }) {
    for (let tries = 0; tries < 6; tries++) {
      const found = await this.db.get(`accounts/${id}`);
      if (!found || found.data.closed) throw new Refused(401, TILL_SAYS.out);
      const account = found.data, buy = account.buy ?? null;
      // what is paid is said by email, to nobody else's address: one no company has checked is proved first (Door.#prove)
      if (account.unchecked) throw new Refused(403, TILL_SAYS.check, { unchecked: true });
      if (this.#paying(account)) {
        if (account.pay.plan === asked.plan) throw new Refused(409, TILL_SAYS.have, { have: true });
        if (account.pay.state === 'late') throw new Refused(409, TILL_SAYS.late);
      }
      const offer = this.#offers(account, place).find((plan) => plan.id === asked.plan);
      // what was shown is what is paid: a price changed since is shown first
      if (!offer || offer.amount !== asked.amount || offer.currency !== asked.currency) throw new Refused(409, TILL_SAYS.changed, { changed: true });
      if (this.#paying(account)) {
        // one press more than the first plan, as this one takes money with no page of Stripe's between: a small child moved their mother up in two (24 Dec 2026)
        if (asked.sure !== true) throw new Refused(409, TILL_SAYS.sure);
        return this.#dearer(id, account.pay, offer, asked.at);
      }
      const same = buy && ['id', 'name', 'reels', 'amount', 'currency', 'own'].every((part) => buy[part] === offer[part]);
      if (buy?.session) {
        const page = await this.stripe('GET', `checkout/sessions/${buy.session}`);
        if (page.status === 'complete') {
          // paid already, in another tab or a moment ago, and not heard of yet. One paid and ended since is done with, and this press is for another
          const now = await this.apply(idOf(page.subscription));
          if (now && this.#paying(now)) return { paid: true };
          await this.#write(id, (kept) => (kept.buy?.session === buy.session ? { ...kept, buy: null } : null));
          continue;
        }
        if (page.status === 'open') {
          if (same) return { go: page.url };
          // another plan's page is open, in another tab perhaps: closed first, so that both can never be paid. Paid this moment, it cannot be, and is read again
          try { await this.stripe('POST', `checkout/sessions/${buy.session}/expire`); } catch (err) { if (err.unanswered) throw err; continue; }
        }
      }
      // one asked for whose answer never came is asked for again, by the same key, whichever plan it is for: were it left, it could still be paid
      const mine = buy && !buy.session ? buy : { ...offer, once: randomUUID(), customer: account.pay?.customer ?? null, email: account.email, ...(zone ? { zone } : {}) };
      if (mine !== buy && !(await this.#writeSince(account, id, (now) => ({ ...now, buy: mine })))) continue;
      const of = (now) => now.buy?.once === mine.once;
      let page;
      try {
        page = await this.#page(id, mine);
      } catch (err) {
        // a plain no made no page: the next press starts afresh, without a customer Stripe no longer has
        if (!err.unanswered && err.status !== 409) await this.#write(id, (now) => (of(now) ? { ...now, buy: null, ...(err.code === 'resource_missing' && now.pay ? { pay: { ...now.pay, customer: null } } : {}) } : null));
        throw err;
      }
      await this.#write(id, (now) => (of(now) ? { ...now, buy: { ...now.buy, session: page.id } } : null));
      if (mine !== buy || same) return { go: page.url };
    }
    throw new Error('the account kept changing while a plan was bought');
  }

  /**
   * What moving `account` up to the plan `asked` for takes today, and from which card, before anything is taken: { today, at, card }, the
   * sum in words, the moment it is worked out for (start takes it back, so what was shown is what is taken), and the card's last four
   * numbers, which are never kept: null for a way to pay with no card. All null for whoever has nothing to move up from.
   */
  async sum(account, asked) {
    const pay = this.#paying(account) ? account.pay : null, offer = pay && this.#offers(account).find((plan) => plan.id === asked.plan);
    if (!offer) return { today: null, at: null, card: null };
    const card = this.#cardOf(pay.sub);
    const sub = await this.#subscription(pay.sub), at = Math.floor(this.now() / 1000);
    if (sub.latest_invoice?.status === 'draft') throw new Refused(409, TILL_SAYS.soon);
    return { today: priceSays(offer.amount - leftOf(sub, at), offer.currency), at, card: lastFour(await card) };
  }

  /**
   * Moves whoever pays `pay` to the dearer `offer`, now, for the sum worked out `at` (sum) and no other: a new month at its price, less what
   * is left of the old one, as a line of its own, and never in the hour before the old one's own bill is paid, which would be taken as well. Stripe would work that out itself, but only for the moment it is asked, and refuses to be told
   * another where a new month begins (`proration_date`), so a page read for a minute could take a penny more than it said. A card refused leaves all as it was.
   */
  async #dearer(id, pay, offer, at) {
    const sub = await this.#subscription(pay.sub), item = sub.items.data[0], now = Math.floor(this.now() / 1000);
    if (sub.latest_invoice?.status === 'draft') throw new Refused(409, TILL_SAYS.soon);
    // the sum they said yes to is out of date: a while ago, or in a month that has ended since. Or none was said
    if (!(Number.isInteger(at) && at <= now + 60 && now - at < SUM_S && at >= item.current_period_start)) throw new Refused(409, TILL_SAYS.old, { changed: true });
    const left = leftOf(sub, at), move = {
      items: [{ id: item.id, ...await this.#item(offer) }], proration_behavior: 'none', billing_cycle_anchor: { type: 'now' }, cancel_at_period_end: false,
      ...(left > 0 ? { add_invoice_items: [{ quantity: 1, price_data: { currency: sub.currency, unit_amount: -left, tax_behavior: 'inclusive', product: idOf(item.price.product) } }] } : {}),
      metadata: { account: id, plan: offer.id, name: offer.name, reels: offer.reels, own: offer.own ? '1' : '' }
    };
    try {
      // one key for one move, whatever moment it is for: two tabs, each with a sum of its own, never both pay
      await this.stripe('POST', `subscriptions/${pay.sub}`, { ...move, payment_behavior: 'error_if_incomplete' }, { once: `dearer-${pay.sub}-${idOf(sub.latest_invoice)}-${offer.id}-${offer.amount}-${pay.tries}` });
    } catch (err) {
      if (err.type === 'idempotency_error') {   // moved already, or being moved, by a press in another tab for the sum it showed
        if ((await this.apply(pay.sub))?.pay?.plan === offer.id) return { paid: true };
        throw new Refused(409, TILL_SAYS.old, { changed: true });
      }
      if (!err.refused) throw err;
      // the next press is another try, with whatever card is there then
      await this.#write(id, (now) => (now.pay?.sub === pay.sub ? { ...now, pay: { ...now.pay, tries: (now.pay.tries ?? 0) + 1 } } : null));
      if (BANK_ASKS.includes(err.code)) return this.#toBank(id, pay, move);
      throw new Refused(402, TILL_SAYS.refused, { card: true });
    }
    await this.apply(pay.sub);
    return { paid: true };
  }

  /**
   * The `move` (#dearer) of whoever pays `pay`, whose bank would have them say yes to it first: { bank }, the page of Stripe's where it
   * can ask them. The move waits there, and the plan is as it was: they have it once it is paid, for the sum they were shown, and Stripe forgets it in a
   * day if it never is. They were told their bank said no, which it had not, and no press of theirs could ever have moved them up (24 Dec 2026).
   */
  async #toBank(id, pay, move) {
    const sub = await this.stripe('POST', `subscriptions/${pay.sub}`, { ...move, payment_behavior: 'pending_if_incomplete', expand: ['latest_invoice'] });
    if (!sub.pending_update) {   // paid after all
      await this.apply(pay.sub);
      return { paid: true };
    }
    const bank = sub.latest_invoice?.hosted_invoice_url;
    if (!bank) throw new Refused(402, TILL_SAYS.refused, { card: true });
    await this.#write(id, (now) => (now.pay?.sub === pay.sub ? { ...now, pay: { ...now.pay, asking: this.now() } } : null));
    return { bank };
  }

  /**
   * Stops what `account` pays: no more is taken, and the month paid for is kept to its end. A month not paid for ends now: its card never paid, or it began less than an hour ago
   * and its bill is a draft, which was taken all the same from somebody just told that nothing more would be (25 Dec 2026).
   */
  async stop(account) {
    if (!this.#paying(account)) throw new Refused(409, TILL_SAYS.none);
    const { sub, state } = account.pay, owed = state === 'late' || isOwed(await this.#subscription(sub));
    if (owed) await this.#end(sub, { keeps: true });
    else await this.stripe('POST', `subscriptions/${sub}`, { cancel_at_period_end: true });
    return this.apply(sub);
  }

  /** Takes back stop(), while the month paid for lasts. */
  async keep(account) {
    if (!this.#paying(account)) throw new Refused(409, TILL_SAYS.none);
    await this.stripe('POST', `subscriptions/${account.pay.sub}`, { cancel_at_period_end: false });
    return this.apply(account.pay.sub);
  }

  /** Whether what stands between `pay` and its month is a yes to their bank, which it asks for on Stripe's page of that month's bill (#unpaid, back, card). */
  #asks(pay) {
    return pay.state === 'late' && Boolean(pay.asking);
  }

  /**
   * Stripe's own page of `account`'s card and receipts, or straight to a new card where the last was refused (as a month's was, or,
   * `asked.change`, as they pressed Pay for a dearer plan): { go }. From a new card they are sent back as it is in. Left to itself
   * Stripe stops there, on "added successfully", and the month was not tried again unless they pressed its Return (23 Dec 2026).
   */
  async card(account, asked = {}) {
    const { pay } = account, back = `${this.baseUrl}/account/plan/back?card=${asked.change ? 'move' : '1'}`;
    if (!pay?.customer) throw new Refused(409, TILL_SAYS.none);
    if (this.#asks(pay)) {
      const { latest_invoice: bill } = await this.#subscription(pay.sub);
      if (bill?.status === 'open' && bill.hosted_invoice_url) return { go: bill.hosted_invoice_url };
    }
    const page = await this.stripe('POST', 'billing_portal/sessions', {
      customer: pay.customer, return_url: back,
      ...(pay.state === 'late' || asked.change ? { flow_data: { type: 'payment_method_update', after_completion: { type: 'redirect', redirect: { return_url: `${back}&in=1` } } } } : {})
    });
    await this.#write(account.id, (now) => (now.pay ? { ...now, pay: { ...now.pay, fixing: this.now() } } : null));
    return { go: page.url };
  }

  /**
   * Back from Stripe (`query`, the address's search), signed in to `account`: what came of it (`yes`, `wait`, `no`, `card`, `bank` or
   * `seen`), which the page they go to says (#paid=, handle; site/js/till.js). Paid, it is unlocked here and now, before
   * Stripe's own message comes; an unpaid month is tried again with the new card, once.
   */
  async back(account, query) {
    const { buy, pay } = account;
    if (query.has('no')) return 'no';
    if (query.has('session')) {
      // the page this account was sent to pay on, and no other; its message from Stripe may have come first, and settled it
      if (buy?.session !== query.get('session')) return this.accounts.paid(account) ? 'yes' : 'wait';
      const page = await this.stripe('GET', `checkout/sessions/${buy.session}`);
      const paid = page.status === 'complete' && page.subscription ? await this.apply(idOf(page.subscription)) : null;
      return paid && this.accounts.paid(paid) ? 'yes' : 'wait';
    }
    if (pay?.state !== 'late' || !(pay.fixing > this.now() - FIXING_MS)) return 'seen';
    await this.#write(account.id, (now) => (now.pay ? { ...now, pay: { ...now.pay, fixing: 0 } } : null));
    const sub = await this.#subscription(pay.sub), invoice = sub.latest_invoice;
    let asks = false;
    // never the bill of a plan Stripe has ended, which it leaves open: it would be paid for nothing
    if (isLive(sub) && invoice?.status === 'open') await this.stripe('POST', `invoices/${invoice.id}/pay`).catch((err) => { if (!err.refused) throw err; asks = BANK_ASKS.includes(err.code); });
    const now = await this.apply(pay.sub);
    if (now?.pay.state !== 'late') return now && this.accounts.paid(now) ? 'yes' : 'seen';
    // a bank that asks every time was never answered: tried again with nobody there, each new card came to the same, and they lost their plan (24 Dec 2026)
    if (asks && !now.pay.asking) await this.#write(account.id, (kept) => (kept.pay ? { ...kept, pay: { ...kept.pay, asking: this.now() } } : null));
    return asks || this.#asks(now.pay) ? 'bank' : 'card';
  }

  /**
   * Before `account` is closed: what it pays is ended, and its page to pay on closed, or it would go on paying with nobody to stop it. Gives what
   * whoever paid is told once it is (closed): { refund, back, seller } while they may have it back, or {}; null where there was nothing to end.
   */
  async close(account) {
    const paying = this.#paying(account);
    if (paying) await this.#end(account.pay.sub);
    if (account.buy?.session) await this.stripe('POST', `checkout/sessions/${account.buy.session}/expire`).catch((err) => { if (err.unanswered) throw err; });
    return paying ? { ...(account.pay.zone ? { zone: account.pay.zone } : {}), ...this.#refund(account.pay) } : null;
  }

  /**
   * A message from Stripe, as it came (`raw`, its exact bytes, and its signature's `header`): the status to answer. It is only
   * told by it that something changed, and asks Stripe what (apply). Any answer but a 200 has Stripe send it again, for days.
   */
  async hear(raw, header) {
    const event = signedByStripe(raw, header, this.settings.hook, this.now());
    if (!event) return 400;
    const about = event.data?.object;
    if (!about) { this.log('till: a message from Stripe came without what it is about: set its endpoint\'s payload to Snapshot, not Thin'); return 400; }
    if (event.livemode === this.practice) { this.log(`till: a message from Stripe's ${event.livemode ? 'live' : 'practice'} side was left`); return 200; }
    const sub = { subscription: () => about.id, invoice: () => idOf(about.parent?.subscription_details?.subscription ?? about.subscription), 'checkout.session': () => idOf(about.subscription) }[about.object]?.();
    if (sub) await this.apply(sub);
    return 200;
  }

  /**
   * The till's own addresses, for `door` (Door.handle), which says who is asking: GET /account/plans (what may be paid for, and is),
   * POST /account/plan/sum, /start, /stop, /keep and /card, GET /account/plan/back, and POST /account/stripe, where Stripe's messages come.
   */
  async handle(req, res, path, { door, place, zone = null, json }) {
    if (path === '/account/stripe' && req.method === 'POST') {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) if ((size += chunk.length) <= HOOK_MOST) chunks.push(chunk);
      let status = size > HOOK_MOST ? 413 : 500;
      if (size <= HOOK_MOST) await this.hear(Buffer.concat(chunks), req.headers['stripe-signature']).then((how) => { status = how; }, (err) => this.log(`till: a message from Stripe could not be taken, and will come again: ${err.message}`));
      json(res, status, { received: status === 200 });
      return true;
    }
    const press = /^\/account\/plan\/(sum|start|stop|keep|card)$/.exec(path)?.[1];
    if (!(req.method === 'POST' && press) && !(req.method === 'GET' && ['/account/plans', '/account/plan/back'].includes(path))) return false;
    if (path === '/account/plan/back') {
      const query = new URL(req.url, this.baseUrl).searchParams, card = query.has('card');   // back from changing a card, not from paying for a plan
      // where nobody is signed in on this browser any more, or it could not be finished: only a page that was paid on has a payment on its way
      let how = query.has('session') ? 'wait' : query.has('no') ? 'no' : 'seen';
      try {
        const account = await door.who(req);
        if (account) how = await this.back(account, query);
      } catch (err) {
        if (card && how === 'seen') how = 'lost';
        this.log(`till: a way back from Stripe could not be finished: ${err.message}`);   // its message will finish it
      }
      // paid, to the box they wanted more reels from; else to their account, which shows how it stands; or, having pressed Stripe's own way back, to the plans again
      // from a new card for a dearer plan they are back on the step they left, told that it is in: they came back to their account, not a word said, and could think they had paid (25 Dec 2026)
      const move = how === 'seen' && query.get('card') === 'move';
      if (move && query.has('in')) how = 'fresh';
      const to = how === 'no' || move ? '/plans' : how === 'yes' && !card ? '/' : '/you';
      res.writeHead(303, { location: `${to}#paid=${how}`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }).end();
      return true;
    }
    if (press && !door.own(req)) { json(res, 403, { error: 'Ask from the Pixel Reel website.' }); return true; }
    const asked = press ? await door.body(req) ?? {} : {};
    try {
      let account = await door.who(req, { buying: press === 'start' });
      if (!account && press) throw new Refused(401, TILL_SAYS.out);
      if (press === 'start') { json(res, 200, await this.start(account.id, asked, { place, zone })); return true; }
      if (press === 'sum') { json(res, 200, await this.sum(account, asked)); return true; }
      if (press === 'card') { json(res, 200, await this.card(account, asked)); return true; }
      if (press) account = await this[press](account);
      // one bought before its zone was kept: the first page that asks says it, and their emails say the same day from then on
      if (zone && account?.pay && !account.pay.zone && this.#paying(account)) account = { id: account.id, ...await this.#write(account.id, (now) => (now.pay && !now.pay.zone ? { ...now, pay: { ...now.pay, zone } } : null)) ?? account };
      // what they gave to end their reels with outlives the plan it was for: the page has the way to it still, to take it off (`ending`; Door.#ending)
      const ending = Boolean(account?.pay) && !this.ownOf(account) && await door.endings.kept(account.id);
      const none = press ? null : await door.noneNow();
      json(res, 200, { ...this.shown(account, place), ...(ending ? { ending } : {}), ...(none ? { none } : {}) });
    } catch (err) {
      if (!(err instanceof Refused || err instanceof StripeError)) throw err;
      if (err instanceof StripeError) this.log(`till: ${press ?? 'plans'}: ${err.message}`);
      json(res, err instanceof Refused ? err.status : 503, err instanceof Refused ? err.body : { error: TILL_SAYS.lost });
    }
    return true;
  }
}
