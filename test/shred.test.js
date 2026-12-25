// The privacy page (site/pages/privacy.html, site/js/shred.js): a letter goes in the shredder, what is kept stands on a shelf, and every word of the
// whole of it (site/pages/privacy.md) is still under them. What it promises has to be so on every service.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { markdownHtml, pageFacts, privacyDoor, sitePage } from '../service/site.mjs';
import { TURNSTILE_TEST } from '../service/robot.mjs';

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
    assert.match(words(markdownHtml(privacyDoor(door).nobody)), /the address and the list go at once\. Two counts stay, with no name on them\./, 'as the shelf says of an account, and /account/delete of the counts');
  });

  it('says beside the shredder who reads a letter first, and how long they keep it', () => {
    assert.match(words(page()), /Anthropic runs that AI\. Its copy goes within 30 days, unless its safety checks flag it\./);
    assert.doesNotMatch(words(page()), /Anthropic or Google runs/);
    assert.match(words(page({ other: EMBER })), /Anthropic or Google runs that AI\. Its copy goes within 30 days, unless its safety checks flag it\./);
    assert.match(page(), /within 30 days<\/a>, unless it breaks Anthropic(?:'|&#39;)s rules or the law says to keep it\./, 'with where they say so, and that it is not every letter');
  });

  it('says of a photo what it says of a photo: the start of a letter that is pasted is kept', () => {
    for (const file of ['js/shred.js', 'pages/privacy.html']) {
      const said = readFileSync(new URL(`../site/${file}`, import.meta.url), 'utf8');
      assert.ok(said.includes('Your photo: never kept') && !said.includes('Your letter: never kept'), file);
    }
  });

  it('says that some reels are on no list, and how those are deleted, the same to everybody', () => {
    for (const html of [page({ door }), page(), sitePage('delete', AT, { door, values: { here: 'on' } })]) assert.match(words(html), /Some reels are on no list\. Delete those on their own page, on the device they were made on\./);
  });

  it('says first of all to black out a name, and How it works says where the pen is', () => {
    const all = words(page());
    assert.ok(all.indexOf('Black out your name, address and account number first.') < all.indexOf('What we do keep.'));
    assert.match(words(sitePage('how', AT, { values: { here: 'on' } })), /There is a pen for it under your photo\./);
    assert.match(readFileSync(new URL('../site/js/pen.js', import.meta.url), 'utf8'), /'Black out your name and address'/);
  });

  it('puts an email address on the shelf only where there are accounts', () => {
    assert.match(words(page({ door })), /Your email Only if you make an account/);
    assert.doesNotMatch(words(page()), /Your email Only if/);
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
    assert.match(words(page()), /It's only pretend\. Nothing is sent\./);
    assert.match(page(), /<script type="module" src="[^"]*\/shred\.js"><\/script>/, 'and it is there to be played with');
  });

  it('is agreed with by How it works: a question about nobody may be answered twice, and never a letter', () => {
    assert.match(words(sitePage('how', AT, { values: { here: 'on' } })), /others may get the same cartoon\. Never one made from your letter\./);
  });
});
