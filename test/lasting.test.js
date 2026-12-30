// The lasting pages (service/lasting.mjs, site/pages/answer.html, site/js/answer.js): one for each question on the wall whose words have been read again.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { DRAWN } from '../src/drawn.js';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { drawCard } from '../service/card.mjs';
import { fullWall, moreAsked, wallHtml } from '../service/examples.mjs';
import { drawScenes } from '../service/frames.mjs';
import { LASTING, lastingAt, lastingOf, lastingReel, lastingStill, overStill } from '../service/lasting.mjs';
import { mends } from '../service/mends.mjs';
import { Reels, SPEECHIFY_NARRATORS } from '../service/reels.mjs';
import { createService, keptReady } from '../service/server.mjs';
import { lastingPage, sitemapXml, WATCH, watchPage } from '../service/site.mjs';
import { DiskStore } from '../service/store.mjs';
import { filmOf } from '../service/tries.mjs';
import { reelFromData } from '../src/format.js';
import { LINES, startAnswer } from '../site/js/answer.js';
import { onCounted } from '../site/js/count.js';
import { BUSY_SAYS } from '../site/js/given.js';
import { askToPlay } from '../site/js/reels.js';

const BASE = 'https://reels.example', NAME = 'why-does-popcorn-pop', QUESTION = 'Why does popcorn pop?';
const drawn = JSON.parse(readFileSync(new URL('../answers/index.json', import.meta.url), 'utf8'));
const unescaped = (html) => html.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

