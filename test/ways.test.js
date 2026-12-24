// Signing in with a company (service/ways.mjs) and what that opens (Accounts.signInBy, service/accounts.mjs): with the companies
// played by stand-ins, as nothing here asks a real one.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import { AccountError, accountIdOf, Accounts, EMAIL_SAYS, emailOf, Sessions, wayIdOf } from '../service/accounts.mjs';
import { MemoryDb } from '../service/db.mjs';
import { createGoogle } from '../service/google.mjs';
import { COMPANIES, createFacebook, createMicrosoft, createPending, PENDING_COOKIE, tripCookie, WayError, wayFailed } from '../service/ways.mjs';

const SECRET = 'a secret for the tests, long enough', DAY = Date.UTC(2026, 11, 18, 12), BASE = 'https://reels.example';
const TENANT = '9188040d-6c67-4c5b-b112-36a304b66dad';
const said = (what) => `x.${Buffer.from(JSON.stringify(what)).toString('base64url')}.y`;
const held = (cookie) => ({ headers: { cookie: cookie.split(';')[0] } });

/** Each company's way in, as `answer(url, options)` has it answer: { way, sent, asked, back(query) }, gone to and not yet back. */
function gone(company, answer, { now = () => DAY, back = '/r/abc', news = false } = {}) {
  const asked = [], sessions = new Sessions({ secret: SECRET, now });
  const fetch = async (url, options = {}) => { asked.push({ url: new URL(url), body: options.body ?? null }); return answer(new URL(url), options); };
  const make = { google: createGoogle, facebook: createFacebook, microsoft: createMicrosoft }[company];
  const way = make({ appId: 'client', appSecret: 'secret', clientId: 'client', clientSecret: 'secret', baseUrl: BASE, sessions, fetch, now });
  const { location, cookie } = way.start(back, { news }), sent = new URL(location);
  return { way, sent, asked, cookie, sessions, finish: (query = {}, req = held(cookie)) => way.finish(req, new URLSearchParams({ state: sent.searchParams.get('state'), code: 'c', ...query })) };
}
/** Facebook, answering that somebody is `who`. */
const facebook = (who = { id: '77', email: 'jo@example.org' }) => (url) => Response.json(url.pathname.endsWith('/access_token') ? { access_token: 'token', token_type: 'bearer', expires_in: 5000 } : who);

