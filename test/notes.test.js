import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sitePage } from '../service/site.mjs';
import { describe, it } from 'node:test';
import { EFFORT_KEPT, EFFORT_SAYS, EFFORT_WORDS, EFFORTS, NOTE_MAX, NOTES_MAX, readEffort, TEXT_MAX } from '../site/js/given.js';
import { ASKED_MAX, askedFor, canMake, cutShort, FILE_SAYS, grownTo, keyAfter, MOST_LINES, NEWEST_MS, newestMade, noteRequest, ONE_FILE_SAYS, readNotes, rememberTried, sentFirst, settleAsked, speechHere, startsNote, makesReel, clearOfKeyboard, KEYBOARD_LEAST, takesKeys, tidyNote, writeNotes, writtenIn } from '../site/js/notes.js';

/** A stand-in for the browser's own storage. */
const storage = () => {
  const kept = new Map();
  return { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k), kept };
};

describe('My notes', () => {
  it('keeps each reel\'s notes apart on the device, and forgets them when there are none', () => {
    const s = storage();
    assert.deepEqual(readNotes(s, 'a'), []);
    assert.equal(writeNotes(s, 'a', ['why red?', 'and Mars']), true);
    assert.deepEqual(readNotes(s, 'a'), ['why red?', 'and Mars']);
    assert.deepEqual(readNotes(s, 'b'), []);
    writeNotes(s, 'a', []);
    assert.equal(s.kept.size, 0);
  });

  it('takes the make page\'s notes off it once their reel is asked for, and puts them back if it is not made', () => {
    const s = storage();
    writeNotes(s, 'make', ['council tax bands']);
    sentFirst(s, 'r1', ['council tax bands']);
    assert.deepEqual(readNotes(s, 'make'), [], 'the next reel made there is not about this one too');
    settleAsked(s, 'r1', true);
    assert.equal(s.kept.size, 0, 'made: nothing is left behind');
    // asked for, and not made: back they come, before anything written since, and only once
    writeNotes(s, 'make', ['why do cats purr?']);
    sentFirst(s, 'r2', ['why do cats purr?']);
    writeNotes(s, 'make', ['and dogs?']);
    settleAsked(s, 'r2', false);
    assert.deepEqual(readNotes(s, 'make'), ['why do cats purr?', 'and dogs?']);
    settleAsked(s, 'r2', false);
    assert.deepEqual(readNotes(s, 'make'), ['why do cats purr?', 'and dogs?']);
    // a reel not asked for on the make page, or a browser that keeps nothing, changes nothing
    settleAsked(s, 'someone-elses', false);
    assert.deepEqual(readNotes(s, 'make'), ['why do cats purr?', 'and dogs?']);
    // a reel made from something else (a suggestion, or something shared from a phone): the notes it was not made from stay
    writeNotes(s, 'make', ['my own question', 'https://example.com/shared']);
    sentFirst(s, 'r4', ['https://example.com/shared'], ['my own question']);
    assert.deepEqual(readNotes(s, 'make'), ['my own question'], 'only what was sent leaves the page');
    settleAsked(s, 'r4', false);
    assert.deepEqual(readNotes(s, 'make'), ['https://example.com/shared', 'my own question'], 'and comes back beside it if it is not made');
    const refuses = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); }, removeItem: () => { throw new Error('no'); } };
    sentFirst(refuses, 'r3', ['x']);
    settleAsked(refuses, 'r3', false);
    settleAsked(null, 'r3', true);
  });

  it('says what a reel was asked for while it is written, on the device that asked, in a few words on one line', () => {
    const s = storage();
    sentFirst(s, 'r1', ['How does a plane \t stay up? ', 'and a glider?']);
    assert.equal(askedFor(s, 'r1'), 'How does a plane stay up?', 'the first note, on one line');
    const long = 'Explain this letter from the council about my council tax band changing next April please';
    sentFirst(s, 'r2', [' ', long]);
    const said = askedFor(s, 'r2');
    assert.equal(said, 'Explain this letter from the council about my council tax…', 'cut at a word, and said to be cut');
    assert.ok(said.length <= ASKED_MAX + 1);
    sentFirst(s, 'r3', [`https://example.com/${'a'.repeat(80)}`]);
    assert.equal(askedFor(s, 'r3'), `https://example.com/${'a'.repeat(ASKED_MAX - 20)}…`, 'a link with no spaces is cut where it must be');
    assert.match(readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), /\n\.reel-title \{[^}]*overflow-wrap: anywhere;/, 'and breaks anywhere in the player, rather than widen it');
    // nor for writing pasted in, a letter say, whose first words are its greeting and its account number (round 150, Lee):
    // of more than one line, or longer than a request may be, as it is sent (given.js)
    sentFirst(s, 'r5', ['Dear Customer,\n\nAccount number: 4471 2290 18\nYour annual energy statement']);
    assert.equal(askedFor(s, 'r5'), '', 'a letter of many lines');
    sentFirst(s, 'r6', [`My bill went up. ${'It says the standing charge changed. '.repeat(20)}`]);
    assert.equal(askedFor(s, 'r6'), '', 'writing longer than a request may be');
    sentFirst(s, 'r7', [`Why did my bill go up?${' '.repeat(5)}`]);
    assert.equal(askedFor(s, 'r7'), 'Why did my bill go up?', 'a question that ends with spaces is still a question');
    // nothing to say: a photo or a PDF alone, a reel asked for elsewhere, once its page knows how it went, or a browser that keeps nothing
    sentFirst(s, 'r4', []);
    assert.equal(askedFor(s, 'r4'), '');
    assert.equal(askedFor(s, 'someone-elses'), '');
    settleAsked(s, 'r1', true);
    assert.equal(askedFor(s, 'r1'), '');
    assert.equal(askedFor({ getItem: () => '{spoilt' }, 'r1'), '');
    assert.equal(askedFor({ getItem: () => { throw new Error('no'); } }, 'r1'), '');
    assert.equal(askedFor(null, 'r1'), '');
    // the reel's page shows it in place of "Your reel" until Claude names the reel, and not over a name Claude has given
    const watch = readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8');
    assert.match(watch, /const asked = heading\.textContent === WRITING_TITLE \? askedFor\(mine, id\) : '';\n {2}if \(asked\) \{\n {4}heading\.textContent = asked;\n {4}name\.textContent = player\.fitName\(asked\);[^\n]*\n {4}player\.keepNameRoom\(name\.textContent\);\n {2}\}\n {2}name\.removeAttribute\('data-naming'\);[^\n]*\n {2}if \(asked \|\| stage\) tab\(\);/, 'and the room its lines take is kept once the reel has its own name');
    assert.match(watch, /if \(!title \|\| title === heading\.textContent \|\| \(asked && title === WRITING_TITLE\)\) return;/);
  });

  it('keeps Make my next reel out of sight beside a reel still being made, in its place, and there from the start beside one made', () => {
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /make\.disabled = busy \|\| !followable \|\| micBusy;\n {4}panel\.classList\.toggle\('is-followable', followable\);/);
    // out of sight from the first moment, by the state the page was drawn with, which the script never changes, and keeping its
    // room, so nothing moves when it comes (out of the page's flow, the box above it jumped a button's height once the reel was made)
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n#watch:not\(\[data-state="ready"\]\) \.mynotes:not\(\.is-followable\) :is\(\.mynotes-draw, \.mynotes-make\) \{ visibility: hidden; \}/);
    const reel = (state) => sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reelstate: state, reeltitle: 'Tea', here: 'on' } });
    for (const state of ['writing', 'ready']) assert.match(reel(state), new RegExp(`<div class="wrap watch-in" id="watch" data-watch="abc" data-state="${state}"[^>]*>[\\s\\S]*<button class="btn btn-gold mynotes-make" id="mynotes-make" type="button"`));
    assert.doesNotMatch(readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8'), /dataset\.state =(?!=)/);   // it is read, never set
    // the make page has no reel to wait for
    assert.doesNotMatch(sitePage('make', 'https://reels.example', { values: { here: 'on' } }), /id="watch"/);
  });

  it('copes with a browser that keeps nothing, or with what it kept being spoilt', () => {
    const refuses = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); }, removeItem: () => {} };
    assert.deepEqual(readNotes(refuses, 'a'), []);
    assert.equal(writeNotes(refuses, 'a', ['x']), false);
    assert.deepEqual(readNotes(null, 'a'), []);
    const s = storage();
    s.setItem('pixelreel-notes:a', '{oops');
    assert.deepEqual(readNotes(s, 'a'), []);
    s.setItem('pixelreel-notes:a', JSON.stringify(['ok', 7, '  ', ...Array(NOTES_MAX).fill('more')]));
    assert.deepEqual(readNotes(s, 'a'), ['ok', ...Array(NOTES_MAX - 1).fill('more')]);
  });

  it('keeps a note on one line, no longer than a note may be', () => {
    assert.equal(tidyNote('  why\n is it   red? '), 'why is it red?');
    assert.equal(tidyNote('x'.repeat(NOTE_MAX + 9)).length, NOTE_MAX);
    assert.equal(tidyNote(undefined), '');
    // on the make page a note may be a pasted transcript: its lines are kept, and it may be as long as a piece of writing
    assert.equal(tidyNote('  Monday:\r\n\r\n\r\n\r\nwe   agreed. ', { first: true }), 'Monday:\n\nwe agreed.');
    assert.equal(tidyNote('x'.repeat(TEXT_MAX + 9), { first: true }).length, TEXT_MAX);
  });

  it('shows one key after the line: the microphone, or the arrow once there are words to add', () => {
    assert.equal(keyAfter({ words: false, hears: true }), 'mic');
    assert.equal(keyAfter({ words: true, hears: true }), 'save', 'the arrow takes the microphone\'s place');
    assert.equal(keyAfter({ words: true, hears: true, listening: true }), 'mic', 'the microphone stays while it is writing what it hears, to be pressed again');
    assert.equal(keyAfter({ words: false, hears: true, listening: true }), 'mic');
    // where nothing can hear, there is no microphone, and no key at all until there are words
    assert.equal(keyAfter({ words: false, hears: false }), null);
    assert.equal(keyAfter({ words: true, hears: false }), 'save');
    assert.equal(keyAfter(), null);
  });

  it('says under a photo or a PDF what happens to it, in the privacy page\'s own words', () => {
    // at the moment someone wary hands over a letter with their account on it (round P10 on a phone, Lee)
    assert.deepEqual(FILE_SAYS, ['It goes to Claude to write your reel.', 'Pixel Reel does not keep it.']);
    const privacy = readFileSync(new URL('../site/pages/privacy.md', import.meta.url), 'utf8').replace(/\s+/g, ' ');
    assert.match(privacy, /what you give it \(your notes, a link, a file or a photo\) is sent to Pixel Reel, and on to Claude, to write the reel\. Pixel Reel does not keep a file or photo you gave it\./);
    // under its name, each sentence whole, and read before its X
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /told\.append\(el\('span', 'whole', FILE_SAYS\[0\]\), ' ', el\('span', 'whole', FILE_SAYS\[1\]\)\);/);
    assert.match(notes, /item\.append\(clipped\.thumb \?\? paper\.content\.firstElementChild\.cloneNode\(true\), words, told, remove\);/);
    // in the room the things to try gave way to, so nothing under it moves; the whole width of its box, under its name
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n\.mynotes-note\.is-file > \.mynotes-file-says \{ grid-row: 2; grid-column: 1 \/ -1;[^}]*white-space: normal;[^}]*text-wrap: balance; color: var\(--mist\); \}/);
    assert.match(css, /@container \(max-width: 16rem\) \{[^}]*\}\n {2}\.mynotes-note\.is-file > p \{ grid-row: 2; grid-column: 1 \/ -1; \}\n {2}\.mynotes-note\.is-file > \.mynotes-file-says \{ grid-row: 3; \}/);
    assert.match(css, /\n\.mynotes\[data-first\] > \.mynotes-try\[hidden\] \{ display: grid !important; visibility: hidden; \}/);
  });

  it('says so when a second photo or PDF takes the place of the first', () => {
    // overnight round 5, someone who makes a reel of every letter and bill: a letter's second page, photographed after its
    // first, left the list saying Photo as before, and the reel was made from the second page alone, without a word
    assert.equal(ONE_FILE_SAYS, 'One photo or PDF for a reel. This one took the place of the first.');
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /const second = Boolean\(clipped\);\n {6}clipped = \{ file: held\.file,/, 'whether one was already there, asked before it is replaced');
    assert.match(notes, /\n {6}draw\(\);\n(?: {6}\/\/[^\n]*\n)+ {6}if \(second\) says\.textContent = ONE_FILE_SAYS;\n/, 'said once the new one is in the list');
    assert.match(notes, /async function clip\(file, \{ andMake = false \} = \{\}\) \{\n {4}says\.textContent = '';/, 'and gone with the next one given');
  });

  it('can make a reel from a note, from a photo or a PDF alone, or from words still in the line', () => {
    assert.ok(!canMake());
    assert.ok(!canMake({ notes: 0, clipped: false, words: false }));
    assert.ok(canMake({ notes: 1 }));
    assert.ok(canMake({ clipped: true }));
    assert.ok(canMake({ words: true }));
  });

  it('sends the notes for the next reel after this one, or for a first, with the photo or PDF clipped to them', () => {
    assert.deepEqual(noteRequest('abc', ['why red?']), { next: 'abc', notes: ['why red?'] });
    assert.deepEqual(noteRequest('abc', ['why red?'], { data: 'JVBERi0=' }), { next: 'abc', notes: ['why red?'], file: { data: 'JVBERi0=' } });
    assert.deepEqual(noteRequest('abc', [], { data: 'JVBERi0=' }), { next: 'abc', notes: [], file: { data: 'JVBERi0=' } }, 'a photo alone is enough');
    // a first reel, from the make page: read by whoever was chosen on this device, in the language chosen last
    const s = storage();
    assert.deepEqual(noteRequest('make', ['tea'], { first: true, storage: s }), { notes: ['tea'] });
    s.setItem('pixelreel-language', 'french');
    assert.deepEqual(noteRequest('make', ['le thé'], { first: true, storage: s, data: '/9j/' }), { notes: ['le thé'], file: { data: '/9j/' }, language: 'french' });
    s.setItem('pixelreel-language', 'english');
    assert.deepEqual(noteRequest('make', ['tea'], { first: true, storage: s }), { notes: ['tea'] });
    assert.deepEqual(noteRequest('make', ['tea'], { first: true }), { notes: ['tea'] }, 'with nowhere to keep a choice');
  });

  it('sends how much drawing was chosen with the notes, only when it is not Medium', () => {
    assert.deepEqual(noteRequest('abc', ['why red?'], { effort: 'medium' }), { next: 'abc', notes: ['why red?'] }, 'the usual is not said');
    assert.deepEqual(noteRequest('abc', ['why red?'], { effort: 'low' }), { next: 'abc', notes: ['why red?'], effort: 'low' });
    assert.deepEqual(noteRequest('abc', [], { data: 'JVBERi0=', effort: 'high' }), { next: 'abc', notes: [], file: { data: 'JVBERi0=' }, effort: 'high' });
    assert.deepEqual(noteRequest('make', ['tea'], { first: true, storage: storage(), effort: 'high' }), { notes: ['tea'], effort: 'high' });
    assert.deepEqual(noteRequest('make', ['tea'], { first: true, effort: 'enormous' }), { notes: ['tea'] }, 'nor anything that is not one of the three');
  });

  it('keeps the drawing chosen on the device, Medium until one is, and has a few plain words for each', () => {
    const s = storage();
    assert.deepEqual(EFFORTS, ['low', 'medium', 'high']);
    assert.equal(readEffort(s), 'medium');
    for (const effort of EFFORTS) { s.setItem(EFFORT_KEPT, effort); assert.equal(readEffort(s), effort); }
    s.setItem(EFFORT_KEPT, 'enormous');
    assert.equal(readEffort(s), 'medium', 'only one of the three');
    assert.equal(readEffort(null), 'medium');
    assert.equal(readEffort({ getItem() { throw new Error('no storage here'); } }), 'medium');
    assert.equal(EFFORT_KEPT, 'pixelreel-draw');
    assert.deepEqual(EFFORT_WORDS, { low: 'Low', medium: 'Medium', high: 'High' });
    // what choosing one says: it starts with its name, so it stands alone when a screen reader says it, and is two lines at most beside a player
    for (const effort of EFFORTS) {
      assert.ok(EFFORT_SAYS[effort].startsWith(`${EFFORT_WORDS[effort]}: `), effort);
      assert.ok(EFFORT_SAYS[effort].length <= 50, `${effort}: ${EFFORT_SAYS[effort].length} letters`);
    }
    // boot.js reads the same key before the page is drawn, and notes.js marks the one chosen and says what it does
    const boot = readFileSync(new URL('../site/js/boot.js', import.meta.url), 'utf8'), notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(boot, /const draw = localStorage\.getItem\('pixelreel-draw'\);\n {4}if \(draw === 'low' \|\| draw === 'high'\) root\.dataset\.draw = draw;/);
    assert.match(notes, /document\.documentElement\.dataset\.draw = chosen;\n {4}for \(const one of draws\) one\.checked = one\.value === chosen;/);
    assert.match(notes, /says\.textContent = EFFORT_SAYS\[chosen\];/);
    assert.match(notes, /body: JSON\.stringify\(noteRequest\(id, given, \{ first, storage, data, effort: drawing\(\) \}\)\)/);
    assert.doesNotMatch(/one\.addEventListener\('change', \(\) => \{[\s\S]*?\n {4}\}\);/.exec(notes)[0], /makeFrom|make\.click/, 'choosing one makes nothing');
  });

  it('hears a note through the browser\'s own speech recognition, but not in Brave, where it never works', () => {
    function Speech() {}
    assert.equal(speechHere({ webkitSpeechRecognition: Speech, navigator: {} }), Speech);
    assert.equal(speechHere({ SpeechRecognition: Speech, navigator: {} }), Speech);
    assert.equal(speechHere({ webkitSpeechRecognition: Speech, navigator: { brave: {} } }), null);
    assert.equal(speechHere({ navigator: {} }), null);
  });

  it('finds everything it looks for on a reel\'s page and the make page', () => {
    const page = sitePage('reel', 'https://reels.example', { values: { reelid: 'abcdefghijklmnopqrstuv', reeltitle: 'Tea' } });
    const make = sitePage('make', 'https://reels.example');
    const lookedIn = (script) => [...readFileSync(new URL(`../site/js/${script}`, import.meta.url), 'utf8').matchAll(/getElementById\('([a-z-]+)'\)/g)].map(([, id]) => id);
    for (const id of lookedIn('watch.js')) assert.ok(page.includes(` id="${id}"`), `watch.js: the page has nothing called ${id}`);
    // the panel is the same on both pages (notesHtml in service/site.mjs); only the way to Claude, and the things to try while it is empty, are the make page's own
    const own = ['make-elsewhere', 'mynotes-try'];
    for (const id of lookedIn('notes.js')) {
      assert.ok(make.includes(` id="${id}"`), `notes.js: the make page has nothing called ${id}`);
      if (!own.includes(id)) assert.ok(page.includes(` id="${id}"`), `notes.js: a reel's page has nothing called ${id}`);
    }
    assert.match(page, /<aside class="mynotes" id="mynotes" aria-labelledby="mynotes-title" hidden>/, 'hidden until the script wakes it');
    assert.match(page, new RegExp(`maxlength="${NOTE_MAX}"`));
  });
});

