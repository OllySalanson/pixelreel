import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { readFileSync } from 'node:fs';
import { fakeContext } from './fake-canvas.js';
import { watching } from './watched.js';
import { together } from '../site/js/together.js';
import { askPlay, AWAY, awayMine, DUE_MS, DUE_SAYS, dueOf, calledMine, keepAway, madeHere, newName, DELETED_SAYS, deleteMine, dropGone, HOME_MOST, forgetMine, freshTitles, keyHeaders, learnNames, MINE, MOST, nameWithSign, openedMine, putAway, readAway, readMine, rememberMine, startAway, startMine, startMineHere, takeKey, unreached, updateMine, WRITING_TITLE, FIND_FROM, findsReel, foundWords, findRank, SHELF, SHELF_ALL, SHELF_WIDE, tinsOf, whenWords, MADE_ASKS, MADE_MS } from '../site/js/mine.js';

/** Stands in for the browser's localStorage. */
const fakeStorage = (kept = {}) => ({
  kept,
  getItem: (key) => kept[key] ?? null,
  setItem: (key, value) => { kept[key] = String(value); }
});
const id = (n) => `reel${String(n).padStart(18, '0')}`;
const NOW = Date.parse('2026-11-22T12:00:00Z');

describe('your reels, kept on this device', () => {
  it('lists the reels opened here too, with no key, and puts the one opened last at the top', () => {
    const storage = fakeStorage();
    rememberMine(storage, { id: id(1), title: 'Mine', key: 'key-one' }, NOW);
    rememberMine(storage, { id: id(2), title: 'Mine too', key: 'key-two' }, NOW + 1000);
    // one someone was sent: on the list, at the top, with no key, so it can be taken off but not deleted
    let reels = openedMine(storage, { id: id(3), title: 'Sent to me' }, NOW + 2000);
    assert.deepEqual(reels.map((reel) => [reel.id, reel.key]), [[id(3), ''], [id(2), 'key-two'], [id(1), 'key-one']]);
    // opening one made here brings it to the top, and keeps its key and its name
    updateMine(storage, id(1), { name: 'Gas bill' }, NOW + 2500);
    reels = openedMine(storage, { id: id(1), title: 'Mine' }, NOW + 3000);
    assert.deepEqual(reels.map((reel) => reel.id), [id(1), id(3), id(2)]);
    assert.deepEqual([reels[0].key, reels[0].name, reels[0].made, reels[0].seen], ['key-one', 'Gas bill', NOW, NOW + 3000]);
    assert.deepEqual(openedMine(storage, { id: 'nonsense' }, NOW + 4000).length, 3, 'and nothing that is not a reel');
  });

  it('lists the reels made here, newest first, each with the key that deletes it', () => {
    const storage = fakeStorage();
    assert.deepEqual(readMine(storage, NOW), []);
    rememberMine(storage, { id: id(1), watch: `/r/${id(1)}`, title: 'Your reel', key: 'key-one' }, NOW);
    const reels = rememberMine(storage, { id: id(2), title: '  Tea,\n properly ', key: 'key-two' }, NOW + 1000);
    assert.deepEqual(reels, [
      { id: id(2), title: 'Tea, properly', name: '', key: 'key-two', made: NOW + 1000, seen: 0 },
      { id: id(1), title: 'Your reel', name: '', key: 'key-one', made: NOW, seen: 0 }
    ]);
    assert.deepEqual(readMine(storage, NOW + 2000), reels, 'and it is there the next time the page is opened');
    assert.equal(rememberMine(storage, { id: id(1), title: 'Again', key: 'key-one' }, NOW + 3000)[0].id, id(1), 'one remembered twice is listed once, at the top');
    assert.equal(readMine(storage, NOW + 4000).length, 2);
    assert.deepEqual(rememberMine(storage, { id: 'not an id', title: 'x' }, NOW).map((reel) => reel.id), [id(1), id(2)], 'what is not a reel is not listed');
  });

  it('has no reel that showed who to ring, by its name or without, until whoever made it asks to keep it; and they may still delete it', async () => {
    // a child asked about their uncle on the family's tablet: whoever opened Pixel Reel there next saw "When someone keeps coming into your room" (24 Dec 2026)
    const storage = fakeStorage(), title = 'When someone keeps coming into your room', kept = () => JSON.stringify(storage.kept);
    rememberMine(storage, { id: id(1), title, key: 'key-one' }, NOW);
    rememberMine(storage, { id: id(2), title: 'Tea', key: 'key-two' }, NOW);
    assert.equal(putAway(storage, id(1), NOW), true);
    assert.deepEqual(readMine(storage).map((reel) => reel.id), [id(2)]);
    assert.ok(!kept().includes('room'), 'its name is nowhere on the device');
    assert.deepEqual(JSON.parse(storage.kept[AWAY]), [{ id: id(1), key: 'key-one', made: NOW }]);
    assert.deepEqual([keyHeaders(id(1), storage), madeHere(storage, id(1)).key, madeHere(storage, id(3))], [{ 'x-reel-key': 'key-one' }, 'key-one', null], 'its own page knows whose it is');
    // one whose words plainly say so is never on the list, not for a moment, and one somebody was sent goes too, with no key to keep
    awayMine(storage, { id: id(4), title: 'Your reel', key: 'key-four' }, NOW);
    openedMine(storage, { id: id(5), title: 'Sent to me' }, NOW);
    assert.equal(putAway(storage, id(5), NOW), true);
    assert.deepEqual([readMine(storage).length, madeHere(storage, id(4)).key, madeHere(storage, id(5))], [1, 'key-four', null]);
    // Keep it: on the list, by its name, and it stays there when its page is opened again
    assert.equal(keepAway(storage, { id: id(1), title }, NOW + 5), true);
    assert.deepEqual(readMine(storage).map(calledMine), [title, 'Tea']);
    assert.equal(putAway(storage, id(1), NOW + 6), false);
    assert.equal(readMine(storage).length, 2);
    assert.equal(keepAway(storage, { id: id(3), title: 'Not made here' }, NOW), false);
    // deleted, it is nowhere
    assert.equal(await deleteMine(storage, madeHere(storage, id(4)), { ask: async () => ({ status: 200 }) }), 'deleted');
    assert.equal(madeHere(storage, id(4)), null);
    assert.deepEqual(JSON.parse(storage.kept[AWAY]), []);
  });

  it('learns, while the page is open, the names of those made while Claude was down', async () => {
    const storage = fakeStorage(), was = globalThis.fetch, asked = [];
    rememberMine(storage, { id: id(1), title: 'Your reel', key: 'k1' });
    rememberMine(storage, { id: id(2), title: 'Your reel', key: 'k2' });
    // the service has Claude asked as it is asked itself, so the next answer has the name (judgeLate in service/reels.mjs)
    const said = { [id(1)]: [{ state: 'ready', title: 'Trams', unsaid: true }, { state: 'ready', title: 'Trams', moment: 'ordinary' }], [id(2)]: [{ state: 'ready', title: 'Tea', moment: 'ordinary' }] };
    globalThis.fetch = async (url) => { const one = url.split('/')[2]; asked.push(one); const all = said[one]; return { ok: true, status: 200, json: async () => (all.length > 1 ? all.shift() : all[0]) }; };
    let draws = 0;
    try {
      const plays = new Map();
      await learnNames(storage, plays, () => { draws++; }, [20, 20]);
      assert.deepEqual([readMine(storage).map(calledMine).sort(), draws], [['Tea', 'Your reel'], 1]);
      await new Promise((done) => { setTimeout(done, 120); });
      assert.deepEqual([readMine(storage).map(calledMine).sort(), draws, asked.length], [['Tea', 'Trams'], 2, 3], 'and asks no more once each has its own');
    } finally { globalThis.fetch = was; }
  });

  it('leaves no number of a deleted one on the device, where each is counted once', async () => {
    const { firstTime, forgetCounted } = await import('../site/js/count.js'), was = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'), storage = fakeStorage();
    Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });
    try {
      assert.deepEqual([firstTime(id(1)), firstTime(id(2)), firstTime(id(1))], [true, true, false]);
      forgetCounted(id(1));
      assert.deepEqual(JSON.parse(storage.kept['pixelreel-counted']), [id(2)]);
    } finally { if (was) Object.defineProperty(globalThis, 'localStorage', was); else delete globalThis.localStorage; }
  });

  it('deletes one on no list from its own page, once whoever made it says yes, and never by two quick taps', async () => {
    // the only Delete was on its card in Your reels, so whoever was frightened had to keep it there to be rid of it (24 Dec 2026)
    const storage = fakeStorage(), done = [], key = (words) => ({ textContent: words, hidden: false, disabled: false, addEventListener(_, heard) { this.press = heard; } });
    rememberMine(storage, { id: id(1), title: 'What to do if your dad hits you', key: 'key-one' }, NOW);
    putAway(storage, id(1), NOW);
    const says = { textContent: 'This reel is not put in Your reels, where others may see it.' }, keep = key('Keep it'), remove = key('Delete it');
    let status = 500;
    startAway({ querySelector: () => says, querySelectorAll: () => [keep, remove] }, {
      storage, reel: madeHere(storage, id(1)), kept: () => done.push('kept') > 0, gone: () => done.push('gone'), leave: () => done.push('left'),
      ask: async (url, { method, headers }) => { done.push(`${method} ${url} ${headers['x-reel-key']}`); if (status === 0) throw new Error('offline'); return { status }; }
    });
    const now = () => [says.textContent, keep.hidden ? null : keep.textContent, remove.hidden ? null : remove.textContent];
    remove.press();
    assert.deepEqual(now(), ['Delete it for good?', 'Yes, delete it', 'No']);
    remove.press();   // a second quick tap, in the same place, is No
    assert.deepEqual([now(), done], [['This reel is not put in Your reels, where others may see it.', 'Keep it', 'Delete it'], []]);
    // it says so where it could not be, keeps its key, and may be asked again
    for (const [came, words] of [[500, 'That did not work. It is still here. Try again in a minute.'], [0, /^It is still here\. \S/]]) {
      status = came;
      remove.press();
      await keep.press();
      if (words instanceof RegExp) assert.match(says.textContent, words); else assert.equal(says.textContent, words);
      assert.deepEqual([now().slice(1), keep.disabled, madeHere(storage, id(1)).key], [['Keep it', 'Delete it'], false, 'key-one']);
    }
    status = 200;
    done.length = 0;
    remove.press();
    await keep.press();
    assert.deepEqual([now(), done], [[DELETED_SAYS, null, null], [`DELETE /r/${id(1)} key-one`, 'gone', 'left']]);
    assert.deepEqual([madeHere(storage, id(1)), readMine(storage), JSON.parse(storage.kept[AWAY])], [null, [], []]);
    // and Keep it is as it was
    const other = key('Keep it'), away = key('Delete it');
    startAway({ querySelector: () => says, querySelectorAll: () => [other, away] }, { storage, reel: {}, kept: () => done.push('kept') > 0, gone() {}, leave() {} });
    await other.press();
    assert.deepEqual([says.textContent, other.hidden, away.hidden, done.at(-1)], ['It is in Your reels now.', true, true, 'kept']);
  });

  it('never learns the name of one whose page was closed before Claude said it was somebody\'s own trouble', async () => {
    const storage = fakeStorage(), asked = [];
    rememberMine(storage, { id: id(1), title: 'Your reel', key: 'k' }, NOW);
    rememberMine(storage, { id: id(2), title: 'Your reel', key: 'k2' }, NOW);
    const get = async (url, { headers }) => { asked.push(headers['x-reel-key']); return { ok: true, json: async () => (url.includes(id(1)) ? { title: 'The scan room', moment: 'baby' } : { title: 'Tea', moment: 'everyday' }) }; };
    assert.equal(await freshTitles(storage, { get, now: NOW + 20 }), true);
    assert.deepEqual([readMine(storage).map(calledMine), asked.sort(), madeHere(storage, id(1)).key], [['Tea'], ['k', 'k2'], 'k']);
  });

  it('puts back one that was taken off and is ordinary after all, by its name, as a list is drawn; and no other', async () => {
    // a photo of a gas bill was a `worry`, and its reel was off every list for good, with its maker told nothing (24 Dec 2026)
    const storage = fakeStorage(), says = { [id(1)]: { title: 'Your gas bill', moment: 'everyday', given: 'picture', listed: true }, [id(2)]: { title: 'The scan room', moment: 'baby' }, [id(3)]: { title: 'A letter', given: 'picture', unsaid: true } };
    for (const n of [1, 2, 3]) rememberMine(storage, { id: id(n), title: says[id(n)].title, key: `k${n}` }, NOW + n);
    for (const n of [1, 2, 3]) putAway(storage, id(n), NOW + 5);
    assert.deepEqual(readMine(storage), []);
    const get = async (url, { headers }) => ({ ok: headers['x-reel-key'].startsWith('k'), json: async () => says[url.split('/')[2]] });
    assert.equal(await freshTitles(storage, { get, now: NOW + 20 }), true);
    assert.deepEqual(readMine(storage).map((reel) => [reel.id, calledMine(reel), reel.key, reel.made, reel.kept]), [[id(1), 'Your gas bill', 'k1', NOW + 1, undefined]]);
    assert.deepEqual(JSON.parse(storage.kept[AWAY]).map((reel) => reel.id).sort(), [id(2), id(3)]);
    // and with an account too, which had been told that it was taken off
    const list = together({ reels: [], gone: [{ id: id(1), at: NOW + 5 }] }, { reels: readMine(storage), gone: [] });
    assert.deepEqual([list.reels.map((reel) => reel.id), list.gone], [[id(1)], []]);
    assert.equal(await freshTitles(storage, { get: async () => { throw new Error('no internet'); }, now: NOW + 30 }), false);
  });

  it('lists one nobody has said anything of yet with no name, asked with its key, and names it, or puts it away, once somebody has', async () => {
    // "why do some people walk about at night": no rule knows it, and its tab was shut half a second after it opened. Your reels asked for its
    // name without the key, so it was told nothing else, and said "When someone keeps coming into your room" (24 Dec 2026)
    const device = fakeStorage(), says = { [id(1)]: null, [id(2)]: null, [id(3)]: null }, titles = { [id(1)]: 'When someone keeps coming into your room', [id(2)]: 'Why a bike squeaks', [id(3)]: 'Tea' };
    const had = Object.getOwnPropertyDescriptor(globalThis, 'localStorage'), was = globalThis.fetch;
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: device });
    globalThis.fetch = async (url, { headers = {} } = {}) => {   // as the service answers: only its maker is told
      const one = url.split('/')[2], mine = headers['x-reel-key'] === `key-${one}`;
      return { ok: true, json: async () => ({ state: 'ready', title: titles[one], ...(!mine ? {} : says[one] ? { moment: says[one] } : { unsaid: true }) }) };
    };
    try {
      for (const n of [1, 2, 3]) rememberMine(device, { id: id(n), title: 'Your reel', key: `key-${id(n)}` }, NOW + n);
      const look = () => { const plays = new Map(); return freshTitles(device, { get: (url) => askPlay(plays, url.split('/')[2]).then((play) => ({ ok: true, json: async () => play })), now: NOW + 10 }); };
      assert.equal(await look(), false);
      assert.deepEqual(readMine(device).map(calledMine), ['Your reel', 'Your reel', 'Your reel'], 'the answer is late: none is named, and none is lost');
      Object.assign(says, { [id(1)]: 'child', [id(2)]: 'everyday' });
      assert.equal(await look(), true);
      assert.deepEqual(readMine(device).map(calledMine), ['Your reel', 'Why a bike squeaks'], 'and the third, which nobody could ever say, is still there to be watched');
      assert.ok(!Object.values(device.kept).join().includes('your room'));
    } finally {
      globalThis.fetch = was;
      if (had) Object.defineProperty(globalThis, 'localStorage', had); else delete globalThis.localStorage;
    }
  });

  it('learns a reel\'s name once it is written, and keeps the name its maker gives it', () => {
    const storage = fakeStorage();
    rememberMine(storage, { id: id(1), title: 'Your reel', key: 'k' }, NOW);
    updateMine(storage, id(1), { title: 'How a mortgage works' }, NOW);
    assert.equal(calledMine(readMine(storage, NOW)[0]), 'How a mortgage works');
    updateMine(storage, id(1), { name: '  The  mortgage one ' }, NOW);
    updateMine(storage, id(1), { title: 'How a mortgage works, simply' }, NOW);
    const [reel] = readMine(storage, NOW);
    assert.deepEqual([reel.title, reel.name, calledMine(reel), reel.key], ['How a mortgage works, simply', 'The mortgage one', 'The mortgage one', 'k']);
    assert.equal(calledMine(updateMine(storage, id(1), { name: '   ' }, NOW)[0]), 'How a mortgage works, simply', 'a name rubbed out gives it back its own');
    // nothing is written when nothing has changed, and a reel that is someone else's is never added
    const before = storage.kept[MINE];
    let writes = 0;
    const counting = { ...storage, setItem: (key, value) => { writes++; storage.setItem(key, value); } };
    updateMine(counting, id(1), { title: 'How a mortgage works, simply' }, NOW);
    updateMine(counting, id(9), { title: 'Not mine' }, NOW);
    assert.equal(writes, 0);
    assert.equal(storage.kept[MINE], before);
  });

  it('keeps a reel however old, even one listed when reels went after 30 days, and lets go of one that is forgotten', () => {
    const storage = fakeStorage({ [MINE]: JSON.stringify([{ id: id(1), title: 'Old', key: 'k', made: NOW, expires: '2026-11-23T00:00:00.000Z' }]) });
    rememberMine(storage, { id: id(2), title: 'New', key: 'k' }, NOW + 1);
    assert.deepEqual(readMine(storage, Date.parse('2027-11-24T00:00:00Z')).map((reel) => reel.title), ['New', 'Old']);
    assert.equal(readMine(storage)[1].expires, undefined, 'the day it was to go is forgotten');
    assert.deepEqual(forgetMine(storage, id(2), NOW).map((reel) => reel.title), ['Old']);
    assert.deepEqual(forgetMine(storage, id(7), NOW).map((reel) => reel.title), ['Old']);
  });

  it('lists every reel somebody made, however many, each with the key that is the only way to delete it', () => {
    // free to paying F4, 23 Dec 2026: the thirty-first reel made pushed the first off the list with no word said, and its key
    // with it, so whoever made it could never find it again nor take it down
    const storage = fakeStorage();
    openedMine(storage, { id: id(5), title: 'Sent to me' }, NOW);
    for (let n = 10; n <= 110; n++) rememberMine(storage, { id: id(n), title: `Reel ${n}`, key: `k${n}` }, NOW + n);
    const reels = readMine(storage, NOW + 200);
    assert.deepEqual(reels.slice(0, 101).map((reel) => [reel.title, reel.key]), Array.from({ length: 101 }, (_, n) => [`Reel ${110 - n}`, `k${110 - n}`]));
    assert.deepEqual(reels.slice(101).map((reel) => reel.title), ['Sent to me'], 'and a reel somebody sent them is not pushed off by their own');
  });

  it('lets the oldest reels someone was sent drop off, but never one they made', () => {
    const storage = fakeStorage();
    rememberMine(storage, { id: id(1), title: 'My gas bill', key: 'mine' }, NOW);
    for (let n = 10; n < 10 + MOST + 5; n++) openedMine(storage, { id: id(n), title: `Sent ${n}` }, NOW + n);
    const reels = readMine(storage, NOW + 100);
    assert.equal(reels.length, MOST + 1);
    assert.deepEqual(reels.at(-1), { ...reels.at(-1), title: 'My gas bill', key: 'mine' }, 'still listed, last, with its key');
    assert.equal(reels[0].title, `Sent ${10 + MOST + 4}`);
    assert.ok(!reels.some((reel) => reel.title === 'Sent 10'), 'the oldest reel it was sent has gone');
  });

  it('never drops one they were sent and saved, however many they open after it', () => {
    // sent a lesson, she pressed Save to Your reels; thirty more opened later, it was on Your reels no longer, and nothing had said so (24 Dec 2026)
    const storage = fakeStorage();
    openedMine(storage, { id: id(1), title: 'The lesson' }, NOW);
    updateMine(storage, id(1), { saved: true }, NOW);
    for (let n = 10; n < 10 + MOST + 5; n++) openedMine(storage, { id: id(n), title: `Sent ${n}` }, NOW + n);
    const reels = readMine(storage, NOW + 100);
    assert.deepEqual([reels.length, reels.at(-1).title], [MOST + 1, 'The lesson'], 'and it takes nobody else\'s place');
    updateMine(storage, id(1), { saved: false }, NOW + 200);
    assert.ok(!readMine(storage, NOW + 201).some((reel) => reel.title === 'The lesson'), 'taken off this device, it is as any other they were sent');
  });

  it('makes do with a browser that keeps nothing, or keeps nonsense', () => {
    const nowhere = { getItem: () => null, setItem: () => { throw new Error('no room'); } };
    assert.deepEqual(rememberMine(nowhere, { id: id(1), title: 'Tea', key: 'k' }, NOW).map((reel) => reel.title), ['Tea'], 'the reel is made all the same');
    assert.deepEqual(readMine(nowhere, NOW), []);
    for (const nonsense of ['{oops', '"words"', '{"a":1}', '[null, 7, {"id":"short"}, {"id":7}]']) assert.deepEqual(readMine(fakeStorage({ [MINE]: nonsense }), NOW), []);
    const odd = readMine(fakeStorage({ [MINE]: JSON.stringify([{ id: id(1), title: 7, name: ['x'], key: 9, made: 'then', expires: 'never' }]) }), NOW);
    assert.deepEqual(odd, [{ id: id(1), title: 'A pixel reel', name: '', key: '', made: 0, seen: 0 }]);
  });

  it('deletes a reel for good with its key, and only then takes it off the list', async () => {
    const storage = fakeStorage(), asked = [];
    rememberMine(storage, { id: id(1), title: 'Tea', key: 'key-one' }, Date.now());
    const [reel] = readMine(storage);
    const answering = (status) => async (address, options) => { asked.push([address, options]); return { status }; };
    assert.equal(await deleteMine(storage, reel, { ask: answering(403) }), 'failed');
    assert.equal(await deleteMine(storage, reel, { ask: async () => { throw new TypeError('offline'); } }), 'unreached');
    assert.equal(readMine(storage).length, 1, 'it is still there, so it is still listed');
    assert.equal(await deleteMine(storage, reel, { ask: answering(200) }), 'deleted');
    const [at, { signal, ...how }] = asked.at(-1);
    assert.deepEqual([at, how, signal.aborted], [`/r/${id(1)}`, { method: 'DELETE', headers: { 'x-reel-key': 'key-one' } }, false], 'and only so long (ANSWER_MS)');
    assert.deepEqual(readMine(storage), []);
    rememberMine(storage, { id: id(2), title: 'Gone', key: 'k' }, Date.now());
    assert.equal(await deleteMine(storage, readMine(storage)[0], { ask: answering(404) }), 'gone');
    assert.deepEqual(readMine(storage), [], 'one that had gone already comes off the list too');
    // one stopped before it was written: what became of it is told, to be said
    const said = [], answer = { deleted: true, stopped: { back: true, left: 2 }, last: null };
    rememberMine(storage, { id: id(3), title: 'Stopped', key: 'k' }, Date.now());
    assert.equal(await deleteMine(storage, readMine(storage)[0], { ask: async () => Response.json(answer), told: (one) => said.push(one) }), 'deleted');
    assert.deepEqual(said, [answer]);
  });

  it('takes the key the Pixel Reel button hands over in the address, so its maker can delete it', () => {
    const storage = fakeStorage();
    assert.equal(takeKey(storage, { id: id(1), title: 'Your reel' }, '#key=a%2Bkey_1', NOW), true);
    assert.deepEqual(readMine(storage, NOW).map((reel) => [reel.id, reel.key, reel.made]), [[id(1), 'a+key_1', NOW]], 'listed as one made here');
    assert.equal(takeKey(storage, { id: id(1), title: 'Your reel' }, '#key=a-guess', NOW), false, 'a link with another key in it cannot take that one away');
    assert.equal(readMine(storage, NOW)[0].key, 'a+key_1');
    assert.equal(takeKey(storage, { id: id(2), title: 'x' }, '#bottle=abc', NOW), false, 'an address with no key adds nothing');
    assert.equal(takeKey(storage, { id: id(2), title: 'x' }, '#key=', NOW), false);
    openedMine(storage, { id: id(3), title: 'Sent to me' }, NOW);
    assert.equal(takeKey(storage, { id: id(3), title: 'Sent to me' }, '#key=k3', NOW), true, 'one opened here before, with no key, takes it');
  });

  it('says which reel is theirs by its key, and nothing for one they were sent or have never had', () => {
    const storage = fakeStorage();
    rememberMine(storage, { id: id(1), title: 'Mine', key: 'key-one' });
    openedMine(storage, { id: id(2), title: 'Sent to me' });
    assert.deepEqual(keyHeaders(id(1), storage), { 'x-reel-key': 'key-one' });
    for (const other of [id(2), id(3), null, undefined]) assert.deepEqual(keyHeaders(other, storage), {});
  });
});

