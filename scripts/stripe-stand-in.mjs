// A pretend Stripe, for the till's tests and for walking it on the flow stand (PIXELREEL_FLOW_TILL=1) at no cost: it takes the
// requests service/stripe.mjs makes and answers as Stripe's documentation, and its published description of its API
// (github.com/stripe/openapi, version 2026-09-30.endive), say Stripe does. It refuses a field Stripe does not take there, so a
// name got wrong fails here rather than with somebody's card. Where a visitor would be on Stripe's own page, pay() is theirs,
// or, for a browser, the plain pages of stripePages().
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';

const DAY = 86_400;

/** The fields taken by each request made of it, as Stripe's description names them: a name ending in * takes anything inside it. */
const TAKES = {
  'POST products': ['id', 'name', 'description', 'metadata*'],
  'POST products/:id': ['name', 'description', 'metadata*'],
  'POST checkout/sessions': [
    'mode', 'client_reference_id', 'customer', 'customer_email', 'metadata*', 'subscription_data[metadata]*', 'allowed_payment_method_types*', 'adaptive_pricing[enabled]', 'wallet_options[link][display]', 'custom_text[submit][message]', 'success_url', 'cancel_url', 'expires_at', 'locale',
    ...['quantity', 'price_data[currency]', 'price_data[unit_amount]', 'price_data[tax_behavior]', 'price_data[product]', 'price_data[recurring][interval]'].map((name) => `line_items[0][${name.replace('[', '][').replace(/\]$/, '')}]`)
  ],
  'POST checkout/sessions/:id/expire': [],
  'GET checkout/sessions/:id': ['expand*'],
  'GET subscriptions/:id': ['expand*'],
  'POST subscriptions/:id': [
    'expand*', 'cancel_at_period_end', 'proration_behavior', 'payment_behavior', 'billing_cycle_anchor[type]', 'metadata*', 'items[0][id]', 'items[0][quantity]',
    ...['currency', 'unit_amount', 'tax_behavior', 'product'].map((name) => `items[0][price_data][${name}]`), 'items[0][price_data][recurring][interval]',
    'add_invoice_items[0][quantity]', ...['currency', 'unit_amount', 'tax_behavior', 'product'].map((name) => `add_invoice_items[0][price_data][${name}]`)
  ],
  'DELETE subscriptions/:id': [],
  'POST billing_portal/sessions': ['customer', 'return_url', 'flow_data[type]', 'flow_data[after_completion][type]', 'flow_data[after_completion][redirect][return_url]'],
  'GET invoices': ['subscription', 'status'],
  'GET invoices/:id': ['expand*'],
  'POST invoices/:id/pay': [],
  'POST invoices/:id/finalize': ['auto_advance'],
  'POST invoices/:id/void': []
};

const refusal = (status, type, code, message, more = {}) => ({ status, body: { error: { type, code, message, ...more } } });
const id = (kind) => `${kind}_${randomBytes(9).toString('hex')}`;

/**
 * The pretend Stripe: `fetch`, to give createStripe; what it holds (`sessions`, `subs`, `invoices`, `customers`, `products`); every
 * request it was `asked`; `charges`, each time a card paid, with how much. `hook` is where its messages go: hook(raw, signature),
 * each signed with `secret`. `now` is its clock. `fail(request)` may give an answer to give instead, or 'lost' for none at all
 * though it was done, or 'down' for none and nothing done. `switches` are the account's own settings at Stripe, which a page to
 * pay on goes by where it is not told: its prices in the visitor's own currency (`adaptive`), and Onelink (`link`), both on.
 */
