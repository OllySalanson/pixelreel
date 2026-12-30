// The front door (service/door.mjs): the robot check, accounts, allowances and the day's money, behind PIXELREEL_DOOR=1,
// and that with it off nothing on the website changes.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { accountIdOf, Accounts, AccountError, EMAIL_SAYS, emailOf, mailable, MailBudget, meantBy, Sessions, SignIns, signInSender, THROWAWAY, wayIdOf } from '../service/accounts.mjs';
import { FirestoreDb, fromFields, MemoryDb, Records, toFields } from '../service/db.mjs';
import { ACCOUNTS_PER_CONNECTION, allowanceOf, connectionOf, Door, doorSettings, MADE_COOKIE, madeOn, poundsOf, UNREAD_A_DAY, UNREAD_PER_CONNECTION } from '../service/door.mjs';
import { backOf, createGoogle, GOOGLE_COOKIE } from '../service/google.mjs';
import { Handover } from '../service/handover.mjs';
import { EachDay, RateLimit, triesPerDay } from '../service/limits.mjs';
import { SEARCH_CENTS } from '../service/daybook.mjs';
import { EXAMPLE_REEL } from '../service/mcp.mjs';
import { createLetters } from '../service/letters.mjs';
import { HOLD, Money, penceOf, SPEECHIFY_CENTS, voiceHold, websiteHold } from '../service/money.mjs';
import { ReelError } from '../src/reel.js';
import { Reels } from '../service/reels.mjs';
import { createRobotCheck, isTestSecret, TURNSTILE_TEST } from '../service/robot.mjs';
import { createService } from '../service/server.mjs';
import { TryError } from '../service/try.mjs';
import { createFacebook, PENDING_COOKIE, tripCookie } from '../service/ways.mjs';
import { doorReel, privacyDoor, SITE_PAGES, SITE_POLICY, sitePage, sitePolicy } from '../service/site.mjs';
import { DiskStore } from '../service/store.mjs';
import { STARTERS } from '../service/front.mjs';
import { starters as drawnStarters } from '../scripts/starters-art.mjs';
import { ACCOUNT_FULL_SAYS, ACCOUNT_SEEN, addressIn, answerTo, cameBackSays, CHECK_SLOW_MS, CLOSE_NOT_IN_SAYS, COMPANIES, COPY_SAYS, DOOR_LOST_SAYS, ELSEWHERE_SAYS, keepLast, KEPT_SAYS, LAST, leftHere, LINK_SAYS, numberIn, offerSays, OUT_SAYS, panelSays, photoLost, PRESSES, REELS_LEFT, ROBOT_SAYS, RobotCheck, roomSays, sayPlans, SIGN_IN_KEPT, SIGN_UP_SAYS, SIGNED_SAYS, signedSays, startDoor, throughDoor, UNSURE_SAYS, GOES_SAYS, inApp } from '../site/js/door.js';
import { BUSY_SAYS, dayEnds, FULL_SAYS, PAUSED_SAYS, RELOAD_SAYS } from '../site/js/given.js';
import { KEPT_BEFORE, OUT_ELSEWHERE } from '../site/js/stored.js';
import { FORGOTTEN, TAB_WORDS_AT, tabWord, WANTED, WORDS_FORGOTTEN } from '../site/js/unsent.js';
import { freePort } from './free-port.js';

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-door-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

const SECRET = 'a door secret of more than thirty-two letters';
const DAY = Date.parse('2026-12-18T12:00:00Z');

const tea = {
  format: 'pixelreel/1',
  title: 'Tea',
  scenes: [{ title: 'Kettle', caption: 'Boil it.', say: 'Boil the kettle.', picture: { type: 'big', text: 'BOIL' } }]
};

/** Stands in for npm run voices, as Speechify would: `characters` read. */
async function fakeRecord(dir) {
  const reel = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
  mkdirSync(join(dir, 'audio'), { recursive: true });
  const clips = reel.scenes.map((s, i) => ({ text: s.say ?? s.caption, file: `clip${i}.mp3`, seconds: 6 }));
  clips.forEach((c) => writeFileSync(join(dir, 'audio', c.file), 'ID3'));
  writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
  return { characters: 1000 };
}

/** Cloudflare's siteverify, as its test keys behave: a token "good:<action>:<n>" passes, once; "down" cannot be reached; the rest fail. */
function fakeCloudflare(hostname = 'reels.example') {
  const asked = [], seen = new Set();
  const fetch = async (url, { body }) => {
    const form = new URLSearchParams(body), token = form.get('response');
    asked.push(Object.fromEntries(form));
    if (token === 'down') throw new Error('connect ECONNREFUSED');
    if (!token.startsWith('good:')) return Response.json({ success: false, 'error-codes': ['invalid-input-response'] });
    if (seen.has(token)) return Response.json({ success: false, 'error-codes': ['timeout-or-duplicate'] });
    seen.add(token);
    return Response.json({ success: true, hostname, action: token.split(':')[1] });
  };
  return { fetch, asked };
}

