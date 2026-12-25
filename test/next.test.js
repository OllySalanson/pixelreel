import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { TOPICS } from '../service/daybook.mjs';
import { isOurs, lightFor, nextQuestions, SUBJECTS, subjectOf } from '../service/next.mjs';
import { sitePage, TRY_KEPT, TRY_MORE, TRY_ONE } from '../service/site.mjs';
import { rememberTried, triedHere } from '../site/js/notes.js';
import { NEXT_SAYS, nextOf } from '../site/js/watch.js';

const root = (path) => new URL(`../${path}`, import.meta.url);
const OFFERED = [...TRY_ONE, ...TRY_MORE];
const first = (places) => places.map(({ on, questions }) => [on, questions[0]]);

// ten made-up friends sent a reel about a cat (23 Dec 2026): ending on "The end." none watched another; with two questions to
// tap 6 and then 7 did, and 12 of the 13 taps were on the question about cats
describe('what the end of a reel somebody was sent offers next', () => {
  it('has every thing to try under one subject, and nothing else, each subject filed as a writer files reels', () => {
    const listed = Object.values(SUBJECTS).flatMap(({ questions }) => questions);
    assert.deepEqual([...listed].sort(), [...OFFERED, ...TRY_KEPT].sort(), 'a question new to site.mjs goes under a subject in next.mjs');
    for (const { topics } of Object.values(SUBJECTS)) for (const topic of topics) assert.ok(TOPICS.includes(topic), topic);
  });

  it('tells what a reel is about from its question and its name, then its captions and what it is filed under, or says it cannot', () => {
    const cases = [
      [{ asked: 'why do dogs tilt their heads', topic: 'nature' }, 'animals'], [{ asked: 'explain mortgages', topic: 'money' }, 'money'], [{ asked: 'how does a boiler work' }, 'home'], [{ asked: 'how do i bake sourdough' }, 'food'],
      [{ title: 'Your pension letter, in plain words' }, 'money'], [{ title: 'Black holes', topic: 'science', captions: 'A star falls in.\nIts gravity wins.\nNot even light leaves space there.' }, 'sky'],
      [{ asked: 'how do solar panels work', topic: 'science' }, null], [{ asked: 'mitosis', topic: 'school' }, null], [{ asked: 'how does the offside rule work', topic: 'sport' }, null], [{}, null],
      [{ asked: 'Why do onions make you cry?' }, 'food'], [{ asked: 'Why do plane windows have a tiny hole?' }, 'travel']   // the site's own are where they are listed, whatever their words
    ];
    for (const [reel, subject] of cases) assert.equal(subjectOf(reel), subject, JSON.stringify(reel));
  });

  it('offers one on the same subject first, and one on another', () => {
    for (const asked of ['Why do cats knead blankets?', 'how do parrots talk', 'how do i bake sourdough', 'explain mortgages', 'why does my phone get hot']) {
      const places = nextQuestions({ id: 'G8a0ZQ94uCg6uGhiqAwxiw', asked, title: asked }, OFFERED), subject = subjectOf({ asked, title: asked });
      assert.deepEqual(places.map(({ on }) => on), ['same', 'other'], asked);
      for (const question of places[0].questions) assert.ok(SUBJECTS[subject].questions.includes(question), `${asked}: ${question}`);
      for (const question of places[1].questions) assert.ok(!SUBJECTS[subject].questions.includes(question), `${asked}: ${question}`);
      assert.ok(places.every(({ questions }) => questions.length > 1), 'with others, for whoever has had the first');
    }
    // one that shares a word with it comes first of its subject
    assert.equal(nextQuestions({ title: 'why do planes leave white lines' }, OFFERED)[0].questions.some((question) => /\bplane\b/.test(question)), true);
    assert.match(nextQuestions({ title: 'why do planes leave white lines' }, OFFERED)[0].questions[0], /\bplane\b/);
  });

  it('offers only what is ready where they are, and only those the home page offers, whose pictures show the answer', () => {
    assert.deepEqual(nextQuestions({ title: 'why do dogs bark' }, []), []);
    assert.deepEqual(first(nextQuestions({ title: 'why do dogs bark' }, ['How do bees make honey?', 'Why does popcorn pop?'])), [['same', 'How do bees make honey?'], ['other', 'Why does popcorn pop?']]);
    assert.deepEqual(first(nextQuestions({ title: 'why do dogs bark' }, ['How do bees make honey?'])), [['same', 'How do bees make honey?']], 'one, where one is all there is');
    assert.deepEqual(nextQuestions({ title: 'why do dogs bark' }, TRY_KEPT), [], 'ready, but not good enough to offer');
  });

  it('never offers the one just watched, however it was asked', () => {
    for (const asked of ['How do bees make honey?', 'how do bees make honey', 'how is honey made by bees']) {
      for (const { questions } of nextQuestions({ asked, title: 'Bees and their honey' }, OFFERED)) assert.ok(!questions.includes('How do bees make honey?'), asked);
    }
  });

  it('offers two good ones on different subjects where none on its own is ready, or it cannot tell', () => {
    const [one, two] = nextQuestions({ id: 'a', title: 'mitosis', topic: 'school' }, OFFERED);
    assert.deepEqual([one.on, two.on], ['other', 'other']);
    const of = (question) => Object.keys(SUBJECTS).find((name) => SUBJECTS[name].questions.includes(question));
    assert.notEqual(of(one.questions[0]), of(two.questions[0]));
    assert.ok(TRY_ONE.includes(one.questions[0]), 'of the front page\'s best');
  });

  it('is the same each time for one reel, and takes turns from reel to reel', () => {
    const at = (id) => nextQuestions({ id, title: 'why do dogs bark' }, OFFERED)[0].questions[0];
    assert.equal(at('abc'), at('abc'));
    assert.ok(new Set(['a', 'b', 'c', 'd'].map(at)).size > 1);
  });

  it('puts no light question under a reel about loss, illness or somebody\'s papers', () => {
    const none = [{ asked: 'what is dementia' }, { asked: 'what happens at a funeral', topic: 'family' }, { asked: 'how does chemotherapy work', topic: 'health' }, { asked: 'our hospital letter' }, { title: 'Your scan results', topic: 'health' },
      { title: 'Your pension letter', careful: true, topic: 'money' }, { title: 'The parking notice', topic: 'letters and forms' }, { asked: 'my gran', captions: 'She has cancer.\nHer funeral plan.' }];
    for (const reel of none) assert.deepEqual(nextQuestions(reel, OFFERED), [], JSON.stringify(reel));
    // but one of the site's own is light whatever a writer filed it under, and one hard word among a reel's captions is not what it is about
    assert.equal(nextQuestions({ asked: 'Why do paper cuts hurt so much?', topic: 'health' }, OFFERED).length, 2);
    assert.equal(nextQuestions({ asked: 'who was cleopatra', topic: 'history', captions: 'She was queen of Egypt.\nShe died in 30 BC.' }, OFFERED).length, 2);
  });

  // real-life F34, 24 Dec 2026: what somebody typed is theirs, and these are shown to whoever they sent the reel to
  it('chooses by what the reel shows, and never by what was typed for it', () => {
    const reel = { id: 'G8a0ZQ94uCg6uGhiqAwxiw', title: 'Talking it over', captions: 'Pick a calm moment.\nSay it plainly.', topic: 'family' };
    const plain = nextQuestions(reel, OFFERED);
    for (const asked of ['how do I tell my wife I owe the bank more money than we earn', 'my son was sick on the plane', 'our cat kneads the baby']) {
      assert.deepEqual(nextQuestions({ ...reel, asked }, OFFERED), plain, asked);
      assert.notDeepEqual(nextQuestions({ ...reel, title: asked }, OFFERED), plain, 'though the same words in its name, which everybody sees, would choose');
    }
    // the site's own questions are nobody's, and choose as before
    assert.equal(nextQuestions({ ...reel, asked: 'why do cats knead blankets' }, OFFERED)[0].on, 'same');
    // and words of loss still keep a light question away, which says nothing of them
    assert.deepEqual(nextQuestions({ ...reel, asked: 'my mum has cancer' }, OFFERED), []);
  });

  it('passes over what this device has had a reel of, and never shows one twice', () => {
    const next = [{ on: 'other', questions: ['A?', 'B?', 'C?'] }, { on: 'other', questions: ['A?', 'B?'] }];
    assert.deepEqual(nextOf(next), [{ on: 'other', question: 'A?' }, { on: 'other', question: 'B?' }]);
    assert.deepEqual(nextOf(next, ['A?']), [{ on: 'other', question: 'B?' }], 'nothing left for the second place: one is offered');
    assert.deepEqual(nextOf([{ on: 'same', questions: ['A?'] }, { on: 'other', questions: ['B?'] }], ['A?', 'B?']), [], 'none left: it ends as it did');
    for (const odd of [undefined, null, {}, 'no', [null, {}, { questions: 'x' }, { questions: [3] }]]) assert.deepEqual(nextOf(odd), []);
    // had one from here, it is kept with those had from the home page, and none of theirs are lost
    const kept = new Map([['pixelreel-tried', '["Why does popcorn pop?"]']]), storage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) };
    rememberTried(storage, ['How do bees make honey?'], [...triedHere(storage), 'How do bees make honey?']);
    assert.deepEqual(triedHere(storage), ['Why does popcorn pop?', 'How do bees make honey?']);
    assert.deepEqual(triedHere({ getItem: () => 'not a list' }), []);
  });

  it('is asked for as the reel plays, never as its page opens, and put in while its end is out of sight', () => {
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    const own = watch.slice(watch.indexOf('  function startNext()'), watch.indexOf('  // Watch one that is ready, once no reel could be made'));
    assert.match(watch, /if \(notes && !maker\) \{[\s\S]*?\n {4}startNext\(\);\n {2}\}/, 'for whoever was sent it, where reels are made here');
    assert.match(own, /root\.addEventListener\('reelplay', ask\);/);
    assert.equal(own.match(/next\.json/g).length, 1);
    // one that never came back was the last asked, and its end had no question ever after, nor a word from the cast (25 Dec 2026)
    for (const what of ['next', 'cast']) assert.match(watch, new RegExp(`await reach\\(\`/r/\\$\\{id\\}/${what}\\.json\``), `${what}.json is given up in time, so it can be asked for again`);
    assert.match(own, /if \(!offers \|\| !end\.hidden\) return;/, 'nothing on it moves under a finger');
    assert.match(own, /if \(!offers\.length\) return;/, 'none to offer: it ends as it did');
    assert.match(own, /\|\| end\.querySelector\('\.reel-by'\)\) return;/, 'nor on an end with its maker\'s own name or logo');
    assert.match(own, /if \(err\.answer\?\.full\) location\.assign\(readyHref\(err\.answer\)\);/, 'never a dead end: the ones that are ready');
    assert.match(own, /const sayFree = \(words\) => \{\n {6}free\.textContent = words;\n {6}if \(holding && words !== freeSaid\) player\.show\.after\.signs = 0;\n {6}player\.markEndOver\(\);/, 'why there is none is said on the plain card, which has room for it, and what that then lies over is hidden, not cut through');
    assert.deepEqual(NEXT_SAYS, { title: 'Your turn.', own: 'Ask my own' });
  });

  it('has its places on a reel\'s page, unseen, and says what is free as the rest of the site does', () => {
    const page = (door = null) => sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reeltitle: 'Tea', reelstate: 'ready', here: 'on' }, ...(door ? { door } : {}) });
    assert.match(page(), /<p>The end\.<\/p>\s*<ul class="reel-end-next" id="watch-next" aria-label="Watch another" hidden><\/ul>\s*<div class="reel-end-do">/);
    assert.match(page(), /<p class="reel-end-says" id="watch-next-says" role="status" hidden>Free\. No sign-up\.<\/p>/);
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.reel-end-next\[hidden\] \{ display: none; \}/);
    assert.match(css, /\n\.reel-end \.reel-end-next \.btn \{ width: calc\(100% - var\(--u\) \* 2\); \}/, 'as wide as each other, on a phone too');
  });

  it('knows one of the site\'s own questions by every word of it, and nothing else as one, as a reel of one is played with', () => {
    for (const question of [...OFFERED, ...TRY_KEPT]) {
      assert.ok(isOurs(question), question);
      assert.ok(isOurs(` ${question.toLowerCase().replace(/\?$/, '').replaceAll("'", '\u2019')}  `), `${question}, as a phone types it`);
      for (const more of [`${question} he does it to her`, `he does it to her ${question}`, `${question} \u{1F62D}\u{1F62D}`]) assert.ok(!isOurs(more), more);
    }
    // these had the words of "Why do you walk in and forget why?" that say what it is about, as he, she, who and is were left out of them
    const theirs = ['he walks in and forgets who she is', 'she walked in and he forgets her', 'Why does popcorn pop? he makes her do things', '', '?', `Why does popcorn pop?${' '.repeat(5000)}he`];
    for (const words of theirs) assert.ok(!isOurs(words), words.slice(0, 60));
    assert.ok(!lightFor({ asked: 'Why does popcorn pop? he is dying', title: 'When he is dying' }), 'nor are they let past the words of loss');
  });
});