describe('every company\'s way in', () => {
  const answers = { google: () => Response.json({}), facebook: facebook(), microsoft: () => Response.json({}) };

  it('goes to that company\'s own address over https, asks for the email address and nothing else, and comes back to its own page', () => {
    for (const [company, host] of [['google', 'accounts.google.com'], ['facebook', 'www.facebook.com'], ['microsoft', 'login.microsoftonline.com']]) {
      const { sent, cookie } = gone(company, answers[company]);
      assert.deepEqual([sent.protocol, sent.host], ['https:', host]);
      assert.equal(sent.searchParams.get('redirect_uri'), `${BASE}/account/${company}/back`);
      assert.equal(sent.searchParams.get('scope'), company === 'facebook' ? 'public_profile,email' : 'openid email');
      assert.ok(!String(sent).includes('secret'), 'the secret is never in an address the browser sees');
      assert.match(cookie, new RegExp(`^${tripCookie(company)}=.*HttpOnly.*Secure`));
    }
  });

  it('is finished only in the browser that began it, for ten minutes, and by the company it was begun with', async () => {
    for (const company of Object.keys(COMPANIES)) {
      let at = DAY;
      const trip = gone(company, answers[company], { now: () => at });
      for (const [why, tried] of [['another trip', trip.finish({ state: 'other' })], ['no cookie', trip.finish({}, { headers: {} })], ['a cookie not ours', trip.finish({}, { headers: { cookie: `${tripCookie(company)}=trip.${company}.a.b.c.9999999999999..x.y` } })]]) {
        await assert.rejects(tried, (err) => err instanceof WayError && err instanceof AccountError && err.message === wayFailed(company) && !err.cancelled, `${company}: ${why}`);
      }
      const other = company === 'google' ? 'facebook' : 'google', theirs = gone(other, answers[other]);
      await assert.rejects(trip.way.finish({ headers: { cookie: `${tripCookie(company)}=${theirs.cookie.split(';')[0].split('=').slice(1).join('=')}` } }, new URLSearchParams({ state: theirs.sent.searchParams.get('state'), code: 'c' })), WayError, `${company}: one begun with ${other}`);
      at += 10 * 60_000;
      await assert.rejects(trip.finish(), WayError, `${company}: ten minutes on`);
      assert.equal(trip.asked.length, 0, 'and the company is asked nothing');
    }
  });

  // 24 Dec 2026: one trip was kept for a browser, so the second tab to go there wrote over the first, whose coming back ended the second's too
  it('signs in from whichever tab comes back, each on the page it was left from, in any order', async () => {
    const at = DAY, sessions = new Sessions({ secret: SECRET, now: () => at }), way = createFacebook({ appId: 'client', appSecret: 'secret', baseUrl: BASE, sessions, fetch: async (url) => facebook()(new URL(url)), now: () => at });
    const NAME = tripCookie('facebook');
    for (const order of [[0, 1, 2], [2, 1, 0], [1, 2, 0]]) {
      let jar = '';
      const req = () => ({ headers: { cookie: jar } }), keep = (line) => { jar = /Max-Age=0;/.test(line) ? '' : line.split(';')[0]; };
      const go = (back) => { const { location, cookie } = way.start(back, { req: req() }); keep(cookie); return new URL(location).searchParams.get('state'); };
      const come = async (state, more = {}) => { const query = new URLSearchParams({ state, code: 'c', ...more }), before = req(); keep(way.done(before, query)); return way.finish(before, query); };
      const tabs = ['/plans', '/you', '/r/abc'], states = tabs.map(go);
      assert.ok(jar.length < 4096, 'as much as a browser keeps');
      for (const i of order) assert.equal((await come(states[i])).back, tabs[i], order.join(' '));
      assert.equal(jar, '', 'and nothing of them is left');
      await assert.rejects(come(states[0]), WayError, 'nor does one work twice');
      // called off in one tab, the other goes on
      const [one, two] = ['/plans', '/you'].map(go);
      await assert.rejects(come(one, { code: '', error: 'access_denied' }), (err) => err.cancelled && err.back === '/plans');
      assert.equal((await come(two)).back, '/you');
      // and gone to over and over, never more than a few, the newest of them
      const many = Array.from({ length: 30 }, () => go(`/r/${'x'.repeat(290)}`));
      assert.ok(jar.length < 4096, `${jar.length}`);
      await assert.rejects(come(many[0]), WayError);
      assert.ok(await come(many.at(-1)));
      assert.ok(jar.startsWith(`${NAME}=`));
    }
  });

  it('says when somebody pressed Cancel there, and which page they left', async () => {
    for (const company of Object.keys(COMPANIES)) {
      const { finish, asked } = gone(company, answers[company]);
      await assert.rejects(finish({ code: '', error: 'access_denied', error_description: 'no' }), (err) => err instanceof WayError && err.cancelled && err.back === '/r/abc' && err.company === company);
      await assert.rejects(finish({ code: '', error: 'server_error' }), (err) => !err.cancelled && err.back === '/r/abc');
      assert.equal(asked.length, 0);
    }
  });

  it('is never a dead end when the company is down, slow or talks nonsense: plain words, and the page they left', async () => {
    const wrongs = [() => { throw new TypeError('fetch failed'); }, () => new Response('no', { status: 500 }), () => new Response('<html>'), () => Response.json(null), () => Response.json({ id_token: 'x', access_token: 7 })];
    for (const company of Object.keys(COMPANIES)) for (const wrong of wrongs) {
      await assert.rejects(gone(company, wrong).finish(), (err) => err instanceof WayError && err.message === wayFailed(company) && err.back === '/r/abc', company);
    }
    for (const company of Object.keys(COMPANIES)) assert.match(wayFailed(company), new RegExp(`^${COMPANIES[company]} did not sign you in\\. Try again, or use another way\\.$`));
  });

  it('carries a ticked box for emails there and back, and only a ticked one', async () => {
    for (const news of [true, false]) assert.equal((await gone('facebook', facebook(), { news }).finish()).news, news);
  });
});

