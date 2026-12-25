import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { accountIdOf, Accounts, emailOf } from '../service/accounts.mjs';
import { MemoryDb } from '../service/db.mjs';
import { AccountReels } from '../service/mine.mjs';
import { forgetMine, keepAway, MINE, MINE_WITH, openedMine, putAway, readMine, readWith, rememberMine, updateMine, whoseMine } from '../site/js/mine.js';
import { KEPT_BEFORE, STAYED } from '../site/js/stored.js';
import { apart, AT_A_TIME, dueTogether, keepTogether, MOST_GONE, MOST_MADE, newsFor, together } from '../site/js/together.js';

const T0 = Date.UTC(2026, 11, 23, 18);
const id = (n) => String(n).padStart(22, 'a');
const made = (n, more = {}) => ({ id: id(n), title: `Reel ${n}`, name: '', key: `key-${n}`, made: T0 + n, seen: 0, ...more });
const sent = (n, more = {}) => made(n, { key: '', made: 0, seen: T0 + n, ...more });
const none = { reels: [], gone: [] };
const ids = (list) => list.reels.map((reel) => reel.id);

/** A device: what a browser keeps for the site. */
function device() {
  const kept = new Map();
  return { kept, getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key) };
}

/** The service's side of /account/reels for one account, and what was asked of it. */
function service(account = 'sam', db = new MemoryDb()) {
  const reels = new AccountReels({ db }), asked = [];
  const ask = async (path, { method = 'GET', body = null } = {}) => {
    assert.equal(path, '/account/reels');
    asked.push(method === 'GET' ? 'GET' : JSON.parse(body));
    return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(method === 'GET' ? await reels.of(account) : await reels.add(account, JSON.parse(body)))) };
  };
  return { ask, asked, reels, db };
}

describe('a reel that showed who to ring', () => {
  it('goes from the account it was made under, and from every other device, until its maker keeps it', async () => {
    // made on the family's tablet, signed in as Dad: Dad's own phone named it on its first screen (24 Dec 2026)
    const { ask, reels } = service(), tablet = device(), phone = device(), title = 'When someone keeps coming into your room';
    rememberMine(tablet, { id: id(1), title: 'Your reel', key: 'k' }, T0);
    await keepTogether(tablet, { ask, now: () => T0 + 10 });
    await keepTogether(phone, { ask, now: () => T0 + 20 });
    assert.equal(readMine(phone).length, 1, 'there for the second before Claude has said what it is, with no name');
    putAway(tablet, id(1), T0 + 30);
    await keepTogether(tablet, { ask, now: () => T0 + 40 });
    await keepTogether(phone, { ask, now: () => T0 + 50 });
    assert.deepEqual([(await reels.of('sam')).reels, readMine(phone), readMine(tablet)], [[], [], []]);
    // and one the account had before this device was told of it does not come back
    const late = device();
    rememberMine(late, made(2), T0 + 60);
    late.setItem(MINE_WITH, JSON.stringify({ of: (await reels.of('sam')).of, ids: [], gone: [], at: T0 }));
    await reels.add('sam', { reels: [made(2)] });
    putAway(late, id(2), T0 + 70);
    await keepTogether(late, { ask, now: () => T0 + 80 });
    assert.deepEqual([(await reels.of('sam')).reels, readMine(late)], [[], []]);
    // kept, it is on both, and opening its page there does not take it off again
    keepAway(tablet, { id: id(1), title }, T0 + 90);
    await keepTogether(tablet, { ask, now: () => T0 + 100 });
    await keepTogether(phone, { ask, now: () => T0 + 110 });
    assert.deepEqual([readMine(phone).map((reel) => reel.title), putAway(phone, id(1), T0 + 120), readMine(phone).length], [[title], false, 1]);
  });
});

