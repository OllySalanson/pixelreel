// The Pixel Reel button for Chrome and Brave (extension/, docs/extension.md): what it asks the
// website for, that it asks the browser for as little as it can, and that its letters are the site's.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { ABOUT_MAX as SITE_ABOUT_MAX } from '../site/js/given.js';
import { ABOUT_MAX, addressOf, beginReel, THE_BOX, SAYS, SayError } from '../extension/ask.js';
import { SITE } from '../extension/site.js';
import { EXTENSION, FONTS, fontLicence, packedFiles } from '../scripts/extension.mjs';
import { handedOver } from '../site/js/notes.js';

const ROOT = join(import.meta.dirname, '..');
const manifest = JSON.parse(readFileSync(join(EXTENSION, 'manifest.json'), 'utf8'));

/** A stand-in for fetch that answers with `status` and `body`, and keeps what it was asked. */
const answering = (status, body, asked = []) => async (url, init) => { asked.push([url, init]); return new Response(JSON.stringify(body), { status }); };

describe('the Pixel Reel button', () => {
  it('sends only the address of a web page, as the website takes a link', () => {
    assert.equal(ABOUT_MAX, SITE_ABOUT_MAX);
    assert.equal(addressOf('https://example.com/a/page?x=1#part'), 'https://example.com/a/page?x=1#part');
    for (const url of ['chrome://extensions/', 'brave://settings', 'about:blank', '', undefined]) {
      assert.throws(() => addressOf(url), (err) => err instanceof SayError && err.message === SAYS.notPage, String(url));
    }
    // a file on this computer (a PDF opened in the browser, say), or a page only on this network, the website could never read
    assert.throws(() => addressOf('file:///home/me/letter.pdf'), (err) => err.message === SAYS.ownFile && err.go === THE_BOX && !err.again);
    assert.deepEqual(THE_BOX, { label: 'Open Pixel Reel', url: 'https://pixelreel.pro/#make' }, 'whose box can take the file instead');
    for (const url of ['http://localhost:3000/', 'http://127.0.0.1/', 'http://192.168.1.1/admin', 'http://10.0.0.5/', 'http://172.20.1.1/', 'http://169.254.1.1/',
      'http://[::1]:8080/', 'http://[fd00::1]/', 'http://intranet/wiki', 'http://printer.local/', 'https://wiki.corp.internal/page', 'http://router.home.arpa/']) {
      assert.throws(() => addressOf(url), { message: SAYS.ownNetwork }, url);
    }
    for (const url of ['https://172.15.0.1/', 'https://8.8.8.8/', 'https://[2001:db8::1]/', 'https://localhost.example.com/', 'https://example.local.com/']) {
      assert.equal(addressOf(url), url, `${url} is on the internet`);
    }
    const long = `https://example.com/page?${'q'.repeat(ABOUT_MAX)}`;
    assert.equal(addressOf(`${long}#${'h'.repeat(10)}`), 'https://example.com/page', 'a long address loses its "#", then its "?"');
    assert.equal(addressOf(`https://example.com/page?a=1#${'h'.repeat(ABOUT_MAX)}`), 'https://example.com/page?a=1');
    assert.throws(() => addressOf(`https://example.com/${'p'.repeat(ABOUT_MAX)}`), { message: SAYS.tooLong });
  });

  it('asks for a reel and opens its own page, with the key to delete it after the "#"', async () => {
    const asked = [];
    const watch = await beginReel('https://example.com/tea', { ask: answering(200, { id: 'x'.repeat(22), watch: `/r/${'x'.repeat(22)}`, key: 'a+b/c' }, asked), site: 'https://reels.example' });
    assert.equal(watch, `https://reels.example/r/${'x'.repeat(22)}#key=a%2Bb%2Fc`);
    assert.equal(asked[0][0], 'https://reels.example/try');
    assert.deepEqual(JSON.parse(asked[0][1].body), { about: 'https://example.com/tea' }, 'the address, and nothing else of the page');
    assert.equal(SITE, 'https://pixelreel.pro', 'and the committed button asks the real website');
  });

  it("says the website's own words when it will not, and offers Try again only where that may help", async () => {
    const refused = await beginReel('https://example.com/', { ask: answering(429, { error: 'No more reels just now. Try again in an hour.' }) }).catch((err) => err);
    assert.deepEqual([refused.message, refused.again], ['No more reels just now. Try again in an hour.', false]);
    const broken = await beginReel('https://example.com/', { ask: answering(500, {}) }).catch((err) => err);
    assert.deepEqual([broken.message, broken.again], [SAYS.failed, true]);
    const unreached = async () => { throw new TypeError('Failed to fetch'); };
    const offline = await beginReel('https://example.com/', { ask: unreached, online: () => false }).catch((err) => err);
    assert.deepEqual([offline.message, offline.again], [SAYS.offline, true]);
    const turnedAway = await beginReel('https://example.com/', { ask: unreached, online: () => true }).catch((err) => err);
    assert.deepEqual([turnedAway.message, turnedAway.again], [SAYS.failed, true], 'a website that will not answer this button is not a lost internet');
    // a site that will not let Pixel Reel read it, or a PDF: the box that takes its words, or the file, is a press away
    for (const error of ['That site does not let Pixel Reel read it. Paste its words here instead.', 'That is a link to a PDF. Download it and add it here, or paste its words.']) {
      const closed = await beginReel('https://www.bbc.co.uk/news/1', { ask: answering(400, { error }) }).catch((err) => err);
      assert.deepEqual([closed.message, closed.again, closed.go], [error, false, THE_BOX]);
    }
    assert.equal(refused.go, null, 'and only then');
    const odd = await beginReel('https://example.com/', { ask: answering(200, { watch: 'https://elsewhere.example/' }) }).catch((err) => err);
    assert.equal(odd.message, SAYS.failed, 'and opens nothing that is not a reel of its own website');
  });

  // free-to-paying F7, 23 Dec 2026: the button cannot tell who has signed in, so a member with reels left was told "Sign in to
  // make one.", with nothing to press
  it('asked to sign in, hands the page to the box on the website, which knows who has, and nothing of it is sent on the way', async () => {
    for (const about of ['https://example.com/tea', 'https://example.com/a b?x=1&y=50%25+two#part=3']) {
      const turned = await beginReel(about, { ask: answering(401, { error: 'Sign in to make one.', signup: true }), site: 'https://reels.example' }).catch((err) => err);
      assert.ok(turned instanceof SayError);
      assert.deepEqual([turned.message, turned.again, turned.go.label], [SAYS.onSite, false, 'Open Pixel Reel']);
      const opened = new URL(turned.go.url);
      assert.equal(`${opened.origin}${opened.pathname}${opened.search}`, 'https://reels.example/', 'the address after the "#", which a browser never sends');
      assert.equal(handedOver(opened.hash), new URL(about).href, 'and the box finds the very page');
    }
    assert.doesNotMatch(SAYS.onSite, /sign/i, 'said to somebody who may be signed in already');
  });

  it('asks the browser for no more than the page it is pressed on', () => {
    assert.equal(manifest.manifest_version, 3);
    assert.deepEqual(manifest.permissions, ['activeTab']);
    for (const wider of ['host_permissions', 'optional_permissions', 'optional_host_permissions', 'content_scripts', 'background']) assert.equal(manifest[wider], undefined, wider);
  });

  it('has every file it names, and letters copied from the site', () => {
    const named = [manifest.action.default_popup, ...Object.values(manifest.icons), ...Object.values(manifest.action.default_icon)];
    for (const name of named) assert.ok(existsSync(join(EXTENSION, name)), name);
    for (const [to, from] of Object.entries(FONTS)) assert.deepEqual(readFileSync(join(EXTENSION, to)), readFileSync(join(ROOT, from)), `${to}: run npm run extension`);
    assert.equal(readFileSync(join(EXTENSION, 'fonts', 'LICENSE.txt'), 'utf8'), fontLicence());
    const packed = packedFiles().map((file) => file.name);
    assert.ok(packed.includes('manifest.json') && packed.includes('popup.js'));
    assert.ok(!packed.some((name) => name.startsWith('store/')), 'the listing\'s pictures stay out of the button');
  });
});