describe('Continue with Facebook', () => {
  it('swaps the code itself, proves the app to Facebook, and never takes the address as checked', async () => {
    const { finish, asked } = gone('facebook', facebook());
    assert.deepEqual(await finish(), { company: 'facebook', sub: '77', email: 'jo@example.org', checked: false, back: '/r/abc', news: false });
    assert.deepEqual(asked.map(({ url }) => [url.host, url.pathname]), [['graph.facebook.com', '/v27.0/oauth/access_token'], ['graph.facebook.com', '/v27.0/me']]);
    assert.equal(asked[0].url.searchParams.get('redirect_uri'), `${BASE}/account/facebook/back`);
    assert.equal(asked[1].url.searchParams.get('fields'), 'id,email', 'nothing is asked of their friends, or what they post');
    assert.equal(asked[1].url.searchParams.get('appsecret_proof'), createHmac('sha256', 'secret').update('token').digest('hex'));
  });

  it('takes somebody whose Facebook gives no address, and nobody without an id', async () => {
    assert.equal((await gone('facebook', facebook({ id: '77' })).finish()).email, '');
    for (const who of [{}, { id: '' }, { id: 'a/b' }, { id: 77 }, { error: { message: 'no' } }]) await assert.rejects(gone('facebook', facebook(who)).finish(), WayError, JSON.stringify(who));
  });
});

describe('Continue with Microsoft', () => {
  const token = (sent, more = {}) => Response.json({ id_token: said({ iss: `https://login.microsoftonline.com/${TENANT}/v2.0`, tid: TENANT, sub: 'AAAA-b_c', aud: 'client', exp: DAY / 1000 + 600, nonce: sent.searchParams.get('nonce'), email: 'jo@example.org', ...more }) });
  const back = (more) => { const trip = gone('microsoft', () => token(trip.sent, more)); return trip; };

  it('goes there and back with a check of its own, and takes only what is for this site, this trip and that workplace', async () => {
    const trip = back({ xms_edov: true });
    assert.deepEqual(await trip.finish(), { company: 'microsoft', sub: `${TENANT}:AAAA-b_c`, email: 'jo@example.org', checked: true, back: '/r/abc', news: false });
    const verifier = trip.asked[0].body.get('code_verifier');
    assert.equal(createHash('sha256').update(verifier).digest('base64url'), trip.sent.searchParams.get('code_challenge'));
    for (const wrong of [{ aud: 'other' }, { nonce: 'other' }, { exp: DAY / 1000 - 1 }, { sub: '' }, { sub: undefined }, { iss: 'https://evil.example' }, { tid: '00000000-0000-0000-0000-000000000000' }, { tid: undefined }, { tid: '../x', iss: 'https://login.microsoftonline.com/../x/v2.0' }]) {
      await assert.rejects(back(wrong).finish(), WayError, JSON.stringify(wrong));
    }
  });

  it('takes an address as checked only where Microsoft says its owner is', async () => {
    for (const yes of [true, 1, '1', 'true']) assert.equal((await back({ xms_edov: yes }).finish()).checked, true, String(yes));
    for (const no of [undefined, false, 0, '0', 'false', null, {}]) assert.equal((await back({ xms_edov: no }).finish()).checked, false, String(no));
    assert.deepEqual(await back({ xms_edov: true, email: undefined }).finish().then(({ email, checked }) => [email, checked]), ['', false]);
  });
});

