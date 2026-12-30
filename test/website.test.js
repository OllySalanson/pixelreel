// Put it on my website: the lines another website's page needs to play a made reel (site/js/website.js), the page that
// plays it in that website's frame (/r/<id>/embed, site/embed.html, site/js/embed.js), and that it is the one page any
// website may frame.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { EMBED_POLICY, embedPage, SITE_POLICY, sitePolicy } from '../service/site.mjs';
import { DiskStore } from '../service/store.mjs';
import { answerAt, embedState, saysFirst, takeTurns } from '../site/js/embed.js';
import { hush } from '../site/js/player.js';
import { EMBED_HEIGHT, EMBED_WIDTH, embedCode, websiteWords } from '../site/js/website.js';

const ID = 'G-MJV7K1QL78';
const TEA = { format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'Boil', caption: 'Boil the kettle.' }] };

async function record(dir) {
  const reel = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
  mkdirSync(join(dir, 'audio'), { recursive: true });
  const clips = reel.scenes.map((s, i) => ({ text: s.say ?? s.caption, file: `clip${i}.mp3`, seconds: 6 }));
  clips.forEach((c) => writeFileSync(join(dir, 'audio', c.file), 'ID3'));
  writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
}

describe('the lines for another website', () => {
  it('are a frame that plays the reel from the service, as wide as its column and as tall as the player', () => {
    const code = embedCode('https://pixelreel.pro', 'abcdefghijklmnopqrstuv', 'Tea');
    // with no width of its own it was 0 wide in a column that centres what it holds; and without the wake lock a phone's screen went dark in the middle of a reel (25 Dec 2026)
    assert.equal(code, '<div style="box-sizing:border-box;width:100%;max-width:720px;container-type:inline-size;contain-intrinsic-width:260px">' +
      '<iframe src="https://pixelreel.pro/r/abcdefghijklmnopqrstuv/embed" title="Tea, a pixel reel" width="720" height="656" ' +
      'style="display:block;width:100%;height:max(56.25cqw + 251px, 31.25cqw + 380px, 640px - 55cqw);border:0" allow="autoplay; fullscreen; screen-wake-lock" loading="lazy"></iframe></div>');
    assert.equal(EMBED_WIDTH, 720);
    assert.match(code, new RegExp(`height:${EMBED_HEIGHT.replace(/[()+]/g, '\\$&')};`));
    assert.doesNotMatch(code, /<script/, 'no script, which many websites will not take');
  });

  it('are never the shape of a video, in which the picture has all that a line of words and one row of keys leave', () => {
    // a website that gives the frame a video's shape gets the other layout (site.css): the lines' own frame, at any width, must not
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), [, wide, tall, low] = /@media \(min-aspect-ratio: (\d+)\/(\d+)\), \(max-height: (\d+)px\) \{\n {2}\.embed-in \{/.exec(css);
    for (let w = 220; w <= EMBED_WIDTH; w += 10) {
      const high = Math.max(...EMBED_HEIGHT.slice(4, -1).split(', ').map((sum) => { const [, a, x, does, b, y] = /^([\d.]+)(cqw|px) ([+-]) ([\d.]+)(cqw|px)$/.exec(sum), of = (n, unit) => (unit === 'cqw' ? (n * w) / 100 : Number(n)); return of(a, x) + (does === '+' ? 1 : -1) * of(b, y); }));
      assert.ok(w / high < wide / tall && high > Number(low), `${w} wide it is ${Math.round(high)} tall`);
    }
    for (const [w, h] of [[480, 270], [560, 315], [640, 360], [800, 450], [360, 300], [400, 300]]) assert.ok(w / h >= wide / tall, `${w} x ${h} is a video's shape`);
  });

  it('keep a name that could break them inside its quotes', () => {
    const code = embedCode('https://pixelreel.pro', 'abcdefghijklmnopqrstuv', 'Fish & "chips" <b>');
    assert.match(code, / title="Fish &amp; &quot;chips&quot; &lt;b&gt;, a pixel reel" /);
    assert.equal(code.match(/"/g).length % 2, 0);
  });

  it('are said to be copied, or to be copied by hand where that did not work', () => {
    assert.deepEqual(websiteWords('copied'), { title: 'Code copied', says: 'Paste it into your web page, where the reel should go.' });
    assert.equal(websiteWords('failed').title, 'Put it on your website');
    assert.match(websiteWords('failed').says, /^That did not copy\./);
  });
});

describe('a reel in another website\'s frame', () => {
  it('is quiet once another on the same page begins, each in a frame of its own', () => {
    const all = [];
    class Channel {   // what one frame says, the others hear, and not itself
      constructor(name) { this.name = name; all.push(this); }
      postMessage(data) { for (const c of all) if (c !== this && c.name === this.name) c.onmessage?.({ data }); }
    }
    const paused = [], frame = (name) => { const player = { pause: () => paused.push(name) }; takeTurns(player, Channel); return player; };
    const first = frame('first');
    frame('second');
    hush(first);   // as a reel does as it begins: here both frames' own talkers are on the one page of the test, so each is told by the other
    assert.deepEqual([...new Set(paused)].sort(), ['first', 'second']);
    assert.doesNotThrow(() => takeTurns(first, class { constructor() { throw new Error('SecurityError'); } }), 'a frame that may not speak to others');
    assert.doesNotThrow(() => takeTurns(first, null), 'an older browser, with no such thing');
  });
  it('plays a reel that is made, and says why one does not play', () => {
    assert.deepEqual(embedState({ state: 'ready', reel: TEA }), { state: 'ready' });
    assert.equal(embedState({ state: 'gone' }).sign, 'THIS REEL HAS GONE');
    assert.equal(embedState({ state: 'failed' }).state, 'failed');
    for (const state of ['writing', 'queued', 'recording']) assert.equal(embedState({ state }).state, 'making', `${state}: asked again`);
    assert.equal(embedState({ state: 'unreachable' }).state, 'making', 'no internet for now: asked again');
    // an answer's page has lines still being read: the frame plays what there is, as the page does, and asks for the rest
    const reading = { state: 'recording', playable: true, reel: TEA };
    assert.deepEqual([embedState(reading, false, answerAt('/watch/why-does-popcorn-pop')).state, embedState(reading, false, answerAt('/r/abc123')).state], ['ready', 'making']);
    assert.equal(embedState({ state: 'ready' }).state, 'making', 'ready, but with no reel handed over: asked again');
    // after half an hour it is asked no more, and still said "It will try again"
    assert.equal(embedState({ state: 'unreachable' }, true).words, 'Load this page again to see if it is ready.');
    assert.deepEqual([embedState({ state: 'gone' }, true), embedState({ state: 'ready', reel: TEA }, true)], [embedState({ state: 'gone' }), { state: 'ready' }]);
  });

  it('says a reel that is made but that the player cannot read cannot be played, and stops asking', () => {
    // "How bees make honey" as it was written on 11 Dec 2026, by a service from before a walk could not end where something stands
    const bees = JSON.parse(readFileSync(new URL('./fixtures/bees-11-dec.json', import.meta.url), 'utf8'));
    for (const reel of [bees, null, { scenes: [] }]) {
      assert.deepEqual(embedState({ state: 'ready', reel }), { state: 'broken', sign: 'THIS REEL CANNOT PLAY', words: 'This reel cannot be played.' }, JSON.stringify(reel).slice(0, 40));
    }
  });

  it('is the one page any website may frame', () => {
    // none named: a "*" is every address on the web, and not a page in a file, where somebody tries the lines first
    assert.equal(EMBED_POLICY, SITE_POLICY.replace(/; frame-ancestors 'none'$/, ''));
    assert.doesNotMatch(EMBED_POLICY, /frame-ancestors/);
    assert.match(SITE_POLICY, /frame-ancestors 'none'$/, 'every other page still may not be');
  });

  it('holds only the player, with its buttons off till its script has the reel, and the way to Pixel Reel', () => {
    const html = embedPage('https://pixelreel.pro', { id: 'abcdefghijklmnopqrstuv', title: 'Fish & chips', lang: 'fr' });
    assert.match(html, /<title>Pixel Reel<\/title>/);
    assert.match(html, /<main class="embed-in" id="embed" data-embed="abcdefghijklmnopqrstuv" data-at="\/r\/abcdefghijklmnopqrstuv">/);
    assert.match(html, /<p class="reel-title" lang="fr">Fish &amp; chips<\/p>/);
    assert.match(html, /<button class="reel-play" type="button" disabled>/);
    assert.match(html, /<a href="https:\/\/pixelreel\.pro\/" target="_blank" rel="noopener">/);
    assert.match(html, /<script type="module" src="\/v\/[\w-]{12}\/site\/js\/embed\.js"><\/script>/);
    assert.match(html, /<link rel="ahead" href="\/v\/[\w-]{12}\/site\/js\/player\.js">/);
    assert.doesNotMatch(html, /\{\{|main\.js|bottle|data-count|top-nav|mynotes/, 'nothing else of the site: no bar, no box, no counting');
    // a script lost on the way left it saying "Sound will start" over no Play, with no way on
    assert.match(html, /<div class="reel-words" aria-hidden="true"><p class="on">One moment\.<\/p>/);
    assert.doesNotMatch(html, /Sound will start/);
    assert.match(html, /<p class="reload">Not working\? <a class="whole" href="">Load it again<\/a><\/p>/);
  });

  it('is as any reel is once it fills the screen, its words under its picture, and shows where the keyboard is on the night round it', () => {
    // the frame's own size for the picture outranked the full screen's: at 1366 x 768 it was as tall as the screen, and lay over the reel's name and every word of it (25 Dec 2026)
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    const sized = [...css.matchAll(/^ *(\.embed-in > \.reel[^{]*canvas[^{]*)\{[^}]*\bwidth:/gm)].map(([, one]) => one.trim());
    assert.ok(sized.length >= 2, String(sized));
    for (const one of sized) assert.match(one, /^\.embed-in > \.reel:not\(\.is-full\) /, 'only while it does not fill the screen');
    assert.match(css, /\n\.page-embed \{ --focus: #ffffff; background: var\(--night\);/, 'dark blue on the night, 2.3 to 1, before');
  });

  it('says before Play that nobody has checked it, where its own page says so, and tells a screen reader why one does not play', () => {
    assert.equal(saysFirst({ help: { unchecked: true, says: null, page: null } }), 'Nobody has checked this reel yet.');
    for (const play of [{}, { help: { unchecked: false, page: { name: 'the NHS' } } }]) assert.equal(saysFirst(play), '');
    const code = readFileSync(new URL('../site/js/embed.js', import.meta.url), 'utf8'), css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n\.reel:not\(:has\(\.reel-full\)\) \{ --keys: 1; \}/, 'with that key gone the bar is as tall, for the sound beside it, and goes on to it');
    assert.match(embedState({ state: 'gone' }).words, /this reel/, 'heard by itself, in the middle of another page');
    assert.match(code, /if \(live && live\.textContent !== now\.words\) live\.textContent = now\.words;/, 'said once, however often it is asked');
    assert.match(code, /if \(!document\.fullscreenEnabled\) root\.querySelector\('\.reel-full'\)\?\.remove\(\);[^\n]*\n {2}const player = new ReelPlayer\(root\);/, 'gone before the player asks for it');
  });
});

describe('the frame over HTTP', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-website-'));
  const reels = new Reels({ store: new DiskStore(tmp), record, video: async () => {} });
  const server = createService({ reels, baseUrl: 'https://reels.example', counting: ID });
  let at;
  before(async () => {
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    at = `http://127.0.0.1:${server.address().port}`;
  });
  after(() => {
    server.close();
    server.closeAllConnections();
    rmSync(tmp, { recursive: true, force: true });
  });

  it('serves a made reel to any website, and its own page to none', async () => {
    const { id } = await reels.create(TEA);
    await reels.idle();
    const framed = await fetch(`${at}/r/${id}/embed`);
    assert.equal(framed.status, 200);
    assert.equal(framed.headers.get('content-security-policy'), EMBED_POLICY, 'any website may frame it, and it loads only the service\'s own files, nothing of Google\'s');
    assert.equal(framed.headers.get('x-frame-options'), null);
    assert.equal(framed.headers.get('x-robots-tag'), 'noindex, nofollow');
    const html = await framed.text();
    assert.match(html, new RegExp(`data-embed="${id}"`));
    assert.match(html, /<title>Pixel Reel<\/title>/);
    assert.match(html, /href="https:\/\/reels\.example\/" target="_blank"/);
    assert.doesNotMatch(html, /data-count/, 'a visit to another website is not counted');
    const own = await fetch(`${at}/r/${id}`);
    assert.equal(own.headers.get('content-security-policy'), sitePolicy(ID), "the reel's own page, with its box and its key, still may not be framed");
    const ownHtml = await own.text();
    assert.match(ownHtml, /<button class="btn btn-paper" type="button" data-website="Tea">Put it on my website<\/button>/, 'and under it, the button that copies the lines');
    assert.match(ownHtml, /<dialog class="send" id="website" aria-labelledby="website-title">/);
    assert.equal((await fetch(`${at}/`)).headers.get('content-security-policy'), sitePolicy(ID));
  });

  it('says in the frame when the reel has gone, rather than leaving a hole in the website', async () => {
    const gone = await fetch(`${at}/r/AAAAAAAAAAAAAAAAAAAAAA/embed`);
    assert.equal(gone.status, 404);
    assert.equal(gone.headers.get('content-security-policy'), EMBED_POLICY);
    assert.match(await gone.text(), /data-embed="AAAAAAAAAAAAAAAAAAAAAA"/);
  });

  it('has it in Send it\'s panel alone under a reel made of somebody\'s own letter, from the first, and under a question\'s or a page\'s as before', async () => {
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n\.watch-in\[data-own-paper\] > \.watch-foot > \.row > button\[data-website\] \{ display: none !important; \}/);
    for (const [what, own] of [['picture', true], ['document', true], ['writing', true], ['question', false], ['page', false], [null, false]]) {
      const begun = await reels.begin('Your reel', what ? { from: { what } } : {}), html = await (await fetch(`${at}/r/${begun.id}`)).text();
      assert.equal(/id="watch"[^>]* data-own-paper/.test(html), own, String(what));
      assert.equal(/data-send-it data-send="[^"]*"[^>]*>Send this reel</.test(html), own, 'and what is sent is said beside a letter, where "it" may be the money');
      assert.match(html, /<button type="button" data-send-by="website" hidden>/, 'the panel has it still');
    }
  });

  it('keeps Put it on my website out of sight while the reel is made', async () => {
    const begun = await reels.begin('Your reel');
    const html = await (await fetch(`${at}/r/${begun.id}`)).text();
    assert.match(html, /data-website="Your reel" hidden>Put it on my website/);
    assert.equal((await fetch(`${at}/r/${begun.id}/embed`)).status, 200, 'a frame for it already waits for it, and plays it once it is made');
  });
});
