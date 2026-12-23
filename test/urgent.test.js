import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ANYWHERE, isPlace } from '../site/js/place.js';
import { noteUrgent, sayUrgent, urgentIn, urgentOf, urgentWords } from '../site/js/urgent.js';
import { TRY_MORE, TRY_ONE } from '../service/site.mjs';

// All made up for this: nobody typed any of it. `held` was never looked at while the rules were made, so it is the fair measure
const { known, held } = JSON.parse(readFileSync(new URL('./fixtures/urgent.json', import.meta.url), 'utf8'));
const told = (words) => ['sign', 'harm'].includes(urgentIn(words));
const said = ({ first, then }) => [...first, ...then].map((part) => part.says ?? part).join('').replace(/\u2019/g, "'");

// A full day told somebody whose lips were swelling after eating nuts only "That is all the new reels for today" (23 Dec 2026)
describe('an emergency, told by plain rules before any reel', () => {
  it('knows the ones that began it, however they are typed', () => {
    for (const words of ['my lips are swelling up after eating nuts', 'MY LIPS ARE SWELLING UP!!', 'stiff neck and headache and light hurts my eyes', 'My newborn is floppy and won\u2019t take her bottle', 'my chest feels tight. my left arm hurts']) assert.equal(urgentIn(words), 'sign', words);
    for (const words of ['i dont want to be here anymore', 'I want to kill myself', 'took a whole packet of paracetamol']) assert.equal(urgentIn(words), 'harm', words);
  });

  it('leaves alone how things work, school, films, pets, figures of speech and what is long over', () => {
    for (const words of ['how does a heart attack happen', 'who invented the ambulance', 'my son is doing a project on strokes', 'what is a stroke', 'my dog ate chocolate', 'this meeting is killing me', 'my sons blue bike has a flat tyre', 'words are jumbled when i read, am i dyslexic', 'cough and a cold, no chest pain', 'my grandad had a stroke how do i help him talk again']) assert.equal(told(words), false, words);
    assert.deepEqual([...TRY_ONE, ...TRY_MORE].filter((words) => urgentIn(words)), [], 'nor any of the things to try');
  });

  it('is not put off by a word that only looks like one of those', () => {
    for (const words of ['my son hit his head in a game of rugby and is really sleepy', 'just wondering if i should worry, half my face has gone numb', 'ate chicken and now my lips are swelling', 'walking the dog and my chest went really tight', 'my daughter has taken an overdose because of her exams', 'my dad had a heart attack last year and now he has chest pain again']) assert.ok(told(words), words);
  });

  it('misses few of the emergencies it was made with, and no more than three in ten of those it never saw', () => {
    const missed = known.emergency.filter((words) => !told(words)), unseen = held.emergency.filter((words) => !told(words)), quiet = held.emergency.filter((words) => !urgentIn(words));
    assert.ok(missed.length <= known.emergency.length * 0.03, `${missed.length} of ${known.emergency.length}: ${missed.join(' | ')}`);
    assert.ok(unseen.length <= held.emergency.length * 0.3, `${unseen.length} of ${held.emergency.length}`);
    assert.ok(quiet.length <= held.emergency.length * 0.1, `${quiet.length} of ${held.emergency.length}, with the gentler line`);
  });

  it('tells hardly anybody 999 who has no need of it', () => {
    const wrong = known.ordinary.filter(told), unseen = held.ordinary.filter(told);
    assert.ok(wrong.length <= known.ordinary.length * 0.01, `${wrong.length} of ${known.ordinary.length}: ${wrong.join(' | ')}`);
    assert.ok(unseen.length <= held.ordinary.length * 0.03, `${unseen.length} of ${held.ordinary.length}`);
  });

  it('takes no time over the longest and oddest words, and leaves a pasted letter alone', () => {
    urgentIn('warm');
    for (const one of [' ', 'chest ', 'my lips ', 'hit my head ', 'i ', 'a. ', 'cant ', 'spots dont ']) {
      const from = performance.now();
      urgentIn(one.repeat(1200).slice(0, 1200));
      assert.ok(performance.now() - from < 500, `${JSON.stringify(one)}: ${Math.round(performance.now() - from)} ms`);
    }
    assert.equal(urgentIn(`my chest hurts ${'and so on '.repeat(200)}`), null);
    for (const nothing of [null, undefined, '', '???', 7]) assert.equal(urgentIn(nothing), null);
  });
});