describe('two lists of reels put together', () => {
  it('has every reel of both, newest first, whichever way round they are given', () => {
    const a = { reels: [made(1), made(3)], gone: [] }, b = { reels: [made(2), sent(4)], gone: [] };
    assert.deepEqual(ids(together(a, b)), [id(4), id(3), id(2), id(1)]);
    assert.deepEqual(together(a, b), together(b, a));
    assert.deepEqual(together(together(a, b), b), together(a, b), 'and again changes nothing');
  });

  it('keeps the key that deletes a reel, the latest name it was given, and a title over none yet', () => {
    const phone = made(1, { title: 'Your reel', name: 'Tea', named: T0 + 50 }), laptop = made(1, { title: 'How tea is made', key: '', made: 0, seen: T0 + 99, name: 'Old name', named: T0 + 20 });
    for (const [one] of [together({ reels: [phone], gone: [] }, { reels: [laptop], gone: [] }), together({ reels: [laptop], gone: [] }, { reels: [phone], gone: [] })].map((both) => both.reels)) {
      assert.deepEqual(one, { id: id(1), title: 'How tea is made', name: 'Tea', key: 'key-1', made: T0 + 1, seen: T0 + 99, named: T0 + 50 });
    }
  });

  it('knows on the laptop that its video was sent from the phone, as a line changed there is not in it', () => {
    const [reel] = together({ ...none, reels: [made(1, { filmed: true })] }, { ...none, reels: [made(1, { seen: T0 + 50 })] }).reels;
    assert.equal(reel.filmed, true);
    assert.equal('filmed' in together({ ...none, reels: [made(1)] }, none).reels[0], false);
  });

  it('leaves out a reel taken off on either, unless it was opened again since', () => {
    const list = { reels: [made(1), made(2)], gone: [] };
    assert.deepEqual(together(list, { reels: [], gone: [{ id: id(1), at: T0 + 10 }] }), { reels: [made(2)], gone: [{ id: id(1), at: T0 + 10 }] });
    assert.deepEqual(together({ reels: [made(1, { seen: T0 + 20 })], gone: [] }, { reels: [], gone: [{ id: id(1), at: T0 + 10 }] }), { reels: [made(1, { seen: T0 + 20 })], gone: [] });
  });

  it('keeps no more than an account can hold, the oldest going first, and passes over what is no reel', () => {
    const many = together({ reels: Array.from({ length: MOST_MADE + 5 }, (_, n) => made(n)), gone: Array.from({ length: MOST_GONE + 5 }, (_, n) => ({ id: id(5000 + n), at: T0 + n })) }, none);
    assert.equal(many.reels.length, MOST_MADE);
    assert.equal(many.reels.at(-1).id, id(5));
    assert.equal(many.gone.length, MOST_GONE);
    assert.equal(many.gone[0].at, T0 + MOST_GONE + 4);
    assert.deepEqual(together({ reels: [null, { id: 'x' }, made(1)], gone: [null, { id: 'x', at: 1 }] }, none), { reels: [made(1)], gone: [] });
    const longest = Array.from({ length: MOST_MADE }, (_, n) => made(n, { title: 't'.repeat(120), name: 'n'.repeat(80), key: 'k'.repeat(64), named: T0, seen: T0 }));
    assert.ok(JSON.stringify(longest).length < 900_000, 'inside the million bytes a doc may be');
  });

  it('says what the other list has not, or knows less of', () => {
    const theirs = { reels: [made(1), made(2)], gone: [] }, both = together(theirs, { reels: [made(2, { seen: T0 + 9 }), made(3)], gone: [{ id: id(1), at: T0 + 5 }] });
    assert.deepEqual(newsFor(theirs, both), { reels: [made(2, { seen: T0 + 9 }), made(3)], gone: [{ id: id(1), at: T0 + 5 }] });
    assert.deepEqual(newsFor(both, both), none);
  });
});

