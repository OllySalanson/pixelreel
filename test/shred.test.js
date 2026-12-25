// The privacy page (site/pages/privacy.html, site/js/shred.js): a letter goes in the shredder, what is kept stands on a shelf, and every word of the
// whole of it (site/pages/privacy.md) is still under them. What it promises has to be so on every service.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { markdownHtml, pageFacts, privacyDoor, sitePage } from '../service/site.mjs';
import { TURNSTILE_TEST } from '../service/robot.mjs';
import { NOTE_MAX } from '../site/js/given.js';

const AT = 'https://reels.example', EMBER = 'meta/muse-ember-1.1', door = { sitekey: TURNSTILE_TEST.passes, ways: ['google'], signUp: true };
const words = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const page = (given = {}) => sitePage('privacy', AT, { values: { here: 'on' }, ...given });

describe('the privacy page', () => {
  it('keeps every word of the whole of it under the shredder, with its reel and its reading aloud', () => {
    const all = page({ door, other: EMBER, looks: true, narrators: ['imogen'], counting: 'G-ABC123' }), full = words(all.slice(all.indexOf('id="all"')));
    for (const heading of readFileSync(new URL('../site/pages/privacy.md', import.meta.url), 'utf8').match(/^## .+$/gm)) assert.ok(full.includes(heading.slice(3).trim()), heading);
    for (const said of ['OpenRouter', 'Speechify', 'Perplexity', 'Google Cloud', 'Resend', 'Cloudflare', 'ICO', 'The note stays after the reel is gone.']) assert.ok(full.includes(said), said);
    assert.match(all, /data-reel="site-privacy-door"/);
    assert.match(all, /data-read-page/);
    assert.equal(all.match(/<h1/g).length, 1);
    assert.doesNotMatch(all, /\{\{/);
    assert.match(words(markdownHtml(privacyDoor(door).nobody)), /the address and the list go at once/, 'as the shelf says of an account');
  });

  it('says beside the shredder who reads a letter first, and how long they keep it', () => {
    assert.match(words(page()), /The AI belongs to Anthropic, not us, and its copy is deleted within 30 days\./);
    assert.doesNotMatch(words(page()), /Anthropic or Google/);
    assert.match(words(page({ other: EMBER })), /The AI belongs to Anthropic or Google, not us, and its copy is deleted within 30 days\./);
    assert.match(page(), /within 30 days<\/a>, unless it breaks Anthropic(?:'|&#39;)s rules or the law says to keep it\./, 'with where they say so, and that it is not every letter');
  });

  it('says first of all to black out a name, and How it works says where the pen is', () => {
    const all = words(page());
    assert.ok(all.indexOf('Black out your name, address and account number first , or leave them out of what you paste.') < all.indexOf('What we do keep.'));
    assert.match(words(sitePage('how', AT, { values: { here: 'on' } })), /There is a pen for it under your photo\./);
    assert.match(readFileSync(new URL('../site/js/pen.js', import.meta.url), 'utf8'), /'Black out your name and address'/);
  });

  // two readers of three took "we keep no copy" for all of it, though the first of what is pasted is kept (25 Dec 2026)
  it('says at the top that the start of pasted words is kept, as much as really is', () => {
    const all = words(page()), top = all.slice(0, all.indexOf('What we do keep.'));
    assert.match(top, /Send a photo, a PDF or a Word file, and we keep no copy ?\. Paste words in, and we keep the first hundred words or so, until you delete your cartoon\./);
    assert.ok(NOTE_MAX / 6 >= 80 && NOTE_MAX / 6 <= 120, 'six letters to a word, with its space');
    const code = readFileSync(new URL('../site/js/shred.js', import.meta.url), 'utf8');
    for (const [, key] of page().matchAll(/data-feed="(\w+)"/g)) assert.match(code, new RegExp(`\\b${key}: '`), key);
    assert.match(code, /words: 'First 100 words: kept'/);
    // nor do the big words, or the sign as the page opens, say it of a letter: whoever has five seconds and is about to paste one believed them
    assert.match(page(), /<h1 id="shred-title">Your photo goes in the shredder\.<\/h1>/);
    assert.match(page(), /data-shred-says role="status">Photo or PDF: never kept</);
    assert.match(code, /photo: 'Photo or PDF: never kept'/);
  });

  it('puts an email address on the shelf only where there are accounts', () => {
    assert.match(words(page({ door })), /Your email address Only if you make an account/);
    assert.doesNotMatch(words(page()), /Your email address Only if/);
  });

  it('is only its words where no letter is ever sent to it, as in a chat', () => {
    const off = sitePage('privacy', AT);
    assert.doesNotMatch(off, /data-shredder|shred\.js/);
    assert.match(off, /<h1>Privacy<\/h1>/);
    assert.equal(pageFacts(readFileSync(new URL('../site/pages/privacy.md', import.meta.url), 'utf8')).facts.reel, 'site-privacy');
  });

  it('feeds the shredder in play only: nothing it does is sent or kept', () => {
    const code = readFileSync(new URL('../site/js/shred.js', import.meta.url), 'utf8');
    assert.doesNotMatch(code, /fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|type="file"/);
    assert.match(words(page()), /feed it something pretend\. Nothing is sent\./);
    assert.match(page(), /<script type="module" src="[^"]*\/shred\.js"><\/script>/, 'and it is there to be played with');
  });

  it('is agreed with by How it works: a question about nobody may be answered twice, and never a letter', () => {
    assert.match(words(sitePage('how', AT, { values: { here: 'on' } })), /others may get the same cartoon\. Never one made from your letter\./);
  });
});