export function pretendStripe({ secret = 'whsec_pretend', now = () => Date.now(), hook = null, host = 'http://localhost:0' } = {}) {
  const it = { switches: { adaptive: true, link: true }, sessions: new Map(), subs: new Map(), invoices: new Map(), customers: new Map(), products: new Map(), charges: [], asked: [], sent: [], fail: () => null, hook, host };
  const kept = new Map();   // what each Idempotency-Key was answered, and what was asked with it
  const waiting = new Map();   // what paying an open invoice of a move does (yes)
  const seconds = () => Math.floor(now() / 1000);

  /** The same day next month, or its last day: as Stripe bills a month. */
  const monthOn = (at) => {
    const day = new Date(at * 1000), next = new Date(day);
    next.setUTCDate(1);
    next.setUTCMonth(next.getUTCMonth() + 1);
    next.setUTCDate(Math.min(day.getUTCDate(), new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate()));
    return next.getTime() / 1000;
  };

  /** Sends the message that `about` had `type` happen to it, as Stripe would, or only keeps it, with no hook. */
  async function tell(type, about) {
    const raw = Buffer.from(JSON.stringify({ id: id('evt'), object: 'event', api_version: '2026-09-30.endive', created: seconds(), livemode: false, type, data: { object: about } }));
    const signature = `t=${seconds()},v1=${createHmac('sha256', secret).update(`${seconds()}.`).update(raw).digest('hex')},v0=${'0'.repeat(64)}`;
    it.sent.push({ type, raw, signature });
    return it.hook?.(raw, signature);
  }
  it.tell = tell;

  /** Asks `customer`'s card for `amount`: whether it paid. A card is 'pays', 'refused', 'asks', whose bank has its owner say yes first, where Stripe can ask them, or 'always', whose bank asks that of every month too. */
  function charge(customer, amount, currency, what) {
    const { card } = it.customers.get(customer);
    if (card === 'refused' || card === 'always' && what !== 'subscription_create') return false;   // bought on Stripe's own page, it asked there
    if (amount > 0) it.charges.push({ customer, amount, currency, what });
    return true;
  }

  const invoiceOf = (sub, amount, status, reason) => {
    const invoice = { id: id('in'), object: 'invoice', status, amount_due: amount, amount_paid: status === 'paid' ? amount : 0, currency: sub.currency, billing_reason: reason, customer: sub.customer, livemode: false, parent: { type: 'subscription_details', subscription_details: { subscription: sub.id, metadata: sub.metadata } } };
    invoice.hosted_invoice_url = `${it.host}/bill/${invoice.id}`;
    it.invoices.set(invoice.id, invoice);
    sub.latest_invoice = invoice.id;
    return invoice;
  };
  const priceOf = (data) => ({ id: id('price'), object: 'price', currency: data.currency, unit_amount: Number(data.unit_amount), product: data.product, recurring: { interval: data.recurring.interval, interval_count: 1 } });
  const LAST = { pays: '4242', refused: '0002', asks: '3155', always: '3184' };   // as Stripe's own practice cards end
  const cardOf = (customer) => { const { card } = it.customers.get(customer); return { id: `pm_${card}`, object: 'payment_method', type: 'card', card: { brand: 'visa', last4: LAST[card] } }; };
  const shown = (sub, expand = []) => {
    const all = Object.values(expand), said = structuredClone(sub);
    if (all.includes('latest_invoice')) said.latest_invoice = structuredClone(it.invoices.get(sub.latest_invoice));
    if (all.includes('default_payment_method')) said.default_payment_method = cardOf(sub.customer);
    return said;
  };
  /** A move waiting on a yes is let go of, and its invoice with it: as another is asked for, or its plan is stopped or ended (seen on Stripe's practice side, 24 Dec 2026). */
  const letGo = (sub) => {
    if (sub.pending_update) it.invoices.get(sub.latest_invoice).status = 'void';
    sub.pending_update = null;
  };
  /** What a request does, once its fields are known to be right: { status, body }. */
  function answer(what, about, given) {
    if (what === 'POST products') {
      if (it.products.has(given.id)) return refusal(400, 'invalid_request_error', 'resource_already_exists', 'Product already exists.');
      it.products.set(given.id, { id: given.id, object: 'product', name: given.name });
      return { status: 200, body: it.products.get(given.id) };
    }
    if (what === 'POST products/:id') return { status: 200, body: Object.assign(it.products.get(about), given) };
    if (what === 'POST checkout/sessions') {
      if (given.customer && !it.customers.has(given.customer)) return refusal(400, 'invalid_request_error', 'resource_missing', `No such customer: '${given.customer}'`, { param: 'customer' });
      if (given.customer && given.customer_email) return refusal(400, 'invalid_request_error', null, 'You may only specify one of these parameters: customer, customer_email.');
      if (!it.products.has(given.line_items[0].price_data.product)) return refusal(400, 'invalid_request_error', 'resource_missing', 'No such product');
      const key = id('cs_test');
      const session = { id: key, object: 'checkout.session', status: 'open', payment_status: 'unpaid', mode: given.mode, url: `${it.host}/pay/${key}`, client_reference_id: given.client_reference_id, customer: given.customer ?? null, customer_email: given.customer_email ?? null, subscription: null, metadata: given.metadata ?? {}, livemode: false, expires_at: seconds() + DAY, adaptive_pricing: { enabled: given.adaptive_pricing ? given.adaptive_pricing.enabled === 'true' : it.switches.adaptive }, wallet_options: { link: { display: given.wallet_options?.link?.display ?? (it.switches.link ? 'auto' : 'never') } }, given };
      it.sessions.set(key, session);
      return { status: 200, body: session };
    }
    if (what.startsWith('POST billing_portal')) {
      if (!it.customers.has(given.customer)) return refusal(400, 'invalid_request_error', 'resource_missing', 'No such customer');
      const done = given.flow_data?.after_completion?.redirect.return_url;   // where a new card leads back to, by itself
      return { status: 200, body: { id: id('bps'), object: 'billing_portal.session', url: `${it.host}/portal/${given.customer}?back=${encodeURIComponent(given.return_url)}${done ? `&done=${encodeURIComponent(done)}` : ''}`, return_url: given.return_url, flow: given.flow_data ?? null } };
    }
    if (what === 'GET invoices') return { status: 200, body: { object: 'list', has_more: false, data: [...it.invoices.values()].filter((one) => one.status === given.status && one.parent.subscription_details.subscription === given.subscription) } };
    const found = { checkout: it.sessions, subscriptions: it.subs, invoices: it.invoices }[what.split(/[ /]/)[1]].get(about);
    if (!found) return refusal(404, 'invalid_request_error', 'resource_missing', `No such ${what.split(/[ /]/)[1]}: '${about}'`);
    if (what.endsWith('sessions/:id')) {
      if (found.status === 'open' && found.expires_at <= seconds()) Object.assign(found, { status: 'expired', url: null });
      return { status: 200, body: found };
    }
    if (what.endsWith('/expire')) {
      if (found.status !== 'open') return refusal(400, 'invalid_request_error', null, `Only Checkout Sessions with a status in ["open"] can be expired. This Checkout Session has a status of ${found.status}.`);
      return { status: 200, body: Object.assign(found, { status: 'expired', url: null }) };
    }
    if (what === 'GET invoices/:id') {
      // why it was not paid, as its payment has it: a bank that asks first, or a card refused
      const asks = ['asks', 'always'].includes(it.customers.get(found.customer).card), payment = { id: 'pi_of_it', object: 'payment_intent', ...(found.status === 'paid' ? { status: 'succeeded' } : asks ? { status: 'requires_action', payment_method: cardOf(found.customer).id } : { status: 'requires_payment_method', last_payment_error: { code: 'card_declined', payment_method: cardOf(found.customer) } }) };
      return { status: 200, body: { ...found, payments: { object: 'list', data: [{ status: found.status, payment: { type: 'payment_intent', payment_intent: payment } }] } } };
    }
    if (what.startsWith('GET subscriptions')) return { status: 200, body: shown(found, given.expand) };
    if (what.startsWith('DELETE')) {
      if (found.status === 'canceled') return refusal(404, 'invalid_request_error', 'resource_missing', `No such subscription: '${about}'`);
      letGo(found);
      Object.assign(found, { status: 'canceled', ended_at: seconds(), canceled_at: seconds(), cancellation_details: { reason: 'cancellation_requested' } });
      later(() => tell('customer.subscription.deleted', shown(found)));
      return { status: 200, body: shown(found) };
    }
    if (what.endsWith('/finalize')) {
      if (found.status !== 'draft') return refusal(400, 'invalid_request_error', 'invoice_not_editable', 'This invoice is already finalized, you can\'t re-finalize a non-draft invoice.');
      if (given.auto_advance !== 'false') return refusal(400, 'invalid_request_error', null, 'The stand-in finalizes a bill only where it is not to be paid.');
      found.status = 'open';
      return { status: 200, body: found };
    }
    if (what.endsWith('/void')) {
      if (found.status !== 'open') return refusal(400, 'invalid_request_error', null, 'You can only pass in open invoices. This invoice isn\'t open.');
      found.status = 'void';
      const sub = it.subs.get(found.parent.subscription_details.subscription);
      if (waiting.delete(found.id)) sub.pending_update = null;
      else if (sub.status === 'past_due') { sub.status = 'active'; later(() => tell('customer.subscription.updated', shown(sub))); }   // nothing is owed any more, as Stripe has it
      return { status: 200, body: found };
    }
    if (what.endsWith('/pay')) {
      if (found.status === 'void') return refusal(400, 'invalid_request_error', null, 'Voided invoices cannot be paid.');
      if (found.status === 'paid') return refusal(400, 'invalid_request_error', 'invoice_already_paid', 'Invoice is already paid');
      const sub = it.subs.get(found.parent.subscription_details.subscription);
      if (!charge(found.customer, found.amount_due, found.currency, found.billing_reason)) {
        return it.customers.get(found.customer).card === 'always' ? refusal(402, 'card_error', 'invoice_payment_intent_requires_action', 'The invoice payment requires additional action.')
          : refusal(402, 'card_error', 'card_declined', 'Your card was declined.', { decline_code: 'generic_decline' });
      }
      Object.assign(found, { status: 'paid', amount_paid: found.amount_due });
      if (sub.status !== 'canceled') sub.status = 'active';   // one that has ended is not begun again by it
      later(() => tell('invoice.paid', found));
      return { status: 200, body: found };
    }
    // POST subscriptions/:id: stopped or not, or moved to another price
    if (found.status === 'canceled') return refusal(400, 'invalid_request_error', null, 'A canceled subscription can only update its cancellation_details and metadata.');
    if (given.items) {
      const item = found.items.data[0], price = priceOf(given.items[0].price_data);
      if (given.items[0].id !== item.id) return refusal(400, 'invalid_request_error', 'resource_missing', 'No such subscription item');
      if (price.currency !== found.currency) return refusal(400, 'invalid_request_error', null, 'The price\'s currency does not match the subscription\'s.');
      // a new month from now at the new price, and the lines asked for beside it: what is left of the old one is ours to take off
      if (given.proration_behavior !== 'none' || given.billing_cycle_anchor?.type !== 'now') return refusal(400, 'invalid_request_error', null, 'The stand-in moves a price only from now, with nothing worked out for it.');
      const due = price.unit_amount + Object.values(given.add_invoice_items ?? {}).reduce((sum, line) => sum + Number(line.price_data.unit_amount) * Number(line.quantity), 0);
      letGo(found);
      const moves = (invoice) => {
        Object.assign(item, { price, current_period_start: seconds(), current_period_end: monthOn(seconds()) });
        Object.assign(found, { pending_update: null, cancel_at_period_end: given.cancel_at_period_end === 'true' });
        Object.assign(found.metadata, given.metadata);
        later(() => tell('invoice.paid', invoice));
        later(() => tell('customer.subscription.updated', shown(found)));
      };
      const asks = ['asks', 'always'].includes(it.customers.get(found.customer).card);
      if (asks && given.payment_behavior === 'error_if_incomplete') return refusal(402, 'card_error', 'subscription_payment_intent_requires_action', 'Payment for this subscription requires additional user action, but the requested payment behavior doesn\'t save the invoice or PaymentIntent.');
      if (asks || !charge(found.customer, due, found.currency, 'subscription_update')) {
        if (given.payment_behavior !== 'pending_if_incomplete') return refusal(402, 'card_error', 'card_declined', 'Your card was declined.', { decline_code: 'generic_decline' });
        // the move waits, whole, until its invoice is paid on a page of its own (yes)
        const invoice = invoiceOf(found, due, 'open', 'subscription_update');
        found.pending_update = { expires_at: seconds() + 23 * 3600 };
        waiting.set(invoice.id, () => moves(invoice));
        return { status: 200, body: shown(found, given.expand) };
      }
      moves(invoiceOf(found, due, 'paid', 'subscription_update'));
      return { status: 200, body: shown(found, given.expand) };
    }
    if (given.metadata) Object.assign(found.metadata, given.metadata);
    if (given.cancel_at_period_end === 'true') letGo(found);
    if (given.cancel_at_period_end !== undefined) found.cancel_at_period_end = given.cancel_at_period_end === 'true';
    later(() => tell('customer.subscription.updated', shown(found)));
    return { status: 200, body: shown(found) };
  }

  // Stripe's messages come once it has answered, in no promised order
  const later = (send) => { it.telling = Promise.all([it.telling, new Promise((done) => { setImmediate(() => done(send())); })]).then(() => {}); };

  /** A form's fields (a[b][0]=1) as an object, and their names. */
  function read(form) {
    const given = {}, names = [];
    for (const [name, value] of form) {
      names.push(name);
      const path = name.replace(/\]/g, '').split('[');
      let at = given;
      path.forEach((part, i) => { if (i === path.length - 1) at[part] = value; else at = at[part] ??= {}; });
    }
    return { given, names };
  }

  it.fetch = async (url, { method = 'GET', headers = {}, body = '' } = {}) => {
    const asked = new URL(url), path = asked.pathname.replace(/^\/v1\//, ''), about = /^(?:checkout\/)?\w+\/([a-z]{2,4}(?:_test)?_[\w]+|pixelreel-[\w-]+)/.exec(path)?.[1] ?? null;
    const what = `${method} ${about ? path.replace(about, ':id') : path}`, form = new URLSearchParams(method === 'GET' ? asked.search : body), { given, names } = read(form), key = headers['idempotency-key'];
    const seen = { what, about, given, key };
    it.asked.push(seen);
    const say = ({ status, body: said }) => Response.json(said, { status });
    const instead = it.fail(seen);
    if (instead === 'down') throw new Error('connect ECONNREFUSED');
    if (instead && instead !== 'lost') return say(instead);
    if (!/^Bearer [sr]k_test_/.test(headers.authorization ?? '')) return say(refusal(401, 'invalid_request_error', null, 'Invalid API Key provided'));
    if (!TAKES[what]) return say(refusal(404, 'invalid_request_error', null, `Unrecognized request URL (${method}: /v1/${path}).`));
    const unknown = names.find((name) => !TAKES[what].some((one) => (one.endsWith('*') ? name.startsWith(one.slice(0, -1)) : name === one)));
    if (unknown) return say(refusal(400, 'invalid_request_error', 'parameter_unknown', `Received unknown parameter: ${unknown}`, { param: unknown }));
    const print = createHash('sha256').update(`${what} ${about} ${form}`).digest('hex'), before = method === 'POST' ? kept.get(key) : null;
    if (before && before.print !== print) return say(refusal(400, 'idempotency_error', null, 'Keys for idempotent requests can only be used with the same parameters they were first used with.'));
    const answered = before?.answered ?? structuredClone(answer(what, about, given));
    if (method === 'POST' && key) kept.set(key, { print, answered });
    if (instead === 'lost') throw new Error('socket hang up');
    return say(answered);
  };

  /** The visitor pays on Stripe's page `session`, with a card that 'pays' or is 'refused' (then they are still on it): the subscription, or null. */
  it.pay = async (session, card = 'pays') => {
    const page = it.sessions.get(session);
    if (page?.status !== 'open' || page.expires_at <= seconds()) throw new Error(`the page to pay on is ${page?.status ?? 'not there'}`);
    const customer = page.customer ?? id('cus');
    it.customers.set(customer, { email: page.customer_email, ...it.customers.get(customer), card });
    const { price_data: data } = page.given.line_items[0], price = priceOf(data);
    if (!charge(customer, price.unit_amount, data.currency, 'subscription_create')) return null;
    const sub = {
      id: id('sub'), object: 'subscription', status: 'active', customer, currency: data.currency, livemode: false, metadata: { ...page.given.subscription_data?.metadata }, cancel_at_period_end: false, cancel_at: null, ended_at: null,
      items: { object: 'list', data: [{ id: id('si'), object: 'subscription_item', price, quantity: 1, current_period_start: seconds(), current_period_end: monthOn(seconds()) }] }
    };
    it.subs.set(sub.id, sub);
    const invoice = invoiceOf(sub, price.unit_amount, 'paid', 'subscription_create');
    Object.assign(page, { status: 'complete', payment_status: 'paid', url: null, customer, subscription: sub.id });
    later(() => tell('invoice.paid', invoice));
    later(() => tell('customer.subscription.created', shown(sub)));
    later(() => tell('checkout.session.completed', page));
    return sub;
  };

  /** On the page of open invoice `id`, its owner's bank asks, and they say yes: it is paid, and the move, or the month, it is for is theirs. Whether it could be. */
  it.yes = (id) => {
    const invoice = it.invoices.get(id);
    if (invoice?.status !== 'open') return false;
    it.charges.push({ customer: invoice.customer, amount: invoice.amount_due, currency: invoice.currency, what: invoice.billing_reason });
    Object.assign(invoice, { status: 'paid', amount_paid: invoice.amount_due });
    if (waiting.has(id)) waiting.get(id)();
    else {
      const sub = it.subs.get(invoice.parent.subscription_details.subscription);
      later(() => tell('invoice.paid', invoice));
      if (sub.status !== 'canceled') { sub.status = 'active'; later(() => tell('customer.subscription.updated', shown(sub))); }   // one that has ended is not begun again by it
    }
    return true;
  };

  /** A month of `sub` ends: Stripe moves it on to the next with its invoice a draft, for an hour. Stopped, it is over. */
  it.monthEnds = async (sub) => {
    const item = sub.items.data[0];
    if (sub.cancel_at_period_end) {
      Object.assign(sub, { status: 'canceled', ended_at: item.current_period_end });
      return tell('customer.subscription.deleted', shown(sub));
    }
    Object.assign(item, { current_period_start: item.current_period_end, current_period_end: monthOn(item.current_period_end) });
    invoiceOf(sub, item.price.unit_amount, 'draft', 'subscription_cycle');
    return tell('customer.subscription.updated', shown(sub));
  };

  /** The hour is up: the month's invoice is asked of the card, which pays it or is refused. One still a draft is asked for whatever became of its plan since; one let go of is not. */
  it.monthPaid = async (sub) => {
    const invoice = it.invoices.get(sub.latest_invoice);
    if (invoice.status === 'void') return null;
    if (charge(sub.customer, invoice.amount_due, invoice.currency, 'subscription_cycle')) {
      Object.assign(invoice, { status: 'paid', amount_paid: invoice.amount_due });
      return tell('invoice.paid', invoice);
    }
    invoice.status = 'open';
    sub.status = 'past_due';
    await tell('invoice.payment_failed', invoice);
    return tell('customer.subscription.updated', shown(sub));
  };
  it.telling = Promise.resolve();
  return it;
}