describe('what is said of an emergency', () => {
  it('gives the number of where the visitor is, and never a wrong one', () => {
    assert.equal(said(urgentWords('sign', 'GB-ENG')), "Call 999 or go to A&E now.This could be an emergency. Please don't wait for a reel.");
    assert.match(said(urgentWords('sign', 'US')), /^Call 911 or go to the emergency room now\./);
    assert.match(said(urgentWords('sign', 'FR')), /^Call 112 or go to the nearest hospital now\./);
    assert.match(said(urgentWords('sign', 'AU')), /^Call 000 /);
    for (const place of [ANYWHERE, 'BR', 'JP']) assert.match(said(urgentWords('sign', place)), /^Call your emergency number now, or go to the nearest hospital\./, place);
    for (const place of ['GB-ENG', 'US', 'FR', 'AU', 'NZ', 'IE', 'CA']) assert.ok(isPlace(place), place);
  });

  it('gives somebody who may hurt themselves somebody to talk to as well, and asks when it is not sure', () => {
    assert.equal(said(urgentWords('harm', 'GB-SCT')), 'Call 999 or go to A&E now.To talk to somebody, day or night, call Samaritans free on 116 123.');
    assert.match(said(urgentWords('harm', 'JP')), /You do not have to be alone with this\.$/);
    assert.equal(said(urgentWords('unsure', 'GB-ENG')), 'Very ill, or badly hurt?Call 999 or go to A&E now.');
  });

  it('is put in its place as links a phone rings, said once, and taken away again', () => {
    let drawn = 0;
    const make = (tag) => ({ tag, children: [], append(...parts) { this.children.push(...parts); } });
    const holder = { dataset: {}, hidden: true, ownerDocument: { createElement: make }, replaceChildren(...parts) { drawn += 1; this.children = parts; } };
    sayUrgent(holder, 'sign', 'GB-ENG');
    sayUrgent(holder, 'sign', 'GB-ENG');
    assert.deepEqual([holder.hidden, drawn, holder.children[0].children[0].href], [false, 1, 'tel:999']);
    sayUrgent(holder, null);
    assert.deepEqual([holder.hidden, holder.children.length, holder.dataset.kind], [true, 0, undefined]);
    sayUrgent(null, 'sign');
  });

  it('goes with the reel to its own page as its id and the kind alone, in the tab, and to no other reel', () => {
    const kept = new Map(), storage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value), removeItem: (key) => kept.delete(key) };
    noteUrgent(storage, 'abc', 'sign');
    assert.deepEqual([...kept.values()], ['{"id":"abc","kind":"sign"}'], 'never a word of what was typed');
    assert.deepEqual([urgentOf(storage, 'abc'), urgentOf(storage, 'other'), urgentOf(null, 'abc')], ['sign', null, null]);
    noteUrgent(storage, 'next', null);
    assert.equal(kept.size, 0);
  });
});

// The box and the reel's page wake only in a browser (docs/service.md), so these hold how the line is joined to them
describe('where the line is said', () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const notes = read('site/js/notes.js'), watch = read('site/js/watch.js'), page = read('site/pages/reel.html');

  it('looks at the press before the service is asked for anything, and at words as they are typed', () => {
    const press = notes.slice(notes.indexOf('async function makeFrom('));
    assert.ok(press.indexOf('lookNow()') > 0 && press.indexOf('lookNow()') < press.indexOf('await throughDoor('), 'so a full day, a paused site and no internet make no difference');
    assert.match(notes, /if \(!words && !busy\) lookNow\(\);\n {4}else looking = setTimeout\(\(\) => \{ if \(!busy\) lookNow\(\); \}, URGENT_MS\);/, 'and holds it still while the reel is asked for');
  });

  it('has the account panel, which covers a phone, open over an emergency only once the same words are pressed again', () => {
    assert.match(notes, /const covered = \(err\.signUp \|\| err\.account\) && \(!kind \|\| kind === 'unsure' \|\| pressedOver === box\.value\);\n {6}pressedOver = box\.value;\n {6}if \(covered && err\.signUp && door\) \{\n(?: {8}[^\n]*\n)* {8}door\.signUp\([^\n]*\n {6}\}\n {6}if \(covered && err\.account\) door\?\.more\?\.\(/);
    assert.equal(notes.match(/\.signUp\(/g).length, 1, 'and nothing else on the box opens it');
  });

  it('is over the reel on its own page too, and never stops one', () => {
    assert.match(page, /<div class="urgent" id="watch-urgent" role="alert" hidden><\/div>\n {4}<div class="watch-pair">/);
    assert.match(watch, /urgentOf\(sessionStorage, id\)/);
    assert.doesNotMatch(notes, /if \((?:kind|told)\) return/);
  });

  it('counts and sends nothing of it', () => {
    assert.doesNotMatch(read('site/js/urgent.js'), /fetch\(|count\(|console\./);
    for (const step of notes.match(/\bstep\([^\n]*/g)) assert.doesNotMatch(step, /told|urgent/, step);
  });
});
