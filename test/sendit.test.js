// Send it, under a made reel and at its end (site/js/sendit.js): a phone's own way of sending things, with the reel as a
// video once the page has it, and on a computer the link copied at once and a panel saying so, with the other ways on.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { sitePage } from '../service/site.mjs';
import { panelWords, sendLinks, shareReel } from '../site/js/sendit.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const URL_ = 'https://pixelreel.pro/r/AbCdEfGhIjKlMnOpQrStUv';
const page = sitePage('reel', 'https://reels.example', { path: '/r/AbCdEfGhIjKlMnOpQrStUv', values: { reelid: 'AbCdEfGhIjKlMnOpQrStUv', reeltitle: 'Tea', reelwho: 'Peter', reelstate: 'ready', here: 'on' } });
const panel = /<dialog class="send" id="send"[\s\S]*?<\/dialog>/.exec(page)?.[0] ?? '';

describe('Send it', () => {
  it('hands a phone the video, with the reel\'s words and link, where the page has it, and the link where it has not', async () => {
    const handed = [];
    const share = async (what) => { handed.push(what); };
    const file = { name: 'Tea.mp4' };
    assert.equal(await shareReel('Tea', URL_, { share, file }), 'video');
    assert.deepEqual(handed.pop(), { files: [file], title: 'Tea', text: `Tea, as a pixel reel. Press Play. ${URL_}` }, 'the link in the words, as a file\'s share has no other place for it everywhere');
    assert.equal(await shareReel('Why do cats purr?', URL_, { share }), 'shared');
    assert.deepEqual(handed.pop(), { title: 'Why do cats purr?', text: 'Why do cats purr? A pixel reel. Press Play.', url: URL_ });
  });

  it('knows when they changed their mind, and when the phone would not open its way of sending', async () => {
    const refuse = (name) => async () => { throw new DOMException('no', name); };
    assert.equal(await shareReel('Tea', URL_, { share: refuse('AbortError') }), 'stopped');
    assert.equal(await shareReel('Tea', URL_, { share: refuse('NotAllowedError'), file: {} }), 'failed', 'then the link is copied, and the panel opens');
    assert.equal(await shareReel('Tea', URL_, { share: refuse('DataError'), file: {} }), 'failed');
  });

  it('leads to WhatsApp and an email with the reel\'s words and its link', () => {
    const { whatsapp, email } = sendLinks('Tea & cake?', URL_);
    assert.equal(whatsapp, `https://wa.me/?text=${encodeURIComponent(`Tea & cake? A pixel reel. Press Play. ${URL_}`)}`);
    assert.equal(new URL(whatsapp).searchParams.get('text'), `Tea & cake? A pixel reel. Press Play. ${URL_}`, 'an & in the title is the title\'s');
    assert.match(email, /^mailto:\?subject=Tea%20%26%20cake%3F&body=/);
    assert.equal(decodeURIComponent(email.split('&body=')[1]), `Tea & cake? A pixel reel. Press Play.\n\n${URL_}`);
  });

  it('says in its panel that the link was copied, or where it was not, what the link is', () => {
    assert.deepEqual(panelWords('copied', URL_), { title: 'Link copied', says: '' });
    assert.deepEqual(panelWords('failed', URL_), { title: 'Send it', says: `That did not copy. The link is ${URL_}` });
  });

  it('is at the reel\'s end and under it, its panel on the page with the other ways on', () => {
    assert.equal((page.match(/<button class="btn btn-gold" type="button" data-send-it data-send="Tea">Send it<\/button>/g) ?? []).length, 2);
    assert.doesNotMatch(/<section class="watch night"[\s\S]*?<\/section>/.exec(page)[0], />Copy link</, 'Copy link is an example\'s, and the theatre\'s');
    assert.match(panel, /^<dialog class="send" id="send" aria-labelledby="send-title">/);
    assert.match(panel, /<h2 id="send-title">Link copied<\/h2>\s*<button class="btn btn-paper btn-small" type="button" data-close>Close<\/button>/);
    assert.match(panel, /<p class="send-says" id="send-says" role="status"><\/p>/);
    const rows = [...panel.matchAll(/<(a|button) [^>]*data-send-by="([a-z]+)"[^>]*>(<svg class="px"[\s\S]*?<\/svg>)<span>([^<]+)<\/span><\/\1>/g)].map(([, , by, , words]) => [by, words]);
    assert.deepEqual(rows, [['whatsapp', 'WhatsApp'], ['email', 'Email'], ['video', 'Download video'], ['print', 'Print the pictures']]);
    assert.match(panel, /<a href="https:\/\/wa\.me\/" target="_blank" rel="noopener" data-send-by="whatsapp">/, 'its own tab, the reel still here');
    assert.match(panel, /<button type="button" data-send-by="video" hidden>/, 'shown once the reel is made (sendit.js)');
    assert.match(panel, /<button type="button" data-send-by="print" hidden>/, 'shown once the page has drawn its pictures');
    // the code for a phone's camera, of the reel's own address, never its key: shown only where there is a mouse (.scan)
    assert.match(panel, /<div class="scan send-scan">\s*<svg class="qr"[^>]* aria-label="A QR code\. It opens this page on a phone\.">/);
    assert.match(panel, /<h3>Watch it on your phone<\/h3>\s*<p>Point its camera at this square\.<\/p>/);
  });

  it('is woken on a made reel\'s page by its own script, and the older Copy link\'s leaves it be', () => {
    const watch = read('site/js/watch.js'), main = read('site/js/main.js'), sendit = read('site/js/sendit.js');
    assert.match(watch, /startSendIt\(holder, \{ leaveFull: \(\) => \{ if \(root\.classList\.contains\('is-full'\)\) player\.toggleFull\(\); \} \}\);/, 'out of full screen, for the panel to be seen');
    assert.doesNotMatch(main, /startVideo/, 'Share video is Send it\'s now');
    // the link it sends is the reel's own address: the key after it, which only its maker has, never goes
    assert.match(sendit, /const url = \(\) => location\.origin \+ location\.pathname;/);
    // the video is had before the press, once its visitor has pressed something: a phone opens its way only straight after one
    assert.match(sendit, /if \(share && sharesFiles\(\)\) \{/);
    assert.match(sendit, /addEventListener\('pointerdown', \(\) => \{ pressed = true; fetchVideo\(\); \}, \{ passive: true \}\);/);
    // on a phone, the phone's own way first, and the panel only if it fails; on a computer, the link copied, then the panel
    assert.match(sendit, /if \(share\) \{\n {8}const how = await shareReel\(title\(\), url\(\), \{ share, file \}\);[\s\S]*?if \(how !== 'failed'\) return;\n {6}\}\n {6}const how = \(await copyText\(url\(\)\)\) \? 'copied' : 'failed';/);
  });

  it('is the menu\'s panel, from the same side, its rows the menu\'s, its words never in gold on its paper', () => {
    const css = read('site/css/site.css');
    assert.match(css, /\n:is\(\.menu, \.send\) \{ position: fixed;/);
    assert.match(css, /\n:is\(\.menu-in, \.send-in\) \{ --pad: 1\.5rem;/);
    assert.match(panel, /<div class="menu-list send-list">/);
    assert.match(css, /\n\.send-says \{ max-width: none; font-weight: 700; overflow-wrap: anywhere; \}/, 'a link it could not copy breaks where it must');
    assert.match(css, /\n\.send-says:empty \{ display: none; \}/);
  });
});
