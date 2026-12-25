// Leave now, beside who to ring (site/js/leave.js): one press, and nothing of the page is left for whoever comes into the room, or has the phone next.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { markLeft } from '../site/js/door.js';
import { finishGoing, GOING, GOING_DAYS, leaveNow, leftMeanwhile, shiftCount, SHIFTS_MS, WEATHER } from '../site/js/leave.js';
import { AWAY, MINE } from '../site/js/mine.js';
import { noteUrgent, urgentOf } from '../site/js/urgent.js';

const kept = (lists) => { const all = new Map(Object.entries(lists).map(([key, value]) => [key, JSON.stringify(value)])); return { getItem: (key) => all.get(key) ?? null, setItem: (key, value) => all.set(key, value), removeItem: (key) => all.delete(key), key: (i) => [...all.keys()][i], get length() { return all.size; }, all }; };
const id = 'abcdefghijklmnop123456', other = 'zyxwvutsrqponm98765432', key = 'k'.repeat(32);
function left({ path = `/r/${id}`, storage, tab = kept({}), online = true, status = 200 }) {
  const did = [], doc = { title: 'Pixel Reel', documentElement: { dataset: {} }, querySelectorAll: () => [{ pixelreel: { player: { pause: () => did.push('quiet') } } }, {}] };
  leaveNow({ doc, path, storage, tab, online: () => online, ask: async (url, how) => { did.push([how.method, url, how.headers['x-reel-key'], how.keepalive]); return { status, json: async () => ({}) }; }, go: (to) => did.push(to) });
  return { did, doc };
}

