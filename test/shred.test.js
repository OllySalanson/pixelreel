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
    assert.match(words(markdownHtml(privacyDoor(door).nobody)), /the address and the list go at once\. A spare copy of every account is made each day, in case something goes wrong, and goes after 14 days\. What you change or delete can be in one until then\.[\s\S]* When you delete your account a little stays, under a code made from your address, so we know it if you come back: how many reels you made that day or month, how often you signed out, and when we last sent you a sign-in email\./, 'as the shelf says of an account, and /account/delete of the numbers');
    // put in the middle of the list, it made what somebody paid read as staying, which goes; and with no accounts the page spoke of "your account if you have one" (25 Dec 2026)
    const paying = words(markdownHtml(privacyDoor({ ...door, till: { least: null } }).nobody));
    assert.ok(paying.indexOf('If you pay') < paying.indexOf('a little stays') && /If you paid, Stripe keeps its own record of it\./.test(paying), paying);
    // only the last few are kept, and one goes once its reel is deleted (Accounts.quietly, forgetQuiet)
    assert.match(privacyDoor(door).marked, /a mark of it\s+is kept there, with the day\. It goes after you delete the reel, or with your account\./);
    assert.equal(privacyDoor(null).marked, '');
    // signed in, the list is with the account too (together.js), and Cloudflare, Stripe and Resend are given none of what a reel is made from: both said otherwise until 25 Dec 2026
    assert.ok(full.includes('These stay on your own device: your list of reels (kept with your account too, if you have one), which things to try'));
    assert.ok(words(page()).includes('These stay on your own device: your list of reels, which things to try'), 'and no word of accounts where there are none');
    assert.ok(full.includes('These companies help run Pixel Reel. Your words go to them only to make and store your reel, or to pass on what you write to us.'));
  });

  it('says beside the shredder who reads a letter first, and how long they keep it', () => {
    assert.match(words(page()), /Anthropic runs the AI that reads it\. Its copy goes within 30 days ?, unless its safety checks flag it or the law says to keep it\./);
    assert.doesNotMatch(words(page()), /Anthropic or Google runs/);
    assert.match(words(page({ other: EMBER })), /Anthropic or Google runs the AI that reads it\. Its copy goes within 30 days ?, unless its safety checks flag it or the law says to keep it\./);
    assert.match(page(), /within 30 days<\/a>, unless it breaks Anthropic(?:'|&#39;)s rules or the law says to keep it\./, 'with where they say so, and that it is not every letter');
  });

  it('says of a photo what it says of a photo: the start of a letter that is pasted is kept', () => {
    for (const file of ['js/shred.js', 'pages/privacy.html']) {
      const said = readFileSync(new URL(`../site/${file}`, import.meta.url), 'utf8');
      assert.ok(said.includes('We keep no photo or PDF') && !/never kept/.test(said), `${file}: and only of us, as the AI's own copy is kept up to 30 days`);
    }
  });

  it('says that some reels are on no list, and how those are deleted, the same to everybody', () => {
    for (const html of [page({ door }), page(), sitePage('delete', AT, { door, values: { here: 'on' } })]) assert.match(words(html), /A few reels are on no list\. Open the reel's own page, on the device it was made on, and delete it there\./);
    assert.match(words(sitePage('delete', AT, { door, values: { here: 'on' } })), /Made in Claude\? Ask Claude, in the same chat\./, 'whose key only Claude was given');
  });

  it('says first of all to black out a name, and How it works says where the pen is', () => {
    const all = words(page());
    assert.ok(all.indexOf('Black out your name, address and account number first , or leave them out of what you paste.') < all.indexOf('What we do keep.'));
    assert.match(words(sitePage('how', AT, { values: { here: 'on' } })), /On a photo, a black pen helps you\./);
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
    assert.match(page(), /data-shred-says role="status">We keep no photo or PDF</);
    assert.match(code, /photo: 'We keep no photo or PDF'/);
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

  it('has a cartoon that promises no more than the page: the words somebody asks with may have their name in them', () => {
    for (const name of ['site-privacy', 'site-privacy-door']) {
      const { scenes } = JSON.parse(readFileSync(new URL(`../reels/${name}/reel.json`, import.meta.url), 'utf8')), said = scenes.map(({ say, caption }) => `${say} ${caption}`).join(' ');
      assert.match(said, /It also keeps your words/, name);
      assert.doesNotMatch(said, /nothing (?:that says|about) who you are/i, name);
    }
  });

  it('says wherever it says an account goes at once that our spare copies of it go within 14 days', () => {
    // the database of accounts is copied once a day and each copy kept 14 days (docs/deploy.md, "Its spare copies"), so "at once" alone was no longer the whole of it
    assert.match(words(page({ door })), /Close it, and they go at once\. Our spare copies go within 14 days\./, 'the shelf');
    assert.match(words(sitePage('delete', AT, { door, values: { here: 'on' } })), /Our spare copies of your account go within 14 days\./, 'the page it is deleted on');
    const { scenes } = JSON.parse(readFileSync(new URL('../reels/site-privacy-door/reel.json', import.meta.url), 'utf8'));
    assert.match(scenes.map(({ say }) => say).join(' '), /The address goes at once, and our spare copies within fourteen days\./, 'the cartoon');
    assert.doesNotMatch(words(page()), /spare copy of every account/, 'and no word of it where there are no accounts');
  });

  it('feeds the shredder in play only: nothing it does is sent or kept', () => {
    const code = readFileSync(new URL('../site/js/shred.js', import.meta.url), 'utf8');
    assert.doesNotMatch(code, /fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|type="file"/);
    assert.match(words(page()), /feed it something pretend\. Nothing is sent\./);
    assert.match(page(), /<script type="module" src="[^"]*\/shred\.js"><\/script>/, 'and it is there to be played with');
  });

  it('goes under its heading wherever there is no room for "shredder." whole beside it, by the reader\'s own letters and not by the screen alone', () => {
    // a media query's rem is always 16 pixels, a container's is the page's own: at the biggest letters a screen of 1024 is as thin as one of 788 (25 Dec 2026)
    const css = readFileSync(new URL('../site/css/privacy.css', import.meta.url), 'utf8'), [, most] = /\.shred \{ container-type: inline-size; \}\n@container \(max-width: (\d+)rem\) \{ \.shred \.duo \{ grid-template-columns: minmax\(0, 1fr\); \} \}/.exec(css);
    // what is left at that width: the page less its edges (3rem each), the shredder (27) and the gap (4.5); "shredder." is about six letters' height wide at the widest letters
    assert.ok(most - 6 - 27 - 4.5 >= 6 * 3.4, `${most}rem`);
  });

  it('is agreed with by How it works: a question about nobody may be answered twice, and never a letter', () => {
    assert.match(words(sitePage('how', AT, { values: { here: 'on' } })), /others may get the same cartoon\. Never one made from your letter\./);
  });
});
