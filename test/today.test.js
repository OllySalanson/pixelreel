// The question of the day on the examples page (service/today.mjs, site/js/today.js): the same for everybody, a new one each midnight in London, and tomorrow's told to nobody.
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, afterEach, describe, it, mock } from 'node:test';
import { aFewOf, createBank } from '../service/bank.mjs';
import { cutBesides, cutHtml, ON_FRONT } from '../service/examples.mjs';
import { GUESSES, lineUpOf } from '../service/guess.mjs';
import { lastingAt, lastingOf, lastingReel } from '../service/lasting.mjs';
import { Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { sitePage, TRY_ONE } from '../service/site.mjs';
import { DiskStore } from '../service/store.mjs';
import { askedOn, dayIn, DAYS, firstGuessHtml, ideaHtml, ideaOn, IDEAS, todayHtml } from '../service/today.mjs';
import { isThingName } from '../src/stage.js';
import { onCounted } from '../site/js/count.js';
import { askedToPlay } from '../site/js/reels.js';
import { ASKS_AGAIN_MS, freshToday, keepsToday, londonDay, nextAt, oneOfTwo, saysWhen, startBoth, startIdea, startToday, TODAY } from '../site/js/today.js';

const canvas = await import('@napi-rs/canvas').catch(() => null);

const html = todayHtml({ day: '2026-12-27' });

describe('a question a day', () => {
  it('is one with three that might have done it, and a page whose first line has the word that says who did', () => {
    assert.equal(new Set(DAYS).size, DAYS.length, 'each once before any comes round again');
    for (const question of DAYS) {
      const at = lastingAt(question);
      assert.ok(at && lineUpOf(question), question);
      assert.match(lastingReel(at.slice('/watch/'.length)).scenes[0].say, GUESSES[question].proof, question);
    }
    assert.ok(!DAYS.includes('Why does popcorn pop?'), 'which stands first on the wall under it');
    assert.ok(!DAYS.some((question) => /^One idea/.test(lastingReel(lastingAt(question).slice('/watch/'.length)).scenes[0].say)), 'nor one whose page only wonders');
  });
  it('says no more than its page does, and no less', () => {
    // "It was the flies.", and then the page: "Zebras may have stripes to keep biting flies off" (25 Dec 2026)
    const first = (question) => lastingReel(lastingAt(question).slice('/watch/'.length)).scenes[0].say;
    const wonders = DAYS.filter((question) => /^(?:\S+ ){0,3}(?:may|might|probably)\b|\bscientists think\b/i.test(first(question)));
    assert.deepEqual(wonders, ['Why do zebras have stripes?', 'Why do flamingos stand on one leg?']);
    for (const question of wonders) assert.match(lineUpOf(question).it, /\bprobably\b/, question);
    assert.match(lineUpOf('Why does toothpaste ruin orange juice?').it, GUESSES['Why does toothpaste ruin orange juice?'].proof, 'whose page has no foam in its first line');
  });
  it('is whole every day, its pictures found without the whole bank being read', () => {
    // read for this page, the bank held everybody up as the service woke: nobody else was answered for a second (25 Dec 2026)
    const bank = createBank(), few = aFewOf();
    for (const { about, of } of DAYS.map((question) => GUESSES[question])) for (const name of [about, ...of.map(([is]) => is)]) if (!isThingName(name)) assert.deepEqual(few.find(name)?.rows, bank.find(name).rows, `${name}: written in guess.mjs by another name than the bank's own`);
    assert.equal(few.find('nothing-of-the-kind'), null);
    for (let n = 0; n < DAYS.length; n++) {
      const all = todayHtml({ day: dayIn(Date.UTC(2026, 11, 26 + n, 12)), bank: few });
      assert.deepEqual([all.match(/<button class="today-who"/g).length, all.match(/ data-did>/g).length, all.match(/<svg/g).length], [3, 1, 5], DAYS[n]);
      assert.doesNotMatch(all, /undefined|null|NaN/, DAYS[n]);
    }
  });
  it('has no name cut in two, whatever letters the reader chose', { skip: canvas ? false : 'npm install brings @napi-rs/canvas, which measures the words' }, () => {
    const css = readFileSync(new URL('../site/css/today.css', import.meta.url), 'utf8'), g = canvas.createCanvas(9, 9).getContext('2d'), number = (pattern) => Number(pattern.exec(css)[1]);
    const words = [...new Set(DAYS.flatMap((question) => GUESSES[question].of.flatMap(([, label]) => label.split(' '))))];
    for (const [file, room] of [['lexend', number(/\n\.today-now \{ --longest: ([\d.]+)/)], ['opendyslexic-bold', number(/opendyslexic"\] \.today-now \{ --longest: ([\d.]+)/)]]) {
      assert.ok(canvas.GlobalFonts.registerFromPath(new URL(`../site/fonts/${file}.woff2`, import.meta.url).pathname, file), file);
      g.font = `700 100px ${file}`;
      for (const word of words) assert.ok(g.measureText(word).width / 100 + (file.startsWith('open') ? 0 : 0.012 * word.length) <= room, `"${word}" is longer than ${room} in ${file}: say so in --longest`);
    }
    // by itself on the front page the three have half its width, not the whole: "Electricity" was cut in two there in the widest letters (25 Dec 2026)
    assert.match(css, /\.today-now:only-child \.today-who > span \{ font-size: min\(1\.1875rem, \(50cqi \/ 3 - 1\.4rem\) \/ \(var\(--longest\) \+ var\(--airy\)\)\); \}/);
    // three in a row only where the longest is still worth reading, 15 px of it, in what is left beside the gaps (rem, of a page this wide)
    const alone = number(/@container asked \(max-width: ([\d.]+)rem\) \{ \.today-now \{ --three/), wide = number(/@container asked \(max-width: ([\d.]+)rem\) \{ :root:is\(/);
    assert.ok((alone / 3 - 1.4) / 6 >= 0.93 && (wide / 3 - 1.4) / (7.7 + 1.1) >= 0.93);
  });
  it('is a new one each midnight in London, winter and summer, round and round', () => {
    assert.deepEqual([dayIn(Date.UTC(2026, 11, 26, 23, 59)), dayIn(Date.UTC(2026, 11, 27, 0, 1)), dayIn(Date.UTC(2027, 6, 1, 23, 30))], ['2026-12-26', '2026-12-27', '2027-07-02']);
    assert.equal(londonDay(Date.UTC(2027, 6, 1, 23, 30)), '2027-07-02', 'by the page as by the service');
    assert.deepEqual([askedOn('2026-12-26'), askedOn('2026-12-27'), askedOn('2026-12-27', -1)], [DAYS[0], DAYS[1], DAYS[0]]);
    assert.equal(askedOn('2026-12-25'), DAYS.at(-1), 'and the day before the first');
    assert.equal(askedOn('2027-03-28', 1), askedOn('2027-03-29'), 'over the night the clocks go forward');
    assert.equal(new Set(DAYS.map((_, n) => askedOn('2027-02-01', n))).size, DAYS.length);
  });
  it("says yesterday's answer, and of tomorrow's nothing but its shape", () => {
    assert.match(html, /<h2 id="today-asks">Why is the sea salty\?<\/h2><p class="today-says" data-room="Not the whales\. It was the rivers\."><span id="today-says" role="status">Have a guess: which one\?<\/span><\/p>/);
    assert.deepEqual([...html.matchAll(/<button class="today-who" type="button" data-says="([^"]+)"( data-did)?>[\s\S]*?<span>([^<]+)<\/span><\/button>/g)].map(([, says, did, name]) => [name, says, Boolean(did)]), [['Whales crying', 'Not the whales.', false], ['The rivers', 'You got it.', true], ['Dropped crisps', 'Not the crisps.', false]]);
    assert.match(html, /<a class="btn btn-gold asked-why" href="\/watch\/why-is-the-sea-salty" aria-describedby="today-says"[^>]* data-it="It was the rivers\.">Watch why<\/a>/);
    assert.match(html, /<li class="today-was"><a class="asked-one" href="\/watch\/why-do-cables-tangle-themselves"[\s\S]*<b class="today-when">Yesterday<\/b> Why do cables tangle themselves\? <em>It was a loose end\.<\/em>/);
    const next = html.slice(html.indexOf('today-next')), about = lineUpOf(DAYS[2]).about;
    assert.doesNotMatch(html, new RegExp(`${DAYS[2].slice(0, 20)}|${about}`, 'i'), 'in no word of it');
    assert.deepEqual([...new Set(next.match(/fill="([^"]+)"/g))], ['fill="#060a13"'], 'one colour, the dark');
    assert.match(next, /<\/svg><b aria-hidden="true">\?<\/b>/, 'with a question mark over it: all dark, it was taken for a picture that had not come');
  });
  it('says when the next one comes, on the clock of whoever is far from London', () => {
    const comes = (day, zone, now) => { const words = { textContent: 'Come back for this one.' }; saysWhen({ dataset: { day }, querySelector: (which) => (which === '[data-comes]' ? words : null) }, { zone, now }); return words.textContent; }, evening = Date.UTC(2027, 0, 12, 21);
    assert.equal(comes('2027-01-12', 'Europe/London', evening), 'Come back for this one.');
    assert.equal(comes('2027-01-12', 'America/Los_Angeles', evening), 'Come back from 4 pm.');
    assert.equal(comes('2027-01-12', 'Australia/Sydney', evening), 'Come back from 11 am.', 'where it is the 13th already');
    assert.equal(comes('2027-01-12', 'Europe/Paris', evening), 'Come back from 1 am tomorrow.');
    assert.deepEqual([nextAt('2027-03-27'), nextAt('2027-03-28'), nextAt('2027-10-31')].map((at) => new Date(at).toISOString()), ['2027-03-28T00:00:00.000Z', '2027-03-28T23:00:00.000Z', '2027-11-01T00:00:00.000Z'], 'over the nights the clocks change');
    assert.doesNotThrow(() => saysWhen({ dataset: { day: '2027-01-12' }, querySelector: () => null }));
  });
  it('is told of straight under the box to whoever has been here before, in the place of what they know', () => {
    // it is a screen down, where seven of eight readers said they would never have scrolled to it (25 Dec 2026)
    const page = (more) => sitePage('home', 'https://reels.example', { values: { here: 'on', ...more } }), css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    for (const more of [{}, { door: { sitekey: 'k', signUp: true, free: { most: 3, period: 'month' }, ways: [] } }]) assert.match(page(more), /<li class="promise-(?:new|start)"><svg[\s\S]{0,4000}?<\/li>\n {4}<li class="promise-today"><svg[\s\S]{0,4000}?<\/svg><a href="#examples">Today's question<\/a><\/li>\n {2}<\/ul>/);
    assert.match(page({}), /<section class="asked asked-cut" id="examples"/);
    assert.doesNotMatch(sitePage('home', 'https://reels.example', { values: {} }), /promise-today/, 'and not where there is none');
    assert.match(css, /\n:root:not\(\[data-begun\]\) \.promise-today, :root\[data-begun\] #make :is\(\.promise-start, \.promise-new\) \{ display: none; \}/);
  });
  it('stands under the box on a phone, small, first there and in the place of two of the things to try', () => {
    // it was three screens down there, and nobody new to the site came to it (25 Dec 2026)
    const day = '2026-12-27', guess = firstGuessHtml({ day, lasts: new Map([['Why is the sea salty?', 52]]) }), css = readFileSync(new URL('../site/css/today.css', import.meta.url), 'utf8');
    const page = sitePage('home', 'https://reels.example', { values: { here: 'on', guess, today: todayHtml({ day, alone: true }) } });
    assert.match(page, /Easier reading<\/span><\/button>\n {4}<\/div>\n {4}<div class="first-guess" data-day="2026-12-27">[\s\S]*?\n {4}<\/div>\n {4}<ul class="mynotes-try-list"/);
    assert.match(guess, /<span id="first-says" role="status">Today's guess\. A new one every day\.<\/span><\/p>\s*<h2 class="first-asks" id="first-asks">Why is the sea salty\?<\/h2>/);
    assert.match(guess, /<a class="first-why" href="\/watch\/why-is-the-sea-salty" aria-describedby="first-says" data-still="[a-z-]+" data-it="It was the rivers\." hidden><svg[\s\S]*?<\/svg><span>Watch why <small>52 seconds<\/small><\/span><\/a>/, 'which whoever has the keyboard is taken to, and is read what was said with it');
    for (let n = 0; n < DAYS.length; n++) {
      const all = firstGuessHtml({ day: dayIn(Date.UTC(2026, 11, 26 + n, 12)) });
      assert.deepEqual([all.match(/<button class="first-who"/g).length, all.match(/ data-did>/g).length, all.match(/<svg/g).length], [3, 1, 5], DAYS[n]);
      assert.doesNotMatch(all.match(/data-it="([^"]+)"/)[1], /, /, `${DAYS[n]}: who did it, and not why, which is what is watched`);
      assert.doesNotMatch(all, /undefined|null|NaN/, DAYS[n]);
    }
    assert.equal((page.match(/id="([^"]+)"/g) ?? []).length, new Set(page.match(/id="([^"]+)"/g)).size, 'no two of anything on the page by one name');
    // what a press left there is not to be seen or pressed behind the two the arrow brings up: nothing in it is shown again under what is hidden
    assert.doesNotMatch(css.slice(css.indexOf('.first-guess {')), /visibility: visible/);
    // laid out only where the browser knows how: one without :has() drew it and the two others on top of each other, and one without containers lost the question from the page
    assert.doesNotMatch(css.slice(css.indexOf('.first-guess {')), /:has\(/);
    assert.ok(css.includes('@container hero not (min-width: 34rem) {\n  :root[data-scripts]:not([data-account="in"]) #make[data-here="on"] > .mynotes:not([data-closed]) .first-guess { display: block; }'), 'not with no scripts, nor signed in, nor where no reels are made');
    assert.doesNotMatch(sitePage('home', 'https://reels.example', { values: { here: 'on' } }), /first-guess/, 'and none where there is no question');
  });
  it('has a question ready to press in the box on a phone, another each day, whose reel is made already', () => {
    // five readers of five there named the empty box as what would send them away (30 Dec 2026)
    const days = Array.from({ length: DAYS.length * IDEAS.length }, (_, n) => dayIn(Date.UTC(2026, 11, 26 + n, 12)));
    for (const [n, day] of days.entries()) {
      assert.notEqual(ideaOn(day), askedOn(day), `${day}: the same question stood twice on one screen`);
      if (n) assert.notEqual(ideaOn(day), ideaOn(days[n - 1]), `${day}: the same as the day before`);
    }
    assert.deepEqual([...new Set(days.map(ideaOn))].sort(), [...IDEAS].sort(), 'every one has its day');
    for (const words of IDEAS) {
      const html = ideaHtml({ day: days.find((day) => ideaOn(day) === words) }), [, at, still] = /^<a class="mynotes-idea(?: is-longer)?" href="\/watch\/([a-z0-9-]+)" data-still="([a-z0-9-]+)"><img src="\/site\/art\/film-\2\.png" /.exec(html);
      assert.equal(lastingOf(at).question, words, 'its own page, so nothing is made and nothing used up');
      assert.ok(existsSync(new URL(`../site/art/film-${still}.png`, import.meta.url)), words);
      assert.ok(words.length <= 34, `${words}: more than the two lines of it`);
      assert.doesNotMatch(words, /hurt|pain|die|dead|ill\b|debt|money|black hole|forget|old(?:er)?\b(?! books)|scam|fake/i, 'and no worry');
    }
  });
  it('stands under the big words of the box, on a phone alone, and gives way to bigger letters and to who to ring', () => {
    const css = readFileSync(new URL('../site/css/first.css', import.meta.url), 'utf8'), idea = ideaHtml({ day: '2026-12-26' });
    const page = sitePage('home', 'https://reels.example', { values: { here: 'on', idea } });
    assert.match(page, /<p class="mynotes-hint has-idea" id="mynotes-big"><span class="mynotes-big"[^>]*>Ask anything\.<\/span><span id="mynotes-hint">Type it, paste a link, or attach a photo or file\.<\/span><a class="mynotes-idea" href="\/watch\/why-does-popcorn-pop"/);
    assert.match(page, /<textarea [^>]*aria-describedby="mynotes-hint"/, 'what may go in the box is still read aloud');
    assert.doesNotMatch(sitePage('home', 'https://reels.example', { values: { here: 'on' } }), /mynotes-idea|has-idea/, 'and none where there is no question');
    assert.match(css, /\n\.mynotes-idea \{ display: none; \}\n@container hero \(min-width: 19\.9rem\) and \(max-width: 33\.99rem\) \{\n {2}:root\[data-scripts\]:not\(\[data-account="in"\], \[data-ring\], \[data-size\], \[data-font\], \[data-space\]\) #make\[data-here="on"\] > \.mynotes:not\(\[data-closed\]\) \{/);
  });
  it('plays on its page as that opens, and is counted by itself; opened in a tab of its own it waits', () => {
    const kept = {}, storage = { getItem: (key) => kept[key] ?? null, setItem: (key, value) => { kept[key] = value; }, removeItem: (key) => { delete kept[key]; } }, told = [];
    onCounted((name, params) => told.push([name, params.step, params.how]));
    let press;
    startIdea({ dataset: { still: 'why-does-popcorn-pop' }, addEventListener: (type, does) => { assert.equal(type, 'click'); press = does; } }, { storage });
    for (const held of [{ button: 1 }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }]) press(held);
    assert.deepEqual([kept, told], [{}, []]);
    press({});
    assert.ok(askedToPlay(storage, 'why-does-popcorn-pop'));
    assert.deepEqual(told, [['make_step', 'next_pressed', 'idea']]);
    startIdea(null);   // a page with none
  });
  it('is asked of nobody who cannot answer it: with no scripts, or on paper, which has yesterday\'s', () => {
    const css = readFileSync(new URL('../site/css/today.css', import.meta.url), 'utf8');
    assert.match(css, /\n:root:not\(\[data-scripts\]\) \.today-says \{ visibility: hidden; \}/);
    assert.match(css, /@media print \{ \.asked-wall > :is\(\.today-now, \.today-next\) \{ display: none; \} \}/);
  });
  it('is on the wall of questions, with how long its reel is, where the service gives it one', () => {
    const page = sitePage('examples', 'https://reels.example', { values: { here: 'on', today: todayHtml({ day: '2026-12-27', lasts: new Map([['Why is the sea salty?', 52]]) }) } });
    assert.match(page, /<ul class="asked-wall today" data-day="2026-12-27">[\s\S]*Watch why <span class="today-long">0:52<\/span>[\s\S]*<ul class="asked-wall">/);
    assert.match(page, /<script type="module" src="[^"]*\/site\/js\/today\.js"><\/script>/);
    assert.doesNotMatch(sitePage('examples', 'https://reels.example', { values: { here: 'on' } }), /today-now|\{\{/);
  });
});

/** The stage as its script finds it, of stand-ins: which of the three did it, and what has been put on them. */
function stand(did = 1) {
  const made = (dataset = {}) => { const on = new Set(), heard = {}; return { dataset, heard, on, classList: { toggle: (name, yes) => (yes ? on.add(name) : on.delete(name)) }, addEventListener: (what, how) => { heard[what] = how; }, focus() { this.focused = true; } }; };
  const three = [0, 1, 2].map((i) => made({ says: i === did ? 'You got it.' : `Not ${'abc'[i]}.`, ...(i === did ? { did: '' } : {}) })), says = { textContent: 'Have a guess: which one?', removeAttribute(name) { this.off = name; } }, why = made({ it: 'It was b.', still: 'why-b' }), stage = { dataset: {}, contains: (one) => three.includes(one), querySelectorAll: () => three, querySelector: (one) => ({ '[role="status"]': says, '.asked-why, .first-why': why })[one] };
  globalThis.document.activeElement = null;
  return { wall: { dataset: { day: '2026-12-27' }, querySelector: () => stage }, three, says, why, stage };
}
const storageOf = (kept = {}) => ({ getItem: (name) => kept[name] ?? null, setItem: (name, value) => { kept[name] = value; }, removeItem: (name) => { delete kept[name]; }, kept });
const calmly = (yes) => { globalThis.matchMedia = () => ({ matches: yes, addEventListener() {} }); globalThis.document = { documentElement: { dataset: yes ? { calm: 'on' } : {} }, activeElement: null }; };

describe('a press on one of the three', () => {
  afterEach(() => { delete globalThis.document; delete globalThis.matchMedia; });
  it('has the lamp go along them all and stop at whoever did it, and only then says so', async () => {
    calmly(false);
    const { wall, three, says, why, stage } = stand(), storage = storageOf(), lit = [];
    const { press } = startToday(wall, { storage, wait: async () => { lit.push([three.findIndex((one) => one.on.has('is-lit')), says.textContent]); } });
    globalThis.document.activeElement = three[0];
    await press(0);
    assert.deepEqual(lit, [[0, 'Have a guess: which one?'], [1, 'Have a guess: which one?'], [2, 'Have a guess: which one?']]);
    assert.deepEqual([three.map((one) => one.on.has('is-lit')), says.textContent, stage.dataset.said], [[false, true, false], 'Not a. It was b.', '0']);
    assert.ok(three.every((one) => one.disabled) && why.focused, 'the keyboard goes on to why');
    assert.equal(says.off, 'role', 'which is described by the same words: said by themselves too, they were given twice');
    await press(1);
    assert.equal(says.textContent, 'Not a. It was b.', 'one guess a day');
    why.heard.click({});
    assert.equal(JSON.parse(storage.kept[Object.keys(storage.kept).find((name) => name !== TODAY)]).id, 'why-b', 'and why plays as its page opens');
  });
  it('leaves the keyboard where somebody has moved it to while the lamp went along', async () => {
    calmly(false);
    const { wall, three, says, why } = stand(), elsewhere = {};
    globalThis.document.activeElement = three[0];
    await startToday(wall, { storage: storageOf(), wait: async () => { globalThis.document.activeElement = elsewhere; } }).press(0);
    assert.deepEqual([why.focused, says.off], [undefined, undefined], 'and says who did it by itself');
  });
  it('is kept where it came before the script that hears it, and made as that wakes', async () => {
    calmly(false);
    const { wall, three, says } = stand(), let_go = [];
    Object.assign(three[2], { click() { three[2].heard.click(); }, pixelreelPressed: () => let_go.push('awake') });
    startToday(wall, { storage: storageOf(), wait: async () => {} });
    await new Promise((ok) => { setTimeout(ok, 5); });
    assert.deepEqual([let_go, says.textContent], [['awake'], 'Not c. It was b.']);
    assert.match(readFileSync(new URL('../site/js/boot.js', import.meta.url), 'utf8'), /closest\?\.\('[^']*#mynotes-make, \.today-who, \.first-who[^']*'\)/);
  });
  it('is still answered on the way back in the same tab, and asks afresh the day after', async () => {
    calmly(false);
    const back = stand();
    startToday(back.wall, { storage: storageOf({ [TODAY]: '2026-12-27 2' }), wait: () => assert.fail('nothing moves again') });
    assert.deepEqual([back.says.textContent, back.why.focused], ['Not c. It was b.', undefined], 'and the keyboard is where it was');
    const after = stand();
    startToday(after.wall, { storage: storageOf({ [TODAY]: '2026-12-26 2' }) });
    assert.equal(after.says.textContent, 'Have a guess: which one?');
  });
});

describe('a page with another day\'s question on it', () => {
  const NOON = Date.UTC(2026, 11, 28, 12);
  /** The page as keepsToday finds it, on the 28th: { did, heard, at, how }, `did` counting how often it was asked for again. */
  function open({ onLine = true, hidden = false, kept = {} } = {}) {
    const heard = {}, page = { did: 0, heard, at: NOON };
    globalThis.document = { hidden, addEventListener: (what, run) => { heard[what] = run; } };
    globalThis.addEventListener = (what, run) => { heard[what] = run; };
    Object.defineProperty(globalThis, 'navigator', { value: { onLine }, configurable: true, writable: true });
    page.how = { storage: kept && storageOf(kept), now: () => page.at, again: () => { page.did++; }, came: 'navigate', reach: async () => { if (page.away) throw new Error('nothing answers'); } };
    return page;
  }
  const was = Object.getOwnPropertyDescriptor(globalThis, 'navigator'), wallOf = (day) => ({ dataset: { day } }), soon = () => new Promise((ok) => { setImmediate(ok); });
  afterEach(() => { delete globalThis.document; delete globalThis.addEventListener; Object.defineProperty(globalThis, 'navigator', was); });

  it('is asked for again, as a tab opened from what the browser kept overnight, and as one left open is looked at', async () => {
    const opened = open();
    keepsToday(wallOf('2026-12-27'), opened.how);
    await soon();
    assert.equal(opened.did, 1, 'a phone that dropped the tab brings back yesterday\'s without asking, and nothing more is heard of it');
    const left = open();
    keepsToday(wallOf('2026-12-28'), left.how);
    await soon();
    assert.equal(left.did, 0, 'today\'s stays');
    left.at += 24 * 3600_000;
    left.heard.visibilitychange();
    await soon();
    assert.equal(left.did, 1);
  });
  it('is asked for once an hour at most, and only where there is a line to ask on and somebody to see it', async () => {
    const slow = open();   // the line was slow, and the kept one came again
    keepsToday(wallOf('2026-12-27'), slow.how);
    slow.heard.pageshow({ persisted: true });
    await soon();
    slow.at += ASKS_AGAIN_MS - 1;
    slow.heard.visibilitychange();
    await soon();
    assert.equal(slow.did, 1);
    slow.at += 1;
    slow.heard.visibilitychange();
    await soon();
    assert.equal(slow.did, 2);
    const off = open({ onLine: false });
    keepsToday(wallOf('2026-12-27'), off.how);
    await soon();
    assert.equal(off.did, 0, 'a laptop that woke before its line did would have spent its one go');
    navigator.onLine = true;
    off.heard.online();
    await soon();
    assert.equal(off.did, 1);
    for (const how of [{ hidden: true }, { kept: null }]) { const page = open(how); keepsToday(wallOf('2026-12-27'), page.how); await soon(); assert.equal(page.did, 0, JSON.stringify(how)); }
  });
  it('keeps its one go of the hour until the service answers, whatever the browser says of the line', async () => {
    const page = open();
    page.away = true;   // on line, it says, and nothing can be reached yet: the page was asked for, the kept one came again, and it was yesterday's for an hour
    keepsToday(wallOf('2026-12-27'), page.how);
    await soon();
    assert.equal(page.did, 0);
    page.away = false;
    page.heard.visibilitychange();
    page.heard.pageshow({ persisted: true });
    await soon();
    assert.equal(page.did, 1, 'and once, however many ways it is looked at');
  });
  it('is left as it is where it has just been asked for again, as a crawler that keeps nothing would ask for ever', async () => {
    const page = open();
    keepsToday(wallOf('2026-12-27'), { ...page.how, came: 'reload' });
    page.heard.pageshow({ persisted: false });   // which comes as any page has opened
    await soon();
    assert.equal(page.did, 0);
    page.heard.visibilitychange();
    await soon();
    assert.equal(page.did, 1);
  });
});

describe('the front page', () => {
  const aloneOn = (day) => ({ today: todayHtml({ day, alone: true }), besides: [askedOn(day)] });

  it('has the day\'s question over its cut of the wall, by itself, and not in the cut again, whichever day it is', () => {
    for (let n = 0; n < DAYS.length; n++) {
      const day = dayIn(Date.UTC(2026, 11, 26 + n, 12)), { besides } = aloneOn(day), cut = cutBesides(besides);
      assert.equal(cut.length, ON_FRONT.length);
      assert.equal(new Set([...cut, ...besides]).size, cut.length + 1, day);
      for (const [i, words] of ON_FRONT.entries()) if (besides.includes(words)) assert.ok(Math.abs(cut[i].length - words.length) <= 6, `${words}: ${cut[i]} fills its place`); else assert.equal(cut[i], words);
    }
    const cut = cutHtml(aloneOn('2026-12-27'));
    assert.match(cut, /<h2 id="examples-title">Somebody had to ask\.<\/h2><\/div>\s*<link rel="stylesheet" href="\/site\/css\/today\.css"><link rel="later" href="\/site\/js\/today\.js">\s*<ul class="asked-wall today" data-day="2026-12-27">[\s\S]*<ul class="asked-wall">/);
    // crammed, said five readers of eight, and tomorrow's black square "looks broken" (25 Dec 2026)
    assert.match(cut, /<p class="today-when">Today's question <span>A new one every day\.<\/span><\/p>/);
    assert.doesNotMatch(cut, /today-was|today-next|Yesterday|Tomorrow/);
    // alone in it, on a laptop it left the second of the three's two rows empty under it
    const css = readFileSync(new URL('../site/css/today.css', import.meta.url), 'utf8');
    assert.ok(css.indexOf('\n  .asked-cut > .today { grid-template-rows: auto; }') > css.indexOf('\n  .today { grid-template-rows: repeat(2, minmax(0, 1fr)); }'));
    assert.deepEqual(cutBesides([]), ON_FRONT);
    assert.doesNotMatch(cutHtml(), /today/);
  });

  it('has it for everybody, whoever is new too, and nothing on the page waits for its script', () => {
    // all eight readers new to the page chose it with one to guess at, and no job there was harder (25 Dec 2026)
    const css = readFileSync(new URL('../site/css/today.css', import.meta.url), 'utf8');
    assert.deepEqual([...css.matchAll(/^[^\n]*\{ display: none; \}/gm)].filter(([rule]) => /\.today(?![-\w])/.test(rule)).map(([rule]) => rule), ['.asked-cut > .today[hidden] { display: none; }']);
    assert.doesNotMatch(sitePage('home', 'https://reels.example', { values: { here: 'on', ...aloneOn('2026-12-27') } }), /<script[^>]*today\.js|modulepreload[^>]*today\.js/);
  });

  it('goes without it where its script is lost, and the page is not loaded again for it, which took a photo out of the box', () => {
    assert.match(readFileSync(new URL('../site/js/examples.js', import.meta.url), 'utf8'), /import\('\.\/today\.js'\)\.catch\(\(\) => \{ today\.hidden = true; document\.querySelector\('\.promise-today'\)\?\.remove\(\); document\.getElementById\('mynotes-try'\)\?\.setAttribute\('data-turned', ''\); \}\);/, 'and the two that stand where the small one is on a phone are back');
  });

  it('is told of under the box to whoever has made a reel, and to nobody who was only sent one', () => {
    const boot = readFileSync(new URL('../site/js/boot.js', import.meta.url), 'utf8'), mine = readFileSync(new URL('../site/js/mine.js', import.meta.url), 'utf8');
    assert.match(boot, /if \(kept\.some\(\(reel\) => reel\.key \|\| reel\.made\)\) root\.dataset\.begun = 'yes';/);
    assert.match(mine, /if \(reels\.some\(\(reel\) => reel\.key \|\| reel\.made\)\) dataset\.begun = 'yes'; else delete dataset\.begun;/);
    assert.match(readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), /\n:root:not\(\[data-begun\]\) \.promise-today, :root\[data-begun\] #make :is\(\.promise-start, \.promise-new\) \{ display: none; \}/);
    assert.ok(!DAYS.some((question) => TRY_ONE.includes(question)), 'and none is one of the four that always stand by the box');
  });

  it('is over the wall whenever it is not to be seen under the box, and never goes from whoever looks at it, nor moves whoever is under it', () => {
    const names = ['MutationObserver', 'ResizeObserver', 'requestAnimationFrame', 'innerHeight', 'scrollBy'], had = names.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]), told = [];
    // the page as it is laid out: the question 500 high, 2,000 down, and the films under it
    let at = 0;
    const wall = { hidden: false, getBoundingClientRect: () => (wall.hidden ? { top: 0, bottom: 0 } : { top: 2000 - at, bottom: 2500 - at }), nextElementSibling: { getBoundingClientRect: () => ({ top: (wall.hidden ? 2000 : 2500) - at }) } };
    class Watch { constructor(look) { this.look = look; } observe(one, { attributeFilter = ['its size'] } = {}) { told.push([one.is, attributeFilter, this.look]); } }
    for (const [name, value] of Object.entries({ MutationObserver: Watch, ResizeObserver: Watch, requestAnimationFrame: (run) => run(), innerHeight: 700, scrollBy: ({ top }) => { at += top; } })) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    try {
      const first = { is: 'first', parentElement: { is: 'trying', parentElement: { is: 'box' } } };
      let seen = true;
      oneOfTwo(wall, first, { seen: () => seen });
      assert.deepEqual([wall.hidden, at], [true, 0]);
      assert.deepEqual(told.map(([is, what]) => [is, what]), [['first', ['its size']], ['trying', ['hidden', 'data-turned']], ['box', ['hidden', 'data-closed']]]);
      for (const [, , look] of told) { seen = !seen; look(); assert.deepEqual([wall.hidden, at], [seen, 0]); }
      const look = told[0][2];
      // among the films, 300 under the bar: they stay where they are on the screen, whichever way it goes
      [seen, wall.hidden, at] = [false, true, 1700];
      look();
      assert.deepEqual([wall.hidden, wall.nextElementSibling.getBoundingClientRect().top], [false, 300]);
      [seen, at] = [true, 2600];
      look();
      assert.deepEqual([wall.hidden, wall.nextElementSibling.getBoundingClientRect().top], [true, -100]);
      // and any of the question on the screen, it stays
      for (const from of [1310, 2000, 2490]) { [wall.hidden, at] = [false, from]; look(); assert.deepEqual([wall.hidden, at], [false, from]); }
    } finally { for (const [name, was] of had) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; } }
  });
  it('gives the way on the place of one that was not pressed, and crosses out the one that was', async () => {
    calmly(true);
    for (const [did, at, gives] of [[2, 0, 1], [2, 1, 0], [1, 1, 2], [0, 2, 1]]) {
      const { wall, three, why, stage } = stand(did), put = [];
      stage.dataset.gives = '';
      why.hidden = true;
      three.forEach((one, i) => { one.before = (what) => put.push([i, what === why]); });
      await startToday(wall, { storage: storageOf() }).press(at);
      assert.deepEqual([put, why.hidden, three.map((one) => Boolean(one.hidden)), three.map((one) => 'picked' in one.dataset)], [[[gives, true]], false, [0, 1, 2].map((i) => i === gives), [0, 1, 2].map((i) => i === at)]);
    }
    const css = readFileSync(new URL('../site/css/today.css', import.meta.url), 'utf8');
    assert.match(css, /\n\.first-three > \[hidden\] \{ display: none; \}/);
    assert.match(css, /\n\.first-who\[data-picked\]:not\(\[data-did\]\) > span \{ text-decoration: line-through 2px; \}/);
  });
  it('answers both places on the front page that ask it, as the arrow round brings the other up under the box', async () => {
    calmly(true);
    for (const which of [0, 1]) {
      const both = [stand(), stand()], storage = storageOf();
      await startBoth(both[0].wall, both[1].wall, { storage })[which].press(2);
      assert.deepEqual(both.map(({ says }) => says.textContent), ['Not c. It was b.', 'Not c. It was b.']);
      assert.deepEqual(storage.kept, { [TODAY]: '2026-12-27 2' });
    }
    const alone = stand();
    await startBoth(alone.wall, null, { storage: storageOf() })[0].press(1);
    assert.equal(alone.says.textContent, 'You got it. It was b.');
  });

  it('puts the next day\'s in its place without loading the page again, as somebody may have a letter in the box', async () => {
    calmly(true);
    const { wall } = stand(), next = stand(2).wall, put = [], swapped = [];
    // under it a question stands in for the day's own: left as it was, the new day's stood twice on some days (25 Dec 2026)
    const under = (...asked) => ({ children: asked.map((words) => ({ words, querySelector: () => (words ? { dataset: { asked: words } } : null), replaceWith: (other) => swapped.push([words, other.words]) })) });
    wall.nextElementSibling = under('a', 'b', null); next.nextElementSibling = under('a', 'c', null);
    next.dataset.day = '2026-12-28'; next.children = ['the next three'];
    Object.assign(wall, { replaceChildren: (...what) => { put.push(...what); wall.querySelector = next.querySelector; } });
    // and the small one under the box, which is on the same page
    const { wall: first } = stand(), small = stand(2).wall;
    small.dataset.day = '2026-12-28'; small.children = ['the small three'];
    Object.assign(first, { replaceChildren: (...what) => { first.put = what; first.querySelector = small.querySelector; } });
    const idea = { replaceWith: (one) => { idea.now = one; } }, tomorrows = { dataset: { still: 'a' }, addEventListener: (type) => { tomorrows.wakes = type; } };
    const read = () => ({ querySelector: (which) => (which === '.first-guess' ? small : which === '.mynotes-idea' ? tomorrows : next) }), ask = async (url) => { put.push(url); return { ok: true, text: async () => 'the page' }; };
    assert.equal(await freshToday(wall, { ask, read, first, idea }), true);
    assert.deepEqual([idea.now === tomorrows, tomorrows.wakes], [true, 'click'], 'and the one ready in the box');
    assert.deepEqual([first.put, first.dataset.day], [['the small three'], '2026-12-28']);
    assert.deepEqual([put, wall.dataset.day, swapped], [['/', 'the next three'], '2026-12-28', [['b', 'c']]]);
    assert.equal(await freshToday(wall, { ask, read, first }), false, 'the same day is left as it is');
    assert.equal(await freshToday(wall, { ask: async () => { throw new Error('no line'); }, read, first }), false);
    assert.match(readFileSync(new URL('../site/js/today.js', import.meta.url), 'utf8'), /keepsToday\(wall, wall\.closest\('\.asked-cut'\) \? \{ storage: \{ getItem: \(name\) => asks\.get\(name\) \?\? null, setItem: \(name, at\) => asks\.set\(name, at\) \}, again: \(\) => freshToday\(wall\) \} : \{\}\);/);
  });
});

describe('the examples page, as it is served', () => {
  it('has the day\'s question, and the next day\'s from midnight in London, with another tag', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'today-'));
    mock.timers.enable({ apis: ['Date'], now: Date.UTC(2026, 11, 27, 23, 59) });
    const writer = async () => { throw new Error('nobody asks for a reel here'); };
    writer.made = {};
    const server = createService({ reels: new Reels({ store: new DiskStore(tmp) }), writer, log: () => {}, listed: true, baseUrl: 'https://reels.example' });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    after(() => { server.close(); server.closeAllConnections(); mock.timers.reset(); rmSync(tmp, { recursive: true, force: true }); });
    const page = async () => { const res = await fetch(`http://127.0.0.1:${server.address().port}/examples`); return { res, html: await res.text() }; };
    const asked = async () => { const { res, html } = await page(); return [res.status, /<h2 id="today-asks">([^<]*)</.exec(html)?.[1], res.headers.get('etag')]; };
    const [status, now, tag] = await asked();
    assert.deepEqual([status, now], [200, 'Why is the sea salty?']);
    assert.deepEqual(await asked(), [200, now, tag], 'the same all day');
    // four of eight readers met today's again a screen further down (25 Dec 2026): each question is on the page once, and tomorrow's nowhere
    const all = [...(await page()).html.matchAll(/data-asked="([^"]+)"/g)].map(([, words]) => words);
    assert.equal(new Set(all).size, all.length);
    assert.ok(all.includes('Why is the sea salty?') && !all.includes(DAYS[2]));
    mock.timers.setTime(Date.UTC(2026, 11, 28, 0, 1));
    const after12 = await asked();
    assert.equal(after12[1], DAYS[2]);
    assert.notEqual(after12[2], tag);
  });
});
