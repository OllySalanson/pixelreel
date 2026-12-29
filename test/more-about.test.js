// "Ask more about your last reel", ticked in the home page's box, over a sign-in or a payment on the way: what is asked is about that reel for as long as
// the tick says so, and about none once it does not. A page of the box at a time, as somebody goes from one to the next, in this tab.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { startNotes } from '../site/js/notes.js';
import { MINE_LEARNT } from '../site/js/mine.js';
import { claimWanted, forgetWords, tabWord, WORDS_FORGOTTEN } from '../site/js/unsent.js';
import { holdsWords } from './small-page.js';

const REEL = 'thereelitasksmoreabout', MINUTE = 60_000;
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const until = async (there) => { for (const end = Date.now() + 5000; !there() && Date.now() < end;) await wait(5); };
const refuse = (status, body) => async () => Response.json(body, { status });
const SIGN_UP = refuse(401, { error: 'Make a free account to make more.', signup: true }), USED_UP = refuse(429, { error: 'You have made all your new reels.', full: true, account: true }), BUSY = refuse(503, { error: 'Pixel Reel is busy.', busy: true, full: true });

const store = () => {
  const kept = new Map();
  return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key), key: (i) => [...kept.keys()][i], get length() { return kept.size; } };
};

/** The home page with the box on it, for whoever has watched a reel of theirs. `answers` are what the service says to each ask, the last of them again after that. */
function home({ local, session, hash = '', answers, beside = null }) {
  const parts = {}, heard = {}, sent = [], checks = [];
  const part = (id) => ({
    id, value: '', placeholder: '', textContent: '', className: '', hidden: false, disabled: false, checked: false, title: '', dataset: {}, style: { setProperty() {}, removeProperty() {} }, scrollHeight: 40, offsetHeight: 40, attrs: {},
    classList: { toggle() {}, add() {}, remove() {} }, setAttribute(name, value) { this.attrs[name] = value; }, getAttribute(name) { return this.attrs[name] ?? null; }, hasAttribute: () => false, toggleAttribute() {}, closest: () => null,
    querySelector: () => null, querySelectorAll: () => [], getClientRects: () => [], getBoundingClientRect: () => ({ top: 0, bottom: 0, height: 0 }), ...holdsWords, append() {}, remove() {}, focus() {}, select() {}, scrollIntoView() {},
    showModal() {}, close() {}, contains: () => false, replaceWith() {}, get parentElement() { return this.up ??= part('up'); }, addEventListener(type, fn) { (heard[`${id}:${type}`] ??= []).push(fn); }
  });
  for (const id of ['', '-list', '-add', '-box', '-mic', '-make', '-says', '-file', '-files', '-check', '-more', '-more-on']) parts[`mynotes${id}`] = part(`mynotes${id}`);
  for (const id of ['-paper', '-cross', '-link']) parts[`mynotes${id}`] = { ...part(id), content: { firstElementChild: { cloneNode: () => part('drawn') } } };
  const given = {
    localStorage: local, sessionStorage: session, location: { hash, pathname: '/', search: '', host: 'reels.example', assign() {}, reload() {} }, history: { replaceState() {} }, navigator: { onLine: true, languages: ['en-GB'] },
    document: { getElementById: (id) => parts[id] ?? (id.startsWith('account') ? (parts[id] = part(id)) : null), querySelector: () => null, querySelectorAll: () => [], createElement: part, documentElement: { dataset: { door: '1x00000000000000000000AA' }, toggleAttribute() {} },
      addEventListener(type, fn) { (heard[`doc:${type}`] ??= []).push(fn); }, readyState: 'complete', body: parts.mynotes, activeElement: null, visibilityState: 'visible', hidden: false, head: { append() {} } },
    getComputedStyle: () => ({ visibility: 'visible' }), matchMedia: () => ({ matches: false, addEventListener() {} }), MutationObserver: class { observe() {} }, addEventListener: (type, fn) => { (heard[`window:${type}`] ??= []).push(fn); },
    fetch: async (path, init = {}) => { if (path !== '/try' || !init.body) return new Response('{}'); sent.push(JSON.parse(init.body)); return answers[Math.min(sent.length, answers.length) - 1](); },
    turnstile: { render: (at, how) => checks.push({ ...how, at }) - 1, reset() {}, execute(which) { (checks[which] ?? checks.find(({ at }) => at === which)).callback('token'); } }   // the box has one, and the account's panel another
  };
  for (const [name, value] of Object.entries(given)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  if (beside) { parts.watch = part('watch'); parts.watch.dataset.state = beside; }   // or a reel's page, as it was drawn, before the reel itself has come
  const notes = beside ? startNotes(REEL) : startNotes('make', { first: true });
  if (!beside) notes.ready();
  const press = async () => { const asks = sent.length; for (const fn of heard['mynotes-add:submit']) await fn({ preventDefault() {} }); await until(() => sent.length > asks); await wait(30); };
  parts['mynotes-add'].requestSubmit = press;
  return {
    press, ready: () => notes.ready(), says: () => parts['mynotes-says'].textContent, type(words) { parts['mynotes-box'].value = words; for (const fn of heard['mynotes-box:input'] ?? []) fn({}); },
    tick(on) { parts['mynotes-more-on'].checked = on; for (const fn of heard['mynotes-more-on:change']) fn({}); },
    async signedIn(makes = true) { const asks = sent.length; claimWanted(tabWord(session), local, session); for (const fn of heard['window:pixelreel-account'] ?? []) fn({ detail: { signedIn: true, here: true } }); await (makes ? until(() => sent.length > asks) : wait(200)); await wait(30); },
    signedOut() { local.removeItem('pixelreel-mine'); forgetWords(local, { tab: session }); for (const fn of heard[`window:${WORDS_FORGOTTEN}`] ?? []) fn({}); },
    learnt() { for (const fn of heard[`doc:${MINE_LEARNT}`] ?? []) fn({}); },
    asked: () => sent.map(({ next = null, notes }) => [next, ...notes]), more: () => (parts['mynotes-more'].hidden ? 'no tick' : parts['mynotes-more-on'].checked)
  };
}

describe('asked beside a finished reel, with a sign-in on the way', () => {
  const NAMES = ['localStorage', 'sessionStorage', 'location', 'history', 'navigator', 'document', 'getComputedStyle', 'matchMedia', 'MutationObserver', 'addEventListener', 'fetch', 'turnstile'];
  let were;
  beforeEach(() => { were = NAMES.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]); });
  afterEach(() => { for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; } });

  it('is made as they come back, whether who they are is known before the reel has come or after', async () => {
    // Make it says "Press again in a moment." beside a reel still being made; a page not told yet that its reel was made said so of what they had signed in for, and dropped it (25 Dec 2026)
    for (const first of ['who they are', 'the reel']) {
      const local = store(), session = store();
      local.setItem('pixelreel-mine', JSON.stringify([{ id: REEL, title: 'Why is the sky blue?', key: 'k'.repeat(22), made: Date.now() - 2 * MINUTE, seen: Date.now() - MINUTE }]));
      const page = home({ local, session, beside: 'ready', answers: [SIGN_UP] });
      page.ready();
      page.type('And red at night?');
      await page.press();
      const back = home({ local, session, beside: 'ready', answers: [BUSY] });
      if (first === 'the reel') back.ready();
      await back.signedIn();
      assert.deepEqual([page.asked(), back.asked()], [[[REEL, 'And red at night?']], [[REEL, 'And red at night?']]], `${first} first`);
    }
  });
});