describe('a reel whose page was left before Claude named it', () => {
  it('takes its own title from the service once it is written, unless it was renamed', async () => {
    const storage = fakeStorage();
    for (const n of [1, 2, 3, 4, 5]) rememberMine(storage, { id: id(n), title: n === 5 ? 'Named already' : WRITING_TITLE, key: `k${n}` }, NOW + n);
    updateMine(storage, id(2), { name: 'My gas bill' }, NOW + 10);
    const asked = [], id4 = id(4);
    const answers = { [id(1)]: { title: 'Why owls have big eyes' }, [id(3)]: { title: WRITING_TITLE }, [id(4)]: null };
    const get = async (path) => {
      asked.push(path);
      const id = path.split('/')[2];
      if (id === id4) throw new TypeError('Failed to fetch');
      return answers[id] ? { ok: true, json: async () => answers[id] } : { ok: false };
    };
    assert.equal(await freshTitles(storage, { get, now: NOW + 20 }), true);
    assert.deepEqual(asked.sort(), [`/r/${id(1)}/play.json`, `/r/${id(3)}/play.json`, `/r/${id(4)}/play.json`], 'only the unnamed ones are asked about: not one renamed, nor one with a title');
    const titles = Object.fromEntries(readMine(storage, NOW + 20).map((reel) => [reel.id, calledMine(reel)]));
    assert.deepEqual([titles[id(1)], titles[id(2)], titles[id(3)], titles[id(4)], titles[id(5)]], ['Why owls have big eyes', 'My gas bill', WRITING_TITLE, WRITING_TITLE, 'Named already'], 'one still being written, or not reached, is asked again next time');
    assert.equal(await freshTitles(fakeStorage(), { get }), false);
  });
});

