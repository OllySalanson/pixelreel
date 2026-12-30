// Counts that outlast the service (service/tally.mjs): a restart goes on where the last copy left off.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after } from 'node:test';
import { DayCap, dayFullSays, EachDay, RateLimit, REFUSED_CHECKS, SearchAllowance } from '../service/limits.mjs';
import { DiskStore } from '../service/store.mjs';
import { DAY, dayStart, HOUR, Tally, UNSURE_SHARE } from '../service/tally.mjs';
import { Door, doorSettings } from '../service/door.mjs';
import { MemoryDb } from '../service/db.mjs';
import { TURNSTILE_TEST } from '../service/robot.mjs';
import { Money, penceOf } from '../service/money.mjs';

const T = Date.parse('2026-12-18T09:00:00Z');
const folders = [];
after(() => Promise.all(folders.map((folder) => rm(folder, { recursive: true, force: true }))));
const disk = async () => {
  const folder = await mkdtemp(join(tmpdir(), 'pixelreel-tally-'));
  folders.push(folder);
  return { folder, store: new DiskStore(folder) };
};

/** A store in memory that can be made to fail, or never answer. */
class Shelf {
  constructor() {
    this.files = new Map();
    this.fail = null;
    this.hang = false;
    this.keep = false;   // true: files cannot be deleted
  }