describe('the account a company\'s button opens', () => {
  const jo = { company: 'facebook', sub: '77', email: 'Jo@Example.org', checked: false }, month = { most: 3, period: 'month' };
  const set = () => { const db = new MemoryDb(), at = { now: DAY }; return { db, at, accounts: new Accounts({ db, now: () => at.now }) }; };

  it('is the one its address has, where the company says that address is checked', async () => {
    const { accounts, db } = set(), first = await accounts.signIn(emailOf('jo@example.org'), 'email');
    for (const company of ['google', 'microsoft']) {
      const { account, ask } = await accounts.signInBy({ ...jo, company, checked: true });
      assert.deepEqual([account?.id, account?.new, ask], [first.id, undefined, undefined], company);
    }
    assert.equal(db.docs.size, 1, 'and there is no other');
    await assert.rejects(accounts.signInBy({ ...jo, company: 'google', email: 'jo@mailinator.com', checked: true }), new RegExp(EMAIL_SAYS.throwaway));
  });

  it('is one of their own at one press, where it is not and nobody has that address', async () => {
    const { accounts } = set(), { account } = await accounts.signInBy(jo);
    assert.deepEqual([account.new, account.unchecked, account.email, account.via], [true, true, 'jo@example.org', 'facebook']);
    assert.equal(account.id, wayIdOf('facebook', '77'));
    const again = await accounts.signInBy({ ...jo, email: 'other@example.org' });
    assert.deepEqual([again.account.id, again.account.email, again.account.new], [account.id, 'jo@example.org', undefined], 'theirs by who they are to Facebook, whatever the address says later');
  });

  it('is never somebody else\'s for having their address written in a profile', async () => {
    const { accounts, db } = set(), owner = await accounts.signIn(emailOf('jo@example.org'), 'email');
    const { account, ask } = await accounts.signInBy(jo);
    assert.equal(account, undefined);
    assert.deepEqual(ask, { id: wayIdOf('facebook', '77'), address: owner.id, to: 'jo@example.org' });
    assert.equal(db.docs.size, 1, 'and nothing is kept of the try');
    // nor the other way about: an account made on a written address is not what the owner of that address is given
    const { account: theirs } = await accounts.signInBy({ ...jo, sub: '88', email: 'sam@example.org' });
    const sam = await accounts.signIn(emailOf('sam@example.org'), 'email');
    assert.notEqual(sam.id, theirs.id);
    assert.equal(sam.new, true);
  });

  it('asks for an address where the company gave none, or one nobody can write to', async () => {
    const { accounts, db } = set();
    for (const email of ['', undefined, 'not one', 'jo@mailinator.com']) assert.deepEqual((await accounts.signInBy({ ...jo, email })).ask, { id: wayIdOf('facebook', '77'), address: '', to: '' }, String(email));
    assert.equal(db.docs.size, 0);
  });

  it('is the address\'s own once its owner has typed the number, and then at one press for good', async () => {
    const { accounts } = set(), owner = await accounts.signIn(emailOf('jo@example.org'), 'email');
    const { ask } = await accounts.signInBy(jo), proved = await accounts.prove(ask.id, emailOf(ask.to), 'facebook');
    assert.equal(proved.id, owner.id);
    assert.equal((await accounts.signInBy(jo)).account.id, owner.id);
    assert.equal((await accounts.signInBy({ ...jo, email: '' })).account.id, owner.id, 'with no address given, too');
    assert.equal(await accounts.find(ask.id), null, 'the way to it is not an account');
    for (const nothing of [await accounts.take(ask.id, month), await accounts.signOut(ask.id)]) assert.equal(nothing, null);
  });

  it('takes the reels made before the address was proved with it, and signs the old one out', async () => {
    const { accounts } = set();
    const { account } = await accounts.signInBy({ ...jo, news: true });
    for (let i = 0; i < 2; i++) assert.equal(await accounts.take(account.id, month), true);
    const owner = await accounts.signIn(emailOf('jo@example.org'), 'email');
    await accounts.take(owner.id, month);
    const proved = await accounts.prove(account.id, emailOf('jo@example.org'), 'facebook');
    assert.deepEqual([proved.id, accounts.made(proved, month), proved.unchecked, proved.news], [owner.id, 3, undefined, '2026-12-18']);
    assert.equal(await accounts.take(owner.id, month), false, 'so two ways in are never six reels');
    assert.equal(await accounts.find(account.id), null);
    // done twice at once, as by two presses, it counts once
    const other = set(), { account: ash } = await other.accounts.signInBy(jo);
    await other.accounts.take(ash.id, month);
    const [one, two] = await Promise.all([1, 2].map(() => other.accounts.prove(ash.id, emailOf('jo@example.org'), 'facebook')));
    assert.equal(one.id, two.id);
    assert.equal(other.accounts.made(await other.accounts.find(one.id), month), 1);
  });

  it('is proved with no number once Microsoft says the address is checked', async () => {
    const { accounts } = set(), { account } = await accounts.signInBy({ ...jo, company: 'microsoft' });
    assert.equal(account.unchecked, true);
    const { account: now } = await accounts.signInBy({ ...jo, company: 'microsoft', checked: true });
    assert.deepEqual([now.id, now.unchecked, now.joined], [accountIdOf('jo@example.org'), undefined, '2026-12-18']);
  });

  it('makes no new room by being closed, whichever way back in is taken', async () => {
    const { accounts, db } = set(), used = async (id) => { while (await accounts.take(id, month)); await accounts.close(id); };
    const { account } = await accounts.signInBy(jo);
    await used(account.id);
    assert.deepEqual(db.docs.get(`accounts/${account.id}`).data, { closed: true, made: { period: '2026-12', count: 3 }, outs: 1 }, 'its address has gone');
    const again = (await accounts.signInBy(jo)).account;
    assert.deepEqual([again.new, await accounts.take(again.id, month)], [true, false]);
    // and one whose address was proved, closed: Facebook opens no room either
    const proved = await accounts.prove(again.id, emailOf('jo@example.org'), 'facebook');
    await used(proved.id);
    const back = (await accounts.signInBy(jo)).account;
    assert.deepEqual([back.new, back.unchecked, await accounts.take(back.id, month)], [true, true, false]);
  });

  it('keeps the day a box for emails was ticked, never one for a box left alone', async () => {
    const { accounts, at } = set(), one = (await accounts.signInBy(jo)).account;
    assert.equal(one.news, undefined);
    assert.equal((await accounts.signInBy({ ...jo, news: true })).account.news, '2026-12-18');
    at.now += 86_400_000;
    assert.equal((await accounts.signInBy({ ...jo, news: true })).account.news, '2026-12-18', 'the day it was first ticked');
    assert.equal((await accounts.signInBy(jo)).account.news, '2026-12-18', 'and not ticking it again takes nothing back');
    assert.equal((await accounts.signIn(emailOf('kim@example.org'), 'email', { news: true })).news, '2026-12-19');
  });

  it('never has the id of an address, whatever a company calls somebody', () => {
    for (const sub of ['jo@example.org', '', undefined, 7, 'a'.repeat(301)]) assert.throws(() => wayIdOf('facebook', sub), TypeError);
    assert.notEqual(wayIdOf('facebook', '77'), wayIdOf('microsoft', '77'));
  });
});

describe('somebody a company named who has an address to prove', () => {
  it('is remembered in that browser alone, for half an hour, with nothing in the cookie that says who they are', () => {
    let now = DAY;
    const pending = createPending({ sessions: new Sessions({ secret: SECRET, now: () => now }), now: () => now }), who = { company: 'facebook', id: wayIdOf('facebook', '77'), address: accountIdOf('jo@example.org'), news: true };
    const cookie = pending.cookie(who);
    assert.match(cookie, /HttpOnly.*Secure/);
    assert.doesNotMatch(cookie, /jo|77\./);
    assert.deepEqual(pending.of(held(cookie)), who);
    assert.equal(pending.of({ headers: {} }), null);
    assert.equal(pending.of({ headers: { cookie: `${PENDING_COOKIE}=${cookie.split(';')[0].split('=')[1].replace('way.facebook', 'way.microsoft')}` } }), null, 'one changed on the way');
    assert.match(pending.done(), new RegExp(`^${PENDING_COOKIE}=;`));
    now += 30 * 60_000;
    assert.equal(pending.of(held(cookie)), null);
  });
});
