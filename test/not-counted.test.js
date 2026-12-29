// A reel that showed who to ring is on no list, and is not counted either (Door.unlisted, Accounts.quietly): how many are left tells nobody at
// home that somebody made one. Every price and name is made up.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, afterEach, before, beforeEach, describe, it } from 'node:test';
import { Accounts, QUIET_A_DAY } from '../service/accounts.mjs';
import { MemoryDb } from '../service/db.mjs';
import { Door, doorSettings } from '../service/door.mjs';
import { RateLimit } from '../service/limits.mjs';
import { Reels } from '../service/reels.mjs';
import { TURNSTILE_TEST } from '../service/robot.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';

const BASE = 'https://reels.example', SECRET = 'a secret of the tests\' own, longer than thirty-two letters';
const JAN = Date.parse('2027-01-20T10:00:00Z'), DAY = 86_400_000;
const TEA = { format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'Kettle', caption: 'Boil it.', say: 'Boil the kettle.', picture: { type: 'big', text: 'BOIL' } }] };
/** Plainly somebody's own trouble, by the rules alone (trouble.js), and words that only Claude would know for it. */
const UNCLE = 'my uncle keeps coming into my room at night', VAGUE = 'why does it hurt when he is home';

/** Stands in for npm run voices. */
async function record(dir) {
  mkdirSync(join(dir, 'audio'), { recursive: true });
  writeFileSync(join(dir, 'audio', 'clip0.mp3'), 'ID3');
  writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips: [{ text: 'Boil the kettle.', file: 'clip0.mp3', seconds: 6 }] }));
}