describe('the things to try on the make page that a reel has been made of', () => {
  const offered = ['Why do cats knead blankets?', 'How does a plane stay up?', 'Why is the sea salty?'];
  const store = (kept) => { const items = new Map(kept === undefined ? [] : [['pixelreel-tried', kept]]); return { items, getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, String(v)) }; };
  const tried = (storage) => JSON.parse(storage.items.get('pixelreel-tried') ?? 'null');

  it('are kept, oldest first, and only the site\'s own words: nothing a visitor wrote', () => {
    const storage = store();
    rememberTried(storage, ['How does a plane stay up?', 'my own question about my landlord'], offered);
    assert.deepEqual(tried(storage), ['How does a plane stay up?']);
    rememberTried(storage, ['Why do cats knead blankets?'], offered);
    rememberTried(storage, ['How does a plane stay up?'], offered);
    assert.deepEqual(tried(storage), ['Why do cats knead blankets?', 'How does a plane stay up?'], 'made again, it is the newest');
  });

  it('keep nothing when none of them was made, drop what is no longer offered, and mend what is not a list', () => {
    const none = store();
    rememberTried(none, ['my own question'], offered);
    assert.equal(none.items.size, 0);
    const old = store(JSON.stringify(['Why is a thing no longer offered?', 'Why is the sea salty?', 7]));
    rememberTried(old, ['How does a plane stay up?'], offered);
    assert.deepEqual(tried(old), ['Why is the sea salty?', 'How does a plane stay up?']);
    for (const broken of ['not json', '{"a":1}']) {
      const storage = store(broken);
      rememberTried(storage, ['Why is the sea salty?'], offered);
      assert.deepEqual(tried(storage), ['Why is the sea salty?'], broken);
    }
    assert.doesNotThrow(() => rememberTried(null, ['Why is the sea salty?'], offered), 'and a browser that keeps nothing just offers the same next time');
  });

  it('are noted once a reel is begun from them, on the make page', () => {
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /rememberMine\(mineStorage\(\), answer\);\n\s+if \(trying\) rememberTried\(storage, given, \[\.\.\.trying\.querySelectorAll\('button\[data-try-note\]'\)\]\.map\(\(one\) => one\.textContent\)\);/);
  });
});

