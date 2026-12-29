// The till (service/till.mjs): paying by the month for more reels, behind PIXELREEL_TILL=1, against a pretend Stripe that
// answers as Stripe's documentation says (scripts/stripe-stand-in.mjs). Every price and name here is made up. With the till
// off, no page has a word of it.
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';
import { Accounts, emailOf, LATE_MS, MailBudget } from '../service/accounts.mjs';
import { MemoryDb } from '../service/db.mjs';
import { ASKED_MS, Door, doorSettings } from '../service/door.mjs';
import { RateLimit } from '../service/limits.mjs';
import { HOLD, Money } from '../service/money.mjs';
import { Reels } from '../service/reels.mjs';
import { createRobotCheck, TURNSTILE_TEST } from '../service/robot.mjs';
import { createService } from '../service/server.mjs';
import { createLetters } from '../service/letters.mjs';
import { pagesAt, privacyDoor, robotsTxt, SITE_PAGES, sitemapXml, sitePage, sitePolicy, tillFile, tillWords } from '../service/site.mjs';
import { DiskStore } from '../service/store.mjs';
import { createStripe, formOf, HOOK_SECONDS, isPractice, signedByStripe, StripeError } from '../service/stripe.mjs';
import { paymentAfter, payOf, plansOf, priceSays, remindDue, Till, tillSettings } from '../service/till.mjs';
import { pretendStripe } from '../scripts/stripe-stand-in.mjs';
import { ACCOUNT_FULL_SAYS, offerSays } from '../site/js/door.js';
import { FULL_SAYS, hourSays } from '../site/js/given.js';
import { leftHere } from '../site/js/door.js';
import { closedSays, daySays, mindEnds, MIND_MS, monthOn, noneSays, payingSays, paySays, thanksSays, TILL_SAYS } from '../site/js/till.js';

const BASE = 'https://reels.example', SECRET = 'a door secret of more than thirty-two letters', DAY = 86_400_000;
const START = Date.parse('2026-12-18T12:00:00Z');
const DOOR = {
  PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: TURNSTILE_TEST.passes, PIXELREEL_TURNSTILE_SECRET: TURNSTILE_TEST.secretPasses, PIXELREEL_DOOR_SECRET: SECRET, PIXELREEL_DOOR_DB: 'memory',
  PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/day', PIXELREEL_REELS_PLAN_FREE: '2/month', PIXELREEL_STOP: '10'
};
const TILL = { PIXELREEL_TILL: '1', PIXELREEL_STRIPE_KEY: 'sk_test_pretend', PIXELREEL_STRIPE_HOOK: 'whsec_pretend', PIXELREEL_PLANS: 'small: Small, 3, £1, $2; big: Big, 9, £4, $6', PIXELREEL_SELLER: 'A Seller', PIXELREEL_SELLER_EMAIL: 'help@example.org' };
const settingsOf = (more = {}, door = {}) => tillSettings({ ...DOOR, ...door, ...TILL, ...more }, doorSettings({ ...DOOR, ...door }));

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-till-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

describe('the till\'s settings', () => {
  it('are off unless switched on, and stand behind the front door and its safety stop', () => {
    assert.equal(tillSettings({ ...TILL, PIXELREEL_TILL: '' }, null), null);
    assert.throws(() => tillSettings(TILL, null), /PIXELREEL_DOOR/);
    assert.throws(() => settingsOf({}, { PIXELREEL_STOP: '' }), /PIXELREEL_STOP/);
    assert.throws(() => settingsOf({}, { PIXELREEL_REELS_PLAN_FREE: '' }), /PIXELREEL_REELS_PLAN_FREE/);
    for (const name of ['PIXELREEL_STRIPE_KEY', 'PIXELREEL_STRIPE_HOOK', 'PIXELREEL_PLANS', 'PIXELREEL_SELLER', 'PIXELREEL_SELLER_EMAIL']) assert.throws(() => settingsOf({ [name]: ' ' }), new RegExp(`${name} is not set`));
  });

  it('keep the name it is sold under apart from whose name and address that is, and never take the one for the other', () => {
    assert.equal(settingsOf().who, null);
    const { seller, who } = settingsOf({ PIXELREEL_SELLER_WHO: ' Jo Example,\n 1 Quiet Lane ' });
    assert.deepEqual([seller, who], [{ name: 'A Seller', email: 'help@example.org' }, 'Jo Example, 1 Quiet Lane']);
    for (const mixed of ['Jo Example, 1 Quiet Lane', 'Jo Example, Quiet Lane', '1 Quiet Lane']) assert.throws(() => settingsOf({ PIXELREEL_SELLER: mixed }), (err) => /is the name alone/.test(err.message) && !/Quiet/.test(err.message));
  });

  it('keep the plans, their prices and their reels in one place, and any of them can be taken off sale', () => {
    const { plans, places } = settingsOf({ PIXELREEL_PLANS: 'small: Small, 3, £1.50, $2; big: Big one, 9, £4, $6, off' });
    assert.deepEqual(plans, [{ id: 'small', name: 'Small', reels: 3, sale: true, prices: { gbp: 150, usd: 200 } }, { id: 'big', name: 'Big one', reels: 9, sale: false, prices: { gbp: 400, usd: 600 } }]);
    assert.deepEqual(places, { GB: 'gbp', US: 'usd' });
    for (const [bad, says] of [['small', /is not a plan/], ['small: Small, 3', /is not a plan/], ['small: Small, 3, 4 pounds', /is not a price/], ['small: Small, 3, £0', /is not a price/], ['', /names no plan/], ['a: A, 3, £1; a: B, 4, £2', /twice/]]) assert.throws(() => plansOf(bad), says, bad);
    assert.throws(() => settingsOf({ PIXELREEL_PLANS: 'small: Small, 3, £1' }), /no price in \$/);
    assert.throws(() => settingsOf({ PIXELREEL_TILL_PLACES: 'Britain' }), /is not a country/);
    assert.throws(() => settingsOf({}, { PIXELREEL_REELS_PLAN_FREE: '3/month' }), /no more than the 3 a free account has/);
    assert.throws(() => settingsOf({}, { PIXELREEL_REELS_PLAN_FREE: '1/day' }), /no more than the 28/);
  });

  it('take a practice key only where nothing is live, and the live key only there', () => {
    assert.ok(isPractice('rk_test_x') && !isPractice('sk_live_x'));
    assert.throws(() => settingsOf({ PIXELREEL_STRIPE_KEY: 'sk_live_x' }), /takes real money/);
    const door = { ...doorSettings(DOOR) };
    assert.throws(() => tillSettings({ ...TILL, NODE_ENV: 'production' }, door), /practice key/);
    assert.ok(tillSettings({ ...TILL, NODE_ENV: 'production', PIXELREEL_STRIPE_KEY: 'rk_live_x' }, door));
    assert.throws(() => settingsOf({ PIXELREEL_STRIPE_KEY: 'pk_test_x' }), /secret or restricted/);
    assert.throws(() => settingsOf({ PIXELREEL_STRIPE_HOOK: 'hook' }), /whsec_/);
  });

  it('say a price as it is written', () => {
    assert.deepEqual([[100, 'gbp'], [250, 'usd'], [1000, 'gbp']].map(([amount, currency]) => priceSays(amount, currency)), ['£1', '$2.50', '£10']);
  });
});

describe('Stripe, asked', () => {
  it('is sent its form as it reads one, in one version, with the key only in a header', async () => {
    assert.equal(decodeURIComponent(String(formOf({ a: { b: 1 }, c: [{ d: true }], e: null }))), 'a[b]=1&c[0][d]=true');
    const asked = [];
    const ask = createStripe({ key: 'sk_test_x', fetch: async (url, init) => { asked.push([url, init]); return Response.json({ id: 'it' }); } });
    assert.deepEqual(await ask('POST', 'things', { a: 1 }, { once: 'k' }), { id: 'it' });
    const [url, { headers, body }] = asked[0];
    assert.equal(url, 'https://api.stripe.com/v1/things');
    assert.deepEqual([headers.authorization, headers['idempotency-key'], headers['stripe-version'], body], ['Bearer sk_test_x', 'k', '2026-09-30.endive', 'a=1']);
  });

  it('is asked once more, with the same key, where no answer came, and not where it said no', async () => {
    const keys = [];
    let answers = [() => { throw new Error('reset'); }, () => Response.json({ id: 'it' })];
    const ask = createStripe({ key: 'k', wait: async () => {}, fetch: async (url, { headers }) => { keys.push(headers['idempotency-key']); return answers.shift()(); } });
    assert.deepEqual(await ask('POST', 'things'), { id: 'it' });
    assert.equal(keys.length, 2);
    assert.equal(keys[0], keys[1]);
    answers = [() => Response.json({ error: { type: 'card_error', code: 'card_declined', message: 'No.' } }, { status: 402 })];
    await assert.rejects(ask('POST', 'things'), (err) => err instanceof StripeError && err.refused && !err.unanswered && err.code === 'card_declined');
    answers = [() => Response.json({}, { status: 500 }), () => new Response('bad gateway', { status: 502 })];
    await assert.rejects(ask('POST', 'things'), (err) => err.unanswered === true);
  });

  it('is believed only when it signed the message, a moment ago', () => {
    const raw = Buffer.from('{"id":"evt_1"}'), at = START / 1000, sign = (secret, t = at) => createHmac('sha256', secret).update(`${t}.${raw}`).digest('hex');
    assert.deepEqual(signedByStripe(raw, `t=${at},v1=${sign('whsec_a')}`, 'whsec_a', START), { id: 'evt_1' });
    assert.ok(signedByStripe(raw, `t=${at},v1=${sign('whsec_old')},v1=${sign('whsec_a')}`, 'whsec_a', START), 'either of two, as its secret is changed');
    for (const header of [undefined, '', `t=${at}`, `t=${at},v1=${sign('whsec_b')}`, `t=${at},v0=${sign('whsec_a')}`, `t=${at + 1},v1=${sign('whsec_a')}`, `t=${at},v1=zz`]) assert.equal(signedByStripe(raw, header, 'whsec_a', START), null, header);
    assert.equal(signedByStripe(raw, `t=${at},v1=${sign('whsec_a')}`, 'whsec_a', START + (HOOK_SECONDS + 1) * 1000), null, 'an old one, sent again');
    assert.equal(signedByStripe(Buffer.from('{"id":"evt_2"}'), `t=${at},v1=${sign('whsec_a')}`, 'whsec_a', START), null, 'another message under its signature');
  });
});

/** Stands in for npm run voices. */
async function fakeRecord(dir) {
  const reel = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
  mkdirSync(join(dir, 'audio'), { recursive: true });
  const clips = reel.scenes.map((s, i) => ({ text: s.say ?? s.caption, file: `clip${i}.mp3`, seconds: 6 }));
  clips.forEach((c) => writeFileSync(join(dir, 'audio', c.file), 'ID3'));
  writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
  return { characters: 1000 };
}
const tea = { format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'Kettle', caption: 'Boil it.', say: 'Boil the kettle.', picture: { type: 'big', text: 'BOIL' } }] };

/** Where everybody here asks from. */
const CONNECTION = '203.0.113.1';

