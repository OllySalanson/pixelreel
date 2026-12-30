// Add to Claude: one question and its two answers, the presses, and what to do when stuck (site/pages/claude.html, service/chat.mjs).
// Took the place of the tests of the chat of four questions that this page had before (#1369): the page is one question and its two answers now (#1493).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ASKED, ENDS, GOES_ON, LONG_MINUTES, OPENS } from '../service/chat.mjs';
import { sitePage, WATCH } from '../service/site.mjs';
import { showOf } from '../site/js/reels.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const page = sitePage('claude', 'https://reels.example'), here = sitePage('claude', 'https://reels.example', { values: { here: 'on' } });
const main = page.slice(page.indexOf('<main'), page.indexOf('</main>')), wordsOf = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const reel = JSON.parse(read(`reels/${ASKED.reel}/reel.json`)), manifest = JSON.parse(read(`reels/${ASKED.reel}/audio/manifest.json`));

describe('the two answers on Add to Claude', () => {
  it('has a real reel of the site\'s own for the short one, recorded, named as it is, there with no scripts at all', () => {
    assert.ok(WATCH.includes(ASKED.reel), 'one anybody may watch');
    assert.ok(main.includes(`<button class="poster" type="button" data-reel="${ASKED.reel}" data-kicker="In a chat with Claude" aria-label="${reel.title}. About a minute">`));
    assert.equal(main.match(/<button class="poster"/g).length, 1);
  });

  it('says how long the cartoon lasts as it really does, and how long the other takes to read as somebody would', () => {
    assert.equal(Math.floor(showOf(ASKED.reel, reel, manifest).line.total / 1000), ASKED.seconds);
    const words = [OPENS, ...GOES_ON, ...ENDS].join(' ').split(/\s+/).filter((word) => /\w/.test(word)).length;
    assert.ok(Math.abs(words / 238 - LONG_MINUTES) < 0.5, `${words} words in ${LONG_MINUTES} minutes`);
    assert.ok(LONG_MINUTES * 60 > ASKED.seconds * 3, 'or there is no joke');
    assert.ok(main.includes(`Claude without Pixel Reel <span>${LONG_MINUTES} minutes to read</span>`) && main.includes(`And so on, for ${LONG_MINUTES} minutes.`));
    assert.match(wordsOf(main), new RegExp(`${ASKED.seconds} seconds to watch\\. Not ${LONG_MINUTES} minutes to read\\.`));
  });

  it('marks the long one where a reader has got to when the cartoon ends: once, and well before its end', () => {
    assert.equal(main.match(/class="long-mark"/g).length, 1);
    const [before, after] = wordsOf(main.slice(main.indexOf('class="long-opens"'), main.indexOf('class="long-more"'))).split(`${ASKED.seconds} seconds. The cartoon is over.`), count = (part) => part.split(/\s+/).filter((word) => /\w/.test(word)).length;
    assert.ok(Math.abs(count(before) - (ASKED.seconds / 60) * 238) < 60, `${count(before)} words before it`);
    assert.ok(count(after) > count(before) * 2);
  });

  it('keeps what is asked on the page, however wide the letters: the box round it is no wider than the page, as its own 100% is of that box', () => {
    // in OpenDyslexic, spaced wide, "Shorter. Make it a pixel reel." began off the left side of a phone (24 Dec 2026)
    const css = read('site/css/claude.css'), rule = (name) => css.match(new RegExp(`\\n${name.replace(/[.]/g, '\\.')} \\{([^}]*)\\}`))?.[1] ?? '';
    assert.match(rule('.shorter .chat-you'), /width: max-content; max-width: 100%;/);
    assert.match(rule('.shorter-ask'), /max-width: 100%;/);
  });

  it('comes to the same thing both ways', () => {
    assert.match(ENDS.join(' '), /what does this letter want\? Usually nothing, unless your letter gives a date to reply by\./);
    assert.match(reel.scenes.map(({ say }) => say).join(' '), /what do you need to do\? Usually nothing, unless your letter gives a date to reply by\./);
  });

  it('reads out only how the long one opens: nobody who listens has to sit through it', () => {
    assert.match(main, /<div class="long-on" aria-hidden="true">/);
    assert.match(main, /<div class="long-ends" aria-hidden="true">/);
    assert.match(main, /<span class="sr-only">You ask: <\/span>What does this pension letter want\?<\/p>\s*<p class="long-opens"><span class="sr-only">Claude says: <\/span>Great question!/);
  });

  it('needs no script: the one it has only opens the question a link names', () => {
    assert.match(page, /<script type="module" src="[^"]*\/chat\.js"><\/script>/);
    assert.match(read('site/js/chat.js'), /one\?\.matches\('details'\).*one\.open = true/);
    for (const [, id] of main.matchAll(/href="#([^"]+)"/g)) assert.ok(main.includes(`<details id="${id}">`), id);
  });
});

describe('the presses on Add to Claude', () => {
  it('are the ones Claude has, after what it is for, and promise only what is so', () => {
    const words = wordsOf(main);
    assert.ok(main.indexOf('class="shorter"') < main.indexOf('id="presses-title"'), 'what you get comes before what you press');
    assert.match(words, /Open Claude .*Pixel Reel filled in\..* Press Continue \. .* Press Add \. You only do this once\./);
    assert.doesNotMatch(words, /nothing to sign in to/, 'and never both');
  });

  it('says at the very top, on a phone, that it is added on a computer, with the key that sends the page to one', () => {
    // four strangers in four on a phone pressed Add it to Claude there, and were told of a computer three screens down (24 Dec 2026)
    const top = main.slice(0, main.indexOf('class="long"'));
    assert.match(top, /<div class="add-now" data-not-phone>\s*<a class="btn btn-gold btn-big" href="https:\/\/claude\.ai\/customize\/connectors\?[^"]+" target="_blank" rel="noopener">Add it to Claude<\/a>/);
    assert.match(top, /<div class="add-phone" data-on-phone hidden>\s*<p>Claude is an AI you talk to\. You add Pixel Reel to it on a computer, once\. Send yourself this page, and open it there\. Then it works in the Claude app on your phone too\.<\/p>\s*<button class="btn btn-gold btn-big" type="button" data-send="Add Pixel Reel to Claude"/);
  });

  it('keeps the presses for the computer they are pressed on, and offers a phone a reel with no computer at all', () => {
    assert.match(main, /<section class="section section-tint add-how" aria-labelledby="presses-title" data-not-phone>/);
    assert.doesNotMatch(page, /No computer\?/);
    assert.match(here, /id="claude-sent" role="status"><\/p>\s*<p class="add-none">No computer\? <a href="\/#make">Make a reel right here<\/a>\.<\/p>/);
  });

  it('says what Claude is beside the first key, and that whoever has never used it need not, where a reel can be made on the site', () => {
    // two strangers read the whole page and were never told (25 Dec 2026)
    const beside = (of) => of.slice(of.indexOf('class="add-now"'), of.indexOf('class="add-phone"'));
    assert.match(beside(page), /<p>Claude is an AI you talk to\.<\/p>/);
    assert.match(beside(here), /<p>Claude is an AI you talk to\. Never used it\? <a href="\/#make">Make a reel right here<\/a>\.<\/p>/);
  });
});