describe('Leave now', () => {
  it('blanks the page, hushes the reel, deletes it with its key, and has the weather in its place, all in the one press', () => {
    const storage = kept({ [AWAY]: [{ id, key, made: Date.now() }, { id: other, key, made: Date.now() }] }), { did, doc } = left({ storage });
    assert.deepEqual(Object.keys(doc.documentElement.dataset), ['leaving']);
    assert.equal(doc.title, 'Weather');
    assert.deepEqual(did, ['quiet', ['DELETE', `/r/${id}`, key, true], WEATHER], 'the asking outlives the page (keepalive), and nothing is waited for');
    assert.deepEqual(JSON.parse(storage.all.get(AWAY)).map((one) => one.id), [other], 'and no other reel is touched');
  });

  // it had data-left, which says "none" of somebody whose new reels are all made: every page of theirs was white (25 Dec 2026)
  it('blanks by a mark nothing else on the site sets', () => {
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), root = { dataset: {} };
    const blanks = [...css.matchAll(/^(html\S*|:root\S*) body > \* \{ visibility: hidden/gm)].map(([, by]) => by);
    assert.deepEqual(blanks, ['html[data-leaving]']);
    markLeft(root, { none: true, paid: true, more: true, nomore: true, late: true });
    assert.deepEqual(Object.keys(root.dataset).sort(), ['left', 'more', 'nomore', 'paid', 'unpaid']);
    for (const file of readdirSync(new URL('../site/js/', import.meta.url)).filter((name) => name.endsWith('.js') && name !== 'leave.js')) {
      assert.doesNotMatch(readFileSync(new URL(`../site/js/${file}`, import.meta.url), 'utf8'), /dataset\.leaving|data-leaving/, file);
    }
  });

  // the answer to Make it came before the weather did, on a slow phone, and the reel's page opened with what they had typed (25 Dec 2026)
  it('is not overtaken by the answer to a press of Make it before it', async () => {
    const storage = kept({ [AWAY]: [{ id, key, made: Date.now() }, { id: other, key, made: Date.now() }] }), tab = kept({}), asked = [];
    const ask = async (url, how) => { asked.push([how.method, url, how.headers['x-reel-key'], how.keepalive]); return { status: 200, json: async () => ({}) }; };
    noteUrgent(tab, id, 'own-child');
    const how = { storage, tab, ask, online: () => true };
    assert.equal(leftMeanwhile({ id, key, watch: `/r/${id}` }, { ...how, doc: { documentElement: { dataset: {} } } }), false, 'nobody left');
    assert.equal(asked.length, 0);
    assert.ok([...tab.all.values()].join().includes(id), 'and what it keeps stays');
    const { doc } = left({ path: '/', storage });
    assert.equal(leftMeanwhile({ id, key, watch: `/r/${id}` }, { ...how, doc }), true);
    await new Promise((done) => { setImmediate(done); });
    assert.deepEqual(asked, [['DELETE', `/r/${id}`, key, true]]);
    assert.deepEqual(JSON.parse(storage.all.get(AWAY)).map((one) => one.id), [other], 'and no other reel is touched');
    assert.ok(![...storage.all.values(), ...tab.all.values()].join().includes(id));
    assert.equal(leftMeanwhile({ error: 'full' }, { ...how, doc }), true, 'and one turned away goes nowhere either');
    assert.equal(leftMeanwhile(null, { ...how, doc }), true, 'nor one whose answer never came, as the page it was asked from was going');
  });

  it('takes one somebody was sent off the list, and never asks for it to be deleted', () => {
    const storage = kept({ [MINE]: [{ id, title: 'Who to tell', seen: Date.now() }] }), { did } = left({ storage });
    assert.deepEqual(did, ['quiet', WEATHER]);
    assert.doesNotMatch(storage.all.get(MINE) ?? '', new RegExp(id));
  });

  // the key had gone from the device with the press, and the reel stood for good, for whoever had its address (25 Dec 2026)
  it('asks again, whenever a page of ours is opened, for one that could not be deleted as somebody left', async () => {
    const soon = () => new Promise((done) => { setImmediate(done); }), held = (storage) => [...storage.all.values()].join().includes(id);
    for (const list of [AWAY, MINE]) for (const how of [{ status: 500 }, { online: false }]) {
      const storage = kept({ [list]: [{ id, key, title: 'Mine', made: Date.now(), seen: Date.now() }] }), asked = [], again = (status) => finishGoing({ storage, ask: async (url, init) => { asked.push([init.method, url, init.headers['x-reel-key'], init.keepalive]); return { status, json: async () => ({}) }; } });
      left({ storage, ...how });
      await soon();
      assert.deepEqual([AWAY, MINE].map((name) => JSON.parse(storage.all.get(name) ?? '[]').length), [0, 0], 'on no list a page shows');
      assert.deepEqual(JSON.parse(storage.all.get(GOING)).map((one) => [one.id, one.key]), [[id, key]]);
      assert.deepEqual(await again(503), ['failed']);
      assert.deepEqual(await again(200), ['deleted']);
      assert.deepEqual(asked, Array(2).fill(['DELETE', `/r/${id}`, key, true]));
      assert.ok(!held(storage), 'and then nothing here has its number');
      assert.deepEqual(await again(200), [], 'nor is it asked for any more');
    }
  });

  it('keeps nothing of one that went as they left, or had gone already, nor of any for ever', async () => {
    for (const status of [200, 404]) {
      const storage = kept({ [AWAY]: [{ id, key, made: Date.now() }] });
      left({ storage, status });
      await new Promise((done) => { setImmediate(done); });
      assert.ok(![...storage.all.values()].join().includes(id));
    }
    const old = kept({ [GOING]: [{ id, key, made: Date.now() - GOING_DAYS * 86_400_000 }] });
    assert.deepEqual(await finishGoing({ storage: old, ask: () => assert.fail('it is asked for no more') }), []);
    assert.ok(!old.all.has(GOING));
  });

  it('leaves no note in the tab that this reel showed who to ring', () => {
    const tab = kept({});
    noteUrgent(tab, id, 'own-home');
    assert.equal(urgentOf(tab, id), 'own-home');
    left({ storage: kept({}), tab });
    assert.ok(![...tab.all.values()].some((one) => one.includes(id)));
  });

  it('leaves the front page, where nothing has been made yet, the same way', () => {
    assert.deepEqual(left({ path: '/', storage: kept({}) }).did, ['quiet', WEATHER]);
  });

  it('hears Shift pressed three times in a row, and nothing that somebody types', () => {
    const three = shiftCount();
    assert.deepEqual([0, 200, 400].map((at) => three('Shift', at)), [false, false, true]);
    assert.equal(three('Shift', 500), false, 'and begins again');
    const typing = shiftCount();
    assert.deepEqual(['Shift', 'I', 'Shift', 'M', 'Shift', 'P', 'Shift'].map((one, i) => typing(one, i * 100)), Array(7).fill(false));
    const slow = shiftCount();
    assert.deepEqual([0, SHIFTS_MS, SHIFTS_MS * 2].map((at) => slow('Shift', at)), [false, false, false]);
  });
});
