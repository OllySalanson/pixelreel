// Leave now, beside who to ring (site/js/leave.js): one press, and nothing of the page is left for whoever comes into the room, or has the phone next.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { leaveNow, shiftCount, SHIFTS_MS, WEATHER } from '../site/js/leave.js';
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
    assert.ok('left' in doc.documentElement.dataset);
    assert.equal(doc.title, 'Weather');
    assert.deepEqual(did, ['quiet', ['DELETE', `/r/${id}`, key, true], WEATHER], 'the asking outlives the page (keepalive), and nothing is waited for');
    assert.deepEqual(JSON.parse(storage.all.get(AWAY)).map((one) => one.id), [other], 'and no other reel is touched');
  });

  it('takes one somebody was sent off the list, and never asks for it to be deleted', () => {
    const storage = kept({ [MINE]: [{ id, title: 'Who to tell', seen: Date.now() }] }), { did } = left({ storage });
    assert.deepEqual(did, ['quiet', WEATHER]);
    assert.doesNotMatch(storage.all.get(MINE) ?? '', new RegExp(id));
  });

  it('keeps the key of one it cannot ask about, with no internet, so its page can still delete it', () => {
    const storage = kept({ [AWAY]: [{ id, key, made: Date.now() }] });
    assert.deepEqual(left({ storage, online: false }).did, ['quiet', WEATHER]);
    assert.match(storage.all.get(AWAY), new RegExp(id));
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