  async #ready() {
    if (this.hang) await new Promise(() => {});
    if (this.fail) throw this.fail;
  }

  async list(prefix) { await this.#ready(); return [...this.files.keys()].filter((key) => key.startsWith(`${prefix}/`)); }
  async get(key) { await this.#ready(); return this.files.get(key) ?? null; }
  async put(key, data) { await this.#ready(); this.files.set(key, Buffer.from(data)); }
  async remove(key) { await this.#ready(); if (this.keep) throw new Error('cannot delete'); this.files.delete(key); }
}

/** A copy of the service as it starts: its tally, read. */
async function start(store, now, more = {}) {
  const logged = [], tally = new Tally({ store, now: () => now.at, log: (line) => logged.push(line), ...more });
  await tally.load();
  await tally.flush();   // and what it took in written down, which nobody waits for
  return { tally, logged };
}

describe('counts that outlast the service', () => {
  it('a restart keeps the day\'s reels, each visitor\'s hour, the searches and every day\'s cap', async () => {
    const { store } = await disk(), now = { at: T };
    const first = await start(store, now);
    const tries = new RateLimit({ perHour: 2, perDay: 3, tally: first.tally, name: 'tries', now: () => now.at });
    assert.equal(tries.hit('203.0.113.7'), null);
    assert.equal(tries.hit('203.0.113.7'), null);
    assert.match(tries.hit('203.0.113.7'), /^That is 2 in the last hour from here/);
    const searches = new SearchAllowance({ perDay: 5, counter: first.tally.counter('searches', DAY), now: () => now.at });
    searches.spent(searches.take(2), 2);
    const critic = new DayCap({ perDay: 2, counter: first.tally.counter('critic', DAY), now: () => now.at });
    assert.ok(critic.take());
    const reels = (tally) => new RateLimit({ perHour: 10, perDay: 300, eachDay: 2, tally, name: 'reels', now: () => now.at });
    assert.deepEqual([reels(first.tally).hit('203.0.113.7'), reels(first.tally).hit('203.0.113.7')], [null, null]);
    await first.tally.stop();

    now.at += 10 * 60_000;   // the service starts again ten minutes later
    const second = await start(store, now);
    const again = new RateLimit({ perHour: 2, perDay: 3, tally: second.tally, name: 'tries', now: () => now.at });
    assert.equal(again.made(), 2, 'the day\'s two reels, not nought');
    assert.match(again.check('203.0.113.7'), /^That is 2 in the last hour from here\. Try again in 50 minutes\./, 'and the visitor\'s hour');
    assert.match(reels(second.tally).hit('203.0.113.7'), /^That is 2 today from here/, 'and one address\'s share of the day');
    assert.equal(again.hit('198.51.100.4'), null);
    assert.equal(again.hit('198.51.100.5'), dayFullSays(now.at), 'the day\'s three, across the restart');
    assert.equal(new SearchAllowance({ perDay: 5, counter: second.tally.counter('searches', DAY), now: () => now.at }).left(), 3);
    const looks = new DayCap({ perDay: 2, counter: second.tally.counter('critic', DAY), now: () => now.at });
    assert.ok(looks.take());
    assert.ok(!looks.take(), 'the critic\'s two a day, across the restart');
    await second.tally.stop();

    now.at = dayStart(T) + DAY + HOUR;   // the next UTC day
    const third = await start(store, now);
    assert.ok(new DayCap({ perDay: 2, counter: third.tally.counter('critic', DAY), now: () => now.at }).take(), 'a new day begins at nought');
    await third.tally.stop();
  });

  // checks of meaning for a visitor turned away (server.mjs): ten a connection a day, under a tenth of a US cent
  it('lets each connection have its day\'s few, whoever else has had theirs, across a restart, and afresh the next day', async () => {
    assert.equal(REFUSED_CHECKS, 10);
    const { store } = await disk(), now = { at: T };
    const first = await start(store, now);
    const checks = new EachDay({ perDay: 3, counter: first.tally.counter('refused-checks', DAY), now: () => now.at });
    for (let i = 0; i < 3; i++) assert.ok(checks.take('203.0.113.7'), `the ${i + 1}st`);
    assert.ok(!checks.take('203.0.113.7'), 'the fourth is not');
    assert.ok(checks.take('198.51.100.4'), 'another connection has its own');
    for (let i = 0; i < 3; i++) assert.ok(checks.take(`2001:db8:1:2::${i + 1}`));
    assert.ok(!checks.take('2001:db8:1:2:abcd::1'), 'a whole IPv6 /64 is one connection');
    await first.tally.stop();
    now.at += 60_000;
    const second = await start(store, now);
    const again = new EachDay({ perDay: 3, counter: second.tally.counter('refused-checks', DAY), now: () => now.at });
    assert.ok(!again.take('203.0.113.7'), 'across a restart');
    assert.ok(again.take('198.51.100.4'));
    now.at = dayStart(T) + DAY + HOUR;
    assert.ok(again.take('203.0.113.7'), 'a new UTC day begins at nought');
    await second.tally.stop();
  });

  it('keeps the front door\'s counts for each connection across a restart', async () => {
    const { store } = await disk(), now = { at: T };
    const settings = doorSettings({ PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: '1x00000000000000000000AA', PIXELREEL_TURNSTILE_SECRET: 'secret', PIXELREEL_DOOR_SECRET: 's'.repeat(40), PIXELREEL_DOOR_DB: 'memory', PIXELREEL_REELS_WITHOUT_ACCOUNT: '1/day' });
    const doorOf = (tally) => new Door({ settings, db: new MemoryDb(), reels: null, baseUrl: 'https://reels.example', mail: async () => {}, robot: async () => ({ ok: true }), google: null, tally, now: () => now.at });
    const first = await start(store, now);
    const door = doorOf(first.tally);
    door.connections.add('203.0.113.7');
    door.connections.add('2001:db8:1:2::9');
    await first.tally.stop();
    now.at += 60_000;
    const second = await start(store, now);
    const again = doorOf(second.tally);
    assert.equal(again.connections.count('203.0.113.7'), 1);
    assert.equal(again.connections.count('2001:db8:1:2:abcd::1'), 1, 'a whole IPv6 /64 is one connection');
    assert.equal(again.connections.count('198.51.100.4'), 0);
    await second.tally.stop();
  });

  it('gives back the very count a reel took, so one begun before midnight and failed after it leaves the new day\'s alone', async () => {
    // a reel let in at 23:59:58 and given back after one let in at 00:00:30 took the new day's count (time hunt, 18 Dec 2026)
    const now = { at: Date.parse('2026-12-18T23:59:58Z') };
    const settings = doorSettings({ PIXELREEL_DOOR: '1', PIXELREEL_TURNSTILE_SITEKEY: '1x00000000000000000000AA', PIXELREEL_TURNSTILE_SECRET: 'secret', PIXELREEL_DOOR_SECRET: 's'.repeat(40), PIXELREEL_DOOR_DB: 'memory', PIXELREEL_REELS_WITHOUT_ACCOUNT: '2/day' });
    const door = new Door({ settings, db: new MemoryDb(), reels: null, baseUrl: 'https://reels.example', mail: async () => {}, robot: async () => ({ ok: true }), google: null, now: () => now.at });
    const ask = () => door.admit({ headers: { 'x-reel-check': 'token' } }, { caller: '203.0.113.7', button: true });
    const a = await ask();
    assert.ok(a.admitted);
    now.at = Date.parse('2026-12-19T00:00:30Z');
    const b = await ask();
    assert.ok(b.admitted);
    assert.equal(door.connections.count('203.0.113.7'), 1, 'the new day has reel B');
    door.giveBack(a.admitted);
    assert.equal(door.connections.count('203.0.113.7'), 1, 'and still has it once reel A, from the day before, is given back');
    door.giveBack(b.admitted);
    assert.equal(door.connections.count('203.0.113.7'), 0);
  });

  it('gives back a reel\'s own count, so one begun before midnight and failed after it leaves the new day\'s alone', async () => {
    // two others fill two of the day's three; this visitor begins reel A at 23:59:50 and reel B at 00:00:10, and A fails
    // before it reaches Claude: giving A back made room on the new day, and gave the shared day record back for the wrong day
    const now = { at: Date.parse('2026-12-18T23:59:50Z') }, db = new MemoryDb();
    const tries = new RateLimit({ perHour: 10, perDay: 3, now: () => now.at, name: 'tries', db });
    const me = '192.0.2.7';
    for (const other of ['192.0.2.1', '192.0.2.2']) assert.equal(await tries.claim(tries.count(other)), true);
    const a = tries.count(me);
    assert.equal(await tries.claim(a), true);
    now.at = Date.parse('2026-12-19T00:00:10Z');
    const b = tries.count(me);
    assert.equal(await tries.claim(b), true);
    assert.equal(tries.made(), 1, 'the new day has reel B');
    tries.undo(a);
    await new Promise((ok) => setImmediate(ok));
    assert.equal(tries.made(), 1, 'and still has it once reel A, from the day before, is given back');
    assert.deepEqual([(await db.get('days/2026-12-18')).data.tries, (await db.get('days/2026-12-19')).data.tries], [2, 1], 'the day before is given A back, not the new day');
    assert.equal(tries.check(me, { daily: false }), null);
    tries.undo(a);
    tries.undo(a, { daily: false });
    await new Promise((ok) => setImmediate(ok));
    assert.deepEqual([tries.made(), (await db.get('days/2026-12-18')).data.tries], [1, 2], 'what is given back once is not given back again');
    tries.undo(b, { daily: false });
    assert.equal(tries.made(), 1, 'taken back from the hour only, the day keeps it');
    tries.undo(b);
    await new Promise((ok) => setImmediate(ok));
    assert.deepEqual([tries.made(), (await db.get('days/2026-12-19')).data.tries], [0, 0]);
  });

  it('lets two copies at once make no more than the day\'s reels between them, counted in the database they share', async () => {
    // two copies sharing one store each let in the whole day's 10 within a minute, 20 in all (crowd hunt, 18 Dec 2026)
    const { store } = await disk(), now = { at: T }, db = new MemoryDb();
    const one = await start(store, now, { copy: 'one' }), two = await start(store, now, { copy: 'two' });
    const copies = [one, two].map(({ tally }) => new RateLimit({ perHour: 100, perDay: 10, tally, name: 'tries', db, now: () => now.at }));
    const counts = new Map();
    const ask = async (limit, caller) => {
      if (limit.check(caller)) return false;
      const counted = limit.count(caller);
      counts.set(caller, counted);
      if (await limit.claim(counted)) return true;
      limit.undo(counted);
      return false;
    };
    const letIn = await Promise.all(Array.from({ length: 20 }, (_, i) => ask(copies[i % 2], `203.0.113.${i}`)));
    assert.equal(letIn.filter(Boolean).length, 10, 'the day\'s ten, not twenty');
    assert.equal((await db.get(`days/${new Date(T).toISOString().slice(0, 10)}`)).data.tries, 10);
    // one taken back (it cost nothing) is free again, for either copy
    const first = letIn.indexOf(true);
    copies[first % 2].undo(counts.get(`203.0.113.${first}`));
    await new Promise((ok) => setImmediate(ok));
    assert.equal(await ask(copies[(first + 1) % 2], '198.51.100.1'), true);
    assert.equal(await ask(copies[0], '198.51.100.2'), false);
    // and the next day starts afresh
    now.at += DAY;
    assert.equal(await ask(copies[1], '198.51.100.3'), true);
    // with no database (the front door off), the copy's own count decides, as before
    const alone = new RateLimit({ perHour: 1, perDay: 1, now: () => now.at });
    assert.equal(await alone.claim(alone.count('x')), true);
    await one.tally.stop();
    await two.tally.stop();
  });

  it('counts a crowd\'s reels in the database together, rather than each waiting for every one before it', async () => {
    // outside services hunt F9, 18 Dec 2026: with the database at 3 s a call, each claim waited 6 s for every one before it
    const db = new MemoryDb(), now = { at: T };
    for (const name of ['get', 'create', 'put']) {
      const was = db[name].bind(db);
      db[name] = async (...args) => { await new Promise((ok) => setTimeout(ok, 100)); return was(...args); };
    }
    const doc = `days/${new Date(T).toISOString().slice(0, 10)}`;
    await db.create(doc, { tries: 2 });   // another copy's two
    const limit = new RateLimit({ perHour: 100, perDay: 6, name: 'tries', db, now: () => now.at });
    const started = Date.now();
    const letIn = await Promise.all(Array.from({ length: 6 }, (_, i) => { assert.equal(limit.check(`203.0.113.${i}`), null); return limit.claim(limit.count(`203.0.113.${i}`)); }));
    assert.deepEqual(letIn, [true, true, true, true, false, false], 'in the order asked, the four the day has left');
    assert.ok(Date.now() - started < 500, `one read and one write for them all (${Date.now() - started} ms)`);
    assert.equal((await db.get(doc)).data.tries, 6);
  });

  it('never says the day is full because the record it is counted in keeps changing', async () => {
    // the day's money is in the same record: with reels under way spending, up to 10 of 200 pressing within 20 seconds were told
    // the day's reels were all made, with 63 of 9,000 made (launch day F7, 23 Dec 2026)
    const db = new MemoryDb(), logs = [], doc = `days/${new Date(T).toISOString().slice(0, 10)}`, read = db.get.bind(db);
    db.get = async (of) => { const found = await read(of); await db.add(doc, { spent: 1 }); return found; };
    const limit = new RateLimit({ perHour: 1000, perDay: 9000, name: 'tries', db, now: () => T, log: (line) => logs.push(line) });
    assert.deepEqual(await Promise.all(Array.from({ length: 60 }, (_, i) => limit.claim(limit.count(`203.0.113.${i}`)))), Array(60).fill(true));
    assert.deepEqual(logs, []);
    const { tries, spent } = (await read(doc)).data;
    assert.deepEqual([tries, spent > 0], [60, true], 'each counted, and nothing the money wrote is lost');
  });

  it('lets in only as many as the day still has where another copy\'s come between, and gives the rest back', async () => {
    const db = new MemoryDb(), doc = `days/${new Date(T).toISOString().slice(0, 10)}`, read = db.get.bind(db);
    await db.create(doc, { tries: 4 });
    let others = 3;   // the other copy's, counted after this one has read
    db.get = async (of) => { const found = await read(of); if (others) await db.add(doc, { tries: others }); others = 0; return found; };
    const limit = new RateLimit({ perHour: 100, perDay: 10, name: 'tries', db, now: () => T });
    const letIn = await Promise.all(Array.from({ length: 5 }, (_, i) => limit.claim(limit.count(`203.0.113.${i}`))));
    assert.deepEqual(letIn, [true, true, true, false, false], 'three were left of the ten, in the order asked');
    await new Promise((ok) => setImmediate(ok));
    assert.equal((await read(doc)).data.tries, 10);
    // full: said without writing anything
    const { version } = await read(doc);
    assert.equal(await limit.claim(limit.count('198.51.100.1')), false);
    assert.equal((await read(doc)).version, version);
  });

  it('a restart keeps the day\'s money, which is in the database', async () => {
    const db = new MemoryDb(), now = () => T;
    await new Money({ stop: 100, db, now }).spend(30 / penceOf(1));
    await new Promise((ok) => setImmediate(ok));
    const sums = await new Money({ stop: 100, db, now }).sums();
    assert.ok(Math.abs(sums.spent - 30) < 0.01);
  });

  it('never writes an address: only a number thousands share, the same in every copy', async () => {
    const { folder, store } = await disk(), now = { at: T };
    const first = await start(store, now);
    new RateLimit({ perHour: 5, perDay: 30, tally: first.tally, name: 'tries', now: () => now.at }).hit('203.0.113.7');
    await first.tally.stop();
    const files = await readdir(join(folder, 'counts'));
    assert.deepEqual(files.filter((file) => file !== 'key').length, 1);
    const written = await readFile(join(folder, 'counts', files.find((file) => file !== 'key')), 'utf8');
    assert.ok(!written.includes('203.0.113'), written);
    const names = Object.keys(JSON.parse(written).counts['tries-hour']);
    assert.equal(names.length, 1);
    assert.match(names[0], /^[0-9a-f]{5}$/, 'twenty bits: about 4,000 IPv4 addresses to each');
    const second = await start(store, now);
    assert.equal(second.tally.nameOf('203.0.113.7'), names[0], 'the same number after a restart, so the hour still counts');
    second.tally.close();
  });

  it('counts two copies running at once together, each in its own file', async () => {
    const store = new Shelf(), now = { at: T };
    const a = await start(store, now, { copy: 'copy-a', writeMs: 1 });
    const b = await start(store, now, { copy: 'copy-b', writeMs: 1, lookMs: 5 });
    const limitA = new RateLimit({ perHour: 50, perDay: 4, tally: a.tally, name: 'tries', now: () => now.at });
    const limitB = new RateLimit({ perHour: 50, perDay: 4, tally: b.tally, name: 'tries', now: () => now.at });
    limitA.hit('one');
    limitA.hit('two');
    await a.tally.flush();
    await new Promise((ok) => setTimeout(ok, 40));   // b looks again
    assert.equal(limitB.made(), 2, 'b sees what a made');
    limitB.hit('three');
    await b.tally.flush();
    assert.deepEqual([...store.files.keys()].sort(), ['counts/copy-a.json', 'counts/copy-b.json', 'counts/key']);
    a.tally.close();
    b.tally.close();
  });

  it('takes a copy that has gone quiet into its own counts, and deletes its file', async () => {
    const store = new Shelf(), now = { at: T };
    const old = await start(store, now, { copy: 'old' });
    new RateLimit({ perHour: 50, perDay: 30, tally: old.tally, name: 'tries', now: () => now.at }).hit('one');
    await old.tally.stop();
    now.at += 20 * 60_000;
    const next = await start(store, now, { copy: 'next' });
    assert.ok(!store.files.has('counts/old.json'), 'the quiet copy\'s file is gone');
    assert.equal(new RateLimit({ perHour: 50, perDay: 30, tally: next.tally, name: 'tries', now: () => now.at }).made(), 1);
    const third = await start(store, now, { copy: 'third' });
    assert.equal(new RateLimit({ perHour: 50, perDay: 30, tally: third.tally, name: 'tries', now: () => now.at }).made(), 1, 'counted once, not twice');
    next.tally.close();
    third.tally.close();
  });

  it('is ready with a quiet copy\'s counts before they are written down, as whoever woke the service is waiting, and asks for all it can at once', async () => {
    const shelf = new Shelf(), now = { at: T }, asked = [];
    const old = await start(shelf, now), tries = (tally) => new RateLimit({ perHour: 5, perDay: 9, tally, name: 'tries', now: () => now.at });
    tries(old.tally).hit('203.0.113.7');
    await old.tally.stop();
    now.at += 30 * 60_000;
    // each ask of the store takes a turn of its own, and nothing it is given to keep is ever kept
    const turn = () => new Promise((ok) => { setImmediate(ok); }), slow = { turns: 0 };
    const store = Object.fromEntries(['list', 'get', 'put', 'remove'].map((how) => [how, async (key, ...rest) => {
      asked.push(`${how} ${String(key).replace(/\/(?!key).*/, '')}`);
      if (how === 'put' || how === 'remove') await new Promise(() => {});
      const at = slow.turns;
      await turn();
      slow.turns = Math.max(slow.turns, at + 1);
      return shelf[how](key, ...rest);
    }]));
    const woken = new Tally({ store, now: () => now.at });
    assert.equal(await woken.load(), true);
    assert.equal(tries(woken).made(), 1, 'the day\'s reel is counted');
    assert.deepEqual(asked.slice(0, 3), ['list counts', 'get counts/key', 'get counts']);
    assert.equal(slow.turns, 2, 'in two goes, not one after another');
    assert.equal([...shelf.files.keys()].length, 2, 'and the quiet copy\'s file is there until it is written');
  });

  it('takes a quiet copy in once, even while its file cannot be deleted and is read again', async () => {
    const store = new Shelf(), now = { at: T };
    const old = await start(store, now, { copy: 'old' });
    new RateLimit({ perHour: 50, perDay: 30, tally: old.tally, name: 'tries', now: () => now.at }).hit('one');
    await old.tally.stop();
    now.at += 20 * 60_000;
    store.keep = true;
    const next = await start(store, now, { copy: 'next', lookMs: 5 });
    const tries = new RateLimit({ perHour: 50, perDay: 30, tally: next.tally, name: 'tries', now: () => now.at });
    assert.equal(tries.made(), 1);
    assert.ok(store.files.has('counts/old.json'), 'its file is still there');
    await new Promise((ok) => setTimeout(ok, 40));   // looked at again, more than once
    assert.equal(tries.made(), 1, 'and it is not taken in again');
    next.tally.close();
  });

  it('writes a copy\'s file now and then while it counts nothing, so another never takes a running copy for a quiet one', async () => {
    const store = new Shelf(), now = { at: T };
    const a = await start(store, now, { copy: 'copy-a', lookMs: 5 });
    const limitA = new RateLimit({ perHour: 50, perDay: 30, tally: a.tally, name: 'tries', now: () => now.at });
    limitA.hit('one');
    await a.tally.flush();
    now.at += 11 * 60_000;   // nothing counted for 11 minutes
    await new Promise((ok) => setTimeout(ok, 40));
    a.tally.close();
    now.at += 5 * 60_000;    // 16 minutes since a last counted, 5 since it last looked
    const b = await start(store, now, { copy: 'copy-b' });
    assert.ok(store.files.has('counts/copy-a.json'), 'a is still running: its file is not taken in and deleted');
    assert.deepEqual([...b.tally.others.keys()], ['counts/copy-a.json']);
    assert.equal(new RateLimit({ perHour: 50, perDay: 30, tally: b.tally, name: 'tries', now: () => now.at }).made(), 1);
    b.tally.close();
  });

  it('counts once what is made on an old copy after a long quiet, as a new one takes its place, in the new one and in the one after', async () => {
    const store = new Shelf(), now = { at: T };
    const limits = ({ tally }) => new RateLimit({ perHour: 50, perDay: 30, tally, name: 'tries', now: () => now.at });
    let alone = false;
    const old = await start(store, now, { copy: 'old', lookMs: 5, alone: () => alone }), was = limits(old);
    for (const who of ['one', 'two', 'three', 'four', 'five']) was.hit(who);
    await old.tally.flush();
    alone = true;            // nobody there, so it says nothing of itself, for an hour
    now.at += 60 * 60_000;
    const next = await start(store, now, { copy: 'next', lookMs: 5 }), is = limits(next);
    assert.equal(is.made(), 5);
    assert.ok(!store.files.has('counts/old.json'), 'the new copy has taken the old one\'s file in');
    alone = false;           // and somebody comes to the old one, in the seconds before the traffic moves
    was.hit('six');
    now.at += 1000;
    was.hit('seven');
    await old.tally.flush();
    is.hit('eight');
    await next.tally.flush();
    await new Promise((ok) => setTimeout(ok, 40));
    assert.equal(is.made(), 8, 'the new copy counts all eight');
    assert.equal(was.made(), 8, 'and so does the old one, five of them from the new one\'s file');
    assert.ok(!store.files.has('counts/old.json'), 'the file that was taken in is not written again');
    await old.tally.stop();
    await next.tally.stop();
    now.at += 60 * 60_000;
    const after = await start(store, now, { copy: 'after' });
    assert.equal(limits(after).made(), 8, 'each is there once for the copy after it too');
    assert.deepEqual([...store.files.keys()].filter((file) => file.endsWith('.json')), ['counts/after.json']);
    after.tally.close();
  });

  it('leaves its file for good after a long quiet, though nobody has taken it, and counts what is in it beside the new one until it is a day old', async () => {
    const store = new Shelf(), now = { at: T };
    const { tally } = await start(store, now, { copy: 'one', lookMs: 60_000 });
    const tries = new RateLimit({ perHour: 50, perDay: 30, tally, name: 'tries', now: () => now.at });
    tries.hit('a');
    await tally.flush();
    const first = String(store.files.get('counts/one.json'));
    now.at += 13 * 60_000;
    tries.hit('b');
    await tally.flush();
    assert.deepEqual([...store.files.keys()].filter((file) => file.endsWith('.json')), ['counts/one.json'], 'not so long, and the file is still its own');
    const second = String(store.files.get('counts/one.json'));
    assert.notEqual(second, first);
    now.at += 40 * 60_000;
    tries.hit('c');
    await tally.flush();
    assert.equal(String(store.files.get('counts/one.json')), second, 'as it was');
    assert.equal(Object.values(JSON.parse(store.files.get('counts/one-1.json')).counts['tries-day']).flat().length, 1, 'only what it has counted since');
    assert.equal(tries.made(), 3);
    now.at += DAY + 60_000;
    tries.hit('d');
    await tally.flush();
    assert.deepEqual([...store.files.keys()].filter((file) => file.endsWith('.json')), ['counts/one-2.json'], 'a day later there is nothing in them to count, and they are gone');
    assert.equal(tries.made(), 1);
    tally.close();
  });

  it('looks at the others\' counts without keeping the service awake for it, and not at all while nobody is there', async () => {
    const store = new Shelf(), now = { at: T }, held = [];
    let alone = false, lists = 0;
    const list = store.list.bind(store);
    store.list = (...of) => { lists++; return list(...of); };
    const { tally } = await start(store, now, { copy: 'copy-a', lookMs: 5, writeMs: 1, alone: () => alone, during: (what, work) => { held.push(what); return work; } });
    new RateLimit({ perHour: 50, perDay: 30, tally, name: 'tries', now: () => now.at }).hit('one');
    await new Promise((ok) => setTimeout(ok, 40));
    const [counted, looked] = [held.length, lists];
    assert.ok(counted >= 1, 'what is counted is held for until it is kept');
    await new Promise((ok) => setTimeout(ok, 60));
    assert.ok(lists > looked, 'it goes on looking');
    assert.equal(held.length, counted, 'and holds nothing for it');
    const said = () => JSON.parse(store.files.get('counts/copy-a.json')).at;
    for (let i = 0; i < 3; i++) {
      now.at += 6 * 60_000;
      await new Promise((ok) => setTimeout(ok, 40));
      assert.equal(said(), now.at, 'it says every five minutes that it is still running, for another copy to see');
    }
    assert.equal(held.length, counted, 'and holds nothing for that');
    alone = true;
    await new Promise((ok) => setTimeout(ok, 20));
    const before = lists;
    await new Promise((ok) => setTimeout(ok, 60));
    assert.equal(lists, before, 'with nobody there it asks the store for nothing');
    alone = false;
    await new Promise((ok) => setTimeout(ok, 60));
    assert.ok(lists > before, 'and looks again once somebody is');
    tally.close();
  });

  it('lets a quarter of each day\'s cap through while the store cannot be read', async () => {
    const store = new Shelf(), now = { at: T };
    store.fail = new Error('the bucket cannot be reached');
    const { tally } = await start(store, now, { copy: 'unsure', retryMs: 60_000 });
    const cap = new DayCap({ perDay: 8, counter: tally.counter('critic', DAY), now: () => now.at });
    assert.deepEqual([cap.take(), cap.take(), cap.take()], [true, true, false], 'two of eight, not the whole day');
    tally.close();
  });

  it('lets a quarter of each day\'s allowance through while the store cannot be read, and reads it again', async () => {
    const store = new Shelf(), now = { at: T };
    const before = await start(store, now, { copy: 'before' });
    const was = new RateLimit({ perHour: 50, perDay: 20, tally: before.tally, name: 'tries', now: () => now.at });
    for (let i = 0; i < 6; i++) was.hit(`v${i}`);
    await before.tally.stop();
    store.fail = new Error('the bucket cannot be reached');
    const { tally, logged } = await start(store, now, { copy: 'after', retryMs: 5 });
    assert.equal(tally.sure, false);
    assert.match(logged[0], /^counts: the counts so far could not be read, so each day's allowance lets through a quarter of itself until they are: the bucket cannot be reached/);
    const tries = new RateLimit({ perHour: 50, perDay: 20, tally, name: 'tries', now: () => now.at });
    const searches = new SearchAllowance({ perDay: 100, counter: tally.counter('searches', DAY), now: () => now.at });
    assert.equal(tries.allowance(), Math.ceil(20 * UNSURE_SHARE));
    assert.equal(searches.left(), 25);
    for (let i = 0; i < 5; i++) assert.equal(tries.hit(`w${i}`), null, 'not every reel stopped');
    assert.equal(tries.hit('w5'), dayFullSays(now.at), 'but no more than a quarter');
    store.fail = null;
    await new Promise((ok) => setTimeout(ok, 40));   // read again
    assert.equal(tally.sure, true);
    assert.equal(tries.made(), 11, 'the six before and the five since');
    assert.equal(tries.allowance(), 20);
    tally.close();
  });

  it('starts within a few seconds even when the store never answers', async () => {
    const store = new Shelf(), now = { at: T };
    store.hang = true;
    const began = Date.now(), { tally } = await start(store, now, { readMs: 30, retryMs: 60_000 });
    assert.ok(Date.now() - began < 1000);
    assert.equal(tally.sure, false);
    tally.close();
  });

  it('says once that the counts cannot be written, and writes them when it can', async () => {
    const store = new Shelf(), now = { at: T };
    const { tally, logged } = await start(store, now, { copy: 'one', writeMs: 1, retryMs: 5 });
    store.fail = new Error('full');
    new RateLimit({ perHour: 50, perDay: 30, tally, name: 'tries', now: () => now.at }).hit('one');
    await new Promise((ok) => setTimeout(ok, 30));
    assert.equal(logged.filter((line) => line.startsWith('counts: could not be written')).length, 1);
    store.fail = null;
    await new Promise((ok) => setTimeout(ok, 30));
    assert.ok(logged.includes('counts: written again'));
    assert.equal(Object.values(JSON.parse(store.files.get('counts/one.json')).counts['tries-day']).flat().length, 1);
    tally.close();
  });

  it('forgets what is older than a day, so a file never grows past one', async () => {
    const store = new Shelf(), now = { at: T };
    const { tally } = await start(store, now, { copy: 'one' });
    const tries = new RateLimit({ perHour: 50, perDay: 30, tally, name: 'tries', now: () => now.at });
    tries.hit('one');
    now.at += DAY + 1;
    tries.hit('two');
    await tally.flush();
    const counts = JSON.parse(store.files.get('counts/one.json')).counts;
    assert.equal(Object.values(counts['tries-day']).flat().length, 1);
    assert.equal(Object.values(counts['tries-hour']).flat().length, 1);
    tally.close();
  });
});

describe('counts that outlast the real service', () => {
  /** What is sent nowhere: a port that takes a call and never answers it, as a writer that is still writing. */
  const quiet = createServer(() => {});
  after(() => quiet.close());
  const listening = (server) => new Promise((ok) => { server.listen(0, '127.0.0.1', () => ok(server.address().port)); });

  it('a connection\'s reels for the day, behind the front door, though the service starts again', async () => {
    // launch day F3, 23 Dec 2026: main.mjs made the front door without the tally, so every restart gave a connection its day afresh
    const { folder, store } = await disk(), kept = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(PIXELREEL|ANTHROPIC|NODE_TEST)/.test(name)));
    const claude = await listening(quiet), spare = createServer(), port = await listening(spare);
    await new Promise((ok) => { spare.close(ok); });
    // Cloudflare's yes, said here, so that no test asks it
    const yes = `const real = globalThis.fetch; globalThis.fetch = (url, how) => (String(url).startsWith('https://challenges.cloudflare.com/') ? Promise.resolve(Response.json({ success: true, hostname: 'example.com' })) : real(url, how));`;
    const run = () => new Promise((ok, fail) => {
      const service = spawn(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(yes)}`, 'service/main.mjs'], {
        cwd: new URL('..', import.meta.url),
        env: {
          ...kept, PORT: String(port), PIXELREEL_URL: 'http://localhost:1', PIXELREEL_DATA: folder, PIXELREEL_WARM_VOICE: '0', PIXELREEL_TRY: '1', ANTHROPIC_API_KEY: 'none', ANTHROPIC_BASE_URL: `http://127.0.0.1:${claude}`,
          PIXELREEL_DOOR: '1', PIXELREEL_DOOR_DB: 'memory', PIXELREEL_DOOR_SECRET: 's'.repeat(40), PIXELREEL_TURNSTILE_SITEKEY: TURNSTILE_TEST.passes, PIXELREEL_TURNSTILE_SECRET: TURNSTILE_TEST.secretPasses,
          PIXELREEL_REELS_WITHOUT_ACCOUNT: '5/day', PIXELREEL_REELS_PER_CONNECTION: '2', PIXELREEL_STOP: '50'
        }
      });
      let said = '';
      const hear = (words) => { said += words; if (said.includes('; answering ')) ok(service); };
      service.stdout.on('data', hear);
      service.stderr.on('data', hear);
      service.on('error', fail);
      service.on('exit', () => fail(new Error(said)));
    });
    // each press from another device (no cookie), all on one connection
    const press = async (check = TURNSTILE_TEST.token) => (await fetch(`http://127.0.0.1:${port}/try`, {
      method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://localhost:1', 'x-reel-place': 'gb', 'x-reel-check': check }, body: '{"notes":["Why is the sky blue?"]}'
    })).status;
    const first = await run();
    // a script with no robot check used up everybody's thirty by night while the door was off (launch day F9): behind it, it uses up nothing
    assert.deepEqual([await press(''), await press(''), await press('')], [403, 403, 403]);
    assert.deepEqual([await press(), await press(), await press()], [200, 200, 401], 'two a day from one connection, then asked to sign in');
    // gone without a word once its counts are kept, as a copy that Cloud Run stops: the two reels' are written together, a moment after
    const counted = async () => {
      const files = (await store.list('counts')).filter((key) => key.endsWith('.json')), kept = await Promise.all(files.map(async (file) => JSON.parse(await store.get(file)).counts['tries-day'] ?? {}));
      return kept.flatMap((names) => Object.values(names).flat()).length;
    };
    for (let i = 0; i < 100 && (await counted()) < 2; i++) await new Promise((ok) => { setTimeout(ok, 100); });
    assert.equal(await counted(), 2, 'and the day has counted those two only');
    first.kill('SIGKILL');
    await new Promise((ok) => { first.on('exit', ok); });
    const second = await run();
    assert.equal(await press(), 401, 'and still asked to, once it has started again');
    second.kill('SIGKILL');
  });
});