describe('the home page\'s newest reels', () => {
  const homeList = (storage, now) => readMine(storage, now).slice(0, HOME_MOST).map((reel) => reel.id);

  it('leaves out a reel the service says has gone, and forgets it on this device, as its own page does', async () => {
    const storage = fakeStorage();
    rememberMine(storage, { id: id(1), title: 'Ready', key: 'k1' }, NOW);
    rememberMine(storage, { id: id(2), title: 'Deleted elsewhere', key: 'k2' }, NOW + 1);
    const says = { [id(1)]: { state: 'ready' }, [id(2)]: { state: 'gone' } };
    assert.equal(await dropGone(storage, async (each) => says[each], NOW + 2), true);
    assert.deepEqual(homeList(storage, NOW + 2), [id(1)]);
    assert.deepEqual(JSON.parse(storage.kept[MINE]).map((reel) => reel.id), [id(1)], 'the list kept on the device no longer holds it');
  });

  it('fills the places gone reels leave with older ones, asking about each, and keeps one it could not ask about', async () => {
    const storage = fakeStorage(), asked = [];
    for (const n of [1, 2, 3, 4, 5, 6, 7]) rememberMine(storage, { id: id(n), title: `Reel ${n}`, key: `k${n}` }, NOW + n);
    const says = { [id(7)]: { state: 'gone' }, [id(6)]: { state: 'gone' }, [id(4)]: null, [id(3)]: { state: 'gone' } };
    const ask = async (each) => { asked.push(each); return each in says ? says[each] : { state: 'ready' }; };
    assert.equal(await dropGone(storage, ask, NOW + 10), true);
    assert.deepEqual(homeList(storage, NOW + 10), [id(5), id(4), id(2), id(1)], 'not reached is not gone');
    assert.ok(asked.includes(id(1)), 'the oldest, once it came into sight, was asked about');
    assert.equal(await dropGone(storage, ask, NOW + 10), false, 'and with none gone, nothing changes');
  });

  it('leaves nothing, for someone whose reels have all gone', async () => {
    const storage = fakeStorage();
    rememberMine(storage, { id: id(1), title: 'Gone', key: 'k1' }, NOW);
    assert.equal(await dropGone(storage, async () => ({ state: 'gone' }), NOW + 1), true);
    assert.deepEqual(homeList(storage, NOW + 1), []);
  });
});

