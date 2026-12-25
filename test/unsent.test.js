// What somebody typed and did not send: kept for them in their own tab, and never for whoever is next at that device (site/js/unsent.js).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { askedHere, broughtOn, forgetAsked, helpHere, keepFileKind, keepHelp, keepSaid, keepShort, keepWanted, readNotes, saidFor, sentFirst, settleAsked, writeNotes } from '../site/js/notes.js';
import { keepYou } from '../site/js/looks.js';
import { YOU } from '../site/js/stored.js';
import { keepTogether } from '../site/js/together.js';
import { claimWords, dropOldWords, FORGOTTEN, forgetWords, keepWords, onForgotten, SIGN_IN_KEEP_MS, TAB_WORDS_AT, WANTED, WORDS_FORGOTTEN, WORDS_KEEP_MS, wordsAt } from '../site/js/unsent.js';

const SECRET = 'How do I tell my daughter that I have lost my job', HOUR = 3600_000, NOW = Date.parse('2026-12-24T22:00:00Z');
/** What a browser keeps for a site, as its own does: getItem, setItem, removeItem, key and length. */
const store = () => {
  const kept = new Map();
  return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => { kept.set(key, String(value)); }, removeItem: (key) => { kept.delete(key); }, key: (i) => [...kept.keys()][i] ?? null, get length() { return kept.size; }, all: () => [...kept.entries()].map(([key, value]) => `${key}=${value}`).join('\n') };
};
const box = `${TAB_WORDS_AT.box}make`;

