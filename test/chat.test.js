// Add to Claude: a chat that answers with real reels, the presses, and what to do when stuck (site/pages/claude.html, service/chat.mjs, site/js/chat.js).
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ASKED, chatHtml } from '../service/chat.mjs';
import { sitePage, WATCH } from '../service/site.mjs';
import { nextAsk } from '../site/js/chat.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const page = sitePage('claude', 'https://reels.example'), here = sitePage('claude', 'https://reels.example', { values: { here: 'on' } });

describe('the chat on Add to Claude', () => {
  it('answers each question with a real reel of the site\'s own, recorded, named as it is', () => {
    for (const { ask, reel } of ASKED) {
      assert.ok(WATCH.includes(reel), `${reel} is one anybody may watch`);
      assert.ok(existsSync(new URL(`../reels/${reel}/audio/manifest.json`, import.meta.url)), `${reel} has its voice`);
      assert.match(ask, /pixel reel/i, 'and says the words that make Claude do it');
      assert.ok(page.includes(`data-reel="${reel}" data-kicker="In a chat with Claude" aria-label="Play ${JSON.parse(read(`reels/${reel}/reel.json`)).title}`), reel);
    }
    assert.equal(new Set(ASKED.map(({ reel }) => reel)).size, ASKED.length);
  });

  it('is there with no scripts, the first question answered, and only that one', () => {
    const html = chatHtml((name) => name, (words) => words);
    assert.deepEqual([...html.matchAll(/data-chat-one="[^"]*"( hidden)?>/g)].map(([, hidden]) => Boolean(hidden)), ASKED.map((one, i) => i > 0));
    assert.match(page, /<div class="chat-foot" data-chat-foot hidden>\s*<button class="chat-box" type="button" data-chat-next>/, 'the box that asks the next one waits for its script');
    assert.match(page, /<script type="module" src="[^"]*\/chat\.js"><\/script>/);
  });

  it('is never an empty box: a wall of words stands where the reel will be, and goes only where things may move', () => {
    assert.equal((page.match(/<div class="chat-reel">\s*<button class="poster"[\s\S]*?<\/button>\s*<span class="chat-wall" aria-hidden="true">(?:<i><\/i>)+<\/span><span class="chat-ball" aria-hidden="true"><svg /g) ?? []).length, ASKED.length);
    const css = read('site/css/claude.css');
    assert.match(css, /\.chat-wall, \.chat-ball \{ display: none;/, 'with nothing moving there is the reel, and only that');
    assert.match(css, /@media \(prefers-reduced-motion: no-preference\) \{\s*html:not\(\[data-motion="off"\]\) \.chat-wall \{ display: flex;/);
  });

  it('asks the next with each press, then leaves the box to the reader', () => {
    const asks = ASKED.map(({ ask }) => ask);
    assert.deepEqual(asks.map((ask, at) => nextAsk(asks, at)), [...asks.slice(1), null]);
    assert.match(page, /<a class="chat-box chat-yours" href="https:\/\/claude\.ai\/customize\/connectors\?[^"]+" target="_blank" rel="noopener" data-chat-yours>/);
  });
});

describe('the presses on Add to Claude', () => {
  it('are the ones Claude has, after what it is for, and promise only what is so', () => {
    const words = page.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    assert.ok(page.indexOf('data-chat>') < page.indexOf('id="presses-title"'), 'what you get comes before what you press');
    assert.match(words, /Open Claude .*It may ask you to sign in to Claude, as it always does\..* press Continue \. .* press Add \. You only do this once\. Pixel Reel asks for no password and no card\./);
    assert.doesNotMatch(words, /nothing to sign in to/, 'and never both');
  });

  it('tells whoever has never used Claude that they need not, where a reel can be made on the site', () => {
    assert.doesNotMatch(page, /Never used Claude/);
    assert.match(here, /Never used Claude\?<\/strong> You do not need it\. <a href="\/#make">/);
  });
});