describe('words pasted into the line that do not fit', () => {
  it('says only the start went in, and on a reel where the whole of it can go', () => {
    assert.equal(cutShort(), `A note here can be ${NOTE_MAX} letters, so only the start of that went in. To make a reel of all of it, paste it on the make page.`);
    assert.equal(cutShort(true), 'That is more than 60,000 letters, so only the start of it went in.');
  });
});

describe('the button that makes the reel, above a phone\'s keyboard', () => {
  // overnight round 8, a teenager in a hurry on a phone: the keyboard lay over Make my reel, and each note saved pushed
  // it further under; a chat keeps its send key above the keyboard
  const phone = { viewTop: 0, viewHeight: 367, head: 64 };   // 667 tall, 300 of it keyboard
  it('says how far the page goes up to show it, and no further', () => {
    assert.equal(clearOfKeyboard({ ...phone, boxTop: 322, makeBottom: 498 }), 139, 'its foot, and a little air, above the keyboard');
    assert.equal(clearOfKeyboard({ ...phone, boxTop: 176, makeBottom: 352 }), 0, 'in sight already: nothing moves');
    assert.equal(clearOfKeyboard({ ...phone, boxTop: 176, makeBottom: 359 }), 0, 'touching the air above the keyboard is in sight');
    assert.equal(clearOfKeyboard({ ...phone, boxTop: 176, makeBottom: 360 }), 1);
  });
  it('never sends the line being written in under the top bar', () => {
    assert.equal(clearOfKeyboard({ ...phone, boxTop: 120, makeBottom: 700 }), 48, 'as far as the line allows, with the same air under the bar');
    assert.equal(clearOfKeyboard({ ...phone, boxTop: 70, makeBottom: 700 }), 0, 'the line is at the bar already');
    assert.equal(clearOfKeyboard({ ...phone, head: 0, viewTop: 40, boxTop: 300, makeBottom: 500 }), 101, 'a view the browser has moved down the page counts from where it is');
    assert.equal(clearOfKeyboard(), 0);
  });
  it('is asked for only while the line has the keyboard and a keyboard is up: when it comes, when a note is saved, when the line grows', () => {
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.ok(KEYBOARD_LEAST >= 100 && KEYBOARD_LEAST <= 200, 'more than a browser\'s own bar, less than any keyboard');
    assert.match(notes, /if \(!view \|\| document\.activeElement !== box \|\| view\.height > innerHeight - KEYBOARD_LEAST\) return;/);
    assert.match(notes, /if \(getComputedStyle\(make\)\.visibility === 'hidden'\) return;/, 'not for a button kept out of sight');
    assert.match(notes, /if \(by\) scrollBy\(\{ top: by, behavior: calm\(\) \? 'auto' : 'smooth' \}\);/, 'at once where less motion is asked for');
    assert.match(notes, /view\?\.addEventListener\('resize', aboveKeyboard\);/);
    assert.match(notes, /list\.lastElementChild\?\.scrollIntoView\(\{ block: 'nearest' \}\);\n {4}aboveKeyboard\(\);/);
    assert.match(notes, /box\.addEventListener\('input', \(\) => \{ if \(box\.offsetHeight > tall\) aboveKeyboard\(\); tall = box\.offsetHeight; \}\);/);
    assert.ok(notes.indexOf('settle(); });') < notes.indexOf('if (box.offsetHeight > tall) aboveKeyboard();'), 'asked after the line has grown');
  });
});