describe('words typed and never sent', () => {
  let device, tab;
  beforeEach(() => { device = store(); tab = store(); globalThis.localStorage = device; });
  afterEach(() => { delete globalThis.localStorage; });

  it('are kept in the tab they were typed in and nowhere on the device, and gone from there in a day', () => {
    // a child typed about their uncle on the family's tablet, thought better of it, and it was in the box for whoever opened Pixel Reel next (24 Dec 2026)
    writeNotes(tab, 'make', [SECRET]);
    sentFirst(tab, 'made', [SECRET]);
    settleAsked(tab, 'made', false);
    assert.equal(device.length, 0);
    keepWords(tab, box, [SECRET], { now: NOW });
    assert.deepEqual(wordsAt(tab, box, NOW + HOUR), [SECRET], 'the page opened again, or come back to from Prices, has them');
    assert.deepEqual(wordsAt(store(), box, NOW + HOUR), [], 'another tab has not');
    dropOldWords(tab, NOW + HOUR, device);
    assert.match(tab.all(), /lost my job/);
    assert.deepEqual(wordsAt(tab, box, NOW + WORDS_KEEP_MS), []);
    dropOldWords(tab, NOW + WORDS_KEEP_MS, device);
    assert.equal(tab.getItem(box), null);
  });

  it('keep their own day, however often a page with them is opened, and a new one as they are changed', () => {
    keepWords(tab, box, [SECRET], { now: NOW });
    keepWords(tab, box, [SECRET], { now: NOW + 23 * HOUR });   // a page opened again writes down what it has
    assert.deepEqual(wordsAt(tab, box, NOW + 25 * HOUR), []);
    keepWords(tab, box, [`${SECRET}?`], { now: NOW + 23 * HOUR });
    assert.deepEqual(wordsAt(tab, box, NOW + 25 * HOUR), [`${SECRET}?`]);
  });

  it('that were kept on the device before 24 December 2026 go from it as any page opens, and a press that waited too long for its sign-in', () => {
    device.setItem(box, JSON.stringify({ at: NOW, words: [SECRET] }));
    device.setItem(`${TAB_WORDS_AT.asked}x`, JSON.stringify([SECRET]));
    device.setItem(TAB_WORDS_AT.unmade, JSON.stringify([SECRET]));
    device.setItem('pixelreel-comfort', '{"size":"3"}');
    keepWanted(device, 'make', { notes: ['Why do cats purr?'], own: tab, now: NOW });
    dropOldWords(tab, NOW + SIGN_IN_KEEP_MS, device);
    assert.doesNotMatch(device.all(), /lost my job/);
    assert.match(device.all(), /cats purr/, 'whoever pressed it may still be at their email');
    dropOldWords(tab, NOW + SIGN_IN_KEEP_MS + 1, device);
    assert.equal(device.all(), 'pixelreel-comfort={"size":"3"}');
  });

  // from a reader of the code, 25 Dec 2026: the pages where they pay let go of the note as they opened, and the home page's box was empty
  it('are in the box they come back to from paying, whatever pages opened on the way', () => {
    const reel = 'aB3_efgh-jklmnopqrstuv', asked = ['Can a boat have the same name as mine?'];
    writeNotes(tab, reel, asked);
    keepShort(tab, reel);
    dropOldWords(tab, Date.now(), device);
    dropOldWords(tab, Date.now(), device);
    assert.deepEqual([broughtOn(tab, 'make'), readNotes(tab, 'make')], [{ id: reel, notes: asked }, asked]);
  });

  it('all go as somebody signs out, from the device and from the tab, and the rest of what it keeps stays', () => {
    device.setItem('pixelreel-comfort', '{"size":"3"}');
    writeNotes(tab, 'aB3_efgh-jklmnopqrstuv', [`${SECRET}, beside a reel`]);
    keepYou(device, 'f1');   // who they said they are, for the reels (Which one is you?)
    assert.equal(device.getItem(YOU), 'f1');
    sentFirst(tab, 'made', [`${SECRET}, asked`]);
    settleAsked(tab, 'made', false);
    sentFirst(tab, 'other', [`${SECRET}, being made`]);
    keepWanted(device, 'make', { notes: [SECRET], own: tab });
    keepSaid(tab, 'other', [SECRET]);
    keepShort(tab, 'make', Date.now(), 'other');   // what it was about, for once they have paid
    keepFileKind(tab, 'make', 'pdf');
    keepHelp(tab, 'other', { says: SECRET });
    keepWords(tab, `${TAB_WORDS_AT.early}make`, [`${SECRET}, before the box was awake`]);
    keepWords(tab, `${TAB_WORDS_AT.line}other`, ['0', `${SECRET}, in a line half changed`]);
    keepWords(tab, `${TAB_WORDS_AT.slip}other`, [`${SECRET}, in a line of a letter`]);
    assert.equal(saidFor(tab, 'other'), SECRET);
    writeNotes(tab, 'make', [`${SECRET}, on the home page`]);
    for (const place of Object.values(TAB_WORDS_AT)) assert.match(tab.all(), new RegExp(`^${place}`, 'm'), `${place} had something`);
    let told = 0;
    globalThis.dispatchEvent = (event) => { assert.equal(event.type, WORDS_FORGOTTEN); told++; };
    const now = Date.now();
    try { forgetWords(device, { tab, now }); } finally { delete globalThis.dispatchEvent; }
    assert.equal(device.all(), `pixelreel-comfort={"size":"3"}\n${FORGOTTEN}=${now}`);
    assert.doesNotMatch(tab.all(), /lost my job|\bpdf\b/);   // a word by itself: the mark put on a tab is made by chance, and one ended in those three letters
    assert.equal(told, 1, 'and the page is told');
    assert.deepEqual([readNotes(tab, 'make'), askedHere(tab, 'other'), saidFor(tab, 'other')], [[], false, '']);
  });

  it('go with a sign out from a tab that slept through it, or was on a page with no box, and what is typed after it stays', () => {
    keepWords(tab, box, [SECRET], { now: NOW });
    forgetWords(device, { tab: store(), now: NOW + HOUR });   // in another tab
    assert.deepEqual(wordsAt(tab, box, NOW + 2 * HOUR), []);
    forgetWords(device, { theirs: true, tab: store(), now: NOW + 2 * HOUR });
    assert.deepEqual(wordsAt(tab, box, NOW + 2 * HOUR), [], 'nor do they come back as somebody signs in over another');
    dropOldWords(tab, NOW + 2 * HOUR, device);
    assert.equal(tab.length, 0);
    keepWords(tab, box, ['Why do cats purr?'], { now: NOW + 3 * HOUR });
    assert.deepEqual(wordsAt(tab, box, NOW + 4 * HOUR), ['Why do cats purr?']);
  });

  it('take who to ring about them too, which was kept for their reel in its own tab', () => {
    const help = { says: 'Ask National Debtline, free. {0808 808 4000}', page: null, unchecked: true };
    keepHelp(tab, 'mine', help);
    assert.deepEqual([helpHere(tab, 'mine'), helpHere(tab, 'other'), helpHere(null, 'mine')], [help, null, null]);
    forgetWords(device, { tab, now: NOW });
    assert.equal(helpHere(tab, 'mine'), null);
    keepHelp(tab, 'mine', help);
    keepHelp(tab, 'next', undefined);
    assert.equal(helpHere(tab, 'mine'), null, 'nor kept once the next is asked for');
  });

  // from another reader of the site, 25 Dec 2026: whoever sat down next at a library's computer had the whole of a letter pasted there
  it('go from the tab as the reel of a letter pasted in is made, and a question stays, for its own page to be loaded again', () => {
    const letter = 'Dear Mrs Okafor,\nAbout your tenancy at 12 Elm Row.\nYours sincerely, A Bell';
    for (const [words, left] of [[letter, ''], ['how do bees make honey', 'how do bees make honey']]) {
      sentFirst(tab, 'mine', [words]);
      keepSaid(tab, 'mine', [words]);
      settleAsked(tab, 'other', true);
      assert.ok(words.startsWith(saidFor(tab, 'mine').slice(0, 20)));
      settleAsked(tab, 'mine', true);
      assert.equal(saidFor(tab, 'mine'), left);
    }
  });

  it('go from the tab once the page of a reel that showed who to ring has read them', () => {
    sentFirst(tab, 'mine', [SECRET]);
    keepSaid(tab, 'mine', [SECRET]);
    forgetAsked(tab, 'other');
    assert.equal(saidFor(tab, 'mine'), SECRET, 'another reel is nothing to do with it');
    forgetAsked(tab, 'mine');
    assert.equal(tab.length, 0);
    assert.deepEqual(settleAsked(tab, 'mine', false), [], 'and they are not put back in the home page\'s box');
  });

  it('go with the account they were typed under, as another signs in over it, and a question typed before signing in is still there to make', async () => {
    const answers = (of) => async () => Response.json({ of, reels: [], gone: [] }), wait = () => new Promise((done) => setTimeout(done, 3));
    const other = store();   // another tab of his, left open
    globalThis.sessionStorage = tab;
    try {
      writeNotes(tab, 'make', [SECRET]);
      await keepTogether(device, { ask: answers('dad') });   // he signs in, and what he had typed is his
      keepWords(other, box, [SECRET], { theirs: true });
      await wait();
      keepWords(tab, `${TAB_WORDS_AT.box}beside`, ['Why do cats purr?'], { theirs: false });   // hers, before she signs in
      await keepTogether(device, { ask: answers('ella') });
      assert.deepEqual([readNotes(tab, 'make'), readNotes(tab, 'beside'), readNotes(other, 'make')], [[], ['Why do cats purr?'], []]);
      await keepTogether(device, { ask: answers('ella') });
      assert.deepEqual(readNotes(tab, 'beside'), ['Why do cats purr?'], 'and not as she comes back');
      assert.match(tab.getItem(`${TAB_WORDS_AT.box}beside`), /"theirs":\d/);
    } finally { delete globalThis.sessionStorage; }
  });

  it('empty the box of every page that shows them: this one, another tab, and one kept whole for the Back button', () => {
    const heard = {};
    globalThis.addEventListener = (type, work) => { heard[type] = work; };
    try {
      let emptied = 0;
      let whose = null;
      onForgotten(({ theirs }) => { emptied++; whose = theirs; }, device, tab);
      heard.storage({ key: 'pixelreel-voice', newValue: 'peter' });
      heard.pageshow({ persisted: true });
      heard[WORDS_FORGOTTEN]();
      assert.equal(emptied, 0, 'nothing has been let go of');
      device.setItem(FORGOTTEN, '1');
      tab.setItem(TAB_WORDS_AT.said, SECRET);
      heard.storage({ key: FORGOTTEN, newValue: '1' });
      assert.deepEqual([emptied, tab.length], [1, 0]);
      heard.pageshow({ persisted: true });
      assert.equal(emptied, 1, 'once for each');
      device.setItem(FORGOTTEN, '2');
      heard.pageshow({ persisted: false });
      assert.equal(emptied, 1, 'a page opened afresh reads what is kept');
      heard.pageshow({ persisted: true });
      assert.deepEqual([emptied, whose], [2, false]);
      tab.setItem(TAB_WORDS_AT.said, 'Why do cats purr?');
      device.setItem(FORGOTTEN, '3 theirs 2');
      heard.storage({ key: FORGOTTEN, newValue: '3 theirs 2' });
      assert.deepEqual([emptied, whose, tab.length], [3, true, 1], 'as somebody signs in over another, what this tab asked is their own');
    } finally { delete globalThis.addEventListener; }
  });

  it('are kept nowhere this does not know of, and the browser is not to put them back by itself', () => {
    const at = new URL('../site/js/', import.meta.url), known = [WANTED, ...Object.values(TAB_WORDS_AT)];
    for (const name of readdirSync(at).filter((file) => file.endsWith('.js') && file !== 'unsent.js')) {
      const text = readFileSync(new URL(name, at), 'utf8');
      const early = name === 'boot.js' ? [TAB_WORDS_AT.early, TAB_WORDS_AT.file, TAB_WORDS_AT.asked] : [];   // read before anything can be brought in: test/early-press.test.js has it keep them as they are looked for here
      for (const place of known.filter((one) => !early.includes(one))) assert.ok(!text.includes(`'${place}`) && !text.includes(`\`${place}`), `${name} spells ${place} itself: it is unsent.js's`);
    }
    assert.match(readFileSync(new URL('door.js', at), 'utf8'), /mark\(false\);\n\s+forgetWords\(\);/, 'signing out, and closing the account');
    assert.match(readFileSync(new URL('../service/site.mjs', import.meta.url), 'utf8'), /<textarea class="mynotes-box" id="mynotes-box" rows="1" autocomplete="off"/, 'a page gone back to had them in the box again');
    assert.match(readFileSync(new URL('../service/site.mjs', import.meta.url), 'utf8'), /<form class="mynotes-add" id="mynotes-add" autocomplete="off">/, 'and in Safari, which looks only at the form');
  });

  it('never stop a page in a browser that keeps nothing', () => {
    const refuses = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() { throw new Error('no'); }, key() { throw new Error('no'); }, get length() { throw new Error('no'); } };
    for (const none of [refuses, null]) {
      assert.deepEqual(wordsAt(none, box), []);
      assert.equal(keepWords(none, box, [SECRET]), false);
      dropOldWords(none, NOW, none);
      claimWords(none);
      forgetWords(none, { tab: none });
    }
  });
});
