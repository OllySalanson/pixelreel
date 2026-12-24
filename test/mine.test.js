import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { fakeContext } from './fake-canvas.js';
import { calledMine, newName, deleteMine, dropGone, HOME_MOST, forgetMine, freshTitles, keyHeaders, MINE, MOST, openedMine, readMine, rememberMine, startMine, startMineHere, takeKey, unreached, updateMine, WRITING_TITLE, FIND_FROM, findsReel, foundWords, findRank, SHELF, SHELF_ALL, SHELF_WIDE, tinsOf, whenWords } from '../site/js/mine.js';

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
    assert.deepEqual(asked.at(-1), [`/r/${id(1)}`, { method: 'DELETE', headers: { 'x-reel-key': 'key-one' } }]);
    assert.deepEqual(readMine(storage), []);
    rememberMine(storage, { id: id(2), title: 'Gone', key: 'k' }, Date.now());
    assert.equal(await deleteMine(storage, readMine(storage)[0], { ask: answering(404) }), 'gone');
    assert.deepEqual(readMine(storage), [], 'one that had gone already comes off the list too');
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
        return { ok: reel !== id(20), status: reel === id(20) ? 404 : 200, json: async () => ({ state: 'failed' }) };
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
    const page = minePage(['mine', 'mine-list', 'mine-said', 'mine-none'], { answer: (path) => ({ ok: !path.includes(id(1)), status: path.includes(id(1)) ? 404 : 200, json: async () => ({ state: 'failed' }) }) });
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
    const [, tag, cls, attr, value] = /^([a-z]+)?(?:\.([\w-]+))?(?:\[(\w+)="([^"]*)"\])?$/.exec(part) ?? [];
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
      getAttribute(name) { return this.attributes.get(name) ?? (typeof this[name] === 'string' ? this[name] : null); },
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
  set('document', { documentElement: { dataset: {} }, getElementById: (id) => elements.get(id) ?? null, createElement: element, body, activeElement: body, dispatchEvent: () => true });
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

  it('puts the newest made here beside the box of somebody signed in, not the one that came to nothing, and the rest under it', async (t) => {
    const states = new Map([[id(1), 'ready'], [id(2), 'ready'], [id(3), 'failed']]);
    const page = minePage(['mine-here', 'mine-here-list', 'next-poster', 'next-send', 'next-watch'], { answer: (path) => ({ ok: true, status: 200, json: async () => ({ state: states.get(path.split('/')[2]) }) }) });
    const settle = async () => { for (let i = 0; i < 20; i++) await new Promise((done) => setImmediate(done)); };
    t.mock.timers.enable({ apis: ['setTimeout'] });
    try {
      const { dataset } = globalThis.document.documentElement, list = page.elements.get('mine-here-list'), beside = page.elements.get('next-poster'), send = page.elements.get('next-send'), watch = page.elements.get('next-watch');
      for (const [n, title, key] of [[1, 'Tea', 'k1'], [2, 'Volcanoes', 'k2'], [3, 'Your reel', 'k3'], [4, 'From a friend', '']]) {
        if (key) rememberMine(page.stored, { id: id(n), title, key }, Date.now() - 1000 + n); else openedMine(page.stored, { id: id(n), title }, Date.now());
        states.set(id(4), 'ready');
      }
      dataset.account = 'in';
      startMineHere();
      await settle();
      assert.deepEqual(page.shown(beside), ['Volcanoes'], 'made here, and there to watch');
      assert.deepEqual([send.dataset.send, send.dataset.path, send.disabled, watch.disabled], ['Volcanoes', `/r/${id(2)}`, false, false]);
      assert.equal(dataset.newest, 'yes');
      assert.ok(!page.shown(list).includes('Volcanoes') && page.shown(list).includes('Tea') && page.shown(list).includes('From a friend'), 'and not twice');
      // one asked for since, in another tab: nothing to send until it is written, then its link is good, though its voice is still being recorded
      for (const [n, state, off] of [[5, 'writing', true], [6, 'recording', false]]) {
        rememberMine(page.stored, { id: id(n), title: 'Tides', key: 'k' });
        states.set(id(n), state);
        page.elsewhere(MINE);
        await settle();
        assert.deepEqual([page.shown(beside), send.dataset.path, send.disabled, watch.disabled], [['Tides'], `/r/${id(n)}`, off, true], state);
      }
      const [poster] = beside.children;
      states.set(id(6), 'ready');
      t.mock.timers.tick(5000);
      await settle();
      assert.equal(beside.children[0], poster, 'asked for again while it was made, and its picture put in where it stood');
      dataset.account = 'out';
      page.tell('pixelreel-account');
      assert.equal(page.shown(list)[0], 'Tides', 'signed out, back among the rest');
    } finally {
      page.put();
    }
  });

  it('shows the home page\'s newest, from the first one made in another tab', () => {
    const page = minePage(['mine-here-list']);
    try {
      const list = page.elements.get('mine-here-list');
      startMineHere();
      assert.deepEqual([globalThis.document.documentElement.dataset.mine, page.shown(list)], [undefined, []]);
      rememberMine(page.stored, { id: id(1), title: 'The water cycle', key: 'k1' });
      page.elsewhere(MINE);
      assert.deepEqual([globalThis.document.documentElement.dataset.mine, page.shown(list)], ['yes', ['The water cycle']]);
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
    assert.match(mine, /reelPoster\(reel\.id, calledMine\(reel\), reel\.key \? 'Made by you' : 'Sent to you', ''\)/);
    assert.doesNotMatch(mine, /Kept until|expires/);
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
    const mine = readFileSync(new URL('../site/js/mine.js', import.meta.url), 'utf8');
    assert.match(mine, /const name = newName\(reel, box\.value\);\n {10}if \(!name\) \{ done\(''\); return; \}[^\n]*\n {10}updateMine\(storage, reel\.id, \{ name \}\);\n {10}done\('Renamed\.'\);/, 'said only of a name that changed');
  });
});