describe('typing and pasting anywhere on the page', () => {
  // overnight round 1, a first visit on a laptop: the make page opens with the keyboard nowhere, and a question typed
  // straight away, or a copied link pasted, went nowhere without a word
  it('takes a letter, a figure or a mark as the start of a note, and leaves the browser its own keys', () => {
    for (const key of ['w', 'W', '7', '?', 'é', '😀']) assert.equal(startsNote({ key }), true, key);
    for (const key of [' ', 'Enter', 'Tab', 'Escape', 'ArrowDown', 'F5', 'Backspace', 'Shift', '']) assert.equal(startsNote({ key }), false, key);
    assert.equal(startsNote({ key: 'v', ctrlKey: true }), false, 'Ctrl and V is a paste');
    assert.equal(startsNote({ key: 'l', metaKey: true }), false);
    assert.equal(startsNote({ key: 'd', altKey: true }), false);
    assert.equal(startsNote({ key: 'a', isComposing: true }), false, 'a letter still being put together');
    assert.equal(startsNote(), false);
  });

  // overnight round 7, someone who explains everything: a question typed, then a reach for the mouse to press Make my reel,
  // dozens of times a day; wherever people write to a machine, Ctrl and Enter sends it
  it('takes Ctrl and Enter, or a Mac\'s Command and Enter, as Make my reel, and Enter alone as a note', () => {
    assert.equal(makesReel({ key: 'Enter', ctrlKey: true }), true);
    assert.equal(makesReel({ key: 'Enter', metaKey: true }), true);
    assert.equal(makesReel({ key: 'Enter' }), false, 'a note is saved');
    assert.equal(makesReel({ key: 'Enter', shiftKey: true }), false, 'a new line in the note');
    assert.equal(makesReel({ key: 'Enter', ctrlKey: true, shiftKey: true }), false);
    assert.equal(makesReel({ key: 'Enter', ctrlKey: true, altKey: true }), false);
    assert.equal(makesReel({ key: 'Enter', ctrlKey: true, isComposing: true }), false, 'a letter still being put together');
    assert.equal(makesReel({ key: 'Enter', ctrlKey: true, repeat: true }), false, 'a key held down asks once');
    assert.equal(makesReel({ key: 'm', ctrlKey: true }), false);
    assert.equal(makesReel(), false);
  });

  it('presses Make my reel for it, from the line or the page, and leaves Enter with Ctrl out of saving a note', () => {
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(notes, /if \(e\.key !== 'Enter' \|\| e\.shiftKey \|\| e\.isComposing \|\| e\.ctrlKey \|\| e\.metaKey\) return;/, 'the line does not save it as a note');
    assert.match(notes, /if \(e\.defaultPrevented \|\| !makesReel\(e\) \|\| !usable\(\) \|\| make\.disabled \|\| \(e\.target !== box && takesKeys\(e\.target\)\)\) return;\n {4}e\.preventDefault\(\);\n {4}make\.click\(\);/, 'the button itself is pressed, so what is in the line goes too');
    const site = readFileSync(new URL('../service/site.mjs', import.meta.url), 'utf8');
    assert.match(site, /id="mynotes-make" type="button" aria-keyshortcuts="Control\+Enter Meta\+Enter" disabled>/, 'and the button says so to a screen reader');
  });

  it('leaves alone whatever takes the keyboard itself: somewhere to write, a player, a panel over the page', () => {
    const inside = (found) => ({ closest: (selector) => { assert.match(selector, /textarea.*\.reel.*dialog/); return found ? {} : null; } });
    assert.equal(takesKeys(inside(true)), true);
    assert.equal(takesKeys(inside(false)), false, 'the page itself, a button, a link');
    assert.equal(takesKeys(null), false);
    assert.equal(takesKeys({}), false, 'the page as a whole, which has no closest');
  });

  it('writes what was pasted where the caret is, in place of what was chosen, as far as the line holds', () => {
    assert.deepEqual(writtenIn('', 'https://www.gov.uk/tax-codes'), { value: 'https://www.gov.uk/tax-codes', caret: 28, cut: false });
    assert.deepEqual(writtenIn('why is  blue', 'the sky', { start: 7, end: 7 }), { value: 'why is the sky blue', caret: 14, cut: false });
    assert.deepEqual(writtenIn('why is it blue', 'the sky', { start: 7, end: 9 }), { value: 'why is the sky blue', caret: 14, cut: false });
    assert.deepEqual(writtenIn('abc', 'defgh', { most: 5 }), { value: 'abcde', caret: 5, cut: true }, 'only what fits, and it says so');
    assert.deepEqual(writtenIn('abcde', 'f', { most: 5 }), { value: 'abcde', caret: 5, cut: true });
    assert.deepEqual(writtenIn('abcde', 'xy', { start: 0, end: 5, most: 5 }), { value: 'xy', caret: 2, cut: false }, 'what is chosen makes room');
    assert.equal(writtenIn('', 'x'.repeat(NOTE_MAX + 1)).value.length, NOTE_MAX);
  });

  it('is wired to the whole page, typing on the make page only', () => {
    const js = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(js, /if \(first\) \{\s+document\.addEventListener\('keydown'/);
    assert.match(js, /document\.addEventListener\('paste'/);
  });
});

describe('the line to write in, as it fills', () => {
  // round 113, Maureen: it grew to 240 pixels, six lines and a part in the biggest letters, and her question of seven sat
  // scrolled the part, its first line cut by the box's top edge
  const usual = { lineHeight: '26.1px', paddingTop: '0px', paddingBottom: '4px', borderTopWidth: '8px', borderBottomWidth: '4px' };
  const biggest = { lineHeight: '33.93px', paddingTop: '0px', paddingBottom: '5.2px', borderTopWidth: '11px', borderBottomWidth: '6px' };
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

  it('is as tall as its words and its border, up to its most, so nothing in it scrolls', () => {
    near(grownTo(135, usual), 135 + 12, 'five lines, rounded up a part of a pixel');
    near(grownTo(134, usual), 5 * 26.1 + 4 + 12, 'and rounded down');
    near(grownTo(243, biggest), 243 + 17, 'Maureen\'s question in OpenDyslexic, its last line reaching 3 pixels under it, into its padding');
    near(grownTo(250, biggest), 250 + 17, 'or, in letters that reach further, past it');
  });

  it('grown to its most is whole lines, with what the last one reaches under it, so at its end it shows them whole', () => {
    assert.equal(MOST_LINES, 8);
    near(grownTo(630, usual), 8 * 26.1 + 4 + 12, 'twenty-four lines, rounded down a part of a pixel');
    const tall = 36 * 33.93 + 5.2, shown = grownTo(tall, biggest) - 17;
    near(shown, 8 * 33.93 + 5.2);
    near((tall - shown) / 33.93, 28, 'scrolled to its end, a whole number of lines above it');
  });

  it('is as tall as it comes where it cannot be told the height of a line', () => {
    assert.equal(grownTo(90, { ...usual, lineHeight: 'normal' }), 102);
  });

  it('keeps its room above and below its words out of what scrolls, unseen in high contrast too, and is at its end as it is written', () => {
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n\.mynotes-box \{[^}]* padding: 0 0\.25rem 0\.25rem;[^}]* border: solid transparent; border-width: 0\.55rem 0 0\.3rem;/,
      'as much room over its words and under them as it had, 0.55rem');
    assert.match(css, /\n {2}\.mynotes-box \{ border-color: Canvas; \}/);
    const js = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(js, /box\.style\.height = `\$\{grownTo\(box\.scrollHeight, getComputedStyle\(box\)\)\}px`;/);
    assert.match(js, /box\.addEventListener\('input', \(\) => \{ grow\(\); if \(box\.selectionEnd === box\.value\.length\) box\.scrollTop = box\.scrollHeight; settle\(\); \}\);/);
  });
});

describe('the way back to the newest reel made here, on the make page', () => {
  const now = Date.parse('2026-12-11T10:00:00Z'), id = 'a'.repeat(22), other = 'b'.repeat(22);
  const asked = (which) => (which === id ? 'Why do airlines sell more seats than the plane has?' : '');

  it('is the newest reel made on this device in the last hour, by its name', () => {
    const reels = [{ id, title: 'Why the sky is blue', name: '', key: 'k', made: now - 60_000 }, { id: other, title: 'Older', name: '', key: 'k', made: now - 120_000 }];
    assert.deepEqual(newestMade(reels, asked, now), { id, called: 'Why the sky is blue' });
    assert.deepEqual(newestMade([{ ...reels[0], name: 'For Mum' }], asked, now), { id, called: 'For Mum' }, 'or what its maker has called it');
  });

  it('is called by what was asked for while it is written and has no name yet, or by nothing', () => {
    assert.deepEqual(newestMade([{ id, title: 'Your reel', name: '', key: 'k', made: now - 3000 }], asked, now), { id, called: 'Why do airlines sell more seats than the plane has?' });
    assert.deepEqual(newestMade([{ id: other, title: 'Your reel', name: '', key: 'k', made: now - 3000 }], asked, now), { id: other, called: '' });
  });

  it('is none for a reel only opened here, or made more than an hour ago', () => {
    assert.equal(newestMade([{ id, title: 'Sent to me', name: '', key: '', made: 0 }], asked, now), null);
    assert.equal(newestMade([{ id, title: 'Old', name: '', key: 'k', made: now - NEWEST_MS - 1 }], asked, now), null);
    assert.equal(newestMade([], asked, now), null);
  });

  it("stands where a reel's page has its line over the player, so the frame does not move as that page opens", () => {
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n\.make-newest \{ max-width: none; margin: 0 calc\(var\(--u\) \* 4\) 0 calc\(var\(--u\) \* 2\);/);
    assert.match(css, /\n\.watch-what \{ max-width: none; margin: 0 calc\(var\(--u\) \* 4\) 0 calc\(var\(--u\) \* 2\);/, 'the same margins as that line');
    assert.match(css, /\n\.watch:has\(\.make-newest\) \{ padding-top: 0\.5rem; \}\n@media \(orientation: portrait\) \{ \.watch:has\(\.make-newest\) \{ padding-top: 1rem; \} \}/, 'and the same room over it');
    const js = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(js, /addEventListener\('pageshow', \(e\) => \{ if \(e\.persisted\) showNewest\(\); \}\);/, 'and comes back with Back, which brings the page as it was left');
    assert.match(js, /line\.dataset\.quiet = '';/, 'with the night\'s stars kept clear of its words');
  });
});

describe('a link to a video in the line', () => {
  it('is said to be one as it is put there, with Make my reel not gold for it, and the words go once it is not', () => {
    // round 155, Priya: said only once Make my reel was pressed, and left gold over the link it had just turned away
    const js = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8');
    assert.match(js, /const video = words && isVideoLink\(box\.value\);\n {4}if \(video\) says\.textContent = VIDEO_SAYS;\n {4}else if \(says\.textContent === VIDEO_SAYS\) says\.textContent = '';/);
    assert.match(js, /make\.setAttribute\('aria-disabled', String\(!canMake\(\{ notes: notes\.length, clipped: Boolean\(clipped\), words: words && !video \}\)\)\);/);
    assert.equal(canMake({ notes: 1, words: false }), true, 'notes given before it still make a reel');
  });
});