describe('an account\'s reels on every device', () => {
  it('brings what was made on one device to the next one signed in on, with its key', async () => {
    const { ask, asked } = service(), phone = device(), laptop = device();
    rememberMine(phone, { id: id(1), title: 'Why the sky is blue', key: 'secret' }, T0);
    assert.equal(await keepTogether(phone, { ask, now: () => T0 + 1 }), false, 'nothing changed on the phone');
    assert.deepEqual(asked[1], { reels: readMine(phone), gone: [] });
    assert.equal(await keepTogether(laptop, { ask, now: () => T0 + 2 }), true);
    assert.deepEqual(readMine(laptop), readMine(phone));
    assert.equal(asked.length, 3, 'the laptop had nothing to tell');
  });

  it('leaves off a reel taken off here while the account was being told of it', async () => {
    const { ask } = service(), phone = device();
    rememberMine(phone, { id: id(1), title: 'Reel 1', key: 'k' }, T0);
    await keepTogether(phone, { ask, now: () => T0 + 1 });
    rememberMine(phone, { id: id(2), title: 'Reel 2', key: 'k' }, T0 + 5);
    // told of it, and it is taken off here before the answer comes
    const cut = async (path, init) => { const answer = await ask(path, init); if (init?.method === 'POST') { await answer.json(); forgetMine(phone, id(2), T0 + 6); throw new TypeError('the page was closed'); } return answer; };
    await assert.rejects(keepTogether(phone, { ask: cut, now: () => T0 + 6 }));
    await keepTogether(phone, { ask, now: () => T0 + 7 });
    assert.deepEqual(readMine(phone).map((reel) => reel.id), [id(1)]);
  });

  it('takes a reel deleted, or taken off, on one off the others, and carries a new name', async () => {
    const { ask } = service(), phone = device(), laptop = device();
    for (const n of [1, 2]) rememberMine(phone, { id: id(n), title: `Reel ${n}`, key: 'k' }, T0 + n);
    await keepTogether(phone, { ask, now: () => T0 + 10 });
    await keepTogether(laptop, { ask, now: () => T0 + 11 });
    forgetMine(laptop, id(1), T0 + 20);
    updateMine(laptop, id(2), { name: 'Tea' }, T0 + 21);
    assert.deepEqual(readWith(laptop).gone, [{ id: id(1), at: T0 + 20 }]);
    assert.ok(dueTogether(laptop, T0 + 22), 'at once, not in a minute');
    await keepTogether(laptop, { ask, now: () => T0 + 22 });
    assert.deepEqual(readWith(laptop).gone, [], 'told, so no longer kept');
    const gone = [], goes = (one) => gone.push(one);
    assert.equal(await keepTogether(phone, { ask, now: () => T0 + 23, goes }), true);
    assert.deepEqual(readMine(phone).map(({ id: one, name }) => [one, name]), [[id(2), 'Tea']]);
    assert.deepEqual(gone, [id(1)], 'and any copy of it kept there to play with no internet goes with it');
    await keepTogether(phone, { ask, now: () => T0 + 24, goes });
    assert.equal(gone.length, 1, 'once');
  });

  it('asks again only when something changed here, or after a minute', async () => {
    const { ask } = service(), phone = device();
    assert.ok(dueTogether(phone, T0), 'never asked');
    rememberMine(phone, { id: id(1), title: 'Tea', key: 'k' }, T0);
    await keepTogether(phone, { ask, now: () => T0 + 5 });
    assert.equal(dueTogether(phone, T0 + 6), false);
    openedMine(phone, { id: id(1) }, T0 + 7);
    assert.ok(dueTogether(phone, T0 + 8), 'opened since');
    await keepTogether(phone, { ask, now: () => T0 + 9 });
    assert.equal(dueTogether(phone, T0 + 10), false);
    assert.ok(dueTogether(phone, T0 + 9 + 60_000));
  });

  // his daughter signed in over him within a minute of his last page, and his words were there two pages on (24 Dec 2026)
  it('is asked for at once, however lately it was, as a page learns that somebody else has signed in', async () => {
    const phone = device();
    const answers = (of) => async () => Response.json({ of, reels: [], gone: [] });
    await keepTogether(phone, { ask: answers('dad'), now: () => T0 });
    assert.deepEqual([dueTogether(phone, T0 + 1000), dueTogether(phone, T0 + 1000, 'dad')], [false, false], 'nothing new, so nothing asked');
    assert.equal(dueTogether(phone, T0 + 1000, 'ella'), true);
  });

  it('sends a long list a part at a time, and loses nothing made while it asks', async () => {
    const { ask, asked, reels } = service(), phone = device();
    for (let n = 0; n < AT_A_TIME * 2 + 1; n++) rememberMine(phone, { id: id(n), title: `Reel ${n}`, key: 'k' }, T0 + n);
    const meanwhile = async (...given) => {
      if (asked.length === 1) rememberMine(phone, { id: id(999), title: 'Made just now', key: 'k' }, T0 + 9999);
      return ask(...given);
    };
    await keepTogether(phone, { ask: meanwhile, now: () => T0 + 5000 });
    assert.deepEqual(asked.slice(1).map((body) => body.reels.length), [AT_A_TIME, AT_A_TIME, 1]);
    assert.equal(readMine(phone)[0].id, id(999), 'still on the list');
    assert.ok(dueTogether(phone, T0 + 5001), 'and told next time');
    await keepTogether(phone, { ask, now: () => T0 + 10_000 });
    assert.equal((await reels.of('sam')).reels.length, AT_A_TIME * 2 + 2);
  });

  it('changes nothing where the service cannot be asked, or somebody is signed out', async () => {
    const phone = device();
    rememberMine(phone, { id: id(1), title: 'Tea', key: 'k' }, T0);
    const before = new Map(phone.kept);
    await assert.rejects(keepTogether(phone, { ask: async () => ({ ok: false, status: 401 }) }));
    await assert.rejects(keepTogether(phone, { ask: async () => { throw new TypeError('no signal'); } }));
    assert.deepEqual(phone.kept, before);
  });

  it('takes an account\'s reels off the device as it signs out, and any the account has not got stay', async () => {
    const { ask } = service(), library = device();
    rememberMine(library, { id: id(1), title: 'Tea', key: 'k' }, T0);
    await keepTogether(library, { ask, now: () => T0 + 5 });
    rememberMine(library, { id: id(2), title: 'Not told yet', key: 'k' }, T0 + 6);
    assert.deepEqual(apart(library), [id(1)]);
    assert.deepEqual(readMine(library).map((reel) => reel.id), [id(2)]);
    assert.equal(library.getItem(MINE_WITH), null);
    await keepTogether(library, { ask, now: () => T0 + 7 });
    assert.deepEqual(readMine(library).map((reel) => reel.id), [id(2), id(1)], 'and signing in brings them back');
  });

  // 24 Dec 2026: a film saved on a phone for a flight was gone once its owner had signed out of a library's computer
  it('leaves what is saved on a phone on its list as it is signed out from somewhere else, and only for the same account', async () => {
    const db = new MemoryDb(), sam = service('sam', db), alex = service('alex', db);
    const signedOut = async () => {
      const phone = device();
      rememberMine(phone, { id: id(1), title: 'For the flight', key: 'k' }, T0);
      rememberMine(phone, { id: id(2), title: 'Tea', key: 'k' }, T0);
      await keepTogether(phone, { ask: sam.ask, now: () => T0 + 5 });
      assert.deepEqual(apart(phone, { stay: [id(1), id(3)] }), [id(2)]);
      assert.deepEqual(readMine(phone).map((reel) => [reel.id, reel.key]), [[id(1), '']], 'to play, and not to delete');
      openedMine(phone, { id: id(4), title: 'From a friend' }, T0 + 6);
      assert.deepEqual(readMine(phone).map(whoseMine), ['Sent to you', 'Made by you']);
      forgetMine(phone, id(4), T0 + 6);
      assert.equal(phone.getItem(MINE_WITH), null);
      return phone;
    };
    const back = await signedOut(), lent = await signedOut(), gone = [];
    await keepTogether(back, { ask: sam.ask, now: () => T0 + 7, goes: (one) => gone.push(one) });
    assert.deepEqual([readMine(back).map((reel) => reel.key), back.getItem(STAYED), gone], [['k', 'k'], null, []], 'in again, all of it is back');
    await keepTogether(lent, { ask: alex.ask, now: () => T0 + 7, goes: (one) => gone.push(one) });
    assert.deepEqual([readMine(lent), lent.getItem(STAYED), gone], [[], null, [id(1)]], 'and lent to Alex, nothing of Sam\'s is, nor any copy');
    assert.deepEqual((await alex.reels.of('alex')).reels, []);
  });

  it('never gives one account\'s reels to the next one signed in on the same device', async () => {
    const db = new MemoryDb(), sam = service('sam', db), alex = service('alex', db), shared = device();
    rememberMine(shared, { id: id(1), title: "Sam's", key: 'k' }, T0);
    await keepTogether(shared, { ask: sam.ask, now: () => T0 + 1 });
    // Sam's sign-in ran out, with no press of Sign out. One was opened since, by nobody's account, so it is whoever comes next's
    rememberMine(shared, { id: id(2), title: 'Tea', key: 'k' }, T0 + 1);
    const gone = [];
    await keepTogether(shared, { ask: alex.ask, now: () => T0 + 2, goes: (one) => gone.push(one) });
    assert.deepEqual(gone, [id(1)], 'and any copy of Sam\'s kept to play with no internet goes too');
    assert.deepEqual(readMine(shared).map((reel) => reel.id), [id(2)]);
    assert.deepEqual((await alex.reels.of('alex')).reels.map((reel) => reel.id), [id(2)]);
    assert.notEqual((await alex.reels.of('alex')).of, (await sam.reels.of('sam')).of);
    assert.doesNotMatch((await sam.reels.of('sam')).of, /sam/, 'a mark, never who it is');
    assert.equal((await sam.reels.of('sam')).reels.length, 1);
  });

  it('leaves the list on the device as an account closes, and forgets the account\'s own', async () => {
    const { ask, reels, db } = service(), phone = device();
    rememberMine(phone, { id: id(1), title: 'Tea', key: 'k' }, T0);
    await keepTogether(phone, { ask, now: () => T0 + 1 });
    phone.setItem(KEPT_BEFORE, '{}');
    assert.deepEqual(apart(phone, { closed: true }), []);
    assert.equal(phone.getItem(KEPT_BEFORE), null);
    await reels.forget('sam');
    assert.equal(readMine(phone).length, 1);
    assert.equal(phone.getItem(MINE_WITH), null);
    assert.equal(db.docs.size, 0);
  });

  it('keeps nothing new on the device of somebody without an account', () => {
    const phone = device();
    rememberMine(phone, { id: id(1), title: 'Tea', key: 'k' }, T0);
    updateMine(phone, id(1), { name: 'Tea' }, T0 + 1);
    forgetMine(phone, id(1), T0 + 2);
    assert.deepEqual([...phone.kept.keys()], [MINE]);
  });

  it('goes with an account into the one its owner proves they have, and nothing of it stays behind', async () => {
    const db = new MemoryDb(), reels = new AccountReels({ db }), accounts = new Accounts({ db, lists: reels, now: () => T0 });
    const theirs = await accounts.signIn(emailOf('sam@example.org'), 'email');
    await reels.add(theirs.id, { reels: [made(1)], gone: [] });
    const { account } = await accounts.signInBy({ company: 'facebook', sub: '42', email: 'sam.other@example.org', checked: false });
    await reels.add(account.id, { reels: [made(2)], gone: [] });
    const phone = device(), ask = (id) => async (_path, { body = null } = {}) => ({ ok: true, json: async () => JSON.parse(JSON.stringify(body ? await reels.add(id, JSON.parse(body)) : await reels.of(id))) });
    await keepTogether(phone, { ask: ask(account.id), now: () => T0 + 50 });
    assert.equal((await accounts.prove(account.id, emailOf('sam@example.org'), 'facebook')).id, accountIdOf(emailOf('sam@example.org').key));
    assert.deepEqual(ids(await reels.of(theirs.id)), [id(2), id(1)]);
    assert.equal(await db.get(`reels/${account.id}`), null);
    await keepTogether(phone, { ask: ask(theirs.id), now: () => T0 + 60 });
    assert.deepEqual(readMine(phone).map(({ id: one, key }) => [one, key]), [[id(2), 'key-2'], [id(1), 'key-1']], 'and the phone has both, each with its key');
  });

  it('takes in the reels of a class of thirty at one moment, in two copies of the service', async () => {
    const db = new MemoryDb(), on = () => new Promise((done) => { setTimeout(done, 1 + Math.random() * 2); }), all = [1, 2].map(() => new AccountReels({ db }));
    for (const name of ['get', 'create', 'put']) { const does = db[name].bind(db); db[name] = async (...given) => { await on(); const said = await does(...given); await on(); return said; }; }
    await Promise.all(Array.from({ length: 30 }, (_, i) => all[i % 2].add('sam', { reels: [made(i + 1)], gone: [] })));
    assert.equal((await all[0].of('sam')).reels.length, 30);
  });

  it('puts two devices\' word together when both write at once', async () => {
    const db = new MemoryDb(), reels = new AccountReels({ db }), another = new AccountReels({ db });   // another copy of the service
    await reels.add('sam', { reels: [made(1)], gone: [] });
    const put = db.put.bind(db);
    let once = true;
    db.put = async (...given) => { if (once) { once = false; await another.add('sam', { reels: [made(2)], gone: [] }); } return put(...given); };
    assert.deepEqual(ids(await reels.add('sam', { reels: [made(3)], gone: [] })), [id(3), id(2), id(1)]);
  });
});