describe('the till, as a visitor pays at it', () => {
  let now = START, cents = 1, failing = false, people = 0, stores = 0;
  let stripe, db, money, door, reels, server, local, mails, told, logged;
  /** Opens a whole service with the till on, its own database and its own pretend Stripe. */
  async function open(more = {}) {
    now = START; cents = 1; failing = false;
    mails = []; told = []; logged = [];
    db = new MemoryDb();
    stripe = pretendStripe({ now: () => now });
    money = new Money({ stop: 1000, pot: null, db, now: () => now });
    const settings = settingsOf(more), log = (line) => logged.push(line);
    reels = new Reels({ store: new DiskStore(join(tmp, `store${++stores}`)), record: fakeRecord, video: async () => {}, spend: (spent, about) => money.spend(spent, about), ended: (id) => money.end(id), now: () => now });
    const mail = async (message) => { mails.push(message); return { id: 'm' }; }, budget = new MailBudget({ db, now: () => now });
    door = new Door({
      settings: doorSettings(DOOR), db, money, reels, baseUrl: BASE, mail, budget, google: null, now: () => now, log, robot: createRobotCheck({ secret: 's', hostname: 'reels.example', fetch: async (url, { body }) => Response.json({ success: true, hostname: 'reels.example', action: new URLSearchParams(body).get('response').split(':')[1] }), now: () => now }),
      till: (accounts, post) => new Till({ settings, db, accounts, baseUrl: BASE, post, tell: async (...words) => { told.push(words); }, stripe: createStripe({ key: 'sk_test_pretend', fetch: stripe.fetch, wait: async () => {} }), now: () => now, log })
    });
    const writer = async (source, { onCost } = {}) => { onCost?.(cents); return failing ? { ...tea, scenes: [] } : tea; };
    server = createService({ reels, baseUrl: BASE, limits: { tries: new RateLimit({ perHour: 1000, perDay: 1000 }) }, writer, trustProxy: true, door, money, log });
    await new Promise((ok) => { server.listen(0, '127.0.0.1', ok); });
    local = `http://127.0.0.1:${server.address().port}`;
    stripe.hook = (raw, signature) => fetch(`${local}/account/stripe`, { method: 'POST', headers: { 'stripe-signature': signature, 'content-type': 'application/json' }, body: raw }).then((res) => res.status, () => 0);   // 0: the service is shut, and Stripe would try again
  }
  const shut = () => { server.close(); server.closeAllConnections(); };
  beforeEach(() => open());
  before(() => {});
  // each test has a service of its own, shut when the next opens or all are done
  const opened = [];
  beforeEach(() => { opened.splice(0).forEach((stop) => stop()); opened.push(((one) => () => { one.close(); one.closeAllConnections(); })(server)); });
  after(() => { opened.splice(0).forEach((stop) => stop()); shut(); });

  /** Somebody signed in, whose browser says it is in time zone `zone`: { id, post(path, body), get(path), make(), account() }. */
  async function person(place = 'GB', email = `jo${++people}@example.org`, zone = null) {
    const { id } = await door.accounts.signIn(emailOf(email), 'email'), cookie = door.sessions.cookie(id, 0).split(';')[0];
    const headers = { origin: BASE, cookie, 'content-type': 'application/json', 'x-reel-place': place, ...(zone ? { 'x-reel-zone': zone } : {}), 'x-forwarded-for': CONNECTION };
    const post = (path, body = {}, over = {}) => fetch(`${local}/account/plan/${path}`, { method: 'POST', headers: { ...headers, ...over }, body: JSON.stringify(body) }).then(async (res) => ({ status: res.status, ...(await res.json()) }));
    const get = (path, over = {}) => fetch(`${local}${path}`, { headers: { ...headers, ...over }, redirect: 'manual' });
    return {
      id, email, post, get,
      plans: () => get('/account/plans').then((res) => res.json()),
      back: (query) => get(`/account/plan/back?${query}`).then((res) => { assert.equal(res.status, 303); return res.headers.get('location'); }),
      small: () => post('start', { plan: 'small', amount: place === 'US' ? 200 : 100, currency: place === 'US' ? 'usd' : 'gbp' }),
      big: (more = { sure: true, at: now / 1000 }) => post('start', { plan: 'big', amount: 400, currency: 'gbp', ...more }),
      sum: (plan = 'big') => post('sum', { plan }),
      left: () => get('/account').then((res) => res.json()).then((one) => one.left),
      make: () => fetch(`${local}/try`, { method: 'POST', headers: { ...headers, 'x-reel-check': `good:make:${Math.random()}` }, body: JSON.stringify({ about: 'tea' }) }).then(async (res) => ({ status: res.status, ...(await res.json()) })),
      close: () => fetch(`${local}/account/close`, { method: 'POST', headers }).then((res) => res.status),
      account: () => door.accounts.find(id),
      headers
    };
  }
  const sessionOf = (go) => go.split('/').at(-1);
  const settled = async () => { for (let i = 0; i < 4; i++) { await new Promise((ok) => { setImmediate(ok); }); await stripe.telling; } };
  /** The subjects of the emails `who` was sent, but those to sign in with. */
  const sentTo = (who) => mails.filter((mail) => mail.to === who.email && !/is your Pixel Reel number/.test(mail.subject)).map((mail) => mail.subject);
  const written = async () => { await server.written(); await reels.idle(); };
  /** Somebody who has paid for the small plan, and what Stripe has of it. */
  async function member(place) {
    const jo = await person(place), sub = await stripe.pay(sessionOf((await jo.small()).go));
    await settled();
    return { jo, sub };
  }

  it('answers nobody, signed in or not, with whose name and address the seller is', async () => {
    const was = door.till.settings;
    door.till.settings = settingsOf({ PIXELREEL_SELLER_WHO: 'Jo Example, 1 Quiet Lane' });
    try {
      const said = [await (await person()).plans(), await fetch(`${local}/account/plans`, { headers: { 'x-reel-place': 'GB' } }).then((res) => res.json())];
      assert.deepEqual(said.map(({ signedIn, plans, seller }) => [signedIn, plans.length, seller.name]), [[true, 2, 'A Seller'], [false, 2, 'A Seller']]);
      assert.doesNotMatch(JSON.stringify(said), /Quiet Lane|Jo Example/);
      assert.equal(door.page.till.who, 'Jo Example, 1 Quiet Lane', 'for the terms');
    } finally {
      door.till.settings = was;
    }
  });

  it('shows each plan at its price where they are, and says where it is sold to anybody elsewhere', async () => {
    const here = await (await person('GB-SCT')).plans(), there = await (await person('US')).plans(), away = await (await person('FR')).plans(), anywhere = await (await person('anywhere')).plans();
    assert.deepEqual(here.plans.map(({ name, reels: n, price }) => [name, n, price]), [['Small', 3, '£1'], ['Big', 9, '£4']]);
    assert.deepEqual(there.plans.map(({ price }) => price), ['$2', '$6']);
    assert.deepEqual([away.plans, away.sold, anywhere.plans], [[], ['United Kingdom', 'United States'], []]);
    assert.equal(here.seller.name, 'A Seller');
    assert.equal(here.pay, undefined);
    // somebody not signed in sees what there is to buy too, and can press nothing until they are
    const nobody = await fetch(`${local}/account/plans`, { headers: { 'x-reel-place': 'US' } }).then((res) => res.json());
    assert.deepEqual([here.signedIn, nobody.signedIn, nobody.plans.map(({ price }) => price), nobody.pay], [true, false, ['$2', '$6'], undefined]);
    for (const press of ['start', 'stop', 'keep', 'card']) assert.equal((await fetch(`${local}/account/plan/${press}`, { method: 'POST', headers: { origin: BASE, 'content-type': 'application/json' }, body: '{}' })).status, 401, press);
  });

  it('says with somebody\'s account what more would cost where they are, and nothing to whoever pays or cannot buy', async () => {
    const more = async (one) => (await one.get('/account').then((res) => res.json())).more;
    assert.deepEqual([await more(await person('GB')), await more(await person('US')), await more(await person('FR'))], [{ reels: 3, price: '£1' }, { reels: 3, price: '$2' }, undefined]);
    const { jo, sub } = await member();
    assert.equal(await more(jo), undefined, 'though there is a dearer one');
    assert.equal((await jo.plans()).pay.reels, 3);
    Object.assign(sub, { status: 'past_due' });
    await stripe.tell('customer.subscription.updated', sub);
    now += 40 * DAY;
    assert.equal(await more(jo), undefined, 'nor while their card is refused');
  });

  // 24 Dec 2026: "Get more now" was the one gold key of somebody on the biggest plan, or in France, and led to a page with nothing on it to get
  it('says where there is nothing more to get, so that nothing offers it', async () => {
    const said = async (one) => { const got = await one.get('/account').then((res) => res.json()), here = leftHere(got, { now }); return [got.nomore, here.nomore, here.more]; };
    assert.deepEqual([await said(await person('GB')), await said(await person('FR'))], [[undefined, undefined, true], [true, true, false]]);
    const { jo, sub } = await member();
    assert.deepEqual(await said(jo), [undefined, undefined, false], 'on the small plan there is a bigger one');
    assert.equal((await jo.big()).status, 200);
    await settled();
    assert.equal((await jo.account()).pay.plan, 'big');
    assert.deepEqual(await said(jo), [true, true, false], 'on the biggest there is not');
    Object.assign(stripe.subs.get(sub.id), { status: 'past_due' });
    await stripe.tell('customer.subscription.updated', stripe.subs.get(sub.id));
    assert.equal((await jo.account()).pay.state, 'late');
    assert.equal(await jo.get('/account').then((res) => res.json()).then(({ late }) => late), 'card', 'and any page of the site can say so');
    assert.deepEqual(await said(jo), [undefined, undefined, false], 'but where their card was refused, the plans are where it is changed');
  });

  it('gives a member their reel however many ready ones others on the same connection have watched', async () => {
    // 600 watched in an hour at one school, and a member there with ten left was told "No more reels just now" (24 Dec 2026)
    const kept = new RateLimit({ perHour: 2, perDay: Infinity }), writer = async (_source, { onCost } = {}) => { onCost?.(1); return tea; };
    writer.made = { told: 'as it is told now' };
    const school = createService({ reels, baseUrl: BASE, limits: { tries: new RateLimit({ perHour: 1000, perDay: 1000 }), kept }, writer, trustProxy: true, door, money, kept: { examples: ['Why do stars twinkle?'], every: 2, patience: 60_000 }, log: (line) => logged.push(line) });
    await new Promise((ok) => { school.listen(0, '127.0.0.1', ok); });
    try {
      const { jo } = await member(), had = await jo.left(), ask = (question) => fetch(`http://127.0.0.1:${school.address().port}/try`, { method: 'POST', headers: { ...jo.headers, 'x-reel-check': `good:make:${Math.random()}` }, body: JSON.stringify({ notes: [question] }) });
      for (let i = 0; i < 2; i++) kept.hit(CONNECTION, { daily: false });
      assert.match(kept.check(CONNECTION, { daily: false }), /^That is 2 in the last hour from here/);
      assert.equal((await ask('Why is the sea salty?')).status, 200);
      await school.written();
      assert.equal(await jo.left(), had - 1, 'and it is one of theirs');
      assert.equal(kept.check(`account ${jo.id}`, { daily: false }), null, 'none of it a ready one');
    } finally {
      school.close();
      school.closeAllConnections();
    }
  });

  it('takes no money from an account whose address nobody has checked, and says what to do first', async () => {
    const jo = await person();
    await db.put(`accounts/${jo.id}`, { ...(await db.get(`accounts/${jo.id}`)).data, unchecked: true });
    assert.equal((await jo.plans()).unchecked, true);
    const { status, error, unchecked } = await jo.small();
    assert.deepEqual([status, error, unchecked], [403, TILL_SAYS.check, true]);
    assert.equal(stripe.asked.length, 0, 'and Stripe is told nothing');
  });

  it('is paid on Stripe\'s own page, and is unlocked as they come back, before any message from Stripe', async () => {
    const jo = await person(), hook = stripe.hook;
    stripe.hook = null;
    const { go } = await jo.small();
    assert.match(go, /\/pay\/cs_test_/);
    const { given } = stripe.asked.find(({ what }) => what === 'POST checkout/sessions');
    assert.deepEqual([given.mode, given.customer_email, given.allowed_payment_method_types[0], given.line_items[0].price_data.unit_amount, given.line_items[0].price_data.currency, given.line_items[0].price_data.recurring.interval], ['subscription', jo.email, 'card', '100', 'gbp', 'month']);
    assert.equal(given.success_url, `${BASE}/account/plan/back?session={CHECKOUT_SESSION_ID}`);
    assert.equal(given.custom_text.submit.message, 'It goes on, and you pay £1 a month, until you stop. Stop any time: open Your account at reels.example/you and press Stop paying. Stop before the second payment and £1 is all you pay. We email you a reminder every 6 months, 5 to 14 days before a payment. Changed your mind? Email help@example.org within 14 days and you get your £1 back.', 'the plain facts, by the last key there is to press');
    assert.equal(await jo.left(), 2, 'nothing yet');
    await stripe.pay(sessionOf(go));
    assert.equal(await jo.back(`session=${sessionOf(go)}`), '/#paid=yes', 'to the box they wanted more reels from (fresh eyes 13, 23 Dec 2026)');
    assert.equal(await jo.left(), 3);
    const { pay, plans } = await jo.plans();
    assert.deepEqual([pay.name, pay.price, pay.state, pay.left, new Date(pay.until).toISOString()], ['Small', '£1', 'on', 3, '2027-01-18T12:00:00.000Z']);
    assert.deepEqual(plans.map(({ id }) => id), ['big'], 'only a dearer one is offered');
    stripe.hook = hook;
    await settled();
    assert.equal(stripe.charges.length, 1);
  });

  it('at the price our page says, never in another currency at a dearer rate, and with no Onelink, whatever Stripe\'s own settings say', async () => {
    const jo = await person(), page = (go) => stripe.sessions.get(sessionOf(go));
    assert.deepEqual(stripe.switches, { adaptive: true, link: true }, 'both switched on at Stripe');
    const { go } = await jo.small();
    const as = { price: { enabled: false }, wallets: { link: { display: 'never' } } }, of = ({ adaptive_pricing: price, wallet_options: wallets }) => ({ price, wallets });
    assert.deepEqual(of(page(go)), as);
    // nor for somebody who paid before, whose page is asked for as the customer Stripe has
    const sub = await stripe.pay(sessionOf(go));
    await settled();
    Object.assign(sub, { status: 'canceled', ended_at: now / 1000 });
    await stripe.tell('customer.subscription.deleted', sub);
    const again = page((await jo.small()).go);
    assert.equal(again.customer, sub.customer);
    assert.deepEqual(of(again), as);
    // said outright, in the words of Stripe's description of its API at the version asked for: left out, or misnamed, its settings would decide
    const sent = stripe.asked.filter(({ what }) => what === 'POST checkout/sessions').map(({ given }) => String(formOf({ adaptive_pricing: given.adaptive_pricing, wallet_options: given.wallet_options })));
    assert.deepEqual(sent.map(decodeURIComponent), Array(2).fill('adaptive_pricing[enabled]=false&wallet_options[link][display]=never'));
  });

  it('or by Stripe\'s message, if they never come back; a message that comes twice, or late, changes nothing', async () => {
    const jo = await person(), sub = await stripe.pay(sessionOf((await jo.small()).go));
    await settled();
    assert.equal(await jo.left(), 3);
    assert.equal((await jo.make()).status, 200);
    await written();
    for (const { raw, signature } of [...stripe.sent, ...stripe.sent].reverse()) assert.equal(await stripe.hook(raw, signature), 200);
    assert.equal(await jo.left(), 2, 'the reel made still counts');
    assert.equal((await jo.account()).pay.sub, sub.id);
    assert.equal((await jo.account()).buy, null);
  });

  it('or by looking for itself, if they never come back and no message ever comes, asking no more often than it must', async () => {
    const jo = await person(), { go } = await jo.small(), hook = stripe.hook;
    const looks = () => stripe.asked.filter(({ what }) => what === 'GET checkout/sessions/:id').length;
    stripe.hook = null;
    assert.equal((await jo.plans()).pay ?? null, null, 'the page is open still');
    assert.equal((await jo.plans()).pay ?? null, null);
    assert.equal(looks(), 1, 'asked once for two looks in a moment');
    await stripe.pay(sessionOf(go));
    now += 21_000;
    assert.deepEqual([(await jo.plans()).pay?.name, await jo.left()], ['Small', 3], 'what they paid for is there as they look again');
    assert.equal(stripe.charges.length, 1);
    // a page nobody paid on is let go once it is out of time
    const flo = await person(), left = stripe.sessions.get(sessionOf((await flo.small()).go));
    left.expires_at = now / 1000 - 1;
    assert.equal((await flo.plans()).pay ?? null, null);
    assert.equal((await flo.account()).buy, null);
    const before = looks();
    now += 60_000;
    await flo.plans();
    assert.equal(looks(), before, 'and is asked about no more');
    stripe.hook = hook;
  });

  it('takes no message Stripe did not sign, nor one from its other side, nor one without what it is about', async () => {
    const { jo, sub } = await member(), raw = Buffer.from(JSON.stringify({ livemode: false, data: { object: { object: 'subscription', id: sub.id } } }));
    const sign = (bytes, secret = 'whsec_pretend') => `t=${now / 1000},v1=${createHmac('sha256', secret).update(`${now / 1000}.`).update(bytes).digest('hex')}`;
    const before = stripe.asked.length;
    assert.equal(await stripe.hook(raw, sign(raw, 'whsec_other')), 400);
    assert.equal(await stripe.hook(raw, 'none'), 400);
    const live = Buffer.from(String(raw).replace('false', 'true')), thin = Buffer.from('{"object":"v2.core.event","related_object":{"id":"sub_1"}}');
    assert.equal(await stripe.hook(live, sign(live)), 200);
    assert.equal(await stripe.hook(thin, sign(thin)), 400);
    assert.ok(logged.some((line) => /Snapshot, not Thin/.test(line)));
    assert.equal(stripe.asked.length, before, 'and asks Stripe nothing for any of them');
    assert.equal(await stripe.hook(raw, sign(raw)), 200);
    assert.equal(await stripe.hook(Buffer.alloc(600_000), 'x'), 413);
    assert.equal((await jo.account()).pay.state, 'on');
  });

  it('reads each of the six messages it is sent the same in the version the live endpoint sends, 2026-12-16.endive', async () => {
    const period = { current_period_start: 1, current_period_end: 2 }, hook = stripe.hook;
    // as Stripe's own API spec of that version has them: a bill names its subscription under `parent`, and nowhere else
    const session = (sub) => ({ object: 'checkout.session', id: 'cs_test_1', mode: 'subscription', status: 'complete', payment_status: 'paid', subscription: sub, metadata: {} });
    const subscription = (sub) => ({ object: 'subscription', id: sub, status: 'active', collection_method: 'charge_automatically', cancellation_details: { reason: null }, items: { object: 'list', data: [period] }, metadata: {} });
    const invoice = (sub) => ({ object: 'invoice', id: 'in_1', status: 'paid', parent: { type: 'subscription_details', quote_details: null, subscription_details: { metadata: {}, subscription: sub, subscription_proration_date: null } } });
    for (const [type, about] of Object.entries({
      'checkout.session.completed': session, 'customer.subscription.created': subscription, 'customer.subscription.updated': subscription,
      'customer.subscription.deleted': subscription, 'invoice.paid': invoice, 'invoice.payment_failed': invoice
    })) {
      stripe.hook = null;   // nothing of what follows is told but by this one message
      const jo = await person(), { id } = await stripe.pay(sessionOf((await jo.small()).go));
      assert.equal((await jo.account()).pay ?? null, null, type);
      const raw = Buffer.from(JSON.stringify({ id: 'evt_1', object: 'event', api_version: '2026-12-16.endive', created: now / 1000, livemode: false, pending_webhooks: 1, request: { id: null, idempotency_key: null }, type, data: { object: about(id) } }));
      const at = Math.floor(now / 1000), signature = `t=${at},v1=${createHmac('sha256', 'whsec_pretend').update(`${at}.`).update(raw).digest('hex')}`;
      assert.equal(await hook(raw, signature), 200, type);
      assert.deepEqual([(await jo.account()).pay?.sub, (await jo.account()).pay?.state], [id, 'on'], type);
    }
    stripe.hook = hook;
  });

  it('asks Stripe to send a message again when it could not be taken', async () => {
    const jo = await person(), { go } = await jo.small(), hook = stripe.hook;
    stripe.hook = null;
    await stripe.pay(sessionOf(go));
    await settled();
    stripe.hook = hook;
    const { raw, signature } = stripe.sent.find(({ type }) => type === 'checkout.session.completed');
    stripe.fail = () => 'down';
    assert.equal(await stripe.hook(raw, signature), 500);
    stripe.fail = () => null;
    assert.equal(await stripe.hook(raw, signature), 200);
    assert.equal(await jo.left(), 3);
  });

  it('never has them pay twice: one page to pay on, however often Pay is pressed, in however many tabs', async () => {
    const jo = await person(), all = await Promise.all(Array.from({ length: 5 }, () => jo.small()));
    assert.equal(new Set(all.map(({ go }) => go)).size, 1, 'pressed five times at once');
    assert.equal((await jo.small()).go, all[0].go, 'and again later');
    assert.equal(stripe.sessions.size, 1);
    await stripe.pay(sessionOf(all[0].go));
    assert.deepEqual(await jo.small(), { status: 200, paid: true }, 'paid in another tab a moment ago');
    await settled();
    assert.deepEqual(await jo.small(), { status: 409, error: TILL_SAYS.have, have: true });
    assert.equal(stripe.charges.length, 1);
  });

  it('nor where Stripe\'s answer never came: the same page is asked for again', async () => {
    const jo = await person();
    stripe.fail = ({ what }) => (what === 'POST checkout/sessions' ? 'lost' : null);
    assert.deepEqual(await jo.small(), { status: 503, error: TILL_SAYS.lost });
    assert.equal(stripe.sessions.size, 1, 'it was made all the same');
    stripe.fail = () => null;
    const { go } = await jo.small();
    assert.equal(stripe.sessions.size, 1);
    assert.ok(stripe.sessions.has(sessionOf(go)));
    // and one lost for a plan they then change their mind about is found, and closed, before the other's opens
    const flo = await person();
    stripe.fail = ({ what }) => (what === 'POST checkout/sessions' ? 'lost' : null);
    await flo.small();
    stripe.fail = () => null;
    await flo.big();
    assert.deepEqual([...stripe.sessions.values()].filter(({ client_reference_id: of }) => of === flo.id).map(({ status }) => status), ['expired', 'open']);
  });

  it('closes the page for one plan before it opens the other\'s, so both can never be paid', async () => {
    const jo = await person(), small = await jo.small(), big = await jo.big();
    assert.notEqual(small.go, big.go);
    await assert.rejects(stripe.pay(sessionOf(small.go)), /expired/);
    await stripe.pay(sessionOf(big.go));
    await settled();
    assert.equal(await jo.left(), 9);
  });

  it('charges what was shown, or shows the new price first', async () => {
    const jo = await person();
    assert.deepEqual(await jo.post('start', { plan: 'small', amount: 50, currency: 'gbp' }), { status: 409, error: TILL_SAYS.changed, changed: true });
    assert.equal((await jo.post('start', { plan: 'none', amount: 100, currency: 'gbp' })).status, 409);
    assert.equal((await jo.post('start', { plan: 'small', amount: 200, currency: 'usd' })).status, 409, 'nor the price of somewhere they are not');
    assert.equal((await jo.post('start', {}, { origin: 'https://elsewhere.example' })).status, 403, 'nor for another website');
    assert.equal(stripe.sessions.size, 0);
  });

  it('opens a new page once the old one is out of time, or was left by a card refused', async () => {
    const jo = await person(), first = await jo.small();
    assert.equal(await stripe.pay(sessionOf(first.go), 'refused'), null, 'they are still on the page, and may try another card');
    assert.equal(await jo.back('no=1'), '/plans#paid=no', 'nothing paid: back at the plans');
    assert.equal((await jo.small()).go, first.go);
    now += 25 * 3_600_000;
    const second = await jo.small();
    assert.notEqual(second.go, first.go);
    await stripe.pay(sessionOf(second.go));
    await settled();
    assert.deepEqual([stripe.charges.length, await jo.left()], [1, 3]);
  });

  // told "10 more from 10:13 am", they came back to none and no word of when: the card is asked about an hour after the month ends (25 Dec 2026)
  it('says when more come by when their card will have paid for them, once that is near, and until it has', async () => {
    const { jo, sub } = await member(), ends = Date.parse('2027-01-18T12:00:00Z'), back = () => jo.get('/account').then((res) => res.json()).then((said) => said.back);
    assert.equal(await back(), ends);
    for (const near of [47 * 3_600_000, 60_000]) { now = ends - near; assert.equal(await back(), ends + ASKED_MS, 'from when "tomorrow" may be said of it'); }
    await stripe.monthEnds(sub);
    now = ends + 30 * 60_000;
    assert.equal(await back(), ends + ASKED_MS);
    now = ends + 3_600_000;
    await stripe.monthPaid(sub); await settled();
    assert.equal(await back(), Date.parse('2027-02-18T12:00:00Z'));
    assert.equal((await jo.post('stop')).status, 200);
    now = Date.parse('2027-02-18T11:00:00Z');
    assert.equal(await back(), Date.parse('2027-02-18T12:00:00Z'), 'a plan that is stopped ends when it ends');
  });

  it('gives the plan\'s reels for the month, says when more come, and gives back one that broke', async () => {
    const { jo } = await member();
    for (let i = 0; i < 2; i++) assert.equal((await jo.make()).status, 200);
    failing = true;
    assert.equal((await jo.make()).status, 200);
    await written();
    failing = false;
    assert.equal(await jo.left(), 1, 'the one that broke is given back');
    assert.equal((await jo.make()).status, 200);
    await written();
    const full = await jo.make();
    assert.deepEqual([full.status, full.error, full.account, full.back], [429, ACCOUNT_FULL_SAYS.paid, true, Date.parse('2027-01-18T12:00:00Z')]);
  });

  it('gives back one that was written and could not be heard, once, and its page says so to whoever made it', async () => {
    // a member of ten had nine after "The voice could not be recorded. Try again in a while." (bug hunt, 24 Dec 2026)
    const { jo } = await member();
    const had = await jo.left(), record = reels.record;
    reels.record = async () => { throw new Error('the voice broke'); };
    const lost = await jo.make();
    await written();
    reels.record = record;
    assert.equal((await reels.status(lost.id)).state, 'failed');
    assert.equal(await jo.left(), had, 'they have as many as before');
    const play = (headers = {}) => fetch(`${local}/r/${lost.id}/play.json`, { headers }).then((res) => res.json());
    assert.equal((await play({ 'x-reel-key': lost.key })).givenBack, true);
    for (const said of [await play(), await play({ 'x-reel-key': lost.key })]) assert.ok(!JSON.stringify(said).includes(jo.id) && !('counted' in said), 'and whose it was is told to nobody');
    assert.equal((await play()).givenBack, undefined);
    await reels.unheard(lost.id);
    assert.equal(await jo.left(), had, 'and once is all');
    const heard = await jo.make();
    await written();
    assert.deepEqual([(await reels.status(heard.id)).state, (await reels.status(heard.id)).counted, await jo.left()], ['ready', undefined, had - 1], 'one that plays is one of theirs');
  });

  it('never passes the day\'s safety stop, whoever has paid', async () => {
    const { jo } = await member();
    await money.spend(1000 * 1.35 * 2, { reel: null });   // the day's money, gone
    const said = await jo.make();
    assert.deepEqual([said.status, said.error, said.account], [503, FULL_SAYS, undefined], 'the day\'s, not the account\'s');
    assert.equal(await jo.left(), 3, 'and none of theirs is used');
  });

  it('begins a new month\'s reels when that month is paid, not before', async () => {
    const { jo, sub } = await member();
    await jo.make(); await jo.make(); await written();
    now = Date.parse('2027-01-18T12:00:30Z');
    await stripe.monthEnds(sub);
    assert.equal(await jo.left(), 1, 'its invoice is a draft for an hour: what was left still is');
    now += 3_600_000;
    await stripe.monthPaid(sub);
    assert.equal(await jo.left(), 3);
    assert.equal(new Date((await jo.account()).pay.until).toISOString(), '2027-02-18T12:00:00.000Z');
  });

  it('finds out for itself that a month is paid, though no message from Stripe ever comes', async () => {
    const { jo, sub } = await member();
    await jo.make(); await written();
    stripe.hook = null;
    now = Date.parse('2027-01-18T13:30:00Z');
    await stripe.monthEnds(sub); await stripe.monthPaid(sub);
    stripe.fail = () => 'down';
    assert.equal(await jo.left(), 2, 'not reached: as it was, and still theirs');
    stripe.fail = () => null;
    assert.equal(await jo.left(), 2, 'nor asked again for ten minutes');
    now += 11 * 60_000;
    assert.equal(await jo.left(), 3);
    const asked = stripe.asked.length;
    await jo.left();
    assert.equal(stripe.asked.length, asked, 'and no more is asked until the month is over');
  });

  it('keeps what was paid for when a card fails, says so, and tries the new card once they come back', async () => {
    const { jo, sub } = await member(), customer = stripe.customers.get(sub.customer);
    await jo.make(); await written();
    customer.card = 'refused';
    now = Date.parse('2027-01-18T12:00:30Z');
    await stripe.monthEnds(sub);
    now += 3_600_000;
    await stripe.monthPaid(sub);
    assert.equal(await jo.left(), 2, 'two still to make, for a week');
    const { pay, plans } = await jo.plans();
    assert.equal(pay.holds, pay.until + LATE_MS, 'and until which day is said, on their account and in the email');
    assert.deepEqual([pay.state, plans.length > 0], ['late', true]);
    assert.equal(door.till.more(await jo.account(), 3, 'GB'), null, 'and no email sells them a bigger one meanwhile');
    assert.equal((await jo.big()).error, TILL_SAYS.late);
    // they look at Stripe's page and change nothing: still late, and nothing taken
    const page = await jo.post('card');
    assert.match(page.go, /\/portal\//);
    const { flow_data: flow } = stripe.asked.at(-1).given;
    assert.equal(flow.type, 'payment_method_update');
    assert.deepEqual(flow.after_completion, { type: 'redirect', redirect: { return_url: `${BASE}/account/plan/back?card=1&in=1` } }, 'and Stripe sends them back by itself, or the month is not tried again');
    assert.equal(await jo.back('card=1'), '/you#paid=card');
    await jo.post('card');
    customer.card = 'pays';
    await stripe.tell('customer.subscription.updated', sub);   // Stripe tells of the new card before they are back
    assert.equal(await jo.back('card=1'), '/you#paid=yes');
    assert.equal(await jo.left(), 3, 'the new month\'s');
    assert.deepEqual(stripe.charges.map(({ amount }) => amount), [100, 100]);
    assert.equal(await jo.back('card=1'), '/you#paid=seen', 'and a page kept open does nothing more');
  });

  /** A member whose card did not pay for the month, just back from giving Stripe one that `pays`. */
  async function backWithACard() {
    const one = await member(), customer = stripe.customers.get(one.sub.customer);
    customer.card = 'refused';
    now = Date.parse('2027-01-18T13:00:30Z');
    await stripe.monthEnds(one.sub); await stripe.monthPaid(one.sub);
    await one.jo.post('card');
    customer.card = 'pays';
    return one;
  }

  // Stripe gave up on the month and ended the plan as they typed the new card: it was charged for that month, with no plan to go with it (25 Dec 2026)
  it('never charges a new card for a plan that has ended, though no message has come of that', async () => {
    const { jo, sub } = await backWithACard();
    stripe.hook = null;
    Object.assign(sub, { status: 'canceled', ended_at: now / 1000 });
    assert.equal(await jo.back('card=1'), '/you#paid=seen');
    assert.deepEqual([stripe.charges.length, stripe.invoices.get(sub.latest_invoice).status], [1, 'void']);
  });

  it('says that a payment is on its way only of a page that was paid on', async () => {
    const { jo } = await backWithACard();
    stripe.fail = ({ what }) => (what === 'POST invoices/:id/pay' ? 'down' : null);
    assert.equal(await jo.back('card=1'), '/you#paid=lost', 'no answer came about the card: nothing is known to have been paid');
    assert.equal(stripe.charges.length, 1);
    stripe.fail = () => null;
    const out = (query) => fetch(`${local}/account/plan/back?${query}`, { redirect: 'manual' }).then((res) => res.headers.get('location'));
    assert.deepEqual([await out('no=1'), await out('card=1'), await out('session=cs_1')], ['/plans#paid=no', '/you#paid=seen', '/you#paid=wait'], 'signed out meanwhile');
  });

  it('comes to an end a week after a card that never paid, with what a free account has', async () => {
    const { jo, sub } = await member();
    stripe.customers.get(sub.customer).card = 'refused';
    now = Date.parse('2027-01-18T13:00:30Z');
    await stripe.monthEnds(sub); await stripe.monthPaid(sub);
    now = Date.parse('2027-01-18T12:00:00Z') + LATE_MS;
    assert.equal(await jo.left(), 2);
    assert.deepEqual(await jo.post('stop').then(({ status, pay }) => [status, pay]), [200, undefined], 'stopped, it ends there and then');
    assert.equal(sub.status, 'canceled');
    await settled();
    assert.match(mails.at(-1).text, /^You have stopped\./, 'and is said to be stopped, not to have ended for want of a card');
    // their school asks for the receipts in the spring: they had gone with the plan (24 Dec 2026)
    const { pay, receipts } = await jo.plans(), page = await jo.post('card');
    assert.deepEqual([pay, receipts, page.go.includes(`/portal/${sub.customer}`)], [undefined, true, true], 'what they paid is theirs to see still, on Stripe\'s page');
    assert.equal(await jo.back('card=1'), '/you#paid=seen', 'and nothing is tried again by it');
  });

  it('says that the name they gave their reels is kept still, once the plan for it has ended, whatever they pay for since', async () => {
    const { jo, sub } = await member();
    await door.endings.set(jo.id, { name: 'Mill Lane Bikes', web: '', logo: null });
    assert.equal((await jo.plans()).ending, true, 'a plan without it, and one kept from before');
    stripe.customers.get(sub.customer).card = 'refused';
    now = Date.parse('2027-01-18T13:00:30Z');
    await stripe.monthEnds(sub); await stripe.monthPaid(sub);
    now = Date.parse('2027-01-18T12:00:00Z') + LATE_MS;
    await jo.post('stop');
    const { pay, ending } = await jo.plans();
    assert.deepEqual([pay, ending], [undefined, true], 'nothing paid for');
    await door.endings.forget(jo.id);
    assert.equal((await jo.plans()).ending, undefined);
  });
  it('says by email what it took, when a card did not pay, and that a plan ended for want of it, each once', async () => {
    const { jo, sub } = await member(), customer = stripe.customers.get(sub.customer);
    assert.deepEqual(sentTo(jo), ['Thank you. You paid £1']);
    assert.match(mails.at(-1).text, /The next £1 is on 18\u00a0January\./);
    assert.match(mails.at(-1).text, /Reply to this email by 1\u00a0January and you get your £1 back/);
    now = Date.parse('2027-01-18T13:00:30Z');
    await stripe.monthEnds(sub); await stripe.monthPaid(sub); await settled();
    assert.deepEqual(sentTo(jo).slice(1), ['Thank you. You paid £1'], 'the next month, as it is paid and not as it begins');
    assert.doesNotMatch(mails.at(-1).text, /Changed your mind/);
    customer.card = 'refused';
    now = Date.parse('2027-02-18T13:00:30Z');
    await stripe.monthEnds(sub); await stripe.monthPaid(sub); await stripe.tell('customer.subscription.updated', sub); await settled();
    assert.deepEqual(sentTo(jo).slice(2), ['Your card did not pay']);
    assert.match(mails.at(-1).text, /We could not take £1 for Small from your card ending 0002\..*\n\nChange card:\nhttps:\/\/reels\.example\/you\?mail=money\n/s);
    assert.match(mails.at(-1).text, /You can still make \d+ new reels? until midday on 25\u00a0February, unless you stop\./);
    assert.match(paySays((await jo.plans()).pay, { now }), /until midday on 25 February, unless you stop\.$/, 'and their account says the same');
    Object.assign(sub, { status: 'canceled', ended_at: now / 1000, cancellation_details: { reason: null } });   // whatever Stripe says of why, but that they asked
    await stripe.tell('customer.subscription.deleted', sub); await settled();
    assert.deepEqual(sentTo(jo).slice(3), ['Your plan has ended']);
    assert.match(mails.at(-1).text, /You have 2 free reels every month\./);
  });

  // the law's own rule: before the last payment of each six months, which is the sixth (Digital Markets, Competition and Consumers Act 2024, section 258)
  it('reminds whoever pays before every sixth payment, once, in the two weeks before it, whoever comes by', async () => {
    const { jo, sub } = await member(), visit = async (day) => { now = Date.parse(day); await fetch(`${local}/how`); await settled(); }, monthly = async (day) => { now = Date.parse(day); await stripe.monthEnds(sub); await stripe.monthPaid(sub); await settled(); };
    const reminders = () => mails.filter(({ subject }) => /^A reminder/.test(subject)).map(({ to, subject }) => `${to === jo.email} ${subject}`);
    for (let month = 1; month <= 5; month++) { await visit(`2027-0${month}-10T12:00:00Z`); await monthly(`2027-0${month}-18T13:00:30Z`); }
    await visit('2027-06-04T11:00:00Z');
    assert.deepEqual(reminders(), [], 'the first five go by, and it is more than two weeks to the sixth');
    await visit('2027-06-05T12:00:00Z');
    assert.deepEqual(reminders(), ['true A reminder: £1 on 18 June, unless you stop']);
    assert.match(mails.at(-1).text, /^A reminder: £1 on 18\u00a0June\.\n\nYour plan, Small, goes on\. We take £1 on 18\u00a0June, unless you stop first\. It is the same as last time\.\n\nThen it is £1 a month until you stop\. The next is on 18\u00a0July\./);
    for (const day of ['2027-06-06T12:00:00Z', '2027-06-17T12:00:00Z']) await visit(day);
    for (let month = 6; month <= 11; month++) await monthly(`2027-${String(month).padStart(2, '0')}-18T13:00:30Z`);
    assert.equal(reminders().length, 1, 'once, whatever Stripe says since');
    await visit('2027-12-14T12:00:00Z');
    assert.deepEqual(reminders().slice(1), ['true A reminder: £1 on 18 December, unless you stop'], 'and before the twelfth');
    assert.match(logged.join('\n'), /till: a reminder went/, 'though nobody came by till the last days, which is kept in the log');
    assert.doesNotMatch(logged.join('\n'), /@/);
  });

  it('counts the six from the last press of Pay, and reminds nobody who has stopped, or whose card has not paid', () => {
    const pressed = [{ at: Date.parse('2027-01-31T10:00:00Z'), plan: 'small', amount: 100 }], day = 86_400_000;
    const pay = (until, more = {}) => ({ state: 'on', pressed, from: 0, until: Date.parse(until), ...more }), due = (one, before) => remindDue(one, one.until - before * day);
    assert.deepEqual(['2027-02-28T10:00:00Z', '2027-06-30T10:00:00Z', '2027-07-31T10:00:00Z', '2027-08-31T10:00:00Z'].map((until) => due(pay(until), 7)), [false, false, true, true], 'the sixth, or, where that one was missed, the next there is');
    const sixth = pay('2027-07-31T10:00:00Z');
    assert.deepEqual([15, 14, 5, 0].map((before) => due(sixth, before)), [false, true, true, false]);
    assert.deepEqual(['ends', 'late', 'over'].map((state) => due({ ...sixth, state }, 7)), [false, false, false]);
    assert.equal(due({ ...sixth, pressed: [...pressed, { at: Date.parse('2027-03-31T10:00:00Z'), plan: 'big', amount: 300 }] }, 7), false, 'a dearer plan was told all of it anew');
    const reminded = Date.parse('2027-07-31T10:00:00Z');
    assert.deepEqual(['2027-07-31T10:00:00Z', '2027-12-31T10:00:00Z', '2028-01-31T10:00:00Z'].map((until) => due(pay(until, { reminded }), 7)), [false, false, true]);
    assert.equal(remindDue(null, now), false);
    assert.deepEqual(['2027-02-28T10:00:00Z', '2027-07-31T10:00:00Z', '2027-12-31T10:00:00Z'].map((until) => new Date(paymentAfter(pay(until))).toISOString().slice(0, 10)), ['2027-03-31', '2027-08-31', '2028-01-31'], 'on the day Stripe keeps to, though the month between was a short one');
  });

  // where, when they press Pay, the day the next month is paid, and the last to ask for it all back
  const ENDS = [
    ['America/Los_Angeles', '2027-01-31T01:30:00Z', '27 February', '13 February'],   // half past five in the evening of the 30th: the page said 28 February, then 27, and the email 28
    ['Europe/London', '2027-03-27T23:45:00Z', '28 April', '11 April'],   // the night the clocks go on
    ['Europe/London', '2027-10-30T23:15:00Z', '30 November', '13 November'],   // and the night they go back: a quarter past midnight on the 31st
    ['America/New_York', '2028-02-29T02:00:00Z', '28 March', '13 March'],
    ['Pacific/Kiritimati', '2027-06-15T11:00:00Z', '16 July', '30 June'],
    ['Pacific/Pago_Pago', '2027-06-15T10:30:00Z', '14 July', '28 June'],
    ['Asia/Kolkata', '2026-12-31T19:00:00Z', '1 February', '15 January'],
    ['Europe/London', '2027-05-05T12:00:00Z', '5 June', '19 May']
  ];
  for (const [zone, at, next, back] of ENDS) {
    it(`names one day for the next payment, and one to change their mind by, on every page and in every email: ${zone}, ${at}`, async () => {
      now = Date.parse(at);
      const jo = await person('GB', undefined, zone), quiet = (words) => words.replaceAll('\u00a0', ' '), last = () => quiet(mails.at(-1).text);
      const { days, lines } = payingSays({ name: 'Small', reels: 3, price: '£1' }, null, { now, zone }), before = quiet(lines.join(' '));
      assert.deepEqual(days.map((day) => day.on), ['Today', next], 'before they pay');
      const sub = await stripe.pay(sessionOf((await jo.small()).go));
      now += 90_000;   // Stripe's message, the email and the page each come a little after
      await settled();
      assert.equal(daySays(sub.items.data[0].current_period_end * 1000, zone), next, 'the moment Stripe takes it, where they are');
      // each as a page opened anywhere says it, with no zone of its own given: a phone taken abroad, or the family's computer
      const { pay } = await jo.plans();
      assert.equal(quiet(thanksSays(pay).next), `It is £1 a month for 3 fresh reels. Your 3 last until ${next}.`);
      assert.deepEqual(thanksSays(pay).days.map((day) => quiet(day.on)), ['Today', next], 'the same two leaves as before they paid');
      assert.equal(paySays(pay, { now }), `Small, £1 a month. 3 more on ${next}.`);
      assert.ok(last().includes(`The next £1 is on ${next}.`) && last().includes(`Reply to this email by ${back} and`), last());
      for (let i = 0; i < 3; i++) { assert.equal((await jo.make()).status, 200); await written(); }
      await settled();
      assert.ok(last().includes(`3 more come on ${next}.`), last());
      assert.equal(leftHere(await jo.get('/account').then((res) => res.json()), { now, zone: 'Asia/Tokyo' }).says.refilled, `3 more on ${next}`);
      const stopped = await jo.post('stop');
      await settled();
      const ends = sub.items.data[0].current_period_end * 1000, hour = hourSays(ends, zone);   // the page says the hour only where its own clock has the same: from another, with no place named, it would be hours out
      assert.equal(paySays(stopped.pay, { now }), `You have stopped. Nothing more will be taken. What you paid for lasts until ${hour === hourSays(ends) ? `${hour} on ` : ''}${next}. Want your £1 back? Email help@example.org by ${back}. Your plan then ends at once.`);
      assert.ok(before.includes(`Changed your mind? Email us by ${back} and you get your £1 back.`), before);
      assert.ok(last().includes(`${hour} on ${next}.`) && last().includes(`Reply to this email by ${back} and`), last());
    });
  }

  it('keeps the time zone of somebody who paid before it was kept, from the first page of theirs that says it, and says their days in it from then on', async () => {
    const jo = await person(), at = Date.parse('2027-01-31T01:30:00Z');
    now = at;
    const sub = await stripe.pay(sessionOf((await jo.small()).go));
    await settled();
    assert.match(mails.at(-1).text, /The next £1 is on 28\u00a0February\./, 'the day it is in the UK, with nothing to say where they are');
    const seen = (zone) => jo.get('/account/plans', { 'x-reel-zone': zone }).then((res) => res.json());
    assert.equal((await seen('Nowhere/At_All')).pay.zone, undefined);
    assert.equal(paySays((await seen('America/Los_Angeles')).pay, { now }), 'Small, £1 a month. 3 more on 27 February.');
    assert.equal((await seen('Asia/Tokyo')).pay.zone, 'America/Los_Angeles', 'and never another after it');
    now = Date.parse('2027-02-28T02:30:30Z');
    await stripe.monthEnds(sub); await stripe.monthPaid(sub); await settled();
    assert.match(mails.at(-1).text, /The next £1 is on 27\u00a0March\./);
  });

  it('says a dearer plan was paid for by what was taken for it, and what it costs from then on', async () => {
    const { jo } = await member();
    await jo.big(); await settled();
    assert.equal(sentTo(jo).length, 2);
    assert.match(mails.at(-1).subject, /^Thank you\. You paid £[\d.]+$/);
    assert.match(mails.at(-1).text, /^Thank you\. £[\d.]+ paid\.\n\nBig: \d+ new reels a month\.\n\nThe next £4 is on /);
  });

  // Two hunters, 24 Dec 2026: moving up after three weeks, "Email us in the first 14 days and you get it all back" was said over Pay, and it was never so again
  it('gives fourteen days from each press of Pay, moving up too, and what that payment was, said alike on the page and in each email', async () => {
    const DAY = 86_400_000, { jo, sub } = await member(), last = () => mails.at(-1).text.replaceAll('\u00a0', ' ');
    const back = async () => { const { pay } = await jo.plans(); return [pay.back, pay.refund && daySays(pay.refund, 'Europe/London')]; };
    assert.deepEqual(await back(), ['£1', '1 January']);
    now += 20 * DAY;
    assert.deepEqual(await back(), [undefined, undefined]);
    const { today, at } = await jo.sum();
    await jo.big({ sure: true, at }); await settled();
    const day = daySays(now + MIND_MS, 'Europe/London');
    assert.equal(stripe.charges.at(-1).amount, Math.round(Number(today.slice(1)) * 100));
    assert.deepEqual(await back(), [today, day]);
    assert.ok(last().includes(`Changed your mind? Reply to this email by ${day} and you get your ${today} back. Your plan then ends at once.`), last());
    const { pay } = await jo.post('stop'); await settled();
    assert.match(paySays(pay, { now }), new RegExp(`Want your ${today} back\\? Email help@example\\.org by ${day}\\. Your plan then ends at once\\.$`));
    assert.ok(last().includes(`Want your ${today} back? Reply to this email by ${day} and you get it. Your plan then ends at once.`), last());
    assert.deepEqual((await jo.account()).pay.pressed.map(({ amount }) => amount), stripe.charges.map(({ amount }) => amount), 'and kept so');
    // all of the day that is said, and not only until the hour they paid at (25 Dec 2026)
    now += 14 * DAY + 60_000;
    assert.deepEqual(await back(), [today, day]);
    now = Date.parse('2027-01-21T23:59:00Z');
    assert.deepEqual(await back(), [today, day]);
    now += 60_000;
    assert.deepEqual(await back(), [undefined, undefined]);
    // a month that comes round by itself was pressed for by nobody
    await stripe.monthEnds(sub);
  });

  it('gives back both payments of somebody who moves up within the first days, and then the second alone', async () => {
    const DAY = 86_400_000, { jo } = await member(), first = now;
    now += 10 * DAY;
    const { today, at } = await jo.sum();
    await jo.big({ sure: true, at }); await settled();
    const pence = Math.round(Number(today.slice(1)) * 100), both = `£${((100 + pence) / 100).toFixed(2)}`, second = now;
    const [by, sooner] = [second, first].map((at) => daySays(at + MIND_MS, 'Europe/London'));
    assert.ok(mails.at(-1).text.replaceAll('\u00a0', ' ').includes(`by ${by} and you get your ${today} back, and by ${sooner} the £1 you paid before too. Your plan then ends at once.`), mails.at(-1).text);
    let { pay } = await jo.plans();
    assert.deepEqual([pay.back, pay.refund - first < 15 * DAY], [both, true]);
    now = first + 15 * DAY;
    ({ pay } = await jo.plans());
    assert.deepEqual([pay.back, Math.abs(pay.refund - second - 14 * DAY) < DAY], [today, true]);
  });

  it('counts from the first payment for somebody kept from before each was, and never from a month that came round by itself', () => {
    const DAY = 86_400_000, at = Date.parse('2027-01-01T00:00:00Z'), of = (plan, start, paid) => ({ id: 'sub_1', status: 'active', customer: 'cus_1', currency: 'gbp', metadata: { plan, name: plan, reels: '3' }, latest_invoice: { status: 'paid', amount_paid: paid }, items: { data: [{ price: { unit_amount: 100 }, current_period_start: start / 1000, current_period_end: (start + 31 * DAY) / 1000 }] } });
    const { pressed, ...old } = payOf(of('small', at, 100)), again = payOf(of('small', at + 31 * DAY, 100), old), moved = payOf(of('big', at + 40 * DAY, 250), again);
    assert.deepEqual([pressed, again.pressed, moved.pressed], [[{ at, plan: 'small', amount: 100 }], [{ at, plan: 'small', amount: 100 }], [{ at, plan: 'small', amount: 100 }, { at: at + 40 * DAY, plan: 'big', amount: 250 }]]);
  });

  // 24 Dec 2026: the emails for plans bought after about 95 had gone in a day were never sent
  it('says by email that somebody paid the day after, where the day had no emails left', async () => {
    while (await door.budget.take('money'));
    const { jo } = await member();
    assert.deepEqual(sentTo(jo), []);
    now += 86_400_000;
    await jo.plans();   // anybody's visit
    await settled(); await settled();
    assert.deepEqual(sentTo(jo), ['Thank you. You paid £1']);
    assert.match(mails.at(-1).text, /The next £1 is on 18\u00a0January\./);
    now += 86_400_000;
    await jo.plans(); await settled();
    assert.equal(sentTo(jo).length, 1);
  });

  // Closing is how many people cancel: they were told nothing by email, nor that they could have their money back (24 Dec 2026)
  it('is ended as its account is closed, which says so by email and on the page, with until when the money can be had back', async () => {
    const { jo, sub } = await member();
    const page = () => fetch(`${local}/account/close`, { method: 'POST', headers: { origin: BASE, cookie: door.sessions.cookie(jo.id, 0).split(';')[0] } }).then((res) => res.json());
    const { ended } = await page();
    await settled();
    assert.equal(sub.status, 'canceled');
    assert.deepEqual(closedSays(ended, now), { said: 'Nothing more will be taken. Your email address and the list of your reels are deleted.', back: 'Want your £1 back? Email help@example.org by 1 January.' });
    assert.deepEqual(sentTo(jo), ['Thank you. You paid £1', 'Your account is deleted'], 'and not twice, though Stripe says so too');
    assert.match(mails.at(-1).text, /Nothing more will be taken\.\n\nWant your £1 back\? Reply to this email by 1\u00a0January and you get it\./);
    assert.doesNotMatch(JSON.stringify([...db.docs]), new RegExp(jo.email), 'and the address is nowhere');
    const free = await person();
    await free.close(); await settled();
    assert.deepEqual(sentTo(free), [], 'nothing to somebody who never paid');
    const { jo: old } = await member();
    now += 20 * 86_400_000;
    await old.close(); await settled();
    assert.doesNotMatch(mails.at(-1).text, / back\?/, 'nor of money that cannot be');
  });

  it('says before Pay when nobody can have a new reel made just now', async () => {
    const jo = await person(), none = async () => (await jo.plans()).none;
    assert.equal(await none(), undefined);
    door.paused = () => true;
    assert.equal(await none(), 'paused');
    door.paused = () => false;
    // and by the day's number of reels, which its door had never been asked about: sold ten more on a day with none left, and told so once paid (24 Dec 2026)
    door.tries.perDay = 1;
    assert.equal(await none(), undefined, 'one left');
    door.tries.count('somebody');
    assert.equal(await none(), 'stop');
    door.tries.perDay = 0;
    assert.equal(await none(), 'paused', 'no midnight changes what the owner has stopped');
    door.tries.perDay = 1000;
    assert.equal(await none(), undefined);
    money.stop = 5;
    assert.equal(await none(), 'stop');
    // on the clock in front of them, as the box says it: New York was told "from midnight", five hours after they could (24 Dec 2026)
    const at = (now, zone) => noneSays('stop', { now: Date.parse(now), zone }).replace('All of today\'s new reels are made. ', '');
    assert.equal(at('2026-12-24T16:00:00Z', 'Europe/London'), 'You can make yours from midnight.');
    assert.equal(at('2026-07-24T16:00:00Z', 'Europe/London'), 'You can make yours from 1 am tomorrow.');
    assert.equal(at('2026-12-24T16:00:00Z', 'America/New_York'), 'You can make yours from 7 pm.');
    assert.equal(at('2026-12-24T16:00:00Z', 'Australia/Sydney'), 'You can make yours from 11 am.');
    assert.match(noneSays('paused'), /^Sorry, no new reels can be made just now\./);
    assert.equal(noneSays(undefined), '');
    assert.equal(await money.hold(HOLD.question).then(({ refused }) => refused), 'stop', 'as the door would');
  });

  it('is stopped in one press, keeps the month paid for, says so by email, and can be taken back', async () => {
    const { jo, sub } = await member();
    const { pay } = await jo.post('stop');
    assert.deepEqual([pay.state, pay.left, sub.cancel_at_period_end], ['ends', 3, true]);
    await settled();
    assert.deepEqual(sentTo(jo), ['Thank you. You paid £1', 'You have stopped paying'], 'each once, though Stripe says so too');
    assert.match(mails.at(-1).text, /Nothing more will be taken\.\n\nYou keep what you paid for until midday on 18\u00a0January\. Then you have 2 free reels every month\./);
    assert.equal((await jo.post('keep')).pay.state, 'on');
    assert.equal(sub.cancel_at_period_end, false);
    await settled();
    assert.deepEqual(sentTo(jo).slice(2), ['You have started paying again'], 'once, though Stripe says so too: the last they had said that nothing more is taken');
    assert.match(mails.at(-1).text, /^You have started again\.\n\nNothing is taken today\. The next £1 is on 18\u00a0January, for 3 more reels\.\n/);
    await jo.post('stop');
    now = Date.parse('2027-01-18T12:00:01Z');
    await stripe.monthEnds(sub);
    assert.equal(await jo.left(), 2, 'a free account\'s, for this month');
    const after = await jo.plans();
    assert.deepEqual([after.pay, after.plans.length], [undefined, 2], 'and both plans are there to have again');
    const again = await jo.small();
    assert.equal(stripe.sessions.get(sessionOf(again.go)).customer, sub.customer, 'as the same customer');
    await stripe.pay(sessionOf(again.go));
    await settled();
    assert.equal(await jo.left(), 3);
  });

  // Stripe has a month begin an hour before it asks the card. Stopped in that hour, they were told that nothing more is taken, and it was (25 Dec 2026)
  describe('in the hour after a month begins, before its bill is paid', () => {
    const hour = async () => {
      const one = await member();
      now = Date.parse('2027-01-18T12:30:00Z');
      await stripe.monthEnds(one.sub);
      return one;
    };
    /** The hour is up: how many payments there have been, in all. */
    const later = async (sub) => { now += 3_600_000; await stripe.monthPaid(sub); await settled(); return stripe.charges.length; };

    it('is stopped there and then, and nothing more is taken, as it says', async () => {
      const { jo, sub } = await hour();
      assert.equal((await jo.post('stop')).pay, undefined);
      assert.equal(sub.status, 'canceled');
      assert.equal(await later(sub), 1, 'only what they paid as they began');
      assert.equal(sentTo(jo).at(-1), 'You have stopped paying');
      assert.match(mails.at(-1).text, /Nothing more will be taken\.\n\nYou have 2 free reels every month\./);
      assert.equal(await jo.left(), 2);
    });

    it('keeps the month, stopped, where it was paid in the same moment', async () => {
      const { jo, sub } = await hour();
      let paid = null;
      stripe.fail = ({ what }) => { if (what === 'GET invoices') paid ??= stripe.monthPaid(sub); return null; };
      const { pay } = await jo.post('stop');
      stripe.fail = () => null;
      await paid;
      await settled();
      assert.deepEqual([pay.state, pay.left, sub.cancel_at_period_end, stripe.charges.length], ['ends', 3, true, 2]);
      assert.match(mails.findLast((mail) => mail.subject === 'You have stopped paying').text, /You keep what you paid for until midday on 18\u00a0February\./);
    });

    it('leaves the month they paid for to whoever stops while their bank is asked about a dearer plan, whose bill is unpaid too', async () => {
      const { jo, sub } = await member();
      stripe.customers.get(sub.customer).card = 'asks';
      assert.ok((await jo.big({ sure: true, at: (await jo.sum()).at })).bank);
      const { pay } = await jo.post('stop');
      assert.deepEqual([pay.state, pay.left, sub.status, sub.cancel_at_period_end, stripe.charges.length], ['ends', 3, 'active', true, 1]);
    });

    it('is stopped as the card is about to be asked, the hour being up', async () => {
      const { jo, sub } = await hour();
      stripe.invoices.get(sub.latest_invoice).status = 'open';
      assert.equal((await jo.post('stop')).pay, undefined);
      assert.deepEqual([sub.status, await later(sub)], ['canceled', 1]);
    });

    it('never says it has stopped while Stripe has not let go of the bill, and is stopped by the next press', async () => {
      const slow = { status: 429, body: { error: { type: 'invalid_request_error', code: 'rate_limit', message: 'Too many requests' } } };
      for (const [step, answer] of [['POST invoices/:id/finalize', slow], ['POST invoices/:id/finalize', 'down'], ['POST invoices/:id/void', slow], ['POST invoices/:id/void', 'down'], ['DELETE subscriptions/:id', 'down']]) {
        const { jo, sub } = await hour(), before = stripe.charges.length;
        stripe.fail = ({ what }) => (what === step ? answer : null);
        assert.deepEqual(await jo.post('stop'), { status: 503, error: TILL_SAYS.lost }, step);
        assert.equal(await jo.close(), 503, `${step}: nor is the account deleted`);
        stripe.fail = () => null;
        assert.equal((await jo.post('stop')).pay, undefined, step);
        assert.equal(sub.status, 'canceled', step);
        assert.equal(await later(sub), before, step);
      }
    });

    it('keeps it too where the card pays as its bill is being let go of', async () => {
      const { jo, sub } = await hour();
      let paid = null;
      stripe.fail = ({ what }) => { if (what !== 'POST invoices/:id/void') return null; paid ??= stripe.monthPaid(sub); return { status: 400, body: { error: { type: 'invalid_request_error', message: 'This invoice is paid.' } } }; };
      const { pay } = await jo.post('stop');
      stripe.fail = () => null;
      await paid;
      await settled();
      assert.deepEqual([pay.state, sub.status, sub.cancel_at_period_end, stripe.charges.length], ['ends', 'active', true, 2]);
    });

    /** Somebody whose card is being asked in this very moment: Stripe lets go of no such bill. */
    const asked = async () => {
      const one = await hour();
      stripe.invoices.get(one.sub.latest_invoice).status = 'open';
      stripe.fail = ({ what }) => (what === 'POST invoices/:id/void' ? { status: 400, body: { error: { type: 'invalid_request_error', message: 'This invoice has a payment under way.' } } } : null);
      return one;
    };
    it('never says it has stopped while the card is being asked, and takes no other month whatever that card answers', async () => {
      const { jo, sub } = await asked(), about = mails.length;
      assert.deepEqual([await jo.post('stop'), await jo.close()], [{ status: 409, error: TILL_SAYS.lost }, 503]);
      await settled();
      assert.deepEqual([sub.status, sub.cancel_at_period_end, (await jo.plans()).pay.state, mails.length], ['active', true, 'on', about], 'nor by its email, or on the page');
      stripe.fail = () => null;
      assert.equal(await later(sub), 2, 'it paid');
      assert.deepEqual([(await jo.post('stop')).pay.state, sub.status], ['ends', 'active'], 'and they have the month they paid for');
      assert.match(mails.slice(about).findLast((mail) => mail.subject === 'You have stopped paying').text, /You keep what you paid for until midday on 18\u00a0February\./);

      const refused = await asked();
      assert.equal((await refused.jo.post('stop')).status, 409);
      stripe.fail = () => null;
      stripe.customers.get(refused.sub.customer).card = 'refused';
      const before = stripe.charges.length;
      await later(refused.sub);
      assert.deepEqual([refused.sub.status, stripe.invoices.get(refused.sub.latest_invoice).status, stripe.charges.length], ['canceled', 'void', before], 'refused, it is asked no more, with no other press');
    });

    it('lets go of the month of whoever was set to end by other hands with it not paid, and leaves one to end on a later day', async () => {
      for (const [how, status, taken] of [[{ cancel_at_period_end: true }, 'canceled', 0], [{ cancel_at: Date.parse('2027-06-01T00:00:00Z') / 1000 }, 'active', 1]]) {
        const { sub } = await hour(), before = stripe.charges.length;
        await stripe.tell('customer.subscription.updated', Object.assign(sub, how));
        await settled();
        assert.deepEqual([sub.status, await later(sub) - before], [status, taken]);
        if (!taken) continue;
        // and its last month, months on, is paid for like the rest, with no word of having stopped or begun again
        sub.cancel_at = Date.parse('2027-03-10T00:00:00Z') / 1000;
        now = Date.parse('2027-02-18T12:30:00Z');
        const said = mails.length;
        await stripe.monthEnds(sub);
        await settled();
        assert.deepEqual([sub.status, await later(sub) - before, mails.slice(said).map(({ subject }) => subject)], ['active', 2, []]);
        // and where the card for that month is refused, however often Stripe says so, they are told, and have until then to put it right
        sub.cancel_at = Date.parse('2027-04-10T00:00:00Z') / 1000;
        now = Date.parse('2027-03-18T12:30:00Z');
        stripe.customers.get(sub.customer).card = 'refused';
        await stripe.monthEnds(sub);
        await later(sub);
        await stripe.tell('customer.subscription.updated', sub);
        await settled();
        assert.deepEqual([sub.status, mails.slice(said).map(({ subject }) => subject)], ['past_due', ['Your card did not pay']]);
      }
    });

    it('takes nothing for an account deleted then, or for a plan its seller ended', async () => {
      const gone = await hour();
      assert.equal(await gone.jo.close(), 200);
      assert.equal(await later(gone.sub), 1);
      const ended = await member();
      now = Date.parse('2027-02-18T14:00:00Z');
      await stripe.monthEnds(ended.sub);
      Object.assign(ended.sub, { status: 'canceled', ended_at: Math.floor(now / 1000) });
      await stripe.tell('customer.subscription.deleted', ended.sub);
      await settled();
      assert.equal(await later(ended.sub), 2);
    });

    it('moves nobody up until the hour is over, and says so, as they would pay for the old plan as well', async () => {
      const { jo, sub } = await hour(), at = Math.floor(now / 1000);
      assert.deepEqual(await jo.sum(), { status: 409, error: TILL_SAYS.soon });
      assert.deepEqual(await jo.big({ sure: true, at }), { status: 409, error: TILL_SAYS.soon });
      assert.equal(stripe.charges.length, 1);
      assert.equal(await later(sub), 2);
      const { today, at: then } = await jo.sum();
      assert.deepEqual([today, await jo.big({ sure: true, at: then })], ['£3', { status: 200, paid: true }]);
      assert.deepEqual(stripe.charges.map(({ amount }) => amount), [100, 100, 300]);
    });
  });

  // two copies of the service run at every release, and a class's teacher may pay while they press (24 Dec 2026)
  describe('with another copy of the service on the same database', () => {
    const on = (ms) => new Promise((done) => { setTimeout(done, ms); }), month = { most: 9, period: 'paid' };
    /** Another copy: its accounts, and its till, which asks Stripe by `fetch`. */
    const another = (ask = stripe.fetch) => {
      const accounts = new Accounts({ db, now: () => now });
      return { accounts, till: new Till({ settings: door.till.settings, db, accounts, baseUrl: BASE, post: door.till.post, stripe: createStripe({ key: 'sk_test_pretend', fetch: ask, wait: async () => {} }), now: () => now }) };
    };

    it('writes a payment down as it is heard of, once, however many reels are counted meanwhile', async () => {
      const jo = await person(), free = { most: 100, period: 'month' }, late = async (...given) => { const said = await stripe.fetch(...given); await on(12); return said; }, copies = [another(late), another(late)];
      const session = sessionOf((await jo.small()).go), tell = stripe.hook;
      stripe.hook = async () => 200;   // heard of below, by both at once
      const sub = await stripe.pay(session);
      await settled();
      for (const name of ['get', 'put']) { const does = db[name].bind(db); db[name] = async (...given) => { await on(1 + Math.random()); const said = await does(...given); await on(1 + Math.random()); return said; }; }
      let done = false, counted = 0;
      const pressing = Array.from({ length: 6 }, async (_, i) => { while (!done) { if (await copies[i % 2].accounts.take(jo.id, free)) counted++; await on(5); } });
      const heard = await Promise.allSettled(copies.map(({ till }) => till.apply(sub.id)));
      done = true;
      await Promise.all(pressing);
      stripe.hook = tell;
      assert.deepEqual(heard.map(({ status, reason }) => reason?.message ?? status), ['fulfilled', 'fulfilled']);
      const { pay, made } = await jo.account();
      assert.deepEqual([pay.state, pay.plan, pay.count, made.count], ['on', 'small', 0, counted]);
      await written();
      assert.deepEqual([sentTo(jo).filter((subject) => /Thank you/.test(subject)).length, stripe.charges.length], [1, 1]);
    });

    it('never puts an older answer of Stripe\'s over a newer one, and counts the reel made between', async () => {
      const { jo, sub } = await member(), quick = another();
      let asks = 0, letGo;
      const held = new Promise((done) => { letGo = done; }), slow = another(async (...given) => { const said = await stripe.fetch(...given); if (++asks === 2) await held; return said; });
      const older = slow.till.apply(sub.id);   // it has "on" from Stripe, and is held up on its way back
      while (asks < 2) await on(1);
      stripe.subs.get(sub.id).cancel_at_period_end = true;
      await quick.till.apply(sub.id);
      assert.equal(await quick.accounts.take(jo.id, month), true);
      letGo();
      assert.equal((await older).pay.state, 'ends', 'asked again, as a newer one is there');
      const { pay } = await jo.account();
      assert.deepEqual([pay.state, pay.count], ['ends', 1]);
    });
  });

  it('ends at once if its seller gives the money back in Stripe', async () => {
    const { jo, sub } = await member();
    now += 2 * DAY;
    Object.assign(sub, { status: 'canceled', ended_at: now / 1000 });
    await stripe.tell('customer.subscription.deleted', sub);
    assert.equal(await jo.left(), 2);
    assert.equal(await door.accounts.paid(await jo.account()), false);
    await settled();
    assert.deepEqual(sentTo(jo), ['Thank you. You paid £1', 'Your plan has ended']);
  });

  // stopped, and then given their money back: nothing came to say so, and their account had gone back to free without a word (25 Dec 2026)
  it('tells whoever had stopped once it is ended before its month was over, and nothing where the month ran out', async () => {
    const early = await member(), whole = await member();
    for (const { jo } of [early, whole]) { assert.equal((await jo.post('stop')).status, 200); await settled(); }
    now += 2 * DAY;
    Object.assign(early.sub, { status: 'canceled', ended_at: now / 1000, cancellation_details: { reason: 'cancellation_requested' } });
    await stripe.tell('customer.subscription.deleted', early.sub);
    now = Date.parse('2027-01-18T12:00:30Z');
    await stripe.monthEnds(whole.sub);
    await settled();
    assert.deepEqual([early, whole].map(({ jo }) => sentTo(jo).slice(1)), [['You have stopped paying', 'Your plan has ended'], ['You have stopped paying']]);
    assert.match(mails.at(-1).text, /If you asked for your money back, it goes to the card you paid with\./);
  });

  it('moves up to a dearer plan at once, less what is left of the month, and a card refused changes nothing', async () => {
    const { jo, sub } = await member();
    await jo.make(); await written();
    stripe.customers.get(sub.customer).card = 'refused';
    assert.deepEqual(await jo.big(), { status: 402, error: TILL_SAYS.refused, card: true });
    assert.deepEqual([await jo.left(), sub.metadata.plan, (await jo.account()).pay.tries], [2, 'small', 1]);
    assert.match((await jo.post('card', { change: true })).go, /\/portal\//);
    assert.equal(stripe.asked.at(-1).given.flow_data.type, 'payment_method_update', 'straight to a new card, as they pay for another');
    assert.match(stripe.asked.at(-1).given.flow_data.after_completion.redirect.return_url, /\/account\/plan\/back\?card=move&in=1$/);
    assert.equal(await jo.back('card=1'), '/you#paid=seen');
    // on their account, not a word said, they could think they had paid (25 Dec 2026)
    assert.deepEqual([await jo.back('card=move&in=1'), await jo.back('card=move')], ['/plans#paid=fresh', '/plans#paid=seen'], 'back to the step they left, their new card in or not');
    assert.equal(stripe.charges.length, 1, 'and nothing is taken by it');
    stripe.customers.get(sub.customer).card = 'pays';
    now += 15.5 * DAY;
    const both = await Promise.all([jo.big(), jo.big()]);
    assert.ok(both.every(({ status, paid }) => (status === 200 && paid) || status === 409), JSON.stringify(both));
    assert.deepEqual(stripe.charges.map(({ amount }) => amount), [100, 350], 'half a month of the £1 is taken off the £4, once');
    await settled();
    assert.equal(await jo.left(), 9);
    assert.equal(new Date((await jo.account()).pay.from).toISOString(), new Date(now).toISOString(), 'its month begins now');
    assert.equal((await jo.post('start', { plan: 'small', amount: 100, currency: 'gbp' })).status, 409, 'and never down: they stop it, and join the other');
  });

  // seen on Stripe's practice side, 24 Dec 2026, with a card whose bank asks: it was "Your bank said no to that card" at every press, for good
  it('lets a bank that asks its customer first ask them, on Stripe\'s own page, and moves them up once they say yes', async () => {
    const { jo, sub } = await member();
    const { at } = await jo.sum();
    stripe.customers.get(sub.customer).card = 'asks';
    const { status, bank, ...more } = await jo.big({ sure: true, at });
    assert.deepEqual([status, more], [200, {}]);
    assert.match(bank, /\/bill\/in_/);
    await settled();
    assert.deepEqual([stripe.charges.length, sub.metadata.plan, (await jo.account()).pay.plan, (await jo.account()).pay.state], [1, 'small', 'small', 'on'], 'nothing is taken, and nothing is theirs, until they say yes');
    assert.equal(sentTo(jo).length, 1, 'nor are they told of anything but the first plan');
    // pressed again, there is a new page, and the old one takes nothing
    now += 60_000;
    const again = await jo.big({ sure: true, at });
    assert.notEqual(again.bank, bank);
    assert.equal(stripe.yes(bank.split('/').at(-1)), false);
    assert.equal(stripe.yes(again.bank.split('/').at(-1)), true);
    await settled();
    const { pay } = await jo.account();
    assert.deepEqual([stripe.charges.map(({ amount }) => amount), pay.plan, pay.taken, pay.state, pay.asking], [[100, 300], 'big', 300, 'on', undefined], 'once, for what was shown');
    assert.equal(sentTo(jo).length, 2, 'and the bigger plan is told of');
  });

  it('takes nothing for a move left waiting on a bank, once they stop paying or close their account', async () => {
    for (const leave of [(jo) => jo.post('stop'), (jo) => jo.close()]) {
      const { jo, sub } = await member(), { at } = await jo.sum();
      stripe.customers.get(sub.customer).card = 'asks';
      const { bank } = await jo.big({ sure: true, at }), charged = stripe.charges.length;
      await leave(jo);
      assert.equal(stripe.yes(bank.split('/').at(-1)), false);
      assert.deepEqual([stripe.charges.length, sub.metadata.plan], [charged, 'small']);
    }
  });

  // told "Nothing more will be taken", and the late month's bill stayed open at Stripe, to be paid on its own page: tried on Stripe's practice side, 24 Dec 2026
  it('lets go of a late month\'s bill as its plan ends, however that is, so that nothing can be taken for it afterwards', async () => {
    const late = async () => {
      const { jo, sub } = await member();
      now = Date.parse(new Date((await jo.account()).pay.until).toISOString()) + 1000;
      stripe.customers.get(sub.customer).card = 'always';
      await stripe.monthEnds(sub); await stripe.monthPaid(sub); await settled();
      assert.equal((await jo.plans()).pay.state, 'late');
      return { jo, sub, bill: stripe.invoices.get(sub.latest_invoice), charged: stripe.charges.length };
    };
    const byItself = async (jo, sub) => { Object.assign(sub, { status: 'canceled', ended_at: Math.floor(now / 1000), cancellation_details: { reason: 'payment_failed' } }); await stripe.tell('customer.subscription.deleted', sub); };   // once Stripe has tried enough
    for (const leave of [(jo) => jo.post('stop'), (jo) => jo.close(), byItself]) {
      const { jo, sub, bill, charged } = await late();
      await leave(jo, sub);
      await settled();
      assert.deepEqual([bill.status, sub.status, stripe.yes(bill.id), stripe.charges.length], ['void', 'canceled', false, charged]);
    }
    // said yes to on another page in the moment before they pressed Stop, that month is theirs, to its end, and nothing after it
    const { jo, sub, bill, charged } = await late(), { hook } = stripe;
    stripe.hook = null;
    stripe.yes(bill.id);
    stripe.hook = hook;
    await jo.post('stop');
    const { pay } = await jo.plans();
    assert.deepEqual([pay.state, pay.until > now, sub.cancel_at_period_end, sub.status, stripe.charges.length], ['ends', true, true, 'active', charged + 1]);
  });

  it('names no card in an email where it is not sure which was tried, and keeps its numbers nowhere', async () => {
    const no = { status: 403, body: { error: { type: 'invalid_request_error', message: 'The provided key does not have the required permissions' } } };
    for (const [card, change] of [['always', (given) => (Object.values(given.expand ?? {}).includes('default_payment_method') ? no : null)], ['refused', () => null]]) {
      const { jo, sub } = await member();
      stripe.customers.get(sub.customer).card = card;
      now = Date.parse(new Date((await jo.account()).pay.until).toISOString()) + 1000;
      stripe.fail = ({ given }) => change(given);
      await stripe.monthEnds(sub); await stripe.monthPaid(sub); await settled();
      stripe.fail = () => null;
      assert.equal(/ from your card ending \d{4}/.test(mails.at(-1).text), card === 'refused', card);
      assert.match(mails.at(-1).text, /£1 for Small/);
      assert.doesNotMatch(JSON.stringify([...db.docs.values()].map(({ data }) => data)), /ending|"(?:0002|3184)"/);
    }
  });

  // seen on Stripe's practice side, 24 Dec 2026, with a card whose bank asks every time: Change card, and the same again each month, until the plan ended
  it('tells somebody whose bank asks every month so from the first, and leads them to where it can ask them', async () => {
    const { jo, sub } = await member();
    const month = async () => { now = Date.parse(new Date((await jo.account()).pay.until).toISOString()) + 1000; await stripe.monthEnds(sub); await stripe.monthPaid(sub); await settled(); };
    stripe.customers.get(sub.customer).card = 'always';
    await month();
    assert.deepEqual([(await jo.plans()).pay.state, (await jo.plans()).pay.asks], ['late', true]);
    assert.equal(sentTo(jo).at(-1), 'Your £1 for Pixel Reel has not gone through');
    assert.match(mails.at(-1).text, /Your bank wants to check it is you before we take £1 for Small from your card ending 3184\./, 'the very card, as its payment names it');
    now += 3 * 24 * 3600_000;
    assert.equal((await jo.plans()).pay.asks, true, 'and days later, as nothing else will do');
    const { go } = await jo.post('card'), taken = stripe.charges.length;
    assert.match(go, /\/bill\/in_/);
    stripe.yes(go.split('/').at(-1));
    await settled();
    assert.deepEqual([(await jo.plans()).pay.state, (await jo.plans()).pay.asks, stripe.charges.length, (await jo.account()).pay.asking], ['on', undefined, taken + 1, undefined]);
    // a card that is plainly refused is said to be, and a new one whose bank asks leads there
    stripe.customers.get(sub.customer).card = 'refused';
    await month();
    assert.equal((await jo.plans()).pay.asks, undefined);
    assert.equal(sentTo(jo).at(-1), 'Your card did not pay');
    assert.match((await jo.post('card')).go, /\/portal\//);
    assert.equal(await jo.back('card=1'), '/you#paid=card');
    stripe.customers.get(sub.customer).card = 'always';
    await jo.post('card');
    assert.equal(await jo.back('card=1'), '/you#paid=bank');
  });

  it('goes by what Stripe answers to a new card where why a month was not paid cannot be read', async () => {
    const { jo, sub } = await member();
    stripe.fail = ({ what }) => (what === 'GET invoices/:id' ? { status: 403, body: { error: { type: 'invalid_request_error', message: 'not allowed' } } } : null);
    try {
      now = Date.parse(new Date((await jo.account()).pay.until).toISOString()) + 1000;
      stripe.customers.get(sub.customer).card = 'always';
      await stripe.monthEnds(sub); await stripe.monthPaid(sub); await settled();
      assert.deepEqual([(await jo.plans()).pay.state, (await jo.plans()).pay.asks], ['late', undefined]);
      assert.match((await jo.post('card')).go, /\/portal\//, 'first to a new card');
      assert.equal(await jo.back('card=1'), '/you#paid=bank');
      assert.equal((await jo.plans()).pay.asks, true);
    } finally { stripe.fail = () => null; }
  });

  it('finds out from Stripe that they said yes to their bank, where its own message has not come', async () => {
    const { jo, sub } = await member();
    const { at } = await jo.sum();
    stripe.customers.get(sub.customer).card = 'asks';
    const { bank } = await jo.big({ sure: true, at });
    const { hook } = stripe;
    stripe.hook = null;
    try {
      stripe.yes(bank.split('/').at(-1));
      now += 60_000;
      assert.equal((await jo.plans()).pay.name, 'Big', 'the page goes by the name (looked, site/js/till.js)');
    } finally { stripe.hook = hook; }
    // one never said yes to is asked about no more after a day
    const other = await member();
    stripe.customers.get(other.sub.customer).card = 'asks';
    await other.jo.big({ sure: true, at: (await other.jo.sum()).at });
    now += 25 * 3600_000;
    const asked = stripe.asked.length;
    assert.equal((await other.jo.plans()).pay.name, 'Small');
    assert.equal(stripe.asked.length, asked);
  });

  it('says what moving up takes today, and from which card, and takes just that, only once it is ticked', async () => {
    const { jo, sub } = await member();
    now += 15.5 * DAY;
    const { status, today, at, card } = await jo.sum();
    assert.deepEqual([status, today, card], [200, '£3.50', '4242']);
    // by themselves: a random id among the rest had the same four in it by chance, and failed this (24 Dec 2026)
    assert.doesNotMatch(JSON.stringify((await db.get(`accounts/${jo.id}`)).data), /\b4242\b/, 'and the card\'s numbers are kept nowhere');
    for (const not of [{}, { sure: 'yes' }, { at }]) assert.deepEqual(await jo.big(not), { status: 409, error: TILL_SAYS.sure });
    assert.equal((await jo.big({ sure: true })).error, TILL_SAYS.old, 'nor for a sum nobody was shown');
    assert.equal(stripe.charges.length, 1, 'nothing taken before the tick');
    now += 20 * 60_000;   // read for twenty minutes: what was shown is still what is taken
    assert.deepEqual(await jo.big({ sure: true, at }), { status: 200, paid: true });
    assert.deepEqual([stripe.charges.at(-1).amount, stripe.asked.findLast(({ given }) => given.add_invoice_items).given.add_invoice_items[0].price_data.unit_amount, sub.metadata.plan], [350, '-50', 'big']);
    // nothing dearer now, and nobody who pays for nothing: nothing to say, and nothing asked of Stripe
    await settled();
    const asked = stripe.asked.length;
    for (const who of [jo, await person()]) assert.deepEqual(await who.sum(), { status: 200, today: null, at: null, card: null });
    assert.equal(stripe.asked.length, asked);
  });

  it('takes one payment from two tabs, each with a sum of its own, and no more than either said', async () => {
    const { jo, sub } = await member(), first = await jo.sum();
    now += 5 * 60_000;
    const second = await jo.sum();
    assert.ok(second.at > first.at);
    const both = await Promise.all([first, second].map(({ at }) => jo.big({ sure: true, at })));
    assert.ok(both.every(({ status, paid, error }) => (status === 200 && paid) || (status === 409 && error)), JSON.stringify(both));
    await settled();
    assert.deepEqual([stripe.charges.length, sub.metadata.plan, (await jo.account()).pay.plan], [2, 'big', 'big']);
  });

  it('shows the sum afresh where it is out of date, says it where the card may not be looked at, and takes nothing where Stripe does not answer', async () => {
    const { jo } = await member(), { at } = await jo.sum();
    now += 31 * 60_000;
    assert.deepEqual(await jo.big({ sure: true, at }), { status: 409, error: TILL_SAYS.old, changed: true });
    for (const bad of [at - DAY, at + DAY, '1', 1.5]) assert.equal((await jo.big({ sure: true, at: bad })).error, TILL_SAYS.old);
    assert.equal(stripe.charges.length, 1);
    // a key that may not look at cards still has the sum
    const no = { status: 403, body: { error: { type: 'invalid_request_error', message: 'The provided key does not have the required permissions' } } };
    stripe.fail = ({ given }) => (Object.values(given.expand ?? {}).includes('default_payment_method') ? no : null);
    const half = await jo.sum();
    assert.deepEqual([half.today, half.card], ['£3', null]);
    stripe.fail = () => 'down';
    assert.equal((await jo.sum()).status, 503);
    stripe.fail = () => null;
    assert.deepEqual(await jo.big({ sure: true, at: half.at }), { status: 200, paid: true });
    assert.deepEqual([stripe.charges.length, stripe.charges.at(-1).amount], [2, 300], 'once, and what it said');
  });

  it('keeps for whoever pays a plan taken off sale, at the reels they bought or more', async () => {
    const { jo } = await member();
    door.till.settings = settingsOf({ PIXELREEL_PLANS: 'small: Small, 5, £2, $3, off; big: Big, 9, £4, $6' });
    assert.equal(await jo.left(), 5);
    door.till.settings = settingsOf({ PIXELREEL_PLANS: 'big: Big, 9, £4, $6' });
    assert.equal(await jo.left(), 3);
    assert.deepEqual((await (await person()).plans()).plans.map(({ id }) => id), ['big']);
    // every plan off sale: nothing for anybody new, and whoever pays can still stop
    door.till.settings = settingsOf({ PIXELREEL_PLANS: 'small: Small, 3, £1, $2, off' });
    assert.deepEqual(await (await person()).plans(), { signedIn: true, plans: [], seller: door.till.settings.seller });
    assert.equal(tillWords(door.page.till).freepromise, 'Free');
    assert.match(tillWords(door.page.till).payterms, /If you pay/);
    assert.equal((await jo.post('stop')).pay.state, 'ends');
  });

  it('stops what they pay as they close their account, and does not close it if it cannot', async () => {
    const { jo, sub } = await member();
    stripe.fail = () => 'down';
    assert.equal(await jo.close(), 503);
    assert.ok(await jo.account(), 'still theirs, still paid for');
    stripe.fail = () => null;
    assert.equal(await jo.close(), 200);
    assert.equal(sub.status, 'canceled');
    await settled();
    assert.equal(await jo.account(), null);
    const kept = (await db.get(`accounts/${jo.id}`)).data;
    assert.deepEqual([kept.pay, kept.buy, kept.email], [undefined, undefined, undefined], 'and nothing of it is kept');
    // one whose page to pay on was open: it is closed too
    const flo = await person(), { go } = await flo.small();
    await flo.close();
    await assert.rejects(stripe.pay(sessionOf(go)), /expired/);
  });

  it('ends a second plan paid for by the same account, and tells its owner, whatever way it came', async () => {
    const { jo, sub } = await member();
    // as if two pages had been open after all
    const other = await person(), page = await other.small(), session = stripe.sessions.get(sessionOf(page.go));
    session.given.subscription_data.metadata.account = jo.id;
    const second = await stripe.pay(session.id);
    await settled();
    assert.deepEqual([sub.status, second.status], ['active', 'canceled']);
    assert.equal((await jo.account()).pay.sub, sub.id);
    assert.equal(told.length, 1);
    assert.match(told[0][1], new RegExp(second.id));
  });

  it('leaves alone what Stripe has that is not this website\'s', async () => {
    const { jo } = await member(), page = await (await person()).small(), session = stripe.sessions.get(sessionOf(page.go));
    delete session.given.subscription_data;
    const sub = await stripe.pay(session.id);
    await settled();
    assert.equal(sub.status, 'active');
    assert.equal(await jo.left(), 3);
  });

  it('puts no key, no email and no card in the log', async () => {
    const { jo } = await member();
    await jo.post('stop');
    stripe.fail = () => 'down';
    await jo.post('keep');
    assert.ok(logged.some((line) => line.startsWith('till:')));
    for (const line of logged) assert.doesNotMatch(line, /sk_test|whsec|@example\.org/);
  });
});

describe('what an account paid for', () => {
  const sub = (over = {}) => ({ id: 'sub_1', status: 'active', customer: 'cus_1', currency: 'gbp', metadata: { plan: 'small', name: 'Small', reels: '3' }, items: { data: [{ price: { unit_amount: 100 }, current_period_start: START / 1000, current_period_end: START / 1000 + 100 }] }, latest_invoice: { status: 'paid' }, ...over });

  it('is as Stripe has it, and its count is the paid month\'s', () => {
    const first = payOf(sub());
    assert.deepEqual([first.state, first.from, first.until, first.count, first.reels], ['on', START, START + 100_000, 0, 3]);
    assert.equal(payOf(sub(), { ...first, count: 2 }).count, 2);
    // what was taken is not always the plan's price: the page thanks them for the money that went (four fresh readers, 23 Dec 2026)
    const taken = payOf(sub({ latest_invoice: { status: 'paid', amount_paid: 60 } }));
    assert.deepEqual([taken.amount, taken.taken, first.taken], [100, 60, undefined]);
    assert.equal(payOf(sub({ latest_invoice: { status: 'open', amount_paid: 0 } }), taken).taken, 60, 'kept while the next is waiting');
    assert.equal(payOf(sub({ cancel_at: 5 }), first).state, 'ends', 'stopped as Stripe\'s newer billing marks it too');
    assert.equal(payOf(sub({ status: 'past_due', latest_invoice: { status: 'open' } }), { ...first, count: 2 }).count, 2);
    assert.equal(payOf(sub({ id: 'sub_2' }), { ...first, count: 2 }).count, 0, 'another subscription is another count');
    assert.equal(payOf(sub({ status: 'incomplete', latest_invoice: { status: 'open' } })).until, null, 'never paid, so nothing');
  });
});

describe('the till\'s words', () => {
  const plan = { name: 'Small', reels: 3, price: '£1' }, at = Date.parse('2027-01-31T12:00:00Z'), when = { now: at, zone: 'UTC' };

  it('say all of it before Pay is pressed: what, how much, when again, and how to stop', () => {
    const { title, days, more, lines } = payingSays(plan, null, when);
    assert.equal(title, '3 new reels a month');
    assert.deepEqual(days, [{ on: 'Today', price: '£1', gets: '3 new reels' }, { on: '28 February', price: '£1', gets: '3 more' }], 'a leaf off the calendar for each of the first two');
    assert.deepEqual(more, ['You keep each month you pay for. Unused reels do not carry over.']);
    assert.deepEqual(lines, ['It goes on, at £1 a month, until you press Stop paying there.', 'Stop before 28\u00a0February and £1 is all you pay.', 'We email you a reminder every 6 months, 5 to 14 days before a payment.', 'Changed your mind? Email us by 14\u00a0February and you get your £1 back.'], 'in a card of their own, after "Stop any time in your account." (plansHtml)');
    // somebody who pays already: a new month from today, with what is left of theirs taken off, from the card they pay with
    const moving = payingSays({ name: 'Big', reels: 20, price: '£2' }, { price: '£1', reels: 3, state: 'on' }, when);
    assert.equal(moving.title, 'From 3 to 20 reels a month');
    assert.deepEqual(moving.days, [{ on: 'Today', price: '£2', gets: 'less what is left of your £1' }, { on: '28 February', price: '£2', gets: '20 more', was: '£1' }], 'the old price is crossed out: it is not taken as well');
    assert.equal(payingSays({ name: 'Big', reels: 20, price: '£2' }, { price: '£1', reels: 3, state: 'ends' }, when).days[1].was, undefined, 'one they have stopped was not going to be');
    assert.match(moving.lines[1], /^Stop before 28\u00a0February and what you pay today is all you pay for it\./);
    assert.equal(moving.lines.at(-1), 'Changed your mind? Email us by 14\u00a0February and you get what you pay today back. Your plan then ends at once.');
    assert.equal(payingSays({ name: 'Big', reels: 20, price: '£2' }, { price: '£1' }, { ...when, today: '£1.65' }).lines.at(-1), 'Changed your mind? Email us by 14\u00a0February and you get your £1.65 back. Your plan then ends at once.', 'from this payment, however long they have paid');
    // moving up within the first days: what they paid before comes back too, till its own day, as their account says (25 Dec 2026)
    assert.equal(payingSays({ name: 'Big', reels: 20, price: '£2' }, { price: '£1', refund: at + 4 * 86_400_000, back: '£1' }, { ...when, today: '£1.65' }).lines.at(-1), `Changed your mind? Email us by 14\u00a0February and you get your £1.65 back, and by ${daySays(at + 4 * 86_400_000, 'Europe/London').replace(' ', '\u00a0')} the £1 you paid before too. Your plan then ends at once.`);
    // moved up on the day they first paid: one day, said once
    assert.equal(payingSays({ name: 'Big', reels: 20, price: '£2' }, { price: '£1', refund: at + MIND_MS - 1000, back: '£1' }, { ...when, today: '£1.10' }).lines.at(-1), 'Changed your mind? Email us by 14\u00a0February and you get back your £1.10 and the £1 you paid before. Your plan then ends at once.');
    assert.deepEqual(payingSays({ name: 'Big', reels: 20, price: '£2' }, { price: '£1' }, { ...when, today: '£1.40' }).days[0], { on: 'Today', price: '£1.40', gets: '£2, less what is left of your £1' }, 'the sum itself, once it is known');
    assert.equal(daySays(monthOn(Date.parse('2026-12-18T12:00:00Z')), 'UTC'), '18 January');
    for (const [from, to] of [['2027-01-31T01:30:05.250Z', '2027-02-28T01:30:05.250Z'], ['2028-01-31T23:59:59.000Z', '2028-02-29T23:59:59.000Z'], ['2026-12-31T00:00:00.000Z', '2027-01-31T00:00:00.000Z']]) assert.equal(new Date(monthOn(Date.parse(from))).toISOString(), to, 'the very moment Stripe takes it');
    assert.equal(daySays(at, 'Nowhere/At_All'), daySays(at), 'a zone this browser has no name for is the visitor\'s own');
  });

  it('give fourteen days until the end of the last of them, where they paid', () => {
    const from = Date.parse('2027-01-05T10:13:00Z');
    for (const [zone, ends] of [['Europe/London', '2027-01-20T00:00:00Z'], ['Australia/Sydney', '2027-01-19T13:00:00Z'], ['Asia/Kolkata', '2027-01-19T18:30:00Z'], ['Nowhere/At_All', '2027-01-20T00:00:00Z'], [undefined, '2027-01-20T00:00:00Z']]) assert.equal(mindEnds(from, zone) + 1, Date.parse(ends), zone);
    assert.equal(mindEnds(Date.parse('2027-03-14T12:00:00Z'), 'Europe/London') + 1, Date.parse('2027-03-28T23:00:00Z'), 'a day an hour short, as the clocks go on');
  });

  it('say kindly how it stands', () => {
    const pay = { name: 'Small', price: '£1', reels: 3, until: at + DAY, left: 1 };
    assert.equal(paySays({ ...pay, state: 'on' }, when), 'Small, £1 a month. 3 more on 1 February.');
    assert.equal(paySays({ ...pay, state: 'ends' }, when), 'You have stopped. Nothing more will be taken. 1 reel left, until midday tomorrow.', 'with its hour, once that is near');
    assert.equal(paySays({ ...pay, state: 'ends', until: at + 4 * DAY }, when), 'You have stopped. Nothing more will be taken. 1 reel left, until midday on 4 February.');
    assert.equal(paySays({ ...pay, state: 'ends', refund: at + 2 * DAY, back: '£1', seller: 'help@example.org' }, when), 'You have stopped. Nothing more will be taken. 1 reel left, until midday tomorrow. Want your £1 back? Email help@example.org by 2 February. Your plan then ends at once.', 'said as they stop in the first days, not only as they pay');
    assert.equal(paySays({ ...pay, state: 'ends', left: 0 }, { ...when, headed: true }), 'Nothing more will be taken.', 'under the big words, which say that they have stopped and what is left');
    assert.equal(paySays({ ...pay, state: 'late', holds: at + 8 * DAY }, when), 'We could not take this month\'s £1. Change your card, or you go back to free. You can still make 1 new reel until midday on 8 February, unless you stop.');
    assert.equal(paySays({ ...pay, state: 'late' }, when), 'We could not take this month\'s £1. Change your card, or you go back to free. You can still make 1 new reel, unless you stop.', 'and never today\'s date where an older copy of the service says none');
    assert.equal(paySays({ ...pay, state: 'late', left: 0 }, when), 'We could not take this month\'s £1. Change your card, or you go back to free.');
    assert.equal(paySays({ ...pay, state: 'on', until: at - 1 }, when), 'Small, £1 a month. This month\'s payment is on its way.');
    assert.equal(paySays(null), '');
  });
});

describe('the pages, with the till off and on', () => {
  const off = { sitekey: 'k', ways: ['google'], signUp: true, free: { most: 2, period: 'month' } }, on = { ...off, till: { seller: { name: 'A Seller', email: 'help@example.org' }, from: ['£1', '$2'], plans: [{ id: 'small', name: 'Small', reels: 3, price: '£1', own: false }, { id: 'big', name: 'Big', reels: 9, price: '£4', own: true }] } };
  const page = (name, door) => sitePage(name, BASE, { door, values: { here: 'on' } });
  const PAGES = [...new Set(Object.values(SITE_PAGES))];

  it('has a page of plans only while it is on, each with its name, price, reels and what it gives, to choose', () => {
    assert.deepEqual([null, off, on].map((door) => [pagesAt(door)['/you'], pagesAt(door)['/plans']]), [[undefined, undefined], ['you', undefined], ['you', 'plans']]);
    assert.deepEqual([null, off, on].map((door) => sitemapXml(BASE, door).includes('/plans<')), [false, false, true]);
    assert.ok(!sitemapXml(BASE, on).includes('/you<') && !sitemapXml(BASE, on).includes('/yours<'), 'and somebody\'s account, and the reels on their device, are nobody\'s to find');
    assert.match(page('plans', on), /<meta name="description" content="It is free to try\. You only pay if you want more new reels: from £1 or \$2 a month\. Stop in one press\.">/, 'what somebody who looks up its price wants to know');
    const html = page('plans', on), seats = html.split('<li class="seat').slice(1).map((seat) => seat.split('</li>')[0]), cards = seats.filter((seat) => seat.includes(' data-plan="'));
    assert.deepEqual(cards.map((card) => [/data-plan="([^"]+)/, /data-price>([^<]+)/, /data-choose>Get (\d+)</].map((what) => what.exec(card)[1])), [['small', '£1', '3'], ['big', '£4', '9']]);
    assert.deepEqual(cards.map((card) => [card.includes('Ends with your logo. First in the queue.'), card.includes('Stop any time.')]), [[false, true], [true, false]], 'what the big one gives, on it alone, and one short line on each');
    // seen for five seconds as a line of the list, three of eight knew there was a free one, and one where to press for it (24 Dec 2026)
    assert.match(seats[0], /^ for-out" data-seat="cat"><p class="seat-many"><b>2<\/b> reels<\/p><p class="seat-price"><strong>Free<\/strong> every month<\/p><a class="btn btn-gold" href="\/#make">Start free<\/a><p class="seat-more">No card\.<\/p>$/, 'the free ones first, for somebody signed out');
    assert.deepEqual(seats.map((seat) => /data-seat="(\w+)"/.exec(seat)?.[1]), ['cat', 'cat', 'adult', 'child', undefined], 'each price is somebody\'s seat on the sofa');
    // none of 22 readings of the prices alone said what is sold: a reel plays over them, with its question, which is there before any script (a test of our own, 24 Dec 2026)
    assert.match(html, /<figure class="sofa-asks" hidden><canvas width="107" height="61" aria-hidden="true"><\/canvas><figcaption>Why does popcorn pop\?<\/figcaption><\/figure>/);
    assert.match(html, /<link rel="ahead" as="image" fetchpriority="high" href="[^"]*\/site\/art\/sofa\.png">\n<link rel="ahead" as="fetch" crossorigin fetchpriority="high" href="[^"]*\/site\/art\/wall-3\.films">\n<link rel="ahead"[\s\S]*<script type="module" src="[^"]*\/site\/js\/sofa\.js"><\/script>\n<script type="module" src="[^"]*\/site\/js\/main\.js">/, 'and everybody on it is asked for before the rest of the page is awake');
    // the numbers, the prices and the keys, and nothing about us: the money back, Stripe and who sells are said on the step before Pay, and in the terms (24 Dec 2026)
    const [pick, step] = html.split('id="plans-pick"')[1].split('id="till-pay"');
    assert.doesNotMatch(pick, /14 days|Stripe|who you buy|\bfilms?\b|<svg|<img/i);
    assert.match(step, /Stop any time in your account\./);
    assert.match(payingSays(on.till.plans[0]).lines.join(' '), /Changed your mind\? Email us by .+ and you get your £1\sback\./);
    assert.doesNotMatch(step, /Stripe|whole card/, 'nor of the card there: the page after it is Stripe\'s own, and says so');
    assert.doesNotMatch(html, /\{\{|undefined/);
    assert.match(page('you', on), /<span class="whole" data-plan-more><\/span><\/p>[\s\S]{0,120}<div class="you-ends"><a class="btn btn-gold you-offer" id="you-offer" href="\/plans">Get more reels<\/a>/);
    assert.doesNotMatch(page('you', on), /£|\$/, 'and no price written on it: what it costs comes with their own account');
    assert.match(html, /id="plans-now" data-seat="cat" hidden data-styled><p class="seat-many"><b data-plan-most>2<\/b> reels<\/p><p class="seat-price"><strong id="plans-now-price">Free<\/strong> <span id="plans-now-each">every month<\/span><\/p><p class="seat-have" id="plans-now-have">You have this now\./, 'what somebody signed in has already, one of the same seats, so not as well as it');
    assert.doesNotMatch(page('you', off), /href="\/plans"|\{\{|undefined/);
  });

  // fresh eyes 5, 23 Dec 2026: nothing a visitor signed out could press led to a price
  it('have the prices a press away, from the foot of every one and from the question of what it costs, its rows whole', () => {
    const foot = (html) => [.../<nav class="foot-nav"[^>]*>([\s\S]*?)<\/nav>/.exec(html)[1].matchAll(/<a href="([^"]+)"([^>]*)>(.+?)<\/a>/g)];
    for (const name of [...PAGES, 'you', 'plans']) {
      const links = foot(page(name, on));
      assert.ok(links.some(([, href, , words]) => href === '/plans' && words === 'Prices'), name);
      assert.equal(links.filter(([, , only]) => !only.includes('data-in-app')).length % 3, 0, name);
      if (!['you', 'plans'].includes(name)) assert.deepEqual(foot(page(name, off)), foot(page(name, null)), name);
    }
    // "Email us" alone did nothing at all where a computer has no mail program, and did not say where to write (25 Dec 2026)
    assert.ok(foot(page('how', on)).some(([, href, , words]) => href === 'mailto:hello@pixelreel.pro' && words.replaceAll('<wbr>', '') === 'hello@pixelreel.pro'));
    // under the longest name of them all, the second of the first row, so that no column is any wider for it: at the head of a row it had that name on two lines at 1024
    const at = foot(page('how', on)).filter(([, , only]) => !only.includes('data-in-app')).map(([, href]) => href);
    assert.deepEqual([at.indexOf('/how') % 3, at.indexOf('mailto:hello@pixelreel.pro') % 3], [1, 1]);
    // the menu called it "Your plan", where the page, the foot and every email say "Your account"
    assert.deepEqual([...new Set([...page('how', on).matchAll(/<a href="\/you">([^<]+)<\/a>/g)].map(([, words]) => words))], ['Your account']);
    assert.deepEqual(foot(page('plans', on)).filter(([, , more]) => more.includes('aria-current')).map(([, href]) => href), ['/plans']);
    assert.match(page('how', on), /<a href="\/plans">See the prices<\/a><\/p>/);
    assert.doesNotMatch(page('how', off), /\/plans/);
  });

  it('say whose name and address the seller is at the very end of the terms and nowhere else, and keep the terms out of search', () => {
    const who = 'Jo Example, 1 Quiet Lane', sold = { ...on, till: { ...on.till, who } }, stopped = { ...sold, till: { ...sold.till, from: null, plans: [] } };
    const robots = (door) => /<meta name="robots" content="([^"]+)"/.exec(sitePage('terms', BASE, { door, listed: true, values: { here: 'on' } }))[1];
    assert.deepEqual([null, off, sold].map(robots), ['index, follow', 'index, follow', 'noindex, nofollow']);
    assert.deepEqual([null, off, sold].map((door) => sitemapXml(BASE, door).includes('/terms<')), [true, true, false]);
    assert.doesNotMatch(robotsTxt(BASE, true), /terms/, 'nor is a robot kept from the page, or it would never read that');
    for (const door of [sold, stopped]) {
      const terms = page('terms', door);
      assert.match(terms, /These terms last changed on [^<]+<\/p>\n<h3 id="who">Who you buy from<\/h3>\n<p>You buy Pixel Reel from <span data-nosnippet>Jo Example, 1 Quiet Lane<\/span>\.<\/p>\s*<\/article>/);
      assert.equal(terms.split('Quiet Lane').length, 2, 'once, and never in what a link\'s preview is drawn from');
      assert.doesNotMatch(terms, /\[\[|\{#/);
    }
    assert.doesNotMatch(page('terms', on), /Who you buy from|id="who"/, 'and no word of it until it is set');
    const others = [...PAGES, 'you', 'plans'].filter((one) => one !== 'terms');
    for (const name of others) assert.doesNotMatch(page(name, sold), /Quiet Lane|Jo Example/, name);
    assert.deepEqual(others.filter((name) => page(name, sold).includes('<a href="/terms#who">Who you buy from</a>')), ['you', 'plans'], 'a quiet way there');
    assert.match(page('privacy', sold), /is run by one person in the UK \(<a href="\/terms#who">who that is<\/a>\)\. Write to/, 'and from who has what it keeps');
    assert.doesNotMatch(page('privacy', on), /terms#who/);
    const letters = createLetters({ baseUrl: BASE, seller: sold.till.seller, who: Boolean(who) });
    assert.match(letters.ended({ plan: 'Small', price: '£1' }).text, /Sold by A Seller\. Questions\? help@example\.org\nWho you buy from: \S+\/terms#who/);
  });

  // the shortlist's round, 24 Dec 2026: 5 visitors of 8 were put off by "Free to try" with Prices over it, and "3 free a month" alone
  // did the same, as they asked what came after it
  it('say how many reels are free and what more cost under the home page\'s box, with no card asked for, only while it is on', () => {
    const said = (door) => {
      const [list] = /(?<=<ul class="promises"[^>]*>)[\s\S]*?(?=<\/ul>)/.exec(page('home', door));
      return [...list.matchAll(/<li[^>]*><svg[\s\S]*?<\/svg><span>([\s\S]*?)<\/span><\/li>/g)].map(([, words]) => words.replace(/<[^>]+>/g, ''));
    };
    const least = { reels: 9, prices: { GB: '£3', US: '$5' } }, sold = { ...on, till: { ...on.till, least } };
    assert.deepEqual(said(sold), ['2 free a month, or 9 for £3 a month', 'No card or sign-up to start']);
    const drawn = (door) => /<ul class="promises"[^>]*>\s*<li>(<svg[\s\S]*?<\/svg>)/.exec(page('home', door))[1];
    assert.notEqual(drawn(sold), drawn(off), 'beside a present, as a pound coin looks as if it wants money, and is nobody\'s in New York');
    assert.match(page('home', sold), /2 free a month<span data-costs="\{&quot;GB&quot;:&quot;£3&quot;,&quot;US&quot;:&quot;\$5&quot;\}">, <span class="whole">or 9 for <span data-cost>£3<\/span> a month<\/span><\/span>/, 'the price in each country, for the page to say its reader\'s own (showCosts, place.js)');
    assert.deepEqual(said({ ...sold, free: { most: 1, period: 'day' } }), ['1 free a day, or 9 for £3 a month', 'No card or sign-up to start'], 'never as if both were for a day');
    assert.deepEqual(said({ ...sold, signUp: false }), ['2 free a month, or 9 for £3 a month', 'No sign-up'], 'where nobody signs up at all');
    // and Add to your phone, which said it was free and no more (24 Dec 2026)
    const phone = (door) => {
      const all = page('app', door).match(/No app shop,[^.<]*\./g);
      assert.ok(all.length >= 2 && all.every((one) => one === all[0]), 'what a search and a link shared say of it');
      return all[0];
    };
    assert.deepEqual([phone(sold), phone({ ...sold, signUp: false }), phone(off)], ['No app shop, and it is still free to try.', 'No app shop, no sign-up, and it is still free to try.', 'No app shop, and it is still free.']);
    // the terms' own reel counts their rules aloud, "There are six", and a plan that ends its reels with its payer's name had made a seventh (24 Dec 2026)
    const terms = page('terms', { ...sold, till: { ...sold.till, own: true } }), told = JSON.parse(readFileSync(new URL('../reels/site-terms-till/reel.json', import.meta.url), 'utf8')).scenes[0].say;
    // each has its picture too: one put in by a till without one would be the only square with none
    const squares = [...terms.slice(terms.indexOf('<main'), terms.indexOf('</main')).matchAll(/<li(?: id="pay")?>([\s\S]*?)<\/li>/g)].map(([, square]) => square), pictured = squares.filter((square) => /^<img class="rule-art" src="[^"]*\/site\/art\/terms-\w+\.png" width="107" height="61" alt="[^"]+"><h2>[^<]+<\/h2><p>/.test(square));
    assert.deepEqual([squares.length, pictured.length, told], [6, 6, 'These are the terms. There are six, and they are short.']);
    assert.match(terms, /only give a name and a logo that are yours to use\./);
    // off, or with no plan on sale, the three words it had
    for (const door of [off, { ...on, till: { ...on.till, from: null, plans: [] } }]) assert.equal(said(door)[2], 'Delete any time');
    assert.deepEqual(said(off), ['Free', 'No sign-up to start', 'Delete any time']);
    // what is told of a reel somebody was sent stays as it was: there it is their own first one
    assert.doesNotMatch(page('reel', sold), /data-costs/);
  });

  it('have no word of it while it is off', () => {
    for (const name of PAGES) for (const door of [null, off]) assert.doesNotMatch(page(name, door), /\bstripe\b|data-till|id="till|\{\{(?:free|pay)/i, name);
    assert.deepEqual([tillWords(null).freepromise, tillWords(null).payterms], ['Free', '']);
  });

  it('have a way to more, on the home page of somebody whose reels are all made, only while it is on', () => {
    assert.match(page('home', on), /<div class="used-now" hidden data-styled>\s*<p data-used data-quiet><\/p>\s*<a class="btn btn-gold btn-big used-more" href="\/plans">Get more now<\/a>\s*<a class="btn btn-paper btn-big used-reels" href="\/yours">See your reels<\/a>\s*<a class="btn btn-gold btn-big used-late" href="\/you" data-late-do><\/a>/);
    assert.doesNotMatch(page('home', off), /Get more now|See your reels/);
    // one or the other, never both
    assert.match(readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), /\n:root\[data-nomore\] \.used-more, :root:not\(\[data-nomore\]\) \.used-reels \{ display: none; \}/);
  });

  it('say on the page about adding it to a phone, as on every other, that it is free to try', () => {
    // it was "still free" there, beside prices on every other page (24 Dec 2026)
    assert.match(page('app', on), /No app shop, and it is still free to try\./);
    assert.match(page('app', off), /No app shop, and it is still free\./);
  });

  it('load nothing of Stripe\'s, on or off: a visitor goes to its page, and it never comes to theirs', () => {
    assert.equal(sitePolicy(null, on), sitePolicy(null, off));
    for (const name of PAGES) {
      const html = page(name, on);
      assert.doesNotMatch(html, /<(?:script|iframe|link)[^>]*stripe/i, name);
      assert.doesNotMatch(html, /<link[^>]* href="[^"]*till/, name);
    }
  });

  it('never say it is simply free while it is on, and say who is paid, how to stop and how to have it back', () => {
    for (const name of PAGES.filter((one) => one !== 'claude' && one !== 'credits' && one !== 'open')) {
      const words = page(name, on).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
      assert.doesNotMatch(words, /It is free\.|It's free(?! to try)|nothing to pay later|stays free|Free account/, name);
    }
    const terms = page('terms', on);
    for (const said of ['A Seller', 'in one press', '14 days']) assert.ok(terms.includes(said), said);
    // where to write for your money back can be pressed, and breaks after its @ at the biggest letters, not in the middle of a word
    assert.match(terms, /<a href="mailto:help@example\.org">help@<wbr>example\.org<\/a> within\s+14\s+days\s+of\s+pressing\s+Pay,\s+and\s+you\s+get\s+that\s+money\s+back/);
    // what is paid is the longest rule: in short pieces, each from its words in bold, and how to stop starts one of them
    const paid = /<h2>If you pay\.<\/h2>([\s\S]*?)<\/li>/.exec(terms)[1];
    assert.deepEqual([...paid.matchAll(/<p><strong>([^<]+)<\/strong>/g)].map(([, starts]) => starts), ['You pay by the month,', 'Stop any time,', 'We remind you', 'If you change your mind,', 'If something is wrong,', 'You pay']);
    assert.match(paid, /write to\s+<a href="mailto:hello@pixelreel\.pro">hello@<wbr>pixelreel\.pro<\/a>\. Nothing in these terms takes away rights you have by law\./);
    assert.equal(paid.match(/<p>/g).length, 6, 'nothing outside them');
    assert.match(terms, /14 days[\s\S]*<\/li><li class="strip-yours rules-ask"><h2>Questions\?<\/h2><p>Write to <a href="mailto:hello@pixelreel\.pro">/, 'and whom to write to comes after them');
    assert.match(privacyDoor(on).doorwho, /Stripe/);
    assert.match(privacyDoor(on).nobody, /If you press Pay: which plan, Stripe's number for that page, and your time zone, so our emails\s+name the right day\. If you pay: until when, what you paid and when, which payment we last reminded you of, and Stripe's numbers for you\./);
    assert.match(page('how', { ...on, till: { ...on.till, least: { reels: 3, prices: { GB: '£1', US: '$2' } } } }), /<span class="whole">Want more\?<\/span> <span class="whole">3 for <span data-cost>£1<\/span> a month\.<\/span>/, 'what it buys, and one country\'s price');
    assert.ok(page('home', on).includes('data-till'));
  });

  it('name one free number, the free account\'s own, wherever they name one, and the price of the cheapest plan', () => {
    assert.equal(offerSays({ most: 7, period: 'month' }), '7 free reels every month.');
    for (const name of PAGES) {
      const words = page(name, { ...on, free: { most: 7, period: 'month' } }).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
      for (const [said, many] of words.matchAll(/\b(\d+|one|two|three|four|five|ten) (?:free |new |more )*reels? (?:a|each|every|per) (?:day|week|month)/gi)) assert.equal(many, '7', `${name}: ${said}`);
      for (const [said] of words.matchAll(/[£$]\d+(?:\.\d+)?(?= (?:or \$[\d.]+ )?a month)/g)) assert.ok(on.till.from.includes(said), `${name}: ${said}`);
    }
  });

  it('play the copies of the reels that say it is free', () => {
    assert.equal(tillFile('/reels/pixel-reel/reel.json'), '/reels/pixel-reel-till/reel.json');
    assert.equal(tillFile('/reels/volcano/reel.json'), '/reels/volcano/reel.json');
    const read = (one) => JSON.parse(readFileSync(new URL(`../reels/${one}/reel.json`, import.meta.url), 'utf8'));
    for (const [name, copy] of [['site-terms', 'site-terms-till']]) {
      const changed = read(copy).scenes.filter((scene, i) => JSON.stringify(scene) !== JSON.stringify(read(name).scenes[i]));
      assert.ok(changed.length >= 1 && changed.length <= 3, `${name}: ${changed.length} scenes differ`);
      assert.doesNotMatch(JSON.stringify(read(copy)), /It's free(?! to try)|stays free/, copy);
    }
    // What is Pixel Reel? is no copy of the other: that one is for a service people reach through Claude alone ("To get one, just
    // ask Claude"), which a website with a box of its own is not (24 Dec 2026)
    const own = JSON.stringify(read('pixel-reel-till'));
    assert.doesNotMatch(own, /It's free(?! to try)|stays free|ask Claude|to Claude/, 'pixel-reel-till');
    assert.equal(read('pixel-reel-till').title, read('pixel-reel').title, 'the same question');
  });
});