describe('asked as more about a reel, with a sign-in or a payment on the way', () => {
  const NAMES = ['localStorage', 'sessionStorage', 'location', 'history', 'navigator', 'document', 'getComputedStyle', 'matchMedia', 'MutationObserver', 'addEventListener', 'fetch', 'turnstile'], real = Date.now;
  let were, local, session;
  beforeEach(() => {
    were = NAMES.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    local = store(); session = store();
    local.setItem('pixelreel-mine', JSON.stringify([{ id: REEL, title: 'Why leap years?', key: 'k'.repeat(22), made: Date.now() - 2 * MINUTE, seen: Date.now() - MINUTE }]));
  });
  afterEach(() => { Date.now = real; for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; } });
  const later = (minutes) => { Date.now = () => real() + minutes * MINUTE; };

  it('is about it still, however long it took to pay', async () => {
    const page = home({ local, session, answers: [USED_UP] });
    page.type('And in winter?');
    page.tick(true);
    await page.press();
    later(12);   // and it is offered for ten minutes only
    const back = home({ local, session, hash: '#paid=yes', answers: [BUSY] });
    assert.equal(back.more(), true, 'and is seen to be');
    await back.press();
    assert.deepEqual([page.asked(), back.asked()], [[[REEL, 'And in winter?']], [[REEL, 'And in winter?']]]);
  });

  it('is about none, paid for, where the tick was taken out and something else asked', async () => {
    const page = home({ local, session, answers: [USED_UP] });
    page.type('And in winter?');
    page.tick(true);
    await page.press();
    page.tick(false);
    page.type('Why is the sea salty?');
    await page.press();
    const back = home({ local, session, hash: '#paid=yes', answers: [BUSY] });
    await back.press();
    assert.deepEqual(back.asked(), [[null, 'Why is the sea salty?']], 'it was sent as more about the reel of the ask before');
  });

  it('is about none, paid for, where the tick was taken out and Make it not pressed again', async () => {
    const page = home({ local, session, answers: [USED_UP] });
    page.type('And in winter?');
    page.tick(true);
    await page.press();
    page.tick(false);
    page.type('Why is the sea salty?');
    const back = home({ local, session, hash: '#paid=yes', answers: [BUSY] });
    back.type('Why is the sea salty?');
    await back.press();
    assert.deepEqual(back.asked(), [[null, 'Why is the sea salty?']]);
  });

  it('is about none of the last one\'s reels, once they have signed out on the open page, here or in another tab', async () => {
    for (const leaves of [(page) => page.signedOut(), (page) => { local.removeItem('pixelreel-mine'); page.learnt(); }]) {
      local.setItem('pixelreel-mine', JSON.stringify([{ id: REEL, title: 'Why leap years?', key: 'k'.repeat(22), made: Date.now() - 2 * MINUTE, seen: Date.now() - MINUTE }]));
      const page = home({ local, session, answers: [USED_UP] });
      page.type('And in winter?');
      page.tick(true);
      await page.press();
      leaves(page);
      page.type('Why is the sea salty?');
      await page.press();
      assert.deepEqual(page.asked().at(-1), [null, 'Why is the sea salty?']);
    }
    const next = home({ local, session, hash: '#paid=yes', answers: [BUSY] });
    assert.equal(next.more(), 'no tick', 'nor for whoever pays here next');
  });

  it('shows the tick after a sign-in, so that nothing asked next is about a reel nobody can see it is', async () => {
    const page = home({ local, session, answers: [SIGN_UP] });
    page.type('And in winter?');
    page.tick(true);
    await page.press();
    later(11);
    const back = home({ local, session, answers: [BUSY] });
    assert.equal(back.more(), 'no tick');
    await back.signedIn();
    assert.deepEqual([back.asked(), back.more()], [[[REEL, 'And in winter?']], true]);
    back.tick(false);
    back.type('Why is the sea salty?');
    await back.press();
    assert.deepEqual(back.asked().at(-1), [null, 'Why is the sea salty?']);
  });

  it('waits for their press again where the tick was taken out while their email was on its way', async () => {
    const page = home({ local, session, answers: [SIGN_UP, BUSY] });
    page.type('Why is the sea salty?');
    page.tick(true);
    await page.press();
    page.tick(false);
    await page.signedIn(false);
    assert.deepEqual([page.asked().length, page.more()], [1, false], 'signing in ticked it again, and sent it');
    await page.press();
    assert.deepEqual(page.asked().at(-1), [null, 'Why is the sea salty?']);
  });
});