describe('Your reels', () => {
  it('takes off every reel the service says has gone, the oldest too, not only the home page\'s newest', async () => {
    // a reel deleted on another device stayed on Your reels as "Made by you", for good: only the home page asked, and only of its newest four
    const storage = fakeStorage(), asked = [];
    for (const n of [1, 2, 3, 4, 5, 6]) rememberMine(storage, { id: id(n), title: `Reel ${n}`, key: `k${n}` }, NOW + n);
    const ask = async (each) => { asked.push(each); return { state: each === id(1) ? 'gone' : 'ready' }; };
    assert.equal(await dropGone(storage, ask, NOW + 10), false, 'the home page asks of its newest four alone');
    assert.equal(await dropGone(storage, ask, NOW + 10, Infinity), true);
    assert.deepEqual(readMine(storage, NOW + 10).map((reel) => reel.id), [id(6), id(5), id(4), id(3), id(2)], 'the list drawn has five');
    assert.ok(asked.includes(id(1)));
  });

  it('asks about them again coming back to the page with Back', () => {
    const mine = readFileSync(new URL('../site/js/mine.js', import.meta.url), 'utf8');
    const page = /export function startMine\(\) \{([\s\S]*?)\n\}/.exec(mine)[1];
    assert.match(page, /if \(e\.persisted\) \{ plays\.clear\(\); looked\.clear\(\); tell\(null, ''\); draw\(\); \}/);
  });

  it('asks the service only of the reels near the screen, and of the rest as they are come to', async () => {
    // with every reel listed, a page of hundreds would ask of them all and draw each one's picture before one was looked at
    const asked = [];
    const page = minePage(['mine', 'mine-list', 'mine-tins', 'mine-said', 'mine-none'], {
      answer: (path) => {
        const reel = path.split('/')[2];
        asked.push(reel);
        return { ok: reel !== id(20), status: reel === id(20) ? 404 : 200, json: async () => ({ state: reel === id(20) ? 'gone' : 'failed' }) };
      }
    });
    const settle = () => new Promise((done) => setTimeout(done, 10));
    try {
      for (let n = 1; n <= 40; n++) rememberMine(page.stored, { id: id(n), title: `Reel ${n}`, key: `k${n}` }, NOW + n);
      const list = page.elements.get('mine-list');
      page.near = (poster) => list.querySelectorAll('a').slice(0, 6).includes(poster);
      startMine();
      await settle();
      const tins = page.elements.get('mine-tins');
      assert.deepEqual([page.shown(list).length, page.shown(tins).length], [SHELF, 40 - SHELF], 'every one is listed, the newest out and the rest put by');
      assert.deepEqual(asked, [40, 39, 38, 37, 36, 35].map(id), 'and the first few asked about');
      page.near = () => true;
      page.scrolled();
      await settle();
      assert.deepEqual([asked.length, new Set(asked).size], [40, 40], 'each once, as it is come to');
      assert.deepEqual([page.shown(list).length, page.shown(tins).length], [SHELF, 39 - SHELF]);
      assert.ok(!page.shown(tins).includes('Reel 20'), 'and one the service says has gone comes off the list then');
    } finally {
      page.put();
    }
  });

  it('takes no reel away while a name is being changed, and does once it is', async () => {
    const page = minePage(['mine', 'mine-list', 'mine-said', 'mine-none'], { answer: (path) => ({ ok: !path.includes(id(1)), status: path.includes(id(1)) ? 404 : 200, json: async () => ({ state: path.includes(id(1)) ? 'gone' : 'failed' }) }) });
    const settle = () => new Promise((done) => setTimeout(done, 10));
    try {
      rememberMine(page.stored, { id: id(1), title: 'The water cycle', key: 'k1' }, NOW);
      rememberMine(page.stored, { id: id(2), title: 'Volcanoes', key: 'k2' }, NOW + 1);
      const list = page.elements.get('mine-list');
      startMine();
      page.press(list, 'Rename');
      await settle();
      assert.ok(list.querySelector('.mine-rename'), 'the box is still open');
      page.press(list, 'Cancel');
      assert.deepEqual(page.shown(list), ['Volcanoes']);
    } finally {
      page.put();
    }
  });
});

/**
 * A stand-in for the few parts of a page startMine and startMineHere touch: elements made, put together, found by simple selectors
 * (a tag, a class, an attribute, one inside another) and pressed. `stored` is its localStorage, `elsewhere(key)` what the browser
 * tells it when another tab changes `key` there, and `put()` puts the real globals back. The service answers what `answer(path)`
 * gives, or, without it, never, so no picture is drawn. `near(element)`, to be set, says what is near the screen (all of it,
 * unless set), and `scrolled()` has the browser look again.
 */