describe('the words of the lasting pages', () => {
  it('are the words said over the drawings, every one: a line changed since somebody read the page is read again before it goes in', () => {
    assert.ok(LASTING.length >= 60, `${LASTING.length}`);
    for (const name of LASTING) {
      const { question, scenes } = lastingOf(name);
      assert.deepEqual(scenes.map(({ say }) => say), drawn[name]?.says, name);
      assert.match(question, /^[A-Z].*\?$/, name);
      for (const { title, caption } of scenes) assert.ok(title && caption, `${name}: "${title}", "${caption}"`);
      assert.equal(new Set(scenes.map(({ title }) => title)).size, scenes.length, `${name}: two scenes with one heading`);
    }
  });

  it('make a reel the player can play, each of its pictures drawn', () => {
    for (const name of LASTING) {
      const raw = lastingReel(name);
      assert.ok(raw.scenes.every(({ picture }) => picture.type === 'drawn'), name);
      assert.equal(reelFromData(raw).title, lastingOf(name).question);
    }
  });

  it('are led to from the wall, wherever a question on it has a page', () => {
    const links = [...wallHtml().matchAll(/href="([^"]+)" data-asked="([^"]+)"/g)].map(([, href, words]) => [href, unescaped(words)]);
    assert.ok(links.length > 50);
    for (const [href, words] of links) assert.equal(href, lastingAt(words) ?? '/#make', words);
    assert.ok(links.filter(([href]) => href.startsWith('/watch/')).length >= 60);
    assert.equal(lastingAt('Is this one of ours?'), null);
    assert.equal(lastingOf('toString'), null);
  });

  it('lead to one another, each to eight, so none is met only from the wall', () => {
    const met = new Map();
    for (const name of LASTING) {
      const to = [...moreAsked(lastingOf(name).question).matchAll(/href="\/watch\/([^"]+)"/g)].map(([, one]) => one);
      assert.equal(new Set(to).size, to.length);
      assert.ok(!to.includes(name), `${name} leads to itself`);
      for (const one of to) met.set(one, (met.get(one) ?? 0) + 1);
    }
    for (const [, words] of wallHtml().matchAll(/href="\/watch\/[^"]+" data-asked="([^"]+)"/g)) assert.ok(met.get(lastingAt(unescaped(words)).slice(7)) >= 8, words);
    assert.ok(fullWall(Array.from({ length: 62 }, String)).asked.length > 8);
  });
});

describe('a lasting page', () => {
  const html = lastingPage(NAME, BASE, { listed: true, lasts: new Map([[QUESTION, 42]]) }), { scenes } = lastingOf(NAME);

  it('is its cartoon first of its pictures, and one Play, with its first picture there before any script is', () => {
    assert.equal(html.match(/<section class="watch[\s\S]*?<\/section>/)[0].match(/btn-gold|class="reel-big"/g).length, 2, 'Play, and at its end Ask your own: nothing else is gold');
    assert.match(html, /<div class="reel-screen">\s*<img class="reel-still" src="\/watch\/why-does-popcorn-pop\/1\.png"[^>]*><canvas/);
    assert.ok(html.indexOf('reel-still') < html.indexOf('class="strip"'));
    assert.match(readFileSync(new URL('../site/css/answer.css', import.meta.url), 'utf8'), /\.reel:is\(\.all-words, :not\(\.big-shown\)\) > \.reel-screen > \.reel-still \{ visibility: hidden; \}/, 'and gone once the player draws, or a strip of it stands under the rest');
    assert.match(html, /<span class="on" data-room="42 seconds"><svg class="ico"[^>]*>.*?<\/svg>Play<\/span>/, 'with room for how long it is, which the script puts there');
    assert.doesNotMatch(lastingPage(NAME, BASE), /data-room="[^"]*seconds/, 'and none for a length it does not know');
  });

  it('has a title in the words people search with, where its question is in words of our own', () => {
    const key = lastingPage('how-does-a-key-know-its-own-lock', BASE, { listed: true });
    assert.match(key, /<title>How does a lock and key work\? A short cartoon - Pixel Reel<\/title>/);
    assert.match(key, /<h1 [^>]*>How does a key know its own lock\?<\/h1>/, 'and on the page, and in a chat, the question it answers');
    assert.match(key, /property="og:title" content="How does a key know its own lock\?"/);
    const searched = LASTING.map((name) => lastingOf(name).search);
    assert.equal(new Set(searched).size, searched.length, 'no two pages are for the same search');
    for (const words of searched) assert.ok(/^[A-Z].*\?$/.test(words) && words.length < 56, `${words} (a search shows about sixty letters)`);
  });

  it('has every word of it written out under its own picture, and an empty picture last, for whoever is reading', () => {
    const strip = html.match(/<ol class="strip" data-here="off" data-mic="off">[\s\S]*?<\/ol>/)[0], frames = strip.match(/<li[\s\S]*?<\/li>/g);
    assert.equal(frames.length, scenes.length + 1);
    scenes.forEach(({ caption, say }, i) => {
      assert.equal(unescaped(frames[i].match(/<p>([^<]+)<\/p>/)[1]), say);
      assert.equal(unescaped(frames[i].match(/alt="([^"]+)"/)[1]), caption);
      assert.ok(frames[i].includes(`src="/watch/${NAME}/${i + 1}.png"`));
    });
    assert.match(frames.at(-1), /href="\/#make"><span>What have you always wondered\?<\/span>/);
  });

  it('has the box itself in the empty picture, where the service makes reels: it asked, and the box to answer in was on another page', () => {
    const here = lastingPage(NAME, BASE, { here: true, mic: true }), strip = here.match(/<ol class="strip" data-here="on" data-mic="on">[\s\S]*?<\/ol>\s*(?:<p class="strip-from">|<\/div>)/)[0], last = strip.slice(strip.lastIndexOf('<li class="strip-yours strip-box">'));
    assert.match(last, /<h2 class="mynotes-title" id="mynotes-title">What have you always wondered\?<\/h2>/);
    assert.equal(here.split('id="mynotes-box"').length, 2, 'the one box on the page');
    assert.match(last, /<a class="strip-still" href="\/how"><span>What have you always wondered\?<\/span><strong class="btn btn-gold">See what it is<\/strong><\/a>/, 'and where no script can ask, what this is');
    assert.ok(last.includes('id="mynotes-box"') && last.includes('In your own words: why does popcorn pop?'), 'and a class still has its lines to write on');
    assert.doesNotMatch(here.match(/<main[\s\S]*<\/main>/)[0].replace(/<section class="asked[\s\S]*/, ''), /href="\/#make"/, 'nothing on it leads away to the box');
    assert.match(here, /<a class="btn btn-gold" href="#mynotes-box">Ask your own<\/a>/, 'as it ends, down to the box under it');
    assert.match(html, /<a class="btn btn-gold" href="\/#make">Ask your own<\/a>/, 'and where it makes none, to where one is made');
    const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8'), main = readFileSync(new URL('../site/js/main.js', import.meta.url), 'utf8');
    assert.match(main, /if \(document\.querySelector\('\.strip-box > #mynotes:not\(\[hidden\]\)'\)\) wake\(startOwn\);/, 'and it is awake there');
    assert.match(notes, /export function startOwn\(\) \{[\s\S]{0,500}bringsBack\(notes, '#mynotes-box'\);/, 'out of a full screen, with the keyboard in it');
    assert.match(notes, /const page = panel\.closest\('\.strip-box, section'\);/, 'what is dropped on that square goes in it, and not a picture dragged a little anywhere in the comic');
    assert.match(readFileSync(new URL('../site/js/boot.js', import.meta.url), 'utf8'), /querySelector\('\.mynotes\[data-first\] #mynotes-make, \.strip-box #mynotes-make'\)/, 'and Make it waits for the box to wake there too, and does not say nothing');
    assert.match(readFileSync(new URL('../site/js/menu.js', import.meta.url), 'utf8'), /main a\.btn\[href="#mynotes-box"\]/, 'nor does the bar say Make a reel beside Ask your own');
    assert.match(readFileSync(new URL('../site/css/answer.css', import.meta.url), 'utf8'), /@media print \{\s*\.page-answer main > :not\(\.strip-part\), \.strip-yours > :is\(a, \.mynotes\) \{ display: none !important; \}/, 'and not on paper');
  });

  it('is one sheet of a comic on paper, called by its question, with a line to write another on and the way back to it', () => {
    assert.match(html, /<h2 id="strip-title"><span class="on-screen">Or read it all\.<\/span><span class="on-paper">Why does popcorn pop\?<\/span><\/h2>/);
    assert.match(html, /<button class="btn btn-paper" type="button" id="strip-print">Print it<\/button>/);
    assert.match(html, /<div class="on-paper strip-paper"><p>In your own words: why does popcorn pop\?<\/p><p class="strip-line"><\/p>[\s\S]*?<p>What would you ask next\?<\/p><p class="strip-line"><\/p>[\s\S]*?<svg/);
  });

  it('leaves no gap in a row of its comic on a laptop, however many squares it has', () => {
    // the terms, six squares where there is nothing to pay for, stood two, three and one alone beside nothing (25 Dec 2026)
    const css = readFileSync(new URL('../site/css/answer.css', import.meta.url), 'utf8').replaceAll(' of :not(.on-paper)', ''), wide = css.slice(css.indexOf('min-width: 60rem'));   // the squares there are on a screen
    const rules = [...wide.matchAll(/^ {2}\.strip:has\(> :last-child:nth-child\(3n \+ (\d)\)\) > li:is\(([^{]*)\):nth-child\(n\) \{ grid-column: span 3; \}$/gm)];
    assert.equal(rules.length, 2);
    const picks = (which, i, n) => [...which.matchAll(/:nth-(last-)?child\((?:-n \+ )?(\d)\)/g)].some(([one, last, at]) => { const place = last ? n - i + 1 : i; return one.includes('-n') ? place <= Number(at) : place === Number(at); });
    for (let n = 4; n <= 13; n++) {
      let row = 0;
      for (let i = 1; i <= n; i++) {
        const span = rules.some(([, left, which]) => n % 3 === Number(left) && picks(which, i, n)) ? 3 : 2;
        assert.ok(row + span <= 6, `${n} squares: a gap before number ${i}`);
        row = (row + span) % 6;
      }
      assert.equal(row, 0, `${n} squares: a gap in the last row`);
    }
  });
  it('has its last words no wider than a phone, where somebody has their browser\'s own letters doubled', () => {
    // "wondered?" is one word, in letters that grew with theirs: the whole page went 82 pixels off the side at 320, and 12 at 390 (25 Dec 2026)
    const css = readFileSync(new URL('../site/css/answer.css', import.meta.url), 'utf8');
    assert.match(css, /\.strip-yours > a > span \{ font: min\(2\.75rem, 17vw\)\/1 var\(--pixel\);/);
    assert.match(css, /\.strip-box \.mynotes-title \{[^}]*font: min\(2\.75rem, 17vw\)\/1 var\(--pixel\);/, 'and where the box is in the square itself');
    assert.match(css, /\.strip-yours > a \{[^}]*padding: 1\.5rem min\(1\.5rem, 5vw\);/);
  });

  it('has the question, its answer in a sentence and who says so over the cartoon, and says that there is a cartoon', () => {
    // eight in eight who had searched for a question wanted a sentence; met with it under the picture or over it, eight in eight chose over it (25 Dec 2026)
    const first = lastingOf('why-does-popcorn-pop').scenes[0].say, top = html.slice(html.indexOf('<div class="answer-head">'), html.indexOf('class="reel '));
    assert.match(top, /<h1 id="watch-title" data-quiet>Why does popcorn pop\?<\/h1>/, 'with no cloud behind it');
    assert.ok(unescaped(top).includes(`<p class="answer-says" data-quiet>${first}</p>`));
    assert.match(top, /<p class="answer-from" data-quiet>From <a href="https:\/\/www\.popcorn\.org\/[^"]+">the Popcorn Board<\/a>\.<\/p>/);
    assert.equal(html.match(/<h1/g).length, 1);
    const says = 'A short cartoon with a voice and captions.';
    assert.ok(html.includes(`<p class="reel-title">Or watch it</p>`) && html.includes(`<div class="reel-words" aria-hidden="true"><p class="on">${says}</p>`), 'before any script');
    assert.match(html, /<div data-asks="Or watch it" data-opens="drawn" class="reel big-shown"/, 'and as the player calls it, until it plays');
    assert.equal(lastingReel('why-does-popcorn-pop').intro, says);
    assert.match(html, /<html [^>]*data-beside/, "its words and keys beside its picture on a computer (boot.js)");
    assert.match(html, /<li class="on-paper"><div class="strip-shows"><img [^>]*height="488" decoding/, 'the square that is on paper only is fetched all the same: one nobody scrolls to was blank in what Safari printed');
  });

  it('has one way to a question of their own on its first screen, and what it gets them, as a reel of the site\'s own has', () => {
    // ten readers in ten who came for one answer could not tell that they might ask for another: "Make a reel", in the bar, was all that said so (29 Dec 2026)
    for (const page of [lastingPage('why-does-popcorn-pop', BASE, { here: true }), watchPage('blue-sky', BASE, { here: true })]) {
      const top = page.slice(page.indexOf('<div class="answer-head">'), page.search(/<div data-asks/));
      assert.match(top, /<p class="answer-own" data-quiet><a class="btn btn-paper" href="#mynotes-box">Ask your own<\/a> <span>Any question, in a cartoon like this\. <span class="promise-start">No <span class="whole">sign-up<\/span>\.<\/span><\/span><\/p>/);
      assert.ok(page.includes(' id="mynotes-box"'), 'to the box, further down the same page');
    }
    assert.match(watchPage('blue-sky', BASE), /<a class="btn btn-paper" href="\/#make">Ask your own<\/a>/, 'and where it makes none itself, to the front page');
    // the bar's own way to it goes while this one is in sight (menu.js)
    assert.match(readFileSync(new URL('../site/js/menu.js', import.meta.url), 'utf8'), /main a\.btn\[href="#mynotes-box"\]/);
  });

  it('has a reel of the site\'s own say its answer over it too, and not that it is a cartoon, which its player says', () => {
    // two readers in two found their question said again there, and no word of an answer (29 Dec 2026)
    const over = (name) => unescaped(/<p class="answer-says" data-quiet>([^<]*)<\/p>/.exec(watchPage(name, BASE))[1]);
    assert.equal(over('how-chatgpt-talks'), 'It guesses the next word, then the next, from practice on a huge amount of writing. So it can be wrong, and sound just as certain.');
    for (const name of WATCH) assert.doesNotMatch(over(name), /A short cartoon, read aloud|\.\s*,|^$/, name);
    assert.match(watchPage('blue-sky', BASE), /<html [^>]*data-beside/, 'its words beside its picture on a computer, as an answer\'s are');
    assert.match(watchPage('blue-sky', BASE), /<p class="reel-title">Or watch it<\/p>/);
  });

  it('has a Play on a phone\'s first screen before any script, and on its side the words beside the picture', () => {
    // over the cartoon, the words pushed its key under the foot of every phone, and with the phone on its side the whole cartoon (25 Dec 2026)
    const css = readFileSync(new URL('../site/css/answer.css', import.meta.url), 'utf8');
    assert.match(readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), /\nhtml:not\(\[data-made\], \[data-asked\], \[data-low\]\) \.watch \.reel\.big-shown/, 'nothing takes the big Play away there');
    assert.match(html, /<div data-asks="Or watch it" data-opens="drawn" class="reel big-shown"/, 'and it stands where it will: it moved as the player woke');
    assert.match(css, /@media screen and \(orientation: landscape\) and \(max-height: 500px\) \{\s*html \.watch\.answer \.watch-in \{ display: grid;/, 'and with the biggest letters too, whose own rule for a reel\'s page (site.css) is as strong');
  });

  it('names over the cartoon only a page that says what the answer says', () => {
    // the NHS's page on botulism is there for the jar whose lid is domed, not for how to open one
    assert.match(lastingPage('how-do-you-open-a-stuck-jar', BASE), /<p class="answer-from" data-quiet>From <a href="[^"]+">Which\?<\/a><\/p>/);
    for (const name of LASTING) assert.match(lastingPage(name, BASE), /<p class="answer-from"/, `${name}: somebody says so`);
    assert.match(lastingPage('how-does-insurance-make-any-money', BASE), /<p class="answer-from" data-quiet>From <a href="[^"]+">The Motley Fool, on how insurers earn<\/a>\.<\/p>/);
    assert.match(lastingPage('how-do-you-open-a-stuck-jar', BASE), /See for yourself: <a [^>]+>Which\?<\/a>; <a [^>]+>the NHS, on botulism<\/a>/, 'where every page is');
  });

  it('has its clock wait as long as its words say', async () => {
    // "wait an hour before you brush", under a clock that went from eight to half past eight (25 Dec 2026)
    const name = 'why-does-toothpaste-ruin-orange-juice', last = lastingOf(name).scenes.length - 1;
    assert.match(lastingOf(name).scenes[last].say, /\bwait an hour\b/);
    // and in the order they come: "a little while" was said over the hour, and "wait an hour" over a quarter of one
    const said = lastingOf(name).scenes[last].say, part = (words) => (said.indexOf(words) + words.length) / said.length;
    const [soon, waited] = (await drawScenes(lastingReel(name), { parts: [part('after brushing'), part('before you brush') + 0.02] }))[last].frames, at = (canvas, dx, dy) => [...canvas.getContext('2d').getImageData(3 * (13 + dx), 3 * (14 + dy), 1, 1).data].slice(0, 3).join();
    const filled = '255,217,138', round = [[4, -4], [4, 4], [-4, 4], [-4, -4]];
    assert.deepEqual(round.map(([dx, dy]) => at(waited, dx, dy) === filled), [true, true, true, true], 'the whole of it, once round, and so it is on paper');
    assert.deepEqual(round.map(([dx, dy]) => at(soon, dx, dy) === filled), [true, false, false, false], 'and only a little while after the brush');
  });

  it('answers what people type next, each in a line or two with who says so, and has no such part where it has none', () => {
    const with_ = LASTING.filter((name) => lastingOf(name).also.length);
    assert.ok(with_.length >= 5);
    for (const name of with_) {
      const { question, also } = lastingOf(name), page = lastingPage(name, BASE);
      assert.equal(page.split('class="section also-part"').length, 2);
      for (const { question: asks, answer, name: who, url } of also) {
        assert.ok(asks.endsWith('?') && asks !== question, asks);
        assert.ok(answer.split(' ').length <= 45, `${asks}: ${answer.split(' ').length} words`);
        assert.ok(new URL(url).protocol === 'https:' && who, asks);
      }
      assert.equal([...page.matchAll(/<div><h3>[^<]+\?<\/h3><p>[^<]+<\/p><p class="also-from">From <a href="https:[^"]+">[^<]+<\/a>\.?<\/p><\/div>/g)].length, also.length, name);
    }
    assert.ok(!html.includes('also-part'));
  });

  it('says where its facts can be looked up, on the page and on paper', () => {
    const flamingos = lastingPage('why-do-flamingos-stand-on-one-leg', 'https://reels.example');
    assert.match(flamingos, /<p class="strip-from">See for yourself: <a href="https:\/\/[^"]+">[^<]+<\/a>; <a href="https:\/\/[^"]+">[^<]+<\/a>\.<\/p>/);
    for (const name of LASTING) assert.ok([1, 2, 3].includes(lastingOf(name).from.length), name);
    for (const name of LASTING) assert.doesNotMatch(lastingPage(name, 'https://reels.example'), /[.?!]<\/a>\.<\/p>/, `${name}: "Which?." ends twice`);
    for (const name of LASTING) for (const { name: who, url } of lastingOf(name).from) {
      assert.match(url, /^https:\/\/[a-z0-9.-]+\.[a-z]+\/\S*$/, `${name}: ${url}`);
      assert.ok(who.length > 2 && who.length < 70 && !/https?:|www\./.test(who), `${name}: ${who}, as a person would say it`);
    }
  });

  it('has over each still what the player writes there by the end of its line, as letters: the still itself has none', () => {
    const over = (picture) => [...overStill(picture).matchAll(/<text([^>]*)>([^<]*)<\/text>/g)].map(([, how, words]) => [words, how.trim()]);
    assert.deepEqual(over({ labels: [{ text: 'heat', x: 28, y: 49 }, { text: 'gone', x: 3, y: 3, to: 0.5 }, { text: 'R&D', x: 10, y: 20, from: 0.6 }] }), [['heat', 'x="85" y="147"'], ['R&amp;D', 'x="31" y="60"']]);
    const cells = DRAWN.cols * DRAWN.rows, card = { colours: ['#fffaf0', '#13203a'], moments: [`A${cells}`], labels: [{ text: 'postcode', x: 50, y: 30 }] };
    assert.deepEqual(over(card), [['postcode', 'class="on-pale" x="151" y="90"']], 'dark on something pale, as the player has it');
    assert.deepEqual(over({ ...card, moments: [`B${cells}`] }), [['postcode', 'x="151" y="90"']]);
    assert.match(readFileSync(new URL('../site/css/answer.css', import.meta.url), 'utf8'), /\.strip-shows \.on-pale \{ fill: #1a1a24; stroke: #fffdf2; \}/);
    assert.equal(overStill({}), '');
    assert.match(over({ title: 'POP!' })[0][1], /font-size="46"/);
    assert.match(over({ title: 'NOISE-CANCELLING' })[0][1], /font-size="42"/, 'a long name is smaller, so it is all there');
    assert.ok(html.match(/<ol class="strip" data-here="off" data-mic="off">[\s\S]*?<\/ol>/)[0].includes('>POP!</text></svg></div>'));
  });

  it('is called by the question in a search, says its answer under it, and shows its own picture where it is sent', () => {
    assert.match(html, /<title>Why does popcorn pop\? A short cartoon - Pixel Reel<\/title>/);
    assert.ok(unescaped(html.match(/<meta name="description" content="([^"]+)"/)[1]) === scenes[0].say);
    assert.match(html, /<link rel="canonical" href="https:\/\/reels\.example\/watch\/why-does-popcorn-pop"/);
    assert.match(html, /property="og:image" content="https:\/\/reels\.example\/watch\/why-does-popcorn-pop\/card\.png"/);
    // whoever hears a link's picture read out was told of the first scene, and it is never the one shown (25 Dec 2026)
    for (const name of LASTING) { const { question, scenes: told } = lastingOf(name); assert.ok(unescaped(lastingPage(name, BASE).match(/property="og:image:alt" content="([^"]+)"/)[1]) === `${question} ${told[filmOf(question).scene].caption}`, name); }
    assert.doesNotMatch(html, /noindex/);
    assert.match(lastingPage(NAME, BASE, { listed: false }), /noindex/, 'nor listed before the rest of the site is');
  });

  it('is shown in a message by its own still, whatever the picture bank has of the thing', async () => {
    const raw = lastingReel('why-do-flamingos-stand-on-one-leg'), { scene } = filmOf(raw.title);
    const [its, first, bank] = await Promise.all([{ still: scene }, { still: 0 }, {}].map((how) => drawCard(raw, { seconds: 57, ...how })));
    assert.equal(new Set([its, first, bank].map((png) => createHash('sha256').update(png).digest('hex'))).size, 3);
    const { loadImage, createCanvas } = await import('@napi-rs/canvas'), g = createCanvas(1200, 630).getContext('2d');
    g.drawImage(await loadImage(its), 0, 0);
    const colours = new Set(raw.scenes[scene].picture.colours), seen = [0, 255, 256, 500, 700, 855].map((x) => `#${Buffer.from(g.getImageData(x, 463, 1, 1).data.slice(0, 3)).toString('hex')}`);
    assert.ok(seen.every((c) => colours.has(c)), `from side to side of it: ${seen}`);
  });

  it('is in the list a search reads only where the service has the pages', () => {
    assert.ok(sitemapXml(BASE, null, { lasting: true }).includes(`<loc>${BASE}/watch/${NAME}</loc>`));
    assert.ok(!sitemapXml(BASE).includes(NAME));
  });

  it('has a still of each scene, eight pixels to each of the drawing', () => {
    const png = lastingStill(NAME, 1);
    assert.deepEqual([png.subarray(1, 4).toString(), png.readUInt32BE(16), png.readUInt32BE(20)], ['PNG', 856, 488]);
    assert.ok(png.length < 12_000, `${png.length} bytes`);
    assert.equal(lastingStill(NAME, scenes.length + 1), null);
  });
});

describe('the lasting page in a browser', () => {
  const store = () => { const all = new Map(); return { getItem: (k) => all.get(k) ?? null, setItem: (k, v) => all.set(k, String(v)), removeItem: (k) => all.delete(k) }; };
  const page = ({ clips = true, allowed = true } = {}) => {
    const root = new EventTarget(), played = [], went = [];
    root.pixelreel = { show: { reel: { title: QUESTION, scenes: [{}, {}] }, clipFor: () => (clips ? {} : null) }, start: () => played.push('played'), soundAllowed: async () => allowed };
    return { root, played, went, page: { dataset: { asked: 'play' } }, go: (to) => went.push(to) };
  };

  it('plays as it opens where its question was just pressed on the wall, and otherwise waits for Play', async () => {
    const storage = store(), pressed = page(), opened = page();
    askToPlay(storage, NAME);
    await startAnswer(pressed.root, NAME, { storage, page: pressed.page, go: pressed.go });
    assert.deepEqual([pressed.played, pressed.page.dataset.asked], [['played'], undefined]);
    await startAnswer(opened.root, NAME, { storage, page: opened.page, go: opened.go });
    // from the front page's box on a phone, as boot.js marks it: counted by itself, and here, as that page may have had no script yet (30 Dec 2026)
    const told = [], idea = page();
    onCounted((name, params) => told.push([name, params.step, params.how]));
    assert.deepEqual(told, [], 'and one pressed on the wall is not');
    idea.page.dataset.idea = '';
    askToPlay(storage, NAME);
    await startAnswer(idea.root, NAME, { storage, page: idea.page });
    assert.deepEqual([idea.played, told], [['played'], [['make_step', 'next_pressed', 'idea']]]);
    assert.deepEqual(opened.played, [], 'opened again, or from a search, nothing makes a sound that was not asked for');
  });

  it('waits for Play where the browser lets no sound start by itself', async () => {
    const storage = store(), one = page({ allowed: false });
    askToPlay(storage, NAME);
    await startAnswer(one.root, NAME, { storage, page: one.page, go: one.go });
    assert.deepEqual([one.played, one.page.dataset.asked], [[], undefined], 'with its big Play in sight');
  });

  /** A page with its second line never read: its player, saying what it was told to do, and the service, whose answers are `says`' by turns, the last again and again. */
  const unread = (says) => {
    const did = [], root = new EventTarget(), later = [...says];
    const player = root.pixelreel = {
      show: { reel: { title: QUESTION, scenes: [{ say: 'One.' }, { say: 'Two.' }] }, clipFor: ({ say }) => (say === 'One.' ? {} : null) }, coming: false,
      open(show) { this.coming = show.coming; did.push('open'); }, unlock: () => did.push('unlock'), start: () => did.push('start'), soundAllowed: async () => true,
      takeClips(clips, more) { this.coming = more; did.push(`clips ${clips.map(({ file }) => file)} ${more}`); }, takeReel(raw, clips, more) { this.coming = more; did.push(`reel ${raw} ${clips.map(({ file }) => file)} ${more}`); }
    };
    const ask = async (path, { method = 'GET' } = {}) => {
      if (!path.endsWith('manifest.json')) did.push(`${method} ${path}`);
      const answer = path.endsWith('reel.json') ? 'drawn' : later.length > 1 ? later.shift() : later[0];
      if (answer instanceof Error) throw answer;
      return { ok: answer !== null, status: answer === null ? 503 : 200, json: async () => answer };
    };
    let at = 0;
    return { root, player, did, how: { storage: store(), page: { dataset: {} }, ask, now: () => at, wait: async (ms) => { at += ms; await null; } } };
  };
  const settled = () => new Promise((ok) => { setTimeout(ok, 5); });
  const one = { file: 'one.mp3' }, two = { file: 'two.mp3' };

  it('has a line nobody has read read as Play is pressed, and plays it as it comes, on the page it was pressed on', async () => {
    const { root, player, did, how } = unread([{ reading: true }, { clips: [one], more: true }, new TypeError('a tunnel'), { clips: [one], more: true }, { clips: [one, two] }]), start = player.start;
    await startAnswer(root, NAME, how);
    assert.deepEqual(did, ['open'], 'nothing is asked for until Play is pressed');
    assert.equal(player.coming, true, 'and a line it lacks will be waited for');
    player.start();
    assert.deepEqual(did.slice(1), ['unlock', `POST /watch/${NAME}/voice`, 'start'], 'what it has plays in the press itself');
    await settled();
    assert.deepEqual(did.slice(4), [`clips /reels/${NAME}/audio/one.mp3 true`, `GET /reels/${NAME}/reel.json`, `reel drawn /reels/${NAME}/audio/one.mp3,/reels/${NAME}/audio/two.mp3 false`]);
    assert.equal(player.start, start, 'and pressed again, it has them all');
  });

  it('stands still for a line no longer than Peter takes over one, goes on in writing, and has the voice again as it comes', async () => {
    // the site had been asleep: his first line is there after forty seconds
    const { root, player, did, how } = unread([{ reading: true }, ...Array(40).fill({ clips: [], more: true }), { clips: [one], more: true }, { clips: [one, two] }]);
    player.narrator = { lastSource: 'waiting' };
    const { takeClips } = player, at = [];
    player.takeClips = function (clips, more) { if (!more) { at.push(how.now()); this.narrator.lastSource = 'unsaid'; } takeClips.call(this, clips, more); };
    await startAnswer(root, NAME, how);
    player.start();
    await settled();
    assert.deepEqual(at, [LINES.held], 'once, as long as a line takes him');
    assert.deepEqual(did.slice(4), ['clips  true', 'clips  false', `clips /reels/${NAME}/audio/one.mp3 true`, `GET /reels/${NAME}/reel.json`, `reel drawn /reels/${NAME}/audio/one.mp3,/reels/${NAME}/audio/two.mp3 false`].flatMap((x, i) => (i === 2 ? [`GET /reels/${NAME}/reel.json`, `reel drawn /reels/${NAME}/audio/one.mp3 true`] : [x])));
  });

  it('goes on in writing where a line cannot be read now, or does not come, and asks again at the next press', async () => {
    for (const says of [[null], [new TypeError('no internet')], [{ reading: true }, { clips: [one], more: true }]]) {
      const { root, player, did, how } = unread(says);
      await startAnswer(root, NAME, how);
      player.start();
      await settled();
      assert.deepEqual([did.at(-1), player.coming], ['clips  false', false], 'its words are on the screen, and nobody is left waiting');
      did.length = 0;
      player.start();
assert.deepEqual(did, ['unlock', 'clips  true', `POST /watch/${NAME}/voice`, 'start']);
    }
  });
});

describe('the lasting pages, served', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-lasting-'));
  after(() => rmSync(tmp, { recursive: true, force: true }));
  const { question, scenes } = lastingOf(NAME), said = scenes.map(({ say }) => say);

  /** The service with the popcorn kept ready, as `says` it, read by whoever is asked for; and `ask` for one of its addresses. */
  async function serving(folder, { says = said, mended = null, gate = async () => {}, ...more } = {}) {
    const read = [], films = [];
    const record = async (dir, log, onLine, { voice: given }) => {
      const voice = given ?? { engine: 'pocket', voice: 'peter_yearsley' };
      const reel = JSON.parse(await readFile(join(dir, 'reel.json'), 'utf8')), list = join(dir, 'audio', 'manifest.json');
      // as the real one does: what the folder has already is not read again (planClips in scripts/voices.mjs)
      const had = (await readFile(list, 'utf8').then(JSON.parse, () => ({ clips: [] }))).clips, clips = [];
      await mkdir(join(dir, 'audio'), { recursive: true });
      for (const { say: text } of reel.scenes) {
        const before = had.find((clip) => clip.text === text), clip = before ?? { text, file: `${createHash('sha256').update(`${voice.voice} ${text}`).digest('hex').slice(0, 16)}.mp3`, seconds: 6 };
        clips.push(clip);
        if (before) continue;
        await gate();
        await writeFile(join(dir, 'audio', clip.file), `${voice.voice} ${text}`);
        read.push(`${voice.voice} ${text}`);
        onLine(clips.length, reel.scenes.length, clip);
      }
      await writeFile(list, JSON.stringify({ ...voice, clips }));
      return {};
    };
    const reels = new Reels({ store: new DiskStore(join(tmp, folder)), record, video: async (dir) => { films.push(dir); await writeFile(join(dir, 'video.mp4'), 'film'); }, picture: async (raw) => Buffer.from(`card of ${raw.title}`), narrators: SPEECHIFY_NARRATORS, usual: 'imogen', ...more });
    const writer = async () => ({ format: 'pixelreel/1', title: question, general: true, scenes: scenes.map(({ title, caption }, i) => ({ title, caption, say: says[i], picture: { type: 'big', text: 'POP' } })) });
    writer.made = {};
    const log = () => {}, kept = { examples: [question], every: 2, patience: 60_000, ours: { manifest: { clips: [] }, sound: async () => null } };   // five seconds were not enough on a busy machine; and with nothing Peter has read kept here (spoken.mjs), which has every line of this one
    await keptReady({ reels, writer, log, make: true, ...kept }).prebuild();
    if (mended) reels.mended = mended;
    const server = createService({ reels, writer, log, kept, listed: true, baseUrl: BASE });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    after(() => { server.close(); server.closeAllConnections(); });
    const ask = (path, how) => fetch(`http://127.0.0.1:${server.address().port}${path}`, how);
    return { reels, read, films, server, writer, log, kept, ask, press: (origin = BASE) => ask(`/watch/${NAME}/voice`, { method: 'POST', headers: { origin } }) };
  }

  it('have the voice their question is kept in, and record and hand out nothing', async () => {
    const { ask, read, reels, server } = await serving('kept'), before = (await reels.store.list('saved')).length;
    // nobody who comes from a search waits to be told how long it is: a store that never answers is asked, and the page is there
    const { lengths } = server.saved;
    server.saved.lengths = () => new Promise(() => {});
    assert.doesNotMatch(await (await ask(`/watch/${NAME}`)).text(), /data-room="\d\d seconds"/);
    server.saved.lengths = lengths;
    await server.saved.lengths();
    const page = await ask(`/watch/${NAME}`), html = await page.text();
    assert.deepEqual([page.status, page.headers.get('x-robots-tag')], [200, null]);
    assert.match(html, /<span class="on" data-room="[^"]+"><svg class="ico"[^>]*>.*?<\/svg>Play/, `and has room for it once it is known: ${html.match(/data-room="[^"]*"/g)}`);
    assert.ok(html.includes('data-here="on"') && html.split('id="mynotes-box"').length === 2, 'with the box in its last square, as reels are made here');
    const reel = await (await ask(`/reels/${NAME}/reel.json`)).json(), { clips } = await (await ask(`/reels/${NAME}/audio/manifest.json`)).json();
    assert.deepEqual(clips.map(({ text }) => text), said);
    // a repeat visit asks whether they have changed, and is sent nothing again where they have not
    for (const file of ['reel.json', 'audio/manifest.json']) {
      const tag = (await ask(`/reels/${NAME}/${file}`)).headers.get('etag'), again = await ask(`/reels/${NAME}/${file}`, { headers: { 'if-none-match': tag } });
      assert.deepEqual([again.status, again.headers.get('etag'), await again.text()], [304, tag, ''], file);
      assert.equal((await ask(`/reels/${NAME}/${file}`, { headers: { 'if-none-match': '"another"' } })).status, 200, file);
    }
    assert.ok(reel.scenes.every(({ picture }) => picture.type === 'drawn' && picture.seconds > 0), 'its drawings, timed to that voice');
    const sound = await ask(`/reels/${NAME}/audio/${clips[2].file}`);
    assert.deepEqual([sound.headers.get('content-type'), (await sound.text()).endsWith(said[2])], ['audio/mpeg', true]);
    // a page open since before its voice changed asks by the names it had (soundBefore, saved.mjs)
    const { soundBefore } = server.saved, asked = [];
    server.saved.soundBefore = async (...before) => { asked.push(before); return Buffer.from('as it was'); };
    assert.equal(await (await ask(`/reels/${NAME}/audio/0123456789abcdef.mp3`)).text(), 'as it was');
    server.saved.soundBefore = soundBefore;
    assert.deepEqual([asked, (await ask(`/reels/${NAME}/audio/0123456789abcdef.mp3`)).status], [[[QUESTION, '0123456789abcdef.mp3']], 404]);
    // what the player inside a chat asks for, as Claude looks the page up (get_reel in mcp.mjs)
    const chat = await ask(`/watch/${NAME}/play.json`), played = await chat.json();
    assert.deepEqual([chat.headers.get('access-control-allow-origin'), played.state, played.title, played.reel, played.clips.map(({ text }) => text)], ['*', 'ready', QUESTION, reel, said]);
    assert.ok(played.clips.every(({ file, seconds }, i) => file.endsWith(`/reels/${NAME}/audio/${clips[i].file}`) && /^https?:/.test(file) && seconds > 0));
    for (const path of [`/watch/${NAME}/1.png`, `/watch/${NAME}/card.png`]) assert.deepEqual([(await ask(path)).status, (await ask(path)).headers.get('content-type')], [200, 'image/png'], path);
    // its player alone, for another website's frame, which is where a search is told that its cartoon plays (found.mjs)
    const framed = await ask(`/watch/${NAME}/embed`), frame = await framed.text();
    assert.deepEqual([framed.status, framed.headers.get('content-security-policy').includes("frame-ancestors 'none'")], [200, false]);
    assert.ok(frame.includes(`<title>${QUESTION} - Pixel Reel</title>`) && frame.includes(`data-at="/watch/${NAME}"`), 'and it asks for what the page plays');
    for (const path of [`/watch/${NAME}/99.png`, `/watch/${NAME}/0.png`, `/watch/${NAME}/more`, `/reels/${NAME}/audio/other.mp3`, `/reels/${NAME}/audio/..%2Freel.json`, `/reels/${NAME}`, '/watch/why-is-nothing-here']) assert.equal((await ask(path)).status, 404, path);
    assert.match(await (await ask('/sitemap.xml')).text(), /\/watch\/why-does-popcorn-pop</);
    assert.deepEqual([read.length, (await reels.store.list('saved')).length], [said.length, before]);
  });

  it('have the lines nobody has read read when Play is pressed there, those alone, once, and in no count', async () => {
    const says = said.with(1, 'As it was said at first, and it was wrong.').with(4, 'And this was wrong too.'), mended = mends([1, 4].map((i) => ({ was: says[i], say: said[i] })));
    let open = null;
    const shut = () => { let go; const until = new Promise((ok) => { go = ok; }); open = () => { open = null; go(); }; return until; }, gates = [];
    const { ask, press, reels, read, films, server, writer, log, kept } = await serving('rest', { says, mended, videoAfterVoice: true, gate: async () => { await gates.shift()?.(); } });
    const list = async (from = ask) => (await from(`/reels/${NAME}/audio/manifest.json`)).json(), texts = async () => { const { clips, more = false } = await list(); return [clips.map(({ text }) => text), more]; };
    const book = await reels.store.list('daybook'), had = read.length, drew = films.length, until = async (is) => { for (let i = 0; i < 200 && !(await is()); i++) await new Promise((ok) => { setTimeout(ok, 20); }); };
    assert.ok(book.length, 'the reel it was kept from is in the day book');
    assert.deepEqual(await texts(), [said.filter((_, i) => i !== 1 && i !== 4), true], 'what has been read is there, and never the old line under the new words');
    await reels.idle();
    assert.equal(read.length, had, 'nothing is read for somebody who only looks');

    assert.equal((await press('https://elsewhere.example')).status, 403, 'nor for another website');
    server.saved.readPerDay = 0;   // visitors have had all the day's readings: these are not of them
    gates.push(async () => {}, shut);
    assert.deepEqual((await Promise.all([press(), press(), press()])).map(({ status }) => status), [202, 202, 202]);
    await until(async () => (await texts())[0].length === said.length - 1 && open);
    assert.deepEqual(await texts(), [said.filter((_, i) => i !== 4), true], 'the first is there while the second is being read');
    const { file } = (await list()).clips[1];
    assert.equal(await (await ask(`/reels/${NAME}/audio/${file}`)).text(), `${read[had]}`);
    open();
    await until(async () => !(await texts())[1]);
    assert.deepEqual(await texts(), [said, false]);
    await reels.idle();
    await server.saved.settled();
    const reader = read[0].split(' ')[0];
    assert.deepEqual(read.slice(had), [said[1], said[4]].map((line) => `${reader} ${line}`), 'three people pressed, and each line was read once, by whoever had read the rest');
    assert.deepEqual([await reels.store.list('daybook'), films.length], [book, drew], 'nobody was handed a reel, so it is in no day book, and no film was drawn');

    // the next copy of the service has it, and reads nothing
    const next = createService({ reels, writer, log, kept, listed: true, baseUrl: BASE });
    await new Promise((ok) => next.listen(0, '127.0.0.1', ok));
    after(() => { next.close(); next.closeAllConnections(); });
    const there = (path, how) => fetch(`http://127.0.0.1:${next.address().port}${path}`, how);
    assert.deepEqual([(await list(there)).clips.length, (await list(there)).more], [said.length, undefined]);
    assert.equal((await there(`/watch/${NAME}/voice`, { method: 'POST', headers: { origin: BASE } })).status, 202);
    await reels.idle();
    assert.equal(read.length, had + 2);
  });

  it('have them read as Claude looks the page up too, and the player in the chat waits for them', async () => {
    const says = said.with(1, 'As it was said at first, and it was wrong.'), mended = mends([{ was: says[1], say: said[1] }]);
    let open; const shut = new Promise((ok) => { open = ok; }), gates = [];
    const { ask, reels, read, server } = await serving('chat', { says, mended, gate: async () => { await gates.shift(); } }), had = read.length;
    const play = async () => { const { state, playable, clips } = await (await ask(`/watch/${NAME}/play.json`)).json(); return [state, playable, clips.length]; };
    assert.deepEqual(await play(), ['ready', undefined, said.length - 1]);
    await reels.idle();
    assert.equal(read.length, had, 'to ask for it has nothing read');
    gates.push(shut);
    const look = async () => (await ask('/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_reel', arguments: { id: `${BASE}/watch/${NAME}` } } }) })).json();
    assert.equal((await look()).result.structuredContent.title, QUESTION);
    assert.deepEqual(await play(), ['recording', true, said.length - 1], 'it plays, and is told that the rest is coming');
    await look();
    open();
    await reels.idle();
    await server.saved.settled();
    await new Promise((ok) => { setTimeout(ok, 600); });   // how long a part of a voice is remembered (VOICE_KNOWN_MS)
    assert.deepEqual([await play(), read.length], [['ready', undefined, said.length], had + 1], 'read once, however often it is looked up');
    await look();
    assert.equal(read.length, had + 1);
  });

  it('are not begun on again at every look where they cannot be read, and a store that does not answer keeps nobody waiting', async () => {
    const says = said.with(1, 'As it was said at first, and it was wrong.'), mended = mends([{ was: says[1], say: said[1] }]);
    let broken = false, begun = 0;
    const { ask, reels, server } = await serving('chat-broken', { says, mended, gate: async () => { if (broken) { begun++; throw new Error('no voice'); } } });
    const look = async () => (await ask('/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_reel', arguments: { id: `${BASE}/watch/${NAME}` } } }) })).json();
    broken = true;
    for (let n = 0; n < 3; n++) { await look(); await reels.idle(); await server.saved.settled(); await new Promise((ok) => { setTimeout(ok, 600); }); }
    const once = begun;
    assert.ok(once > 0);
    await look(); await reels.idle();
    assert.equal(begun, once);
    assert.ok(once <= 3, `${once} tries at a line, for one beginning`);
    const stuck = await serving('chat-stuck', { says, mended });
    stuck.server.saved.voiceSoFar = () => new Promise(() => {});
    const from = Date.now(), { result } = await (await stuck.ask('/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_reel', arguments: { id: `${BASE}/watch/${NAME}` } } }) })).json();
    assert.equal(result.structuredContent.title, QUESTION);
    assert.ok(Date.now() - from < 20_000);
  });

  it('say so where a line cannot be read now, for the page to go on without it', async () => {
    const says = said.with(1, 'As it was said at first, and it was wrong.'), { press, reels, read } = await serving('cannot', { says, mended: mends([{ was: says[1], say: said[1] }]) }), had = read.length;
    reels.full = () => true;
    const answer = await press();
    assert.deepEqual([answer.status, await answer.json(), read.length], [503, { error: BUSY_SAYS }, had]);
  });

  it('have a line put right as soon as somebody has had it read anywhere else', async () => {
    const says = said.with(1, 'As it was said at first, and it was wrong.'), mended = mends([{ was: says[1], say: said[1] }]);
    const { ask, reels, read, server } = await serving('put-right', { says, mended }), had = read.length, clips = async () => (await (await ask(`/reels/${NAME}/audio/manifest.json`)).json()).clips;
    assert.equal((await clips()).length, said.length - 1);
    assert.equal((await ask(`/watch/${NAME}`)).status, 200, 'its page is there all the same, to read');
    const pressed = await fetch(`http://127.0.0.1:${server.address().port}/try`, { method: 'POST', headers: { 'content-type': 'application/json', origin: BASE, 'x-reel-place': 'GB' }, body: JSON.stringify({ notes: [question] }) });
    assert.equal(pressed.status, 200, await pressed.clone().text());
    await reels.idle();
    await server.kept?.settled?.();
    for (let i = 0; i < 50 && (await clips()).length < said.length; i++) await new Promise((ok) => setTimeout(ok, 20));
    assert.deepEqual((await clips()).map(({ text }) => text), said);
    assert.deepEqual(read.slice(had).map((line) => line.slice(line.indexOf(' ') + 1)), [said[1]], 'and there too the new line alone was read');
  });
});