describe('a reel that showed who to ring', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-not-counted-'));
  let now = JAN;
  const db = new MemoryDb(), mails = [], reels = new Reels({ store: new DiskStore(join(tmp, 'store')), record, video: async () => {}, now: () => now });
  const door = new Door({
    settings: doorSettings({ PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: TURNSTILE_TEST.passes, PIXELREEL_TURNSTILE_SECRET: 'live-secret', PIXELREEL_DOOR_SECRET: SECRET, PIXELREEL_DOOR_DB: 'memory', PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/day', PIXELREEL_REELS_PLAN_FREE: '3/month' }),
    db, reels, baseUrl: BASE, mail: async (message) => { mails.push(message); }, robot: async () => ({ ok: true }), resolve: async () => [{ exchange: 'mx.example.org', priority: 10 }], now: () => now,
    till: () => ({ page: {}, settings: {}, fresh: async (account) => account, reelsOf: () => 5, offer: () => null, nothingMore: () => false, ownOf: () => null, more: () => null, look: () => {}, handle: async () => false, close: async () => null })
  });
  let writes = async () => TEA, says = {};   // what the writer does, and what Claude says of each: { asked, made }, a kind or a wait for one
  const server = createService({ reels, baseUrl: BASE, trustProxy: true, limits: { tries: new RateLimit({ perHour: 1000, perDay: 1000 }) }, writer: (...given) => writes(...given), door, log: () => {} });
  let local, people = 0, presses = 0;
  const held = [], hold = () => new Promise((ok) => { held.push(() => ok(TEA)); }), letGo = () => { for (const end of held.splice(0)) end(); };   // the writer, kept at it
  before(() => new Promise((ok) => { server.listen(0, '127.0.0.1', () => { local = `http://127.0.0.1:${server.address().port}`; ok(); }); }));
  after(() => { server.close(); server.closeAllConnections(); rmSync(tmp, { recursive: true, force: true }); });
  beforeEach(() => { now = JAN; says = {}; writes = async () => TEA; reels.momentOf = async (words, { made = false } = {}) => (await (made ? says.made : says.asked)) ?? 'ordinary'; });
  afterEach(() => { letGo(); reels.momentOf = null; });

  const soon = () => new Promise((ok) => { setTimeout(ok, 25); });
  const post = (path, body, headers = {}) => fetch(`${local}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-reel-place': 'GB', ...headers }, body: JSON.stringify(body) });
  /** Somebody new, signed in: their cookie, their address and how they and the service say it stands. */
  const person = async () => {
    const email = `p${++people}@example.org`;
    await post('/account/email', { email, check: 'token' }, { 'x-forwarded-for': `198.51.100.${people}` });
    const number = /^(\d{6}) is your/.exec(mails.findLast((one) => one.to === email).subject)[1], res = await post('/account/in', { email, number }, { 'x-forwarded-for': `198.51.100.${people}` });
    const cookie = res.headers.getSetCookie().find((line) => line.startsWith('pixelreel_account=')).split(';')[0];
    const id = [...db.docs].find(([path, { data }]) => path.startsWith('accounts/') && data.email === email)[0].split('/')[1];
    const account = async () => (await fetch(`${local}/account`, { headers: { cookie } })).json();
    return {
      email, id, cookie, headers: { cookie, 'x-reel-check': 'token' }, account, left: async () => (await account()).left,
      listed: async () => (await (await fetch(`${local}/account/reels`, { headers: { cookie } })).json()).reels.map((reel) => reel.id),
      allMade: () => mails.filter((one) => one.to === email && /^You have made your/.test(one.subject)).length
    };
  };
  /** Asks for a reel, as a page does: { status, id, key, ... }, `press` the word it makes up for that press. */
  const ask = async (words, headers, more = {}) => {
    const res = await post('/try', { notes: [words], ...more }, { 'x-reel-press': (++presses).toString(16).padStart(48, '0'), ...headers });
    return { status: res.status, cookies: res.headers.getSetCookie(), ...(await res.json()) };
  };
  const done = async () => { await server.written(); await reels.idle(); await soon(); };
  /** Claude's word is heard on its own, after the reel is made: waits, a moment at most, till somebody has that many left. A busy machine took longer than one look. */
  const till = async (who, count) => { for (let i = 0; i < 100 && await who.left() !== count; i++) await soon(); };
  const make = async (words, who, more) => { const reel = await ask(words, who.headers, more); await done(); return reel; };

  it('leaves how many are left as it was, and is on no list, with an ordinary one counted beside it', async () => {
    const dad = await person();
    writes = hold;
    const reel = await ask(UNCLE, dad.headers);
    assert.deepEqual([reel.status, await dad.left(), await dad.listed()], [200, 3, []], 'not even while it is made');
    letGo();
    await done();
    assert.deepEqual([await dad.left(), await dad.listed()], [3, []]);
    writes = async () => TEA;
    const tea = await make('how is tea made', dad);
    assert.deepEqual([await dad.left(), await dad.listed()], [2, [tea.id]]);
    // it is said to its maker alone, whose page then asks afresh how many are left
    const play = async (key) => (await fetch(`${local}/r/${reel.id}/play.json`, { headers: key ? { 'x-reel-key': key } : {} })).json();
    assert.deepEqual([(await play(reel.key)).notCounted, (await play()).notCounted, (await play()).counted, (await play(reel.key)).counted], [true, undefined, undefined, undefined]);
  });

  it('is given back once Claude says what it is, by what was asked or by what the reel itself says, however late', async () => {
    const photo = { name: 'page.png', type: 'image/png', data: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]).toString('base64') };
    for (const [by, words, more, kind = 'child'] of [['asked', VAGUE, {}], ['asked', 'theres an arm waving out by the buoy', {}, 'danger'], ['made', 'what does this mean', { file: photo }]]) {
      const dad = await person();
      let say;
      says = { [by]: new Promise((ok) => { say = () => ok(kind); }) };
      const reel = await ask(words, dad.headers, more);
      assert.equal(reel.status, 200);
      for (let i = 0; i < 100 && (await reels.status(reel.id)).state !== 'ready'; i++) await soon();
      assert.deepEqual([await dad.left(), (await reels.status(reel.id)).state], [2, 'ready'], `${by}: nobody knows yet, and it can be watched`);
      say();
      await done();
      await till(dad, 3);
      assert.deepEqual([await dad.left(), await dad.listed()], [3, []], by);
    }
  });

  it('is not the last of a month\'s: no email says they are all made, till an ordinary one is, and that waits for Claude\'s word', async () => {
    for (const late of [false, true]) {
      const dad = await person();
      await make('how is tea made', dad);
      await make('how is cheese made', dad);
      let say;
      says = late ? { made: new Promise((ok) => { say = () => ok('child'); }) } : {};
      await ask(late ? 'what does it mean' : UNCLE, dad.headers, late ? { file: { name: 'a.png', type: 'image/png', data: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]).toString('base64') } } : {});
      await reels.idle();
      for (let i = 0; i < 8; i++) await soon();
      assert.equal(dad.allMade(), 0, 'written, and nobody knows yet');
      say?.();
      await done();
      await till(dad, 1);
      assert.deepEqual([dad.allMade(), await dad.left()], [0, 1]);
      says = {};
      await make('how is bread made', dad);
      assert.deepEqual([dad.allMade(), await dad.left()], [1, 0], 'and the last ordinary one is the last');
    }
  });

  it('is made with none left, too', async () => {
    const dad = await person();
    for (const what of ['tea', 'cheese', 'bread']) await make(`how is ${what} made`, dad);
    assert.equal((await make('how is jam made', dad)).status, 429);
    assert.equal((await make(UNCLE, dad)).status, 200);
    assert.deepEqual([await dad.left(), dad.allMade()], [0, 1], 'and nothing is said of it');
    // and so is one about a danger now, whose page says what to do and who to ring: only the form to join stood there (24 Dec 2026)
    for (const words of ['my kitchen is on fire', 'i can smell gas']) assert.equal((await make(words, dad)).status, 200, words);
    assert.deepEqual([await dad.left(), await dad.listed().then((all) => all.length)], [0, 3]);
    assert.equal((await make('how do fire engines work', dad)).status, 429);
  });

  it('is made with none left by somebody with no account, where it is about a danger now', async () => {
    const jar = {}, from = () => ({ 'x-reel-check': 'token', 'x-forwarded-for': '203.0.113.77', cookie: Object.entries(jar).map(([name, value]) => `${name}=${value}`).join('; ') });
    const press = async (words) => { const reel = await ask(words, from()); for (const line of reel.cookies) { const [name, value] = line.split(';')[0].split('='); jar[name] = value; } await done(); return reel.status; };
    const tries = [];
    for (const what of ['tea', 'cheese', 'bread', 'jam', 'milk', 'salt']) tries.push(await press(`how is ${what} made`));
    assert.notEqual(tries.at(-1), 200, `${tries}`);
    assert.deepEqual([await press('my kitchen is on fire'), await press('i can smell gas')], [200, 200]);
    assert.notEqual(await press('why does gas smell'), 200);
  });

  it('is the same out of a month that is paid for', async () => {
    const dad = await person(), doc = `accounts/${dad.id}`, before = (await db.get(doc)).data;
    await db.put(doc, { ...before, pay: { state: 'on', name: 'Small', from: JAN - DAY, until: JAN + 29 * DAY, count: 1 } });
    says = { made: 'child' };
    await make('what does it say here', dad);
    assert.deepEqual([(await dad.account()).period, await dad.left()], ['paid', 4]);
    says = {};
    await make(UNCLE, dad);
    assert.equal(await dad.left(), 4);
    await make('how is tea made', dad);
    assert.equal(await dad.left(), 3);
  });

  it(`is counted as any other after ${QUIET_A_DAY} in a day, with nothing said of it, and the next day again is not`, async () => {
    const dad = await person();
    // a troubled line on the end of an ordinary question, over and over, two of them at once
    await Promise.all([ask(`how do volcanoes work. ${UNCLE}`, dad.headers), ask(`how do rainbows work. ${UNCLE}`, dad.headers)]);
    await done();
    const third = await make(`how do magnets work. ${UNCLE}`, dad);
    assert.equal(await dad.left(), 3);
    await fetch(`${local}/r/${third.id}`, { method: 'DELETE', headers: { origin: BASE, cookie: dad.cookie, 'x-reel-key': third.key } });
    const fourth = await make(`how do boats float. ${UNCLE}`, dad);
    assert.deepEqual([fourth.status, await dad.left(), await dad.listed()], [200, 2, []], 'deleting one makes no more room, and it is on no list all the same');
    says = { asked: 'child' };
    await make(VAGUE, dad);
    await make(UNCLE, dad);
    assert.equal(await dad.left(), 0);
    const refused = await make(UNCLE, dad);
    assert.deepEqual([refused.status, refused.full, refused.account], [429, true, true], 'as any other is');
    now = JAN + DAY;
    assert.deepEqual([(await make(UNCLE, dad)).status, await dad.left()], [200, 0]);
  });

  it('never leaves room for more than that, however many are asked for at once', async () => {
    const dad = await person();
    const asked = await Promise.all(Array.from({ length: 12 }, () => ask(UNCLE, dad.headers)));
    await done();
    assert.deepEqual([asked.filter((one) => one.status === 200).length, await dad.left()], [QUIET_A_DAY + 3, 0]);
  });

  it('is named beside no account once it is deleted, on whatever device, and is still there to Keep where it is only put away', async () => {
    const dad = await person(), marks = async () => (await db.get(`accounts/${dad.id}`)).data.quietly?.map((one) => one.reel ?? null) ?? [];
    const [one, two, away] = [await make(UNCLE, dad), await make(UNCLE, dad), await make(UNCLE, dad)], gone = (reel, headers) => fetch(`${local}/r/${reel.id}`, { method: 'DELETE', headers: { origin: BASE, 'x-reel-key': reel.key, ...headers } });
    assert.equal((await gone(one, { cookie: dad.cookie })).status, 200);
    assert.deepEqual(await marks(), [away.id, two.id, null]);
    // signed out, nobody said whose it was; and a page says one is gone from its list where it is only put away
    await gone(two, {});
    await post('/account/reels', { reels: [], gone: [{ id: away.id, at: now }] }, { cookie: dad.cookie });
    await done();
    assert.deepEqual(await marks(), [away.id, two.id, null], 'one of today\'s may not be begun yet');
    now += 86_400_000;
    for (const look of [1, 2]) {
      await dad.listed();
      for (let i = 0; i < 100 && (await marks()).length > 1; i++) await soon();   // let go of on its own, after the list is given
      assert.deepEqual(await marks(), [away.id], `${look}`);
    }
    const left = await dad.left();
    await post('/account/reels', { reels: [{ id: away.id, title: 'Tea', key: away.key, made: now, seen: now + 1, kept: true }], gone: [] }, { cookie: dad.cookie });
    assert.equal(await dad.left(), left - 1);
  });

  it('is not counted in a month it was not made in, and gives back one past those of a day, if it breaks', async () => {
    let at = Date.parse('2027-01-31T10:00:00Z');
    const accounts = new Accounts({ db: new MemoryDb(), now: () => at }), month = { most: 2, period: 'month' }, { id } = await accounts.signIn({ to: 'late@example.org', key: 'late@example.org' }, 'email'), made = async () => accounts.made(await accounts.find(id), month);
    const taken = { period: 'month', at };
    for (let i = 0; i <= QUIET_A_DAY; i++) { if (i === QUIET_A_DAY) await accounts.take(id, { ...month, at }); await accounts.quietly(id, { reel: `r${i}`, taken: i === QUIET_A_DAY ? taken : null }); }
    assert.equal(await made(), 1, 'the last is past those of a day');
    await accounts.giveBack(id, taken, `r${QUIET_A_DAY}`);
    assert.equal(await made(), 0);
    await accounts.giveBack(id, taken, 'r0');
    await accounts.kept(id, 'r0', month);
    assert.equal(await made(), 1, 'kept in its own month');
    at = Date.parse('2027-02-01T10:00:00Z');
    await accounts.kept(id, 'r1', month);
    assert.deepEqual([await made(), (await accounts.find(id)).quietly.find((one) => one.reel === 'r1').as], [0, 'kept'], 'January\'s, kept in February');
  });

  it('is counted once whoever made it presses Keep it, and once only', async () => {
    const dad = await person(), reel = await make(UNCLE, dad), kept = { id: reel.id, title: 'Tea', key: reel.key, made: now, seen: now + 1, kept: true };
    for (const nth of [1, 2]) {
      await post('/account/reels', { reels: [kept], gone: [] }, { cookie: dad.cookie });
      assert.deepEqual([await dad.left(), await dad.listed()], [2, [reel.id]], `pressed ${nth}`);
    }
    // nor does it make room for another, or give one back that was never theirs
    await post('/account/reels', { reels: [{ ...kept, id: 'a'.repeat(22) }], gone: [] }, { cookie: dad.cookie });
    assert.equal(await dad.left(), 2);
    for (const more of [1, 2]) { await make(UNCLE, dad); assert.equal(await dad.left(), 2, `${more}`); }
    await make(UNCLE, dad);
    assert.equal(await dad.left(), 1);
    // kept while Claude was still reading it: it stays, on the list and in the count
    let say;
    const jo = await person();
    says = { made: new Promise((ok) => { say = () => ok('child'); }) };
    const theirs = await ask('what does it say here', jo.headers);
    await server.written();
    await soon();
    await post('/account/reels', { reels: [{ ...kept, id: theirs.id, key: theirs.key }], gone: [] }, { cookie: jo.cookie });
    say();
    await done();
    await till(jo, 2);
    assert.deepEqual([await jo.left(), await jo.listed()], [2, [theirs.id]]);
  });

  it('is given back once and no more where it is stopped, cannot be written or cannot be heard', async () => {
    const dad = await person();
    await make('how is tea made', dad);
    // stopped, before and after Claude's word
    for (const first of ['word', 'stop']) {
      let say;
      says = { asked: new Promise((ok) => { say = () => ok('child'); }) };
      writes = hold;
      const reel = await ask(VAGUE, dad.headers), stop = () => fetch(`${local}/r/${reel.id}`, { method: 'DELETE', headers: { origin: BASE, cookie: dad.cookie, 'x-reel-key': reel.key } });
      for (const step of first === 'word' ? [say, stop] : [stop, say]) { await step(); await soon(); }
      await till(dad, 2);
      assert.equal(await dad.left(), 2, first);
      letGo();
      await done();
      assert.equal(await dad.left(), 2, first);
    }
    // stopped before Claude's word that it is an ordinary one: "Your reel" stood on their list, and led nowhere (25 Dec 2026)
    {
      let say;
      says = { asked: new Promise((ok) => { say = () => ok('ordinary'); }) };
      writes = hold;
      const had = await dad.listed(), reel = await ask(VAGUE, dad.headers);
      await fetch(`${local}/r/${reel.id}`, { method: 'DELETE', headers: { origin: BASE, cookie: dad.cookie, 'x-reel-key': reel.key } });
      say();
      letGo();
      await done();
      assert.deepEqual(await dad.listed(), had);
    }
    // and one that fails
    now = JAN + DAY;
    says = { asked: 'child' };
    writes = async () => { throw new Error('the writer broke'); };
    await ask(VAGUE, dad.headers);
    await soon();
    await till(dad, 2);
    assert.equal(await dad.left(), 2);
    writes = async () => TEA;
    const { record: usual } = reels;
    reels.record = async () => { throw new Error('the voice broke'); };
    try { await ask(VAGUE, dad.headers); await soon(); await reels.idle(); await soon(); } finally { reels.record = usual; }
    await till(dad, 2);
    assert.equal(await dad.left(), 2);
  });

  it('is not counted once somebody watching has Claude asked at last, where it could not be asked as it was made', async () => {
    const dad = await person();
    reels.momentOf = async () => null;
    const reel = await ask(VAGUE, dad.headers);
    await soon();
    for (let i = 0; i < 100 && (await reels.status(reel.id)).state !== 'ready'; i++) await soon();
    assert.equal(await dad.left(), 2);
    reels.momentOf = async (words, { made = false } = {}) => (made ? 'child' : 'ordinary');
    reels.moments.delete(reel.id);
    // a visit has Claude asked once the page has its answer, and the reel is given back after that: a busy machine takes its time over both
    for (let i = 0; i < 40 && (await reels.status(reel.id)).counted; i++) { await fetch(`${local}/r/${reel.id}/play.json`); await soon(); await soon(); }
    assert.deepEqual([await dad.left(), await dad.listed(), (await reels.status(reel.id)).counted], [3, [], undefined]);
  });

  it('leaves the next person on a tablet with nobody signed in as many as before', async () => {
    const jar = {}, from = (ip) => ({ 'x-reel-check': 'token', 'x-forwarded-for': ip, cookie: Object.entries(jar).map(([name, value]) => `${name}=${value}`).join('; ') });
    const keep = (cookies) => { for (const line of cookies) { const [name, ...value] = line.split(';')[0].split('='); jar[name] = value.join('='); } };
    const press = async (words, ip) => { const reel = await ask(words, from(ip)); keep(reel.cookies); await done(); return reel; };
    const known = await press(UNCLE, '203.0.113.7');
    assert.deepEqual([known.status, known.last ?? null, Object.keys(jar)], [200, null, []], 'nobody is asked to join for it, and the device keeps nothing of it');
    // one that only Claude knows for what it is was counted first
    says = { asked: 'child' };
    const vague = await press(VAGUE, '203.0.113.7');
    const gone = await fetch(`${local}/r/${vague.id}`, { method: 'DELETE', headers: { origin: BASE, 'x-reel-key': vague.key, ...from('203.0.113.7') } });
    keep(gone.headers.getSetCookie());
    says = {};
    const tea = await press('how is tea made', '203.0.113.7');
    assert.equal(tea.status, 200, 'the one a day is still theirs, though that one was deleted');
    assert.equal((await press('how is jam made', '203.0.113.7')).status, 401);
    // and QUIET_A_DAY a day from one connection, whatever the device keeps
    assert.equal((await press(UNCLE, '203.0.113.7')).status, 200);
    assert.equal((await press(UNCLE, '203.0.113.7')).status, 401);
  });
});

describe('the count an account keeps', () => {
  it('has a reel that is not to be counted given back to the month it was counted in, and to no other', async () => {
    let at = Date.parse('2027-01-31T23:59:00Z');
    const db = new MemoryDb(), accounts = new Accounts({ db, now: () => at }), id = 'a'.repeat(32), taken = { most: 3, period: 'month', at };
    await db.put(`accounts/${id}`, { email: 'jo@example.org', plan: 'free', joined: '2027-01-01', made: { period: '2027-01', count: 1 } });
    at += 120_000;
    await accounts.take(id, { most: 3, period: 'month' });
    assert.equal(await accounts.quietly(id, { reel: 'r1', taken }), false);
    assert.equal((await db.get(`accounts/${id}`)).data.made.count, 1, 'February has its own');
    assert.equal(await accounts.quietly(id, { reel: 'r2', taken: { ...taken, at } }), true);
    assert.equal((await db.get(`accounts/${id}`)).data.made.count, 0);
    // whatever else is said of it after
    for (const again of [() => accounts.quietly(id, { reel: 'r2', taken: { ...taken, at } }), () => accounts.giveBack(id, { ...taken, at }, 'r2')]) assert.ok(!(await again()));
    assert.equal(await accounts.stopped(id, { ...taken, at }, 'r2'), 'back');
    assert.equal((await db.get(`accounts/${id}`)).data.made.count, 0);
  });

  // deleted, it was gone everywhere but beside their account, which went on naming it as one that showed who to ring (25 Dec 2026)
  it('says nothing more of one once it is deleted, gives it back no second time, and counts it as one of the day\'s all the same', async () => {
    let at = Date.parse('2027-01-31T12:00:00Z');
    const db = new MemoryDb(), accounts = new Accounts({ db, now: () => at }), id = 'a'.repeat(32), taken = { most: 9, period: 'month', at }, has = async () => (await db.get(`accounts/${id}`)).data;
    await db.put(`accounts/${id}`, { email: 'jo@example.org', plan: 'free', joined: '2027-01-01', made: { period: '2027-01', count: 5 } });
    for (const reel of ['r1', 'r2', 'r3']) assert.equal(await accounts.quietly(id, { reel, taken }), true);
    await accounts.forgetQuiet(id, ['r1']);
    await accounts.forgetQuiet(id, ['r1']);
    await accounts.forgetQuiet(id, ['other']);
    const now = await has();
    assert.deepEqual([now.quietly, now.given, now.made.count], [[{ reel: 'r3', day: '2027-01-31', as: 'quiet' }, { reel: 'r2', day: '2027-01-31', as: 'quiet' }, { day: '2027-01-31', as: 'quiet' }], ['r1'], 2]);
    assert.equal(await accounts.stopped(id, taken, 'r1'), 'back');
    assert.ok(!(await accounts.giveBack(id, taken, 'r1')) && !(await accounts.quietly(id, { reel: 'r1', taken })));
    assert.equal((await has()).made.count, 2, 'given back once');
    assert.equal(await accounts.quietly(id, { reel: 'r4', taken }), false, 'a fourth in a day counts, though one is deleted');
    at += 86_400_000;
    await accounts.forgetQuiet(id, ['r2']);
    assert.deepEqual((await has()).quietly.map(({ reel }) => reel), ['r4', 'r3'], 'and nothing at all of a day before');
  });
});