function minePage(ids, { answer = null } = {}) {
  const text = (words) => ({ nodeType: 3, textContent: words, parent: null });
  const simple = (node, part) => {
    const [, tag, cls, attr, value] = /^([a-z]+)?(?:\.([\w-]+))?(?:\[([\w-]+)="([^"]*)"\])?$/.exec(part) ?? [];
    return node.nodeType === 1 && (!tag || node.tag === tag) && (!cls || node.classList.contains(cls)) && (!attr || node.getAttribute(attr) === value);
  };
  const matches = (node, selector) => selector.split(',').some((one) => {
    const parts = one.trim().replace(/\s*>\s*/g, ' ').split(/\s+/);
    if (!simple(node, parts.at(-1))) return false;
    let at = node.parent, left = parts.slice(0, -1);
    while (left.length && at) { if (simple(at, left.at(-1))) left = left.slice(0, -1); at = at.parent; }
    return !left.length;
  });
  const element = (tag) => {
    const node = {
      ...(tag === 'canvas' ? { width: 0, height: 0, getContext: () => Object.assign(fakeContext(), { setTransform() {} }) } : {}),
      nodeType: 1, tag, className: '', hidden: false, dataset: {}, attributes: new Map(), childNodes: [], parent: null, heard: new Map(),
      get children() { return this.childNodes.filter((one) => one.nodeType === 1); },
      get firstChild() { return this.childNodes[0] ?? null; },
      get textContent() { return this.childNodes.map((one) => one.textContent).join(''); },
      set textContent(words) { this.childNodes = words ? [text(words)] : []; },
      get classList() {
        const all = () => node.className.split(/\s+/).filter(Boolean);
        return { contains: (cls) => all().includes(cls), toggle: (cls, on = !all().includes(cls)) => { node.className = [...all().filter((one) => one !== cls), ...(on ? [cls] : [])].join(' '); return on; } };
      },
      append(...nodes) { for (const one of nodes) { const child = typeof one === 'string' ? text(one) : one; child.parent?.childNodes.splice(child.parent.childNodes.indexOf(child), 1); child.parent = this; this.childNodes.push(child); } },
      replaceChildren(...nodes) { for (const one of this.childNodes) one.parent = null; this.childNodes = []; this.append(...nodes); },
      replaceWith(other) { const at = this.parent.childNodes.indexOf(this); other.parent?.childNodes.splice(other.parent.childNodes.indexOf(other), 1); this.parent.childNodes[at] = other; other.parent = this.parent; this.parent = null; },
      setAttribute(name, value) { this.attributes.set(name, String(value)); },
      getAttribute(name) { return this.attributes.get(name) ?? (typeof this[name] === 'string' ? this[name] : this.dataset[name.replace(/^data-/, '')] ?? null); },
      addEventListener(type, handler) { this.heard.set(type, handler); },
      click() { this.heard.get('click')?.({ button: 0, preventDefault() {} }); },
      focus() { globalThis.document.activeElement = this; },
      setSelectionRange() {},
      matches(selector) { return matches(this, selector); },
      closest(selector) { for (let at = this; at; at = at.parent) if (at.nodeType === 1 && matches(at, selector)) return at; return null; },
      contains(other) { for (let at = other; at; at = at.parent) if (at === this) return true; return false; },
      querySelectorAll(selector) { return this.childNodes.filter((one) => one.nodeType === 1).flatMap((one) => [...(matches(one, selector) ? [one] : []), ...one.querySelectorAll(selector)]); },
      querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
    };
    return node;
  };
  const elements = new Map(ids.map((id) => [id, Object.assign(element(id.endsWith('list') ? 'ul' : 'div'), { id })]));
  elements.get('mine')?.append(elements.get('mine-list'));
  const stored = new Map(), handlers = new Map(), body = element('body');
  const watching = new Map();   // what is watched for coming near the screen: each element, and who asked
  const kept = Object.fromEntries(['document', 'localStorage', 'addEventListener', 'fetch', 'navigator', 'IntersectionObserver'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  const set = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  const wide = { matches: false, heard: null, addEventListener: (_, run) => { wide.heard = run; } };
  set('matchMedia', () => wide);
  set('document', { documentElement: { dataset: {} }, getElementById: (id) => elements.get(id) ?? null, createElement: element, body, activeElement: body, addEventListener() {}, dispatchEvent: () => true });
  set('localStorage', { getItem: (key) => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, String(value)), removeItem: (key) => stored.delete(key) });
  set('addEventListener', (type, handler) => { handlers.set(type, [...(handlers.get(type) ?? []), handler]); });
  set('fetch', answer ? async (path) => answer(path) : () => new Promise(() => {}));
  set('navigator', { onLine: true });
  const look = () => {
    const tell = new Map();
    for (const [target, who] of watching) if (page.near(target)) tell.set(who, [...(tell.get(who) ?? []), { target, isIntersecting: true }]);
    for (const [who, entries] of tell) who.told(entries);
  };
  set('IntersectionObserver', class {
    constructor(told) { this.told = told; }
    observe(target) { watching.set(target, this); queueMicrotask(look); }
    unobserve(target) { watching.delete(target); }
    disconnect() { for (const [target, who] of watching) if (who === this) watching.delete(target); }
  });
  const put = () => {
    watching.clear();
    for (const [name, was] of Object.entries(kept)) {
      if (was) Object.defineProperty(globalThis, name, was);
      else delete globalThis[name];
    }
  };
  const elsewhere = (key) => { for (const handler of handlers.get('storage') ?? []) handler({ key }); };
  const tell = (type) => { for (const handler of handlers.get(type) ?? []) handler({ type }); };
  // the names of the reels shown, as their posters say them
  const shown = (list) => list.querySelectorAll('.poster-title').map((title) => title.textContent);
  const press = (within, words) => within.querySelectorAll('button').find((one) => one.firstChild?.textContent === words).click();
  const page = { wide, elements, stored: globalThis.localStorage, elsewhere, tell, shown, press, put, near: () => true, scrolled: look };
  return page;
}

describe('a shelf of many reels', () => {
  const at = (...when) => new Date(...when).getTime(), now = at(2026, 11, 24, 9);

  it('says when each came as anybody would say it, and its year only where that is another', () => {
    assert.deepEqual([at(2026, 11, 24, 0, 5), at(2026, 11, 23, 23, 55), at(2026, 11, 18, 12), at(2026, 11, 17, 12), at(2025, 11, 30, 12), 0].map((when) => whenWords(when, now)),
      ['Today', 'Yesterday', 'Friday', '17 December', '30 December 2025', '']);
    assert.equal(whenWords(now + 60_000, now), 'Today', 'by a clock a little ahead of this one');
  });

  const daily = (n) => Array.from({ length: n }, (_, i) => ({ id: id(i + 1), title: `Reel ${i}`, key: 'k', made: now - i * 86_400_000, seen: now }));

  it('has every reel out until there are many, and then the newest, with a month of the rest to a line', () => {
    assert.deepEqual(tinsOf(daily(SHELF_ALL), SHELF, now), []);
    const tins = tinsOf(daily(60), SHELF, now);
    assert.deepEqual(tins.map(({ says, reels }) => [says, reels.length]), [['Earlier in December', 24 - SHELF], ['November', 30], ['October', 6]]);
    assert.equal(tins.reduce((sum, { reels }) => sum + reels.length, SHELF), 60, 'and none is left out');
    assert.equal(tinsOf(daily(30).map((reel, i) => ({ ...reel, made: i < SHELF ? now : at(2025, 5, 1) })), SHELF, now)[0].says, 'June 2025', 'a whole month is not "earlier in" it');
  });

  it('has whole rows of five on a laptop, and says where there are few enough for larger ones', () => {
    const page = minePage(['mine', 'mine-list', 'mine-tins', 'mine-said', 'mine-none'], { answer: () => ({ ok: true, status: 200, json: async () => ({ state: 'failed' }) }) });
    try {
      const list = page.elements.get('mine-list'), tins = page.elements.get('mine-tins'), few = () => page.elements.get('mine').dataset.few;
      rememberMine(page.stored, { id: id(1), title: 'Reel 1', key: 'k1' }, NOW + 1);
      startMine();
      assert.equal(few(), 'one');
      for (const [n, says] of [[2, ''], [4, ''], [5, undefined], [30, undefined]]) {
        while (page.shown(list).length + page.shown(tins).length < n) {
          const next = page.shown(list).length + page.shown(tins).length + 1;
          rememberMine(page.stored, { id: id(next), title: `Reel ${next}`, key: `k${next}` }, NOW + next);
          page.wide.heard();
        }
        assert.equal(few(), says, `${n} reels`);
      }
      assert.deepEqual([page.shown(list).length, page.shown(tins).length], [SHELF, 30 - SHELF]);
      page.wide.matches = true;
      page.wide.heard();
      assert.deepEqual([page.shown(list).length, page.shown(tins).length], [SHELF_WIDE, 30 - SHELF_WIDE], 'a window made wider has them afresh');
    } finally {
      page.put();
    }
  });

  it('puts what was asked for before what only has those letters in it', () => {
    assert.deepEqual(['Why cats purr', 'My cat', 'What a category is', 'Why is yawning catching?', 'How vacations work'].map((name) => findRank(name, 'cat')), [0, 0, 1, 1, 2]);
    assert.equal(findRank('The gas bill, for Mum', 'mum gas'), 0, 'in any order');
  });
});

describe('Your reels, open in two tabs', () => {
  // people hunt F3, 18 Dec 2026: Your reels, opened before a reel was made in the next tab, said "No reels yet." beside it until reloaded
  it('shows a reel made in another tab as soon as it is made, and one renamed or taken off there too', () => {
    const page = minePage(['mine', 'mine-list', 'mine-said', 'mine-none']);
    try {
      const list = page.elements.get('mine-list'), block = page.elements.get('mine'), none = page.elements.get('mine-none');
      startMine();
      assert.deepEqual([block.hidden, none.hidden, page.shown(list)], [true, false, []], 'No reels yet.');
      rememberMine(page.stored, { id: id(1), title: 'The water cycle', key: 'k1' });
      page.elsewhere('pixelreel-place');
      assert.deepEqual(page.shown(list), [], 'something else changed there: nothing to draw');
      page.elsewhere(MINE);
      assert.deepEqual([block.hidden, none.hidden, page.shown(list)], [false, true, ['The water cycle']]);
      updateMine(page.stored, id(1), { name: 'Rain' });
      rememberMine(page.stored, { id: id(2), title: 'Volcanoes', key: 'k2' });
      page.elsewhere(MINE);
      assert.deepEqual(page.shown(list), ['Volcanoes', 'Rain']);
      forgetMine(page.stored, id(2));
      page.elsewhere(null);   // or the site's storage emptied
      assert.deepEqual(page.shown(list), ['Rain']);
    } finally {
      page.put();
    }
  });

  it('keeps a name being changed here, and shows what another tab did once it is saved or let be', () => {
    const page = minePage(['mine', 'mine-list', 'mine-said', 'mine-none']);
    try {
      const list = page.elements.get('mine-list');
      rememberMine(page.stored, { id: id(1), title: 'The water cycle', key: 'k1' });
      startMine();
      page.press(list, 'Rename');
      assert.ok(list.querySelector('.mine-rename'));
      rememberMine(page.stored, { id: id(2), title: 'Volcanoes', key: 'k2' });
      page.elsewhere(MINE);
      assert.ok(list.querySelector('.mine-rename'), 'the box is still open');
      assert.deepEqual(page.shown(list), ['The water cycle']);
      page.press(list, 'Cancel');
      assert.deepEqual(page.shown(list), ['Volcanoes', 'The water cycle']);
      assert.equal(globalThis.document.activeElement.firstChild.textContent, 'Rename', 'and the keyboard is back on its Rename');
    } finally {
      page.put();
    }
  });

  // 24 Dec 2026: Save to Your reels put it there, and taking it off left it: "Your reels still play." showed it to whoever next lost the internet
  it('lets go of the copy kept here to play with no internet, as a reel somebody was sent is taken off', async () => {
    const page = minePage(['mine', 'mine-list', 'mine-said', 'mine-none']), had = Object.getOwnPropertyDescriptor(globalThis, 'caches');
    const files = new Set([1, 2].flatMap((n) => [`/r/${id(n)}`, `/r/${id(n)}/play.json`, `/r/${id(n)}/0.mp3`]));
    Object.defineProperty(globalThis, 'caches', { configurable: true, value: { open: async () => ({
      keys: async () => [...files].map((path) => ({ url: `https://reels.example${path}` })), delete: async ({ url }) => files.delete(new URL(url).pathname)
    }) } });
    const left = () => [...new Set([...files].map((path) => path.split('/')[2]))], soon = () => new Promise((done) => { setTimeout(done, 10); });
    try {
      const list = page.elements.get('mine-list');
      openedMine(page.stored, { id: id(1), title: 'Volcanoes' });
      openedMine(page.stored, { id: id(2), title: 'Your first morning at the cafe' });
      startMine();
      page.press(list, 'Take off my list');
      page.press(list, 'No, keep it');
      await soon();
      assert.equal(files.size, 6, 'not until they are sure');
      page.press(list, 'Take off my list');
      assert.equal(globalThis.document.activeElement.textContent, 'Take it off your list?', 'the keyboard is on the question, never on its Yes');
      page.press(list, 'Yes, remove it');   // at once, for whoever knows what they want
      await soon();
      assert.deepEqual([readMine(page.stored).map((reel) => reel.id), left()], [[id(1)], [id(1)]]);
    } finally {
      page.put();
      if (had) Object.defineProperty(globalThis, 'caches', had); else delete globalThis.caches;
    }
  });

  it('says that a reel found by its name has gone, where it was, till something else is written', () => {
    // only what was found went in the list, and the line that says so was not: a reel deleted that way was gone without a word, and "nothing by that name" stood there (24 Dec 2026)
    const page = minePage(['mine', 'mine-list', 'mine-said', 'mine-none', 'mine-find', 'mine-find-box', 'mine-found']);
    try {
      const list = page.elements.get('mine-list'), find = page.elements.get('mine-find-box'), none = page.elements.get('mine-found');
      const found = (words) => { find.value = words; find.heard.get('input')(); }, says = () => list.children.map((item) => item.called ?? item.textContent);
      find.value = '';
      for (const [n, title] of ['Tea', 'Volcanoes', 'Owls', 'Rain', 'Bees', 'Tea in Japan', 'Snow', 'Salt', 'Green tea', 'Bread', 'Ice', 'Moss'].entries()) openedMine(page.stored, { id: id(n + 1), title }, NOW + n);
      startMine();
      const removes = () => { page.press(list, 'Take off my list'); page.press(list, 'Yes, remove it'); };
      found('volcanoes');
      removes();
      assert.deepEqual([says(), none.hidden, globalThis.document.activeElement.textContent], [['Removed: Volcanoes.'], true, 'Removed: Volcanoes.'], 'the only one found, and the keyboard is there');
      page.elsewhere(MINE);
      assert.deepEqual(says(), ['Removed: Volcanoes.'], 'and stays as the list is drawn again');
      found('tea');
      assert.deepEqual([says(), none.hidden], [['Green tea', 'Tea in Japan', 'Tea'], true]);
      list.children[1].querySelector('[data-does="remove"]').click();
      page.press(list, 'Yes, remove it');
      assert.deepEqual(says(), ['Green tea', 'Removed: Tea in Japan.', 'Tea'], 'in its own place among them');
      found('te');
      assert.deepEqual(says(), ['Green tea', 'Tea']);
    } finally {
      page.put();
    }
  });

  it('leaves every reel in its own month as one of an older month goes, and says so there', () => {
    // its place was counted as one of them, so a reel from each month stood in the one before it (24 Dec 2026)
    const page = minePage(['mine', 'mine-list', 'mine-tins', 'mine-said', 'mine-none']);
    try {
      const list = page.elements.get('mine-list'), tins = page.elements.get('mine-tins'), block = page.elements.get('mine');
      block.append(tins);
      const months = ['September', 'October', 'November'], newest = new Date(2026, 11, 20, 12).getTime();
      for (const [m, month] of months.entries()) for (let n = 1; n <= 6; n++) openedMine(page.stored, { id: id(m * 10 + n), title: `${month} ${n}` }, new Date(2026, 8 + m, n, 12).getTime());
      for (let n = 1; n <= SHELF; n++) openedMine(page.stored, { id: id(60 + n), title: `December ${n}` }, newest + n);
      startMine();
      const says = () => [list, ...tins.children.map((tin) => tin.querySelector('ul'))].map((one) => one.children.map((item) => item.called ?? item.textContent));
      const names = (month) => [6, 5, 4, 3, 2, 1].map((n) => `${month} ${n}`), shelf = says()[0];
      assert.deepEqual([shelf.length, ...says().slice(1)], [SHELF, names('November'), names('October'), names('September')]);
      const goes = (month, n) => { block.querySelector(`a[href="/r/${id(months.indexOf(month) * 10 + n)}"]`).closest('li').querySelector('[data-does="remove"]').click(); page.press(block, 'Yes, remove it'); };
      goes('October', 4);
      assert.deepEqual(says(), [shelf, names('November'), ['October 6', 'October 5', 'Removed: October 4.', 'October 3', 'October 2', 'October 1'], names('September')]);
      goes('September', 1);
      assert.deepEqual(says(), [shelf, names('November'), names('October').filter((one) => one !== 'October 4'), [...names('September').slice(0, 5), 'Removed: September 1.']], 'and the last of all is said there too');
    } finally {
      page.put();
    }
  });

  it('has the month they opened open still as the page is loaded afresh, till they shut it', () => {
    // somebody opened a month, played a reel out of it and pressed Back, and wherever the browser loads the page again for that it was shut (24 Dec 2026)
    const tab = new Map(), had = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
    const visit = (does) => {
      const page = minePage(['mine', 'mine-list', 'mine-tins', 'mine-said', 'mine-none']);
      try {
        for (let n = 1; n <= 30; n++) openedMine(page.stored, { id: id(n), title: `Reel ${n}` }, new Date(2026, n < 11 ? 9 : n < 20 ? 10 : 11, n, 12).getTime());
        startMine();
        const tins = page.elements.get('mine-tins').children, open = () => tins.map((tin) => tin.open === true);
        const press = (tin) => { tin.open = !tin.open; tin.heard.get('toggle')(); };
        const was = open();
        does?.(tins, press);
        return was;
      } finally {
        page.put();
      }
    };
    try {
      Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: { getItem: (key) => tab.get(key) ?? null, setItem: (key, value) => tab.set(key, String(value)) } });
      assert.deepEqual(visit((tins, press) => press(tins[1])), [false, false]);
      assert.deepEqual(visit((tins, press) => press(tins[1])), [false, true], 'back from the reel');
      assert.deepEqual(visit(), [false, false], 'and shut once they shut it');
      tab.set('pixelreel-mine-open', 'not a list');
      assert.deepEqual(visit(), [false, false]);
      Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get() { throw new Error('kept from it'); } });
      assert.deepEqual(visit((tins, press) => press(tins[0])), [false, false], 'a browser that keeps nothing still opens one');
    } finally {
      if (had) Object.defineProperty(globalThis, 'sessionStorage', had); else delete globalThis.sessionStorage;
    }
  });

  // 24 Dec 2026: a page in Spanish, by the browser's own translation, found no reel by the name it showed, and threw the keyboard to its top after Rename
  it('finds a reel by its name on the page, and gives the keyboard back to its key, on a page the browser has translated', () => {
    const page = minePage(['mine', 'mine-list', 'mine-said', 'mine-none', 'mine-find', 'mine-find-box', 'mine-found']);
    const names = { 'The water cycle': 'El ciclo del agua', Volcanoes: 'Volcanes', Rename: 'Renombrar', Delete: 'Borrar', Cancel: 'Cancelar' };
    try {
      const list = page.elements.get('mine-list'), find = page.elements.get('mine-find-box');
      find.value = '';
      for (const [n, title] of ['The water cycle', 'Volcanoes', 'Tea', 'Owls', 'Rain', 'Bees', 'Snow', 'Salt'].entries()) rememberMine(page.stored, { id: id(n + 1), title, key: `k${n}` }, NOW + n);
      startMine();
      const translate = () => { for (const one of [...list.querySelectorAll('.poster-title'), ...list.querySelectorAll('button')]) if (names[one.firstChild.textContent]) one.firstChild.textContent = names[one.firstChild.textContent]; };
      const found = (words) => { find.value = words; find.heard.get('input')(); return list.children.filter((item) => !item.hidden).map((item) => item.called); };
      translate();
      assert.deepEqual([found('volcanes'), found('agua'), found('water'), found('nada')], [['Volcanoes'], ['The water cycle'], ['The water cycle'], []]);
      assert.equal(found('').length, 8);
      page.press(list, 'Renombrar');
      page.press(list, 'Cancel');
      const back = globalThis.document.activeElement;
      assert.deepEqual([back.dataset.does, back.closest('li').called], ['rename', 'Salt']);
    } finally {
      page.put();
    }
  });

  it('keeps the keyboard on the same button when another tab changes the list', () => {
    const page = minePage(['mine', 'mine-list', 'mine-said', 'mine-none']);
    try {
      const list = page.elements.get('mine-list');
      rememberMine(page.stored, { id: id(1), title: 'The water cycle', key: 'k1' });
      startMine();
      list.querySelectorAll('button').find((one) => one.firstChild.textContent === 'Delete').focus();
      rememberMine(page.stored, { id: id(2), title: 'Volcanoes', key: 'k2' });
      page.elsewhere(MINE);
      const focused = globalThis.document.activeElement;
      assert.equal(focused.firstChild.textContent, 'Delete');
      assert.equal(focused.closest('li').querySelector('.poster-title').textContent, 'The water cycle');
    } finally {
      page.put();
    }
  });

  it('asks the service again of a reel that was still being made, as the list is drawn again, and never again of one that is ready', async () => {
    // the reel made in the next tab was shown WRITING, and still was once it was ready, as what the service said was kept for the visit
    const asked = [], states = { [id(1)]: ['writing', 'recording', 'ready'], [id(2)]: ['ready'] };
    const page = minePage(['mine', 'mine-list', 'mine-said', 'mine-none'], {
      answer: (path) => {
        const reel = path.split('/')[2], said = states[reel];
        asked.push(reel);
        return { ok: true, status: 200, json: async () => ({ state: said.length > 1 ? said.shift() : said[0] }) };
      }
    });
    const settle = () => new Promise((done) => setTimeout(done, 10));
    const times = (reel) => asked.filter((one) => one === reel).length;
    try {
      rememberMine(page.stored, { id: id(1), title: 'The water cycle', key: 'k1' });
      rememberMine(page.stored, { id: id(2), title: 'Volcanoes', key: 'k2' });
      startMine();
      await settle();
      assert.deepEqual([times(id(1)), times(id(2))], [1, 1], 'once each as the page opens, for its picture and for whether it has gone');
      for (const now of [[2, 1], [3, 1], [3, 1]]) {
        page.elsewhere(MINE);   // its page, in the next tab, moved it to the top as it became ready
        await settle();
        assert.deepEqual([times(id(1)), times(id(2))], now);
      }
    } finally {
      page.put();
    }
  });

  // a reader of the code, 25 Dec 2026: whoever left a reel's page to wait here found WRITING on it until they loaded the page again
  it('asks after one still being made until it is ready, while the page is looked at, and then no more', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    let asked = 0, now = 'writing';
    const page = minePage(['mine', 'mine-list', 'mine-said', 'mine-none'], { answer: () => { asked += 1; return { ok: true, status: 200, json: async () => ({ state: now }) }; } });
    const pass = async (ms) => { mock.timers.tick(ms); await new Promise((done) => setImmediate(done)); await new Promise((done) => setImmediate(done)); };
    try {
      rememberMine(page.stored, { id: id(1), title: 'The water cycle', key: 'k1' });
      startMine();
      await pass(0);
      assert.equal(asked, 1);
      await pass(MADE_MS);
      assert.equal(asked, 2);
      globalThis.document.hidden = true;
      await pass(MADE_MS); await pass(MADE_MS);
      assert.equal(asked, 2, 'not while nobody looks');
      globalThis.document.hidden = false; now = 'recording';
      await pass(MADE_MS);
      page.elsewhere(MINE);   // drawn afresh meanwhile: one asks after it, not two
      await pass(0);
      const then = asked;
      await pass(MADE_MS);
      assert.equal(asked, then + 1);
      now = 'ready';
      await pass(MADE_MS);
      const last = asked;
      for (let n = 0; n < 5; n += 1) await pass(MADE_MS);
      assert.equal(asked, last, 'and never again of one that is ready');
      now = 'writing';
      page.elsewhere(MINE);
    } finally {
      page.put();
      mock.timers.reset();
    }
  });

  it('goes on asking where one ask is lost, or while something else is looked for in the list', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    let asked = 0, now = 'recording';
    const page = minePage(['mine', 'mine-list', 'mine-said', 'mine-none', 'mine-find', 'mine-find-box', 'mine-found'],
      { answer: (path) => { if (!path.includes(id(1))) return { ok: true, status: 200, json: async () => ({ state: 'ready' }) }; asked += 1; if (now === 'lost') throw new TypeError('no signal'); return { ok: true, status: 200, json: async () => ({ state: now }) }; } });
    const pass = async (ms) => { mock.timers.tick(ms); for (let n = 0; n < 4; n += 1) await new Promise((done) => setImmediate(done)); };
    try {
      const find = page.elements.get('mine-find-box'), look = (words) => { find.value = words; find.heard.get('input')(); };
      find.value = '';
      for (const [n, title] of ['The water cycle', 'Volcanoes', 'Tea', 'Owls', 'Rain', 'Bees', 'Snow', 'Salt'].entries()) rememberMine(page.stored, { id: id(n + 1), title, key: `k${n}` }, NOW + n);
      startMine();
      await pass(0);
      assert.equal(asked, 1);
      now = 'lost';
      await pass(MADE_MS);
      now = 'recording';
      const before = asked;
      await pass(MADE_MS);
      assert.ok(asked > before, 'asked again after the one that was lost');
      look('volcanoes');
      const away = asked;
      await pass(MADE_MS); await pass(MADE_MS);
      assert.equal(asked, away, 'not while it is out of the list');
      look('');
      now = 'ready';
      await pass(MADE_MS);
      assert.equal(asked, away + 1, 'and again once it is back');
      await pass(MADE_MS); await pass(MADE_MS);
      assert.equal(asked, away + 1);
    } finally {
      page.put();
      mock.timers.reset();
    }
  });

  it('gives up on one that never comes to anything', async () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    let asked = 0;
    const page = minePage(['mine', 'mine-list', 'mine-said', 'mine-none'], { answer: () => { asked += 1; return { ok: true, status: 200, json: async () => ({ state: 'recording' }) }; } });
    try {
      rememberMine(page.stored, { id: id(1), title: 'The water cycle', key: 'k1' });
      startMine();
      for (let n = 0; n < MADE_ASKS + 20; n += 1) { mock.timers.tick(MADE_MS); await new Promise((done) => setImmediate(done)); await new Promise((done) => setImmediate(done)); }
      assert.equal(asked, MADE_ASKS + 1);
    } finally {
      page.put();
      mock.timers.reset();
    }
  });

  it('says Renamed only of a reel that is still there to be', () => {
    const page = minePage(['mine', 'mine-list', 'mine-said', 'mine-none']);
    try {
      const list = page.elements.get('mine-list'), said = page.elements.get('mine-said');
      rememberMine(page.stored, { id: id(1), title: 'The water cycle', key: 'k1' });
      rememberMine(page.stored, { id: id(2), title: 'Volcanoes', key: 'k2' });
      startMine();
      const rename = (to) => { page.press(list, 'Rename'); const box = list.querySelector('input'); box.value = to; box.closest('form').heard.get('submit')({ preventDefault() {} }); };
      rename('  ');
      assert.equal(said.textContent, '', 'nor of a box of spaces');
      rename('Hot rocks');
      assert.equal(said.textContent, 'Renamed.');
      page.press(list, 'Rename');
      const box = list.querySelector('input');
      box.value = 'Lava';
      forgetMine(page.stored, id(2));   // taken off in another tab meanwhile
      box.closest('form').heard.get('submit')({ preventDefault() {} });
      assert.deepEqual([said.textContent, page.shown(list)], ['', ['The water cycle']]);
      Object.defineProperty(globalThis.localStorage, 'setItem', { value: () => { throw new Error('full'); } });
      rename('Rain');
      assert.deepEqual([said.textContent, page.shown(list)], ['This browser cannot keep it.', ['The water cycle']]);
    } finally {
      page.put();
    }
  });

  it('takes no reel away on the word of a page that is not ours: a filter at a school answers 404 for all it turns away', async () => {
    for (const [says, left] of [[{ state: 'gone' }, 0], [null, 1], [{ error: 'Blocked' }, 1]]) {
      const page = minePage(['mine', 'mine-list', 'mine-said', 'mine-none'], { answer: () => ({ ok: false, status: 404, json: async () => { if (!says) throw new SyntaxError('<!doctype html>'); return says; } }) });
      try {
        rememberMine(page.stored, { id: id(1), title: 'The water cycle', key: 'k1' });
        startMine();
        await new Promise((done) => { setTimeout(done, 10); });
        assert.equal(readMine(page.stored).length, left);
      } finally { page.put(); }
    }
  });

  // 24 Dec 2026: a child's film about their own trouble was named, and drawn, on the first screen to whoever opened Pixel Reel next,
  // on the family's tablet and on a parent's own phone, signed in to the same account
  it('says on the home page only that there are some, never what one is called or how it looks', async () => {
    const page = minePage(['make'], { answer: () => ({ ok: true, status: 200, json: async () => ({ state: 'ready', title: 'When someone keeps coming into your room' }) }) });
    try {
      const { dataset } = globalThis.document.documentElement, make = page.elements.get('make');
      startMineHere();
      assert.equal(dataset.mine, undefined, 'none yet');
      rememberMine(page.stored, { id: id(1), title: 'When someone keeps coming into your room', key: 'k1' });
      page.elsewhere(MINE);
      assert.equal(dataset.mine, 'yes', 'made in another tab: the bar has Your reels');
      for (const account of ['in', 'out']) {
        dataset.account = account;
        page.tell('pixelreel-account');
        for (let i = 0; i < 20; i++) await new Promise((done) => setImmediate(done));
        assert.deepEqual([page.shown(make), dataset.newest], [[], undefined], `signed ${account}`);
      }
      forgetMine(page.stored, id(1));
      page.elsewhere(MINE);
      assert.equal(dataset.mine, undefined);
    } finally {
      page.put();
    }
  });
});