describe('the front door\'s settings', () => {
  const on = { PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: TURNSTILE_TEST.passes, PIXELREEL_TURNSTILE_SECRET: TURNSTILE_TEST.secretPasses, PIXELREEL_DOOR_SECRET: SECRET, PIXELREEL_DOOR_DB: 'memory' };

  it('are off unless switched on, and then keep today\'s limits until each allowance is set', () => {
    assert.equal(doorSettings({}), null);
    assert.equal(doorSettings({ ...on, PIXELREEL_DOOR: '0' }), null);
    const set = doorSettings(on);
    assert.deepEqual({ without: set.without, plans: set.plans, pot: set.pot, stop: set.stop, google: set.google }, { without: null, plans: { free: null }, pot: null, stop: null, google: null });
    assert.equal(set.perConnection, 40);
    assert.deepEqual([set.mails, doorSettings({ ...on, PIXELREEL_MAILS_A_DAY: ' 1000 ' }).mails], [undefined, 1000], 'and as many emails a day as Resend sends for nothing, till another number is set');
    const told = [];
    assert.deepEqual(['1,000', '0', '-5', 'lots', '50000000'].map((said) => doorSettings({ ...on, PIXELREEL_MAILS_A_DAY: said }, (words) => told.push(words)).mails), [1000, undefined, undefined, undefined, undefined], 'and a slip in it never shuts the door');
    assert.deepEqual(told.map((words) => /must be a whole number of emails, such as 1000, not "(.*)": 100 a day it is/.exec(words)?.[1]), ['0', '-5', 'lots', '50000000']);
  });

  it('say what is missing or wrong, so the service can stay off and say why', () => {
    for (const name of ['PIXELREEL_TURNSTILE_SITEKEY', 'PIXELREEL_TURNSTILE_SECRET', 'PIXELREEL_DOOR_SECRET']) assert.throws(() => doorSettings({ ...on, [name]: '' }), new RegExp(name));
    assert.throws(() => doorSettings({ ...on, PIXELREEL_DOOR_SECRET: 'short' }), /at least 32/);
    assert.throws(() => doorSettings({ ...on, PIXELREEL_DOOR_DB: '' }), /PIXELREEL_FIRESTORE_PROJECT/);
    assert.throws(() => doorSettings({ ...on, PIXELREEL_GOOGLE_CLIENT_ID: 'id' }), /PIXELREEL_GOOGLE_SECRET/);
    assert.throws(() => doorSettings({ ...on, PIXELREEL_REELS_WITHOUT_ACCOUNT: 'three' }), /3\/day or 40\/month/);
    assert.throws(() => doorSettings({ ...on, PIXELREEL_STOP: 'ten pounds' }), /PIXELREEL_STOP/);
  });

  it('refuse, where the service is live, Cloudflare\'s test keys, which pass everyone, and a database kept in memory', () => {
    const live = { ...on, NODE_ENV: 'production', PIXELREEL_DOOR_DB: '', PIXELREEL_FIRESTORE_PROJECT: 'p', PIXELREEL_TURNSTILE_SITEKEY: '0x4AAAAAAAlive', PIXELREEL_TURNSTILE_SECRET: '0x4AAAAAAAAlivesecret' };
    assert.ok(doorSettings(live));
    for (const secret of [TURNSTILE_TEST.secretPasses, TURNSTILE_TEST.secretFails, TURNSTILE_TEST.secretSpent]) assert.throws(() => doorSettings({ ...live, PIXELREEL_TURNSTILE_SECRET: secret }), /PIXELREEL_TURNSTILE_SECRET is one of Cloudflare's test keys/);
    for (const sitekey of [TURNSTILE_TEST.passes, TURNSTILE_TEST.passesUnseen, TURNSTILE_TEST.blocks, TURNSTILE_TEST.asks]) assert.throws(() => doorSettings({ ...live, PIXELREEL_TURNSTILE_SITEKEY: sitekey }), /PIXELREEL_TURNSTILE_SITEKEY is one of Cloudflare's test keys/);
    assert.throws(() => doorSettings({ ...live, PIXELREEL_DOOR_DB: 'memory' }), /PIXELREEL_DOOR_DB=memory/);
    assert.ok(doorSettings(on), 'on this machine, as the flow stand and the attack test use them');
  });

  it('take every allowance as a number in a day or a month, and a plan of any name, for paid plans to come', () => {
    const set = doorSettings({ ...on, PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/day', PIXELREEL_REELS_PLAN_FREE: '40/month', PIXELREEL_REELS_PLAN_FAMILY: '300 / month', PIXELREEL_REELS_PER_CONNECTION: '8', PIXELREEL_FREE_POT: '2', PIXELREEL_STOP: '£12.50' });
    assert.deepEqual(set.without, { most: 1, period: 'day' });
    assert.deepEqual(set.plans, { free: { most: 40, period: 'month' }, family: { most: 300, period: 'month' } });
    assert.equal(set.perConnection, 8);
    assert.deepEqual([set.pot, set.stop], [200, 1250], 'in pence');
    assert.equal(allowanceOf('', 'X'), null);
    assert.equal(poundsOf(undefined, 'X'), null);
  });
});

describe('an internet connection, as it is counted', () => {
  it('is an IPv4 address, or an IPv6 address\'s first half, as a home is given a whole /64', () => {
    assert.equal(connectionOf('203.0.113.9'), '203.0.113.9');
    assert.equal(connectionOf('::ffff:203.0.113.9'), '203.0.113.9');
    assert.equal(connectionOf('2001:db8:1:2:aaaa:bbbb:cccc:dddd'), '2001:db8:1:2::/64');
    assert.equal(connectionOf('2001:db8:1:2::9'), connectionOf('2001:0db8:0001:0002:ffff::1'), 'however it is written');
    assert.notEqual(connectionOf('2001:db8:1:3::9'), connectionOf('2001:db8:1:2::9'));
    // the common short form, with the zeros of its /64 left out: one connection, however the rest is written
    assert.equal(connectionOf('2001:db8::1'), '2001:db8:0:0::/64');
    assert.equal(connectionOf('2001:db8::1'), connectionOf('2001:db8::2'));
    assert.equal(connectionOf('2001:db8::1'), connectionOf('2001:db8:0:0:1::'));
    assert.notEqual(connectionOf('2001:db8::1'), connectionOf('2001:db8:0:1::1'));
  });

  it('lists a device\'s reels for the day or month it is in, and only real ids', () => {
    assert.deepEqual(madeOn('2026-12-18.aaaaaaaaaaaaaaaaaaaaaa.bbbbbbbbbbbbbbbbbbbbbb', '2026-12-18'), ['aaaaaaaaaaaaaaaaaaaaaa', 'bbbbbbbbbbbbbbbbbbbbbb']);
    assert.deepEqual(madeOn('2026-12-17.aaaaaaaaaaaaaaaaaaaaaa', '2026-12-18'), [], 'yesterday\'s count for nothing today');
    assert.deepEqual(madeOn('2026-12-18.<script>', '2026-12-18'), []);
  });
});

describe('an email address for an account', () => {
  it('is one address however it is written, so one inbox is one account', () => {
    assert.equal(emailOf(' Jo.Bloggs+reels@GoogleMail.com ').key, 'jobloggs@gmail.com');
    assert.equal(emailOf('jo+x@example.org').key, 'jo@example.org');
    assert.equal(emailOf('Jo@Example.org').to, 'jo@example.org', 'sent to in small letters, as every inbox takes it');
    assert.equal(accountIdOf(emailOf('j.o@gmail.com').key), accountIdOf(emailOf('jo+1@gmail.com').key));
  });

  it('is never a throwaway one, nor one of its own names', () => {
    assert.ok(THROWAWAY.size > 1000);
    for (const address of ['jo@mailinator.com', 'jo@guerrillamail.com', 'jo@any.mailinator.com']) assert.throws(() => emailOf(address), AccountError, address);
    for (const everyday of ['gmail.com', 'outlook.com', 'yahoo.com', 'icloud.com', 'hotmail.co.uk']) assert.ok(!THROWAWAY.has(everyday), everyday);
    for (const bad of ['', 'jo', 'jo@', '@x.com', 'jo@localhost', 'a b@x.com', `${'x'.repeat(250)}@x.com`]) assert.throws(() => emailOf(bad), AccountError, bad);
  });

  it('knows a mail company with a slip of the finger in it, and leaves the ones of other names alone', () => {
    for (const [typed, right] of [['gmial.com', 'gmail.com'], ['gmai.com', 'gmail.com'], ['gmaill.com', 'gmail.com'], ['gnail.com', 'gmail.com'], ['gmail.con', 'gmail.com'], ['gmail.co', 'gmail.com'], ['gmail.co.uk', 'gmail.com'], ['hotmial.com', 'hotmail.com'], ['hotmai.co.uk', 'hotmail.co.uk'], ['outlok.com', 'outlook.com'], ['yaho.com', 'yahoo.com'], ['icloud.co', 'icloud.com']]) assert.equal(meantBy(typed), right, typed);
    for (const own of ['gmail.com', 'googlemail.com', 'hotmail.co.uk', 'yahoo.co.uk', 'yahoo.ca', 'yahoo.fr', 'hotmail.fr', 'outlook.fr', 'mail.com', 'ymail.com', 'email.com', 'gmx.com', 'cloud.com', 'live.co.uk', 'aol.com', 'me.com', 'example.org', 'constructor', 'g', '']) assert.equal(meantBy(own), null, own);
  });

  it('must have somewhere to receive email, unless that cannot be told', async () => {
    const nowhere = async () => { throw Object.assign(new Error('no'), { code: 'ENOTFOUND' }); };
    assert.equal(await mailable('nowhere.example', { resolve: nowhere }), false);
    const noMx = async () => { throw Object.assign(new Error('no'), { code: 'ENODATA' }); };
    assert.equal(await mailable('website-only.example', { resolve: noMx }), false, 'a domain with a website and no mail server is refused too');
    assert.equal(await mailable('null.example', { resolve: async () => [{ exchange: '', priority: 0 }] }), false, 'a null MX says it takes none');
    assert.equal(await mailable('x.example', { resolve: async () => [{ exchange: 'mx.x.example', priority: 10 }] }), true);
    assert.equal(await mailable('slow.example', { resolve: async () => { throw Object.assign(new Error('timeout'), { code: 'ETIMEOUT' }); } }), true, 'a slow DNS is not held against anybody');
  });
});

/** `db`, answering after a few milliseconds, there and back, as one over a network does, and counting what is written (`writes`). */
function slowly(db) {
  const on = () => new Promise((done) => { setTimeout(done, 1 + Math.random() * 2); });
  db.writes = 0;
  for (const name of ['get', 'create', 'put']) {
    const does = db[name].bind(db);
    db[name] = async (...given) => { await on(); const said = await does(...given); await on(); if (name !== 'get') db.writes++; return said; };
  }
  return db;
}

describe('accounts', () => {
  it('are one small record, with a plan, made the first time somebody signs in', async () => {
    const db = new MemoryDb(), accounts = new Accounts({ db, now: () => DAY });
    const first = await accounts.signIn(emailOf('jo@example.org'), 'email');
    assert.equal(first.new, true);
    assert.deepEqual(db.docs.get(`accounts/${first.id}`).data, { email: 'jo@example.org', plan: 'free', via: 'email', joined: '2026-12-18', seen: '2026-12-18', made: { period: '', count: 0 } });
    const again = await accounts.signIn(emailOf('jo@example.org'), 'google');
    assert.equal(again.id, first.id);
    assert.equal(again.new, undefined);
    assert.equal((await accounts.find(first.id)).plan, 'free');
    assert.equal(await accounts.find('nobody'), null);
  });

  it('count new reels against an allowance in a day or a month, and give back what was never made', async () => {
    let now = DAY;
    const db = new MemoryDb(), accounts = new Accounts({ db, now: () => now });
    const { id } = await accounts.signIn(emailOf('jo@example.org'), 'email');
    const day = { most: 2, period: 'day' };
    assert.equal(await accounts.take(id, day), true);
    assert.equal(await accounts.take(id, day), true);
    assert.equal(await accounts.take(id, day), false);
    await accounts.giveBack(id, day);
    assert.equal(await accounts.take(id, day), true);
    now += 86_400_000;
    assert.equal(await accounts.take(id, day), true, 'a new day');
    assert.equal(accounts.made(await accounts.find(id), day), 1);
    assert.equal(await accounts.take('x'.repeat(32), day), null, 'no such account');
  });

  it('gives a reel back once, whoever says so, and remembers only the last few', async () => {
    const db = new MemoryDb(), accounts = new Accounts({ db, now: () => DAY }), month = { most: 30, period: 'month' }, { id } = await accounts.signIn(emailOf('once@example.org'), 'email');
    const made = async () => accounts.made(await accounts.find(id), month);
    for (let i = 0; i < 20; i++) await accounts.take(id, month);
    assert.deepEqual([await accounts.giveBack(id, month, 'one'), await accounts.giveBack(id, month, 'one'), await accounts.stopped(id, month, 'one'), await made()], [true, false, 'back', 19]);
    assert.equal((await accounts.find(id)).stops, undefined, 'and it is no stop of theirs');
    assert.deepEqual([await accounts.stopped(id, month, 'two'), await accounts.giveBack(id, month, 'two'), await accounts.quietly(id, { reel: 'two', taken: month }), await made()], ['back', false, false, 18]);
    assert.deepEqual(await Promise.all([1, 2, 3].map(() => accounts.giveBack(id, month, 'three'))), [true, false, false], 'all at one moment');
    for (let i = 0; i < 14; i++) await accounts.giveBack(id, month, `more ${i}`);
    assert.deepEqual([(await accounts.find(id)).given.length, await made()], [12, 3]);
  });

  it('gives a reel back to the month it was counted in, and to no other', async () => {
    // begun on the last night of December and failed in January, it was taken off January's (bug hunt, 24 Dec 2026)
    let at = Date.parse('2026-12-31T23:59:50Z');
    const accounts = new Accounts({ db: new MemoryDb(), now: () => at }), { id } = await accounts.signIn(emailOf('jo@example.org'), 'email'), month = { most: 2, period: 'month' };
    const made = async () => accounts.made(await accounts.find(id), month), december = { ...month, at };
    await accounts.take(id, december);
    at = Date.parse('2027-01-01T00:00:10Z');
    await accounts.take(id, { ...month, at });
    assert.deepEqual([await accounts.giveBack(id, december), await accounts.stopped(id, december), await made()], [false, null, 1]);
    assert.deepEqual([await accounts.giveBack(id, { ...month, at }), await made()], [true, 0]);
  });

  it('keep the last day a reel was made, and whether one was in the week after they joined and in the fourth, for the owner\'s numbers', async () => {
    let now = DAY;   // a Friday
    const db = new MemoryDb(), accounts = new Accounts({ db, now: () => now }), { id } = await accounts.signIn(emailOf('jo@example.org'), 'email');
    const on = (day, given) => { now = Date.parse(`${day}T12:00:00Z`); return accounts.reeled(id, given); }, kept = async () => { const { reel, again, uncounted } = await accounts.find(id); return { reel, again, uncounted }; };
    assert.deepEqual([await on('2026-12-18'), await on('2026-12-18'), await on('2026-12-20')], [Infinity, 0, 2]);
    assert.deepEqual(await kept(), { reel: { free: '2026-12-20' }, again: [], uncounted: undefined }, 'the week they joined in is not one after it');
    // three days later is no week after, though it is another Monday to Sunday (25 Dec 2026)
    assert.deepEqual([await on('2026-12-21'), (await kept()).again], [1, []]);
    // the week after, from its first day, and the fourth, to its last
    assert.deepEqual([await on('2026-12-25', { paid: true }), (await kept()).again], [Infinity, [1]]);
    assert.deepEqual([await on('2026-12-29', { paid: true }), await on('2027-01-21')], [4, 31]);
    assert.deepEqual(await kept(), { reel: { free: '2027-01-21', paid: '2026-12-29' }, again: [1, 4], uncounted: undefined });
    // somebody who is not to be counted: that alone is kept, until they are
    assert.deepEqual([await on('2027-01-22', { counted: false }), await on('2027-01-23', { counted: false })], [null, null]);
    assert.deepEqual(await kept(), { reel: undefined, again: undefined, uncounted: true });
    assert.deepEqual([await on('2027-01-24'), (await kept()).uncounted, await accounts.reeled('x'.repeat(32))], [Infinity, undefined, null]);
  });

  it('take two reels counted at once as two', async () => {
    const db = new MemoryDb(), accounts = new Accounts({ db, now: () => DAY });
    const { id } = await accounts.signIn(emailOf('jo@example.org'), 'email');
    const said = await Promise.all(Array.from({ length: 6 }, () => accounts.take(id, { most: 4, period: 'month' })));
    assert.equal(said.filter(Boolean).length, 4);
  });

  // 24 Dec 2026: a class on their teacher's account pressed Make it together, with 35 left, and 20 of the 30 were told to sign in, who were: each
  // read the account, added one, and began again if anybody had written between, eight times over
  it('count every reel of a class of thirty that press Make it at one moment, over a database that takes its time, in one copy of the service and in two', async () => {
    for (const copies of [1, 2]) {
      const db = slowly(new MemoryDb()), all = Array.from({ length: copies }, () => new Accounts({ db, now: () => DAY })), month = { most: 35, period: 'month' };
      const { id } = await all[0].signIn(emailOf('teacher@example.org'), 'email'), each = (n, ask) => Promise.all(Array.from({ length: n }, (_, i) => ask(all[i % copies])));
      const made = async () => all[0].made(await all[0].find(id), month), writes = db.writes;
      assert.deepEqual(await each(30, (accounts) => accounts.take(id, month)), Array(30).fill(true));
      assert.equal(await made(), 30);
      assert.ok(db.writes - writes <= 16, `${db.writes - writes} writes of the one record, which the database slows down for where there are many`);
      // the rest of the class, one more tablet signing in by another way, and three whose reels failed, all together
      const [taken, given, came] = await Promise.all([each(8, (accounts) => accounts.take(id, month)), each(3, (accounts) => accounts.giveBack(id, month)), all.at(-1).signIn(emailOf('teacher@example.org'), 'google')]);
      assert.deepEqual([came.id, came.new, given], [id, undefined, [true, true, true]]);
      assert.equal(await made(), 30 + taken.filter(Boolean).length - 3);
      assert.ok(await made() <= 35);
      const closed = await each(4, (accounts) => accounts.close(id));
      assert.deepEqual([closed, await all[0].find(id)], [[null, null, null, null], null]);
      assert.ok(all.every(({ records }) => records.changing.size === 0), 'and nothing is remembered of it once it is done');
    }
  });

  it('has what goes wrong with one change be its own, and writes nothing where nothing changes', async () => {
    const db = slowly(new MemoryDb()), records = new Records({ db, collection: 'accounts' }), add = (kept) => ({ n: (kept?.n ?? 0) + 1 });
    const [one, wrong, two, none] = await Promise.allSettled([records.change('a', add), records.change('a', () => { throw new Error('mine alone'); }), records.change('a', add), records.change('a', () => null)]);
    assert.deepEqual([one.value, wrong.reason.message, two.value, none.value], [{ data: { n: 1 }, changed: true }, 'mine alone', { data: { n: 2 }, changed: true }, { data: { n: 2 }, changed: false }]);
    assert.equal(db.writes, 1, 'all of it in one');
    assert.deepEqual([await records.change('a', () => null), await records.change('b', () => null), db.writes], [{ data: { n: 2 }, changed: false }, { data: null, changed: false }, 1]);
    db.fail = new Error('the database is away');
    await assert.rejects(records.change('a', add), /is away/);
    db.fail = null;
    assert.equal((await records.change('a', add)).data.n, 3, 'and it is asked again the next time');
  });

  it('close at once, keeping only the count, so closing makes no new room', async () => {
    const db = new MemoryDb(), accounts = new Accounts({ db, now: () => DAY });
    const { id } = await accounts.signIn(emailOf('jo@example.org'), 'email');
    await accounts.take(id, { most: 2, period: 'day' });
    await accounts.close(id);
    assert.deepEqual(db.docs.get(`accounts/${id}`).data, { closed: true, made: { period: '2026-12-18', count: 1 }, outs: 1 }, 'no address');
    assert.equal(await accounts.find(id), null);
    const back = await accounts.signIn(emailOf('jo@example.org'), 'email');
    assert.equal(back.new, true);
    assert.equal(accounts.made(back, { period: 'day' }), 1);
  });
});

describe('sign-in links', () => {
  it('keep no address in the database: it is sealed in the link, or typed again with the number', async () => {
    const db = new MemoryDb(), signIns = new SignIns({ db, secret: SECRET, now: () => DAY });
    const email = emailOf('Jo@example.org');
    const { code, number } = await signIns.ask(email);
    assert.match(number, /^\d{6}$/);
    assert.doesNotMatch(JSON.stringify([...db.docs.values()]), /example\.org|Jo@/i);
    assert.equal(await signIns.byLink(code), 'jo@example.org');
    await assert.rejects(signIns.byLink(code), { message: EMAIL_SAYS.used }, 'once, and used again it says so');
  });

  it('sign in the address they were sent to and no other, whatever is put together out of two of them', async () => {
    let now = DAY;
    const db = new MemoryDb(), signIns = new SignIns({ db, secret: SECRET, now: () => now });
    const old = (await signIns.ask(emailOf('jo@example.org'))).code;
    assert.equal(await signIns.byLink(old), 'jo@example.org');
    now += 86_400_000;
    const { code } = await signIns.ask(emailOf('eve@example.org')), [id, secret] = code.split('.');
    assert.equal(await signIns.byLink([id, secret, old.split('.')[2]].join('.')), null, 'one link with the address of another');
    assert.equal(await signIns.byLink(code), 'eve@example.org', 'and as it was sent it works');
  });

  it('work only as sent, for half an hour, and the number five tries at most', async () => {
    let now = DAY;
    const db = new MemoryDb(), signIns = new SignIns({ db, secret: SECRET, now: () => now });
    const email = emailOf('jo@example.org');
    const { code } = await signIns.ask(email);
    const [id, secret, sealed] = code.split('.');
    // its first letter, for another: ended in "xx" instead, one in four thousand was not changed at all, and opened (24 Dec 2026)
    assert.equal(await signIns.byLink(`${id}.${secret}.${sealed[0] === 'A' ? 'B' : 'A'}${sealed.slice(1)}`), null, 'a sealed address changed');
    assert.equal(await signIns.byLink(`${id}.${'A'.repeat(32)}.${sealed}`), null);
    assert.equal(await new SignIns({ db, secret: `${SECRET}!`, now: () => now }).byLink(code), null, 'sealed by another service');
    now += 31 * 60_000;
    assert.equal(await signIns.byLink(code), null, 'too late');
    now += 60_000;
    const { number } = await signIns.ask(email);
    for (let i = 0; i < 5; i++) assert.equal(await signIns.byNumber(email, number === '000000' ? '111111' : '000000'), null);
    await assert.rejects(signIns.byNumber(email, number), { message: EMAIL_SAYS.tries }, 'five wrong, and the right one is no good either, which it says');
  });

  it('say a number has run out, not that it is wrong, when it is typed after half an hour', async () => {
    // the right number typed 31 minutes on was told "That number is not right." (time hunt, 18 Dec 2026)
    let now = DAY;
    const signIns = new SignIns({ db: new MemoryDb(), secret: SECRET, now: () => now });
    const email = emailOf('jo@example.org');
    const { number } = await signIns.ask(email);
    now += 31 * 60_000;
    await assert.rejects(signIns.byNumber(email, number), { message: EMAIL_SAYS.numberGone });
    now += 60_000;
    const again = await signIns.ask(email);
    assert.equal(await signIns.byNumber(email, again.number === '000000' ? '111111' : '000000'), null, 'a wrong one is still wrong');
    assert.equal(await signIns.byNumber(email, again.number), 'jo@example.org');
    await assert.rejects(signIns.byNumber(email, again.number), { message: EMAIL_SAYS.used }, 'and once used, it says it was used');
    now += 31 * 60_000;
    await assert.rejects(signIns.byNumber(email, again.number), { message: EMAIL_SAYS.numberGone }, 'until it would have run out');
    assert.equal(await signIns.byNumber(emailOf('nobody@example.org'), '123456'), null, 'never sent: not right');
  });

  it('keep every email of the last half hour working, link and number, until one of them is used', async () => {
    // a slow email asked for twice: the first one's number was "not right" and its link "run out" (people hunt, 18 Dec 2026)
    let now = DAY;
    const signIns = new SignIns({ db: new MemoryDb(), secret: SECRET, now: () => now });
    const email = emailOf('jo@example.org');
    const first = await signIns.ask(email);
    now += 60_000;
    const second = await signIns.ask(email);
    now += 3 * 60_000;
    assert.equal(await signIns.byNumber(email, first.number), 'jo@example.org', 'the first email\'s number');
    await assert.rejects(signIns.byNumber(email, second.number), { message: EMAIL_SAYS.used }, 'once one is used, all are');
    await assert.rejects(signIns.byLink(second.code), { message: EMAIL_SAYS.used });

    now += 61 * 60_000;
    const third = await signIns.ask(email);
    now += 60_000;
    const fourth = await signIns.ask(email);
    assert.equal(await signIns.byLink(third.code), 'jo@example.org', 'the earlier email\'s link');
    await assert.rejects(signIns.byLink(fourth.code), { message: EMAIL_SAYS.used });
    await assert.rejects(signIns.byNumber(email, fourth.number), { message: EMAIL_SAYS.used });

    now += 64 * 60_000;
    const fifth = await signIns.ask(email);
    now += 29 * 60_000;
    const sixth = await signIns.ask(email);
    now += 2 * 60_000;
    assert.equal(await signIns.byLink(fifth.code), null, 'past its half hour, an earlier one has run out');
    assert.equal(await signIns.byNumber(email, fifth.number), null, 'and its number is no good');
    assert.equal(await signIns.byNumber(email, sixth.number), 'jo@example.org', 'while the newer one works');
  });

  // tabs hunt F2, 18 Dec 2026: the email's link used in a phone's mail app, its number typed back in the browser said
  // "That number has run out", a number the visitor had just read
  it('say a link or number was used, not that it ran out, once its email has signed somebody in', async () => {
    let now = DAY;
    const signIns = new SignIns({ db: new MemoryDb(), secret: SECRET, now: () => now });
    const email = emailOf('jo@example.org');
    const first = await signIns.ask(email);
    assert.equal(await signIns.byLink(first.code), 'jo@example.org');
    await assert.rejects(signIns.byNumber(email, first.number), { message: EMAIL_SAYS.used });
    now += 60_000;
    const second = await signIns.ask(email);
    await assert.rejects(signIns.byNumber(email, first.number), { message: EMAIL_SAYS.used }, 'with a newer email sent too');
    await assert.rejects(signIns.byLink(first.code), { message: EMAIL_SAYS.used });
    for (let i = 0; i < 4; i++) await assert.rejects(signIns.byNumber(email, first.number), { message: EMAIL_SAYS.used });
    assert.equal(await signIns.byNumber(email, second.number), 'jo@example.org', 'and those were never counted as wrong tries');
  });

  it('take back an email that could not be sent, leaving the earlier ones working', async () => {
    let now = DAY;
    const signIns = new SignIns({ db: new MemoryDb(), secret: SECRET, now: () => now });
    const email = emailOf('jo@example.org');
    const first = await signIns.ask(email);
    now += 60_000;
    const second = await signIns.ask(email);
    await signIns.unask(email);
    assert.equal(await signIns.byLink(second.code), null, 'never sent');
    assert.equal(await signIns.byLink(first.code), 'jo@example.org');
  });

  it('are sent to one address only so often', async () => {
    let now = DAY;
    const signIns = new SignIns({ db: new MemoryDb(), secret: SECRET, now: () => now });
    const email = emailOf('jo@example.org');
    const first = await Promise.allSettled(Array.from({ length: 10 }, () => signIns.ask(email)));
    assert.equal(first.filter((one) => one.status === 'fulfilled').length, 1, 'one of ten presses at the same moment, to an address never sent one before');
    await assert.rejects(signIns.ask(email), { message: EMAIL_SAYS.often, sent: true }, 'not twice in 30 seconds');
    for (let i = 0; i < 2; i++) { now += 60_000; await signIns.ask(email); }
    const no = async (message, sent) => assert.rejects(signIns.ask(email), (err) => { assert.ok(err instanceof AccountError); assert.deepEqual([err.message, err.sent], [message, sent]); return true; });
    now += 60_000;
    await no('We sent 3 emails. Use the newest, or try again in 57 minutes.', true);
    now += 35 * 60_000;
    await no('We sent 3 emails. Try again in 22 minutes.', undefined);   // the newest has run out
    now += 21 * 60_000 + 30_000;
    await no('We sent 3 emails. Try again in 1 minute.', undefined);
    now += 30_000;
    // and the next as soon as it said
    for (let i = 0; i < 3; i++) { await signIns.ask(email); now += 60_000; }
    await no('We sent 6 emails. Use the newest, or try again in 23 hours.', true);
    now += 2 * 60 * 60_000;
    await no('We sent 6 emails. Try again in 21 hours.', undefined);
    now += 21 * 60 * 60_000 - 3 * 60_000;
    assert.ok(await signIns.ask(email), 'and by then it may');
  });

  it('are waited for as long as the longer of the hour\'s limit and the day\'s', async () => {
    let now = DAY;
    const signIns = new SignIns({ db: new MemoryDb(), secret: SECRET, now: () => now }), email = emailOf('jo@example.org');
    const three = async () => { for (let i = 0; i < 3; i++) { await signIns.ask(email); now += 60_000; } };
    await three(); now += 23 * 60 * 60_000 + 47 * 60_000; await three();
    await assert.rejects(signIns.ask(email), { message: 'We sent 3 emails. Use the newest, or try again in 57 minutes.' }, 'the first of the day\'s six runs out in 7');
  });

  // Maureen (24 Dec 2026): three emails and five slips, and "Use the newest" led to "Too many tries. Send another.", which led back, for an hour
  it('give each number tries of its own, so the newest, typed rightly, always works', async () => {
    let now = DAY;
    const db = new MemoryDb(), signIns = new SignIns({ db, secret: SECRET, now: () => now }), email = emailOf('maureen@example.org'), sent = [];
    const ask = async () => { sent.push(await signIns.ask(email)); now += 60_000; };
    const wrong = () => { let n = 0; while (sent.some(({ number }) => Number(number) === n)) n++; return String(n).padStart(6, '0'); };
    const slip = async (times) => { for (let i = 0; i < times; i++) assert.equal(await signIns.byNumber(email, wrong()), null); };
    for (let i = 0; i < 3; i++) await ask();
    await slip(5);
    await assert.rejects(signIns.ask(email), { message: 'We sent 3 emails. Use the newest, or try again in 57 minutes.', sent: true });
    assert.equal(await signIns.byNumber(email, ` ${sent[2].number} `), 'maureen@example.org', 'what it says to use, works');

    now += 60 * 60_000;
    sent.length = 0;
    for (let i = 0; i < 3; i++) await ask();
    await slip(5);
    await assert.rejects(signIns.byNumber(email, sent[0].number), { message: 'Too many tries. Use the number in the newest email.' }, 'the first email\'s, its own tries gone: right, so not called wrong');
    await slip(8);
    for (const typed of ['', '12345', 'my number']) assert.equal(await signIns.byNumber(email, typed), null);   // nothing like a number is no try at one
    const third = JSON.stringify([...db.docs]);
    assert.equal(await signIns.byNumber(email, sent[2].number), 'maureen@example.org', 'the newest, after fourteen');

    // fifteen, and all three are gone: the button in the same email works still, and it says so, and when another can be sent
    for (const [doc, one] of JSON.parse(third)) db.docs.set(doc, one);
    await slip(1);
    const said = 'Press the button in the newest email, or try again in 23 hours.';
    for (const { number } of sent) await assert.rejects(signIns.byNumber(email, number), { message: `Too many tries. ${said}` });
    await assert.rejects(signIns.ask(email), (err) => err.message === `We sent 6 emails. ${said.replace(' email,', ',')}` && !err.sent, 'and never the number');
    assert.equal(await signIns.byLink(sent[2].code), 'maureen@example.org');
  });

  it('answer no more guesses than five for each email sent, however many come at once', async () => {
    const db = new MemoryDb(), signIns = new SignIns({ db, secret: SECRET, now: () => DAY }), email = emailOf('jo@example.org');
    const { number } = await signIns.ask(email), all = Array.from({ length: 200 }, (_, i) => String((Number(number) + 1 + i) % 1_000_000).padStart(6, '0'));
    const told = await Promise.all(all.map((one) => signIns.byNumber(email, one).then(() => 'wrong', (err) => err.message)));
    assert.equal(told.filter((one) => one === 'wrong').length, 5);
    await assert.rejects(signIns.byNumber(email, number), { message: EMAIL_SAYS.tries });
    // a record from before each had its own, its five used
    await db.put(`signins/${accountIdOf(email.key)}`, { ...(await db.get(`signins/${accountIdOf(email.key)}`)).data, live: [{ link: 'a', number: 'b', until: DAY + 60_000 }], tries: 5 });
    await assert.rejects(signIns.byNumber(email, '123456'), { message: EMAIL_SAYS.tries });
  });

  it('are written down so that the service as it was before each number had its own, put back, counts them right', async () => {
    const db = new MemoryDb(), signIns = new SignIns({ db, secret: SECRET, now: () => DAY }), email = emailOf('sam@example.org'), doc = `signins/${accountIdOf(email.key)}`;
    // it took the record's own count, let a guess through while that was under five, and wrote down one more: from none, that was six
    const guessesThen = async () => { let { tries } = (await db.get(doc)).data, through = 0; while (!(tries >= 5) && through < 9) { tries = JSON.parse(JSON.stringify(tries + 1)); through++; } return through; };
    const { number } = await signIns.ask(email);
    assert.equal(await guessesThen(), 5, 'asked for');
    await signIns.byNumber(email, number === '000000' ? '000001' : '000000');
    assert.equal(await guessesThen(), 5, 'one typed wrong');
    await signIns.byNumber(email, number);
    assert.equal(await guessesThen(), 5, 'used');
    await signIns.unask(email);
    assert.equal(await guessesThen(), 5, 'taken back');
  });
});

describe('a signed-in browser', () => {
  it('holds a cookie only the service can make, for half a year', () => {
    let now = DAY;
    const sessions = new Sessions({ secret: SECRET, now: () => now });
    const cookie = sessions.cookie('a'.repeat(32), 2);
    assert.match(cookie, /^pixelreel_account=v2\.a{32}\.2\.\d+\.[\w-]+; Path=\/; Max-Age=15552000; HttpOnly; SameSite=Lax; Secure$/);
    const value = decodeURIComponent(cookie.split(';')[0].split('=')[1]);
    const req = (v) => ({ headers: { cookie: `x=1; pixelreel_account=${encodeURIComponent(v)}` } });
    assert.deepEqual(sessions.of(req(value)), { id: 'a'.repeat(32), outs: 2 });
    assert.equal(sessions.of(req(value.replace('v2.a', 'v2.b'))), null, 'changed');
    assert.equal(sessions.of(req(value.replace(`${'a'.repeat(32)}.2.`, `${'a'.repeat(32)}.3.`))), null, 'its sign-outs changed');
    assert.equal(new Sessions({ secret: `${SECRET}!` }).of(req(value)), null, 'another service\'s');
    now += 181 * 86_400_000;
    assert.equal(sessions.of(req(value)), null, 'run out');
  });

  it('is renewed by a visit, at most once a day, so somebody who keeps coming back stays signed in', () => {
    // signed out exactly 180 days after signing in, however often they came (time hunt, 18 Dec 2026)
    let now = DAY;
    const sessions = new Sessions({ secret: SECRET, now: () => now });
    const valueOf = (line) => decodeURIComponent(line.split(';')[0].split('=')[1]);
    const req = (v) => ({ headers: { cookie: `pixelreel_account=${encodeURIComponent(v)}` } });
    let value = valueOf(sessions.cookie('a'.repeat(32), 2));
    assert.equal(sessions.renewed(req(value)), null, 'not again the same day');
    for (let week = 0; week < 40; week++) {
      now += 7 * 86_400_000;
      const renewed = sessions.renewed(req(value));
      assert.ok(renewed, `week ${week + 1}`);
      assert.match(renewed, /; Max-Age=15552000;/);
      value = valueOf(renewed);
    }
    assert.deepEqual(sessions.of(req(value)), { id: 'a'.repeat(32), outs: 2 }, 'still signed in after 280 days of visits, with its sign-outs kept');
    now += 181 * 86_400_000;
    assert.equal(sessions.renewed(req(value)), null, 'one run out is not renewed');
    assert.equal(sessions.renewed(req(value.replace('v2.a', 'v2.b'))), null, 'nor one changed');
    assert.equal(sessions.renewed({ headers: {} }), null, 'nor nobody');
  });
});

describe('Resend\'s free hundred emails a day', () => {
  it('go to what matters most: news and notes stop first, then welcomes, then those to sign in with, and the last are about money', async () => {
    const budget = new MailBudget({ db: new MemoryDb(), now: () => DAY }), went = [];
    for (const kind of ['other', 'welcome', 'sign-in', 'money']) { let sent = 0; for (let i = 0; i < 101; i++) if (await budget.take(kind)) sent++; went.push(sent); }
    assert.deepEqual(went, [60, 20, 15, 5]);
    assert.deepEqual([await budget.room('money'), await budget.take('money')], [false, false], 'and none is ever over the hundred');
    const sent = [];
    await assert.rejects(budget.wrap(async (m) => sent.push(m), 'other')({ to: 'x' }), /no more emails today \(of 100 a day, the last 40 kept for what matters more\)/);
    assert.equal(sent.length, 0);
  });

  it('have their owner told as a day first reaches 60, and 90, once whichever copy counts them, and count those that arrive', async () => {
    let now = DAY;
    const db = new MemoryDb(), told = [], copies = ['one', 'two'].map((name) => new MailBudget({ db, near: (many) => { told.push([name, many]); }, now: () => now })), [one, two] = copies;
    for (let i = 0; i < 59; i++) assert.ok(await one.take('sign-in'));
    await one.giveBack(await one.take('sign-in')); await two.arrived(); await new Promise((ok) => setImmediate(ok));
    assert.deepEqual(told, [['one', 60]], 'reached twice, and told once');
    for (let i = 0; i < 30; i++) await two.arrived();   // no room is asked for: they have come
    assert.ok(await one.take('sign-in')); await new Promise((ok) => setImmediate(ok));
    assert.deepEqual([told.slice(1), (await db.get('days/2026-12-18')).data.mails], [[['two', 90]], 91]);
    assert.equal(await one.take('welcome'), false, 'as it knows how many the other has counted');
    now += 24 * 3600_000;
    for (let i = 0; i < 60; i++) await one.take('sign-in');
    await new Promise((ok) => setImmediate(ok));
    assert.deepEqual(told.at(-1), ['one', 60], 'and again on another day');
  });

  it('are as many as a bigger plan sends, once it is set, each kind having the same part of them', async () => {
    const told = [], budget = new MailBudget({ db: new MemoryDb(), perDay: 1000, near: (many, more) => { told.push([many, more]); }, now: () => DAY }), went = [];
    for (const kind of ['other', 'welcome', 'sign-in', 'money']) { let sent = 0; for (let i = 0; i < 1001; i++) if (await budget.take(kind)) sent++; went.push(sent); }
    await new Promise((ok) => setImmediate(ok));
    assert.deepEqual([went, told], [[600, 200, 150, 50], [[600, { of: 1000, last: false }], [900, { of: 1000, last: true }]]], 'the hundred was in the code, so buying more changed nothing (25 Dec 2026)');
  });

  it('always leave room for those about money, however many sign in', async () => {
    const budget = new MailBudget({ db: new MemoryDb(), now: () => DAY });
    for (let i = 0; i < 95; i++) assert.ok(await budget.take('sign-in'));
    assert.deepEqual([await budget.take('sign-in'), await budget.room('money'), Boolean(await budget.take('money'))], [false, true, true]);
  });
});

describe('an email address, as it is typed', () => {
  it('has the slips of a thumb and a keyboard taken out', () => {
    for (const typed of ['jo.hill @example.com', 'jo.hill@ example.com', 'jo. hill@example. com', 'jo.hill@example,com', 'jo.hill@example.com.', ' jo.hill@example.com, ', 'jo.hill@@example.com', 'Jo Hill <jo.hill@example.com>', '"jo.hill@example.com"', 'mailto:jo.hill@example.com', 'jo.hill at example.com', 'jo dot hill at example dot com', 'jo.hill@exam\u200bple.com']) assert.equal(addressIn(typed), 'jo.hill@example.com', typed);
  });
  it('is left as it was where it is an address already, or none yet', () => {
    for (const typed of ['jo+reels@example.co.uk', "o'hara@example.com", 'Jo@Example.com', 'jo_hill-2@mail.example.org', '', 'jo', 'jo@', '@example.com', 'jo hill@example.com', 'jo.example.com', 'jo@example.com, ann@example.com', 'meet me at home', 'jo@exam ple.com']) assert.equal(addressIn(typed), typed, typed);
    assert.equal(addressIn(`${' '.repeat(126)}@${' '.repeat(127)}`), `${' '.repeat(126)}@${' '.repeat(127)}`);
  });
  it('and a big mail company with its ending left off is asked about', () => { assert.deepEqual(['gmail', 'hotmail', 'gmail.com', 'example.com'].map(meantBy), ['gmail.com', 'hotmail.com', null, null]); });
});

describe('the number from the email, as it is typed', () => {
  it('is taken in the digits of any keyboard, and with whatever was pasted round it', () => {
    const typed = { Arabic: '٥٦٠١٣١', Persian: '۵۶۰۱۳۱', Hindi: '५६०१३१', Bengali: '৫৬০১৩১', Thai: '๕๖๐๑๓๑', 'full width': '５６０１３１', plain: '560131' };
    for (const [whose, number] of Object.entries(typed)) assert.equal(numberIn(number), '560131', whose);
    assert.equal(numberIn(' ٥٦٠ ١٣١\n'), '560131');
    assert.equal(numberIn('Your number: 560 131, for ten minutes'), '560131');
    assert.equal(numberIn('five ½ ² Ⅷ'), '', 'a half, a square and a Roman number are none');
    let all = '';
    for (let at = 0; at < 0x1ffff; at += 1) if (/\p{Nd}/u.test(String.fromCodePoint(at))) all += numberIn(String.fromCodePoint(at));
    assert.ok(all.length > 600 && all === '0123456789'.repeat(all.length / 10), 'each script\'s ten, in order');
  });
});

describe('the robot check', () => {
  it('passes a token once, for this site and this action, and says why it did not otherwise', async () => {
    const cloudflare = fakeCloudflare();
    const check = createRobotCheck({ secret: 'live-secret', hostname: 'reels.example', fetch: cloudflare.fetch });
    assert.deepEqual(await check(undefined), { ok: false, why: 'none' });
    assert.deepEqual(await check('x'.repeat(2049)), { ok: false, why: 'none' }, 'too long to be one');
    assert.deepEqual(await check('forged'), { ok: false, why: 'invalid-input-response' });
    assert.deepEqual(await check('good:make:1', { address: '203.0.113.9' }), { ok: true });
    assert.equal(cloudflare.asked.at(-1).remoteip, '203.0.113.9');
    assert.deepEqual(await check('good:make:1'), { ok: false, why: 'again' }, 'never twice, even within Cloudflare\'s few seconds');
    assert.deepEqual(await check('good:email:2', { action: 'make' }), { ok: false, why: 'other-action' });
    assert.deepEqual(await check('down'), { ok: false, why: 'unreached' });
    const elsewhere = createRobotCheck({ secret: 'live-secret', hostname: 'reels.example', fetch: fakeCloudflare('evil.example').fetch });
    assert.deepEqual(await elsewhere('good:make:3'), { ok: false, why: 'elsewhere' });
  });

  it('takes Cloudflare\'s test keys, which answer for example.com', async () => {
    for (const secret of [TURNSTILE_TEST.secretPasses, TURNSTILE_TEST.secretFails, TURNSTILE_TEST.secretSpent]) assert.ok(isTestSecret(secret), secret);
    assert.ok(!isTestSecret('0x4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'));
    const check = createRobotCheck({ secret: TURNSTILE_TEST.secretPasses, hostname: 'localhost', fetch: async () => Response.json({ success: true, hostname: 'example.com' }) });
    assert.deepEqual(await check(TURNSTILE_TEST.token), { ok: true });
    assert.deepEqual(await check(TURNSTILE_TEST.token), { ok: true }, 'the test keys\' one dummy token, every time');
    const live = createRobotCheck({ secret: 'live-secret', hostname: 'localhost', fetch: fakeCloudflare('example.com').fetch });
    assert.deepEqual(await live('good:make:5'), { ok: false, why: 'elsewhere' }, 'but a live key must answer for this site');
  });
});

describe('the day\'s money', () => {
  const REEL = 8;   // a reel that holds 8p, the sums easy to follow
  it('holds what a reel may cost, so reels made at once cannot pass the stop between them', async () => {
    const money = new Money({ stop: 20, now: () => DAY });
    const a = await money.hold(REEL), b = await money.hold(REEL);
    assert.ok(a.ticket && b.ticket);
    assert.deepEqual(await money.hold(REEL), { refused: 'busy' }, '8 + 8 + 8 is past 20, until one ends');
    money.bind(a.ticket, 'reel-a');
    await money.spend(2 / penceOf(1), { reel: 'reel-a' });   // 2p
    money.end('reel-a');
    assert.ok((await money.hold(REEL)).ticket, 'once one ends, only what it spent counts');
  });

  it('holds the stop and the pot for every copy of the service on one database, as two run at once while a new one starts', async () => {
    const db = new MemoryDb();
    const old = new Money({ stop: 20, pot: 10, db, now: () => DAY }), fresh = new Money({ stop: 20, pot: 10, db, now: () => DAY });
    const a = await old.hold(REEL), b = await fresh.hold(REEL);
    assert.ok(a.ticket && b.ticket);
    assert.deepEqual(await fresh.hold(REEL), { refused: 'busy' }, 'the old copy\'s 8p and its own: 24p is past 20p');
    assert.deepEqual(await old.hold(REEL), { refused: 'busy' });
    old.bind(a.ticket, 'reel-a');
    await old.spend(2 / penceOf(1), { reel: 'reel-a' });
    old.end('reel-a');
    const c = await fresh.hold(REEL);
    assert.ok(c.ticket, 'once the old copy\'s reel ends, only what it spent counts');
    assert.deepEqual(await fresh.hold(3), { refused: 'busy' }, '2p spent and 16p held');
    await old.spend(1 / penceOf(1));
    assert.ok(Math.abs((await fresh.sums()).spent - 3) < 0.01, 'and what the old copy spends after, the new one sees');
    assert.deepEqual(await old.hold(REEL, { free: true }), { refused: 'busy' });
    fresh.end(b.ticket);
    fresh.end(c.ticket);
    assert.ok((await old.hold(REEL, { free: true })).ticket);
    assert.deepEqual(await fresh.hold(REEL, { free: true }), { refused: 'busy' }, 'the free pot is everyone\'s too');
  });

  /** The database kept in memory, each call taking `ms(n)` ms, n counting the calls (`db.asked()` says how many so far): a slow Firestore. */
  const slowDb = (ms) => {
    const db = new MemoryDb();
    let n = 0;
    db.asked = () => n;
    for (const name of ['get', 'create', 'put', 'add']) {
      const was = db[name].bind(db);
      db[name] = async (...args) => { await new Promise((ok) => setTimeout(ok, ms(n++))); return was(...args); };
    }
    return db;
  };

  it('holds a crowd\'s reels together on a slow database, rather than each waiting for every one before it', async () => {
    // outside services hunt F9, 18 Dec 2026: each hold read and wrote the day's sums one after another, so with the database at 3 s
    // a call six visitors pressing Make it together waited 42 to 102 s
    // (what it asks of the database is counted, not timed: a busy computer took 636 ms over it, and it said the crowd had queued)
    const db = slowDb(() => 100), money = new Money({ stop: 100, pot: 50, db, now: () => DAY });
    const held = await Promise.all(Array.from({ length: 5 }, (_, i) => money.hold(REEL, { free: i % 2 === 0 })));
    assert.ok(held.every((one) => one.ticket), 'all five');
    assert.ok(db.asked() <= 2, `one read and one write for them all, not five of each (${db.asked()} calls)`);
    assert.equal((await money.sums()).waiting, 5 * REEL);
    // and one asked while they are written waits for the next round only
    const later = db.asked(), one = money.hold(REEL), two = money.hold(REEL);
    await new Promise((ok) => setTimeout(ok, 20));
    const three = money.hold(REEL);
    assert.ok((await Promise.all([one, two, three])).every((it) => it.ticket));
    assert.ok(db.asked() - later <= 4, `two rounds at most (${db.asked() - later} calls)`);
  });

  it('never lets a crowd at two copies at once hold past the stop or the pot between them', async () => {
    const db = slowDb((n) => [3, 11, 7, 1][n % 4]);
    const copies = [0, 1].map(() => new Money({ stop: 20, pot: 9, db, now: () => DAY }));
    const asks = Array.from({ length: 30 }, (_, i) => copies[i % 2].hold(1, { free: i % 3 === 0 }).then((came) => ({ came, free: i % 3 === 0, copy: copies[i % 2] })));
    const held = (await Promise.all(asks)).filter(({ came }) => came.ticket);
    assert.ok(held.length > 10, `the day has room, and most of it is taken (${held.length})`);
    assert.ok(held.length <= 20, `never past the stop of 20p: ${held.length}`);
    assert.ok(held.filter(({ free }) => free).length <= 9, 'nor the free pot of 9p');
    const day = (await db.get(`days/${new Date(DAY).toISOString().slice(0, 10)}`)).data;
    assert.equal(day.held / 100, held.length, 'what the database holds is what was let in, every hold counted once');
    for (const { came, copy } of held) copy.end(came.ticket);
    await new Promise((ok) => setTimeout(ok, 50));
    assert.equal((await db.get(`days/${new Date(DAY).toISOString().slice(0, 10)}`)).data.held, 0, 'and all of it goes back as they end');
  });

  it('turns nobody away as busy because reels under way are spending, however often the day\'s record changes', async () => {
    // every reel under way writes what it spends to the same record: that race alone, with no line for the voice, told over half of
    // 200 pressing within 20 seconds that Pixel Reel was busy (23 Dec 2026)
    const db = new MemoryDb(), logged = [], read = db.get.bind(db), doc = `days/${new Date(DAY).toISOString().slice(0, 10)}`;
    db.get = async (of) => { const found = await read(of); await db.add(doc, { spent: 1 }); return found; };
    const money = new Money({ stop: 5000, pot: 5000, db, now: () => DAY, log: (line) => logged.push(line) });
    const held = await Promise.all(Array.from({ length: 50 }, () => money.hold(REEL, { free: true })));
    assert.ok(held.every((one) => one.ticket), 'all fifty');
    assert.deepEqual(logged, []);
    const day = (await read(doc)).data;
    assert.deepEqual([day.held, day.heldFree, day.spent > 0], [50 * REEL * 100, 50 * REEL * 100, true], 'each hold counted, and nothing spent is lost');
  });

  it('gives back what another copy\'s holds, come between, left no room for, and a sum below nought makes no room', async () => {
    const db = new MemoryDb(), read = db.get.bind(db), doc = `days/${new Date(DAY).toISOString().slice(0, 10)}`;
    let others = { held: 1000 };   // the other copy's 10p, held after this one has read
    db.get = async (of) => { const found = await read(of), theirs = others; others = null; if (theirs) await db.add(doc, theirs); return found; };
    const money = new Money({ stop: 20, pot: 20, db, now: () => DAY });
    const held = await Promise.all([money.hold(6), money.hold(6), money.hold(3, { free: true })]);
    assert.deepEqual(held.map((one) => one.refused ?? 'in'), ['in', 'busy', 'busy'], '10p of the 20p was left, the first asked has it');
    assert.deepEqual([(await read(doc)).data.held, (await read(doc)).data.heldFree], [1600, 0], 'and what the others would have held is given back');
    await db.add(doc, { held: -2600 });   // 10p below nought, from a write said to have failed that had not
    assert.ok((await money.hold(12)).ticket);
    assert.equal((await read(doc)).data.held, 1200);
    assert.deepEqual(await money.hold(9), { refused: 'busy' }, '12p of the 20p is held, not 2p');
  });

  it('tells the owner once, however many reels reach the alarm together', async () => {
    const told = [], db = slowDb((n) => [9, 1, 5, 3][n % 4]);
    const copies = [0, 1].map(() => new Money({ stop: 10, db, now: () => DAY, tell: async (subject) => { told.push(subject); } }));
    await Promise.all(Array.from({ length: 8 }, (_, i) => copies[i % 2].spend(8 / penceOf(1))));
    await Promise.all(copies.map((money) => money.hold(REEL)));
    assert.deepEqual(told.sort(), ['Pixel Reel: the day\'s safety stop is reached', 'Pixel Reel: three quarters of the day\'s money is spent']);
  });

  it('asks a reel turned away only by reels under way to try again shortly, and says the stop is reached only once it is spent', async () => {
    const told = [], db = new MemoryDb();
    const money = new Money({ stop: 25, pot: 10, db, now: () => DAY, tell: async (subject) => { told.push(subject); } });
    await money.spend(16 / penceOf(1));
    told.length = 0;   // three quarters is not reached: 16p of 25p
    const waiting = await money.hold(REEL);
    assert.ok(waiting.ticket);
    assert.deepEqual(await money.hold(REEL), { refused: 'busy' }, '16p spent and 8p held: there is room once it ends');
    assert.deepEqual(told, [], 'and nobody is told the stop is reached');
    money.end(waiting.ticket);
    const free = await money.hold(REEL, { free: true });
    assert.ok(free.ticket);
    assert.deepEqual(await money.hold(5, { free: true }), { refused: 'busy' }, 'the rest of the pot and the stop are only held, not spent: busy too');
    money.bind(free.ticket, 'reel-f');
    await money.spend(8 / penceOf(1), { reel: 'reel-f' });
    money.end('reel-f');
    assert.deepEqual(told, ['Pixel Reel: three quarters of the day\'s money is spent'], 'the alarm, at 24p');
    assert.deepEqual(await money.hold(REEL), { refused: 'stop' }, '24p spent: no room for another');
    assert.deepEqual(told.at(-1), 'Pixel Reel: the day\'s safety stop is reached', 'after the alarm');
  });

  it('keeps reels for people without an account to the free pot, and asks them to sign in past it', async () => {
    const money = new Money({ pot: 10, now: () => DAY });
    const free = await money.hold(REEL, { free: true });
    assert.ok(free.ticket);
    money.bind(free.ticket, 'reel-f');
    await money.spend(6 / penceOf(1), { reel: 'reel-f' });
    money.end('reel-f');
    assert.deepEqual(await money.hold(REEL, { free: true }), { refused: 'pot' }, '6p of the 10p pot spent');
    assert.ok((await money.hold(REEL)).ticket, 'an account\'s reel is not the pot\'s');
  });

  it('counts every call that is paid for, alarms once at three quarters, and says when the stop is reached', async () => {
    const told = [], logged = [], db = new MemoryDb();
    const money = new Money({ stop: 100, db, now: () => DAY, log: (line) => logged.push(line), tell: async (subject) => { told.push(subject); } });
    await money.spend(70 / penceOf(1));
    assert.equal(told.length, 0);
    await money.spend(6 / penceOf(1));
    await money.spend(1 / penceOf(1));
    assert.deepEqual(told, ['Pixel Reel: three quarters of the day\'s money is spent']);
    assert.ok(logged.some((line) => line.startsWith('money: ALARM:')));
    await money.spend(20 / penceOf(1));
    assert.deepEqual(await money.hold(REEL), { refused: 'stop' });
    await money.hold(REEL);
    assert.equal(told.length, 2, 'the stop told once');
    assert.equal(db.docs.get('days/2026-12-18').data.spent, 9700, 'in hundredths of a penny');
    assert.ok(Math.abs((await money.sums()).spent - 97) < 0.01);
  });

  it('while the day\'s sums cannot be read, lets a quarter of the stop and the pot through, and counts what was spent once they can be', async () => {
    const db = new MemoryDb(), logged = [];
    await db.add('days/2026-12-18', { spent: 5000 });   // 50p, spent before the service started again
    db.fail = new Error('unreachable');
    let now = DAY;
    const money = new Money({ stop: 100, pot: 40, db, now: () => now, log: (line) => logged.push(line) });
    const tickets = [];
    for (let i = 0; i < 3; i++) tickets.push((await money.hold(REEL)).ticket);
    assert.ok(tickets.every(Boolean), 'not every reel stopped');
    assert.deepEqual(await money.hold(REEL), { refused: 'stop' }, 'a quarter of the £1 stop: three 8p holds, not four');
    for (const ticket of tickets) money.end(ticket);
    assert.ok((await money.hold(REEL, { free: true })).ticket);
    assert.deepEqual(await money.hold(REEL, { free: true }), { refused: 'pot' }, 'a quarter of the 40p pot: one');
    await money.spend(10 / penceOf(1));
    await new Promise((ok) => setImmediate(ok));
    assert.equal(logged.filter((line) => line.startsWith('money: the day\'s sums could not be read')).length, 1, 'said once, not at every reel');
    assert.ok(!logged.some((line) => line.startsWith('money: STOP:')), 'a quarter reached is not the day\'s stop');
    db.fail = null;
    assert.equal((await money.sums()).unsure, true, 'not read again at once');
    now += 31_000;
    const sums = await money.sums();
    assert.equal(sums.unsure, false);
    assert.ok(Math.abs(sums.spent - 60) < 0.01, 'the 50p before, and the 10p spent while they could not be read');
    await new Promise((ok) => setImmediate(ok));
    assert.equal(db.docs.get('days/2026-12-18').data.spent, 6000, 'and the 10p added in the database too');
  });

  it('keeps a stop that was reached reached while the day\'s sums cannot be read, and counts what was let in meanwhile once they can be', async () => {
    // £49.90 of £50 spent, then the database out of reach: 60 more reels were let in, a quarter of the stop again (launch day F2, 23 Dec 2026)
    let now = DAY;
    const db = new MemoryDb();
    await db.add('days/2026-12-18', { spent: 499000 });
    const money = new Money({ stop: 5000, db, now: () => now });
    assert.deepEqual(await money.hold(12), { refused: 'stop' });
    db.fail = new Error('unreachable');
    for (let i = 0; i < 5; i++) assert.deepEqual(await money.hold(12), { refused: 'stop' });
    assert.ok((await money.hold(6)).ticket, 'one small enough for the 10p left is let in, as before the database was lost');
    assert.deepEqual(await money.hold(6), { refused: 'stop' }, 'and that is counted too');
    // read again, the 6p that reel holds, which the database never heard of, is still held against the stop
    db.fail = null;
    now += 31_000;
    assert.deepEqual(await money.hold(6), { refused: 'busy' });
    // what other copies' reels hold when the database is lost may all be spent, so it counts; a new day starts afresh
    now += 24 * 3_600_000;
    await db.add('days/2026-12-19', { held: 495000, spent: 100 });
    assert.deepEqual(await money.hold(60), { refused: 'busy' });
    db.fail = new Error('unreachable');
    assert.deepEqual(await money.hold(60), { refused: 'stop' });
    assert.ok((await money.hold(40)).ticket);
  });

  it('takes what a reel spends off what it held, so its money is never counted twice while it is made', async () => {
    const db = new MemoryDb(), money = new Money({ stop: 20, db, now: () => DAY });
    const held = await money.hold(10);
    money.bind(held.ticket, 'reel-a');
    await money.spend(6 / penceOf(1), { reel: 'reel-a' });
    const sums = await money.sums();
    assert.ok(Math.abs(sums.spent - 6) < 0.01);
    assert.ok(Math.abs(sums.waiting - 4) < 0.01, '6p of its 10p spent: only 4p is still held');
    assert.ok((await money.hold(10)).ticket, 'so the rest of the stop, 10p, is let in, not turned away as busy');
  });

  it('counts what could not be written to the database with the next hold, and never drops it', async () => {
    const db = new MemoryDb(), logged = [], money = new Money({ stop: 100, db, now: () => DAY, log: (line) => logged.push(line) });
    await money.spend(4 / penceOf(1));
    const add = db.add;
    db.add = async () => { db.add = add; throw new Error('unreachable for one write'); };
    await money.spend(6 / penceOf(1));
    assert.ok(logged.some((line) => line.startsWith('money: what was spent could not be counted in the database')));
    assert.equal(db.docs.get('days/2026-12-18').data.spent, 400, 'only the 4p reached it');
    assert.ok((await money.hold(REEL)).ticket);
    assert.equal(db.docs.get('days/2026-12-18').data.spent, 1000, 'the 6p that could not be written is written with the hold');
    assert.ok(Math.abs((await money.sums()).spent - 10) < 0.01, 'and counted once, not dropped and not twice');
  });

  it('lets go of a hold an hour on, when its reel never said it ended', async () => {
    let now = DAY;
    const db = new MemoryDb(), money = new Money({ stop: 20, db, now: () => now });
    assert.ok((await money.hold(13)).ticket);   // a reel that crashed without ending
    assert.deepEqual(await money.hold(REEL), { refused: 'busy' });
    now += 61 * 60_000;
    assert.ok((await money.hold(REEL)).ticket, 'an hour on, its 13p is free again');
    assert.ok(Math.abs((await money.sums()).waiting - REEL) < 0.01, 'and only the new hold is waiting');
  });

  it('prices Speechify\'s reading by the letter, as billed', () => {
    assert.equal(Math.round(penceOf(1000 * SPEECHIFY_CENTS) * 1000) / 1000, 1.125);   // a long reel's thousand letters: about a penny
  });
});

describe('what a reel holds of the day\'s money', () => {
  it('is, for a website reel, more for anything given to read than for a question, and for a kept reel read afresh, its voice', () => {
    assert.equal(websiteHold({ what: 'question' }), HOLD.question);
    assert.equal(websiteHold(null), HOLD.question, 'a reel made again, from the reel');
    for (const what of ['writing', 'page', 'document', 'picture', 'pdf']) assert.equal(websiteHold({ what }), HOLD.given, what);
    assert.equal(websiteHold({ what: 'question' }, { careful: true }), HOLD.given, 'a careful paper\'s, which Claude writes');
    assert.ok(HOLD.given >= 25, 'a long paper Claude reads whole, more than once, and has checked costs 20p and more');
    const scenes = [{ say: 'a'.repeat(1000) }, { caption: 'b'.repeat(500) }];
    assert.ok(Math.abs(voiceHold(scenes) - (penceOf(1500 * SPEECHIFY_CENTS) + HOLD.around)) < 1e-9);
  });

  it('is what a connector reel\'s voice costs, known before it is begun, so long reels let in near the stop cannot pass it', async () => {
    const db = new MemoryDb(), money = new Money({ stop: 6, db, now: () => DAY });
    const reels = new Reels({ store: new DiskStore(join(tmp, 'connector-store')), record: fakeRecord, video: async () => {}, spend: (cents, about) => money.spend(cents, about), ended: (id) => money.end(id), now: () => DAY });
    const server = createService({ reels, baseUrl: 'https://reels.example', money, log: () => {} });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    const client = new Client({ name: 'test', version: '1' });
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${server.address().port}/mcp`)));
    try {
      // about the longest reel the connector takes: ten scenes of 68 words, over 2,500 letters, about 3p of Speechify's voice
      const words = (n) => [`Part ${n + 1}`, ...Array.from({ length: 66 }, (_, i) => ['the', 'kettle', 'boils', 'and', 'warm', 'water', 'meets', 'leaves'][i % 8])].join(' ');
      const example = EXAMPLE_REEL;
      const scenes = Array.from({ length: 10 }, (_, n) => ({ ...example.scenes[0], say: `${words(n)}.` }));
      const letters = scenes.reduce((sum, scene) => sum + scene.say.length, 0);
      assert.ok(letters > 2500);
      const said = await Promise.all([1, 2, 3].map(() => client.callTool({ name: 'make_reel', arguments: { ...example, scenes } })));
      const made = said.filter((one) => !one.isError);
      assert.equal(made.length, 1, 'one is let in: what two would cost passes 6p (held at 3p each, two were)');
      assert.match(said.find((one) => one.isError).content[0].text, /busy/);
      const voice = penceOf(letters * SPEECHIFY_CENTS);
      assert.ok((await money.sums()).waiting >= voice, `it holds its voice, ${voice.toFixed(2)}p, and more`);
      await reels.idle();
    } finally {
      await client.close();
      server.close();
      server.closeAllConnections();
    }
  });
});

describe('a web search in the day\'s money', () => {
  it('is counted once: at what it was billed where its bill is told, else at a cent', async () => {
    const db = new MemoryDb(), money = new Money({ db, now: () => DAY });
    const spent = [];
    const spend = money.spend.bind(money);
    money.spend = (cents, about) => { spent.push(cents); return spend(cents, about); };
    let billed = true;
    // a writer that looks things up: the lookup's bill told as a cost (as lookedUp does, writer.mjs), or Claude's own search, which its cost leaves out
    const writer = async (source, more = {}) => {
      if (billed) more.onCost?.(0.5);
      more.onSearch?.({ searches: 1, spent: false, ...(billed ? { billed: true } : {}) });
      more.onCost?.(0.2);
      return { ...tea, general: false };
    };
    const reels = new Reels({ store: new DiskStore(join(tmp, 'search-store')), record: fakeRecord, video: async () => {}, now: () => DAY });
    const server = createService({ reels, baseUrl: 'https://reels.example', limits: { tries: new RateLimit({ perHour: 1000, perDay: 1000 }) }, writer, trustProxy: true, money, log: () => {} });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    const ask = () => fetch(`http://127.0.0.1:${server.address().port}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://reels.example', 'x-reel-place': 'anywhere', 'x-forwarded-for': '203.0.113.9' }, body: JSON.stringify({ notes: ['What happened in the news today?'] }) });
    try {
      assert.equal((await ask()).status, 200);
      await server.written();
      assert.deepEqual(spent.filter(Boolean), [0.5, 0.2], 'the lookup\'s bill and the writing, and no cent more for the search');
      spent.length = 0;
      billed = false;
      assert.equal((await ask()).status, 200);
      await server.written();
      assert.deepEqual(spent.filter(Boolean).sort(), [0.2, SEARCH_CENTS].sort(), 'Claude\'s own search, at a cent');
      await reels.idle();
    } finally {
      server.close();
      server.closeAllConnections();
    }
  });

  it('turns a reel away when another copy has made the day\'s, as the day\'s record they share says', async () => {
    const db = new MemoryDb(), at = Date.parse('2026-12-18T21:00:00Z');
    const tries = new RateLimit({ perHour: 1000, perDay: 2, db, now: () => at, name: 'tries' });
    await db.create('days/2026-12-18', { tries: 2 });   // the other copy's two, which this copy's own counts have not heard of
    const reels = new Reels({ store: new DiskStore(join(tmp, 'shared-day-store')), record: fakeRecord, video: async () => {}, now: () => at });
    const server = createService({ reels, baseUrl: 'https://reels.example', limits: { tries }, writer: async () => tea, trustProxy: true, log: () => {} });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    try {
      const refused = await fetch(`http://127.0.0.1:${server.address().port}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://reels.example', 'x-reel-place': 'anywhere', 'x-forwarded-for': '203.0.113.9' }, body: JSON.stringify({ notes: ['Why is the sea salty?'] }) });
      assert.equal(refused.status, 429);
      assert.deepEqual(await refused.json(), { error: FULL_SAYS, full: true, back: Date.parse('2026-12-19T00:00:00Z'), ready: [] });
      assert.equal(tries.made(), 0, 'and this copy\'s own count is taken back');
      assert.equal((await db.get('days/2026-12-18')).data.tries, 2);
      // with room, let in however often the record changes under it, as it does while reels under way spend (launch day F7)
      tries.perDay = 9000;
      const read = db.get.bind(db);
      db.get = async (doc) => { const found = await read(doc); await db.add('days/2026-12-18', { spent: 1 }); return found; };
      const letIn = await fetch(`http://127.0.0.1:${server.address().port}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://reels.example', 'x-reel-place': 'anywhere', 'x-forwarded-for': '203.0.113.10' }, body: JSON.stringify({ notes: ['Why is the sea salty?'] }) });
      assert.equal(letIn.status, 200);
      assert.equal((await read('days/2026-12-18')).data.tries, 3);
      await server.written();
      await reels.idle();
    } finally {
      server.close();
      server.closeAllConnections();
    }
  });
});

describe('an account\'s reel, handed to the next copy as a release stops the one writing it', () => {
  const BASE = 'https://reels.example', db = new MemoryDb(), mails = [];
  const settings = doorSettings({ PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: TURNSTILE_TEST.passes, PIXELREEL_TURNSTILE_SECRET: 'live-secret', PIXELREEL_DOOR_SECRET: SECRET, PIXELREEL_DOOR_DB: 'memory', PIXELREEL_REELS_PLAN_FREE: '3/day' });
  const store = new DiskStore(join(tmp, 'handed-store'));
  let write = async () => tea;
  const copyOf = (writer) => {
    const money = new Money({ stop: 5000, db, now: () => DAY });
    const reels = new Reels({ store, record: fakeRecord, video: async () => {}, ended: (id) => money.end(id), now: () => DAY });
    const door = new Door({ settings, db, money, reels, baseUrl: BASE, mail: async (message) => { mails.push(message); return { id: 'm' }; }, budget: new MailBudget({ db, now: () => DAY }),
      robot: async () => ({ ok: true }), resolve: async () => [{ exchange: 'mx.example.org', priority: 10 }], now: () => DAY, log: () => {} });
    const copy = { money, reels };
    const handover = new Handover({ secret: 'the store\'s', url: BASE, fetch: (url, init) => fetch(url.replace(BASE, fresh.local), init) });
    copy.server = createService({ reels, baseUrl: BASE, writer, trustProxy: true, door, money, handover, log: () => {} });
    return copy;
  };
  const old = copyOf(() => new Promise(() => {})), fresh = copyOf((...given) => write(...given));
  before(() => Promise.all([old, fresh].map((copy) => new Promise((ok) => copy.server.listen(0, '127.0.0.1', () => { copy.local = `http://127.0.0.1:${copy.server.address().port}`; ok(); })))));
  after(() => { for (const { server } of [old, fresh]) { server.close(); server.closeAllConnections(); } });
  const post = (path, body, cookie) => fetch(`${old.local}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-reel-place': 'anywhere', 'x-reel-check': 'token', 'x-forwarded-for': '203.0.113.9', ...(cookie ? { cookie } : {}) }, body: JSON.stringify({ check: 'token', ...body }) });

  it('counts one of the account\'s, holds what it may cost once, and gives it back only if it cannot be written there', async () => {
    await post('/account/email', { email: 'ada@example.org' });
    const signed = await post('/account/in', { email: 'ada@example.org', number: /^(\d{6}) is your/.exec(mails.at(-1).subject)[1] });
    const cookie = signed.headers.getSetCookie().map((line) => line.split(';')[0]).join('; ');
    const made = async () => (await db.get(`accounts/${accountIdOf('ada@example.org')}`)).data.made?.count ?? 0;
    const bad = { format: 'pixelreel/1', title: 'Broken', scenes: [] };
    for (const [writes, state, count] of [[tea, 'ready', 1], [bad, 'failed', 1]]) {
      let go;
      const held = new Promise((ok) => { go = ok; });
      write = async () => { await held; return writes; };
      const { id } = await (await post('/try', { about: 'tea' }, cookie)).json();
      assert.equal(await made(), count + (state === 'failed' ? 1 : 0));
      assert.equal(await old.server.finish(20, 30_000), 0);   // over as soon as it is taken: on a busy computer four seconds were too few, twice in five (25 Dec 2026)
      assert.deepEqual([old.money.reels.has(id), fresh.money.reels.has(id)], [false, true], 'the copy that writes it holds what it may cost');
      go();
      await fresh.server.written();
      await fresh.reels.idle();
      const status = await fresh.reels.status(id);
      assert.deepEqual([status.state, status.givenBack === true, await made()], [state, state === 'failed', count]);
      assert.equal(fresh.money.holds.size, 0);
    }
  });

  it('gives it back where the voice fails in the copy that takes over, which never let it in', async () => {
    const day = { most: 3, period: 'day' }, accounts = new Accounts({ db, now: () => DAY }), { id } = await accounts.signIn(emailOf('bea@example.org'), 'email');
    const made = async () => accounts.made(await accounts.find(id), day);
    await accounts.take(id, day);
    const begun = await old.reels.begin('Tea', { owned: true, counted: { account: id, taken: { period: 'day' } } });
    assert.equal(await made(), 1);
    old.reels.stopped = true;   // written by a copy that is stopping, so nothing of its voice is begun there
    await old.reels.write(begun.id, tea);
    assert.equal((await fresh.reels.status(begun.id)).state, 'queued');
    const record = fresh.reels.record;
    fresh.reels.record = async () => { throw new Error('the voice broke'); };
    assert.equal(await fresh.reels.pickUp(begun.id), true);
    await fresh.reels.idle();
    fresh.reels.record = record;
    old.reels.stopped = false;
    assert.deepEqual([(await fresh.reels.status(begun.id)).state, await made()], ['failed', 0]);
  });

  it('gives it back, once, where the copy writing it ended without a word, and says so only where it could be', async () => {
    // "Pixel Reel was restarted while it was being written. Make it again.", with one reel fewer to make it with (25 Dec 2026)
    const day = { most: 3, period: 'day' }, accounts = new Accounts({ db, now: () => DAY }), { id } = await accounts.signIn(emailOf('cy@example.org'), 'email');
    const made = async () => accounts.made(await accounts.find(id), day), counted = { account: id, taken: { period: 'day' } };
    await accounts.take(id, day);
    const begun = await old.reels.begin('Tea', { owned: true, counted });
    await fresh.reels.resume();
    const status = await fresh.reels.status(begun.id);
    assert.deepEqual([status.state, status.givenBack, status.counted, await made()], ['failed', true, undefined, 0]);
    await accounts.take(id, day);
    await fresh.reels.resume();
    assert.equal(await made(), 1, 'and never the next one too');
    const back = fresh.reels.giveBack;
    fresh.reels.giveBack = async () => false;   // the accounts could not be reached
    const other = await old.reels.begin('Tea', { owned: true, counted });
    await fresh.reels.resume();
    fresh.reels.giveBack = back;
    assert.deepEqual([(await fresh.reels.status(other.id)).state, (await fresh.reels.status(other.id)).givenBack], ['failed', undefined]);
  });
});

describe('a reel given back across midnight', () => {
  it('gives back the day it was begun on, never the new day a later reel of the same visitor was begun on', async () => {
    let now = Date.parse('2026-12-18T23:59:50Z'), letGo = () => {};
    const tries = new RateLimit({ perHour: 10, perDay: 3, now: () => now, name: 'tries' });
    const gate = new Promise((ok) => { letGo = ok; });
    // reel A's writer gives up before any paid writer is asked (a free failure), once reel B is begun after midnight
    const writer = async (source) => {
      if (JSON.stringify(source).includes('bees')) { await gate; throw new TryError('That page could not be read.', { free: true }); }
      return tea;
    };
    const reels = new Reels({ store: new DiskStore(join(tmp, 'midnight-store')), record: fakeRecord, video: async () => {} });
    const server = createService({ reels, baseUrl: 'https://reels.example', limits: { tries }, writer, trustProxy: true, log: () => {} });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    const ask = (from, notes) => fetch(`http://127.0.0.1:${server.address().port}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://reels.example', 'x-reel-place': 'anywhere', 'x-forwarded-for': from }, body: JSON.stringify({ notes }) });
    try {
      for (const [i, other] of ['192.0.2.1', '192.0.2.2'].entries()) assert.equal((await ask(other, [`Why is the sea salty, ${i}?`])).status, 200);
      assert.equal((await ask('192.0.2.7', ['How do bees make honey?'])).status, 200, 'reel A, the day\'s third');
      now = Date.parse('2026-12-19T00:00:10Z');
      assert.equal((await ask('192.0.2.7', ['Why is the sky blue?'])).status, 200, 'reel B, the new day\'s first');
      assert.equal(tries.made(), 1);
      letGo();
      await server.written();
      assert.equal(tries.made(), 1, 'A was the day before\'s: giving it back leaves B counted today');
      await reels.idle();
    } finally {
      server.close();
      server.closeAllConnections();
    }
  });
});

describe('Firestore, by its web address', () => {
  const calls = [];
  const answers = [];
  const fetch = async (url, init) => { calls.push({ url, method: init.method, body: init.body ? JSON.parse(init.body) : null, auth: init.headers.authorization }); return answers.shift(); };
  const db = new FirestoreDb({ project: 'pixelreel-515501', token: async () => 'tok', fetch });
  const root = 'https://firestore.googleapis.com/v1/projects/pixelreel-515501/databases/pixelreel/documents';

  it('makes a record only if there is none, and changes one only as it was read', async () => {
    answers.push(new Response('{}', { status: 200 }), new Response('{"error":{"status":"ALREADY_EXISTS"}}', { status: 409 }));
    assert.equal(await db.create('accounts/abc', { plan: 'free', made: { count: 1 } }), true);
    assert.equal(await db.create('accounts/abc', { plan: 'free' }), false);
    assert.equal(calls[0].url, `${root}/accounts?documentId=abc`);
    assert.deepEqual(fromFields(calls[0].body.fields), { plan: 'free', made: { count: 1 } });
    assert.equal(calls[0].auth, 'Bearer tok');
    answers.push(new Response('{"error":{"status":"FAILED_PRECONDITION"}}', { status: 400 }));
    assert.equal(await db.put('accounts/abc', { plan: 'free' }, { version: '2026-12-18T12:00:00.000001Z' }), false);
    assert.equal(calls.at(-1).url, `${root}/accounts/abc?currentDocument.updateTime=2026-12-18T12%3A00%3A00.000001Z`);
    assert.equal(calls.at(-1).method, 'PATCH');
    // too many writing one record at once: Firestore writes nothing, and it is to be read and tried again, as one that changed meanwhile is
    answers.push(new Response('{"error":{"status":"ABORTED"}}', { status: 409 }), new Response('{"error":{"status":"ABORTED"}}', { status: 409 }));
    assert.equal(await db.put('accounts/abc', { plan: 'free' }, { version: '2026-12-18T12:00:00.000001Z' }), false);
    await assert.rejects(db.put('accounts/abc', { plan: 'free' }), /ABORTED/, 'but one written whatever was there is said not to have been');
  });

  it('finds every record that has something, and reads no more of each than it is asked for', async () => {
    answers.push(Response.json([{ document: { name: `${root.slice(32)}/accounts/abc`, fields: toFields({ news: '2026-12-18', email: 'jo@example.org' }) } }, { readTime: 't1' }]));
    assert.deepEqual(await db.having('accounts', 'news', ['email']), [{ id: 'abc', data: { news: '2026-12-18', email: 'jo@example.org' } }]);
    const { url, body: { structuredQuery: query } } = calls.at(-1), news = { fieldPath: 'news' };
    assert.equal(url, `${root}:runQuery`);
    assert.deepEqual(query, { select: { fields: [news, { fieldPath: 'email' }] }, from: [{ collectionId: 'accounts' }], where: { unaryFilter: { field: news, op: 'IS_NOT_NULL' } }, orderBy: [{ field: news }] });
    const kept = new MemoryDb();
    await kept.create('accounts/abc', { news: '2026-12-18', email: 'jo@example.org', plan: 'free' });
    await kept.create('accounts/def', { email: 'kim@example.org', news: null });
    assert.deepEqual(await kept.having('accounts', 'news', ['email']), [{ id: 'abc', data: { news: '2026-12-18', email: 'jo@example.org' } }], 'as the one in memory does');
    // or all of each
    answers.push(Response.json([]));
    await db.having('accounts', 'news', null);
    assert.equal('select' in calls.at(-1).body.structuredQuery, false);
    assert.deepEqual((await kept.having('accounts', 'news', null))[0].data, { news: '2026-12-18', email: 'jo@example.org', plan: 'free' });
  });

  it('adds to sums in one write that makes the record if it is not there', async () => {
    answers.push(new Response('{}', { status: 200 }));
    assert.deepEqual(await db.add('days/2026-12-18', { spent: 75, free: 75 }), { spent: undefined, free: undefined }, 'added all the same where it does not say what they came to');
    const { url, body } = calls.at(-1);
    assert.equal(url, 'https://firestore.googleapis.com/v1/projects/pixelreel-515501/databases/pixelreel/documents:commit');
    assert.deepEqual(body.writes[0].updateMask, { fieldPaths: [] });
    assert.deepEqual(body.writes[0].updateTransforms, [{ fieldPath: 'spent', increment: { integerValue: '75' } }, { fieldPath: 'free', increment: { integerValue: '75' } }]);
    // and is told what each came to, in the order asked, so a count needs no reading back (RateLimit.claim)
    answers.push(Response.json({ writeResults: [{ updateTime: 't2', transformResults: [{ integerValue: '150' }, { integerValue: '90' }] }], commitTime: 't2' }));
    assert.deepEqual(await db.add('days/2026-12-18', { spent: 75, free: 15 }), { spent: 150, free: 90 });
  });

  it('reads back what it wrote, and refuses any other kind of record name', async () => {
    const fields = toFields({ email: 'jo@example.org', made: { period: '2026-12', count: 3 }, sent: [1, 2], gone: null, closed: true });
    answers.push(Response.json({ fields, updateTime: 't1' }), new Response('', { status: 404 }));
    assert.deepEqual(await db.get('accounts/abc'), { data: { email: 'jo@example.org', made: { period: '2026-12', count: 3 }, sent: [1, 2], gone: null, closed: true }, version: 't1' });
    assert.equal(await db.get('accounts/none'), null);
    await assert.rejects(db.get('../admin/x'), /is not a doc the database takes/);
  });
});

describe('Continue with Google', () => {
  it('goes there and back with the trip in a signed cookie, and takes only a checked address for this client and this trip', async () => {
    const sessions = new Sessions({ secret: SECRET, now: () => DAY });
    let idToken = null;
    const fetch = async () => Response.json({ id_token: idToken });
    const google = createGoogle({ clientId: 'client', clientSecret: 'secret', baseUrl: 'https://reels.example', sessions, fetch, now: () => DAY });
    const { location, cookie } = google.start('/r/abc');
    const sent = new URL(location);
    assert.equal(sent.searchParams.get('redirect_uri'), 'https://reels.example/account/google/back');
    assert.equal(sent.searchParams.get('code_challenge_method'), 'S256');
    assert.equal(sent.searchParams.get('scope'), 'openid email');
    const req = { headers: { cookie: cookie.split(';')[0] } };
    const back = (state = sent.searchParams.get('state')) => new URLSearchParams({ state, code: 'c' });
    const token = (said) => `x.${Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', sub: '1001', aud: 'client', exp: DAY / 1000 + 600, nonce: sent.searchParams.get('nonce'), email: 'jo@gmail.com', email_verified: true, ...said })).toString('base64url')}.y`;
    idToken = token({});
    assert.deepEqual(await google.finish(req, back()), { company: 'google', sub: '1001', email: 'jo@gmail.com', checked: true, back: '/r/abc', news: false });
    await assert.rejects(google.finish(req, back('another')), AccountError, 'another trip');
    await assert.rejects(google.finish({ headers: {} }, back()), AccountError, 'no cookie');
    for (const wrong of [{ aud: 'other' }, { nonce: 'other' }, { iss: 'https://evil.example' }, { exp: DAY / 1000 - 1 }, { email_verified: false }]) {
      idToken = token(wrong);
      await assert.rejects(google.finish(req, back()), AccountError, JSON.stringify(wrong));
    }
    assert.equal(backOf('https://evil.example/'), '/#make', 'and only ever back to this site');
    assert.equal(backOf('//evil.example/'), '/#make');
    assert.match(cookie, new RegExp(`^${GOOGLE_COOKIE}=`));
  });
});

describe('the website with the front door off', () => {
  it('is as it was, to the letter: no robot check, no account, no word of either', () => {
    for (const [path, name] of Object.entries(SITE_PAGES)) {
      const page = sitePage(name, 'https://reels.example', { values: { here: 'on' } }).replace(/<div class="ff" id="first-film"[\s\S]*?\n {4}<\/div>/, '');   // the film, which is the same to everybody
      if (name === 'home') assert.doesNotMatch(page, /first-film|class="ff/, 'the film, whole');
      assert.doesNotMatch(page, /data-door|id="account"|Free account|mynotes-check|challenges\.cloudflare|\{\{door/, path);
      assert.doesNotMatch(page, /for-in|for-used|left-tag|starter|next-reel|used-now|mynotes-ask|\{\{hero|\{\{just/, `${path}: nothing of the front page for somebody signed in`);
    }
    assert.equal(sitePolicy(null), SITE_POLICY);
    assert.equal(sitePolicy(null, null), SITE_POLICY);
    const privacy = sitePage('privacy', 'https://reels.example', { values: { here: 'on' } });
    assert.match(privacy, /there are no accounts, so no names or email addresses\./);
    assert.match(privacy, /your internet address is counted for up to a day\. It is never\s+written down\./);
    assert.doesNotMatch(privacy, /Cloudflare|Resend|Two small cookies|An account|sign back in/);
  });

  it('keeps its privacy page\'s words exactly where they were', () => {
    const md = readFileSync(new URL('../site/pages/privacy.md', import.meta.url), 'utf8');
    const off = privacyDoor(null);
    const filled = md.replace(/\{\{(nobody|counted|doorwho|cookies|keyscookie)\}\}/g, (all, key) => off[key]);
    assert.ok(filled.includes(`- **It never asks who you are:** there are no accounts, so no names or email addresses.
- **A count, to stop misuse:** your internet address is counted for up to a day. It is never
  written down.
- **A short note about each reel,**`));
    assert.ok(filled.includes('{{writers}}{{voice}}- **[Google Cloud]'));
    assert.ok(filled.includes('  it, and does not keep the recording.\n\n## The Pixel Reel button'));
  });
});

describe('the website with the front door on', () => {
  const door = { sitekey: TURNSTILE_TEST.passes, ways: ['google', 'facebook', 'microsoft'], signUp: true };

  it('lets Cloudflare\'s check in, and nothing else more', () => {
    const policy = sitePolicy(null, door);
    assert.match(policy, /script-src 'self' https:\/\/challenges\.cloudflare\.com;/);
    assert.match(policy, /frame-src https:\/\/challenges\.cloudflare\.com;/);
    assert.equal(policy.replace(' https://challenges.cloudflare.com', '').replace('frame-src https://challenges.cloudflare.com; ', ''), SITE_POLICY);
    assert.match(sitePolicy('G-ABC123', door), /script-src 'self' https:\/\/challenges\.cloudflare\.com https:\/\/\*\.googletagmanager\.com;/);
  });

  it('has the account panel, a way to it in the bar, and a place for the check under the box', () => {
    const home = sitePage('home', 'https://reels.example', { door, values: { here: 'on' } });
    assert.match(home, /<html lang="en-GB" data-code="[\w-]{12}" data-door="1x00000000000000000000AA">/);
    assert.match(home, /<a class="top-account" href="\/you" data-open="account"><svg class="px"[^>]*>.*?<\/svg><span class="account-tick account-in" hidden data-styled><svg class="px"[^>]*>.*?<\/svg><\/span><span class="account-out">Sign in<\/span><span class="sr-only account-in" hidden data-styled>Your account: signed in<\/span><\/a>/);
    const panel = /<dialog class="comfort account" id="account"[\s\S]*?<\/dialog>/.exec(home)[0];
    for (const words of ['Join or sign in', 'Close', 'Continue with Google', 'Continue with Facebook', 'Continue with Microsoft', 'Your email address', 'Email me a number', 'Email me about new things', 'Number from the email', 'Sign in', 'Send it again', 'Change address']) assert.ok(panel.includes(`>${words}<`), words);
    assert.match(panel, /<input type="checkbox" id="account-news">/, 'never ticked for anybody');
    assert.match(panel, /By joining you agree to our <a href="\/terms">terms<\/a>\. <a href="\/privacy">What we keep<\/a>\./);
    assert.doesNotMatch(panel, /<script|https?:\/\//, 'nothing of a company\'s runs or loads here');
    // free-to-paying F10, 23 Dec 2026: "Send me a link" opened a box for a number, and 10 readers of 12 stopped at it
    const [asks] = /(?<=<form class="account-form" id="account-email">[\s\S]*?type="submit">)[^<]+/.exec(panel), [next] = /(?<=<label for="account-digits">)[^<]+/.exec(panel);
    assert.ok(asks.includes('number') && next.startsWith('Number') && !/link/i.test(panel.replace(/ (?:id|class)="[^"]*"/g, '')), `${asks}, then ${next}`);
    assert.match(home, /<input class="account-field account-digits" id="account-digits"(?![^>]*maxlength)/, 'room for a number pasted with a space before it');
    assert.match(home, /<div class="mynotes-check" id="mynotes-check" hidden><\/div>/);
    // fresh eyes 11, 23 Dec 2026: it was still under the box when that had asked them to sign in
    assert.match(home, /<li class="promise-start"><svg[\s\S]{0,4000}?<span>No sign-up to start<\/span>/);
    // on a phone it stands in the box, beside the camera, on the first screen, and is not said again under it (29 Dec 2026)
    assert.match(home, /<span class="mynotes-start promise-start">No <span class="whole">sign-up<\/span> to start<\/span>/);
    const first = readFileSync(new URL('../site/css/first.css', import.meta.url), 'utf8');
    assert.match(first, /\n@container hero \(min-width: 22rem\) and \(max-width: 33\.99rem\) \{\n {2}:root\[data-scripts\]:not\(\[data-account="in"\], \[data-size\], \[data-font\], \[data-space\], \[data-last\], \[data-begun\]\) #make\[data-here="on"\] \{\n {4}& \.mynotes-start:not\(\[hidden\]\) \{ display: block;[^\n]*\n {4}& \.promises > \.promise-start \{ display: none; \}/);
    assert.match(readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), /\n:root\[data-last\]:not\(\[data-account="in"\]\) \.promise-start, \.promises li\[hidden\] \{ display: none; \}/);
    // nor any of them to whoever is signed in, beside a reel too: somebody who pays read "Free to try" there (25 Dec 2026)
    assert.match(readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), /\n:root\[data-account="in"\] \.promises \{ display: none; \}/);
    assert.doesNotMatch(sitePage('home', 'https://reels.example', { door: { ...door, ways: ['google'] }, values: { here: 'on' } }), /Continue with (Facebook|Microsoft)/, 'only the companies switched on');
    assert.doesNotMatch(sitePage('home', 'https://reels.example', { door: { ...door, ways: [] }, values: { here: 'on' } }), /Continue with|<span>or<\/span>/, 'and the email alone where none is');
    assert.doesNotMatch(sitePage('home', 'https://reels.example', { door, values: { here: 'off' } }), /data-door|id="account"/, 'never where no reel is made here');
  });

  it('has the front page of somebody signed in beside everybody else\'s, with four ways to begin, and some to watch', () => {
    const page = (more = {}) => sitePage('home', 'https://reels.example', { door: { ...door, ...more }, values: { here: 'on' } }), home = page();
    assert.match(home, /<h1 id="hero-title"><span class="for-out">Ask anything\. <span>Watch the answer\.<\/span><\/span><span class="for-in" hidden data-styled>What shall we make\?<\/span><span class="for-used" data-refilled hidden data-styled><\/span><\/h1>/);
    assert.match(home, /<a class="left-tag for-in" data-reels-left><\/a>\s*<button class="btn btn-gold mynotes-make"/, 'how many are left, beside Make it');
    const starters = [...home.matchAll(/data-starter="([^"]+)"><canvas class="shot" data-reel="starters" data-scene="(\d)"[^>]*><\/canvas><span>([^<]+)</g)];
    assert.deepEqual(starters.map(([, asks, scene, words]) => [asks, Number(scene), words]), STARTERS.map(([words, asks], i) => [asks, i + 1, words]));
    assert.equal(JSON.parse(readFileSync(new URL('../reels/starters/reel.json', import.meta.url), 'utf8')).scenes.length, STARTERS.length);
    assert.ok(readFileSync(new URL('../reels/starters/reel.json', import.meta.url), 'utf8') === drawnStarters(), 'each as its program draws it: npm run starters-art');
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n:root\[data-account="in"\]\[data-left="none"\] #make > \.front-watch \{ display: grid; \}/);
    const watch = /<ul class="starters front-watch"[\s\S]*?<\/ul>/.exec(home)[0];
    assert.deepEqual([...watch.matchAll(/<button class="starter" type="button" data-reel="([a-z-]+)">/g)].map(([, name]) => name), ['pension-letter', 'volcano', 'gas-meter', 'blue-sky'], 'each plays over the page, and costs nothing');
    assert.doesNotMatch(home, /Get more now/, 'nothing to buy without the till');
    assert.match(sitePage('reel', 'https://reels.example', { door, values: { here: 'on', reelid: 'abcdefghijklmnopqrstuv', reeltitle: 'Tea' } }), /<p class="watch-joined" data-quiet hidden data-styled><svg[\s\S]*?<\/svg><span>You're in\.<\/span><\/p>/);
  });

  it('says under the box what the next reel asks of whoever has just made their last without an account, and leaves them the box', () => {
    const page = (more = {}, name = 'reel') => sitePage(name, 'https://reels.example', { door: { ...door, free: { most: 5, period: 'month' }, ...more }, values: { here: 'on', reelid: 'abcdefghijklmnopqrstuv', reeltitle: 'Tea' } });
    const line = (html) => /<p class="mynotes-ask">.*<\/p>/.exec(html)[0], words = (html) => line(html).replace(/<[^>]*>/g, '');
    assert.equal(words(page()), 'Sign in to make more: 5 free reels every month. No card.');
    assert.equal(words(page({ free: null })), `${SIGN_UP_SAYS.more} No card.`);
    assert.match(line(page()), /<button class="plain-btn" type="button" data-open="account" aria-haspopup="dialog">Sign in<\/button>/);
    // four keys to join with stood in place of the box, before the reel had been watched: strangers took them for a wall (25 Dec 2026)
    const side = /<aside class="mynotes"[\s\S]*?<\/aside>/.exec(page())[0], css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.doesNotMatch(side, /Continue with|join-way/);
    assert.ok(side.indexOf('id="mynotes-says"') < side.indexOf('class="mynotes-ask"') && side.indexOf('class="mynotes-ask"') < side.indexOf('id="watch-again"'), 'over the keys that make it again, which ask the same of them');
    assert.match(css, /\n\.mynotes-ask \{ display: none;/);
    assert.match(css, /\nhtml\[data-made\]\[data-last\]:not\(\[data-account="in"\]\) \.mynotes > \.urgent\[hidden\] ~ \.mynotes-says:empty \+ \.mynotes-ask \{ display: block; \}/, 'till the box says something itself: said twice, one under the other, as they close the panel; and never under who to ring at once');
    assert.match(side, /<div class="urgent[^"]*"[^>]* hidden>[\s\S]*id="mynotes-says"/, 'whose place in the box is before it, and out of sight until it is needed');
    assert.doesNotMatch(css, /\[data-last\][^{]*\.mynotes[^{]*\{ display: none/, 'and nothing in the box makes way for it');
    assert.doesNotMatch(page({ signUp: false }), /mynotes-ask/, 'never where nobody is asked to join');
    assert.doesNotMatch(page({}, 'home'), /mynotes-ask/, 'only beside a reel');
    const kept = new Map(), device = { setItem: (key, value) => kept.set(key, value), removeItem: (key) => kept.delete(key) };
    keepLast({ last: 1790000000000 }, device);
    keepLast({ id: 'one kept ready, which counts for nothing' }, device);
    assert.equal(kept.get(LAST), '1790000000000');
    keepLast({ last: null }, device);
    assert.equal(kept.size, 0, 'the last one failed, and was given back');
    assert.doesNotThrow(() => keepLast({ last: 1 }, null));
  });

  it('puts the cards of the signed-in front page one under another where big letters need the room', () => {
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.ok(css.includes('.starters { --wide: 7.75rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, max(var(--wide), 40%)), 1fr));'));
    assert.ok(css.includes(':root[data-font="opendyslexic"] .starters { --wide: 10rem; }'), 'whose letters are wider: "wondered" ran out of its card at 320 pixels');
    assert.ok(css.includes('.starters li { display: grid; grid-template-columns: minmax(0, 1fr); }'), 'a long word never widens its card, which pushed the next off the page');
  });

  it('says on the privacy page what is new, in plain words', () => {
    const privacy = sitePage('privacy', 'https://reels.example', { door, values: { here: 'on' } });
    for (const said of ['An account, only if you make one:', 'the days you joined', 'and last signed in,', 'Cloudflare', 'checks that a person, not a robot', 'asks for a new reel or a sign-in email.', 'Google', 'Resend', 'Two small cookies', 'A code', 'does not say which reels they were', 'Reels made without an account are counted on your device too']) assert.ok(privacy.includes(said), said);
    // the one thing typed that is kept outside its own tab (keepWanted, site/js/notes.js)
    assert.match(privacy, /with your words in it\.\s+If you must sign in first, your words wait on your device, so that your reel can be made once you have\.\s+They are used for half an hour at most, and go when you next open Pixel Reel after that\./);
    assert.doesNotMatch(sitePage('privacy', 'https://reels.example', { values: { here: 'on' } }), /must sign in first|\{\{waits/);
    assert.doesNotMatch(privacy, /there are no accounts/);
    assert.ok(privacy.includes('a list of your reels, so they are on every device you sign in on'));
    assert.match(privacy, /One more cookie keeps the keys to the reels you made without an account, so that you can still\s+delete them if your browser forgets your list/);
    assert.match(privacy, /on the device it\s+was made on or any you sign in on, or ask Claude/);
    assert.match(sitePage('yours', 'https://reels.example', { door, values: { here: 'on' } }), /<p data-quiet>No reels here yet\.<\/p>[\s\S]{1,300}<p class="for-out" data-quiet><span data-out-says="Made some on another device\?">Made some on another device\?<\/span> <button class="plain-btn" type="button" data-open="account"/);
    assert.doesNotMatch(sitePage('yours', 'https://reels.example'), /another device|\{\{doorreels/);
  });

  it('never says, on any page or in any reel a page plays, that there are no accounts, nothing to sign up for, or no cookies', () => {
    // How it works, Add to your phone, the press kit and the privacy page's reel said so beside the Free account (people hunt, 18 Dec 2026)
    const untrue = /\bno accounts?\b|no sign-up(?! to start)|nothing to sign up|no email/i;
    const shown = (page) => page.replace(/<!--[\s\S]*?-->/g, '');
    const played = (page) => [...page.matchAll(/ data-reels?="([a-z0-9 -]+)"/g)].flatMap(([, names]) => names.split(' '));
    const reelWords = (name) => {
      const dir = new URL(`../reels/${name}/`, import.meta.url);
      return readFileSync(new URL(existsSync(new URL('reel.json', dir)) ? 'reel.json' : 'reel.js', dir), 'utf8');
    };
    const pages = { ...SITE_PAGES, '/r/abcdefghijklmnopqrstuv': 'reel' };
    for (const on of [door, { ...door, signUp: false }]) {
      const reels = new Set();
      for (const [path, name] of Object.entries(pages)) {
        const page = sitePage(name, 'https://reels.example', { door: on, values: { here: 'on', reelid: 'abcdefghijklmnopqrstuv', reeltitle: 'Tea' } });
        assert.doesNotMatch(shown(page), on.signUp ? untrue : /\bno accounts?\b|no email/i, `${path}, ${on.signUp ? 'asking some to sign in' : 'asking nobody'}`);
        for (const reel of played(page)) reels.add(reel);
      }
      for (const reel of reels) assert.doesNotMatch(reelWords(reel), on.signUp ? untrue : /\bno accounts?\b|no email/i, `${reel}, played with the door on`);
      assert.ok(reels.has('site-privacy-door') && !reels.has('site-privacy'), 'the privacy page plays its copy for the door');
    }
    // nor that it keeps no cookies or loads nothing from anywhere else, as the door keeps two and loads Cloudflare's check
    for (const counting of [null, 'G-ABC123']) {
      for (const [path, name] of Object.entries(pages)) {
        const page = sitePage(name, 'https://reels.example', { door, counting, values: { here: 'on', reelid: 'abcdefghijklmnopqrstuv', reeltitle: 'Tea' } });
        assert.doesNotMatch(shown(page), /no cookies|nothing loaded from anywhere else|(?<!robot check, )it loads nothing from\s+anywhere else/i, `${path}, counting ${counting ? 'on' : 'off'}`);
      }
    }
    assert.match(sitePage('privacy', 'https://reels.example', { door, counting: 'G-ABC123', values: { here: 'on' } }), /Apart from Google Analytics and Cloudflare's robot check, it loads nothing from anywhere else\./);
    // and with it off, each says what it said before, and plays the reels it played
    const off = Object.fromEntries(['how', 'app', 'press', 'privacy'].map((name) => [name, sitePage(name, 'https://reels.example', { values: { here: 'on' } })]));
    assert.match(off.how, /<p>No card needed\. No account\. No name\. No email\.<\/p>/);
    assert.match(off.app, /<meta name="description" content="[^"]*No app shop, no sign-up, and it is still free\."/);
    assert.match(off.privacy, /data-reel="site-privacy"/);
    assert.match(off.privacy, /It uses no cookies, no trackers and no adverts, and loads nothing from anywhere else\./);
    assert.match(off.how, /<p class="foot-small">No cookies\. No trackers\. Nothing loaded from anywhere else\.<\/p>/);
    assert.match(sitePage('privacy', 'https://reels.example', { counting: 'G-ABC123', values: { here: 'on' } }), /Apart from Google Analytics, it loads nothing from anywhere else\./);
  });

  it('has a copy of each reel it plays with the door on that differs from the reel only where the door changes it', () => {
    const read = (name) => JSON.parse(readFileSync(new URL(`../reels/${name}/reel.json`, import.meta.url), 'utf8'));
    for (const name of ['site-privacy']) {
      const reel = read(name), copy = read(doorReel(name, door));
      assert.notEqual(doorReel(name, door), name);
      assert.equal(doorReel(name, null), name, 'the reel itself while the door is off');
      assert.equal(copy.title, reel.title);
      const changed = reel.scenes.filter((scene) => !copy.scenes.some((same) => JSON.stringify(same) === JSON.stringify(scene)));
      assert.equal(changed.length, 1, `${name}: one scene changed or left out`);
      assert.match(JSON.stringify(changed[0]), /no accounts|nothing to sign up/i, `${name}: and it is the one that said so`);
    }
  });

  it('says in the account panel itself why it opened and what a free account gives, as the service is set', () => {
    // on a phone the panel covered the box and the box's one line of why; nowhere said what an account gives (people hunt, 18 Dec 2026)
    assert.equal(offerSays({ most: 5, period: 'month' }), '5 free reels every month.');
    assert.equal(offerSays({ most: 1, period: 'day' }), '1 free reel every day.');
    assert.equal(offerSays(null), '', 'no allowance set, so no number said');
    assert.equal(panelSays(SIGN_UP_SAYS.more, offerSays({ most: 5, period: 'month' })), 'Sign in to make more: 5 free reels every month.');
    assert.equal(panelSays(SIGN_UP_SAYS.one, offerSays({ most: 3, period: 'day' })), 'Sign in to make one: 3 free reels every day.');
    assert.equal(panelSays(SIGN_UP_SAYS.more, ''), SIGN_UP_SAYS.more);
    assert.equal(panelSays('', '5 free reels every month.'), '5 free reels every month.', 'opened from the menu');
    const panel = (free) => /<dialog class="comfort account" id="account"[^>]*>/.exec(sitePage('home', 'https://reels.example', { door: { ...door, free }, values: { here: 'on' } }))[0];
    assert.match(panel({ most: 40, period: 'month' }), / data-offer="40 free reels every month\."/);
    // access hunt F3, 18 Dec 2026: the line was written before the panel opened, so a screen reader heard only "Free account, dialog"
    assert.match(panel(null), / aria-labelledby="account-title" aria-describedby="account-top"/, 'and a screen reader says that line as it opens');
    assert.doesNotMatch(panel(null), /data-offer/);
  });

  /**
   * A page with the account panel as the service makes it, and only what startDoor touches, its fetch answered by
   * `answer(path)` (which may throw, as a fetch with no signal does) and the browser `online` or not. Each event the page
   * fires is in `fired`; `put()` puts the real globals back.
   */
  function accountPage(answer, { online = true, cloudflare = true, seen = null, session = new Map(), hash = '', reels = [], userAgent = '' } = {}) {
    const html = sitePage('home', 'https://reels.example', { door: { ...door, free: { most: 5, period: 'month' } }, values: { here: 'on' } });
    const dialogTag = /<dialog class="comfort account" id="account"[^>]*>/.exec(html)[0];
    const brought = [];   // what was brought into sight, by its id
    const handlers = new Map();
    const element = (id) => ({
      id, hidden: false, textContent: '', value: '', open: false, dataset: {},
      addEventListener(type, handler) { handlers.set(`${id} ${type}`, handler); },
      focus() { globalThis.document.activeElement = this; }, select() {}, showModal() { this.open = true; }, scrollIntoView() { brought.push(id); },
      close() { this.open = false; handlers.get(`${id} close`)?.(); },
      querySelector: () => element(`${id} button`),
      classList: { on: new Set(), toggle(name, is) { this.on[is ? 'add' : 'delete'](name); }, contains(name) { return this.on.has(name); } }, children: [], replaceChildren(...given) { this.children = given; }
    });
    const ids = [...html.matchAll(/ id="(account[a-z-]*)"/g)].map(([, id]) => id);
    const elements = new Map(ids.map((id) => [id, element(id)]));
    elements.get('account-says').parentElement = elements.get('account-top');
    elements.get('account').dataset.offer = /data-offer="([^"]*)"/.exec(dialogTag)[1];
    const asked = [], fired = [], body = { id: 'body' };
    // the keys to the panel, in the bar and the menu, and what this device remembers of being signed in (`seen`)
    const keys = ['bar', 'menu'].map((where) => ({
      href: '/you', said: {},
      setAttribute(name, how) { this.said[name] = how; }, removeAttribute(name) { delete this.said[name]; },
      addEventListener(type, handler) { handlers.set(`${where}-key ${type}`, handler); }
    }));
    // and each way in with a company, as the page is sent
    const companies = [...html.matchAll(/ id="(account-[a-z]+)" data-way="([a-z]+)"/g)].map(([, id, way]) => Object.assign(elements.get(id), { dataset: { way }, remove() { this.gone = true; elements.delete(id); } }));
    const stored = new Map(seen ? [[ACCOUNT_SEEN, seen]] : []);
    const kept = Object.fromEntries(['document', 'location', 'history', 'turnstile', 'fetch', 'dispatchEvent', 'addEventListener', 'localStorage', 'sessionStorage', 'navigator'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
    const set = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }), looks = [], shows = [];
    set('document', {
      documentElement: { dataset: { door: door.sitekey } }, getElementById: (id) => elements.get(id) ?? null, body, activeElement: body, addEventListener: (type, handler) => { if (type === 'visibilitychange') looks.push(handler); }, dispatchEvent() {},
      querySelectorAll: (selector) => (selector === '[data-open="account"]' ? keys : selector === 'a[data-way]' ? companies : selector === 'a[data-way="google"]' ? companies.filter(({ dataset }) => dataset.way === 'google') : []),
      // Cloudflare's script, where it is not loaded yet (`cloudflare` false), is refused, as with no signal
      createElement: () => { const heard = {}; return { addEventListener: (type, handler) => { heard[type] = handler; }, remove() {}, heard }; },
      head: { append: (script) => setTimeout(() => script.heard.error(), 1) }
    });
    set('location', { hash, pathname: '/', search: '' });
    const addresses = [];
    set('history', { replaceState: (state, title, address) => { addresses.push(address); } });
    // a check loaded answers at once with a token
    let settings = null;
    set('turnstile', cloudflare ? { render: (container, given) => { settings = given; return 1; }, reset() {}, execute() { settings.callback('token'); } } : undefined);
    set('dispatchEvent', (event) => { if (event.type !== WORDS_FORGOTTEN) fired.push(event.detail); return true; });
    set('addEventListener', (type, handler) => { handlers.set(`window ${type}`, handler); if (type === 'pageshow') shows.push(handler); });
    set('localStorage', { getItem: (key) => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, String(value)), removeItem: (key) => stored.delete(key), key: (i) => [...stored.keys()][i] ?? null, get length() { return stored.size; } });
    // this tab's own, which a reload keeps: give the same `session` to the page reloaded
    set('sessionStorage', { getItem: (key) => session.get(key) ?? null, setItem: (key, value) => session.set(key, String(value)), removeItem: (key) => session.delete(key), key: (i) => [...session.keys()][i] ?? null, get length() { return session.size; } });
    set('navigator', { onLine: online, userAgent });
    const bodies = [];
    set('fetch', async (path, init) => {
      if (path === '/account/reels') return Response.json({ of: 'jo', reels, gone: [] });   // kept with the account (together.test.js): asked for whenever somebody is signed in
      asked.push(path);
      bodies.push([path, init?.body ? JSON.parse(init.body) : null]); return answer(path);
    });
    const put = () => {
      for (const [name, was] of Object.entries(kept)) {
        if (was) Object.defineProperty(globalThis, name, was);
        else delete globalThis[name];
      }
    };
    // true where the page's own script took the press, and false where it is left to go where it leads
    const press = async (id, type = 'click') => {
      let taken = false;
      await handlers.get(`${id} ${type}`)({ preventDefault() { taken = true; } });
      await new Promise((done) => setTimeout(done, 10));
      return taken;
    };
    const shownIn = () => globalThis.document.documentElement.dataset.account;
    // something another tab did: `key` changed in localStorage, as the browser tells every other tab
    const elsewhere = async (key) => { handlers.get('window storage')?.({ key, newValue: stored.get(key) ?? null }); await new Promise((done) => setTimeout(done, 10)); };
    // come back to, from another tab or another app (`how` 'seen'), or by the browser's Back, which kept it whole ('back')
    const comeBack = async (how) => {
      globalThis.document.visibilityState = 'visible';
      for (const handler of how === 'back' ? shows : looks) handler({ persisted: true });
      await new Promise((done) => setTimeout(done, 10));
    };
    return { brought, elements, keys, asked, bodies, fired, press, put, body, shownIn, stored, session, addresses, handles: (what) => handlers.has(what), elsewhere, comeBack, says: elements.get('account-says') };
  }
  const signedInAnswer = (path) => {
    if (path === '/account/in') return Response.json({ signedIn: true, email: 'jo@example.org' });
    if (path === '/account') return Response.json({ signedIn: true, email: 'jo@example.org', plan: 'free', left: 4, period: 'month' });
    return Response.json({}, { status: 404 });
  };

  // his daughter signed in over him within a minute, and what he had typed was in the box still (24 Dec 2026)
  it('lets go of what somebody else signed in here typed, as soon as it knows whose account it is', async () => {
    const session = new Map(), page = accountPage((path) => (path === '/account' ? Response.json({ signedIn: true, email: 'jo@example.org', of: 'jo', left: 4, period: 'month' }) : signedInAnswer(path)), { seen: 'in', session });
    try {
      const now = Date.now(), box = 'pixelreel-notes:make', words = (more) => JSON.stringify({ at: now, words: ['How do I tell my daughter?'], ...more });
      page.stored.set('pixelreel-mine-with', JSON.stringify({ of: 'dad', ids: [], gone: [], at: now }));
      session.set(box, words({ theirs: now }));
      startDoor();
      await new Promise((done) => setTimeout(done, 60));
      assert.equal(session.has(box), false);
      assert.equal(JSON.parse(page.stored.get('pixelreel-mine-with')).of, 'jo');
    } finally {
      page.put();
    }
  });

  // a school's filter answers in the site's place with a page of its own, and says that all is well: it said "Sent to undefined"
  // over a box for a number that never came (24 Dec 2026)
  it('takes no answer but the service\'s own for a yes: a filter\'s page, half an answer, or none', async () => {
    const page200 = '<!doctype html><title>Blocked</title>', wrong = [page200, '', '{"sent":true,"to":"jo@exa'];
    for (const body of wrong) {
      const page = accountPage((path) => (path === '/account' ? Response.json({ signedIn: false }) : new Response(body, { status: 200 })));
      try {
        startDoor().signUp(SIGN_UP_SAYS.more);
        page.elements.get('account-address').value = 'jo@example.org';
        await page.press('account-email', 'submit');
        assert.doesNotMatch(page.says.textContent, /undefined|Sent/);
        assert.equal(page.elements.get('account-address-says').textContent, ROBOT_SAYS.check);
        assert.equal(page.elements.get('account-number').hidden, true, 'no box for a number that will never come');
        page.elements.get('account-digits').value = '123456';
        await page.press('account-number', 'submit');
        assert.deepEqual([page.fired, page.elements.get('account-digits-says').textContent], [[], ROBOT_SAYS.unreached], 'nor signed in by it');
      } finally {
        page.put();
      }
    }
  });

  // 24 Dec 2026: having pressed Get 80, people read "Then you can get 80 new films a month. No card." and wondered whether they had pressed the right key
  it('says what they are signing in to buy, over the ways in, until the number is on its way', async () => {
    const page = accountPage((path) => (path === '/account' ? Response.json({ signedIn: false }) : path === '/account/email' ? Response.json({ sent: true, to: 'jo@example.org' }) : Response.json({}, { status: 404 })));
    const ticket = { textContent: '80 reels £6 a month' }, top = page.elements.get('account-top'), shown = () => [top.classList.contains('account-ticket'), ...top.children.map((one) => one.textContent ?? one)];
    try {
      const front = startDoor(), said = 'Sign in first. Nothing is paid yet.';
      front.signUp('', { said, to: ticket });
      assert.deepEqual(shown(), [true, ticket.textContent, said]);
      front.signUp(SIGN_UP_SAYS.more);
      assert.deepEqual(shown(), [false, 'Sign in to make more: 5 free reels every month.'], 'nobody buying anything has none');
    } finally {
      page.put();
    }
  });

  it('opens its panel from the box with that line, and goes once they are signed in, when its keys lead to their account', async () => {
    const page = accountPage((path) => (path === '/account' && !page.asked.includes('/account/in') ? Response.json({ signedIn: false }) : signedInAnswer(path)));
    try {
      const front = startDoor();
      assert.deepEqual(page.keys.map(({ said }) => said), Array(2).fill({ role: 'button', 'aria-haspopup': 'dialog' }), 'links to the account, but a press of one opens the panel, and it says so');
      assert.equal(await page.press('bar-key'), true);
      assert.ok(page.elements.get('account').open);
      front.signUp(SIGN_UP_SAYS.more);
      assert.equal(page.says.textContent, 'Sign in to make more: 5 free reels every month.');
      await page.press('account-number', 'submit');
      assert.deepEqual(page.asked, ['/account', '/account', '/account/in', '/account'], 'asked as the page opened too, as this device has not been seen signed out, and by the press');
      assert.equal(page.elements.get('account').open, false, 'back where they were, with no account in the way of what they had asked for');
      assert.deepEqual(page.fired, [{ signedIn: true, here: true }], 'and the page is told, once');
      assert.deepEqual(page.keys.map(({ said }) => said), [{}, {}], 'the links they are');
      assert.equal(await page.press('bar-key'), false, 'so the browser goes to it');
      assert.equal(page.elements.get('account').open, false);
    } finally {
      page.put();
    }
  });

  it('tells the page it is signed in as it comes back from a company, and not where it was signed in all along', async () => {
    for (const [seen, hash, fired] of [[null, '', [{ signedIn: true, here: false }]], ['in', '', []], ['in', '#in=google', [{ signedIn: true, here: true }]]]) {
      const page = accountPage(signedInAnswer, { seen, hash });
      try {
        startDoor();
        await new Promise((done) => { setTimeout(done, 10); });
        assert.deepEqual(page.fired, fired, `seen ${seen} here last, at ${hash || 'no more than the page'}`);
      } finally {
        page.put();
      }
    }
  });

  // with any other tab of the site open, or opened while they were at Google, that tab asked the service before they were in, and wrote
  // that this device was signed out: the page they came back to never asked, and said Sign in over somebody signed in (24 Dec 2026)
  it('shows somebody back from a company signed in, whatever another tab has written meanwhile', async () => {
    for (const company of Object.keys(COMPANIES)) {
      const page = accountPage(signedInAnswer, { seen: 'out', hash: `#in=${company}` });
      try {
        startDoor();
        assert.equal(page.shownIn(), 'in', `${company}: at once`);
        await new Promise((done) => { setTimeout(done, 10); });
        assert.deepEqual([page.shownIn(), page.stored.get(ACCOUNT_SEEN), page.asked], ['in', 'in', ['/account']], 'and the service, asked, says the same, for the next page and every other tab');
        assert.deepEqual([page.fired, page.addresses, page.elements.get('account').open], [[{ signedIn: true, here: true }], ['/#make'], false], 'the page goes on with what it was in the middle of, at its own address');
      } finally {
        page.put();
      }
    }
    // an address like it, sent to somebody who is not signed in, signs nobody in and says so
    const sent = accountPage(() => Response.json({ signedIn: false }), { seen: 'out', hash: '#in=google' });
    try {
      startDoor();
      await new Promise((done) => { setTimeout(done, 10); });
      assert.deepEqual([sent.shownIn(), sent.stored.get(ACCOUNT_SEEN), sent.fired], ['out', 'out', []]);
    } finally {
      sent.put();
    }
  });

  it('leaves what other tabs go by alone as somebody goes to a company, so that none asks before they are in', async () => {
    const page = accountPage(() => Response.json({ signedIn: false }));
    try {
      startDoor();
      await new Promise((done) => { setTimeout(done, 10); });
      for (const company of Object.keys(COMPANIES)) assert.equal(globalThis.document.getElementById(`account-${company}`)?.href, `/account/${company}?back=%2F%23make`, company);
      await page.press('bar-key');
      const asked = page.asked.length;
      for (const company of Object.keys(COMPANIES)) if (page.handles(`account-${company} click`)) await page.press(`account-${company}`);
      assert.deepEqual([page.stored.get(ACCOUNT_SEEN), page.asked.length], ['out', asked]);
    } finally {
      page.put();
    }
  });

  it('keeps how many reels are left on this device, for the next page to be drawn with, and forgets it with the account', async () => {
    const back = Date.now() + 9 * 24 * 60 * 60_000;
    const page = accountPage((path) => (path === '/account' ? Response.json({ signedIn: true, email: 'jo@example.org', left: 0, most: 5, period: 'month', back }) : Response.json({ signedIn: false })), { seen: 'in' });
    try {
      const front = startDoor();
      await new Promise((done) => { setTimeout(done, 10); });
      const kept = JSON.parse(page.stored.get(REELS_LEFT));
      assert.deepEqual([kept.none, kept.until, kept.says['reels-left']], [true, back, '0 reels left']);
      assert.doesNotMatch(page.stored.get(REELS_LEFT), /jo@/, 'never whose they are');
      assert.equal(globalThis.document.documentElement.dataset.left, 'none');
      await front.leave();
      assert.deepEqual([page.stored.has(REELS_LEFT), globalThis.document.documentElement.dataset.left], [false, undefined]);
    } finally {
      page.put();
    }
  });

  it('gives the way to more after "all made" only where there is more to be had', () => {
    const said = (dataset, root = {}) => {
      const put = [], doc = { documentElement: { dataset: root }, getElementById: (id) => (id === 'account' ? { dataset } : null), createElement: () => ({}) };
      sayPlans({ append: (...what) => put.push(...what) }, doc);
      return put.map((one) => one.href ?? one);
    };
    assert.deepEqual([said({ till: '' }), said({}), said({ till: '' }, { nomore: 'yes' })], [[' ', '/plans'], [], []]);
  });

  it('says how many reels are left beside Make it, and with none when more come', () => {
    const now = Date.parse('2026-12-20T10:00:00Z'), back = Date.parse('2027-01-01T00:00:00Z'), at = { now, zone: 'Europe/London' };
    assert.deepEqual(leftHere({ left: 2, most: 3, period: 'month', back }, at), { none: false, paid: false, more: false, until: back, says: {
      'reels-left': '2 reels left', refilled: '3 more on 1 January', used: 'You made all 3 this month.',
      'left-says': '2 reels left this month', 'left-more': '3 more on 1 January.', 'plan-more': '', 'plan-name': 'Free', 'plan-most': '3', 'plan-period': 'month'
    } });
    const paid = leftHere({ left: 1, most: 20, period: 'paid', back, called: 'Big' }, at), one = paid.says;
    assert.equal(one['reels-left'], '1 reel left', 'of what, too: "40 left" beside the button said nothing to four fresh readers (23 Dec 2026)');
    assert.deepEqual([one['left-says'], one['plan-name'], one['plan-most'], one['plan-period'], paid.paid, paid.more], ['1 reel left this month', 'Big', '20', 'month', true, false], 'a plan paid for, by its name');
    // fresh eyes 6, 23 Dec 2026: somebody who had stopped paying was still told that a hundred more came
    const last = (left) => { const { says } = leftHere({ left, most: 20, period: 'paid', back, called: 'Big', then: 3 }, at); return [says['left-says'], says['left-more'], says.refilled]; };
    assert.deepEqual(last(20), ['20 reels left, until the end of 31 December', '', '3 more on 1 January']);
    assert.deepEqual(last(0), ['No reels left this month', '3 more on 1 January.', '3 more on 1 January']);
    // "until 5 February" was read on that morning as all of that day, and it was over at 10:13; and "from 4 pm tomorrow" was drawn from here the next morning (25 Dec 2026)
    const ending = Date.parse('2026-12-21T10:13:00Z'), stopped = (then) => leftHere({ left: 5, most: 20, period: 'paid', back: ending, called: 'Big', then: 3 }, { now: then, zone: 'Europe/London' });
    assert.deepEqual([now - 3 * 86_400_000, now, ending - 3_600_000].map((then) => stopped(then).says['left-says']), ['5 reels left, until 10:13 am on 21 December', '5 reels left, until 10:13 am tomorrow', '5 reels left, until 10:13 am']);
    // one that ends at midnight said "until the end of m 11:59 pm tomorrow" on the day before its last, and an hour of London's clock was read in New York with no place named (26 Dec 2026)
    const night = (then, zone, kept) => leftHere({ left: 5, most: 20, period: 'paid', back: Date.parse('2026-12-21T00:00:00Z'), called: 'Big', then: 3, zone: kept }, { now: Date.parse(then), zone }).says['left-says'];
    assert.deepEqual(['2026-12-18T12:00:00Z', '2026-12-19T12:00:00Z', '2026-12-20T12:00:00Z'].map((then) => night(then, 'Europe/London', 'Europe/London')), ['5 reels left, until the end of 20 December', '5 reels left, until the end of 20 December', '5 reels left, until midnight']);
    assert.equal(leftHere({ left: 5, most: 20, period: 'paid', back: ending, called: 'Big', then: 3, zone: 'Europe/London' }, { now: now - 3 * 86_400_000, zone: 'America/New_York' }).says['left-says'], '5 reels left, until 21 December');
    assert.deepEqual([now, ending - 3_600_000].map((then) => [stopped(then).until, stopped(then).turns]), [[ending, new Date(now).setHours(24, 0, 0, 0)], [ending, undefined]], 'and "tomorrow" is kept no longer than today, though what is left is');
    const sold = [2, 1, 0].map((left) => leftHere({ left, most: 3, period: 'month', back, more: { reels: 20, price: '£1' } }, at));
    assert.deepEqual(sold.map(({ says, more }) => [says['left-says'], says['plan-more'], more]), [['2 free reels left this month', 'Get 20 for £1 a month.', true], ['1 free reel left this month', 'Get 20 for £1 a month.', true], ['No free reels left this month', 'Get 20 for £1 a month.', true]], 'and what more costs, where there is more to buy');
    assert.equal(leftHere({ left: 0, most: 3, period: 'month', back }, at).none, true);
    assert.deepEqual([leftHere({ left: 0, most: 20, period: 'paid', back, nomore: true }, at).nomore, leftHere({ left: 0, most: 20, period: 'paid', back }, at).nomore], [true, undefined], 'where there is nothing more to buy');
    assert.equal(leftHere({ left: 0, most: 4, period: 'day', back: Date.parse('2026-12-21T00:00:00Z') }, at).says.refilled, '4 more from midnight');
    assert.equal(leftHere({ left: 0, most: 4, period: 'day', back }, at).says.used, 'You made all 4 today.');
    const late = leftHere({ left: 0, most: 9, period: 'paid' }, at);   // a month past its end, waiting on its card
    assert.deepEqual([late.says.refilled, late.until > now], ['No new reels left', true]);
    // whoever's card did not pay was told by one email, and by a page they had no reason to open (25 Dec 2026)
    const refused = ['card', 'bank'].map((late) => leftHere({ left: 4, most: 9, period: 'paid', called: 'Big', late }, at));
    assert.deepEqual(refused.map(({ late, says }) => [late, says['reels-left'], says['late-do'], says.used, says['left-more'], says['left-says']]), [[true, 'Change your card', 'Change your card', 'Your card did not pay.', 'Your card did not pay.', '4 reels left this month'], [true, 'Say yes to your bank', 'Say yes to your bank', 'Your bank wants to check it is you.', 'Your bank wants to check it is you.', '4 reels left this month']]);
    assert.equal(leftHere({ signedIn: true, email: 'jo@example.org' }), null, 'no allowance, so nothing to say');
    assert.equal(leftHere(null), null);
  });

  // access hunt F1, 18 Dec 2026: a computer showed no way to the account at all, and nothing said whether it was signed in
  it('marks the keys to the panel, in the bar and the menu, signed in or out, and remembers it on this device', async () => {
    const tick = () => new Promise((done) => { setTimeout(done, 10); });
    let inNow = false;
    const page = accountPage((path) => {
      if (path === '/account/in') inNow = true;
      if (path === '/account/out') inNow = false;
      return inNow ? signedInAnswer(path) : Response.json({ signedIn: false });
    });
    try {
      const front = startDoor();
      await tick();
      assert.deepEqual(page.asked, ['/account'], 'never seen here: asked as the page opens');
      assert.deepEqual([page.shownIn(), page.stored.get(ACCOUNT_SEEN)], ['out', 'out']);
      await page.press('account-number', 'submit');
      assert.deepEqual([page.shownIn(), page.stored.get(ACCOUNT_SEEN)], ['in', 'in'], 'signed in');
      page.stored.set(PRESSES, JSON.stringify([{ print: 'a', word: 'b', at: Date.now() }]));
      await front.leave();
      assert.deepEqual([page.shownIn(), page.stored.get(ACCOUNT_SEEN)], ['out', 'out'], 'signed out');
      assert.equal(page.stored.get(PRESSES), '[]', 'and whoever is next on this device is not shown a reel of theirs whose answer was lost');
    } finally {
      page.put();
    }
    for (const [seen, asked, shown] of [['out', [], 'out'], ['in', ['/account'], 'in']]) {
      const again = accountPage(signedInAnswer, { seen });
      try {
        startDoor();
        assert.equal(again.shownIn(), shown, `seen ${seen} here last: shown so as the page opens`);
        await tick();
        assert.deepEqual(again.asked, asked, seen === 'out' ? 'not asked: signed out here last' : 'and asked, in case it has run out');
      } finally {
        again.put();
      }
    }
    const lapsed = accountPage(() => Response.json({ signedIn: false }), { seen: 'in' });
    try {
      startDoor();
      await tick();
      assert.deepEqual([lapsed.shownIn(), lapsed.stored.get(ACCOUNT_SEEN)], ['out', 'out'], 'a sign-in that has run out is shown as out');
    } finally {
      lapsed.put();
    }
  });

  // access hunt F2, 18 Dec 2026: signed in, the keyboard was on the page itself (the number's field, which had it, was gone),
  // and closing the panel left it at the top of the page, nine presses of Tab from the box's Make it that had asked for it
  it('gives the keyboard back to the button that asked for the panel once signed in, never to the page', async () => {
    const page = accountPage(signedInAnswer);
    try {
      const front = startDoor();
      const make = { id: 'mynotes-make', isConnected: true, getClientRects: () => [{}], focus() { globalThis.document.activeElement = this; } };
      front.signUp(SIGN_UP_SAYS.more, { from: make });
      globalThis.document.activeElement = page.body;   // where the browser puts it back: the page, as Make it was off when the panel opened
      await page.press('account-number', 'submit');
      assert.equal(page.elements.get('account').open, false);
      assert.equal(globalThis.document.activeElement, make, 'back on Make it');
      const bar = { id: 'top-account', isConnected: true, focus() { globalThis.document.activeElement = this; } };
      front.signUp(SIGN_UP_SAYS.more, { from: make });
      globalThis.document.activeElement = bar;   // the browser had somewhere to put it back: it stays there
      page.elements.get('account').close();
      assert.equal(globalThis.document.activeElement, bar);
    } finally {
      page.put();
    }
  });

  it('takes the reels their account has off the device as they sign out, and says where they are', async () => {
    const reel = { id: 'abcdefghijklmnopqrstuv', title: 'Why the sky is blue', name: '', key: 'its-key', made: Date.now(), seen: 0 };
    const page = accountPage((path) => (path === '/account' ? signedInAnswer(path) : Response.json({ signedIn: false })), { seen: 'in', reels: [reel] });
    const soon = () => new Promise((done) => { setTimeout(done, 50); });
    try {
      const front = startDoor();
      await soon();
      assert.deepEqual(JSON.parse(page.stored.get('pixelreel-mine')), [reel], 'made on another device, and here now');
      assert.deepEqual(await front.leave(), { out: true, said: 'Signed out, here and on your other devices. Your reels are with your account.' });
      assert.deepEqual(JSON.parse(page.stored.get('pixelreel-mine')), []);
    } finally {
      page.put();
    }
  });

  // 24 Dec 2026: signed in on a library's computer, and signed out on a phone to put that right. The computer said Sign in, and still
  // listed every reel, with Delete, for whoever sat down at it next. Some were left so before this was mended: seen as signed out already
  describe('somebody who signed out on another device', () => {
    const soon = () => new Promise((done) => { setTimeout(done, 60); });
    const reel = (id, more) => ({ id, title: 'Why the sky is blue', name: '', key: 'its-key', made: Date.now(), seen: 0, ...more });
    const theirs = reel('abcdefghijklmnopqrstuv'), only = reel('bcdefghijklmnopqrstuvw', { made: theirs.made - 1000 }), box = `${TAB_WORDS_AT.box}make`;   // the older of the two, however fast this goes: the list is newest first
    /** Opens the page on a device with theirs on it, and one reel their account has not got, and says what is there after `work`. */
    const after = async (answer, { work = async () => {}, ...given } = {}) => {
      const session = new Map(), page = accountPage(answer, { seen: 'in', session, ...given }), had = Object.getOwnPropertyDescriptor(globalThis, 'caches');
      const files = new Set([theirs, only].flatMap(({ id }) => [`/r/${id}`, `/r/${id}/play.json`]));
      Object.defineProperty(globalThis, 'caches', { configurable: true, value: { open: async () => ({
        match: async () => Response.json({ title: 'Why the sky is blue' }), keys: async () => [...files].map((path) => ({ url: `https://reels.example${path}` })), delete: async ({ url }) => files.delete(new URL(url).pathname)
      }) } });
      try {
        page.stored.set('pixelreel-mine', JSON.stringify([theirs, only]));
        page.stored.set('pixelreel-mine-with', JSON.stringify({ of: 'jo', ids: [theirs.id], gone: [], at: Date.now() }));
        session.set(box, JSON.stringify({ at: Date.now(), words: ['How do I tell my daughter?'], theirs: Date.now() }));
        page.stored.set(PRESSES, JSON.stringify([{ print: 'p', word: 'w', at: Date.now() }]));
        const front = startDoor();
        await work(front);
        await soon();
        return {
          shown: page.shownIn(), listed: JSON.parse(page.stored.get('pixelreel-mine')).map(({ id }) => id), whose: page.stored.has('pixelreel-mine-with'),
          typed: session.has(box), presses: JSON.parse(page.stored.get(PRESSES)).length, kept: [...files].filter((path) => path.endsWith('play.json')).map((path) => path.split('/')[2]), fired: page.fired.filter(Boolean)   // the list drawn again says nothing
        };
      } finally {
        page.put();
        if (had) Object.defineProperty(globalThis, 'caches', had); else delete globalThis.caches;
      }
    };
    const out = () => Response.json({ signedIn: false });
    const gone = { shown: 'out', listed: [only.id], whose: false, typed: false, presses: 0, kept: [only.id], fired: [{ signedIn: false, here: false }] };

    it('has nothing of theirs left on this one, as Sign out here leaves it, but a reel their account has not got', async () => {
      assert.deepEqual(await after(out), gone, 'found out as the page opened');
      assert.deepEqual(await after(out, { seen: 'out' }), gone, 'shown as signed out here already, with theirs still on it');
      const later = (path) => (path === '/account/close' ? Response.json({ error: CLOSE_NOT_IN_SAYS, signedIn: false }, { status: 401 }) : signedInAnswer(path));
      assert.deepEqual(await after(later, { reels: [theirs], work: async (front) => { await soon(); await front.leave({ closing: true }); } }), { ...gone, fired: [{ signedIn: false, here: true }] }, 'found out as they pressed Close account');
    });

    it('leaves a film they saved on a phone where it is, for the flight it was saved for, and takes the rest', async () => {
      const phone = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' };
      assert.deepEqual(await after(out, phone), { ...gone, listed: [theirs.id, only.id], kept: [theirs.id, only.id] });
      const pressed = await after((path) => (path === '/account/out' ? out() : signedInAnswer(path)), { ...phone, reels: [theirs], work: async (front) => { await soon(); await front.leave(); } });
      assert.deepEqual(pressed.kept, [only.id], 'but Sign out pressed on the phone itself takes that too');
    });

    // and a phone let go of everything as its owner signed out of a library's computer, a film saved for a flight with it, and said nothing
    it('is told so, here and where they come to look for their reels, until they are in again', async () => {
      const elsewhere = () => Response.json({ signedIn: false, elsewhere: true }), said = [{ dataset: { outSays: 'Have an account?' }, textContent: 'Have an account?' }, { dataset: { outSays: 'Sign in on both', outElsewhere: 'Sign in' }, textContent: 'Sign in on both' }];
      let kept;
      const look = () => { const { querySelectorAll } = globalThis.document; globalThis.document.querySelectorAll = (selector) => (selector === '[data-out-says]' ? said : querySelectorAll(selector)); };
      const on = async (answer, given = {}) => { const page = accountPage(answer, given); look(); try { for (const [key, value] of kept ?? []) page.stored.set(key, value); startDoor(); await soon(); kept = [...page.stored].filter(([key]) => [OUT_ELSEWHERE, KEPT_BEFORE].includes(key)); return page.fired.filter(Boolean); } finally { page.put(); } };
      assert.deepEqual((await after(elsewhere)).fired, [{ signedIn: false, here: false, elsewhere: true }], 'the box says it, where their words were');
      kept = [['pixelreel-mine-with', JSON.stringify({ of: 'jo', ids: [], gone: [], at: Date.now() })]];
      await on(elsewhere, { seen: 'in' });
      assert.deepEqual(said.map((el) => el.textContent), [ELSEWHERE_SAYS.out, 'Sign in'], 'and words that have others for it say those');
      said[0].textContent = 'Have an account?';   // the next page
      await on(out, { seen: 'out' });
      assert.equal(said[0].textContent, ELSEWHERE_SAYS.out);
      await on(signedInAnswer, { seen: 'in' });
      assert.deepEqual(kept, [], 'in again, it is done with');
    });

    it('is not taken to have done so where the service could not be asked, or said nothing that can be read', async () => {
      const all = { listed: [theirs.id, only.id], whose: true, typed: true, presses: 1, kept: [theirs.id, only.id], fired: [] };
      for (const answer of [() => { throw new TypeError('Failed to fetch'); }, () => Response.json({ error: DOOR_LOST_SAYS }, { status: 503 }), () => new Response('<p>Blocked</p>')]) assert.deepEqual(await after(answer), { shown: 'in', ...all });
      assert.deepEqual(await after(out, { hash: '#signin=a-code' }), { shown: 'out', ...all }, 'nor lets go of what they asked for as the link in their email signs them in again');
    });
  });

  // The line dropped just as Yes, delete it was pressed: the account went, and its page said "Your account is still here." and lost the list of every reel they had left up (25 Dec 2026)
  describe('an account deleted, whose answer never came', () => {
    const soon = () => new Promise((done) => { setTimeout(done, 60); }), reel = { id: 'abcdefghijklmnopqrstuv', title: 'Why the sky is blue', name: '', key: 'its-key', made: 1000, seen: 0 };
    /** The page of somebody signed in with one reel: what comes of `work`, where /account answers as `later` says once closing was asked for, and that as `close` does. */
    const after = async ({ later, close = () => { throw new TypeError('Failed to fetch'); }, marked = null, seen = 'in', work = (front) => front.leave({ closing: true }) }) => {
      let asked = Boolean(marked);
      const page = accountPage((path) => { if (path === '/account/close') { asked = true; return close(); } return path === '/account' && asked ? later() : signedInAnswer(path); }, { seen });
      try {
        page.stored.set('pixelreel-mine', JSON.stringify([reel]));
        page.stored.set('pixelreel-mine-with', JSON.stringify({ of: 'jo', ids: [reel.id], gone: [], at: Date.now() }));
        if (marked) page.stored.set('pixelreel-to-close', JSON.stringify({ of: marked, at: Date.now() }));
        const front = startDoor();
        await soon();
        const said = await work(front);
        await soon();
        return { said, reels: JSON.parse(page.stored.get('pixelreel-mine')).length, shown: page.shownIn(), marked: page.stored.has('pixelreel-to-close') };
      } finally {
        page.put();
      }
    };
    const closed = () => Response.json({ signedIn: false, closed: 'jo' }), out = () => Response.json({ signedIn: false }), lost = () => { throw new TypeError('Failed to fetch'); };
    const deleted = { said: { out: true, closed: true, unheard: true, said: OUT_SAYS.close }, reels: 1, shown: 'out', marked: false };

    it('is said to be deleted, and leaves their reels on the device, once the service says so', async () => {
      assert.deepEqual(await after({ later: closed }), deleted);
      assert.deepEqual(await after({ later: closed, close: () => new Response('<p>Blocked</p>') }), deleted, 'nor a page of somebody else\'s, in the place of the answer');
    });

    it('is never said to be there, or gone, where nobody can say which', async () => {
      for (const later of [lost, out]) {
        const { said, reels, marked } = await after({ later });
        assert.deepEqual([said, reels, marked], [{ out: false, said: UNSURE_SAYS }, 1, true]);
      }
    });

    it('is said to be deleted where Yes is pressed again, and not to somebody who never pressed it here', async () => {
      const again = { close: () => Response.json({ error: CLOSE_NOT_IN_SAYS, signedIn: false, closed: 'jo' }, { status: 401 }), later: () => signedInAnswer('/account') };
      assert.deepEqual(await after({ ...again, marked: 'jo' }), deleted);
      const { said, reels } = await after(again);
      assert.deepEqual([said, reels], [{ out: true, said: CLOSE_NOT_IN_SAYS }, 0]);
    });

    it('leaves the reels on the device Yes was pressed on as another page finds it out, and takes them off any other', async () => {
      const phone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', MIN = 60_000;
      const opened = async (answer, ago, { of = 'jo', userAgent = '' } = {}) => {
        const page = accountPage(answer, { seen: 'in', userAgent });
        try {
          page.stored.set('pixelreel-mine', JSON.stringify([reel]));
          page.stored.set('pixelreel-mine-with', JSON.stringify({ of: 'jo', ids: [reel.id], gone: [], at: Date.now() }));
          if (ago !== null) page.stored.set('pixelreel-to-close', JSON.stringify({ of, at: Date.now() - ago }));
          startDoor();
          await soon();
          return JSON.parse(page.stored.get('pixelreel-mine')).filter(({ key }) => key).length;
        } finally {
          page.put();
        }
      };
      assert.deepEqual([await opened(closed, MIN), await opened(closed, 20 * 60 * MIN, { userAgent: phone })], [1, 1], 'a moment ago, or on their own phone, the next day');
      assert.equal(await opened(closed, null), 0, 'a library\'s computer, left signed in');
      assert.equal(await opened(closed, 11 * MIN), 0, 'or one where Yes came to nothing, and they deleted it at home: whoever sits down next has no key to a reel of theirs');
      assert.equal(await opened(closed, MIN, { of: 'another' }), 0, 'nor by a press of somebody else\'s');
      assert.equal(await opened(() => Response.json({ signedIn: false, elsewhere: true }), MIN), 0, 'signed out on another device is not deleted');
      assert.equal(await opened(out, 2 * MIN), 0, 'nor is signed out');
    });

    it('forgets a Yes that came to nothing, once the account is seen to be there long after', async () => {
      const page = accountPage(signedInAnswer, { seen: 'in' });
      try {
        page.stored.set('pixelreel-to-close', JSON.stringify({ of: 'jo', at: Date.now() - 11 * 60_000 }));
        startDoor();
        await soon();
        assert.equal(page.stored.has('pixelreel-to-close'), false);
      } finally {
        page.put();
      }
    });
  });

  // phones hunt F2, 18 Dec 2026: Sign out pressed with no signal said nothing went wrong, and the account stayed signed in on
  // that phone for the next person to use. Deleting the account was the same (delete.js)
  for (const [closing, path, line] of [[false, '/account/out', 'You are still signed in.'], [true, '/account/close', 'Your account is not deleted yet. Try again in a minute.']]) {
    const what = closing ? 'Yes, delete it' : 'Sign out';
    for (const [why, online, answer, first] of [
      ['with no signal', false, () => { throw new TypeError('Failed to fetch'); }, 'You are not online.'],
      ['where Pixel Reel cannot be reached', true, () => { throw new TypeError('Failed to fetch'); }, 'Pixel Reel could not be reached.'],
      ['when it goes wrong there', true, () => Response.json({ error: 'Sorry.' }, { status: 500 }), 'That did not work.']
    ]) {
      it(`says they are signed in still when ${what} is pressed ${why}`, async () => {
        let reached = false;
        const page = accountPage((asked) => (asked === '/account' ? signedInAnswer(asked) : (reached = true, answer())), { online, seen: 'in' });
        try {
          globalThis.sessionStorage.setItem(`${TAB_WORDS_AT.box}make`, 'what they typed');
          assert.deepEqual(await startDoor().leave({ closing }), { out: false, said: `${first} ${line}` });
          assert.equal(globalThis.sessionStorage.getItem(`${TAB_WORDS_AT.box}make`), 'what they typed', 'signed in still, their words are theirs');
          assert.ok(reached, `${path} was asked`);
          assert.equal(page.shownIn(), 'in');
          assert.deepEqual(page.fired, [], 'and the page is not told it is signed out');
        } finally {
          page.put();
        }
      });
    }
    it(`says so, signed out, when ${what} is done`, async () => {
      const page = accountPage((asked) => (asked === '/account' ? signedInAnswer(asked) : Response.json({ signedIn: false })), { seen: 'in' });
      try {
        // a father's question, typed and not sent, was all there for the next person to open the laptop (24 Dec 2026)
        globalThis.sessionStorage.setItem(`${TAB_WORDS_AT.box}make`, 'what they typed');
        assert.deepEqual(await startDoor().leave({ closing }), closing ? { out: true, closed: true, said: 'Your email address and the list of your reels are deleted.' } : { out: true, said: 'Signed out, here and on your other devices.' });
        assert.equal(globalThis.sessionStorage.getItem(`${TAB_WORDS_AT.box}make`), null);
        assert.ok(globalThis.localStorage.getItem(FORGOTTEN), 'and every other tab hears of it');
        assert.equal(page.shownIn(), 'out');
        assert.deepEqual(page.fired, [{ signedIn: false, here: true }]);
      } finally {
        page.put();
      }
    });
  }

  it('says, once an account that paid is closed, that nothing more is taken and how to have it back', async () => {
    const refund = Date.parse('2099-01-07T12:00:00Z'), page = accountPage((path) => (path === '/account' ? signedInAnswer(path) : Response.json({ signedIn: false, ended: { refund, seller: 'help@reels.example', zone: 'Europe/London' } })), { seen: 'in' });
    try {
      assert.deepEqual(await startDoor().leave({ closing: true }), { out: true, closed: true, back: 'Want your money back? Email help@reels.example by 7 January.', said: 'Nothing more will be taken. Your email address and the list of your reels are deleted.' });
    } finally {
      page.put();
    }
  });

  // tabs hunt F4, 18 Dec 2026: Close account in a page opened before a sign-out in another tab said it had closed the
  // account, and nothing was closed: the address was kept
  it('says deleting the account needs a sign-in where the browser was signed out elsewhere', async () => {
    const page = accountPage((path) => (path === '/account/close' ? Response.json({ error: CLOSE_NOT_IN_SAYS, signedIn: false }, { status: 401 }) : signedInAnswer(path)), { seen: 'in' });
    try {
      assert.deepEqual(await startDoor().leave({ closing: true }), { out: true, said: 'You are not signed in. Sign in to delete your account.' });
      assert.deepEqual([page.shownIn(), page.fired], ['out', [{ signedIn: false, here: true }]]);
    } finally {
      page.put();
    }
  });

  // an address a company gave but has not checked has no emails until its owner proves it, from the account's page
  it('asks for the address a company gave to be proved, by the number sent to it, or says why not', async () => {
    let answer = () => Response.json({ company: 'facebook', to: 'jo@example.org' });
    const page = accountPage((path) => (path === '/account/prove' ? answer() : signedInAnswer(path)), { seen: 'in' });
    try {
      const front = startDoor();
      assert.equal(await front.prove(), '');
      assert.ok(page.elements.get('account').open);
      assert.equal(page.elements.get('account-address').value, 'jo@example.org');
      assert.deepEqual([page.elements.get('account-email').hidden, page.elements.get('account-companies').hidden], [false, true], 'the address to send to, and nothing else to press');
      assert.equal(page.says.textContent, 'One more step: we email you a number, to check this address is yours.');
      page.elements.get('account').close();
      answer = () => { throw new TypeError('Failed to fetch'); };
      assert.equal(await front.prove(), 'Pixel Reel could not be reached. Check your internet, then try again.');
      assert.equal(page.elements.get('account').open, false);
    } finally {
      page.put();
    }
  });

  // phones hunt F5, 18 Dec 2026: the email's button pressed with no signal said "That did not work. Try again.", and the
  // number "Try again in a minute", where the rest of the site says the visitor is not online
  const offline = () => { throw new TypeError('Failed to fetch'); };
  for (const [why, cloudflare] of [['before the robot check has loaded', false], ['once the robot check has loaded', true]]) {
    it(`says Email me a number pressed with no signal is for want of a signal, ${why}`, async () => {
      const page = accountPage(offline, { online: false, cloudflare });
      try {
        startDoor();
        page.elements.get('account-address').value = 'jo@example.org';
        await page.press('account-email', 'submit');
        assert.equal(page.elements.get('account-address-says').textContent, 'You are not online. Check your internet, then try again.');
        assert.equal(page.elements.get('account-number').hidden, false, 'and the number is not asked for yet');
      } finally {
        page.put();
      }
    });
  }

  it('says Email me a number is for want of Pixel Reel where the browser has a network but the service cannot be reached', async () => {
    const page = accountPage(offline, { online: true });
    try {
      startDoor();
      await page.press('account-email', 'submit');
      assert.equal(page.elements.get('account-address-says').textContent, 'Pixel Reel could not be reached. Check your internet, then try again.');
    } finally {
      page.put();
    }
  });

  it('says a number, or a sign-in link, used with no signal is for want of a signal, and keeps the link for a press once it is back', async () => {
    let signal = false;
    const page = accountPage((path) => (signal ? signedInAnswer(path) : offline()), { online: false });
    try {
      startDoor();
      await page.press('account-number', 'submit');
      assert.equal(page.elements.get('account-digits-says').textContent, 'You are not online. Check your internet, then try again.');
      await page.press('account-link');
      assert.equal(page.says.textContent, 'You are not online. Check your internet, then try again.');
      signal = true;
      await page.press('account-link');
      assert.equal(page.shownIn(), 'in', 'the link still signs in');
    } finally {
      page.put();
    }
  });

  // tabs hunt F2, 18 Dec 2026: the link used in another tab, the number typed in this one was told "That number has run
  // out. Send another." while this browser was signed in all along; the link the same
  for (const [what, id, type] of [['number', 'account-number', 'submit'], ['link', 'account-link', 'click']]) {
    it(`shows a ${what} refused as used signed in where this browser is signed in all the same`, async () => {
      let signedInHere = false;
      const page = accountPage((path) => {
        if (path === '/account/in') return Response.json({ error: EMAIL_SAYS.used }, { status: 422 });
        return signedInHere ? signedInAnswer(path) : Response.json({ signedIn: false });
      });
      try {
        startDoor();
        await new Promise((done) => { setTimeout(done, 10); });
        signedInHere = true;   // by the email's link, in another tab
        await page.press(id, type);
        assert.deepEqual([page.shownIn(), page.elements.get('account').open, page.says.textContent, page.elements.get('account-digits-says').textContent], ['in', false, '', ''], 'signed in, and nothing said to have failed');
        assert.deepEqual(page.fired, [{ signedIn: true, here: true }], 'and the box is told');
      } finally {
        page.put();
      }
    });
  }

  // on a shared computer the panel shut on a used link as if it had worked, and what its owner made next went to whoever was signed in there (25 Dec 2026)
  for (const [what, id, type, says, ...how] of [['number was used', 'account-number', 'submit', EMAIL_SAYS.used, { error: EMAIL_SAYS.used, other: true }, { status: 422 }], ['link was used', 'account-link', 'click', EMAIL_SAYS.used, { error: EMAIL_SAYS.used, other: true }, { status: 422 }],
    ['number, a good one, could not be taken', 'account-number', 'submit', SIGNED_SAYS.many, { error: SIGNED_SAYS.many }, { status: 429 }]]) {
    it(`says that a ${what} where it is somebody else who is signed in`, async () => {
      const page = accountPage((path) => (path === '/account/in' ? Response.json(...how) : signedInAnswer(path)));
      try {
        startDoor();
        await new Promise((done) => { setTimeout(done, 10); });
        await page.press(id, type);
        assert.equal([page.says.textContent, page.elements.get('account-digits-says').textContent].filter(Boolean).join(), says);
        assert.deepEqual(page.fired.filter((one) => one?.here), [], 'nobody is told that they are in');
      } finally {
        page.put();
      }
    });
  }

  it('says a refused number as the service says it where this browser is not signed in', async () => {
    const page = accountPage((path) => (path === '/account/in' ? Response.json({ error: EMAIL_SAYS.used }, { status: 422 }) : Response.json({ signedIn: false })));
    try {
      startDoor().signUp();
      await page.press('account-number', 'submit');
      assert.equal(page.elements.get('account-digits-says').textContent, EMAIL_SAYS.used, 'beside the number');
      assert.equal(page.says.textContent, '5 free reels every month.', 'and what stood over it stays: where the email went, once one is sent');
      assert.deepEqual([page.shownIn(), page.elements.get('account').open], ['out', true]);
    } finally {
      page.put();
    }
  });

  // from another reader of the site, 25 Dec 2026: "why does my back hurt" is kept nowhere as its page goes, and whoever pressed Google came back to an empty box
  it('says which way in keeps what is in the box, where it goes with its page', () => {
    for (const goes of [true, false]) {
      const page = accountPage(() => Response.json({ signedIn: false }));
      try {
        const front = startDoor();
        front.leaves(() => goes);
        front.signUp(SIGN_UP_SAYS.more);
        assert.equal(page.elements.get('account-says').textContent.endsWith(` ${GOES_SAYS}`), goes);
        assert.ok(page.elements.get('account-says').textContent.startsWith('Sign in to make more'));
      } finally {
        page.put();
      }
    }
  });

  // three of eight strangers who typed a question, pressed Make it and met the panel said it never told them their question is kept (25 Dec 2026)
  it('says that what they wrote is kept, where it is, and only there', () => {
    for (const [kept, adds] of [[true, ` ${KEPT_SAYS}`], [false, ''], [undefined, '']]) {
      const page = accountPage(() => Response.json({ signedIn: false }));
      try {
        startDoor().signUp(SIGN_UP_SAYS.more, { kept });
        assert.equal(page.elements.get('account-says').textContent, `Sign in to make more: 5 free reels every month.${adds}`);
      } finally {
        page.put();
      }
    }
  });

  it('follows a sign-in or sign-out in another tab in the open panel, and tells the box', async () => {
    let signedInHere = false;
    const page = accountPage((path) => (signedInHere ? signedInAnswer(path) : Response.json({ signedIn: false })));
    try {
      const front = startDoor();
      front.signUp(SIGN_UP_SAYS.more);
      page.fired.length = 0;
      signedInHere = true;
      page.stored.set(ACCOUNT_SEEN, 'in');
      await page.elsewhere(ACCOUNT_SEEN);
      assert.equal(page.elements.get('account').open, false, 'signed in, and out of the way');
      assert.deepEqual(page.fired, [{ signedIn: true, here: false }]);
      signedInHere = false;
      page.stored.set(ACCOUNT_SEEN, 'out');
      await page.elsewhere(ACCOUNT_SEEN);
      assert.equal(page.shownIn(), 'out', 'and signed out');
      assert.deepEqual(page.fired, [{ signedIn: true, here: false }, { signedIn: false, here: false }]);
    } finally {
      page.put();
    }
  });

  it('tells a page opened signed in of a sign-out in another tab, and of one while Back kept it, once each', async () => {
    for (const how of ['tab', 'back']) {
      let signedInHere = true;
      const page = accountPage((path) => (signedInHere ? signedInAnswer(path) : Response.json({ signedIn: false })), { seen: 'in' });
      try {
        startDoor();
        await tick();
        page.fired.length = 0;
        await page.comeBack('back');
        assert.deepEqual([page.shownIn(), page.fired], ['in', []], 'still in, nothing is said');
        signedInHere = false;
        page.stored.set(ACCOUNT_SEEN, 'out');
        page.elements.get('account-address').value = 'jo@example.org';
        await (how === 'tab' ? page.elsewhere(ACCOUNT_SEEN) : page.comeBack('back'));
        assert.deepEqual([page.shownIn(), page.fired.length, page.fired[0]?.signedIn, page.elements.get('account-address').value], ['out', 1, false, ''], how);
      } finally {
        page.put();
      }
    }
  });

  it('leaves somebody waiting for their number as they are, as they come back from their email and this page finds out that they were signed out elsewhere', async () => {
    let signedInHere = true;
    const page = accountPage((path) => (path === '/account/email' ? Response.json({ sent: true, to: 'jo@example.org' }) : signedInHere ? signedInAnswer(path) : Response.json({ signedIn: false })), { seen: 'in' }), { now } = Date;
    try {
      const front = startDoor();
      await tick();
      signedInHere = false;
      front.signUp(SIGN_UP_SAYS.more);
      page.elements.get('account-address').value = 'jo@example.org';
      await page.press('account-email', 'submit');
      Date.now = () => now() + 4 * 60_000;
      await page.comeBack('seen');
      signedInHere = true;
      page.elements.get('account-digits').value = '123456';
      await page.press('account-number', 'submit');
      assert.deepEqual(page.bodies.find(([path]) => path === '/account/in')?.[1], { email: 'jo@example.org', number: '123456' });
      assert.equal(page.shownIn(), 'in');
    } finally {
      Date.now = now;
      page.put();
    }
  });

  it('waits for no number once they are back from Google, signed in there by another address', async () => {
    const session = new Map([['pixelreel-sign-in', JSON.stringify({ to: 'old@example.org', at: Date.now(), open: true })]]);
    const page = accountPage((path) => (path === '/account' ? Response.json({ signedIn: true, email: 'jo@gmail.com', of: 'jos', left: 2, period: 'month' }) : signedInAnswer(path)), { seen: 'in', hash: '#in=google', session });
    try {
      startDoor();
      await tick();
      assert.deepEqual([page.elements.get('account').open, session.has('pixelreel-sign-in'), page.shownIn()], [false, false, 'in']);
    } finally { page.put(); }
  });

  it('tells a page of one person signed in for another, once', async () => {
    let of = 'anns';
    const page = accountPage((path) => (path === '/account' ? Response.json({ signedIn: true, email: `${of}@example.org`, of, left: 2, period: 'month' }) : signedInAnswer(path)), { seen: 'in' }), { now } = Date;
    try {
      startDoor();
      await tick();
      page.fired.length = 0;
      await page.comeBack('back');
      assert.deepEqual(page.fired, [], 'the same one');
      of = 'bobs';
      Date.now = () => now() + 4 * 60_000;
      await page.comeBack('seen');
      await page.comeBack('back');
      assert.deepEqual(page.fired, [{ signedIn: true, here: false }]);
    } finally {
      Date.now = now;
      page.put();
    }
  });

  it('leaves nobody\'s address in the box once they are in, for whoever signs in there next', async () => {
    const page = accountPage((path) => (path === '/account/email' ? Response.json({ sent: true, to: 'jo@example.org' }) : signedInAnswer(path)));
    try {
      const front = startDoor();
      front.signUp(SIGN_UP_SAYS.more);
      page.elements.get('account-address').value = 'jo@example.org';
      await page.press('account-email', 'submit');
      page.elements.get('account-digits').value = '123456';
      await page.press('account-number', 'submit');
      assert.equal(page.shownIn(), 'in');
      assert.deepEqual(['account-address', 'account-digits'].map((id) => page.elements.get(id).value), ['', '']);
    } finally {
      page.put();
    }
  });

  it('asks again as it is come back to once more reels have come, or a while after, and shows what another tab says is left without writing it again', async () => {
    let asks = 0;
    const page = accountPage((path) => { asks += Number(path === '/account'); return signedInAnswer(path); }, { seen: 'in' }), { now } = Date;
    try {
      startDoor();
      await tick();
      const before = asks, kept = page.stored.get(REELS_LEFT);
      await page.comeBack('seen');
      assert.equal(asks, before, 'a moment later: nothing is asked');
      Date.now = () => now() + 4 * 60_000;
      await page.comeBack('seen');
      assert.equal(asks, before + 1, 'a while later it is');
      const none = JSON.stringify({ ...JSON.parse(kept), none: true, until: Date.now() - 1 });
      page.stored.set(REELS_LEFT, none);
      await page.elsewhere(REELS_LEFT);
      assert.deepEqual([globalThis.document.documentElement.dataset.left, page.stored.get(REELS_LEFT)], ['none', none], 'shown, and not written again');
      await page.comeBack('seen');
      assert.deepEqual([asks, globalThis.document.documentElement.dataset.left], [before + 2, undefined], 'more have come: asked at once');
    } finally {
      Date.now = now;
      page.put();
    }
  });

  // tabs hunt F3, 18 Dec 2026: a phone reloaded the tab left for the mail app, and the number had nowhere to be typed;
  // asking again said "Sent already. Wait a minute." and showed no number box either
  const tick = () => new Promise((done) => { setTimeout(done, 10); });
  const emailAnswer = (sent) => (path) => (path === '/account/email' ? sent() : path === '/account/in' ? signedInAnswer(path) : Response.json({ signedIn: false }));
  it('opens on the number again after a reload, for the address it was sent to, and the number signs in', async () => {
    const session = new Map();
    const first = accountPage(emailAnswer(() => Response.json({ sent: true, to: 'jo@example.org' })), { session });
    try {
      startDoor().signUp(SIGN_UP_SAYS.more);
      first.elements.get('account-address').value = 'Jo@example.org';
      await first.press('account-email', 'submit');
      assert.equal(first.elements.get('account-number').hidden, false, 'the number is asked for');
    } finally {
      first.put();
    }
    const reloaded = accountPage(emailAnswer(() => Response.json({ sent: true, to: 'jo@example.org' })), { session });
    try {
      startDoor();
      await tick();
      assert.equal(reloaded.elements.get('account').open, true, 'the panel is open again');
      assert.equal(reloaded.elements.get('account-number').hidden, false, 'on the number');
      assert.equal(reloaded.says.textContent, 'Sent to jo@example.org');
      reloaded.elements.get('account-digits').value = '12345';
      await reloaded.press('account-digits', 'input');
      assert.deepEqual(reloaded.brought, []);
      reloaded.elements.get('account-digits').value = ' 123 456\n';   // as an email's number is pasted: in a box of six letters it lost its last digit, and was called wrong (fresh eyes 8, 23 Dec 2026)
      await reloaded.press('account-digits', 'input');
      assert.equal(reloaded.elements.get('account-digits').value, '123456');
      assert.deepEqual(reloaded.brought, ['account-number button'], 'all of it in, Sign in is brought from under a small phone\'s number pad');
      await reloaded.press('account-number', 'submit');
      assert.deepEqual(reloaded.bodies.find(([path]) => path === '/account/in')[1], { email: 'jo@example.org', number: '123456' });
      assert.deepEqual([reloaded.fired, reloaded.elements.get('account').open], [[{ signedIn: true, here: true }], false], 'signed in');
      assert.deepEqual([...session.keys()], [WANTED], 'and nothing is kept once signed in, but the tab\'s own word');
    } finally {
      reloaded.put();
    }
  });

  it('has the other ways in beside the number where the email may never come, and says so after a reload too, until the address is changed', async () => {
    const session = new Map(), answer = emailAnswer(() => Response.json({ sent: true, to: 'jo@example.org', back: true })), says = /^Our emails to jo@example\.org may not reach you\. /;
    const at = (page) => [page.elements.get('account-companies').hidden, page.elements.get('account-number').hidden, says.test(page.says.textContent)];
    const first = accountPage(answer, { session });
    try {
      startDoor().signUp();
      await first.press('account-email', 'submit');
      assert.deepEqual(at(first), [false, false, true]);
    } finally {
      first.put();
    }
    const reloaded = accountPage(answer, { session });
    try {
      startDoor();
      await tick();
      assert.deepEqual(at(reloaded), [false, false, true]);
      await reloaded.press('account-other');
      assert.deepEqual([...session.keys()], [WANTED], 'and forgets the one sent to');
    } finally {
      reloaded.put();
    }
  });

  it('says that what they wrote goes, beside the number too, where it does and the way in leaves the page', async () => {
    for (const goes of [true, false]) {
      const page = accountPage(emailAnswer(() => Response.json({ sent: true, to: 'jo@example.org', back: true })));
      try {
        const front = startDoor();
        front.leaves(() => goes);
        front.signUp(SIGN_UP_SAYS.more);
        await page.press('account-email', 'submit');
        assert.equal(page.says.textContent, `${cameBackSays('jo@example.org', true)}${goes ? ` ${COPY_SAYS}` : ''}`);
      } finally {
        page.put();
      }
    }
  });

  // from a reader of the code, 25 Dec 2026: with an address the company spells another way, it stood over every page they opened till they closed it
  it('does not stand again over somebody who took one of those other ways and is in, whatever address that has', async () => {
    const session = new Map(), first = accountPage(emailAnswer(() => Response.json({ sent: true, to: 'jo@example.org', back: true })), { session });
    try {
      startDoor().signUp();
      await first.press('account-email', 'submit');
      assert.ok(session.has(SIGN_IN_KEPT), [...session.keys()].join());
    } finally {
      first.put();
    }
    const back = accountPage(() => Response.json({ signedIn: true, email: 'jo.bloggs@example.com', of: 'jos-mark' }), { session, seen: 'out', hash: '#in=google' });
    try {
      startDoor();
      await tick();
      assert.deepEqual([back.elements.get('account').open ?? false, session.has(SIGN_IN_KEPT)], [false, false]);
    } finally {
      back.put();
    }
  });

  it('stays closed after a reload once closed, and opens on the number when asked for', async () => {
    const session = new Map();
    const first = accountPage(emailAnswer(() => Response.json({ sent: true, to: 'jo@example.org' })), { session });
    try {
      startDoor().signUp();
      await first.press('account-email', 'submit');
      first.elements.get('account').close();
    } finally {
      first.put();
    }
    const reloaded = accountPage(emailAnswer(() => Response.json({ sent: true, to: 'jo@example.org' })), { session });
    try {
      const front = startDoor();
      await tick();
      assert.equal(reloaded.elements.get('account').open, false, 'closed, as it was left');
      front.signUp(SIGN_UP_SAYS.more);
      assert.equal(reloaded.elements.get('account-number').hidden, false, 'opened, on the number');
      assert.equal(reloaded.says.textContent, 'Sent to jo@example.org');
      await reloaded.press('account-other');
      assert.equal(reloaded.elements.get('account-email').hidden, false, 'Change address goes back to the address');
      assert.deepEqual([...session.keys()], [WANTED], 'and forgets the one sent to');
    } finally {
      reloaded.put();
    }
    const old = new Map([['pixelreel-sign-in', JSON.stringify({ to: 'jo@example.org', at: Date.now() - 31 * 60_000, open: true })]]);
    const late = accountPage(emailAnswer(() => Response.json({ sent: true, to: 'jo@example.org' })), { session: old });
    try {
      startDoor();
      await tick();
      assert.equal(late.elements.get('account').open, false, 'past its email\'s half hour, it is not kept');
    } finally {
      late.put();
    }
  });

  // 24 Dec 2026: an email that did not come could be asked for again only by going back, and pressing Email me a number a second time
  describe('Send it again, where the number is typed', () => {
    /** The page on the number, sent to Jo, and what each press of Send it again is answered with; `work` is given the page and what is on it. */
    const onTheNumber = async (answers, work, given = {}) => {
      const page = accountPage(emailAnswer(() => { const next = answers.shift(); return typeof next === 'function' ? next() : next; }), given), { elements } = page;
      answers.unshift(Response.json({ sent: true, to: 'jo@example.org' }));
      try {
        startDoor().signUp();
        elements.get('account-address').value = 'jo@example.org';
        await page.press('account-email', 'submit');
        elements.get('account-digits').value = '12';
        const step = () => ['account-email', 'account-number'].find((id) => !elements.get(id).hidden);
        await work(page, () => ({ step: step(), said: page.says.textContent, beside: elements.get('account-address-says').textContent }));
        assert.deepEqual([elements.get('account-again').textContent, elements.get('account-again').disabled], ['Send it again', false], 'and there to press again');
      } finally {
        page.put();
      }
    };
    const again = (page) => { page.elements.get('account-again').textContent = 'Send it again'; return page.press('account-again'); };

    it('sends another to the same address, says so, and has the box ready for it', () => onTheNumber([Response.json({ sent: true, to: 'jo@example.org' })], async (page, now) => {
      await again(page);
      assert.deepEqual(now(), { step: 'account-number', said: 'Sent again to jo@example.org', beside: '' });
      assert.deepEqual(page.bodies.filter(([path]) => path === '/account/email').map(([, { email }]) => email), ['jo@example.org', 'jo@example.org']);
      assert.deepEqual([page.elements.get('account-digits').value, globalThis.document.activeElement.id], ['', 'account-digits']);
    }));

    it('says to wait where one went a moment ago, and stays where the number is typed', () => onTheNumber([Response.json({ error: 'Sent already. Wait a minute.', sent: true }, { status: 422 })], async (page, now) => {
      await again(page);
      assert.deepEqual(now(), { step: 'account-number', said: 'Sent already. Wait a minute.', beside: '' });
    }));

    it('says over the number what went wrong, as the address and what is beside it are out of sight', () => onTheNumber([
      () => { throw new TypeError('Failed to fetch'); }, Response.json({ error: 'Too many emails. Try again tomorrow.' }, { status: 429 })
    ], async (page, now) => {
      await again(page);
      const lost = now();
      assert.deepEqual([lost.step, lost.beside], ['account-number', '']);
      assert.ok(lost.said && !lost.said.startsWith('Sent'), lost.said);
      await again(page);
      assert.deepEqual(now(), { step: 'account-number', said: 'Too many emails. Try again tomorrow.', beside: '' });
      assert.equal(page.elements.get('account-digits').value, '12', 'with what they had typed left alone');
    }));
  });

  // fresh eyes 2 and 9, 23 Dec 2026: gmial.com was told to use an address of its own, over the panel where it was not seen; and
  // nothing said an email was being sent
  it('asks beside the box whether a mistyped mail company was meant, sends it as it is where it was, and says Sending meanwhile', async () => {
    const answers = [Response.json({ error: 'Did you mean gmail.com?', meant: 'gmail.com' }, { status: 422 }), Response.json({ error: 'Did you mean gmail.com?', meant: 'gmail.com' }, { status: 422 }), Response.json({ sent: true, to: 'jo@gmai.com' })];
    const button = { textContent: 'Email me a number', disabled: false }, during = [];
    const page = accountPage(emailAnswer(() => { during.push([button.textContent, button.disabled]); return answers.shift(); }));
    const address = page.elements.get('account-address'), beside = page.elements.get('account-address-says');
    page.elements.get('account-email').querySelector = () => button;
    try {
      startDoor().signUp();
      const offer = page.says.textContent;
      address.value = 'jo@gmial.com';
      await page.press('account-email', 'submit');
      assert.deepEqual([beside.textContent, page.says.textContent, globalThis.document.activeElement.id], ['Did you mean gmail.com?', offer, 'account-address'], 'beside the box, the keyboard in it, and the rest as it was');
      address.value = 'jo@gmai.com';
      await page.press('account-email', 'submit');
      await page.press('account-email', 'submit');
      assert.deepEqual(page.bodies.filter(([path]) => path === '/account/email').map(([, sent]) => [sent.email, sent.sure]), [['jo@gmial.com', undefined], ['jo@gmai.com', undefined], ['jo@gmai.com', true]], 'sure only of the one it was asked about');
      assert.deepEqual([beside.textContent, page.says.textContent], ['', 'Sent to jo@gmai.com']);
      assert.deepEqual(during, Array(3).fill(['Sending', true]));
      assert.deepEqual(button, { textContent: 'Email me a number', disabled: false }, 'and as it was, once it is answered');
    } finally {
      page.put();
    }
  });

  it('shows the company\'s button alone, with the keyboard on it, where there is no room for an email today, and the box again as it is next opened', async () => {
    const words = 'Sign-in emails have run out for today. Continue with Google, or come back tomorrow.';
    const page = accountPage(emailAnswer(() => Response.json({ error: words, instead: 'google' }, { status: 422 })));
    const { elements } = page, shown = () => ['account-companies', 'account-email', 'account-number', 'account-link'].filter((id) => !elements.get(id).hidden);
    const google = elements.get('account-google') ?? globalThis.document.getElementById('account-google');
    try {
      const front = startDoor();
      front.signUp();
      elements.get('account-address').value = 'jo@example.org';
      await page.press('account-email', 'submit');
      assert.deepEqual([page.says.textContent, elements.get('account-address-says').textContent, shown(), globalThis.document.activeElement.id], [words, '', ['account-companies'], google.id]);
      front.signUp();
      assert.deepEqual(shown(), ['account-companies', 'account-email']);
    } finally {
      page.put();
    }
  });

  it('names the way that is there instead, where Google\'s key is not, as inside another app', () => {
    const words = 'Sign-in emails have run out for today. Continue with Google, or come back tomorrow.';
    assert.deepEqual([roomSays(words, 'google', 'google'), roomSays(words, 'google', 'facebook'), roomSays(words, 'google')], [words, words.replace('Google', 'Facebook'), 'Sign-in emails have run out for today. Come back tomorrow.']);
  });

  it('asks for the number of an email sent a moment ago, saying so', async () => {
    const page = accountPage(emailAnswer(() => Response.json({ error: EMAIL_SAYS.often, sent: true, to: 'jo@example.org' }, { status: 422 })));
    try {
      startDoor().signUp();
      page.elements.get('account-address').value = 'jo@example.org';
      await page.press('account-email', 'submit');
      assert.equal(page.says.textContent, EMAIL_SAYS.often);
      assert.equal(page.elements.get('account-number').hidden, false, 'with the number box');
      await page.press('account-number', 'submit');
      assert.equal(page.bodies.find(([path]) => path === '/account/in')[1].email, 'jo@example.org');
    } finally {
      page.put();
    }
  });

  // 23 Dec 2026: Google and its two companions leave the page, and whoever they did not sign in comes back to it
  it('says what happened to somebody a company did not sign in, with every other way in under it', async () => {
    for (const [how, said] of [['off', 'You are not signed in. Pick any way you like.'], ['no', 'Facebook did not sign you in. Try again, or use another way.'], ['many', SIGNED_SAYS.many], ['unchecked', 'Facebook has not checked that email address. Use your email instead.'], ['own', SIGNED_SAYS.own], ['__proto__', 'Facebook did not sign you in. Try again, or use another way.']]) {
      const page = accountPage((path) => (path === '/account' ? Response.json({ signedIn: false }) : signedInAnswer(path)), { hash: `#signed=${how}&by=facebook` });
      try {
        startDoor();
        await tick();
        assert.equal(page.elements.get('account').open, true, how);
        assert.equal(page.says.textContent, said);
        for (const id of ['account-companies', 'account-email', 'account-joining']) assert.equal(page.elements.get(id).hidden, false, `${how}: ${id}`);
        assert.equal(page.elements.get('account-facebook').href, '/account/facebook?back=%2F%23make', 'and back to the box from any of them');
        assert.equal(globalThis.document.activeElement.id, 'account-title', 'the keyboard on what it is, never in the line for an address, which brings a phone\'s keyboard over the buttons');
      } finally {
        page.put();
      }
    }
    // Back pressed to Google, and chosen again: the first had signed them in
    const already = accountPage(signedInAnswer, { hash: '#signed=no&by=google', seen: 'in' });
    try {
      startDoor();
      await tick();
      assert.deepEqual([already.elements.get('account').open, already.shownIn()], [false, 'in'], '"Google did not sign you in" was said to somebody signed in (25 Dec 2026)');
    } finally {
      already.put();
    }
    assert.equal(signedSays('no', 'constructor'), 'That did not sign you in. Try again, or use another way.', 'a company it does not know is not named');
  });

  it('has no key to Google inside another app, where Google signs nobody in, and every other way', async () => {
    const PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ', ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36';
    const inside = [`${PHONE}Mobile/15E148 [FBAN/FBIOS;FBAV/500.0.0;FBDV/iPhone16,1]`, `${PHONE}Mobile/15E148 Instagram 350.0.0`, `${PHONE}Mobile/15E148`, ANDROID, `${ANDROID.replace('; wv', '')} [FB_IAB/FB4A;FBAV/500.0;]`];
    assert.deepEqual(inside.map((userAgent) => inApp({ userAgent })), inside.map(() => true));
    const browsers = [`${PHONE}Version/18.5 Mobile/15E148 Safari/604.1`, `${PHONE}CriOS/131.0.0.0 Mobile/15E148 Safari/604.1`, ANDROID.replace('; wv', '').replace('Version/4.0 ', ''), 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15', `${ANDROID} GSA/15.50.40.28.arm64`, ''];
    assert.deepEqual([...browsers.map((userAgent) => inApp({ userAgent })), inApp({ userAgent: `${PHONE}Mobile/15E148`, standalone: true }), inApp()], [...browsers.map(() => false), false, false], 'nor on our own page on an iPhone\'s home screen');
    for (const userAgent of [inside[1], browsers[0]]) {
      const page = accountPage((path) => (path === '/account' ? Response.json({ signedIn: false }) : signedInAnswer(path)), { userAgent });
      try {
        startDoor().signUp();
        assert.deepEqual(['google', 'facebook', 'microsoft'].map((name) => page.elements.has(`account-${name}`)), [userAgent === browsers[0], true, true]);
        assert.equal(page.elements.get('account-email').hidden, false);
      } finally {
        page.put();
      }
    }
  });

  it('gives the keyboard back to the key pressed where an address or a number was wrong', async () => {
    const page = accountPage((path) => (path === '/account' ? Response.json({ signedIn: false }) : path === '/account/in' ? Response.json({ error: 'That number is not right.' }, { status: 422 }) : path === '/account/email' && page.sends ? Response.json({ sent: true, to: 'jo@example.org' }) : Response.json({ error: 'That is not an email address.' }, { status: 422 })));
    const at = () => globalThis.document.activeElement, off = () => { globalThis.document.activeElement = globalThis.document.body; };   // as a browser does with a key that is switched off
    try {
      startDoor().signUp();
      page.elements.get('account-address').value = 'jo@';
      off();
      await page.press('account-email', 'submit');
      assert.equal(at().id, 'account-email button', 'it was on nothing at all, and what went wrong was said to nobody\'s keyboard (25 Dec 2026)');
      at().id = 'the field'; await page.press('account-email', 'submit');
      assert.equal(at().id, 'the field', 'and left where it is, for whoever pressed Return in the box');
      page.sends = true;
      await page.press('account-email', 'submit');
      assert.equal(at().id, 'account-digits');
      off();
      await page.press('account-number', 'submit');
      assert.equal(at().id, 'account-number button');
    } finally {
      page.put();
    }
  });

  it('asks for the address a company did not give, or has not checked, and says who is asking as it is proved', async () => {
    for (const [hash, says, first, focused] of [['#signed=ask&by=facebook', 'Facebook gave no email address. Type yours, and we will send you a number.', '', 'account-address'], ['#signed=ask&by=facebook&to=jo%40example.org', SIGNED_SAYS.prove, 'jo@example.org', 'account-email button']]) {
      const session = new Map(), emailed = (path) => (path === '/account/email' ? Response.json({ sent: true, to: 'jo@example.org' }) : path === '/account' ? Response.json({ signedIn: false }) : signedInAnswer(path));
      const page = accountPage(emailed, { hash, session });
      const address = page.elements.get('account-address');
      try {
        startDoor();
        assert.deepEqual([page.says.textContent, address.value, globalThis.document.activeElement.id], [says, first, focused]);
        assert.deepEqual(['account-companies', 'account-joining', 'account-email'].map((id) => page.elements.get(id).hidden), [true, true, false], 'that company is not asked again');
        address.value = 'jo@example.org';
        await page.press('account-email', 'submit');
        assert.deepEqual(page.bodies.find(([path]) => path === '/account/email')[1], { email: 'jo@example.org', check: 'token', way: 'facebook', asker: session.get(WANTED) });
        await page.press('account-other');
        assert.equal(page.elements.get('account-companies').hidden, true, 'another email is still for Facebook');
        await page.press('account-email', 'submit');
      } finally {
        page.put();
      }
      const reloaded = accountPage(emailed, { session, seen: 'out' });   // a phone reloads the tab left for its mail app
      try {
        startDoor();
        await tick();
        reloaded.elements.get('account-digits').value = '123456';
        await reloaded.press('account-number', 'submit');
        assert.deepEqual(reloaded.bodies.find(([path]) => path === '/account/in')[1], { email: 'jo@example.org', number: '123456', way: 'facebook' });
      } finally {
        reloaded.put();
      }
    }
  });

  it('takes a ticked box for emails with every way in, and never one left alone', async () => {
    const page = accountPage((path) => (path === '/account/email' ? Response.json({ sent: true, to: 'jo@example.org' }) : path === '/account' ? Response.json({ signedIn: false }) : signedInAnswer(path)));
    try {
      const front = startDoor(), microsoft = page.elements.get('account-microsoft'), news = page.elements.get('account-news');
      front.signUp();
      assert.doesNotMatch(microsoft.href, /news/);
      news.checked = true;
      await page.press('account-news', 'change');
      assert.equal(microsoft.href, '/account/microsoft?back=%2F%23make&news=1');
      await page.press('account-email', 'submit');
      await page.press('account-number', 'submit');
      assert.deepEqual(page.bodies.filter(([, body]) => body).map(([path, body]) => [path, body.news]), [['/account/email', true], ['/account/in', true]]);
    } finally {
      page.put();
    }
    const link = accountPage(signedInAnswer, { hash: '#signin=the.code.here&by=facebook&news=1' });   // the link opens a page of its own
    try {
      startDoor();
      assert.equal(link.elements.get('account-says').textContent, LINK_SAYS, 'on a phone, perhaps, and the question on a computer');
      await link.press('account-link');
      assert.deepEqual(link.bodies.find(([path]) => path === '/account/in')[1], { code: 'the.code.here', news: true, way: 'facebook' });
    } finally {
      link.put();
    }
  });

  // 24 Dec 2026: Rosa typed something of her own, pressed Make it, was asked to sign in and shut the tab. Her son signed in in a new one, and it was made in his account, and opened in front of him
  describe('with what somebody pressed Make it for, and left, on the same computer', () => {
    const LEFT = 'why did he leave me', theirs = () => { const tab = new Map(); return { getItem: (key) => tab.get(key) ?? null, setItem: (key, value) => { tab.set(key, value); } }; };
    /** Opens a page there, does what somebody does to sign in (`ways`), and says what was kept for whom as this browser was first told that somebody is in, and what was left of it. */
    const signsIn = async (ways, { by, hash = '', session = new Map() }) => {
      const page = accountPage((path) => (path === '/account' && !hash.startsWith('#in') && !page.is ? Response.json({ signedIn: false }) : path === '/account/email' ? Response.json({ sent: true, to: 'jo@example.org' }) : signedInAnswer(path)), { session, hash });
      const kept = () => page.stored.get(WANTED) ?? '', set = page.stored.set.bind(page.stored);
      let heard = null;
      page.stored.set = (key, value) => { if (key === ACCOUNT_SEEN && value === 'in') heard ??= kept(); return set(key, value); };
      set(WANTED, JSON.stringify({ id: 'make', at: Date.now(), file: false, notes: [LEFT], tab: by }));
      try {
        startDoor();
        await tick();
        await ways(page);
        page.is = true;
        await new Promise((done) => { setTimeout(done, 20); });
        assert.notEqual(heard, null, 'somebody is in');
        assert.equal(heard, kept(), 'settled before any other tab hears of it');
        return { waits: kept() ? JSON.parse(kept()) : null, page };
      } finally { page.put(); }
    };
    const byNumber = async (page) => {
      startDoor().signUp(SIGN_UP_SAYS.more);
      page.elements.get('account-address').value = 'jo@example.org';
      await page.press('account-email', 'submit');
      page.elements.get('account-digits').value = '123456';
      await page.press('account-number', 'submit');
    }, byItsLink = (page) => page.press('account-link'), back = async () => {};

    it('throws it away as anybody else signs in, by a number, with a company, or by a link of their own', async () => {
      for (const [ways, hash] of [[byNumber, ''], [back, '#in=google'], [byItsLink, '#signin=the.code.here'], [byItsLink, '#signin=the.code.here&asker=another']]) {
        const { waits } = await signsIn(ways, { by: tabWord(theirs()), hash });
        assert.equal(waits, null, `${ways.name} ${hash}`);
      }
    });

    it('has it for whoever pressed it, in that tab or by the link of the email they asked for there, whose page may be loaded again', async () => {
      for (const [ways, hash] of [[byNumber, ''], [back, '#in=google']]) {
        const session = new Map([[WANTED, 'herword']]);   // a tab's own goes with it to a company and back
        const { waits, page } = await signsIn(ways, { by: 'herword', hash, session });
        assert.deepEqual([waits.in, waits.notes], [true, [LEFT]], ways.name);
        if (!hash) assert.equal(page.bodies.find(([path]) => path === '/account/email')[1].asker, 'herword', 'which the email\'s link then has');
      }
      const session = new Map(), hash = '#signin=the.code.here&asker=herword', first = accountPage((path) => (path === '/account' ? Response.json({ signedIn: false }) : signedInAnswer(path)), { session, hash });
      try { startDoor(); await tick(); } finally { first.put(); }
      assert.equal((await signsIn(byItsLink, { by: 'herword', session })).waits.in, true, 'loaded again');
      assert.equal((await signsIn(byItsLink, { by: 'herword', hash })).waits.in, true);
    });
  });

  it('opens on the email\'s link again after a reload, as its code left the address at once', async () => {
    const session = new Map();
    const first = accountPage(signedInAnswer, { session, hash: '#signin=the.code.here' });
    try {
      startDoor();
      assert.equal(first.elements.get('account-link').hidden, false);
    } finally {
      first.put();
    }
    const reloaded = accountPage((path) => (path === '/account' ? Response.json({ signedIn: false }) : signedInAnswer(path)), { session });
    try {
      startDoor();
      await tick();
      assert.equal(reloaded.elements.get('account').open, true);
      assert.equal(reloaded.elements.get('account-link').hidden, false, 'on Sign in');
      await reloaded.press('account-link');
      assert.deepEqual(reloaded.bodies.find(([path]) => path === '/account/in')[1], { code: 'the.code.here' });
    } finally {
      reloaded.put();
    }
  });

  // tabs hunt F1, 18 Dec 2026: on a slow line Sign in, pressed again as nothing seemed to happen, sent the link again, and
  // its answer ("That link has run out. Send another.") was put over the panel the first press had already signed in
  for (const [what, id, type] of [['the email\'s link', 'account-link', 'click'], ['the number', 'account-number', 'submit']]) {
    it(`asks once for ${what} pressed twice on a slow line, and ends signed in`, async () => {
      let signIns = 0;
      const page = accountPage(async (path) => {
        if (path !== '/account/in') return signedInAnswer(path);
        signIns++;
        await new Promise((done) => { setTimeout(done, 30); });
        return signIns === 1 ? signedInAnswer(path) : Response.json({ error: EMAIL_SAYS.gone }, { status: 422 });
      });
      try {
        startDoor();
        await Promise.all([page.press(id, type), page.press(id, type)]);
        await new Promise((done) => { setTimeout(done, 50); });
        assert.equal(signIns, 1, 'one request');
        assert.deepEqual([page.elements.get('account').open, page.shownIn()], [false, 'in'], 'and never told it failed');
      } finally {
        page.put();
      }
    });
  }
});

describe('a page asking through the front door', () => {
  const check = { token: async ({ fresh }) => (fresh ? 'fresh' : 'kept') };
  const sent = [];
  const send = (answers) => async (headers) => { sent.push(headers); return Response.json(...answers.shift()); };

  it('always says it has the robot check, even for a thing to try that needs no token, so it is never taken for a page from before the door', async () => {
    sent.length = 0;
    await throughDoor(send([[{ id: 'a' }]]), { check, kept: true });
    assert.deepEqual(sent, [{ 'x-reel-check': '' }]);
    await throughDoor(send([[{ error: ROBOT_SAYS.check, check: true }, { status: 403 }], [{ id: 'b' }]]), { check, kept: true });
    assert.deepEqual(sent.slice(1), [{ 'x-reel-check': '' }, { 'x-reel-check': 'fresh' }], 'turned away for want of one, it asks again with a token');
  });

  it('sends no check at all where the door was off when the page was opened', async () => {
    sent.length = 0;
    await throughDoor(send([[{ id: 'a' }]]), { check: null });
    assert.deepEqual(sent, [{}]);
  });

  /**
   * A page whose Cloudflare script is refused (`error`), answered with a filter's own page (`page`), or never answered
   * (`hang`), as on a network that blocks Cloudflare (outside hunt F1, 18 Dec 2026): a RobotCheck on it, given up on after `wait` ms.
   */
  const blockedCheck = (how, wait = 60) => {
    const kept = Object.fromEntries(['document', 'turnstile'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
    const set = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    set('turnstile', undefined);
    set('document', {
      documentElement: { dataset: {} },
      createElement: () => {
        const heard = {};
        return { addEventListener: (type, handler) => { heard[type] = handler; }, remove() {}, heard };
      },
      head: { append: (script) => { if (how !== 'hang') setTimeout(() => script.heard[how === 'error' ? 'error' : 'load'](), 1); } }
    });
    const restore = () => { for (const [name, was] of Object.entries(kept)) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; } };
    return { check: new RobotCheck({ hidden: true }, 'key', 'make', { wait }), restore };
  };

  for (const how of ['error', 'page', 'hang']) {
    it(`gives a kept reel all the same where Cloudflare cannot be reached (its script ${how === 'error' ? 'refused' : how === 'page' ? 'answered with a block page' : 'never answered'}), and offers the ready reels for a new one`, async () => {
      const { check, restore } = blockedCheck(how);
      try {
        sent.length = 0;
        const at = Date.now();
        const given = await throughDoor(send([[{ id: 'k', watch: '/r/k' }]]), { check });
        assert.deepEqual(given.answer, { id: 'k', watch: '/r/k' }, 'a typed question kept for its words plays, as it needs no check');
        assert.deepEqual(sent, [{ 'x-reel-check': '' }], 'asked with an empty check, never none');
        assert.ok(Date.now() - at < 1000, 'within the limit');
        const refused = await throughDoor(send([[{ error: ROBOT_SAYS.check, check: true }, { status: 403 }]]), { check });
        assert.equal(refused.res.status, 403);
        assert.deepEqual(refused.answer, { error: ROBOT_SAYS.blocked, check: true, full: true, robot: true }, 'the network said, with the ready reels (full)');
        assert.equal(sent.length, 2, 'and not asked again, as no token can be had');
      } finally {
        restore();
      }
    });
  }

  // at the edge of a mast a press gets there and its answer never comes back, and nothing tells the phone so: "One moment." for as long as anybody looked (24 Dec 2026)
  it('says so when no answer comes, sends the same press again, and in the end says it could not be reached', async () => {
    const goes = [], still = [], quick = { slow: 15, lost: 40, still: () => still.push(goes.length) };
    const quiet = (answers) => (headers, { signal }) => { goes.push(headers); return answers.shift() ?? new Promise((done, failed) => { signal.addEventListener('abort', () => failed(new DOMException('stopped', 'AbortError'))); }); };
    const { answer } = await answerTo(quiet([null, null, Response.json({ watch: '/r/a' })]), { 'x-reel-press': 'one' }, { again: true, ...quick });
    assert.deepEqual([answer, goes, still], [{ watch: '/r/a' }, Array(3).fill({ 'x-reel-press': 'one' }), [1, 2]], 'the same press, for which the service gives one reel');
    goes.length = 0;
    await assert.rejects(answerTo(quiet([]), {}, { again: true, ...quick }), (err) => err instanceof TypeError, 'as a browser says it could not reach the site');
    assert.equal(goes.length, 3);
    goes.length = 0;
    await assert.rejects(answerTo(quiet([]), {}, quick), (err) => err instanceof TypeError);
    assert.equal(goes.length, 1, 'a browser that cannot say which press it is never asks twice, or two reels would be made');
  });

  it('waits on as long as a photo is still going, and stops at once for whoever thinks better of it', async () => {
    const slowly = async (headers, { moved }) => { for (let n = 0; n < 6; n++) { await new Promise((done) => { setTimeout(done, 20); }); moved(); } return Response.json({ watch: '/r/b' }); };
    let still = 0;
    assert.deepEqual((await answerTo(slowly, {}, { slow: 45, lost: 60, still: () => { still += 1; } })).answer, { watch: '/r/b' });
    assert.equal(still, 0);
    const stop = new AbortController(), waits = (headers, { signal }) => new Promise((done, failed) => { signal.addEventListener('abort', () => failed(new DOMException('stopped', 'AbortError'))); });
    setTimeout(() => stop.abort(), 10);
    await assert.rejects(answerTo(waits, {}, { again: true, lost: 5000, stop: stop.signal }), { name: 'AbortError' });
  });

  // at 4 KB a second the browser had let go of a photo's last piece a minute and a half before the line had carried it: cut off, and sent again from nothing, it never got there (24 Dec 2026)
  it('gives a photo as long as a slow line needs, and asks what became of it meanwhile', async () => {
    assert.deepEqual([photoLost(500_000)(false), photoLost(500_000)(true)], [60_000, 310_000], 'a minute with nothing moving, and a second more for each 2 KB once the browser has let go of it all');
    const later = (ms, give) => (headers, { signal, moved }) => new Promise((done, failed) => {
      signal.addEventListener('abort', () => failed(new DOMException('stopped', 'AbortError')));
      moved(true);
      setTimeout(() => done(give()), ms);
    });
    let goes = 0, looked = 0;
    const answer = () => Response.json({ watch: '/r/c' }), given = { again: true, slow: 5, look: 15, lost: (gone) => (gone ? 400 : 5) };
    const send = (ms) => (...all) => { goes += 1; return later(ms, answer)(...all); };
    assert.deepEqual((await answerTo(send(80), {}, { ...given, found: async () => { looked += 1; return null; } })).answer, { watch: '/r/c' });
    assert.equal(goes, 1, 'not begun yet, it is left to come');
    assert.ok(looked >= 2, `asked about ${looked} times`);
    goes = 0;
    const began = Date.now(), its = await answerTo(send(5000), {}, { ...given, found: async () => ({ res: { ok: true, status: 200 }, answer: { watch: '/r/d' } }) });
    assert.deepEqual([its.answer, its.res.ok, goes], [{ watch: '/r/d' }, true, 1], 'its answer lost, its reel is given and nothing is sent again');
    assert.ok(Date.now() - began < 1000);
    await assert.rejects(answerTo((headers, { signal }) => new Promise((done, failed) => { signal.addEventListener('abort', () => failed(new DOMException('stopped', 'AbortError'))); }), {},
      { ...given, found: async () => { throw new TypeError('no line'); } }), (err) => err instanceof TypeError, 'and with nothing moving at all, it says so');
  });

  // told to check the internet and try again, somebody did, with full signal, and waited 27 seconds to be told that it did not work (24 Dec 2026)
  it('asks the check again once the signal is back, where it was asked for without one', async () => {
    const was = ['turnstile', 'document', 'navigator'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]), put = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    let settings = null, runs = 0;
    put('turnstile', { render: (container, given) => { settings = given; return 1; }, reset() {}, execute() { runs += 1; if (navigator.onLine) setTimeout(() => settings.callback(`run ${runs}`), 5); } });
    put('document', { documentElement: { dataset: {} } });
    put('navigator', { onLine: false });
    const soon = () => new Promise((done) => { setTimeout(done, 5); });
    try {
      const check = new RobotCheck({ hidden: true }, 'key', 'make', { wait: 2000, slow: 2000 });
      check.warm();
      await soon();
      put('navigator', { onLine: true });
      assert.equal(await check.token(), 'run 2', 'at the press');
      put('navigator', { onLine: false });
      check.warm();
      await soon();
      put('navigator', { onLine: true });
      check.again();   // as the browser says it is online
      await soon();
      await soon();
      assert.deepEqual([await check.token(), runs], ['run 4', 4]);
      check.warm();
      check.again();
      assert.deepEqual([await check.token(), runs], ['run 5', 5], 'one asked for with a signal is left alone');
      check.warm();
      check.again({ sure: true });
      assert.equal(await check.token(), 'run 6', 'unless a press beside it never got out');
      // begun with a signal, which goes while it is half way there: Cloudflare's own wait is half a minute
      const { execute } = globalThis.turnstile;
      globalThis.turnstile.execute = () => { runs += 1; };
      const press = check.token();
      await soon();
      check.cutOff();
      globalThis.turnstile.execute = execute;
      check.again();   // it is back
      assert.deepEqual([await press, runs], ['run 8', 8], 'and one that was cut off half way is asked for afresh too');
      check.cutOff();
      assert.equal(check.waiting, null, 'with none on its way there is nothing to be cut off');
    } finally {
      for (const [name, before] of was) { if (before) Object.defineProperty(globalThis, name, before); else delete globalThis[name]; }
    }
  });

  it('waits longer for a slow check once Cloudflare\'s script is here, as then no network blocks it, but not for ever', async () => {
    // a busy computer took 13 seconds over it, and was told at 10 that its network blocks it (23 Dec 2026)
    const was = ['turnstile', 'document'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    let settings = null, takes = 80;
    Object.defineProperty(globalThis, 'turnstile', { value: { render: (container, given) => { settings = given; return 1; }, reset() {}, execute() { if (takes) setTimeout(() => settings.callback('slow'), takes); } }, configurable: true, writable: true });
    Object.defineProperty(globalThis, 'document', { value: { documentElement: { dataset: {} } }, configurable: true, writable: true });
    try {
      assert.equal(await new RobotCheck({ hidden: true }, 'key', 'make', { wait: 20, slow: 5000 }).token(), 'slow');
      takes = 0;
      await assert.rejects(new RobotCheck({ hidden: true }, 'key', 'make', { wait: 20, slow: 40 }).token(), { message: 'check' }, 'and then it says to try again, never that the network blocks it');
      assert.ok(CHECK_SLOW_MS > 2 * 13_000 && CHECK_SLOW_MS <= 30_000);
    } finally {
      for (const [name, before] of was) { if (before) Object.defineProperty(globalThis, name, before); else delete globalThis[name]; }
    }
  });

  it('waits for a press Cloudflare asks for, as long as Cloudflare waits, not the limit', async () => {
    const kept = Object.getOwnPropertyDescriptor(globalThis, 'turnstile');
    let settings = null;
    Object.defineProperty(globalThis, 'turnstile', { value: { render: (container, given) => { settings = given; return 1; }, reset() {}, execute() { settings['before-interactive-callback'](); setTimeout(() => settings.callback('pressed'), 80); } }, configurable: true, writable: true });
    const documentWas = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', { value: { documentElement: { dataset: {} } }, configurable: true, writable: true });
    try {
      const container = { hidden: true };
      assert.equal(await new RobotCheck(container, 'key', 'make', { wait: 20 }).token(), 'pressed');
    } finally {
      if (kept) Object.defineProperty(globalThis, 'turnstile', kept); else delete globalThis.turnstile;
      if (documentWas) Object.defineProperty(globalThis, 'document', documentWas); else delete globalThis.document;
    }
  });

  /** Cloudflare as it is when it is not sure of somebody: it wants a tick, which `ticks.give()` makes. `was` puts the page back. */
  const wantsTick = () => {
    const kept = ['turnstile', 'document'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]), ticks = {};
    const put = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    put('turnstile', { render: (container, given) => { ticks.settings = given; return 1; }, reset() {}, execute() { ticks.settings['before-interactive-callback'](); } });
    put('document', { documentElement: { dataset: {} } });
    ticks.give = () => { ticks.settings['after-interactive-callback'](); ticks.settings.callback('ticked'); };
    ticks.was = () => { for (const [name, had] of kept) { if (had) Object.defineProperty(globalThis, name, had); else delete globalThis[name]; } };
    return ticks;
  };
  const turn = () => new Promise((done) => { setTimeout(done, 0); });

  it('brings the tick it wants into sight, and tells the press that waits on it, which goes on once it is given', async () => {
    const ticks = wantsTick(), did = [];
    try {
      const container = { hidden: true, scrollIntoView: (how) => did.push(`${container.hidden ? 'hidden' : 'shown'}, ${how.block}`) };
      const token = new RobotCheck(container, 'key', 'make', { wait: 20 }).token({ wanted: (on) => did.push(on) });
      await turn();
      assert.deepEqual(did, [true, 'shown, center'], 'said first, as the words may move it');
      ticks.give();
      assert.equal(await token, 'ticked');
      assert.deepEqual(did, [true, 'shown, center', false]);
      assert.equal(container.hidden, true);
    } finally { ticks.was(); }
  });

  it('has Cloudflare draw its narrow tick box where the wide one would run off a small phone', async () => {
    const ticks = wantsTick(), sizes = [];
    try {
      for (const room of [240, 299, 300, 672, 0]) {
        const container = { hidden: true, get clientWidth() { return this.hidden ? 0 : room; } };
        new RobotCheck(container, 'key', 'make').warm();
        await turn();
        sizes.push(ticks.settings.size);
        ticks.give();
      }
      assert.deepEqual(sizes, ['compact', 'compact', 'flexible', 'flexible', 'flexible']);
    } finally { ticks.was(); }
  });

  it('moves nothing while somebody is still typing, and brings the tick into sight once they press', async () => {
    const ticks = wantsTick(), did = [];
    try {
      const container = { hidden: true, scrollIntoView: () => did.push('in sight') }, check = new RobotCheck(container, 'key', 'make', { wait: 20 });
      check.warm();
      await turn();
      assert.equal(container.hidden, false, 'it can be ticked already');
      assert.deepEqual(did, []);
      const token = check.token({ wanted: (on) => did.push(on) });
      await turn();
      assert.deepEqual(did, [true, 'in sight']);
      ticks.give();
      assert.equal(await token, 'ticked');
      // given up on by Cloudflare, or gone wrong: the next press is told afresh
      const next = check.token({ wanted: (on) => did.push(on) });
      await turn();
      ticks.settings['timeout-callback']();
      await assert.rejects(next, { message: 'check' });
      assert.deepEqual(did, [true, 'in sight', false, true, 'in sight', false]);
    } finally { ticks.was(); }
  });

  it('says a check Cloudflare would not pass as before, and keeps the service\'s own words when it could not reach Cloudflare', async () => {
    sent.length = 0;
    const said = await throughDoor(send([[{ error: ROBOT_SAYS.check, check: true }, { status: 403 }]]), { check: { token: async () => { throw new Error('check'); } } });
    assert.deepEqual(said.answer, { error: ROBOT_SAYS.check, check: true, full: true, robot: true });
    const down = await throughDoor(send([[{ error: ROBOT_SAYS.unreached, check: true }, { status: 403 }], [{ error: ROBOT_SAYS.unreached, check: true }, { status: 403 }]]), { check });
    assert.deepEqual(down.answer, { error: ROBOT_SAYS.unreached, check: true, full: true, robot: true }, 'asked twice, as a fresh token may pass');
    assert.deepEqual(sent.slice(1), [{ 'x-reel-check': 'kept' }, { 'x-reel-check': 'fresh' }]);
  });
});

describe('sign-in emails while Resend has trouble', () => {
  const BASE = 'https://reels.example', LIMIT_MS = 300;
  const db = new MemoryDb(), logged = [], delivered = [];
  // Resend, standing in: `answer` says what it does with each email, given what was sent and the request's signal
  let answer = async () => Response.json({ id: 're' });
  const resend = async (url, init) => {
    assert.equal(url, 'https://api.resend.com/emails');
    return answer({ body: JSON.parse(init.body), headers: init.headers, signal: init.signal });
  };
  const take = (body) => { delivered.push(body); return /^(\d{6}) is your/.exec(body.subject)[1]; };
  const never = ({ signal }) => new Promise((_, failed) => signal.addEventListener('abort', () => failed(signal.reason)));
  const settings = doorSettings({ PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: TURNSTILE_TEST.passes, PIXELREEL_TURNSTILE_SECRET: 'live-secret', PIXELREEL_DOOR_SECRET: SECRET, PIXELREEL_DOOR_DB: 'memory' });
  const budget = new MailBudget({ db, now: () => DAY });
  const door = new Door({
    settings, db, reels: new Reels({ store: new DiskStore(join(tmp, 'mail-store')), record: fakeRecord, video: async () => {} }), baseUrl: BASE, budget,
    mail: signInSender({ key: 're_key', from: 'Pixel Reel <in@reels.example>', fetch: resend, ms: LIMIT_MS }),
    robot: async () => ({ ok: true }), resolve: async () => [{ exchange: 'mx.example.org', priority: 10 }], now: () => DAY, log: (line) => logged.push(line)
  });
  const server = createService({ reels: door.reels, baseUrl: BASE, writer: async () => tea, trustProxy: true, door, log: () => {} });
  let local;
  before(() => new Promise((ok) => server.listen(0, '127.0.0.1', () => { local = `http://127.0.0.1:${server.address().port}`; ok(); })));
  after(() => { server.close(); server.closeAllConnections(); });
  const post = (path, body, from = '203.0.113.9') => fetch(`${local}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-forwarded-for': from }, body: JSON.stringify({ check: 'token', ...body }) });
  const said = async (res) => [res.status, await res.json()];

  it('gives up on a Resend that never answers within the limit, not after five minutes', async () => {
    // outside hunt F4, 18 Dec 2026: no answer from Resend held the Send button 301 seconds
    answer = never;
    const at = Date.now();
    const res = await post('/account/email', { email: 'ada@example.org' }, '203.0.113.10');
    assert.ok(Date.now() - at < LIMIT_MS + 1000, `answered in ${Date.now() - at} ms`);
    assert.equal(res.status, 200, 'it may have gone all the same');
    assert.ok(logged.some((line) => line === `door: a sign-in email may not have been sent: Resend did not answer in ${LIMIT_MS / 1000} s`));
  });

  it('keeps the number and link of an email that may have gone, and sends Resend each email once', async () => {
    // outside hunt F5, 18 Dec 2026: Resend took the email and the line dropped, so the number in it had "run out"
    const keys = [];
    answer = async ({ body, headers }) => { keys.push(headers['idempotency-key']); take(body); throw new TypeError('fetch failed'); };
    const res = await post('/account/email', { email: 'bo@example.org' }, '203.0.113.11');
    assert.deepEqual(await said(res), [200, { sent: true, to: 'bo@example.org', unsure: true }], 'said with MAYBE_SENT_SAYS on the page');
    const number = /^(\d{6}) is your/.exec(delivered.at(-1).subject)[1];
    const signed = await post('/account/in', { email: 'bo@example.org', number }, '203.0.113.11');
    assert.equal(signed.status, 200, 'the number from the email that came signs in');
    assert.match(keys[0], /^[\w-]{43}$/);
    const again = signInSender({ key: 're_key', from: 'a@reels.example', fetch: async (url, init) => { keys.push(init.headers['idempotency-key']); return Response.json({ id: 'x' }); } });
    const mail = { to: 'cy@example.org', ...createLetters({ baseUrl: BASE }).signIn({ number: '123456', link: `${BASE}/#signin=abc` }) };
    await again(mail);
    await again(mail);
    const [one, two] = keys.slice(-2);
    assert.equal(one, two, 'the same email, sent twice, is one to Resend');
    assert.notEqual(keys[0], one);
  });

  it('says where an email there came back before, as Resend takes the next and sends it to nobody', async () => {
    // marked as spam once, or sent back for good, an address was told "Sent" at every press, and nothing ever came (25 Dec 2026)
    answer = async ({ body }) => { take(body); return Response.json({ id: 'ok' }); };
    const ask = async (at, email) => { const res = await fetch(`${local}/account/email`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-forwarded-for': `203.0.113.${at}` }, body: JSON.stringify({ check: 'token', email }) }); return said(res); };
    const later = async (key) => { const doc = `signins/${accountIdOf(key)}`, { data, version } = await db.get(doc); await db.put(doc, { ...data, sent: data.sent.map((time) => time - 3_700_000) }, { version }); };   // more than an hour on, as an address is sent only so many
    const plain = (to) => [200, { sent: true, to }], back = (to) => [200, { sent: true, to, back: true }];
    const numberFor = async (email) => { await later(email); await ask(30, email); return /^(\d{6}) is your/.exec(delivered.at(-1).subject)[1]; };
    assert.deepEqual(await ask(30, 'ned@example.org'), plain('ned@example.org'));
    await door.signIns.became('Ned@example.org', true);
    await later('ned@example.org');
    assert.deepEqual(await ask(30, 'ned@example.org'), back('ned@example.org'));
    assert.deepEqual(await ask(30, 'ned@example.org'), [422, { error: EMAIL_SAYS.often, sent: true, to: 'ned@example.org', back: true }], 'a second press says so too');
    // refused, that one is taken back, and what is known of the address is not
    await later('ned@example.org');
    answer = async () => Response.json({ message: 'down' }, { status: 500 });
    assert.equal((await ask(30, 'ned@example.org'))[0], 503);
    assert.equal((await db.get(`signins/${accountIdOf('ned@example.org')}`)).data.sent.length, 2, 'the refused one is taken back');
    answer = async ({ body }) => { take(body); return Response.json({ id: 'ok' }); };
    assert.deepEqual(await ask(30, 'ned@example.org'), back('ned@example.org'));
    // one came after all, or somebody signed in by it
    await door.signIns.became('ned@example.org', false);
    await later('ned@example.org');
    assert.deepEqual(await ask(30, 'ned@example.org'), plain('ned@example.org'));
    await door.signIns.became('ned@example.org', true);
    const number = /^(\d{6}) is your/.exec(delivered.at(-1).subject)[1];
    assert.equal((await post('/account/in', { email: 'ned@example.org', number }, '203.0.113.30')).status, 200);
    assert.equal((await db.get(`signins/${accountIdOf('ned@example.org')}`)).data.back, undefined);
    // it goes with their account, and the email that says so, sent back in its turn, does not bring it back; asked for again, it may
    await door.signIns.became('ned@example.org', true);
    const [cookie] = (await post('/account/in', { email: 'ned@example.org', number: await numberFor('ned@example.org') }, '203.0.113.30')).headers.getSetCookie().map((one) => one.split(';')[0]), keptOf = async () => (await db.get(`signins/${accountIdOf('ned@example.org')}`)).data;
    await door.signIns.became('ned@example.org', true);
    await numberFor('ned@example.org');   // sent, and not used
    assert.equal((await fetch(`${local}/account/close`, { method: 'POST', headers: { origin: BASE, cookie } })).status, 200);
    assert.equal((await keptOf()).back, undefined);
    assert.deepEqual([(await keptOf()).live, (await keptOf()).sent.length > 0], [[], true], 'how many it was sent still counts');
    await door.signIns.became('ned@example.org', true);
    assert.equal((await keptOf()).back, undefined, 'they are asking for nothing');
    for (let hour = 0; hour < 24; hour++) await later('ned@example.org');
    assert.deepEqual(await ask(30, 'ned@example.org'), plain('ned@example.org'));
    await door.signIns.became('ned@example.org', true);
    assert.ok((await keptOf()).back);
    // nothing is kept of an address nobody has asked to sign in with, nor said of for ever
    await door.signIns.became('kit@example.org', true);
    assert.equal(await db.get(`signins/${accountIdOf('kit@example.org')}`), null);
    let at = DAY;
    const signIns = new SignIns({ db: new MemoryDb(), secret: SECRET, now: () => at }), kit = emailOf('kit@example.org');
    await signIns.ask(kit);
    // one asked for by somebody else, to an address like theirs that nobody has, says nothing of theirs
    await signIns.became('kit+shop@example.org', true);
    at += 86_400_000;
    assert.deepEqual([(await signIns.ask(kit)).back, (at += 86_400_000, await signIns.ask(emailOf('kit+shop@example.org'))).back], [false, true]);
    await signIns.became('kit+shop@example.org', false);
    await signIns.became(kit.to, true);
    await signIns.became('kit+shop@example.org', false);
    at += 89 * 86_400_000;
    assert.equal((await signIns.ask(kit)).back, true);
    await signIns.became(kit.to, true);   // and held back again: from then
    at += 2 * 86_400_000;
    assert.equal((await signIns.ask(kit)).back, true);
    at += 90 * 86_400_000;
    assert.equal((await signIns.ask(kit)).back, false);
    // told of while the next is asked for, it is no reason to send none
    const { get } = signIns.db;
    let told = false;
    at += 86_400_000;
    signIns.db.get = async (doc) => { const found = structuredClone(await get.call(signIns.db, doc)); if (!told) { told = true; await signIns.became(kit.to, true); } return found; };
    assert.equal((await signIns.ask(kit)).back, true);
    for (const [google, way] of [[true, /Continue with Google, or write to hello@/], [false, /\. Write to hello@/]]) assert.match(cameBackSays('ned@example.org', google), way);
  });

  it('takes back what an email Resend refused counted, so a refusal costs nobody an email', async () => {
    // outside hunt F6, 18 Dec 2026: 19 refused emails from one school's connection left a new address "too many emails"
    const from = '203.0.113.12', mails = async () => (await db.get(`days/${new Date(DAY).toISOString().slice(0, 10)}`)).data.mails;
    const first = await mails();
    answer = async ({ body }) => { take(body); return Response.json({ id: 'ok' }); };
    assert.equal((await post('/account/email', { email: 'school0@example.org' }, from)).status, 200);
    let refusals = 0;
    answer = async () => (++refusals === 1 ? Response.json({ message: 'slow down' }, { status: 429 }) : Response.json({ message: 'down' }, { status: 500 }));
    for (let i = 1; i <= 20; i++) assert.deepEqual(await said(await post('/account/email', { email: `school${i}@example.org` }, from)), [503, { error: DOOR_LOST_SAYS }]);
    const sent = await mails();
    answer = async ({ body }) => { take(body); return Response.json({ id: 'ok' }); };
    const res = await post('/account/email', { email: 'school.new@example.org' }, from);
    assert.deepEqual(await said(res), [200, { sent: true, to: 'school.new@example.org' }], 'the 22nd, working, is sent');
    assert.equal(sent, first + 1, 'only the email that went counts against the day\'s');
    const number = /^(\d{6}) is your/.exec(delivered.at(-1).subject)[1];
    assert.equal((await post('/account/in', { email: 'school.new@example.org', number }, from)).status, 200);
    // a refused email to an address can be asked for again at once, as it never went
    answer = async () => Response.json({ message: 'no' }, { status: 422 });
    assert.equal((await post('/account/email', { email: 'dee@example.org' }, from)).status, 503);
    answer = async ({ body }) => { take(body); return Response.json({ id: 'ok' }); };
    assert.equal((await post('/account/email', { email: 'dee@example.org' }, from)).status, 200);
  });

  // launch hunt F8, 23 Dec 2026: on a day of 110 sign-ups the last ten were sent to "Continue with Google", which was not on the page
  it('sends nobody to Google\'s button where there is none, once the day\'s emails have gone', async () => {
    const { take: takes } = budget, ask = async (from) => said(await post('/account/email', { email: 'late@example.org' }, from));
    budget.take = async () => null;
    try {
      assert.equal(door.ways.size, 0, 'this one offers no company');
      assert.deepEqual(await ask('203.0.113.14'), [422, { error: 'Sign-in emails have run out for today. Come back tomorrow.' }]);
      door.ways.set('google', {});
      assert.deepEqual(await ask('203.0.113.15'), [422, { error: 'Sign-in emails have run out for today. Continue with Google, or come back tomorrow.', instead: 'google' }]);
    } finally {
      door.ways.delete('google');
      budget.take = takes;
    }
  });

  it('says the same where Resend counts more than are counted here, never that it could not be reached, and to everybody after without asking it', async () => {
    const was = [door.budget, answer], from = '203.0.113.16';
    door.budget = new MailBudget({ db: new MemoryDb(), now: () => DAY });
    door.ways.set('google', {});
    let asked = 0;
    answer = async () => { asked++; return Response.json({ statusCode: 429, name: 'daily_quota_exceeded', message: 'You have reached your daily email quota.' }, { status: 429 }); };
    try {
      const kindly = [422, { error: 'Sign-in emails have run out for today. Continue with Google, or come back tomorrow.', instead: 'google' }];
      for (const email of ['full@example.org', 'full@example.org', 'after@example.org']) assert.deepEqual(await said(await post('/account/email', { email }, from)), kindly);
      assert.equal(asked, 1);
      // too many in a second is not that: it is tried again
      door.budget = new MailBudget({ db: new MemoryDb(), now: () => DAY });
      answer = async () => Response.json({ statusCode: 429, name: 'rate_limit_exceeded' }, { status: 429 });
      assert.equal((await post('/account/email', { email: 'soon@example.org' }, from)).status, 503);
      assert.ok(await door.budget.take('other'));
    } finally { door.ways.delete('google'); [door.budget, answer] = was; }
  });

  it('says when a connection has asked for too many, in words that do not blame the address', async () => {
    const from = '203.0.113.13';
    answer = async ({ body }) => { take(body); return Response.json({ id: 'ok' }); };
    for (let i = 0; i < 40; i++) assert.equal((await post('/account/email', { email: `many${i}@example.org` }, from)).status, 200);
    assert.deepEqual(await said(await post('/account/email', { email: 'fresh@example.org' }, from)), [422, { error: 'Sign-in emails from here have run out for today. Come back tomorrow.' }]);
    assert.equal(SIGNED_SAYS.many, 'Too many new accounts from here today. Come back tomorrow.', 'as too many new accounts from one connection says');
  });

  it('counts a connection\'s emails as they are asked for, so that many asked for at one moment are no more than its day\'s', async () => {
    const was = [door.budget, answer], from = '203.0.113.17', slow = (door.budget = new MailBudget({ db: new MemoryDb(), now: () => DAY })), takes = slow.take.bind(slow);
    answer = async ({ body }) => { take(body); return Response.json({ id: 'ok' }); };
    // a database that answers after every one of them has been asked for, as a real one may
    slow.take = async (kind) => { await new Promise((done) => { setTimeout(done, 60); }); return takes(kind); };
    const burst = (many, name, at) => Promise.all(Array.from({ length: many }, async (_, i) => (await post('/account/email', { email: `${name}${i}@example.org` }, at)).status));
    try {
      const sent = await burst(50, 'burst', from);
      assert.deepEqual([sent.filter((status) => status === 200).length, sent.filter((status) => status === 422).length], [40, 10]);
      assert.equal((await post('/account/email', { email: 'elsewhere@example.org' }, '203.0.113.18')).status, 200, 'and there are some left for everybody else');
      // where none was sent, none is counted
      slow.take = async () => null;
      assert.deepEqual(await burst(3, 'none', '203.0.113.19'), [422, 422, 422]);
      slow.take = async () => { throw new Error('the database is away'); };
      assert.deepEqual(await burst(2, 'away', '203.0.113.19'), [503, 503]);
      assert.equal(door.emailsBy.count('203.0.113.19'), 0);
    } finally { [door.budget, answer] = was; }
  });
});

describe('a new reel through the front door', () => {
  const BASE = 'https://reels.example', BUTTON = 'abcdefghijklmnopabcdefghijklmnop';
  const now = DAY;
  const db = new MemoryDb();
  const logged = [], mails = [];
  const money = new Money({ stop: 200, pot: 100, db, now: () => now, log: (line) => logged.push(line) });
  let answers = [];
  // the writer as Claude would be: a reel, at a cost
  const writer = async (source, more = {}) => {
    more.onCost?.(1);
    const next = answers.shift() ?? tea;
    if (next instanceof Error) throw next;
    return next;
  };
  const reels = new Reels({ store: new DiskStore(join(tmp, 'store')), record: fakeRecord, video: async () => {}, spend: (cents, about) => money.spend(cents, about), ended: (id) => money.end(id), now: () => now });
  const cloudflare = fakeCloudflare();
  const settings = doorSettings({
    PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: TURNSTILE_TEST.passes, PIXELREEL_TURNSTILE_SECRET: 'live-secret', PIXELREEL_DOOR_SECRET: SECRET, PIXELREEL_DOOR_DB: 'memory',
    PIXELREEL_REELS_WITHOUT_ACCOUNT: '2/day', PIXELREEL_REELS_PLAN_FREE: '3/day', PIXELREEL_REELS_PER_CONNECTION: '3'
  });
  let googleToken = null, facebookSays = null;
  const sessions = new Sessions({ secret: SECRET, secure: true, now: () => now });
  const facebook = createFacebook({ appId: 'app', appSecret: 'secret', baseUrl: BASE, sessions, fetch: async (url) => (String(url).includes('access_token?') || String(url).endsWith('/access_token') ? Response.json({ access_token: 'token' }) : facebookSays ? Response.json(facebookSays) : new Response('busy', { status: 500 })), now: () => now });
  const google = createGoogle({ clientId: 'client', clientSecret: 'secret', baseUrl: BASE, sessions, fetch: async () => Response.json({ id_token: googleToken }), now: () => now });
  const door = new Door({
    settings, db, money, reels, baseUrl: BASE, mail: async (message) => { mails.push(message); return { id: 'm' }; }, budget: new MailBudget({ db, now: () => now }),
    robot: createRobotCheck({ secret: 'live-secret', hostname: 'reels.example', fetch: cloudflare.fetch, now: () => now }), google, facebook,
    resolve: async () => [{ exchange: 'mx.example.org', priority: 10 }], now: () => now, log: (line) => logged.push(line)
  });
  const server = createService({ reels, baseUrl: BASE, limits: { tries: new RateLimit({ perHour: 1000, perDay: 1000 }) }, writer, trustProxy: true, extensions: [BUTTON], door, money, log: (line) => logged.push(line) });
  let local;
  before(() => new Promise((ok) => server.listen(0, '127.0.0.1', () => { local = `http://127.0.0.1:${server.address().port}`; ok(); })));
  after(() => { server.close(); server.closeAllConnections(); });

  let tokens = 0;
  const token = (action = 'make') => `good:${action}:${++tokens}`;
  const ask = (headers = {}, body = { about: 'tea' }) => fetch(`${local}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-reel-place': 'anywhere', 'x-forwarded-for': '203.0.113.1', ...headers }, body: JSON.stringify(body) });
  const post = (path, body, headers = {}) => fetch(`${local}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-forwarded-for': '203.0.113.1', ...headers }, body: JSON.stringify(body) });
  const cookieOf = (res, name) => res.headers.getSetCookie().find((line) => line.startsWith(`${name}=`))?.split(';')[0] ?? null;
  const written = async () => { await server.written(); await reels.idle(); };

  it('asks a page opened before the door was on to reload, as it has no robot check to send, rather than to try again', async () => {
    const res = await ask();   // a tab left open while the door was off says where its visitor is, and has no x-reel-check at all
    assert.equal(res.status, 409);
    assert.deepEqual(await res.json(), { error: RELOAD_SAYS });
    assert.ok(!logged.some((line) => line.startsWith('try:')), 'nothing was asked of the writer');
  });

  it('is not begun without a robot check that passes, and nothing is spent', async () => {
    for (const headers of [{ 'x-reel-check': '' }, { 'x-reel-check': 'forged' }, { 'x-reel-check': 'x'.repeat(3000) }]) {
      const res = await ask(headers);
      assert.equal(res.status, 403);
      assert.deepEqual(await res.json(), { error: ROBOT_SAYS.check, check: true });
    }
    const down = await ask({ 'x-reel-check': 'down' });
    assert.deepEqual(await down.json(), { error: ROBOT_SAYS.unreached, check: true });
    assert.equal((await money.sums()).spent, 0);
    assert.ok(!logged.some((line) => line.startsWith('try:')), 'and nothing was asked of the writer');
  });

  it('lets a person in, counts it on their device, and never takes the same token twice', async () => {
    const check = token();
    const res = await ask({ 'x-reel-check': check });
    assert.equal(res.status, 200);
    const { id, last } = await res.json();
    assert.equal(last, null, 'one more to make before they are asked to join');
    const made = cookieOf(res, MADE_COOKIE);
    assert.equal(made, `${MADE_COOKIE}=2026-12-18.${id}`);
    assert.match(res.headers.getSetCookie()[0], /HttpOnly; SameSite=Lax; Secure$/);
    assert.equal((await ask({ 'x-reel-check': check, cookie: made })).status, 403, 'a token used is used');
    await written();
    assert.ok((await money.sums()).spent > 0, 'what it cost is counted');
  });

  it('asks somebody without an account to sign in once their device has made its allowance', async () => {
    const first = await ask({ 'x-reel-check': token(), 'x-forwarded-for': '198.51.100.7' });
    const device = cookieOf(first, MADE_COOKIE);
    const second = await ask({ 'x-reel-check': token(), 'x-forwarded-for': '198.51.100.7', cookie: device });
    assert.equal(second.status, 200);
    assert.equal((await second.json()).last, dayEnds(now), 'their last, told as it is begun: they are asked beside it');
    const third = await ask({ 'x-reel-check': token(), 'x-forwarded-for': '198.51.100.7', cookie: cookieOf(second, MADE_COOKIE) });
    assert.equal(third.status, 401);
    assert.deepEqual(await third.json(), { error: SIGN_UP_SAYS.more, signup: true });
    await written();
  });

  it('and their connection, a few, however many devices or cleared cookies', async () => {
    const at = { 'x-forwarded-for': '192.0.2.50' };
    const said = [];
    for (let i = 0; i < 5; i++) said.push((await ask({ ...at, 'x-reel-check': token() })).status);
    assert.deepEqual(said, [200, 200, 200, 401, 401], 'three a connection, then sign in');
    await written();
  });

  it('gives back a reel that failed through no doing of theirs', async () => {
    const at = { 'x-forwarded-for': '192.0.2.77' };
    const bad = { format: 'pixelreel/1', title: 'Broken', scenes: [] };
    answers = [bad, bad, bad, bad];
    const failed = await ask({ ...at, 'x-reel-check': token() });
    assert.equal(failed.status, 200);
    await written();
    answers = [];
    const { id, key } = await failed.json();
    assert.equal((await reels.status(id)).givenBack, true);
    // the device's cookie lists every reel it made, the failed one among them, and only the failed one is not counted
    let device = cookieOf(failed, MADE_COOKIE);
    for (let i = 0; i < 2; i++) {
      const next = await ask({ ...at, 'x-reel-check': token(), cookie: device });
      assert.equal(next.status, 200, 'it does not count');
      device = cookieOf(next, MADE_COOKIE);
    }
    assert.equal(device.split('.').length, 4, 'the day and three reels');
    // deleted, it was a reel that is gone, and those count: told it had not used one up, they were asked to sign in (25 Dec 2026)
    const tidied = await stop({ id, key }, { ...at, cookie: device });
    assert.deepEqual([tidied.status, tidied.device.includes(id), tidied.device.split('.').length], [200, false, 3]);
    device = tidied.device;
    assert.equal((await ask({ ...at, 'x-reel-check': token(), cookie: device })).status, 401, 'the two that were made do');
    await written();
  });

  it('gives back a reel lost to a fault of the service\'s own', async () => {
    // the store could not take it as it was written: "Something went wrong", and somebody without an account was asked to sign in for another (25 Dec 2026)
    const at = { 'x-forwarded-for': '192.0.2.78' };
    answers = [new Error('the store cannot be reached')];
    const failed = await ask({ ...at, 'x-reel-check': token() });
    await written();
    answers = [];
    const status = await reels.status((await failed.json()).id);
    assert.deepEqual([status.state, status.givenBack], ['failed', true]);
  });

  it('gives back a reel once the account can be reached again, where it could not be just as the reel failed', async (t) => {
    // the fault that ended the reel is often the one that keeps its account out of reach, and it was asked once: a member stayed a reel short (25 Dec 2026)
    const { id } = await door.accounts.signIn(emailOf('later@example.org'), 'email'), from = { 'x-forwarded-for': '198.51.100.205', cookie: door.sessions.cookie(id, 0).split(';')[0] };
    const { giveBack } = door.accounts, { againMs, record } = reels, made = async () => door.accounts.made(await door.accounts.find(id), { period: 'day' });
    t.after(() => { delete door.accounts.giveBack; Object.assign(reels, { againMs, record }); });
    reels.againMs = 5;
    for (const [why, breaks] of [['its writer', () => { answers = [new Error('the line went quiet')]; }], ['its voice', () => { answers = []; reels.record = async () => { throw new Error('the voice broke'); }; }]]) {
      let away = 3;
      door.accounts.giveBack = (...given) => (away-- > 0 ? Promise.reject(new Error('the accounts are away')) : giveBack.apply(door.accounts, given));
      breaks();
      const reel = await (await ask({ ...from, 'x-reel-check': token() })).json();
      await written();
      for (let i = 0; i < 400 && !(await reels.status(reel.id)).givenBack; i++) await new Promise((ok) => { setTimeout(ok, 5); });
      const { state, givenBack } = await reels.status(reel.id);
      assert.deepEqual([state, givenBack, away, await made()], ['failed', true, -1, 0], why);
    }
  });

  /** Stop, on a reel's page: whoever has `key` deletes reel `id`. */
  const stop = async ({ id, key }, headers = {}) => {
    const res = await fetch(`${local}/r/${id}`, { method: 'DELETE', headers: { origin: BASE, 'x-reel-key': key, ...headers } });
    return { status: res.status, device: cookieOf(res, MADE_COOKIE), ...(await res.json()) };
  };

  it('gives back a reel stopped before it was written, to the device it was made on, so that the changed question can be asked', async (t) => {
    // "Stop and change my question", pressed, used the one free reel, and the changed question was asked to sign in (24 Dec 2026)
    const at = { 'x-forwarded-for': '198.51.100.201' };
    let device = null, fails = null;
    t.after(() => fails?.(new TryError('Over.')));   // nothing waits for its writer, whatever went wrong here
    for (const [, left] of [[1, 2], [2, 1]]) {
      answers = [new Promise((ok, no) => { fails = no; })];
      const begun = await ask({ ...at, 'x-reel-check': token(), ...(device ? { cookie: device } : {}) }), reel = await begun.json();
      device = cookieOf(begun, MADE_COOKIE);
      if (left === 1) assert.equal(reel.last, dayEnds(now), 'their last, until it is stopped');
      const stopped = await stop(reel, { ...at, cookie: device });
      assert.deepEqual([stopped.status, stopped.deleted, stopped.stopped, stopped.last], [200, true, { back: true, left }, null]);
      assert.ok(!stopped.device.includes(reel.id), 'their device no longer lists it');
      device = stopped.device;
      fails(new TryError('That link did not open.', { unread: true }));   // its writer gives up only now, and it is given back once
      await written();
      assert.equal((await stop(reel, at)).status, 404);
      const next = await ask({ ...at, 'x-reel-check': token(), cookie: device });
      if (left === 2) { assert.equal(next.status, 200); device = cookieOf(next, MADE_COOKIE); await written(); }
      else assert.equal(next.status, 401, 'the connection it came from still counts each: three a day here');
    }
  });

  it('gives back a reel stopped by two presses at once, whichever of them deletes it', async (t) => {
    const { id } = await door.accounts.signIn(emailOf('twice@example.org'), 'email'), from = { 'x-forwarded-for': '198.51.100.203', cookie: door.sessions.cookie(id, 0).split(';')[0] };
    let fails = null, gone = null, calls = 0;
    const deleted = new Promise((ok) => { gone = ok; }), remove = reels.remove;
    t.after(() => { reels.remove = remove; fails?.(new TryError('Over.')); });
    answers = [new Promise((ok, no) => { fails = no; })];
    const reel = await (await ask({ ...from, 'x-reel-check': token() })).json();
    // the first press is slow to delete it, and the second gets there before it
    reels.remove = async (which) => {
      if (++calls === 1) { await deleted; return remove.call(reels, which); }
      try { return await remove.call(reels, which); } finally { gone(); }
    };
    const said = await Promise.all([stop(reel, from), stop(reel, from)]);
    fails(new TryError('That link did not open.', { unread: true }));
    await written();
    assert.deepEqual(said.map((each) => each.stopped).filter(Boolean), [{ back: true, left: 3 }], 'said once');
    assert.equal(door.accounts.made(await door.accounts.find(id), { period: 'day' }), 0, 'and given back once');
  });

  it('gives a reel back once, and says so, where it fails by itself while the press deletes it', async (t) => {
    const { id } = await door.accounts.signIn(emailOf('meets@example.org'), 'email'), from = { 'x-forwarded-for': '198.51.100.204', cookie: door.sessions.cookie(id, 0).split(';')[0] };
    await ask({ ...from, 'x-reel-check': token() });   // one of theirs, which a second giving back would take
    await written();
    let fails = null;
    const remove = reels.remove;
    t.after(() => { reels.remove = remove; fails?.(new TryError('Over.')); });
    answers = [new Promise((ok, no) => { fails = no; })];
    const reel = await (await ask({ ...from, 'x-reel-check': token() })).json();
    reels.remove = async (which) => {
      fails(new TryError('That link did not open.', { unread: true }));
      await server.written();
      return remove.call(reels, which);
    };
    assert.deepEqual((await stop(reel, from)).stopped, { back: true, left: 2 });
    assert.equal(door.accounts.made(await door.accounts.find(id), { period: 'day' }), 1);
  });

  it('gives a reel back once where another copy of the service has deleted it first, as a release may', async (t) => {
    const { id } = await door.accounts.signIn(emailOf('copies@example.org'), 'email'), from = { 'x-forwarded-for': '198.51.100.205', cookie: door.sessions.cookie(id, 0).split(';')[0] };
    await ask({ ...from, 'x-reel-check': token() });
    await written();
    let fails = null;
    const remove = reels.remove, made = async () => door.accounts.made(await door.accounts.find(id), { period: 'day' });
    t.after(() => { reels.remove = remove; fails?.(new TryError('Over.')); });
    answers = [new Promise((ok, no) => { fails = no; })];
    const reel = await (await ask({ ...from, 'x-reel-check': token() })).json();
    assert.equal(await made(), 2);
    // the other copy, which has none of this one's writing in hand, deletes it and gives it back
    reels.remove = async (which) => {
      const { counted } = await reels.status(which);
      await new Reels({ store: reels.store, record: fakeRecord, now: () => now }).remove(which);
      await door.accounts.stopped(counted.account, counted.taken, which);
      return remove.call(reels, which);
    };
    assert.equal((await stop(reel, from)).stopped, undefined, 'the other copy has said it');
    fails(new TryError('That link did not open.', { unread: true }));
    await written();
    assert.equal(await made(), 1);
  });

  it('gives a reel back once where two copies of the service both find it there to delete', async (t) => {
    const { id } = await door.accounts.signIn(emailOf('both@example.org'), 'email'), from = { 'x-forwarded-for': '198.51.100.206', cookie: door.sessions.cookie(id, 0).split(';')[0] };
    await ask({ ...from, 'x-reel-check': token() });
    await written();
    let fails = null;
    const remove = reels.remove;
    t.after(() => { reels.remove = remove; fails?.(new TryError('Over.')); });
    answers = [new Promise((ok, no) => { fails = no; })];
    const reel = await (await ask({ ...from, 'x-reel-check': token() })).json();
    // the other copy found it there as this one did, so both delete it, and it is the first of them to give it back
    reels.remove = async (which) => {
      const { counted } = await reels.status(which), gone = await remove.call(reels, which);
      assert.equal(await door.accounts.stopped(counted.account, counted.taken, which), 'back');
      return gone;
    };
    assert.deepEqual((await stop(reel, from)).stopped, { back: true, left: 2 }, 'and this one says so too');
    const now = await door.accounts.find(id);
    assert.deepEqual([door.accounts.made(now, { period: 'day' }), now.stops.count], [1, 1]);
  });

  // its page asks every second or two, and had Stop on it for a moment after it was written: pressed then, it was one of theirs, and nothing said so (25 Dec 2026)
  it('gives back a reel stopped as it is written, before a line of it is read', async (t) => {
    const { id } = await door.accounts.signIn(emailOf('justthen@example.org'), 'email'), from = { 'x-forwarded-for': '198.51.100.207', cookie: door.sessions.cookie(id, 0).split(';')[0] };
    const { record } = reels, reads = [];
    t.after(() => { reels.record = record; for (const read of reads.splice(0)) read(); });
    reels.record = (...given) => new Promise((ok) => { reads.push(ok); }).then(() => record(...given));
    const [read, begun, waits] = [await (await ask({ ...from, 'x-reel-check': token() })).json(), await (await ask({ ...from, 'x-reel-check': token() })).json(), await (await ask({ ...from, 'x-reel-check': token() })).json()];
    await server.written();
    await reels.update(begun.id, { state: 'recording' });
    await reels.update(read.id, { state: 'recording', recorded: 1 });
    assert.deepEqual([(await reels.status(waits.id)).state, (await stop(waits, from)).stopped], ['queued', { back: true, left: 1 }]);
    assert.deepEqual((await stop(begun, from)).stopped, { back: true, left: 2 }, 'its voice has only just been asked for');
    assert.equal((await stop(read, from)).stopped, undefined, 'and one they can hear is theirs');
    assert.equal(door.accounts.made(await door.accounts.find(id), { period: 'day' }), 1);
    reels.record = record; for (const read of reads.splice(0)) read();
    await written();
  });

  it('gives an account back a reel stopped before it was written, three a day, and says how many are left', async (t) => {
    const { id } = await door.accounts.signIn(emailOf('stops@example.org'), 'email'), from = { 'x-forwarded-for': '198.51.100.202', cookie: door.sessions.cookie(id, 0).split(';')[0] };
    const made = async () => door.accounts.made(await door.accounts.find(id), { period: 'day' }), said = [];
    let fails = null;
    t.after(() => fails?.(new TryError('Over.')));
    for (let i = 0; i < 4; i++) {
      answers = [new Promise((ok, no) => { fails = no; })];
      const reel = await (await ask({ ...from, 'x-reel-check': token() })).json();
      const [one, other] = await Promise.all([stop(reel, from), stop(reel, from)]);   // pressed twice
      said.push([one, other].find((each) => each.stopped)?.stopped);
      fails(new TryError('That link did not open.', { unread: true }));
      await written();
    }
    assert.deepEqual(said, [...Array(3).fill({ back: true, left: 3 }), { back: false, most: 3, left: 2 }]);
    assert.equal(await made(), 1, 'the fourth is one of theirs');
    // one that is written is theirs, deleted or not
    const reel = await (await ask({ ...from, 'x-reel-check': token() })).json();
    await written();
    assert.deepEqual([(await stop(reel, from)).stopped, await made()], [undefined, 2]);
  });

  it('gives back a reel that was written and could not be heard, to their device and their connection', async () => {
    // told to try again, a visitor who did was asked to sign in (bug hunt, 24 Dec 2026)
    const at = { 'x-forwarded-for': '192.0.2.79' }, record = reels.record;
    reels.record = async () => { throw new Error('the voice broke'); };
    let device = null;
    for (let i = 0; i < 4; i++) {
      const lost = await ask({ ...at, 'x-reel-check': token(), ...(device ? { cookie: device } : {}) });
      assert.equal(lost.status, 200, 'more than their device has, or their connection, as none counts');
      device = cookieOf(lost, MADE_COOKIE);
      await written();
      const { state, givenBack, counted, unread } = await reels.status((await lost.json()).id);
      assert.deepEqual([state, givenBack, counted, unread], ['failed', true, undefined, undefined]);
    }
    reels.record = record;
    for (let i = 0; i < 2; i++) {
      const next = await ask({ ...at, 'x-reel-check': token(), cookie: device });
      assert.equal(next.status, 200);
      device = cookieOf(next, MADE_COOKIE);
    }
    assert.equal((await ask({ ...at, 'x-reel-check': token(), cookie: device })).status, 401, 'the two that play do count');
    await written();
  });

  it('gives back a question about now that could not be answered as today\'s web searches were used up', async () => {
    // time hunt F3, 18 Dec 2026: Pixel Reel's own daily searches ran out, so the writer said it could not, and the visitor lost a reel for it
    const at = { 'x-forwarded-for': '192.0.2.78' };
    answers = [new TryError('Today\'s live search allowance is used up, so I cannot say who is prime minister today.', { ours: true })];
    const failed = await ask({ ...at, 'x-reel-check': token() });
    assert.equal(failed.status, 200);
    await written();
    const { id } = await failed.json();
    assert.deepEqual([(await reels.status(id)).state, (await reels.status(id)).givenBack], ['failed', true]);
    const device = cookieOf(failed, MADE_COOKIE);
    for (let i = 0; i < 2; i++) assert.equal((await ask({ ...at, 'x-reel-check': token(), cookie: device })).status, 200, 'it does not count');
    await written();
    // a writer that would not make one for the visitor's own words is theirs, and counts
    answers = [new TryError('That asks for something harmful.')];
    const refused = await ask({ 'x-forwarded-for': '192.0.2.79', 'x-reel-check': token() });
    await written();
    assert.equal((await reels.status((await refused.json()).id)).givenBack, undefined);
  });

  it('gives back a link whose website was too busy just now, and says nothing against the link', async () => {
    const at = { 'x-forwarded-for': '192.0.2.84' };
    answers = [new TryError('Try again later, or paste its words here.', { unread: true, again: true })];
    const busy = await ask({ ...at, 'x-reel-check': token() }, { about: 'https://example.com/busy' });
    await written();
    const { state, givenBack, unread, given } = await reels.status((await busy.json()).id);
    assert.deepEqual([state, givenBack, unread], ['failed', true, undefined], 'not one of their reels, and the link stays in the box');
    assert.equal(given, undefined, 'nor is it counted for the owner as what was given: the page reader itself may be down, for everybody (26 Dec 2026)');
  });

  it('gives back a link whose page would not open, to the device, the connection and the account, but not the hour', async () => {
    // 23 Dec 2026: a stranger whose first try was such a link was told "Sign in to make more." for their second, having had none
    const at = { 'x-forwarded-for': '192.0.2.81' }, shut = () => new TryError('That page could not be read. Paste its words here instead.', { unread: true });
    const why = [], { failed: counts } = reels;
    reels.failed = (kind, status) => { why.push(kind); return counts.call(reels, kind, status); };
    answers = [shut()];
    const failed = await ask({ ...at, 'x-reel-check': token() }, { about: 'https://example.com/members-only' });
    await written();
    const { id } = await failed.json();
    assert.deepEqual([(await reels.status(id)).state, (await reels.status(id)).givenBack, (await reels.status(id)).unread], ['failed', true, true], 'and its maker\'s box says it of the link (settleAsked)');
    // asked of the count, not of its status, which soon lets go of all but what its page says (forget): read there, it was gone now and then (30 Dec 2026)
    reels.failed = counts;
    assert.deepEqual(why, ['given'], 'and is counted for the owner as what was given');
    const device = cookieOf(failed, MADE_COOKIE), spent = (await money.sums()).spent;
    assert.ok(spent > 0, 'what trying it cost stays counted');
    for (let i = 0; i < 2; i++) assert.equal((await ask({ ...at, 'x-reel-check': token(), cookie: device })).status, 200, 'it does not count');
    await written();
    // and somebody signed in has as many left as before
    assert.equal((await post('/account/email', { email: 'link@example.org', check: token('email') }, at)).status, 200);
    const signed = await post('/account/in', { email: 'link@example.org', number: /\b(\d{6})\b/.exec(mails.pop().subject)[1] }, at);
    const mine = { ...at, cookie: cookieOf(signed, 'pixelreel_account') }, left = async () => (await (await fetch(`${local}/account`, { headers: mine })).json()).left;
    const had = await left();
    assert.ok(had > 0);
    answers = [shut()];
    assert.equal((await ask({ ...mine, 'x-reel-check': token() }, { about: 'https://example.com/members-only' })).status, 200);
    await written();
    assert.equal(await left(), had);
    // the hour keeps it, whoever they are: each try is paid for, so one visitor cannot have links tried all day
    const tries = new RateLimit({ perHour: 1, perDay: 1000 });
    const hourly = createService({ reels, baseUrl: BASE, limits: { tries }, writer, trustProxy: true, log: () => {} });
    await new Promise((ok) => hourly.listen(0, '127.0.0.1', ok));
    try {
      const link = () => fetch(`http://127.0.0.1:${hourly.address().port}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-reel-place': 'anywhere', 'x-forwarded-for': '192.0.2.82' }, body: JSON.stringify({ about: 'https://example.com/shut' }) });
      answers = [shut()];
      assert.equal((await link()).status, 200);
      await hourly.written();
      assert.equal((await link()).status, 429);
      assert.equal(tries.made(), 1, 'and so does the day');
    } finally {
      hourly.close();
      hourly.closeAllConnections();
      answers = [];
    }
  });

  it('gives a whole class on one connection theirs back where one link its teacher gave could not be read, an account so many a day, and counts any more', async () => {
    const at = { 'x-forwarded-for': '192.0.2.83' }, shut = () => new TryError('That page could not be read.', { unread: true }), dark = () => new TryError('It is too dark to read.', { blank: true, wont: true });
    const back = async (why) => {
      answers = [why];
      const asked = await ask({ ...at, 'x-reel-check': token() });
      assert.equal(asked.status, 200);
      await written();
      return (await reels.status((await asked.json()).id)).givenBack === true;
    };
    assert.ok(UNREAD_PER_CONNECTION >= 35, 'a class, and a few more');
    // the first and the last of the class through the door itself, and the others asked for alone: forty reels here spent the day's money of the tests after this one
    for (let i = 0; i < UNREAD_PER_CONNECTION; i++) assert.equal(i < 4 || i > UNREAD_PER_CONNECTION - 3 ? await back(i % 2 ? shut() : dark()) : door.mayGoBack({ caller: at['x-forwarded-for'] }), true, `${i}`);
    assert.equal(await back(dark()), false);
    assert.equal(await back(new ReelError(['No scene has anything in it.'])), false, 'nor is one written wrongly twice');
    assert.equal(await back(new TryError('Try again.', { blank: true })), false, 'and one that no whole reel came of');
    answers = [new TryError('Try again.', { blank: true })];
    const other = await ask({ 'x-forwarded-for': '192.0.2.84', 'x-reel-check': token() });
    await written();
    assert.equal((await reels.status((await other.json()).id)).givenBack, true, 'and nobody else is held to it');
    // an account has its own, whoever else is on its connection, and wherever it goes
    const mine = { account: 'a'.repeat(32), caller: '192.0.2.83' };
    for (let i = 0; i < UNREAD_A_DAY; i++) assert.equal(door.mayGoBack(i % 2 ? mine : { ...mine, caller: '192.0.2.85' }), true, `${i}`);
    assert.deepEqual([mine, { ...mine, caller: '192.0.2.86' }, { ...mine, account: 'b'.repeat(32) }].map((one) => door.mayGoBack(one)), [false, false, true]);
  });

  it('gives back one a day that Claude would not write, to a device or an account, and never to the connection', async () => {
    const at = { 'x-forwarded-for': '192.0.2.87' }, words = 'Claude would not write a reel about that. Try something else.', connection = door.connections.count(at['x-forwarded-for']);
    const refuse = async (headers) => {
      answers = [new TryError(words, { wont: true })];
      const asked = await ask({ ...at, ...headers, 'x-reel-check': token() });
      assert.equal(asked.status, 200);
      await written();
      const { id, key } = await asked.json(), { givenBack, wont } = await reels.status(id);
      const play = await (await fetch(`${local}/r/${id}/play.json`, { headers: { 'x-reel-key': key } })).json(), sent = await (await fetch(`${local}/r/${id}/play.json`)).json();
      assert.deepEqual([play.error, play.givenBack, play.wont], [words, givenBack, wont], 'its maker\'s page can say so');
      assert.deepEqual([sent.givenBack, sent.wont], [undefined, undefined], 'and nobody else\'s does');
      return { said: [givenBack, wont], cookie: cookieOf(asked, MADE_COOKIE) };
    };
    const first = await refuse({}), second = await refuse({ cookie: first.cookie });
    assert.deepEqual([first.said, second.said], [[true, 'back'], [undefined, 'kept']]);
    assert.equal(door.connections.count(at['x-forwarded-for']) - connection, 2, 'the connection keeps both, or a device that forgets could go on for ever');
    assert.deepEqual((await refuse({})).said, [true, 'back'], 'another device on it has its own');
    assert.equal((await ask({ ...at, 'x-reel-check': token() })).status, 401, 'but no more devices than the connection may have reels');
    const away = { 'x-forwarded-for': '198.51.100.187' }, last = await ask({ ...away, 'x-reel-check': token(), cookie: second.cookie });
    assert.equal(last.status, 200, 'the first device has had one of its two');
    assert.equal((await ask({ ...away, 'x-reel-check': token(), cookie: cookieOf(last, MADE_COOKIE) })).status, 401);
    await written();
    // an account has its own too, on whatever device
    const { id } = await door.accounts.signIn(emailOf('refused@example.org'), 'email'), mine = { cookie: door.sessions.cookie(id, 0).split(';')[0] };
    const made = async () => door.accounts.made(await door.accounts.find(id), { period: 'day' }), said = [];
    for (const from of ['192.0.2.88', '192.0.2.89']) said.push([...(await refuse({ ...mine, 'x-forwarded-for': from })).said, await made()]);
    assert.deepEqual(said, [[true, 'back', 0], [undefined, 'kept', 1]]);
    // and one that was never counted has nothing to go back
    assert.deepEqual([door.refused(null, 'x'), door.refused({ account: id, taken: null }, 'x'), door.refused({ connection: 1, device: null }, 'x')], [null, null, null]);
  });

  it('signs somebody in with an emailed link or its number, never to a throwaway address', async () => {
    const at = { 'x-forwarded-for': '192.0.2.90' };
    mails.length = 0;
    assert.equal((await post('/account/email', { email: 'jo@example.org' }, at)).status, 403, 'a robot check first');
    const throwaway = await post('/account/email', { email: 'jo@mailinator.com', check: token('email') }, at);
    assert.equal(throwaway.status, 422);
    assert.deepEqual(await throwaway.json(), { error: EMAIL_SAYS.throwaway });
    // a slip in a mail company's name: asked about, and asked again, however sure, where it is a throwaway one (fresh eyes 2, 23 Dec 2026)
    for (const sure of [undefined, true]) {
      const slip = await post('/account/email', { email: 'Jo@Gmial.com', sure, check: token('email') }, at);
      assert.deepEqual([slip.status, await slip.json()], [422, { error: 'Did you mean gmail.com?', meant: 'gmail.com' }]);
    }
    assert.equal(mails.length, 0);
    const other = await fetch(`${local}/account/email`, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://evil.example' }, body: '{}' });
    assert.equal(other.status, 403, 'only from the website');
    const sent = await post('/account/email', { email: 'Jo@Example.org', check: token('email') }, at);
    assert.deepEqual(await sent.json(), { sent: true, to: 'jo@example.org' });
    // asked again a moment on, from a tab reloaded meanwhile: it says so, and that one was sent, so its number is asked for (tabs hunt F3, 18 Dec 2026)
    const soon = await post('/account/email', { email: 'jo@example.org', check: token('email') }, at);
    assert.deepEqual([soon.status, await soon.json()], [422, { error: EMAIL_SAYS.often, sent: true, to: 'jo@example.org' }]);
    assert.equal(mails.length, 1, 'and no second email');
    const [mail] = mails;
    const number = /\b(\d{6})\b/.exec(mail.subject)[1];
    const code = /#signin=([\w.-]+)/.exec(mail.text)[1];
    const wrong = await post('/account/in', { email: 'jo@example.org', number: '000000' === number ? '111111' : '000000' }, at);
    assert.deepEqual([wrong.status, await wrong.json()], [422, { error: EMAIL_SAYS.number }]);
    const signed = await post('/account/in', { email: 'jo@example.org', number }, at);
    assert.equal(signed.status, 200);
    assert.ok(cookieOf(signed, 'pixelreel_account'));
    const used = await post('/account/in', { email: 'jo@example.org', number }, at);
    assert.deepEqual([used.status, await used.json()], [422, { error: EMAIL_SAYS.used }], 'a number used says so, not that it is wrong');
    assert.equal((await post('/account/in', { code }, at)).status, 422, 'the link went with its number');
    // the email's link tapped again, in the browser it signed in: it says so, not that the link has run out (time hunt, 18 Dec 2026)
    const again = await post('/account/in', { code }, { ...at, cookie: cookieOf(signed, 'pixelreel_account') });
    assert.deepEqual([again.status, await again.json()], [200, { signedIn: true, email: 'jo@example.org' }]);
    assert.equal(again.headers.get('set-cookie'), null, 'and signs nobody in afresh');
    // tabs hunt F2, 18 Dec 2026: the link used in another browser (a phone's mail app), the number typed in this one
    const kim = await post('/account/email', { email: 'kit@example.org', check: token('email') }, at);
    assert.equal(kim.status, 200);
    const kimMail = mails.findLast((one) => one.to === 'kit@example.org'), kimNumber = /\b(\d{6})\b/.exec(kimMail.subject)[1];
    const elsewhere = await post('/account/in', { code: /#signin=([\w.-]+)/.exec(kimMail.text)[1] }, at);
    assert.equal(elsewhere.status, 200);
    const here = await post('/account/in', { email: 'kit@example.org', number: kimNumber }, at);
    assert.deepEqual([here.status, await here.json()], [422, { error: EMAIL_SAYS.used }], 'it says it was used, not that it ran out');
    const sameBrowser = await post('/account/in', { email: 'kit@example.org', number: kimNumber }, { ...at, cookie: cookieOf(elsewhere, 'pixelreel_account') });
    assert.deepEqual([sameBrowser.status, await sameBrowser.json()], [200, { signedIn: true, email: 'kit@example.org' }], 'and in a tab of the browser it signed in, that it is signed in');
    assert.equal(sameBrowser.headers.get('set-cookie'), null);
    // but in one where somebody else is signed in, whose account it is not is said too (25 Dec 2026)
    for (const body of [{ email: 'kit@example.org', number: kimNumber }, { code: /#signin=([\w.-]+)/.exec(kimMail.text)[1] }]) {
      const theirs = await post('/account/in', body, { ...at, cookie: cookieOf(signed, 'pixelreel_account') });
      assert.deepEqual([theirs.status, await theirs.json()], [422, { error: EMAIL_SAYS.used, other: true }], 'Jo is in, and it is Kit\'s');
    }
    // a visit to a page a day on renews the cookie, a visit the same day does not
    assert.equal((await fetch(`${local}/`, { headers: { cookie: cookieOf(signed, 'pixelreel_account') } })).headers.get('set-cookie'), null, 'the same day');
    const older = new Sessions({ secret: SECRET, now: () => DAY - 3 * 86_400_000 }).cookie('a'.repeat(32), 0).split(';')[0];
    for (const page of ['/', '/how']) {
      const visit = await fetch(`${local}${page}`, { headers: { cookie: older } });
      assert.match(visit.headers.get('set-cookie') ?? '', /^pixelreel_account=v2\.a{32}\.0\.\d+\.[\w-]+; Path=\/; Max-Age=15552000; HttpOnly; SameSite=Lax; Secure$/, `renewed by a visit to ${page}`);
      assert.equal(visit.headers.get('cache-control'), 'private, no-cache');
    }
    const others = await post('/account/in', { code: `${code[0] === 'A' ? 'B' : 'A'}${code.slice(1)}` }, { ...at, cookie: cookieOf(signed, 'pixelreel_account') });
    assert.deepEqual([others.status, await others.json()], [422, { error: EMAIL_SAYS.gone, other: true }], 'another account\'s link is not taken for this one');
  });

  it('asks search engines to keep nothing an account address answers', async () => {
    assert.equal((await fetch(`${local}/account`)).headers.get('x-robots-tag'), 'noindex, nofollow');
    // typed by hand it was a line of code; a browser says that it is opening a page, and an older one asks for one (24 Dec 2026)
    for (const headers of [{ 'sec-fetch-mode': 'navigate' }, { accept: 'text/html,application/xhtml+xml,*/*;q=0.8' }]) {
      const said = await new Promise((ok, no) => { request(`${local}/account`, { headers }, (res) => { res.resume(); ok(res); }).on('error', no).end(); });   // as fetch says it is a script, whatever it is told to say
      assert.deepEqual([said.statusCode, said.headers.location, said.headers['cache-control']], [303, '/you', 'no-store']);
    }
    assert.equal((await fetch(`${local}/account`, { headers: { 'sec-fetch-mode': 'cors', accept: 'text/html, */*' } }).then((res) => res.json())).signedIn, false, 'and a page\'s script still has its answer');
  });

  it('has the page that says how to delete an account among its own addresses, for whoever asks', async () => {
    const res = await fetch(`${local}/account/delete`);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /<h1[^>]*>Delete your account<\/h1>/);
  });

  it('takes account POSTs only from its own page, and only small ones', async () => {
    // an Origin of another site, without the sec-fetch-site a browser adds: as an older browser, or anything but one, would send it
    const raw = (headers, body) => new Promise((ok, fail) => {
      const req = request(`${local}/account/email`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': '192.0.2.94', ...headers } }, (res) => {
        let text = '';
        res.on('data', (chunk) => { text += chunk; });
        res.on('end', () => ok({ status: res.statusCode, body: JSON.parse(text) }));
      });
      req.on('error', fail);
      req.end(body);
    });
    mails.length = 0;
    const foreign = await raw({ origin: 'https://evil.example' }, JSON.stringify({ email: 'lou@example.org', check: token('email') }));
    assert.deepEqual(foreign, { status: 403, body: { error: 'Ask from the Pixel Reel website.' } });
    const none = await raw({}, JSON.stringify({ email: 'lou@example.org', check: token('email') }));
    assert.equal(none.status, 403, 'nor with no Origin at all');
    const big = await raw({ origin: BASE }, JSON.stringify({ email: 'lou@example.org', check: token('email'), more: 'x'.repeat(5000) }));
    assert.deepEqual(big, { status: 400, body: { error: EMAIL_SAYS.bad } }, 'a body over 4 KB is not read');
    assert.equal(mails.length, 0, 'and no email was sent');
  });

  it('makes only so many new accounts a day from one connection, and still signs in those it has', async () => {
    const at = { 'x-forwarded-for': '192.0.2.95' };
    const signIn = async (email) => {
      const start = await fetch(`${local}/account/google`, { redirect: 'manual' });
      const sent = new URL(start.headers.get('location'));
      googleToken = `x.${Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', sub: '1001', aud: 'client', exp: now / 1000 + 600, nonce: sent.searchParams.get('nonce'), email, email_verified: true })).toString('base64url')}.y`;
      const back = await fetch(`${local}/account/google/back?${new URLSearchParams({ state: sent.searchParams.get('state'), code: 'c' })}`, { redirect: 'manual', headers: { ...at, cookie: cookieOf(start, GOOGLE_COOKIE) } });
      return { to: back.headers.get('location'), cookie: cookieOf(back, 'pixelreel_account') };
    };
    assert.ok((await signIn('first@gmail.com')).cookie);
    for (let i = 1; i < ACCOUNTS_PER_CONNECTION; i++) door.joinedBy.add(at['x-forwarded-for']);   // as if it made the rest of the day's
    assert.deepEqual(await signIn('one-more@gmail.com'), { to: '/#signed=many&by=google', cookie: null }, `${ACCOUNTS_PER_CONNECTION} new accounts a day, and no more`);
    assert.ok((await signIn('first@gmail.com')).cookie, 'an account it already made still signs in');
  });

  it('counts a signed-in visitor\'s reels against their plan, not their device or connection', async () => {
    const at = { 'x-forwarded-for': '192.0.2.50' };   // the connection that has had its three
    mails.length = 0;
    await post('/account/email', { email: 'sam@example.org', check: token('email') }, at);
    const code = /#signin=([\w.-]+)/.exec(mails[0].text)[1];
    const signed = await post('/account/in', { code }, at);
    const account = cookieOf(signed, 'pixelreel_account');
    const me = await (await fetch(`${local}/account`, { headers: { cookie: account } })).json();
    assert.match(me.of, /^[0-9a-f]{16}$/, 'and a mark of whose reels these are, which says nothing of who');
    assert.deepEqual(me, { signedIn: true, joined: true, email: 'sam@example.org', of: me.of, via: 'email', plan: 'free', called: 'Free', emails: { used: true, news: false }, left: 3, period: 'day', most: 3, back: dayEnds(now) });
    const said = [];
    for (let i = 0; i < 4; i++) said.push((await ask({ ...at, cookie: account, 'x-reel-check': token() })).status);
    assert.deepEqual(said, [200, 200, 200, 429]);
    const full = await ask({ ...at, cookie: account, 'x-reel-check': token() });
    assert.deepEqual(await full.json(), { error: ACCOUNT_FULL_SAYS.day, full: true, account: true, back: dayEnds(now), ready: [] }, 'with when they come back, as a full day says');
    assert.equal((await (await fetch(`${local}/account`, { headers: { cookie: account } })).json()).left, 0);
    await written();
  });

  it('signs in with Google and back to the page it was on', async () => {
    const start = await fetch(`${local}/account/google?back=%2Fr%2Fabc`, { redirect: 'manual' });
    assert.equal(start.status, 302);
    const sent = new URL(start.headers.get('location'));
    assert.equal(sent.origin, 'https://accounts.google.com');
    googleToken = `x.${Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', sub: '1001', aud: 'client', exp: now / 1000 + 600, nonce: sent.searchParams.get('nonce'), email: 'lee@gmail.com', email_verified: true })).toString('base64url')}.y`;
    const back = await fetch(`${local}/account/google/back?${new URLSearchParams({ state: sent.searchParams.get('state'), code: 'c' })}`, { redirect: 'manual', headers: { cookie: cookieOf(start, GOOGLE_COOKIE) } });
    assert.equal(back.status, 303);
    assert.equal(back.headers.get('location'), '/r/abc#in=google', 'and the page is told, rather than left to go by what this device had last seen');
    assert.ok(cookieOf(back, 'pixelreel_account'));
    const failed = await fetch(`${local}/account/google/back?state=x&code=c`, { redirect: 'manual' });
    assert.equal(failed.headers.get('location'), '/#signed=no&by=google');
  });

  it('comes back from Google to the box, never a line of code, when the accounts cannot be read', async () => {
    // outside hunt F3, 18 Dec 2026: Firestore failing, a good sign-in from Google was answered with JSON and a 503
    const start = await fetch(`${local}/account/google?back=%2Fr%2Fabc`, { redirect: 'manual' });
    const sent = new URL(start.headers.get('location'));
    googleToken = `x.${Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', sub: '1001', aud: 'client', exp: now / 1000 + 600, nonce: sent.searchParams.get('nonce'), email: 'ash@gmail.com', email_verified: true })).toString('base64url')}.y`;
    db.fail = new Error('Firestore did not answer in 8 s');
    try {
      const back = await fetch(`${local}/account/google/back?${new URLSearchParams({ state: sent.searchParams.get('state'), code: 'c' })}`, { redirect: 'manual', headers: { cookie: cookieOf(start, GOOGLE_COOKIE) } });
      assert.equal(back.status, 303);
      assert.equal(back.headers.get('location'), '/r/abc#signed=no&by=google', 'on the page it was on, with the panel open and every other way in it');
      assert.notEqual(back.headers.get('content-type'), 'application/json');
      assert.equal(cookieOf(back, GOOGLE_COOKIE), `${GOOGLE_COOKIE}=`, 'the trip is over');
      assert.equal(cookieOf(back, 'pixelreel_account'), null, 'and nobody is signed in');
      assert.ok(logged.some((line) => line === 'door: a sign-in with Google could not be finished: Firestore did not answer in 8 s'));
    } finally {
      db.fail = null;
    }
  });

  /** Presses Continue with Facebook, who says they are `who`, on /r/abc with `news` ticked or not: where they land, and the browser's cookies. */
  const byFacebook = async (who, { news = false, at = {}, query = { code: 'c' } } = {}) => {
    facebookSays = who;
    const start = await fetch(`${local}/account/facebook?back=%2Fr%2Fabc${news ? '&news=1' : ''}`, { redirect: 'manual' });
    const state = new URL(start.headers.get('location')).searchParams.get('state');
    const back = await fetch(`${local}/account/facebook/back?${new URLSearchParams({ state, ...query })}`, { redirect: 'manual', headers: { cookie: cookieOf(start, tripCookie('facebook')), ...at } });
    assert.equal(back.status, 303);
    return { to: back.headers.get('location'), account: cookieOf(back, 'pixelreel_account'), pending: cookieOf(back, PENDING_COOKIE) };
  };
  const whoIs = async (cookie) => (await fetch(`${local}/account`, { headers: { cookie } })).json();

  it('signs in with Facebook at one press, back to the page it was on, and says so on that page when it did not', async () => {
    const at = { 'x-forwarded-for': '192.0.2.111' };
    const signed = await byFacebook({ id: '501', email: 'fay@example.org' }, { at, news: true });
    assert.equal(signed.to, '/r/abc#in=facebook');
    assert.equal((await whoIs(signed.account)).email, 'fay@example.org');
    assert.equal((await db.get(`accounts/${wayIdOf('facebook', '501')}`)).data.news, new Date(now).toISOString().slice(0, 10), 'and the day the box for emails was ticked');
    assert.equal((await byFacebook(null, { at, query: { error: 'access_denied' } })).to, '/r/abc#signed=off&by=facebook', 'Cancel pressed there');
    assert.equal((await byFacebook(null, { at })).to, '/r/abc#signed=no&by=facebook', 'and Facebook answering nonsense');
  });

  it('never opens the account of an address only written in a profile, until its owner types the number', async () => {
    const at = { 'x-forwarded-for': '192.0.2.112' };
    mails.length = 0;
    await door.accounts.signIn(emailOf('gus@example.org'), 'email');
    const asked = await byFacebook({ id: '502', email: 'gus@example.org' }, { at });
    assert.deepEqual([asked.to, asked.account], ['/r/abc#signed=ask&by=facebook&to=gus%40example.org', null]);
    await post('/account/email', { email: 'gus@example.org', check: token('email'), way: 'facebook', news: true, asker: 'k3x9word' }, at);
    assert.match(mails[0].text, /#signin=[\w.-]+&by=facebook&news=1&asker=k3x9word\s/, 'the link says who is asking, the box ticked, and in which tab');
    const number = /\b(\d{6})\b/.exec(mails[0].text)[1];
    const proved = await post('/account/in', { email: 'gus@example.org', number, way: 'facebook' }, { ...at, cookie: asked.pending });
    assert.deepEqual(await proved.json(), { signedIn: true, email: 'gus@example.org' });
    assert.equal(cookieOf(proved, PENDING_COOKIE), `${PENDING_COOKIE}=`, 'and who was asking is forgotten');
    const again = await byFacebook({ id: '502', email: 'gus@example.org' }, { at });
    assert.deepEqual([again.to, (await whoIs(again.account)).email], ['/r/abc#in=facebook', 'gus@example.org'], 'one press from then on');
  });

  it('gives a company\'s sign-in left half way to nobody who signs in with their email after, and forgets it as somebody signs out', async () => {
    // a computer two people use: one stopped at "prove it is yours", and the other signed in with a link of their own
    const at = { 'x-forwarded-for': '192.0.2.118' };
    await door.accounts.signIn(emailOf('wren@example.org'), 'email');
    const left = await byFacebook({ id: '508', email: 'wren@example.org' }, { at });
    assert.ok(left.pending);
    mails.length = 0;
    await post('/account/email', { email: 'wren@example.org', check: token('email') }, at);
    const signed = await post('/account/in', { email: 'wren@example.org', number: /\b(\d{6})\b/.exec(mails[0].text)[1] }, { ...at, cookie: left.pending });
    assert.equal(signed.status, 200);
    assert.equal((await db.get(`accounts/${wayIdOf('facebook', '508')}`))?.data.to, undefined, 'whoever pressed Facebook has no way in to it');
    assert.equal((await byFacebook({ id: '508', email: 'wren@example.org' }, { at })).account, null, 'and is asked to prove it again');
    const out = await post('/account/out', {}, { ...at, cookie: `${cookieOf(signed, 'pixelreel_account')}; ${left.pending}` });
    assert.equal(cookieOf(out, PENDING_COOKIE), `${PENDING_COOKIE}=`);
  });

  it('has an address a company gave proved from the account\'s own page, and no emails or prices until it is', async () => {
    const at = { 'x-forwarded-for': '192.0.2.114' };
    const signed = await byFacebook({ id: '504', email: 'ivy@example.org' }, { at }), cookie = signed.account, me = await whoIs(cookie);
    assert.deepEqual([me.via, me.unchecked, me.emails], ['facebook', true, undefined]);
    assert.equal((await post('/account/emails', { news: true }, { ...at, cookie })).status, 422, 'no emails to an address nobody has checked');
    const asked = await post('/account/prove', {}, { ...at, cookie });
    assert.deepEqual(await asked.json(), { company: 'facebook', to: 'ivy@example.org' });
    mails.length = 0;
    await post('/account/email', { email: 'ivy@example.org', check: token('email'), way: 'facebook' }, at);
    const proved = await post('/account/in', { email: 'ivy@example.org', number: /\b(\d{6})\b/.exec(mails[0].text)[1], way: 'facebook' }, { ...at, cookie: `${cookie}; ${cookieOf(asked, PENDING_COOKIE)}` });
    const now = cookieOf(proved, 'pixelreel_account');
    assert.deepEqual([(await whoIs(now)).unchecked, (await whoIs(now)).emails], [undefined, { used: true, news: false }]);
    assert.equal((await post('/account/prove', {}, { ...at, cookie: now })).status, 409, 'and there is nothing left to prove');
    const out = await post('/account/prove', {}, at);
    assert.deepEqual([out.status, (await out.json()).signedIn], [401, false], 'nor for somebody not signed in, whose page is told so');
  });

  it('keeps which emails an account wants, each by itself, for whoever is signed in to it', async () => {
    const at = { 'x-forwarded-for': '192.0.2.115' };
    mails.length = 0;
    await post('/account/email', { email: 'lux@example.org', check: token('email') }, at);
    const cookie = cookieOf(await post('/account/in', { code: /#signin=([\w.-]+)/.exec(mails[0].text)[1] }, at), 'pixelreel_account');
    const wants = async () => (await whoIs(cookie)).emails, tick = async (given) => (await post('/account/emails', given, { ...at, cookie })).status;
    assert.deepEqual(await wants(), { used: true, news: false }, 'about their own reels, and nothing they did not ask for');
    assert.equal(await tick({ news: true }), 200);
    assert.equal(await tick({ used: false }), 200);
    assert.deepEqual(await wants(), { used: false, news: true });
    assert.equal((await db.get(`accounts/${(await door.accounts.signIn(emailOf('lux@example.org'), 'email')).id}`)).data.news, new Date(now).toISOString().slice(0, 10), 'with the day it was asked for');
    assert.equal(await tick({ news: false }), 200);
    assert.deepEqual(await wants(), { used: false, news: false });
    assert.equal(await tick({ news: 'yes', other: true }), 422);
    assert.equal((await post('/account/emails', { news: true }, at)).status, 401);
  });

  it('takes an address typed for a company that gave none, only on the page it came back to', async () => {
    const at = { 'x-forwarded-for': '192.0.2.113' };
    const asked = await byFacebook({ id: '503' }, { at });
    assert.deepEqual([asked.to, asked.account], ['/r/abc#signed=ask&by=facebook', null]);
    const typed = async (email, more) => {
      mails.length = 0;
      await post('/account/email', { email, check: token('email') }, at);
      return post('/account/in', { email, number: /\b(\d{6})\b/.exec(mails[0].text)[1], ...more }, { ...at, cookie: asked.pending });
    };
    await typed('somebody.else@example.org', {});   // the panel closed, and somebody else signing in on the same computer
    assert.equal(await db.get(`accounts/${wayIdOf('facebook', '503')}`), null, 'is not joined to that Facebook');
    await typed('hal@example.org', { way: 'facebook' });
    assert.equal((await whoIs((await byFacebook({ id: '503' }, { at })).account)).email, 'hal@example.org');
  });

  it('reads a visitor\'s own cookie whatever else the browser sends, a stray % in another cookie among them', async () => {
    mails.length = 0;
    const at = { 'x-forwarded-for': '192.0.2.92' };
    await post('/account/email', { email: 'pat@example.org', check: token('email') }, at);
    const account = cookieOf(await post('/account/in', { code: /#signin=([\w.-]+)/.exec(mails[0].text)[1] }, at), 'pixelreel_account');
    const stray = `theme=100%; ${account}; size=%E0%A4%A`;
    const me = await fetch(`${local}/account`, { headers: { cookie: stray } });
    assert.equal(me.status, 200);
    assert.equal((await me.json()).signedIn, true);
    const res = await ask({ ...at, cookie: stray, 'x-reel-check': token() });
    assert.equal(res.status, 200, 'and a new reel is let in');
    await written();
  });

  it('ends every copy of a signed-in cookie when its account signs out, and when it is closed and opened again', async () => {
    const at = { 'x-forwarded-for': '192.0.2.93' };
    const signIn = async () => {   // with Google, as an address is sent only one sign-in email every half a minute
      const start = await fetch(`${local}/account/google`, { redirect: 'manual' });
      const sent = new URL(start.headers.get('location'));
      googleToken = `x.${Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', sub: '1001', aud: 'client', exp: now / 1000 + 600, nonce: sent.searchParams.get('nonce'), email: 'robin@gmail.com', email_verified: true })).toString('base64url')}.y`;
      const back = await fetch(`${local}/account/google/back?${new URLSearchParams({ state: sent.searchParams.get('state'), code: 'c' })}`, { redirect: 'manual', headers: { ...at, cookie: cookieOf(start, GOOGLE_COOKIE) } });
      return cookieOf(back, 'pixelreel_account');
    };
    const me = async (cookie) => (await (await fetch(`${local}/account`, { headers: { cookie } })).json()).signedIn;
    const kept = await signIn();   // a copy of the cookie, as one taken from the browser would be
    assert.equal(await me(kept), true);
    assert.equal((await post('/account/out', {}, { ...at, cookie: kept })).status, 200);
    assert.equal(await me(kept), false, 'signed out, the copy signs nobody in');
    const told = async (cookie) => (await (await fetch(`${local}/account`, { headers: { cookie } })).json()).elsewhere;
    assert.deepEqual([await told(kept), await told('')], [true, undefined], 'and a device that has it is told why, as nobody else is');
    const again = await signIn();
    assert.equal(await me(again), true, 'signing in again works');
    assert.equal(await me(kept), false, 'and does not bring the old one back');
    assert.equal((await post('/account/out', {}, { ...at, cookie: kept })).status, 200);
    assert.equal(await me(again), true, 'an old cookie cannot sign the account out again');
    await post('/account/close', {}, { ...at, cookie: again });
    const reopened = await signIn();
    assert.equal(await me(reopened), true);
    assert.equal(await me(again), false, 'a cookie from before it was closed stays ended once it is opened again');
  });

  it('keeps the keys to what a device made without an account in a cookie of its own, for the website only, and hands them back', async () => {
    const at = { 'x-forwarded-for': '192.0.2.197' }, reel = { id: 'abcdefghijklmnopqrstuv', key: 'k'.repeat(32), made: 1790000000000 }, me = async (cookie) => (await fetch(`${local}/account`, { headers: cookie ? { cookie } : {} })).json();
    assert.equal('made' in await me(), false, 'nothing is said to somebody who has made nothing');
    const told = await post('/account/keys', { reels: [reel], first: true }, at), cookie = cookieOf(told, 'pixelreel_keys');
    assert.deepEqual([told.status, (await told.json()).made], [200, [reel]]);
    assert.deepEqual([(await me(cookie)).signedIn, (await me(cookie)).made], [false, [reel]]);
    const elsewhere = await fetch(`${local}/account/keys`, { method: 'POST', headers: { cookie, origin: 'https://elsewhere.example', 'content-type': 'application/json' }, body: JSON.stringify({ reels: [] }) });
    assert.deepEqual([elsewhere.status, elsewhere.headers.get('set-cookie')], [403, null], 'another website cannot have them forgotten');
    for (const wrong of ['x'.repeat(20_000), {}, { reels: 'x' }]) { const res = await post('/account/keys', wrong, { ...at, cookie }); assert.deepEqual([res.status, res.headers.get('set-cookie')], [400, null], 'nor a message that cannot be read'); }
    assert.match((await post('/account/keys', { reels: [] }, { ...at, cookie })).headers.get('set-cookie'), /^pixelreel_keys=; Path=\/account; Max-Age=0;/);
    assert.ok(![...db.docs.values()].some(({ data }) => JSON.stringify(data).includes(reel.key)), 'the service keeps none of it');
  });

  it('keeps an account\'s reels with it, for whoever is signed in to it alone, from the website only, and forgets them as it closes', async () => {
    mails.length = 0;
    const at = { 'x-forwarded-for': '192.0.2.196' }, reel = { id: 'abcdefghijklmnopqrstuv', title: 'Why the sky is blue', name: '', key: 'its-key', made: 1790000000000, seen: 0 };
    const list = async (cookie) => { const res = await fetch(`${local}/account/reels`, { headers: cookie ? { cookie } : {} }); return [res.status, await res.json(), res.headers.get('cache-control')]; };
    assert.equal((await list())[0], 401, 'nobody signed in');
    assert.equal((await post('/account/reels', { reels: [reel], gone: [] }, at)).status, 401);
    await post('/account/email', { email: 'mina@example.org', check: token('email') }, at);
    const cookie = cookieOf(await post('/account/in', { code: /#signin=([\w.-]+)/.exec(mails[0].text)[1] }, at), 'pixelreel_account');
    const [, none, kept] = await list(cookie);
    assert.deepEqual([none.reels, none.gone, kept], [[], [], 'no-store']);
    assert.equal((await (await fetch(`${local}/account`, { headers: { cookie } })).json()).of, none.of, 'by the same mark as the page is told somebody is signed in by, so it knows another account\'s from theirs');
    const told = await post('/account/reels', { reels: [reel, { id: 'not one' }], gone: [] }, { ...at, cookie });
    assert.deepEqual((await told.json()).reels, [reel]);
    assert.deepEqual((await list(cookie))[1].reels, [reel]);
    const elsewhere = await fetch(`${local}/account/reels`, { method: 'POST', headers: { cookie, origin: 'https://elsewhere.example', 'content-type': 'application/json' }, body: JSON.stringify({ reels: [], gone: [{ id: reel.id, at: Date.now() }] }) });
    assert.equal(elsewhere.status, 403, 'another website cannot take one off');
    assert.equal((await post('/account/reels', 'x'.repeat(70_000), { ...at, cookie })).status, 400);
    assert.deepEqual((await list(cookie))[1].reels, [reel]);
    await post('/account/close', {}, { ...at, cookie });
    assert.ok(![...db.docs.values()].some(({ data }) => JSON.stringify(data).includes(reel.id)), 'gone with the account');
  });

  it('takes a reel off its account\'s list, and so off every device, once the reel itself turns out to be about somebody being hurt', async () => {
    mails.length = 0;
    const at = { 'x-forwarded-for': '192.0.2.197' }, photo = { name: 'page.png', type: 'image/png', data: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]).toString('base64') };
    await post('/account/email', { email: 'noor@example.org', check: token('email') }, at);
    const cookie = cookieOf(await post('/account/in', { code: /#signin=([\w.-]+)/.exec(mails[0].text)[1] }, at), 'pixelreel_account');
    const list = async () => (await fetch(`${local}/account/reels`, { headers: { cookie } })).json(), has = async () => (await list()).reels.map(({ id }) => id);
    const hears = {}, hear = (kind) => { reels.momentOf = async (words, { made = false } = {}) => { if (made) await hears.until; return made ? kind : 'ordinary'; }; };
    // until its kind of moment is noted, however long the machine takes: 150 ms was too short for a busy one (24 Dec 2026). A reel whose scenes are being saved as Claude answers is looked
    // at again 50 ms on (tellMoment in reels.mjs); and then until it is `off` the list, or, of one that stays, long enough for it to have gone
    const until = async (there) => { for (const end = Date.now() + 20_000; !(await there()) && Date.now() < end;) await new Promise((done) => { setTimeout(done, 10); }); };
    const settled = async (id, { off = false } = {}) => {
      await written();
      await until(async () => (await reels.status(id))?.momentMade);
      if (off) await until(async () => !(await has()).includes(id)); else await new Promise((done) => { setTimeout(done, 100); });
    };
    try {
      // "what does this mean", beside a photo of a page of a diary: it is on the list as it is written, named by nobody, and off it once it has been read
      let known;
      hears.until = new Promise((done) => { known = done; });
      hear('child');
      const diary = await (await ask({ ...at, cookie, 'x-reel-check': token() }, { notes: ['what does this mean'], file: photo })).json();
      await server.written();
      await new Promise((done) => { setTimeout(done, 20); });
      assert.deepEqual([await has(), (await list()).reels[0].title], [[diary.id], 'Your reel']);
      known();
      await settled(diary.id, { off: true });
      const now = await list();
      assert.deepEqual([now.reels, now.gone.map(({ id }) => id)], [[], [diary.id]], 'and a device that has it takes it off as it next asks');
      // an ordinary one stays, and so does one whose maker pressed Keep it while it was read
      hears.until = null;
      hear('ordinary');
      const tea = await (await ask({ ...at, cookie, 'x-reel-check': token() }, { notes: ['what does this mean'], file: photo })).json();
      await settled(tea.id);
      assert.deepEqual(await has(), [tea.id]);
      hears.until = new Promise((done) => { known = done; });
      hear('child');
      const theirs = await (await ask({ ...at, cookie, 'x-reel-check': token() }, { notes: ['what does this mean'], file: photo })).json();
      await server.written();
      await new Promise((done) => { setTimeout(done, 20); });
      const [one] = (await list()).reels.filter(({ id }) => id === theirs.id);
      await post('/account/reels', { reels: [{ ...one, kept: true }], gone: [] }, { ...at, cookie });
      known();
      await settled(theirs.id);
      assert.deepEqual((await has()).sort(), [tea.id, theirs.id].sort(), 'whoever made it asked to have it there');
    } finally { reels.momentOf = null; }
  });

  it('signs out, and closes an account, from the website only', async () => {
    mails.length = 0;
    const at = { 'x-forwarded-for': '192.0.2.91' };
    await post('/account/email', { email: 'max@example.org', check: token('email') }, at);
    const signed = await post('/account/in', { code: /#signin=([\w.-]+)/.exec(mails[0].text)[1] }, at);
    const account = cookieOf(signed, 'pixelreel_account');
    const { of: mark } = await (await fetch(`${local}/account`, { headers: { cookie: account } })).json();
    assert.match(mark, /^[0-9a-f]{16}$/);
    const closed = await post('/account/close', {}, { ...at, cookie: account });
    assert.equal(closed.status, 200);
    // tabs hunt F4, 18 Dec 2026: pressed in a tab signed out elsewhere, it answered as if it had closed the account, and kept it
    for (const cookie of [account, undefined]) {
      const again = await post('/account/close', {}, { ...at, ...(cookie ? { cookie } : {}) });
      assert.deepEqual([again.status, await again.json()], [401, { error: CLOSE_NOT_IN_SAYS, signedIn: false, ...(cookie ? { closed: mark } : {}) }], 'with no account signed in, it is refused; and whoever was in as it went is told that it has, as its answer may never have come');
      const seen = await (await fetch(`${local}/account`, { headers: cookie ? { cookie } : {} })).json();
      assert.deepEqual([seen.signedIn, seen.closed], [false, cookie ? mark : undefined]);
    }
    const out = await post('/account/out', {}, { ...at, cookie: account });
    assert.match(out.headers.getSetCookie()[0], /^pixelreel_account=; .*Max-Age=0/);
    assert.equal((await (await fetch(`${local}/account`, { headers: { cookie: account } })).json()).signedIn, false);
    assert.ok(![...db.docs.values()].some(({ data }) => JSON.stringify(data).includes('max@example.org')), 'the address is gone');
  });

  it('counts a visitor whose account cannot be read as one without, and turns nobody away for it', async () => {
    const at = { 'x-forwarded-for': '192.0.2.222' };
    mails.length = 0;
    await post('/account/email', { email: 'kim@example.org', check: token('email') }, at);
    const account = cookieOf(await post('/account/in', { code: /#signin=([\w.-]+)/.exec(mails[0].text)[1] }, at), 'pixelreel_account');
    const get = db.get;   // accounts out of reach, and only they: the day's money is still read
    db.get = async (doc) => { if (doc.startsWith('accounts/')) throw new Error('unreachable'); return get.call(db, doc); };
    try {
      const res = await ask({ ...at, cookie: account, 'x-reel-check': token() });
      assert.equal(res.status, 200);
      assert.ok(cookieOf(res, 'pixelreel_made'), 'counted on the device, as a visitor without an account is');
      assert.ok(logged.some((line) => line.startsWith('door: an account could not be read, so its visitor is counted as one without')));
      await written();
    } finally {
      db.get = get;
    }
  });

  it('counts the browser button\'s reels by connection, as it cannot hold a cookie or run the check', async () => {
    const at = { 'x-forwarded-for': '192.0.2.120', origin: `chrome-extension://${BUTTON}` };
    const said = [];
    for (let i = 0; i < 4; i++) said.push((await ask(at)).status);
    assert.deepEqual(said, [200, 200, 200, 401]);
    await written();
  });

  it('asks a visitor to try again in a minute when only reels under way hold the rest of the day\'s money', async () => {
    const hold = money.hold;
    money.hold = async () => ({ refused: 'busy' });
    try {
      const res = await ask({ 'x-forwarded-for': '192.0.2.201', 'x-reel-check': token() });
      assert.equal(res.status, 503);
      assert.deepEqual(await res.json(), { error: BUSY_SAYS, full: true, busy: true, ready: [] }, 'not that the day\'s reels are all made, but with the ready ones offered');
    } finally {
      money.hold = hold;
    }
  });

  it('turns new reels away at the day\'s safety stop, and asks for an account past the free pot', async () => {
    const at = { 'x-forwarded-for': '192.0.2.200' };
    const sums = await money.sums();
    assert.ok(sums.spent < 100);
    // the free pot spent, as other people's reels without an account would
    const filler = await money.hold(1, { free: true });
    money.bind(filler.ticket, 'others');
    await money.spend((100 - sums.free) / penceOf(1), { reel: 'others' });
    money.end('others');
    const free = await ask({ ...at, 'x-reel-check': token() });
    assert.equal(free.status, 401);
    assert.deepEqual(await free.json(), { error: SIGN_UP_SAYS.one, signup: true });
    await money.spend(200 / penceOf(1));
    const stopped = await ask({ ...at, 'x-reel-check': token() });
    assert.equal(stopped.status, 503);
    assert.deepEqual(await stopped.json(), { error: FULL_SAYS, full: true, back: dayEnds(now), ready: [] }, 'that the day\'s reels are all made, and when it can make more: not that it is paused');
    assert.ok(logged.some((line) => line.startsWith('money: STOP:')));
  });

  it('lets a paying member make every reel their plan promises in one sitting', async () => {
    // free to paying F1, 23 Dec 2026: signed in with 95 of the month's 100 left, told "No more reels just now" after five in an hour
    const own = new MemoryDb(), purse = new Money({ stop: 5000, pot: 1000, db: own, now: () => now });
    const plans = doorSettings({ PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: TURNSTILE_TEST.passes, PIXELREEL_TURNSTILE_SECRET: 'live-secret', PIXELREEL_DOOR_SECRET: SECRET, PIXELREEL_DOOR_DB: 'memory', PIXELREEL_REELS_PLAN_FREE: '40/month', PIXELREEL_REELS_PLAN_MORE: '7/month' });
    const entry = new Door({ settings: plans, db: own, money: purse, reels, baseUrl: BASE, mail: async () => ({ id: 'm' }), budget: new MailBudget({ db: own, now: () => now }), robot: createRobotCheck({ secret: 'live-secret', hostname: 'reels.example', fetch: cloudflare.fetch, now: () => now }), google, now: () => now });
    const tries = new RateLimit({ perHour: 5, perDay: 20, now: () => now });
    const till = createService({ reels, baseUrl: BASE, limits: { tries }, writer: async () => tea, trustProxy: true, door: entry, money: purse });
    await new Promise((ok) => till.listen(0, '127.0.0.1', ok));
    try {
      const signedIn = async (name, plan) => {
        const { id } = await entry.accounts.signIn(emailOf(`${name}@example.org`), 'email');
        const found = await own.get(`accounts/${id}`);
        await own.put(`accounts/${id}`, { ...found.data, plan }, { version: found.version });
        return { cookie: entry.sessions.cookie(id, 0).split(';')[0] };
      };
      const make = async (headers) => {
        const res = await fetch(`http://127.0.0.1:${till.address().port}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-reel-place': 'anywhere', 'x-reel-check': token(), 'x-forwarded-for': '203.0.113.9', ...headers }, body: JSON.stringify({ about: 'tea' }) });
        return [res.status, (await res.json()).error];
      };
      const several = async (times, headers) => {
        const said = [];
        for (let i = 0; i < times; i++) said.push(await make(headers));
        return said;
      };
      const made = [200, undefined];
      const sam = await signedIn('sam', 'more');
      assert.deepEqual(await several(8, sam), [...Array(7).fill(made), [429, ACCOUNT_FULL_SAYS.month]], 'the plan\'s seven, and then the plan says so');
      const kim = await several(6, await signedIn('kim', 'free'));
      assert.deepEqual(kim.slice(0, 5), Array(5).fill(made));
      assert.match(kim[5][1], /^No more reels just now\. That is 5 in the last hour/, 'a free account has the hour, as before');
      assert.match((await several(6))[5][1], /That is 5 in the last hour/, 'and so has somebody without one');
      const lee = await several(4, await signedIn('lee', 'more'));
      assert.deepEqual(lee, [...Array(3).fill(made), [429, FULL_SAYS]], 'and a number set for the day holds a member too, said as the day\'s, not the hour\'s');
      const pat = await several(6, await signedIn('pat', 'gone'));
      assert.ok(pat.every(([status]) => status === 429), 'a plan with no number of its own is no member\'s');
      await till.written();
    } finally { till.close(); till.closeAllConnections(); }
  });

  it('asks nobody whether a typed question means a kept one\'s until the robot check has passed', async () => {
    const judged = [], hows = [];
    const judge = async (question, before, how) => { judged.push(question); hows.push(how); return { same: before.indexOf('how do bees make honey'), cents: 0.02 }; };
    // a door of its own, as the reels made above have used up this one's free pot
    const own = new MemoryDb(), purse = new Money({ stop: 200, pot: 100, db: own, now: () => now });
    const entry = new Door({ settings, db: own, money: purse, reels, baseUrl: BASE, mail: async () => ({ id: 'm' }), budget: new MailBudget({ db: own, now: () => now }), robot: createRobotCheck({ secret: 'live-secret', hostname: 'reels.example', fetch: cloudflare.fetch, now: () => now }), google, now: () => now });
    // (and the few checks a turned-away visitor may have are never a robot's: server.mjs, keptInstead)
    const keeping = createService({ reels, baseUrl: BASE, limits: { tries: new RateLimit({ perHour: 1000, perDay: 1000 }), refusedChecks: new EachDay({ perDay: 10 }) }, writer: async () => ({ ...tea, general: true }), trustProxy: true, door: entry, money: purse, kept: { typed: true, judge } });
    await new Promise((ok) => keeping.listen(0, '127.0.0.1', ok));
    try {
      const there = `http://127.0.0.1:${keeping.address().port}`;
      const asking = (headers, notes) => fetch(`${there}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-reel-place': 'anywhere', 'x-forwarded-for': '192.0.2.120', ...headers }, body: JSON.stringify({ notes }) });
      assert.equal((await asking({ 'x-reel-check': token() }, ['How do bees make honey?'])).status, 200);
      await keeping.written();
      await keeping.kept();
      // a page opened before the door was on sends no check at all, and is asked to reload; a check that fails is turned away
      assert.equal((await asking({}, ['how is honey made by bees'])).status, 409);
      for (const headers of [{ 'x-reel-check': '' }, { 'x-reel-check': 'forged' }]) {
        assert.equal((await asking(headers, ['how is honey made by bees'])).status, 403);
      }
      assert.equal((await asking({}, ['How do bees make honey?'])).status, 200, 'the reel kept for its very words costs nothing, so it needs no check');
      assert.equal((await asking({ 'x-reel-check': '' }, ['How do bees make honey?'])).status, 200, 'nor an empty one, from a page that could not reach Cloudflare');
      assert.deepEqual(judged, [], 'Claude is asked nothing for a visitor who has not passed it');
      const given = await asking({ 'x-reel-check': token(), 'x-forwarded-for': '192.0.2.121' }, ['how is honey made by bees']);
      assert.equal(given.status, 200);
      assert.deepEqual(hows, [{ free: true }], 'what checking cost is the free pot\'s, as the asker has no account');
      assert.deepEqual(judged, ['how is honey made by bees']);
      assert.equal(cookieOf(given, MADE_COOKIE), null, 'given a kept reel, nothing is counted on their device');
    } finally { keeping.close(); keeping.closeAllConnections(); }
  });

  it('lets in the 31st person of the day, as the day\'s money and not a count of reels says when it is full', async () => {
    // launch day F5, 23 Dec 2026: with the door on, a £10 pot and a £50 stop, the 31st new reel of the day was refused with 98%
    // of the money unspent, a member's too, as the count of 30 from before the door stayed on behind it
    const own = new MemoryDb(), purse = new Money({ stop: 5000, pot: 1000, db: own, now: () => now });
    const entry = new Door({ settings, db: own, money: purse, reels, baseUrl: BASE, mail: async () => ({ id: 'm' }), budget: new MailBudget({ db: own, now: () => now }), robot: createRobotCheck({ secret: 'live-secret', hostname: 'reels.example', fetch: cloudflare.fetch, now: () => now }), google, now: () => now });
    const opened = (perDay) => createService({ reels, baseUrl: BASE, limits: { tries: new RateLimit({ perHour: 5, perDay, now: () => now, name: 'tries', db: own }) }, writer: async () => { throw new TryError('Not written, for this test.'); }, trustProxy: true, door: entry, money: purse });
    const crowd = async (service, people) => {
      await new Promise((ok) => service.listen(0, '127.0.0.1', ok));
      try {
        const there = `http://127.0.0.1:${service.address().port}`;
        const ask = async (n) => (await fetch(`${there}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-reel-place': 'anywhere', 'x-reel-check': token(), 'x-forwarded-for': `198.18.${people}.${n}` }, body: JSON.stringify({ about: `tea ${n}` }) })).status;
        // over the day, eight at a time: more at one moment than the service writes at once (AT_ONCE and its queue) are told it is busy
        const said = [];
        while (said.length < people) {
          said.push(...await Promise.all(Array.from({ length: Math.min(8, people - said.length) }, (_, i) => ask(said.length + i))));
          await service.written();
        }
        return said.filter((status) => status === 200).length;
      } finally { service.close(); service.closeAllConnections(); }
    };
    assert.equal(triesPerDay(null), 30, 'with no safety stop the count is what holds the money, as on the live site');
    assert.equal(await crowd(opened(triesPerDay(money.stop)), 31), 31);
    assert.equal((await own.get('days/2026-12-18')).data.tries, undefined, 'and the day\'s record is not written for a count nobody holds to');
    assert.equal(await crowd(opened(3), 5), 3, 'a count that is set still holds, for whoever wants to slow it');
  });

  // the day's one reel made, its maker asked for another and was told "Sign in to make more.": they did, and there were none (24 Dec 2026)
  it('asks nobody to sign in for a reel that nobody can have today', async () => {
    const at = { headers: { 'x-forwarded-for': '198.18.77.1' } }, made = 'days/2026-12-18';
    for (const how of ['one here', 'another copy', 'money', 'stopped', 'open']) {
      const own = new MemoryDb(), purse = new Money({ stop: 200, pot: 100, db: own, now: () => now });
      const entry = new Door({ settings: { ...settings, without: { most: 1, period: 'day' } }, db: own, money: purse, reels, baseUrl: BASE, mail: async () => ({ id: 'm' }), budget: new MailBudget({ db: own, now: () => now }), robot: createRobotCheck({ secret: 'live-secret', hostname: 'reels.example', fetch: cloudflare.fetch, now: () => now }), google: null, now: () => now });
      const tries = new RateLimit({ perHour: 50, perDay: how === 'one here' ? 1 : 5, now: () => now, name: 'tries', db: own });
      const day = createService({ reels, baseUrl: BASE, limits: { tries }, writer: async () => tea, trustProxy: true, door: entry, money: purse });
      await new Promise((ok) => day.listen(0, '127.0.0.1', ok));
      try {
        const there = `http://127.0.0.1:${day.address().port}`;
        const make = async (cookie = '') => {
          const res = await fetch(`${there}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-reel-place': 'anywhere', 'x-reel-check': token(), ...at.headers, cookie }, body: JSON.stringify({ notes: [`What is ${how}?`] }) });
          return { status: res.status, cookie: cookieOf(res, MADE_COOKIE) ?? cookie, said: await res.json() };
        };
        let one = await make();
        assert.equal(one.status, 200, how);
        await day.written();
        if (how === 'another copy') await own.add(made, { tries: 4 });
        if (how === 'money') await purse.spend(200 / penceOf(1));
        if (how === 'stopped') tries.perDay = 0;
        one = await make(one.cookie);
        const said = { ...one.said };
        delete said.ready;
        if (how === 'open') { assert.deepEqual([one.status, said], [401, { error: SIGN_UP_SAYS.more, signup: true }]); continue; }
        assert.deepEqual([how, one.status, said], [how, 503, how === 'stopped' ? { error: PAUSED_SAYS, full: true, paused: true } : { error: FULL_SAYS, full: true, back: dayEnds(now) }]);
        const found = await (await fetch(`${there}/try`)).json();
        assert.equal(found.paused, how === 'stopped', 'said over the box as somebody comes, only where nobody is to have any');
      } finally { day.close(); day.closeAllConnections(); }
    }
  });

  it('says on every page that it is on, and lets Cloudflare\'s check in', async () => {
    const home = await fetch(`${local}/`);
    assert.match(home.headers.get('content-security-policy'), /frame-src https:\/\/challenges\.cloudflare\.com/);
    assert.match(await home.text(), /data-door="1x00000000000000000000AA"/);
  });

});

describe('the service as it starts', () => {
  /**
   * The real service (service/main.mjs) started with `env` on a store of its own: what its log says by the time it answers,
   * and, with `press`, what each of two visitors who press Make it is told ({ said, told }).
   */
  const starts = async (env, press = false) => {
    const port = press ? await freePort() : 0, told = [];
    return new Promise((ok, fail) => {
      const kept = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(PIXELREEL|ANTHROPIC|NODE_TEST)/.test(name)));
      const service = spawn(process.execPath, ['service/main.mjs'], {
        cwd: new URL('..', import.meta.url),
        env: { ...kept, PORT: String(port), PIXELREEL_URL: 'http://localhost:1', PIXELREEL_DATA: mkdtempSync(join(tmp, 'started-')), PIXELREEL_WARM_VOICE: '0', PIXELREEL_TRY: '1', ANTHROPIC_API_KEY: 'none', ...env }
      });
      let said = '';
      let heard = false;
      const hear = async (words) => {
        said += words;
        if (heard || !said.includes('; answering ')) return;
        heard = true;
        for (let i = 0; press && i < 2; i++) {
          const res = await fetch(`http://127.0.0.1:${port}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://localhost:1', 'x-reel-place': 'gb' }, body: '{"notes":["Why is the sky blue?"]}' });
          told.push([res.status, (await res.json()).error]);
        }
        service.kill('SIGKILL');
      };
      service.stdout.on('data', hear);
      service.stderr.on('data', hear);
      service.on('error', fail);
      service.on('exit', () => ok(press ? { said, told } : said));
    });
  };
  const DOOR = { PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: TURNSTILE_TEST.passes, PIXELREEL_TURNSTILE_SECRET: TURNSTILE_TEST.secretPasses, PIXELREEL_DOOR_SECRET: SECRET, PIXELREEL_DOOR_DB: 'memory', PIXELREEL_FREE_POT: '10' };

  // a finder, 24 Dec 2026: with 60 emails gone, nothing told the owner that the day's money was nearly spent, or then spent
  it('emails the owner what needs them as emails about money go, and never as the least of them', () => {
    const main = readFileSync(new URL('../service/main.mjs', import.meta.url), 'utf8');
    const own = main.indexOf("const ownerMail = mailBudget && bottle.mail ? mailBudget.wrap(bottle.mail, 'money') : bottle.mail;");
    assert.ok(own > 0 && own < main.indexOf("bottle.mail = mailBudget.wrap(bottle.mail, 'other');"), 'held to one count, not to both');
    assert.match(main, /tellOwner = \(subject, text\) => during\('the owner being told', ownerMail\(/);
  });

  it('holds everybody to 30 reels a day, until the front door is on with a safety stop, and always to a number that is set', async () => {
    const [live, open, noStop, set] = await Promise.all([{}, { ...DOOR, PIXELREEL_STOP: '50' }, DOOR, { ...DOOR, PIXELREEL_STOP: '50', PIXELREEL_TRIES_PER_DAY: '400' }].map((env) => starts(env)));
    assert.match(live, /Make it right here is on: at most 30 reels a day, 5 an hour/);
    assert.match(open, /Make it right here is on: as many reels a day as its safety stop allows, 5 an hour/);
    assert.match(noStop, /Make it right here is on: at most 30 reels a day, 5 an hour/, 'nothing else would hold what is spent');
    assert.match(set, /Make it right here is on: at most 400 reels a day, 5 an hour/);
  });

  it('makes no new reel where a limit is set to 0, on a campaign day too, and keeps the usual where what is set is no number', async () => {
    // launch day F4, 23 Dec 2026: a 0 set to stop new reels in a hurry was read as not set, so 30 a day went on being made, and 200 on a campaign day
    // and it is told as a stop: "from midnight" was promised of a day with none after it (24 Dec 2026)
    const none = [[503, PAUSED_SAYS], [503, PAUSED_SAYS]], today = new Date().toISOString().slice(0, 10);
    const [day, hour, campaign, slip] = await Promise.all([{ PIXELREEL_TRIES_PER_DAY: '0' }, { PIXELREEL_TRIES_PER_HOUR: '0' },
      { PIXELREEL_TRIES_PER_DAY: '0', PIXELREEL_CAMPAIGN_DAYS: `${today}..2099-01-01`, PIXELREEL_CAMPAIGN_TRIES_PER_DAY: '200' }].map((env) => starts(env, true))
      .concat(starts({ PIXELREEL_TRIES_PER_DAY: 'thirty', PIXELREEL_FACTS_PER_DAY: '0' })));
    assert.deepEqual([day.told, hour.told, campaign.told], [none, none, none]);
    assert.match(day.said, /makes no new reels: PIXELREEL_TRIES_PER_DAY is 0/);
    assert.match(hour.said, /makes no new reels: PIXELREEL_TRIES_PER_HOUR is 0/);
    assert.match(campaign.said, /no campaign days: PIXELREEL_TRIES_PER_DAY is 0/);
    assert.match(slip, /PIXELREEL_TRIES_PER_DAY must be a whole number, not "thirty": it stays 30[\s\S]*at most 30 reels a day/);
    assert.match(slip, /facts of every reel the website writes are checked, at most 0 a day/, 'and so is every other limit that is set');
  });
});