/** Pretend Stripe `it`'s own pages, for a browser, on `port`: to pay on, with a card that pays, is refused or whose bank asks, to say yes to that bank on, and to change the card on. */
export function stripePages(it, port) {
  it.host = `http://localhost:${port}`;
  const page = (res, title, body) => res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(`<!doctype html><meta name="viewport" content="width=device-width"><title>${title}</title><body style="font:1.2rem sans-serif;margin:2rem;line-height:2"><h1 style="font-size:1.5rem">${title}</h1>${body}`);
  const link = (id, to, words) => `<p><a id="${id}" href="${to.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}">${words}</a></p>`;
  return createServer(async (req, res) => {
    const asked = new URL(req.url, it.host), [, kind, id] = asked.pathname.split('/'), card = asked.searchParams.get('card'), go = (to) => res.writeHead(303, { location: to }).end();
    if (kind === 'pay' && it.sessions.has(id)) {
      const session = it.sessions.get(id), { price_data: data } = session.given.line_items[0];
      if (session.status !== 'open') { page(res, 'Stripe (stand-in)', '<p>This page is out of time, or paid.</p>'); return; }
      if (card && await it.pay(id, card)) { go(session.given.success_url.replace('{CHECKOUT_SESSION_ID}', id)); return; }
      page(res, 'Stripe (stand-in)', `<p>${it.products.get(data.product).name}: ${(data.unit_amount / 100).toFixed(2)} ${data.currency} a month. No money is taken here.</p>${card ? '<p id="refused">Your card was declined.</p>' : ''}${link('pays', '?card=pays', 'Pay with a card that pays')}${link('refused-card', '?card=refused', 'Pay with a card that is refused')}${link('asks', '?card=asks', 'Pay with a card whose bank asks first')}${link('back', session.given.cancel_url, 'Back')}`);
      return;
    }
    if (kind === 'portal' && it.customers.has(id)) {
      const customer = it.customers.get(id), back = asked.searchParams.get('back'), done = asked.searchParams.get('done') ?? back;
      if (card) { customer.card = card; go(done); return; }
      const same = `?back=${encodeURIComponent(back)}&done=${encodeURIComponent(done)}`;
      page(res, 'Stripe (stand-in): your card', `<p>The card here ${{ pays: 'pays', refused: 'is refused', asks: 'has a bank that asks first', always: 'has a bank that asks every time' }[customer.card]}.</p>${link('pays', `${same}&card=pays`, 'Use a card that pays')}${link('refused-card', `${same}&card=refused`, 'Use a card that is refused')}${link('always', `${same}&card=always`, 'Use a card whose bank asks every time')}${link('back', back, 'Back')}`);
      return;
    }
    if (kind === 'bill' && it.invoices.has(id)) {
      const said = asked.searchParams.has('yes') && it.yes(id), bill = it.invoices.get(id);
      page(res, 'Stripe (stand-in)', bill.status === 'open' ? `<p>Confirm ${(bill.amount_due / 100).toFixed(2)} ${bill.currency}. Your bank asks if it is you. No money is taken here.</p>${link('yes', '?yes=1', 'Confirm payment')}` : `<p id="bill">${said || bill.status === 'paid' ? 'Paid.' : 'This page is out of time.'}</p>`);
      return;
    }
    if (kind === 'month') {
      for (const sub of it.subs.values()) if (sub.status === 'active') { await it.monthEnds(sub); if (sub.status === 'active') await it.monthPaid(sub); }
      page(res, 'Stripe (stand-in)', '<p>The month is over.</p>');
      return;
    }
    res.writeHead(404).end();
  }).listen(port);
}