describe('a reel left as it was being made', () => {
  const settled = async () => { for (let i = 0; i < 20; i++) await new Promise((done) => { setImmediate(done); }); };

  it('is the newest made here in the last hour, until it has been watched', () => {
    const reel = { id: id(1), key: 'k1', made: NOW, seen: 0 };
    assert.equal(dueOf([reel], NOW + 1000), reel);
    for (const [what, reels, at] of [['none', [], 0], ['watched', [{ ...reel, seen: NOW + 500 }], 1000], ['one they were sent', [{ ...reel, key: '', made: 0 }], 1000], ['an hour ago', [reel], DUE_MS],
      ['with a newer one watched', [reel, { ...reel, id: id(2), made: NOW + 200, seen: NOW + 500 }], 1000], ['by a clock put back', [reel], -1000]]) assert.equal(dueOf(reels, NOW + at), null, what);
  });

  // 29 Dec 2026: whoever pressed Make it, looked at something else and came back to the home page saw nothing of their reel, coming or ready
  it('is said on the home page as it is made and once it is ready, with the way to it and never its name, and no more once it is watched', async () => {
    let state = 'recording';
    const title = 'When someone keeps coming into your room', page = minePage(['make', 'mynotes-due'], { answer: () => ({ ok: true, status: 200, json: async () => ({ state, title }) }) });
    try {
      const says = page.elements.get('mynotes-due');
      startMineHere();
      await settled();
      assert.equal(says.textContent, '', 'none is being made');
      rememberMine(page.stored, { id: id(1), title, key: 'k1' });
      page.elsewhere(MINE);
      await settled();
      assert.equal(says.textContent, DUE_SAYS.making.join(' '));
      assert.equal(says.querySelector('a').href, `/r/${id(1)}`);
      state = 'ready';
      page.elsewhere(MINE);
      await settled();
      assert.equal(says.textContent, DUE_SAYS.ready.join(' '));
      openedMine(page.stored, { id: id(1), title });
      page.elsewhere(MINE);
      await settled();
      assert.equal(says.textContent, '');
    } finally {
      page.put();
    }
  });
});

