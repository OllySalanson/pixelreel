// What somebody typed and did not send: kept for them for a day, and never for whoever is next at that device (site/js/unsent.js).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, describe, it } from 'node:test';
import { askedHere, helpHere, keepFileKind, keepHelp, keepSaid, keepWanted, readNotes, saidFor, sentFirst, settleAsked, writeNotes } from '../site/js/notes.js';
import { keepYou } from '../site/js/looks.js';
import { YOU } from '../site/js/stored.js';
import { keepTogether } from '../site/js/together.js';
import { claimWords, dropOldWords, FORGOTTEN, forgetWords, keepWords, onForgotten, TAB_WORDS_AT, WORDS_AT, WORDS_FORGOTTEN, WORDS_KEEP_MS, wordsAt } from '../site/js/unsent.js';

const SECRET = 'How do I tell my daughter that I have lost my job', HOUR = 3600_000, NOW = Date.parse('2026-12-24T22:00:00Z');
/** What a browser keeps for a site, as its own does: getItem, setItem, removeItem, key and length. */
const store = () => {
  const kept = new Map();
  return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => { kept.set(key, String(value)); }, removeItem: (key) => { kept.delete(key); }, key: (i) => [...kept.keys()][i] ?? null, get length() { return kept.size; }, all: () => [...kept.entries()].map(([key, value]) => `${key}=${value}`).join('\n') };
};
const box = `${WORDS_AT.box}make`;

describe('words typed and never sent', () => {
  let device, tab;
  beforeEach(() => { device = store(); tab = store(); });

  it('are there an hour later, and gone in a day, from the box and from the device', () => {
    keepWords(device, box, [SECRET], { now: NOW });
    assert.deepEqual(wordsAt(device, box, NOW + HOUR), [SECRET]);
    dropOldWords(device, NOW + HOUR);
    assert.match(device.all(), /lost my job/);
    assert.deepEqual(wordsAt(device, box, NOW + WORDS_KEEP_MS), []);
    dropOldWords(device, NOW + WORDS_KEEP_MS);
    assert.equal(device.length, 0);
  });

  it('keep their own day, however often a page with them is opened, and a new one as they are changed', () => {
    keepWords(device, box, [SECRET], { now: NOW });
    keepWords(device, box, [SECRET], { now: NOW + 23 * HOUR });   // a page opened again writes down what it has
    assert.deepEqual(wordsAt(device, box, NOW + 25 * HOUR), []);
    keepWords(device, box, [`${SECRET}?`], { now: NOW + 23 * HOUR });
    assert.deepEqual(wordsAt(device, box, NOW + 25 * HOUR), [`${SECRET}?`]);
  });

  it('go where no day was ever kept with them, as before 24 December 2026, or one that has not come yet', () => {
    device.setItem(box, JSON.stringify([SECRET]));
    assert.deepEqual(wordsAt(device, box, NOW), []);
    keepWords(device, `${WORDS_AT.asked}x`, [SECRET], { now: NOW + HOUR });
    dropOldWords(device, NOW);
    assert.equal(device.length, 0);
  });

  it('all go as somebody signs out, from every drawer of the device and of the tab, and the rest of what it keeps stays', () => {
    device.setItem('pixelreel-comfort', '{"size":"3"}');
    writeNotes(device, 'aB3_efgh-jklmnopqrstuv', [`${SECRET}, beside a reel`]);
    keepYou(device, 'f1');   // who they said they are, for the reels (Which one is you?)
    assert.equal(device.getItem(YOU), 'f1');
    sentFirst(device, 'made', [`${SECRET}, asked`]);
    settleAsked(device, 'made', false);
    sentFirst(device, 'other', [`${SECRET}, being made`]);
    keepWanted(device, 'make', { words: SECRET, own: tab });
    keepSaid(tab, 'other', [SECRET]);
    keepFileKind(tab, 'make', 'pdf');
    assert.equal(saidFor(tab, device, 'other'), SECRET);
    writeNotes(device, 'make', [`${SECRET}, on the home page`]);
    for (const place of Object.values(WORDS_AT)) assert.match(device.all(), new RegExp(`^${place}.*lost my job`, 'm'), `${place} had them`);
    let told = 0;
    const heard = () => { told++; };
    globalThis.dispatchEvent = (event) => { assert.equal(event.type, WORDS_FORGOTTEN); heard(); };
    try { forgetWords(device, { tab, now: NOW }); } finally { delete globalThis.dispatchEvent; }
    assert.equal(device.all(), `pixelreel-comfort={"size":"3"}\n${FORGOTTEN}=${NOW}`);
    assert.doesNotMatch(tab.all(), /lost my job|pdf/);
    assert.equal(told, 1, 'and the page is told');
    assert.deepEqual([readNotes(device, 'make'), askedHere(device, 'other'), saidFor(tab, device, 'other')], [[], false, '']);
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

  it('go with the account they were typed under, as another signs in over it, and a question typed before signing in is still there to make', async () => {
    const answers = (of) => async () => Response.json({ of, reels: [], gone: [] });
    writeNotes(device, 'make', [SECRET]);
    await keepTogether(device, { ask: answers('dad') });   // he signs in, and what he had typed is his
    writeNotes(device, 'make', [SECRET]);
    keepWords(device, `${WORDS_AT.box}beside`, ['Why do cats purr?'], { theirs: false });   // hers, before she signs in
    await keepTogether(device, { ask: answers('ella') });
    assert.deepEqual([readNotes(device, 'make'), readNotes(device, 'beside')], [[], ['Why do cats purr?']]);
    await keepTogether(device, { ask: answers('ella') });
    assert.deepEqual(readNotes(device, 'beside'), ['Why do cats purr?'], 'and not as she comes back');
    claimWords(device);
    assert.match(device.getItem(`${WORDS_AT.box}beside`), /"theirs":true/);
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
      device.setItem(FORGOTTEN, '3 theirs');
      heard.storage({ key: FORGOTTEN, newValue: '3 theirs' });
      assert.deepEqual([emptied, whose, tab.length], [3, true, 1], 'as somebody signs in over another, what this tab asked is their own');
    } finally { delete globalThis.addEventListener; }
  });

  it('are kept nowhere this does not know of, and the browser is not to put them back by itself', () => {
    const at = new URL('../site/js/', import.meta.url), known = [...Object.values(WORDS_AT), ...Object.values(TAB_WORDS_AT)];
    for (const name of readdirSync(at).filter((file) => file.endsWith('.js') && file !== 'unsent.js')) {
      const text = readFileSync(new URL(name, at), 'utf8');
      for (const place of known) assert.ok(!text.includes(`'${place}`) && !text.includes(`\`${place}`), `${name} spells ${place} itself: it is WORDS_AT's`);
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
      dropOldWords(none);
      claimWords(none);
      forgetWords(none, { tab: none });
    }
  });
});
