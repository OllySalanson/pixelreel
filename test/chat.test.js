// Add to Claude: the whole page is one chat, with a real reel in it, how it is added, and what to do when stuck (site/pages/claude.html, service/chat.mjs).
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { SHOWN } from '../service/chat.mjs';
import { sitePage, WATCH } from '../service/site.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const page = sitePage('claude', 'https://reels.example'), here = sitePage('claude', 'https://reels.example', { values: { here: 'on' } });
const main = page.slice(page.indexOf('<main'), page.indexOf('</main>')), css = read('site/css/claude.css');

describe('the chat that is Add to Claude', () => {
  it('answers with a real reel of the site\'s own, recorded, named as it is, there with no scripts at all', () => {
    assert.ok(WATCH.includes(SHOWN.reel), 'one anybody may watch');
    assert.ok(existsSync(new URL(`../reels/${SHOWN.reel}/audio/manifest.json`, import.meta.url)), 'with its voice');
    const { title } = JSON.parse(read(`reels/${SHOWN.reel}/reel.json`));
    assert.ok(main.includes(`<button class="poster" type="button" data-reel="${SHOWN.reel}" data-kicker="In a chat with Claude" aria-label="${title}. About a minute">`));
    assert.equal(main.match(/<button class="poster"/g).length, 1);
  });

  it('shows what it is for before it says a word about itself: a question, an answer that goes on, and what to say instead', () => {
    const words = main.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.match(words, /Why is the sky blue\? .*Great question! .* look at the Shorter\. Make it a pixel reel\. Why the sky is blue/, 'the long answer is cut off, and never ends');
    assert.match(main, /<span class="sr-only">You ask Claude: <\/span>[\s\S]*<span class="sr-only">Claude says: <\/span>/, 'and who says what is heard as well as seen');
    assert.ok(words.indexOf('Make it a pixel reel') < words.indexOf('How do I get that?'), 'what you get comes before what you press');
  });

  it('has each thing somebody asks as a heading, so that it can be found by ear and by a link', () => {
    const asked = [...main.matchAll(/<h2 class="talk-you"[^>]*>([\s\S]*?)<\/h2>/g)].map(([, words]) => words.replace(/<[^>]+>/g, ''));
    assert.deepEqual(asked, ['Shorter. Make it a pixel reel.', 'How do I get that?', 'What does it cost?', 'I use Claude at work.', 'I use Claude Code.', 'The button did not add it.', 'No cartoon came.']);
    for (const id of ['presses', 'at-work', 'claude-code']) assert.ok(main.includes(`id="${id}"`), id);
  });

  it('keeps its box at the foot of the window, but not where there is no room for it', () => {
    assert.match(css, /\.talk-foot \{ position: sticky;/);
    assert.match(css, /@media \(max-height: 30rem\) \{ \.talk-foot \{ position: static; \} \}/, 'a phone on its side, a laptop zoomed in');
    assert.match(css, /html\[data-size="3"\] \.talk-foot \{ position: static; \}/, 'and the biggest letters');
  });
});

describe('the presses on Add to Claude', () => {
  it('are the ones Claude has, and promise only what is so', () => {
    const words = main.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.match(words, /Three presses\. You only do this once\. Open Claude Continue Add Then ask me anything, and say pixel reel/);
    assert.doesNotMatch(words, /nothing to sign in to/, 'and never both');
    assert.equal(main.match(/href="https:\/\/claude\.ai\/customize\/connectors\?[^"]+" target="_blank" rel="noopener"/g).length, 2, 'one with the presses, one in the box');
  });

  it('are on a computer: a phone\'s key sends the page to one, and never opens Claude there to find nothing', () => {
    assert.match(main, /<span class="talk-typed" data-not-phone>[\s\S]*<a class="btn btn-gold" [^>]*data-not-phone>Add it<\/a>\s*<span class="talk-phone" data-on-phone hidden>/);
  });

  it('tells whoever has never used Claude that they need not, where a reel can be made on the site', () => {
    assert.doesNotMatch(page, /never used Claude/i);
    assert.match(here, /I have never used Claude\.<\/h2>\s*<div class="talk-it"><p>You do not need to\. <a href="\/#make">Make a reel right here<\/a>\.<\/p>/);
  });
});