describe('when the service cannot be reached', () => {
  it('says to check the internet, not to wait a minute, even where the browser thinks it is online (a train\'s wifi with no internet behind it)', () => {
    assert.equal(unreached(false), 'You are not online. Check your internet, then try again.');
    assert.equal(unreached(true), 'Pixel Reel could not be reached. Check your internet, then try again.');
    assert.doesNotMatch(unreached(true), /minute/);
  });
});

describe('how long a reel is kept', () => {
  it('names no day on Your reels: a reel is kept until whoever made it deletes it', () => {
    const mine = readFileSync(new URL('../site/js/mine.js', import.meta.url), 'utf8');
    assert.match(mine, /reelPoster\(reel\.id, calledMine\(reel\), reel\.key \|\| reel\.made \? '' : whoseMine\(reel\), whenWords\(cameOf\(reel\)\)\)/, 'only when it came, and whose it is');
    assert.doesNotMatch(mine, /Kept until|expires/);
  });
});

describe('the sign on a reel\'s picture', () => {
  /** A poster's name and its title, which is all that is called by its sign. */
  const poster = (title, name) => { const said = { 'aria-label': name }; return { getAttribute: (key) => said[key], setAttribute: (key, value) => { said[key] = value; }, querySelector: () => ({ textContent: title }), name: () => said['aria-label'] }; };

  // a poster still being made said RECORDING in its picture alone, which a screen reader is told nothing of
  it('is in what the poster is called, for whoever hears it and sees no picture', () => {
    const gas = poster('How to read your gas meter', 'How to read your gas meter. Today');
    nameWithSign(gas, 'RECORDING');
    assert.equal(gas.name(), 'How to read your gas meter. Recording. Today');
    nameWithSign(gas, 'NO REEL THIS TIME');
    assert.equal(gas.name(), 'How to read your gas meter. No reel this time. Today', 'one sign at a time');
    nameWithSign(gas);
    assert.equal(gas.name(), 'How to read your gas meter. Today', 'and once its picture is drawn, its name alone');
  });

  it('comes after a name\'s own stop, and before whose reel it is', () => {
    const rain = poster('Why does it rain?', 'Why does it rain? Sent to you, Yesterday');
    nameWithSign(rain, 'THIS REEL HAS GONE');
    assert.equal(rain.name(), 'Why does it rain? This reel has gone. Sent to you, Yesterday');
  });
});

describe('finding a reel among many', () => {
  // overnight round 2, someone with Pixel Reel open all day: fourteen reels were 3,000 pixels of posters on a computer
  // and 6,000 on a phone, with nothing to find one by but looking at each
  it('finds a reel by any part of its name, whatever the size of the letters', () => {
    assert.equal(findsReel('How to read your gas meter', 'gas'), true);
    assert.equal(findsReel('How to read your gas meter', 'GAS Meter'), true);
    assert.equal(findsReel('How to read your gas meter', 'met'), true, 'part of a word, as it is being written');
    assert.equal(findsReel('How to read your gas meter', 'tea'), false);
  });

  it('wants every word written, in any order, and minds no spaces or accents', () => {
    assert.equal(findsReel('How to make a proper cup of tea', 'tea  proper'), true);
    assert.equal(findsReel('How to make a proper cup of tea', 'tea volcano'), false);
    assert.equal(findsReel('Café opening hours', 'cafe'), true);
    assert.equal(findsReel('Cafe opening hours', 'café'), true);
    assert.equal(findsReel('  Tea,   for Mum ', ' tea, for'), true);
  });

  it('finds every reel while nothing is written', () => {
    for (const nothing of ['', '   ', null, undefined]) assert.equal(findsReel('Why the sky is blue', nothing), true);
    assert.equal(findsReel('', 'sky'), false);
    assert.equal(findsReel(undefined, ''), true);
  });

  it('says how many it found, for a screen reader', () => {
    assert.equal(foundWords(0), 'None of your reels is called that.');
    assert.equal(foundWords(1), '1 reel found.');
    assert.equal(foundWords(3), '3 reels found.');
  });

  it('is offered from seven reels, which is more than a computer shows at once', () => {
    assert.equal(FIND_FROM, 7);
  });
});

describe('a reel renamed in Your reels', () => {
  // odd-data hunt, 18 Dec 2026: a name of spaces alone, saved, said "Renamed." though the name stayed as it was
  it('takes a new name, tidied, and nothing from a box of spaces or the name it has now', () => {
    const reel = { id: id(1), title: 'How tides work', name: '' };
    assert.equal(newName(reel, '  For   Mum  '), 'For Mum');
    assert.equal(newName(reel, 'x'.repeat(100)), 'x'.repeat(80), 'no longer than a name is kept');
    for (const typed of ['', '   ', '\t\n', 'How tides work', ' How  tides work ']) assert.equal(newName(reel, typed), null, JSON.stringify(typed));
    assert.equal(newName({ ...reel, name: 'For Mum' }, 'For Mum'), null);
    assert.equal(newName({ ...reel, name: 'For Mum' }, 'How tides work'), 'How tides work', 'its own title, given back by name');
  });
});

describe('a reel made simpler or shorter', () => {
  it('goes on no list where the one it is made from is on none, and on the list where that is', async () => {
    // Make a simpler one, under a reel about somebody's own trouble, put it on the family's tablet by its name till its own page took it off again (25 Dec 2026)
    const first = { id: id(1), title: 'Your reel', key: 'k'.repeat(32) }, next = { id: id(2), watch: `/r/${id(2)}`, title: 'A secret to tell', key: 'n'.repeat(32) };
    for (const [kind, words, away] of [['child', 'why does he do that', true], ['ordinary', 'my dad hits me', true], ['everyday', 'how do bees make honey', false]]) {
      const storage = { ...fakeStorage(), removeItem() {} };
      let gone = null;
      rememberMine(storage, first, 1_000_000);
      await watching({ id: first.id, browser: { localStorage: storage, location: { pathname: `/r/${first.id}`, hash: '', search: '', href: `https://reels.example/r/${first.id}`, origin: 'https://reels.example', assign: (to) => { gone = to; } } }, tab: { 'pixelreel-said': JSON.stringify({ id: first.id, notes: [words] }) },
        answer: (path) => (path.includes('/play.json') ? { state: 'recording', title: 'Your reel', moment: kind, given: '' } : path === '/try' ? next : {}) }, async ({ pass, asked }) => {
        await pass(500);
        globalThis.document.querySelector('button[data-remake="simpler"]').click();
        for (const until = process.hrtime.bigint() + 10_000_000_000n; !gone && process.hrtime.bigint() < until;) await new Promise((go) => { setImmediate(go); });   // the press is given a word of its own (pressOf), which takes real time
        assert.equal(gone, next.watch);
        assert.deepEqual(asked.filter(([path]) => path === '/try').map(([, body]) => body), [{ again: first.id, how: 'simpler' }]);
        assert.deepEqual([readMine(storage, 1_000_500), readAway(storage)].map((reels) => reels.some((reel) => reel.id === next.id)), [!away, away], `${words}: ${kind}`);
      });
    }
  });
});
