import assert from 'node:assert/strict';
import fs, { existsSync, readdirSync, readFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { runInNewContext } from 'node:vm';
import { textArt } from '../scripts/site-art.mjs';
import { inTwoLines, shapeOf, widest } from '../service/namewidth.mjs';
import { FIRST_EXAMPLE, SPARE_EXAMPLE, addressMeant, addToClaudeLink, EXAMPLES, linkSaysOf, NARRATORS, narratorsHtml, notesHtml, pageFacts, postersHtml, VOICE_SOURCES, playerHtml, reelPictureAlt, robotsTxt, SITE_PAGES, siteModules, sitemapXml, sitePage, spriteSvg, stepsHtml, STOP_WORDS, TRY_KEPT, TRY_MORE, TRY_ONE, WATCH, watchPage, watchTitle } from '../service/site.mjs';
import { byAccent, NARRATORS as VOICES, SPEECHIFY_NARRATORS } from '../service/reels.mjs';
import { keyOf, timeless } from '../service/saved.mjs';
import { codeVersion, staticFile } from '../service/static.mjs';
import { hopHeight, lookAt, REELIE, ROOM as ROOM_ROUND, SAYINGS, SCENES, SKY } from '../site/js/landscape.js';
import { sentenceAt, sentencesOf } from '../site/js/follow.js';
import { createAloud, NOT_READ, placedWords, pressed, READABLE, sentenceSpans, voiceFor, wordsOf } from '../site/js/aloud.js';
import { startComfort } from '../site/js/comfort.js';
import { chime, madeBar, sendInSight, STOP_SAYS, watched, WATCHED_MS } from '../site/js/watch.js';
import { DRAW_S, drawersOf, Easel, FLY_S, framesOf, HOLD_S, paintMaking, rowOf, SCREEN, SKY_ROOM, skyWords, STRIP, thingsOf } from '../site/js/making.js';
import { askFor } from '../site/js/maker.js';
import { leadsHere, lineUnderHead, lineUpRows } from '../site/js/menu.js';
import { RESTS_MS as KEY_RESTS_MS, sameAgain, startOnePress } from '../site/js/onepress.js';
import { markNear, addTalker, fitEnd, hushUnseen, isQuiet, keepKeys, KEYS_STOOD, keyAsks, nowPlaying, onItsSide, PRESSED, PULSE_MS, pulseFor, ReelPlayer, RESTS_MS, secondOfTwo, SWIPE_MS, SWIPE_PX, swipeAsks, widestTime } from '../site/js/player.js';
import { Player } from '../src/player.js';
import { PACES, pacedClock, rateOf } from '../site/js/pace.js';
import { canRecord } from '../site/js/hearing.js';
import { ACCOUNT_SEEN, JOINED, LAST, REELS_LEFT } from '../site/js/door.js';
import { speechHere, noteRequest } from '../site/js/notes.js';
import { lineUpMeta } from '../site/js/posters.js';
import { qrSvg } from '../site/js/qr.js';
import { FIND_FROM, foundWords } from '../site/js/mine.js';
import { MORE_SAYS } from '../site/js/given.js';
import { INTRO } from '../src/reel.js';
import { heldKeys } from '../src/touch.js';
import { askAgainIn, beforeKeys, unreached, ASKED_MS, ASKED_TO_PLAY, askedToPlay, askToPlay, CANNOT_PLAY, endAtWord, endOf, HUSHED, keepSound, keepStarts, lengthSaid, lengthWords, LONG_NAME, posterName, readable, READY, READY_SENT, readyWords, ROOM, secondsWords, showOf, SOUND_KEPT, soundKeptOff, steadyReady, STEPS, stepOf, STILL, UNREACHED, waitingFor, waitingWords, wholeSentences } from '../site/js/reels.js';
import { edgeBetween, rulerBand, rulerTop } from '../site/js/ruler.js';
import { sayInRow, sendReel, sendWords, sentWords } from '../site/js/send.js';
import { plainWordsOf, sheetOf } from '../site/js/sheet.js';
import { leadIn, movedOn, sceneAt, turns, wholeClock } from '../site/js/shots.js';
import { KEPT_HERE_SAYS } from '../site/js/kept.js';
import { SPRITES } from '../site/js/sprites.js';
import { NEARER, nearerHome } from '../site/js/nearer.js';
import { isPlace } from '../site/js/place.js';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { accentAfter, keepNarrator, narratorName, readNarrator, scrolledToShow, VOICE } from '../site/js/voice.js';
import { parseReelJson } from '../src/format.js';
import { createKit } from '../src/kit.js';
import { PALETTE } from '../src/palette.js';
import { fakeContext } from './fake-canvas.js';

const root = (path) => new URL(`../${path}`, import.meta.url);
const pages = [...Object.values(SITE_PAGES), 'not-found', 'reel-gone', 'reel'];
const forReel = { values: { reelid: 'abcdefghijklmnopqrstuv', reeltitle: 'Tea' }, title: 'Tea - Pixel Reel', path: '/r/abcdefghijklmnopqrstuv' };
const html = Object.fromEntries(pages.map((name) => [name, sitePage(name, 'https://reels.example', name === 'reel' ? forReel : {})]));
// the page of one of the site's own reels stands in for all of them where every page is looked over
html['watch/offside-rule'] = watchPage('offside-rule', 'https://reels.example');
pages.push('watch/offside-rule');

describe('putting a page together', () => {
  it('reads the facts in the comment at the top of a page', () => {
    assert.deepEqual(pageFacts('<!--\ntitle: Hello - there\ndescription: A page.\n-->\n<p>Body</p>'), { facts: { title: 'Hello - there', description: 'A page.' }, body: '<p>Body</p>' });
    assert.deepEqual(pageFacts('# Plain'), { facts: {}, body: '# Plain' });
  });

  it('draws pixel art as SVG, one run of a colour at a time', () => {
    assert.equal(spriteSvg(['.kk.', 'kyyk'], { scale: 4 }),
      '<svg class="px" width="16" height="8" viewBox="0 0 4 2" shape-rendering="crispEdges" aria-hidden="true" focusable="false">' +
      '<path fill="#1a1a1a" d="M1 0h2v1h-2zM0 1h1v1h-1zM3 1h1v1h-1z"/><path fill="#ffcc4d" d="M1 1h2v1h-2z"/></svg>');
    assert.match(spriteSvg(['h'], { colours: { h: '#123456' } }), /fill="#123456"/, 'a sprite can bring colours of its own');
  });

  it('says "cartoon" where a search and a shared link show it, in full, and its name', () => {
    // a search on a laptop cuts a title short at about 600 pixels, in Arial at 20: how wide its letters are, in thousandths of that
    const WIDE = { 191: "'", 222: 'ijl', 278: ' .,:!ftI', 333: '-r', 500: 'cksvxyzJ', 556: 'abdeghnopquL?0123456789', 611: 'FTZ', 667: 'ABEKPSVXY', 722: 'wCDHNRU', 778: 'GOQ', 833: 'mM', 944: 'W' };
    const wide = (words) => [...words].reduce((sum, letter) => sum + Number(Object.keys(WIDE).find((many) => WIDE[many].includes(letter))), 0) * 20 / 1000;
    const found = ['home', 'bank'].map((name) => html[name]).concat(WATCH.filter((name) => name !== 'pension-letter').map((name) => watchPage(name, 'https://reels.example')));
    for (const page of found) {
      const [title, shared, says] = [/<title>([^<]+)</, /<meta property="og:title" content="([^"]+)"/, /<meta name="description" content="([^"]+)"/].map((where) => where.exec(page)[1]);
      assert.match(title, /\bcartoons?\b/);
      assert.equal(title.match(/cartoon/g).length, 1, `${title}: said the once`);
      assert.match(title, /Pixel Reel/);
      assert.equal(shared, title);
      assert.match(says, /\bcartoon\b/);
      assert.ok(wide(title) <= 600, `${title}: ${wide(title)} wide`);
    }
    assert.equal(watchTitle('volcano'), 'How a volcano works: a short cartoon - Pixel Reel');
    assert.equal(watchTitle('pixel-reel'), 'What is Pixel Reel? A short cartoon - Pixel Reel');
    // and is not made light of where it is serious, though what is under it still says what it is
    assert.equal(watchTitle('pension-letter'), 'Your pension letter, in plain words - Pixel Reel');
    assert.match(watchPage('pension-letter', 'https://reels.example'), /<meta name="description" content="[^"]*\bA short cartoon\b/);
  });

  it('gives every page its own title and description, and the layout round it', () => {
    const titles = new Set();
    for (const name of pages) {
      const title = /<title>([^<]+)<\/title>/.exec(html[name])[1];
      assert.ok(!titles.has(title), `${name} shares its title, "${title}"`);
      titles.add(title);
      assert.match(html[name], /<meta name="description" content="[^"]{20,}">/, name);
      assert.match(html[name], new RegExp(`<body class="page-${name.split('/')[0]}">`), name);   // "watch/<reel>" is the watch page
      assert.match(html[name], /<a class="skip" href="#main">/, `${name} lets a keyboard skip the bar across the top`);
      assert.match(html[name], /<dialog class="comfort" id="comfort"/, `${name} has Easier reading`);
      assert.doesNotMatch(html[name], /\sstyle="/, `${name} has no inline styles: the site's policy would block them`);
    }
    assert.match(html.reel, /<h1 class="sr-only" id="watch-title">Tea<\/h1>/);
    assert.doesNotMatch(html.reel, /\{\{/, 'a reel page has every name filled in');
    assert.match(html.home, /<link rel="canonical" href="https:\/\/reels\.example\/">/);
    assert.match(html.press, /<link rel="canonical" href="https:\/\/reels\.example\/press">/);
  });

  it('names every script for boot.js to ask for at once, before it and after the styles, and asks for the first reel', () => {
    const modules = siteModules();
    assert.ok(modules.includes('/site/js/main.js') && modules.includes('/site/js/player.js') && modules.includes('/src/kit.js') && modules.includes('/src/icons.js'));
    for (const path of modules) assert.ok(html.home.includes(`<link rel="ahead" href="/v/${codeVersion()}${path}">`), path);
    assert.doesNotMatch(html.home, /modulepreload/, 'none is asked for beside the styles: the page took 3 seconds longer to show on a slow phone');
    assert.match(html.home, /site\.css">\n(?:<link rel="stylesheet" href="[^"]+">\n)*(?:<link rel="ahead" href="[^"]+">\n)+<script src="[^"]+\/site\/js\/boot\.js">/);
    assert.match(html.home, /<link rel="preload" as="fetch" crossorigin href="\/reels\/pension-letter\/reel\.json">/, 'the reel someone new watches first');
    assert.doesNotMatch(html.press, /rel="preload" as="fetch"/, 'a page with no player fetches no reel ahead');
  });

  it('reads the scripts once for every view of a made reel, not once for each', () => {
    const view = () => sitePage('reel', 'https://reels.example', { values: { reelid: 'a'.repeat(22), reelstate: 'ready', reeltitle: 'Tea' }, path: '/r/tea', title: 'Tea' });
    const first = view(), read = [], really = fs.readFileSync;
    fs.readFileSync = (file, ...rest) => { read.push(String(file)); return really(file, ...rest); };
    syncBuiltinESMExports();
    try { assert.equal(view(), first); } finally { fs.readFileSync = really; syncBuiltinESMExports(); }
    assert.ok(read.some((file) => file.endsWith('/site/layout.html')), 'the test sees what is read');
    assert.deepEqual(read.filter((file) => file.endsWith('.js')), []);
  });

  it('gives no two things on a page the same id, or a link to one leads to the other', () => {
    for (const name of pages) {
      const ids = [...html[name].matchAll(/<[a-z][^<>]*\sid="([^"]+)"/g)].map(([, id]) => id);
      assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], name);
    }
  });

  it('gives every button a name a screen reader can say', () => {
    for (const name of pages) {
      for (const [button, inside] of html[name].matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)) {
        const words = inside.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]*aria-hidden="true"[^>]*>[^<]*<\/[a-z]+>/g, '').replace(/<[^>]+>/g, '').trim();
        assert.ok(words || /(?:aria-label|title)="[^"]+"/.test(button), `${name}: a button has no name: ${button.slice(0, 80)}`);
        // and one name only: the same words as an aria-label and a title, Chrome said as its name and its description
        assert.ok(!/aria-label="[^"]+"/.test(button) || !/ title="/.test(button), `${name}: a button named twice: ${button.slice(0, 80)}`);
      }
    }
  });

  it('tells somebody in Claude Code the one line that adds it, on the page and in the README, and the README\'s plugin fetches only the plugin', () => {
    // the programmer who read the blog, 23 Dec 2026: the site never said Claude Code, and the README's one line for it fetched
    // the whole project, 49 MB in 86 seconds, for the reel with no recorded voice
    const line = (at) => `claude mcp add --transport http --scope user pixelreel ${at}/mcp`;
    const words = (name) => html[name].replace(/<wbr>/g, '');
    assert.ok(words('claude').includes(`<code class="address" id="code-line" translate="no">${line('https://reels.example')}</code>`), 'the service\'s own address');
    assert.match(html.claude, /<button [^>]*data-copy="#code-line" data-says="#code-said"[^>]*>Copy the line<\/button>/);
    assert.match(html.claude, /<details id="claude-code">\s*<summary>I use Claude Code<\/summary>/, 'and a question of its own says where it is');
    const readme = readFileSync(root('README.md'), 'utf8');
    assert.ok(readme.includes(line('https://pixelreel.pro')));
    for (const [add] of readme.matchAll(/plugin (?:marketplace add|install [^\n]*--marketplace) ?OllySalanson\/pixelreel[^\n]*/g)) assert.match(add, /--sparse \.claude-plugin plugins/, add);
    assert.ok(readme.includes('claude plugin marketplace add OllySalanson/pixelreel --sparse .claude-plugin plugins\nclaude plugin install pixel-reel@pixelreel'));
  });

  it('offers a plain page as a reel, straight under its heading, when it has one', () => {
    assert.match(html.privacy, /<h1>Privacy<\/h1>\n<p class="doc-reel"><button class="btn btn-reel" type="button" data-reel="site-privacy">Make a pixel reel about this<\/button><button /);
    assert.match(html.terms, /data-reel="site-terms"/);
    assert.doesNotMatch(html.credits, /btn-reel/, 'a page with no reel of itself offers none');
  });

  it('says when a page asks for a picture that does not exist', () => {
    assert.match(spriteSvg(SPRITES.reelie.rows, SPRITES.reelie), /^<svg/);
    assert.throws(() => playerHtml('no-such-reel'));
  });

  it('writes the player with its title, before any script has run', () => {
    const player = playerHtml('pixel-reel');
    assert.match(player, /<div class="reel big-shown" data-reel="pixel-reel">/);
    assert.match(player, /aria-label="Pictures for: What is Pixel Reel\?"/);
    assert.match(player, /<p class="reel-title">What is Pixel Reel\?<\/p>/);
    assert.match(player, /role="slider" tabindex="0" aria-label="Where you are in the reel"/);
  });

  it('writes a made reel\'s player with that reel\'s name, so its title does not change once the script has run', () => {
    const page = sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reeltitle: 'Tea &amp; biscuits' } });
    const players = [...page.matchAll(/<p class="reel-title">([^<]*)<\/p>/g)].map(([, title]) => title);
    assert.deepEqual(players, ['Tea &amp; biscuits', 'A pixel reel'], 'the page\'s own player, and the theatre\'s, which says what it plays once it plays it');
    assert.match(page, /aria-label="Pictures for: Tea &amp; biscuits"/);
    assert.match(sitePage('reel', 'https://reels.example'), /<p class="reel-title">A pixel reel<\/p>/, 'and where the page has no name for it, the usual one');
  });

  it('makes the link that opens Claude with the connector filled in', () => {
    assert.equal(addToClaudeLink('https://pixelreel.pro'),
      'https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=Pixel%20Reel&connectorUrl=https%3A%2F%2Fpixelreel.pro%2Fmcp');
  });

  it('keeps search engines out until the site is listed, and always lets a link be drawn with its picture where it is posted', () => {
    // what a robot called `name` may read, as they read the file: the group that names it, or else the one for all
    const may = (txt, name, path) => {
      const groups = txt.trim().split(/\n\n+/).map((group) => group.split('\n').map((line) => line.split(/:\s*/, 2)));
      const group = groups.find((lines) => lines.some(([key, value]) => key === 'User-agent' && value.toLowerCase() === name.toLowerCase())) ?? groups.find((lines) => lines.some(([key, value]) => key === 'User-agent' && value === '*'));
      return !group.some(([key, value]) => key === 'Disallow' && value && path.startsWith(value));
    };
    const reel = '/r/abcdefghijklmnopqrstuv', address = 'https://reels.example';
    for (const listed of [false, true]) {
      const txt = robotsTxt(address, listed);
      // X, LinkedIn and the rest read a link's page and its picture as somebody posts it: turned away, X shows a bare address
      for (const robot of ['Twitterbot', 'LinkedInBot', 'facebookexternalhit', 'Slackbot-LinkExpanding', 'Discordbot', 'TelegramBot', 'WhatsApp']) {
        for (const path of ['/', reel, `${reel}/card.png`, '/watch/volcano', '/card.png']) assert.ok(may(txt, robot, path), `${robot} may read ${path}`);
      }
      for (const robot of ['Googlebot', 'bingbot', 'GPTBot']) {
        assert.equal(may(txt, robot, '/'), listed, `${robot}, the home page`);
        assert.equal(may(txt, robot, '/mcp'), false, `${robot}, the connector`);
      }
      // a search engine leaves out a page that says noindex only where it may read it; nothing else looks at people's reels
      for (const robot of ['Googlebot', 'bingbot', 'DuckDuckBot', 'Applebot']) assert.equal(may(txt, robot, reel), listed, `${robot} reads that a reel is not to be listed`);
      for (const robot of ['GPTBot', 'CCBot', 'anything']) assert.equal(may(txt, robot, reel), false, `${robot} never looks at people's reels`);
      assert.equal(txt.includes(`Sitemap: ${address}/sitemap.xml`), listed);
    }
  });
});

describe('what the pages point at', () => {
  it('gives the terms as a page of a comic: a picture and its own words, unchanged, for every rule, and an empty square for a question', async () => {
    const said = (words) => words.replace(/<wbr>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), page = html.terms.slice(html.terms.indexOf('<main'), html.terms.indexOf('</main'));
    const source = readFileSync(root('site/pages/terms.md'), 'utf8'), rules = [...source.matchAll(/^- \*\*(.+?)\*\* ([\s\S]*?)(?=\n- |\n\n)/gm)], squares = [...page.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(([, square]) => square);
    // every word of each, to its end, as it is in terms.md: a link there is its words, and what the page fills in may be anything
    const asWritten = (words) => words.replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim(), fits = (words) => new RegExp(`^${words.split(/\{\{\w+\}\}/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`);
    assert.equal(squares.length, rules.length);
    for (const [i, [, name, words]] of rules.entries()) assert.match(said(squares[i]).replace(/ (?=[.,;)])/g, ''), fits(asWritten(`${name} ${words}`)), 'in the order they are written, each word as it is in terms.md');
    for (const [i, square] of squares.entries()) {
      const [, art, alt] = /^<img class="rule-art" src="[^"]*(\/site\/art\/terms-\w+\.png)" width="107" height="61" alt="([^"]+)">/.exec(square) ?? [];
      assert.ok(alt?.length > 20, `${rules[i][1]} has a picture, said in words for whoever hears the page`);
      const picture = await loadImage(readFileSync(root(art.slice(1))));
      assert.deepEqual([picture.width, picture.height], [107, 61], art);
    }
    assert.match(page, /<\/li><li class="strip-yours rules-ask"><h2>Questions\?<\/h2><p>Write to [\s\S]*<\/p><\/li><\/ol>\s*<p>These terms last changed on /);
    assert.equal(page.match(/<h2>/g).length, rules.length + 1, 'and nothing left of the plain list');
    // a plain page's list is one column, 34 letters wide: the squares stood one over another, each as wide as a laptop
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    for (const rule of css.match(/^\s*\.doc ul, \.doc ol[^{]*\{[^}]*(?:padding-left|grid-template-columns)/gm)) assert.match(rule, /\.doc ol:not\(\.strip\)/, rule);
    // its word, and the longest of its address, whole in the last square, whatever letters somebody reads in: at 700 wide "Questions?" was cut in two
    const comic = readFileSync(root('site/css/terms.css'), 'utf8'), g = createCanvas(9, 9).getContext('2d'), wide = (font, word) => { GlobalFonts.registerFromPath(root(font).pathname, font); g.font = `100px "${font}"`; return g.measureText(word).width / 100; };
    const room = (rule) => Number(new RegExp(`${rule} \\{[^}]*font-size: min\\([\\d.]+rem, \\(100cqi - 3\\.\\d+rem\\) / ([\\d.]+)\\)`).exec(comic)[1]);
    assert.ok(wide('fonts/orange-kid.woff2', 'Questions?') + 0.62 <= room('\\n\\.rules-ask h2'), 'with the gold block after it');
    for (const font of ['lexend', 'atkinson-hyperlegible-next', 'opendyslexic-regular']) assert.ok(wide(`site/fonts/${font}.woff2`, 'pixelreel.pro') <= room('\\.rules-ask > p'), font);
    assert.match(comic, /\n\.rules-ask \{[^}]*container-type: inline-size;/);
  });
  it('has its pictures of the terms as their program draws them', async () => {
    const { DRAWN, termsArt } = await import('../scripts/terms-art.mjs');
    for (const name of DRAWN) {
      const cells = async (bytes) => { const picture = await loadImage(bytes), g = createCanvas(107, 61).getContext('2d'); g.drawImage(picture, 0, 0); return Buffer.from(g.getImageData(0, 0, 107, 61).data).toString('base64'); };
      assert.ok(await cells(readFileSync(root(`site/art/terms-${name}.png`))) === await cells(await termsArt(name)), `${name}: run npm run terms-art after a change to scripts/terms-art.mjs`);
    }
  });
  it('says on the privacy and terms pages whom to write to, and when they changed, and calls neither a draft', () => {
    assert.match(html.privacy, /<p>Pixel Reel is run by one person in the UK\. Write to <a href="mailto:hello@pixelreel\.pro">hello@<wbr>pixelreel\.pro<\/a>\.<\/p>/, 'and first of all who has what it keeps, and how to reach them, as the law asks');
    for (const name of ['privacy', 'terms']) {
      assert.match(html[name], /<a href="mailto:hello@pixelreel\.pro">hello@<wbr>pixelreel\.pro<\/a>/, name);
      assert.match(html[name], /last changed on \d{1,2} [A-Z][a-z]+ 20\d\d\./, name);
      assert.doesNotMatch(html[name], /\bdraft\b|to be added/i, name);
    }
  });

  const reelNames = readdirSync(root('reels'));

  it('plays only reels that exist, are plain data, and are fully recorded', () => {
    const named = new Set();
    for (const name of pages) {
      for (const [, reels] of html[name].matchAll(/data-(?:reels?|reel-here|hear|length)="([^"]+)"/g)) reels.split(' ').forEach((reel) => named.add(reel));
    }
    assert.ok(named.size >= 12, 'the site plays the examples, the pictures of How it works, the voices, and the privacy and terms pages');
    assert.ok(named.has('pension-letter') && named.has('site-how'), 'the reel someone new watches first, and How it works');
    for (const reel of named) {
      assert.ok(reelNames.includes(reel), `there is no reel called ${reel}`);
      const scenes = parseReelJson(readFileSync(root(`reels/${reel}/reel.json`), 'utf8')).scenes;
      const { clips } = JSON.parse(readFileSync(root(`reels/${reel}/audio/manifest.json`), 'utf8'));
      for (const scene of scenes) {
        const clip = clips.find((c) => c.text === scene.say);
        assert.ok(clip && existsSync(root(`reels/${reel}/audio/${clip.file}`)), `${reel}: "${scene.title}" has no recording`);
        assert.ok(staticFile(`/reels/${reel}/audio/${clip.file}`), `${reel}: the site can serve ${clip.file}`);
      }
    }
  });

  it('shows only scenes its reels have', () => {
    for (const name of pages) {
      for (const [, reel, scene] of html[name].matchAll(/<canvas class="shot" data-reel="([^"]+)" data-scene="(\d+)"/g)) {
        const { scenes } = parseReelJson(readFileSync(root(`reels/${reel}/reel.json`), 'utf8'));
        assert.ok(Number(scene) >= 1 && Number(scene) <= scenes.length, `${name}: ${reel} has no scene ${scene}`);
      }
    }
  });

  it('loads only files the site serves', () => {
    for (const name of pages) {
      for (const [, path] of html[name].matchAll(/(?:src|href)="(\/(?:site|src|fonts|reels)\/[^"]+)"/g)) {
        assert.ok(staticFile(path), `${name} asks for ${path}, which the site does not serve`);
      }
    }
    for (const file of readdirSync(root('site/js'))) {
      const code = readFileSync(root(`site/js/${file}`), 'utf8');
      assert.ok(staticFile(`/site/js/${file}`), file);
      for (const [, from] of code.matchAll(/from '(\.[^']+)'/g)) {
        assert.ok(staticFile(new URL(from, `http://x/site/js/${file}`).pathname), `${file} imports ${from}, which the site does not serve`);
      }
    }
    for (const [, font] of readFileSync(root('site/css/site.css'), 'utf8').matchAll(/url\('([^']+)'\)/g)) {
      assert.ok(staticFile(new URL(font, 'http://x/site/css/site.css').pathname), `site.css asks for ${font}`);
    }
  });

  it('links between its own pages only to pages that exist', () => {
    for (const name of pages) {
      for (const [, path] of html[name].matchAll(/href="(\/[a-z-]*)(?:#[a-z-]+)?"/g)) {
        assert.ok(path in SITE_PAGES, `${name} links to ${path}`);
      }
      for (const [, id] of html[name].matchAll(/href="\/#([a-z-]+)"/g)) {
        assert.match(html.home, new RegExp(`id="${id}"`), `${name} links to /#${id}`);
      }
    }
  });
});

describe('an address that is nearly right', () => {
  const isId = (id) => /^[A-Za-z0-9_-]{22}$/.test(id), id = 'aB3_efgh-jklmnopqrstuv';

  it('gives the reel that was meant, whatever was picked up after its link', () => {
    for (const tail of ['.', ',', ';', ':', '!', ')', ']', ').', '>', '"', "'", '*', '**', '_', '-', '…', ' ', '%20', '%22', '%E2%80%A6', '/', '//', './']) {
      assert.equal(addressMeant(`/r/${id}${tail}`, isId), `/r/${id}`, JSON.stringify(tail));
      assert.equal(addressMeant(`/watch/why-does-popcorn-pop${tail}`, isId), '/watch/why-does-popcorn-pop', `a lasting page, ${JSON.stringify(tail)}`);
    }
    // what was sent with it, in letters of another alphabet, is picked up with it often enough; but an address as long as a page of writing is near nothing
    for (const [letters, meant] of [[40, `/r/${id}`], [400, null]]) assert.equal(addressMeant(`/r/${id}${encodeURIComponent('字'.repeat(letters))}`, isId), meant, `${letters} letters after it`);
    for (const [before, after] of [['*', '*'], ['%2A', '%2A'], ['(', ')'], ['"', '"'], ['.', '']]) assert.equal(addressMeant(`/r/${before}${id}${after}`, isId), `/r/${id}`, `${before}${after}`);   // a star each side is WhatsApp's bold
    assert.equal(addressMeant(`/R/${id}`, isId), `/r/${id}`);
    assert.equal(addressMeant(`/r/${id}`, isId), null, 'a link that is right is left alone');
  });

  it('never changes a reel\'s id, in which capitals count, or guesses at one', () => {
    assert.equal(addressMeant(`/r/${id.toLowerCase()}.`, isId), `/r/${id.toLowerCase()}`, 'the id as it was typed: that reel, or none');
    for (const not of [`/r/${id}x`, `/r/${id}.x`, `/r/${id}_x`, `/r/${id.slice(1)}.`, `/r/x.${id}`, `/r/*${id}x`, '/r/short.', '/r/', '/r', `/r/${id}/play.json`, `/r/${id}/play.json.`, `/r/${id}/audio/x.mp3/`]) {
      assert.equal(addressMeant(not, isId), null, not);
    }
    assert.equal(addressMeant(`/r/${id}.`, () => false), null, 'what an id looks like is for the service to say');
  });

  it('gives the page that was meant, typed with capitals, something on the end, or as a file', () => {
    for (const [typed, meant] of [['/Claude', '/claude'], ['/CLAUDE', '/claude'], ['/claude/', '/claude'], ['/claude.', '/claude'], ['/claude).', '/claude'], ['/claude.html', '/claude'],
      ['/Claude.HTML', '/claude'], ['/claude/index.html', '/claude'], ['/index.html', '/'], ['/index', '/'], ['/App/', '/app'], ['/Press,', '/press'], ['/credits%20', '/credits'],
      ['/Add', '/add'], ['/add/', '/add'], ['/watch/Volcano', '/watch/volcano'], ['/watch/volcano/', '/watch/volcano'], ['/cla%75de/', '/claude']]) {
      assert.equal(addressMeant(typed, isId), meant, typed);
    }
    for (const path of [...Object.keys(SITE_PAGES), '/add', ...WATCH.map((name) => `/watch/${name}`)]) {
      assert.equal(addressMeant(path, isId), null, `${path} is right already`);
      if (path !== '/') assert.equal(addressMeant(`${path.toUpperCase()}/`, isId), path, `${path}, in capitals with a slash`);
    }
  });

  it('guesses at nothing, and only ever gives one of the site\'s own addresses', () => {
    for (const not of ['/claud', '/claudes', '/claude/x', '/x/claude', '/added', '/watch/nope/', '/watch/', '/watch/volcano/card.png', '/site/css/site.css', '/Site/CSS/site.css', '/mcp/', '/try/', '/health/', '/%E0%A4%A', '/%']) {
      assert.equal(addressMeant(not, isId), null, not);
    }
    // nothing that would send a browser somewhere else, or put a line of its own in the answer
    for (const sly of ['//evil.example/claude/', '/%2F%2Fevil.example/Claude', '/\\evil.example/claude/', '/claude%0D%0Aset-cookie:x', '/https://evil.example/claude/', `//evil.example/r/${id}.`, `/r/${id}%0D%0Ax`]) {
      assert.equal(addressMeant(sly, isId), null, sly);
    }
    assert.equal(addressMeant('/Claude%0D%0A', isId), '/claude', 'what is dropped from the end is dropped, never passed on');
    assert.equal(addressMeant(`/r/${id}%0D%0A`, isId), `/r/${id}`);
  });
});

describe('the site\'s own pictures', () => {
  it('uses only letters with a colour', () => {
    for (const [name, sprite] of Object.entries(SPRITES)) {
      const width = sprite.rows[0].length;
      for (const row of sprite.rows) {
        assert.equal(row.length, width, `${name}: every row is as wide as the first`);
        for (const ch of row) assert.ok(ch === '.' || ch in PALETTE || ch in (sprite.colours ?? {}), `${name} uses "${ch}", which has no colour`);
      }
    }
  });

  it('draws every landscape at any size, moving or still, without leaving the picture', () => {
    for (const [name, draw] of Object.entries(SCENES)) {
      for (const [w, h] of [[98, 220], [360, 234], [640, 120], [40, 60]]) {
        for (const still of [false, true]) {
          const g = fakeContext();
          draw(createKit(g), w, h, 6.5, { quiet: [[0, 0, 30, 30]], paper: '#faf3e1', still });
          assert.ok(g.rects.length > 0, `${name} drew something at ${w} x ${h}`);
          assert.ok(g.rects.every((r) => [r.x, r.y, r.w, r.h].every(Number.isFinite)), `${name} at ${w} x ${h}: every shape has a place`);
          assert.equal(g.depth, 0, `${name} left the canvas as it found it`);
        }
      }
    }
  });

  it('has Reelie say hello once, when first seen, and never when held still', () => {
    const said = (options) => {
      const g = fakeContext();
      SCENES.hero(createKit(g), 360, 234, 30, { paper: '#faf3e1', ...options });
      return g.texts.some((text) => text.str === 'Hello!');
    };
    assert.equal(said({}), false, 'not before it has been seen');
    assert.equal(said({ met: 0.1 }), false, 'not the instant it is seen');
    assert.equal(said({ met: 2 }), true, 'soon after it is seen');
    assert.equal(said({ met: 2, still: true }), false, 'never when pictures are held still');
    assert.equal(said({ met: 60 }), false, 'and not for ever');
    assert.equal(said({ met: 2, quiet: [[0, 0, 360, 234]] }), false, 'nor on top of any words');
  });

  it('has Reelie on the hills saying Hello! while the letter\'s is there too, and nobody only while the page says who to ring', () => {
    // it was taken off the hills for a morning, as one too many beside the letter's, and was missed: it stays (24 Dec 2026)
    const drawn = (options) => {
      const g = fakeContext(), given = SCENES.hero(createKit(g), 360, 234, 30, { paper: '#faf3e1', met: 2, poked: 0.2, ...options });
      return { given, said: g.texts.length };
    };
    const here = drawn({});
    assert.ok(here.given.reelie && here.said, 'on the hill, and saying hello');
    const scenery = readFileSync(new URL('../site/js/scenery.js', import.meta.url), 'utf8');
    assert.doesNotMatch(scenery, /atTheLetter|away:/, 'whatever else is on the page');
    // nor on the hills or asleep at the foot, while the page says who to ring
    assert.deepEqual(drawn({ nobody: true }), { given: {}, said: 0 });
    for (const [nobody, there] of [[false, true], [true, false]]) assert.equal(Boolean(SCENES.footer(createKit(fakeContext()), 360, 120, 30, { poked: 0.2, nobody })?.reelie), there);
    assert.match(scenery, /nobody: rings\(\), letter: quietZones\(scene, box, '#munch'\), fold: \(innerHeight - box\.top - scrollY\) \/ UNIT \}/);
    assert.match(scenery, /new MutationObserver\(again\)\.observe\(document\.documentElement, \{ attributeFilter: \['data-ring'\] \}\);/, 'at once, pictures kept still or not');
  });

  it('never has Reelie cut in two by the foot of a laptop\'s window: all of it over that, clear of the words, or all of it under', () => {
    // at 1280 by 800 the window ended at its eyes (24 Dec 2026). The page's own places, in the scene's pixels: how wide and deep it is, and where the questions end
    const cottage = (g) => g.rects.find((r) => r.c === '#17294a' && r.w === 14 && r.h === 9);
    for (const [w, h, foot] of [[320, 202, 142], [342, 203, 143], [360, 209, 149], [384, 204, 144], [480, 211, 151]]) {
      let over = 0;
      for (let fold = foot; fold < h + 40; fold++) {
        const g = fakeContext(); g.measureText = (str) => ({ width: str.length * 4 });
        const quiet = [[12 - ROOM_ROUND, foot - 17 - ROOM_ROUND, 184 + ROOM_ROUND * 2, 17 + ROOM_ROUND * 2]], px = createKit(g), bubbles = [], bubble = px.bubble;
        px.bubble = (...args) => { const box = bubble(...args); bubbles.push(box); return box; };
        const { reelie: [x, y, wide, high] } = SCENES.hero(px, w, h, 30, { paper: '#faf3e1', quiet, words: quiet, met: 2, fold });
        assert.ok(y + high <= fold || y >= fold, `${w}: the window ends at ${fold}, and Reelie is from ${y} to ${y + high}`);
        assert.ok(y >= foot + 2, `${w}, ${fold}: under the questions`);
        assert.ok(y + high <= h, `${w}, ${fold}: on the hills`);
        if (y + high <= fold) over++;
        for (const box of bubbles) { const house = cottage(g); assert.ok(box.y >= foot || box.x > x + wide, `${w}, ${fold}: what it says is clear of the questions`); if (house) assert.ok(box.x + box.w <= house.x || box.y + box.h <= house.y || box.y >= house.y + house.h, `${w}, ${fold}: and of the cottage`); }
      }
      assert.ok(over > 20, `${w}: whole over it in ${over}`);
    }
    // on a tablet, and a small laptop, the letter is a strip under the questions: Reelie stood behind it, its feet out under Dracula's (1024 by 768)
    for (let fold = 120; fold < 250; fold++) {
      const { reelie: [, y, , high] } = SCENES.hero(createKit(fakeContext()), 256, 230, 30, { paper: '#faf3e1', fold, letter: [[36 - ROOM_ROUND, 134 - ROOM_ROUND, 120 + ROOM_ROUND * 2, 35 + ROOM_ROUND * 2]] });
      assert.ok(y >= 134 + 35 + 2 && (y + high <= fold || y >= fold), `${fold}: Reelie from ${y}, under the letter`);
    }
    const phone = (fold) => SCENES.hero(createKit(fakeContext()), 98, 241, 30, { paper: '#faf3e1', fold }).reelie;
    assert.deepEqual(phone(215), phone(null), 'a phone\'s window grows and shrinks as its bars come and go, and nobody hops about for that');
  });

  it('has Reelie\'s bubble over its head only where it stands clear under the words, and beside it where it would not', () => {
    // right under Watch this whole page on a laptop, 4 pixels from its foot, it looked stuck to it (round 97, Priya)
    const { reelie: [x, y] } = SCENES.hero(createKit(fakeContext()), 360, 234, 30, { paper: '#faf3e1' });
    const where = (bottom) => {
      const g = fakeContext();
      // words from the top down to `bottom`, with the room scenery.js keeps round them
      const quiet = bottom === null ? [] : [[0, -ROOM_ROUND, 360, bottom + ROOM_ROUND * 2]];
      SCENES.hero(createKit(g), 360, 234, 30, { paper: '#faf3e1', met: 2, quiet });
      const hello = g.texts.find((text) => text.str === 'Hello!');
      return !hello ? 'none' : hello.x > x + REELIE.w ? 'beside' : 'over';
    };
    assert.equal(where(null), 'over');
    assert.equal(where(y - 19 - 3), 'over', 'its top 3 of its pixels (12 of the page\'s) under the words');
    assert.equal(where(y - 19 - 2), 'beside', 'not nearer');
    assert.equal(where(y - 19 + 1), 'beside', 'nor on them');
  });

  it('keeps the cottage clear of all Reelie says over its head, on a phone\'s screen, and its smoke short of the words', () => {
    // round P1: on a phone, Hello! stood beside Reelie, on the cottage, its two lit windows over the bubble, and a press's
    // Press Play! ran off a 320 or 360 screen. Each saying as wide as it is in the pixel font, measured in a browser.
    const wide = { 'Hello!': 21, 'Tea?': 20, 'Press Play!': 45, 'Oi oi.': 19, 'Ooh.': 17, 'You rang?': 40, 'Again!': 26, 'Mind out.': 35 };
    const draw = (w, options, t = 30) => {
      const g = fakeContext(), bubbles = [];
      g.measureText = (str) => ({ width: wide[str] ?? str.length * 4 });
      const px = createKit(g), bubble = px.bubble;
      px.bubble = (...args) => { const box = bubble(...args); bubbles.push(box); return box; };
      SCENES.hero(px, w, 300, t, { paper: '#faf3e1', ...options });
      const house = g.rects.find((r) => r.c === '#17294a' && r.w === 14 && r.h === 9), chimney = g.rects.find((r) => r.c === '#17294a' && r.w === 2 && r.h === 5);
      return { g, bubbles, house, chimney };
    };
    // a phone, a phone on its side and a tablet, in the scene's pixels (four of the page's to one)
    for (const w of [80, 90, 98, 103, 150, 192, 211, 233]) {
      for (const [pokes, saying] of SAYINGS.entries()) {
        const { bubbles: [box], house, chimney } = draw(w, { poked: 0.6, pokes });
        assert.ok(box.x + box.w <= house.x - 1, `${w}: ${saying} reaches ${box.x + box.w}, the cottage's eaves ${house.x - 1}`);
        assert.ok(box.x >= 0 && box.x + box.w <= w, `${w}: ${saying} on the screen`);
        assert.ok(chimney.x + chimney.w <= w, `${w}: the chimney on the screen`);
      }
    }
    // words whose foot is 8 over the chimney's top: the smoke, which rises 12 from just over it, stays 3 under them
    const { chimney } = draw(98, {});
    const foot = chimney.y - 8, quiet = [[0, -ROOM_ROUND, 98, foot + ROOM_ROUND * 2]];
    let puffs = 0;
    for (let t = 0; t < 3; t += 0.1) {
      const smoke = draw(98, { quiet }, t).g.rects.filter((r) => r.c === '#3d5378');
      puffs += smoke.length;
      assert.ok(smoke.every((r) => r.y >= foot + 3), `a puff at ${Math.min(...smoke.map((r) => r.y))}, the words' foot at ${foot}`);
    }
    assert.ok(puffs > 0, 'and there is smoke');
    // and in one column (the box's, at every width), room under it for a bubble over Reelie's head: with 14rem it stood 18
    // to 19 of the scene's pixels under the words, where one needs 22 (19, and 3 clear)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.hero-in \{ [^}]*padding-block: clamp\(1\.5rem, 3vw, 3rem\) calc\(14rem \+ var\(--u\) \* 4\); \}/);
    assert.match(css, /\n@media print \{[^@]*\n {2}\.hero-in \{ width: [^}]*; padding-block: 1\.25rem; \}/, 'on the screen, not on paper');
  });

  it('keeps every star and twinkle off the top row of its sky, where it would touch what is above', () => {
    // a star is one pixel of cream or faint blue, or the cross of a twinkle
    const isStar = (r) => ['#fdf6e3', '#8fa3c4'].includes(r.c.toLowerCase()) && r.w * r.h <= 3;
    for (const [name, top] of [['hero', 0], ['cinema', 11], ['footer', 0]]) {
      let seen = 0;
      for (let t = 0; t < 12; t += 0.25) {
        const g = fakeContext();
        SCENES[name](createKit(g), 400, 200, t, { still: true });
        const stars = g.rects.filter(isStar).filter((r) => r.y < top + 30);
        seen += stars.length;
        assert.ok(stars.every((r) => r.y >= top + 1), `${name}: a star at row ${Math.min(...stars.map((r) => r.y))}`);
      }
      assert.ok(seen > 0, `${name} has stars near its top`);
    }
  });

  it('keeps stars away from where the words are, and out of the strips of film', () => {
    const g = fakeContext();
    SCENES.cinema(createKit(g), 200, 100, 3, { quiet: [[20, 10, 100, 60]] });
    const stars = g.rects.filter((r) => r.w === 1 && r.h === 1);
    assert.ok(stars.length > 10);
    assert.ok(!stars.some((r) => r.x >= 20 && r.x < 120 && r.y >= 10 && r.y < 70));
    // the strips are 5 units deep, 4 in from the top and the foot (.cinema in site.css)
    assert.ok(stars.every((r) => r.y > 9 && r.y < 100 - 10), 'no star in among the holes');
  });

  it('leaves the sky over the words plain where it is thinner than the room kept round them', () => {
    // round 149, Maureen, with Chrome's letters at Very large: the words' room began on the hero's fourth row, and the stars
    // in the one row of sky over it, thickest there, stood in a row along the foot of the bar, the only ones over the words.
    // Under the bar alone: the foot's sky goes on from the dusk over it
    const isStar = (r) => ['#fdf6e3', '#8fa3c4'].includes(r.c.toLowerCase()) && r.w * r.h <= 3;
    const over = (scene, top, t) => {
      const g = fakeContext();
      SCENES[scene](createKit(g), 400, 300, t, { still: true, quiet: [[0, top, 400, 150]] });
      return g.rects.filter(isStar).filter((r) => r.y < top).length;
    };
    let thin = 0, deep = 0, foot = 0;
    for (let t = 0; t < 12; t += 0.25) {
      for (let top = 3; top < 2 + ROOM_ROUND; top++) thin += over('hero', top, t);
      deep += over('hero', 2 + ROOM_ROUND, t);
      foot += over('footer', 5, t);
    }
    assert.equal(thin, 0, 'no star over words that come nearer the top than their room');
    assert.ok(deep > 0, 'sky as deep as the room over them keeps its stars');
    assert.ok(foot > 0, 'the foot\'s sky goes on from the one over it, and keeps its stars there');
  });

  it('lays whole holes along the strips of film, as many as fit, with the same room at both ends', () => {
    // round P3 on a phone: moved 2.5 units along, the pattern's end came round again at its start, so at 375 wide the first hole
    // was half as wide again as the rest and the last ran into the edge. Now each hole is in the middle of its 10 units, and the
    // strip is a whole number of them, in the middle of the page: at 390, 25 pixels at each end
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.cinema::before, \.cinema::after \{[^}]*background: repeating-linear-gradient\(90deg, transparent 0 calc\(var\(--u\) \* 2\.5\), var\(--paper\) 0 calc\(var\(--u\) \* 7\.5\), transparent 0 calc\(var\(--u\) \* 10\)\); \}/);
    assert.match(css, /\n@supports \(width: round\(down, 100%, 1px\)\) \{\n {2}\.cinema::before, \.cinema::after \{ left: round\(down, \(100% - round\(down, 100%, calc\(var\(--u\) \* 10\)\)\) \/ 2, 1px\); right: auto; width: round\(down, 100%, calc\(var\(--u\) \* 10\)\); \}\n\}/);
  });

  it('leaves no sky without its picture, on a screen, for somebody signed in either', () => {
    const [screen] = readFileSync(root('site/css/site.css'), 'utf8').split('@media print');
    for (const [rule, which] of screen.matchAll(/([^{}]*)\{[^{}]*display: none[^{}]*\}/g)) assert.doesNotMatch(which, /\.scene\b/, rule.trim());
  });

  it('keeps the stars clear of the players over a sky, and its dawn below the words alone', () => {
    // round 50: a star just over the home page's player, and two dim through its shadow, looked like specks of dust,
    // and so did stars a few pixels from the frame round the player and My notes on a phone, and round the examples'
    // posters, between their frames and the screen's edge (round P1 on a phone)
    const scenery = readFileSync(root('site/js/scenery.js'), 'utf8');
    assert.match(scenery, /\nexport const FRAMED = '\.reel, \.mynotes, \.poster, \.starter, \.used-now';/);
    assert.match(scenery, /scene\.words = quietZones\(scene, box, '\[data-quiet\]'\);\n {4}scene\.quiet = \[\.\.\.scene\.words, \.\.\.quietZones\(scene, box, FRAMED\)\];/);
    assert.match(scenery, /\.filter\(\(r\) => r\.width && r\.height\)/, 'and nothing hidden, which would leave a plain patch where the page\'s top left is');
    // the hero's sky glows below its words: a player lower down than them leaves it as it was
    const night = (options) => {
      const g = fakeContext();
      SCENES.hero(createKit(g), 360, 234, 3, { paper: '#faf3e1', still: true, ...options });
      return g.rects.find((r) => r.c.toLowerCase() === '#0b1220');
    };
    const words = [[10, 10, 150, 80]], player = [[180, 10, 170, 190]];
    assert.ok(night({ quiet: [...words, ...player] }).h > night({ quiet: words }).h, 'taken for words, the player would push the dawn down');
    assert.deepEqual(night({ quiet: [...words, ...player], words }), night({ quiet: words }), 'so it is not');
  });

  it('draws a morning on every paper but Dark, its sky plain behind the words and its clouds and sun clear of them', () => {
    // the site flow report's third question, answered on 11 December 2026: morning for the main pages, night
    // kept inside the player. Dark paper, chosen or the phone's own, keeps the night as it was
    const scenery = readFileSync(root('site/js/scenery.js'), 'utf8');
    assert.match(scenery, /const day = \(\) => document\.documentElement\.dataset\.paper !== 'night';/);
    assert.match(scenery, /\{ quiet: scene\.quiet, words: scene\.words, paper: paper\(\), day: day\(\),/);
    const quiet = [[40, 20, 200, 60]], [qx, qy, qw, qh] = quiet[0];
    const draw = (name, w, h, options) => {
      const g = fakeContext();
      SCENES[name](createKit(g), w, h, 3, { paper: '#faf3e1', quiet, words: quiet, ...options });
      return g.rects;
    };
    const colours = (rects) => new Set(rects.map((r) => r.c.toLowerCase()));
    for (const [name, h] of [['hero', 234], ['sky', 160]]) {
      for (const w of [60, 120, 280, 420]) {
        const rects = draw(name, w, h, { day: true });
        assert.ok(colours(rects).has(SKY) && !colours(rects).has('#0b1220'), `${name}, ${w} wide: a morning, not a night`);
        const behind = rects.filter((r) => r.x < qx + qw && r.x + r.w > qx && r.y < qy + qh && r.y + r.h > qy);
        assert.deepEqual([...colours(behind)], [SKY], `${name}, ${w} wide: nothing but the sky where the words are`);
      }
    }
    // with room for them, a sun and clouds; and on the morning's hills a cottage with a red roof
    const open = draw('sky', 420, 160, { day: true, quiet: [], words: [] });
    assert.ok(colours(open).has('#ffd84d'), 'a sun');
    assert.ok(open.filter((r) => r.c === '#ffffff').length >= 8, 'clouds');
    // beside a member's box, with little sky left, on a laptop and on a phone: some still, none a sliver at the edge, none on another
    for (const [w, h, words, framed] of [[320, 174, [[3, -3, 167, 30]], [[5, 15, 163, 113], [164, -2, 83, 66], [232, -2, 83, 66], [164, 49, 83, 70], [232, 49, 83, 70]]], [98, 195, [[-5, -5, 107, 26]], [[-4, 6, 105, 61], [-4, 54, 60, 54], [41, 54, 60, 54], [-4, 92, 60, 55], [41, 92, 60, 55]]]]) {
      const feet = draw('hero', w, h, { day: true, still: true, quiet: [...words, ...framed], words }).filter((r) => r.c === '#ffffff' && r.h === 3).filter((r, i) => i % 3 === 0);   // the foot of each, drawn first
      assert.ok(feet.length, `a cloud at ${w}`);
      for (const [i, one] of feet.entries()) {
        assert.ok(Math.min(w, one.x + one.w) - Math.max(0, one.x) >= one.w / 2, 'half of it at least');
        assert.ok(feet.slice(i + 1).every((two) => one.x + one.w < two.x || two.x + two.w < one.x || Math.abs(one.y - two.y) >= 6), 'clear of the rest');
      }
    }
    assert.ok(colours(draw('hero', 420, 234, { day: true })).has('#c4543c'), 'a cottage with a red roof');
    // without `day`, the night as it was: the hero's dawn and dark hills, and the cinema's stars round a reel
    assert.ok(colours(draw('hero', 420, 234, {})).has('#0b1220') && colours(draw('hero', 420, 234, {})).has('#25385f'));
    assert.ok(!colours(draw('hero', 420, 234, {})).has(SKY));
    for (const t of [0, 3, 6.5]) {
      const sky = fakeContext(), cinema = fakeContext();
      SCENES.sky(createKit(sky), 300, 200, t, { quiet });
      SCENES.cinema(createKit(cinema), 300, 200, t, { quiet });
      assert.deepEqual(sky.rects, cinema.rects, 'the sky round a reel on Dark paper is the cinema\'s night');
    }
  });

  it('has Reelie look towards the pointer, and straight ahead when it is close', () => {
    assert.deepEqual(lookAt(50, 50, 200, 50), [1, 0]);
    assert.deepEqual(lookAt(50, 50, 0, 0), [-1, -1]);
    assert.deepEqual(lookAt(50, 50, 55, 300), [0, 1]);
    assert.deepEqual(lookAt(50, 50, 52, 47), [0, 0]);
    // its eyes are drawn over where the pointer is, and left alone when pictures are held still
    const eyes = (options) => {
      const g = fakeContext();
      const { reelie: [x, y] } = SCENES.hero(createKit(g), 360, 234, 30, { paper: '#faf3e1', ...options });
      return g.rects.filter((r) => r.w === 1 && r.h === 2 && r.c === '#1a1a1a' && r.y >= y && r.y < y + REELIE.h).map((r) => r.x - x).sort((a, b) => a - b);
    };
    assert.deepEqual(eyes({ pointer: [300, 200] }), [11, 17], 'both eyes one pixel to the right');
    assert.deepEqual(eyes({ pointer: [0, 200] }), [9, 15], 'and to the left');
    assert.deepEqual(eyes({ pointer: [300, 200], still: true }), []);
  });

  it('has Reelie stand clear of the key in the window\'s corner on a computer, awake at the top and asleep at the foot', () => {
    // 23 Dec 2026: it stood behind Suggest a change, 212 of the page's pixels wide, four to one of these
    for (const [name, wide] of [['hero', [250, 341, 360, 477, 640]], ['footer', [250, 341, 360, 477, 640]]]) {
      for (const w of wide) assert.ok(SCENES[name](createKit(fakeContext()), w, 234, 30, { paper: '#faf3e1' }).reelie[0] * 4 >= 212 + 16, `${name} at ${w * 4}`);
      assert.equal(SCENES[name](createKit(fakeContext()), 98, 234, 30, { paper: '#faf3e1' }).reelie[0], 12, 'on a phone, where it always stood');
    }
  });

  it('has Reelie hop when it is pressed, and say something new each time', () => {
    assert.equal(hopHeight(-1), 0);
    assert.equal(hopHeight(0), 0);
    assert.ok(hopHeight(0.25) >= 6, 'up');
    assert.equal(hopHeight(0.5), 0, 'and down again in half a second');
    const pressed = (options) => {
      const g = fakeContext();
      const spot = SCENES.hero(createKit(g), 360, 234, 30, { paper: '#faf3e1', ...options });
      return { said: g.texts.map((text) => text.str).filter((str) => SAYINGS.includes(str)), spot };
    };
    assert.deepEqual(pressed({}).said, []);
    assert.deepEqual(pressed({ poked: 0.3, pokes: 1 }).said, [SAYINGS[1]]);
    assert.deepEqual(pressed({ poked: 0.3, pokes: 2 }).said, [SAYINGS[2]]);
    assert.deepEqual(pressed({ poked: 0.3, pokes: SAYINGS.length }).said, [SAYINGS[0]], 'round again');
    assert.deepEqual(pressed({ poked: 10, pokes: 1 }).said, [], 'not for long');
    assert.deepEqual(pressed({ poked: 0.3, pokes: 1, still: true }).said, [], 'and not when pictures are held still');
    assert.ok(SAYINGS.every((words) => words.length <= 12), 'each short enough to fit beside it on a phone');
    const [x, y, w, h] = pressed({}).spot.reelie;
    assert.deepEqual([w, h], [REELIE.w, REELIE.h]);
    assert.ok(x >= 0 && x + w <= 360 && y >= 0 && y + h <= 234, 'the page is told where Reelie stands');
  });

  it('wakes sleeping Reelie for a moment when it is pressed', () => {
    const footer = (options) => {
      const g = fakeContext();
      SCENES.footer(createKit(g), 200, 120, 3, options);
      return g.texts.map((text) => text.str);
    };
    assert.ok(footer({}).includes('z'), 'asleep');
    assert.deepEqual(footer({ poked: 0.5 }), ['Mmm?'], 'woken: no Zs');
    assert.deepEqual(footer({ poked: 3 }), ['Night night.']);
    assert.ok(footer({ poked: 5 }).includes('z') && !footer({ poked: 5 }).includes('Night night.'), 'asleep again');
    assert.ok(footer({ poked: 0.5, still: true }).includes('z'), 'left to sleep when pictures are held still');
  });

  it('keeps the moon in the foot of the page clear of the footer\'s rule, a pixel of night between them', () => {
    // its foot sat on the rule (both 48 screen pixels down), so the line ran through the moon
    const g = fakeContext(), w = 200, cx = w - 16;
    SCENES.footer(createKit(g), w, 120, 3);
    const moon = g.rects.filter((r) => r.c.toLowerCase() === '#fdf6e3' && r.x >= cx - 5 && r.x <= cx + 5 && r.y < 20);
    const foot = Math.max(...moon.map((r) => r.y + r.h)) * 4;   // in screen pixels, at four to one of these
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const rule = Number(/\n\.foot \{ padding-block: ([\d.]+)rem /.exec(css)[1]) * 16;
    assert.ok(moon.length > 20, 'the moon is drawn there');
    assert.equal(rule - foot, 4, 'four screen pixels under it, at the smallest letters');
  });

  it('lets sleeping Reelie\'s Zs drift up only as far as the words in the footer', () => {
    const zs = (quiet) => {
      const found = [];
      for (let t = 0; t < 8; t += 0.25) {
        const g = fakeContext();
        SCENES.footer(createKit(g), 100, 120, t, { quiet });
        found.push(...g.texts.filter((text) => text.str === 'z'));
      }
      return found;
    };
    const free = zs([]);
    assert.ok(free.length > 20 && Math.min(...free.map((z) => z.y)) < 70, 'they rise well above Reelie when nothing is in the way');
    const words = [0, 0, 100, 80];   // the footer's words reach down to row 80
    assert.ok(zs([words]).length > 0, 'the low ones are still drawn');
    assert.ok(zs([words]).every((z) => z.y >= 80), 'and none over the words');
  });

  it('sends its shooting stars behind the words and clear of the film, never across them', () => {
    // a shooting star's trail is the only thing in these skies drawn two pixels wide and one deep
    const trails = (name, quiet) => {
      const found = [];
      for (let t = 0; t < 60; t += 0.125) {
        const g = fakeContext();
        SCENES[name](createKit(g), 200, 120, t, { quiet });
        found.push(...g.rects.filter((r) => r.w === 2 && r.h === 1));
      }
      return found;
    };
    for (const name of ['hero', 'cinema']) {
      const free = trails(name, []);
      assert.ok(free.length > 10, `${name} has shooting stars`);
      assert.ok(free.every((r) => Number.isInteger(r.x) && Number.isInteger(r.y)), `${name}: on whole pixels, so they stay crisp`);
      const words = [40, 0, 120, 60];
      assert.ok(free.some((r) => r.x + 2 > 40 && r.x < 160 && r.y < 60), `${name}: some would cross the words`);
      assert.ok(!trails(name, [words]).some((r) => r.x + 2 > 40 && r.x < 160 && r.y < 60), `${name}: none does`);
    }
    assert.ok(trails('cinema', []).every((r) => r.y > 9 && r.y < 120 - 10), 'none in among the holes of the film');
  });

  it('has its icons and manifest drawn from the sprites as they are now (npm run site-art)', () => {
    for (const [name, text] of Object.entries(textArt())) {
      assert.equal(readFileSync(root(`site/art/${name}`), 'utf8'), text, `site/art/${name} is out of date: run npm run site-art`);
    }
  });
});

describe('a page for each example reel', () => {
  const title = (name) => JSON.parse(readFileSync(root(`reels/${name}/reel.json`), 'utf8')).title;

  it('shows the six examples on the home page, each named by its reel and opening it over the page', () => {
    assert.equal(EXAMPLES.length, 6);
    for (const { name, scene, kind } of EXAMPLES) {
      const poster = new RegExp(`<button class="poster" type="button" data-reel="${name}" data-kicker="Now showing" aria-label="([^"]*)">\\s*<canvas class="shot" data-reel="${name}" data-scene="${scene}" data-hover [^>]*></canvas>\\s*<span class="poster-title">([^<]*)</span>\\s*<span class="poster-meta"><span class="poster-kind">${kind}</span>`);
      const [, called, words] = poster.exec(html.home) ?? [];
      assert.equal(words, title(name).replace(/&/g, '&amp;'), name);
      assert.equal(called, posterName(title(name), kind, 'About a minute').replace(/&/g, '&amp;'), `${name}: its lines with their stops, to a screen reader`);
      assert.ok(scene <= JSON.parse(readFileSync(root(`reels/${name}/reel.json`), 'utf8')).scenes.length, `${name} has a scene ${scene}`);
    }
  });

  it('tells the example watched first as a story: somewhere, with somebody in it, and something that happens as it is said', () => {
    // it was made before there was a stage: a word at a time on a dark screen, with a scene of empty cards, and eight made-up
    // readers of eight would rather have watched the story (24 Dec 2026)
    const { scenes } = JSON.parse(readFileSync(root(`reels/${FIRST_EXAMPLE}/reel.json`), 'utf8'));
    const { clips } = JSON.parse(readFileSync(root(`reels/${FIRST_EXAMPLE}/audio/manifest.json`), 'utf8'));
    for (const { title: scene, say, picture } of scenes) {
      assert.equal(picture.type, 'stage', scene);
      assert.ok(picture.things.some((thing) => thing.label === 'You' || thing.label === 'You, retired'), `${scene}: whose letter it is, is in it`);
      assert.ok(picture.moves.length >= 2, `${scene}: things happen`);
      const { seconds } = clips.find((clip) => clip.text === say);
      // held still, what a thing was stands beside what it became: a crystal ball changed only for its label stood there twice
      for (const move of picture.moves.filter(({ do: what }) => what === 'change')) assert.notEqual(move.what, picture.things.find(({ id }) => id === move.who).is, `${scene}: ${move.who} becomes something else`);
      for (const move of picture.moves) assert.ok(say.includes(move.cue) && move.at >= 0 && move.at < seconds, `${scene}: "${move.cue}" is said, at ${move.at} of ${seconds}`);
    }
    assert.ok(new Set(scenes.map(({ picture }) => picture.place)).size >= 4, 'and it goes places');
  });

  it('tells no example in words on a dark screen: somewhere, with things that happen as they are said', () => {
    // all six were made before there was a stage: lists and cards that stood empty for two seconds and more, and eight made-up
    // readers of eight would rather have watched each told as a story (24 Dec 2026)
    for (const { name } of EXAMPLES) {
      const { scenes } = JSON.parse(readFileSync(root(`reels/${name}/reel.json`), 'utf8'));
      const { clips } = JSON.parse(readFileSync(root(`reels/${name}/audio/manifest.json`), 'utf8'));
      for (const { title: scene, say, picture } of scenes) {
        assert.ok(['stage', 'sprite', 'title'].includes(picture.type), `${name}, ${scene}: ${picture.type}`);
        const { seconds } = clips.find((clip) => clip.text === say);
        // held still, what a thing was stands beside what it became: a crystal ball changed only for its label stood there twice
        for (const move of (picture.moves ?? []).filter(({ do: what }) => what === 'change')) assert.notEqual(move.what, picture.things.find(({ id }) => id === move.who).is, `${name}, ${scene}: ${move.who} becomes something else`);
        for (const move of picture.moves ?? []) assert.ok(say.includes(move.cue) && move.at >= 0 && move.at < seconds, `${name}, ${scene}: "${move.cue}" is said, at ${move.at} of ${seconds}`);
      }
      assert.ok(scenes.filter(({ picture }) => picture.type === 'stage' && picture.moves.length >= 2).length >= 1, `${name}: things happen in it`);
    }
    // and the one watched first has whoever is watching in every scene, and goes places
    const { scenes } = JSON.parse(readFileSync(root(`reels/${FIRST_EXAMPLE}/reel.json`), 'utf8'));
    for (const { title: scene, picture } of scenes) assert.ok(picture.things.some(({ label }) => /^You\b(?!r)/.test(label)), `${scene}: whose letter it is, is in it`);
    assert.ok(new Set(scenes.map(({ picture }) => picture.place)).size >= 4);
  });

  it('gives the reel that explains Pixel Reel, and every example, a page of its own', () => {
    const hard = ['electric-wire', 'time-slows-down', 'the-big-bang', 'how-chatgpt-talks', 'dark-matter', 'butterfly-tornado', 'bigger-infinities', 'what-bitcoin-is'];
    assert.deepEqual(WATCH, ['pixel-reel', ...EXAMPLES.map((example) => example.name), ...hard, 'dracula-letter'], 'and the letter beside the box, which is no poster');
    for (const name of hard.filter((one) => one !== SPARE_EXAMPLE)) assert.ok(!html.home.includes(`data-reel="${name}"`), `${name} is on the other reels' pages, not the home page`);
    assert.ok(watchPage('pixel-reel', 'https://reels.example').includes('<meta property="og:description" content="What is Pixel Reel? A short cartoon with'), 'a question ends its own sentence');
    assert.equal(reelPictureAlt('Tea'), 'Tea: a pixel reel. Press Play.');
    assert.deepEqual([null, 40, 62, 118].map((seconds) => /^Press to watch(.*)\. Free, and no need to sign in\.$/.exec(linkSaysOf(seconds))[1]), ['', ': under a minute', ': about a minute', ': about 2 minutes']);
    assert.equal(reelPictureAlt('Why do cats purr?'), 'Why do cats purr? A pixel reel. Press Play.');
    const shown = new Set();
    for (const name of WATCH) {
      const page = watchPage(name, 'https://reels.example');
      for (const scene of JSON.parse(readFileSync(root(`reels/${name}/reel.json`), 'utf8')).scenes) assert.doesNotMatch(scene.title, /^Scene \d+$/, `${name}: each scene has a name of its own under its picture`);
      assert.ok(page.includes(`<title>${watchTitle(name)}</title>`), name);
      assert.ok(page.includes(`<h1 class="sr-only" id="watch-title">${title(name)}</h1>`), name);
      assert.ok(page.includes(`<div class="reel big-shown" data-reel="${name}">`), `${name}: its player is on the page`);
      assert.ok(page.includes(`<link rel="canonical" href="https://reels.example/watch/${name}">`), name);
      assert.ok(page.includes(`<meta property="og:image" content="https://reels.example/watch/${name}/card.png">`), `${name}: a message shows its own picture`);
      assert.ok(page.includes(`<link rel="preload" as="fetch" crossorigin href="/reels/${name}/reel.json">`), `${name}: its reel is asked for early`);
      assert.ok(page.includes(`data-send="${title(name)}" data-says="#watch-sent"`), `${name}: it can be sent on`);
      assert.doesNotMatch(page, /[?!]\. A pixel reel|[?!]: a pixel reel/, `${name}: a question for a title is not followed by a full stop or a colon`);
      assert.doesNotMatch(page, /\{\{/, `${name}: every name is filled in`);
      assert.ok(page.includes('<meta property="og:type" content="website">') && !page.includes('og:video'), `${name}: no video for a link's preview, as an example has no MP4`);
      // the others, as links to their own pages, and never itself
      const links = [...page.matchAll(/<a class="poster" href="\/watch\/([a-z-]+)" aria-label="[^"]+">/g)].map((found) => found[1]);
      assert.deepEqual([links.length, new Set(links).size], [6, 6], `${name}: whole rows of three, and of two on a phone: eight left a hole at the end of the last`);
      assert.ok(!links.includes(name) && !links.includes('dracula-letter'), name);
      assert.equal(links[0], name === 'pixel-reel' ? EXAMPLES[0].name : 'pixel-reel', `${name}: the reel that explains Pixel Reel comes first`);
      for (const other of links) shown.add(other);
    }
    assert.deepEqual([...shown].sort(), WATCH.filter((name) => name !== 'dracula-letter').sort(), 'every one of them is on the pages of some others, however many there are');
  });

  it('tells the player over the page which reels have a page to send, and search engines where they are', () => {
    assert.ok(html.home.includes(`<dialog class="theatre" id="theatre" aria-labelledby="theatre-title" data-pages="${WATCH.join(' ')}">`));
    assert.match(html.home, /<button class="btn btn-paper" type="button" id="theatre-send" hidden>Copy link<\/button>/);
    assert.match(html.home, /<p class="theatre-sent" id="theatre-sent" role="status"><\/p>/, 'what it did, said beside it (11 December 2026: it said so only on the button, for four seconds)');
    for (const name of WATCH) assert.ok(sitemapXml('https://reels.example').includes(`<loc>https://reels.example/watch/${name}</loc>`), name);
  });
});

describe('when a reel ends', () => {
  // the player takes what follows it on the page: a .reel-end over the last picture, or a .reel-turn under it (24 Dec 2026)
  const offer = (page) => /<\/noscript>\s*<\/div>\s*(?:<!--[^>]*-->\s*)?<div class="reel-(?:end|turn)"[^>]* hidden>([\s\S]*?)\n {4,6}<\/div>/.exec(page)?.[1];

  it('offers something to do next, straight after the player, out of sight until then', () => {
    for (const [name, wants] of [['home', /<a class="btn btn-gold" href="\/#make">Now make your own<\/a>/], ['reel', /<button class="btn btn-gold" type="button" data-send-it data-send="Tea">Send it<\/button>/]]) {
      assert.match(offer(html[name]) ?? '', wants, name);
      assert.match(offer(html[name]), /<button[^>]* type="button" data-again>(?:Play again|Again)<\/button>/, name);
    }
  });

  it('offers the next reel round on an example\'s page, and never the same one', () => {
    const title = (name) => JSON.parse(readFileSync(root(`reels/${name}/reel.json`), 'utf8')).title;
    WATCH.forEach((name, i) => {
      const next = WATCH[(i + 1) % WATCH.length];
      assert.notEqual(next, name);
      assert.ok((offer(watchPage(name, 'https://reels.example')) ?? '').includes(`<a class="btn btn-gold" href="/watch/${next}">Next: ${title(next)}</a>`), `${name} leads on to ${next}`);
    });
  });

  it('brings what is under the last picture onto the screen as it ends, where the picture has room to go up with it', () => {
    // at 320 x 568 the pop-up player's Again and Make your own now came up 117 pixels under the foot of the screen (24 Dec 2026)
    const had = ['innerHeight', 'document', 'matchMedia'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]), moved = [];
    const box = (top, bottom) => ({ getBoundingClientRect: () => ({ top, bottom }) });
    const ends = (picture, foot, { bar = null, over = true, locked = false, turn = true } = {}) => {
      moved.length = 0;
      Object.assign(globalThis, { innerHeight: 568, matchMedia: () => ({ matches: false }), document: { documentElement: { dataset: { motion: 'off' } }, querySelector: () => (bar === null ? null : box(0, bar)) } });
      ReelPlayer.prototype.showTurn.call({ locked, canvas: box(picture, picture + 140), root: { closest: () => over }, turn: turn ? { ...box(foot - 122, foot), scrollIntoView: (how) => moved.push(how) } : undefined });
      return moved.length;
    };
    try {
      assert.equal(ends(179, 685), 1);
      assert.deepEqual(moved, [{ block: 'nearest', behavior: 'auto' }], 'no further than it must, and at once for whoever holds movement still');
      assert.equal(ends(100, 685), 0, 'the picture would go off the top');
      assert.equal(ends(179, 560), 0, 'on the screen already');
      assert.equal(ends(-400, 60), 0, 'read on past the reel, the page stays where it is');
      assert.equal(ends(179, 685, { over: null, bar: 76 }), 0, 'nor under the bar on a page');
      assert.equal(ends(230, 685, { over: null, bar: 76 }), 1);
      assert.equal(ends(179, 685, { locked: true }), 0, 'nor while a line is being typed in');
      assert.equal(ends(179, 685, { turn: false }), 0);
    } finally {
      for (const [name, was] of had) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
    }
    assert.match(readFileSync(root('site/js/player.js'), 'utf8'), /\n {6}this\.tell\('reelend'\);\n {6}this\.showTurn\(\);\n/);
  });

  it('covers nobody in the last picture of the site\'s own reels: what is next is under it, beside the last words said', () => {
    // Count Dracula's letter ended with him tucked up in his coffin, and Play again and Make your own now lay on top of him (24 Dec 2026)
    for (const page of [html.home, watchPage('dracula-letter', 'https://reels.example')]) assert.doesNotMatch(page, /class="reel-end"/);
    const player = readFileSync(root('site/js/player.js'), 'utf8'), css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(player, /\n {4}if \(root\.nextElementSibling\?\.matches\('\.reel-turn'\)\) this\.takeTurn\(root\.nextElementSibling\);/);
    assert.match(player, /const big = this\.intro \|\| \(state\.ended && !this\.end && !this\.turn\);/, 'no Play again over it');
    assert.match(player, /const ended = state\.ended && !this\.turn \? /, 'the last words stay with the last picture');
    assert.match(css, /\n\.theatre-in:has\(\.reel\.has-turn\.end-shown\) > \.theatre-foot > \.btn-gold:not\(:focus\) \{ visibility: hidden; \}/, 'one way to one\'s own at a time');
    assert.match(css, /\n\.reel\.has-turn\.end-shown > \.reel-keys, \.reel\.has-turn\.end-shown > \.reel-keys \* \{ visibility: hidden !important; \}/, 'the keys keep their room, so nothing moves as the reel ends, and none of them shows through');
  });
});

describe('making a reel starts on the home page', () => {
  it('is in the bar across the top and at the foot of every page', () => {
    for (const name of pages) {
      const page = html[name].replaceAll(' aria-current="page"', '');   // on the home page itself, each is marked as where someone is
      assert.match(page, /<a class="btn btn-gold top-make" href="\/#make">/, `${name}: across the top`);
      assert.match(page, /<nav class="foot-nav"[^>]*>[\s\S]*?<a href="\/#make">Make a reel<\/a>/, `${name}: and at the foot, in the same words`);
      assert.doesNotMatch(html[name], /href="\/make"/, `${name}: nothing still points at the page it had of its own until 11 December 2026`);
    }
  });

  it('is the box, alone at the top of the home page under its words, as in a chat', () => {
    // the site flow report's Direction A, chosen on 11 December 2026: the box is the first screen
    assert.match(html.home, /<section class="hero sky" aria-labelledby="hero-title">\s*<canvas class="scene" data-scene="hero" aria-hidden="true"><\/canvas>\s*<div class="wrap hero-in" id="make" data-here="off" data-mic="off">\s*<div class="hero-words" data-quiet>\s*<h1 id="hero-title">Ask anything\. <span>Watch the answer\.<\/span><\/h1>\s*<p class="hero-lead">Pixel Reel turns anything wordy into <mark>a short cartoon<\/mark>, read to you in a warm voice\.<\/p>\s*<\/div>\s*<aside class="mynotes" id="mynotes" aria-labelledby="mynotes-title" data-first hidden>/, 'hidden until the script wakes it');
    assert.match(html.home, /<textarea class="mynotes-box" id="mynotes-box" rows="1" autocomplete="off" maxlength="60000"/, 'one line, with room for a pasted transcript');
    assert.match(html.home, /<input id="mynotes-files" type="file" accept="application\/pdf,image\/\*,application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document,\.docx" multiple hidden>/);
    assert.equal((html.home.match(/<aside class="mynotes"/g) ?? []).length, 1, 'one box on the page');
    // the old form and the page of its own have gone
    assert.doesNotMatch(html.home, /id="maker"|id="maker-what"|data-suggest/);
    assert.equal(SITE_PAGES['/make'], undefined);
    assert.match(html.home, /<p class="make-elsewhere" id="make-elsewhere"><a class="btn btn-gold btn-big" href="\/claude">Add Pixel Reel to Claude<\/a><\/p>/, 'and where reels are not made here, the way to Claude in its place');
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\n#make\[data-here="on"\] \.make-elsewhere \{ display: none; \}/, 'which the stylesheet shows from the start, as the page says, so it never pushes the page down late');
  });

  it('has under the box one reel to watch first for someone new, and none of their own for someone coming back', () => {
    // their newest four stood there, by name and picture, and the newest over the box and in it: whoever opened Pixel Reel next on the
    // family's tablet read there what a child had asked about their own trouble (24 Dec 2026). The bar has Your reels, and that is all
    for (const [at, page] of Object.entries({ signedOut: html.home, theDoorOn: sitePage('home', 'https://reels.example', { door: { sitekey: 'k', signUp: true, ways: [], plan: { most: 3, period: 'month' } }, values: { here: 'on' } }) })) {
      assert.doesNotMatch(page, /mine-here|next-reel|next-poster|make-newest|mynotes-more-name|newest reel/i, at);
      assert.match(page, /<a class="top-yours" href="\/yours">Your reels<\/a>/, at);
    }
    assert.match(html.home, /<section class="section home-first" id="first" aria-labelledby="first-title">[\s\S]*?<h2 id="first-title">Watch one first\.<\/h2>[\s\S]*?<div class="reel big-shown" data-reel="pension-letter">/);
    assert.ok(html.home.indexOf('id="first"') > html.home.indexOf('id="make"') && html.home.indexOf('id="examples"') > html.home.indexOf('id="first"'), 'the box, then the first, then the examples');
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n:root:is\(\[data-mine\], \[data-account="in"\]\) \.home-first \{ display: none; \}/, 'boot.js says which before the page is drawn; nor is one offered to whoever has signed in');
    assert.match(css, /\n\.examples-new \{ display: none; \}\n:root\[data-mine\] \.examples-new \{ display: inline; \}\n:root\[data-mine\] \.examples-more \{ display: none; \}/);
    assert.match(html.home, /<h2 id="examples-title"><span class="examples-more">More to watch<\/span><span class="examples-new">Something new to watch<\/span><\/h2>/);
    // whole, in OpenDyslexic at the biggest letters on a 320 phone, where "Something" was cut in two (scripts/site-fit.js)
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\n#examples-title \{ font-size: min\(clamp\(2\.1rem, 3\.4vw \+ 1rem, 3\.75rem\), 10vw\); \}/);
    // the first is not among the rest for someone new, who has just been offered it
    assert.match(html.home, /<li class="poster-first">\s*<button class="poster" type="button" data-reel="pension-letter"/);
    assert.equal((html.home.match(/class="poster-first"/g) ?? []).length, 1);
    // and one of the hard questions has its place for them, or the last of the posters stood alone beside a hole (24 Dec 2026)
    assert.match(css, /\n:root:not\(\[data-mine\]\) \.posters > \.poster-first, :root\[data-mine\] \.posters > \.poster-spare \{ display: none; \}/);
    const shown = [...html.home.matchAll(/<li(?: class="(poster-[a-z]+)")?>\s*<button class="poster" type="button" data-reel="([a-z-]+)"/g)].map(([, only, name]) => [name, only]);
    assert.deepEqual(shown.filter(([, only]) => only), [[FIRST_EXAMPLE, 'poster-first'], [SPARE_EXAMPLE, 'poster-spare']]);
    for (const not of ['poster-first', 'poster-spare']) assert.equal(shown.filter(([, only]) => only !== not).length % 6, 0, 'whole rows of two and of three');
    assert.doesNotMatch(watchPage('gas-meter', 'https://reels.example'), /poster-first/, 'only on the home page');
  });

  it('starts nothing that plays unasked: the reel to watch first waits for Play', () => {
    const first = /<section class="section home-first"[\s\S]*?<\/section>/.exec(html.home)[0];
    assert.match(first, /<button class="reel-big" type="button">/, 'its big Play, as on every player');
    assert.doesNotMatch(first, /autoplay|data-autoplay/);
  });

  it('draws one frame round the player and My notes, with one line between them', () => {
    // each had a frame of its own, the second drawn over the first's edge: a dark line ran through the cream where they met
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const ring = 'box-shadow: 0 0 0 var\\(--u\\) var\\(--frame\\), 0 0 0 calc\\(var\\(--u\\) \\* 2\\) var\\(--deep\\), calc\\(var\\(--u\\) \\* 4\\) calc\\(var\\(--u\\) \\* 4\\) 0 0 var\\(--cast\\);';   // the sky's shadow (.sky)
    assert.match(css, new RegExp(`\\n\\.watch-pair:has\\(> \\.mynotes:not\\(\\[hidden\\]\\)\\) \\{ margin: [^;]+;\\s+${ring} \\}`), 'the frame a player has alone, round both');
    assert.match(css, /\n\.watch-pair:has\(> \.mynotes:not\(\[hidden\]\)\) > \.reel \{ margin: 0; box-shadow: none; \}/, 'and none of its own');
    assert.doesNotMatch(/\n\.mynotes \{[^}]*\}/.exec(css)[0], /box-shadow|margin/, 'nor the notes');
    // the line: under the player on a phone, beside it where there is room
    assert.match(css, /\n\.watch-pair > \.mynotes \{ border-top: var\(--u\) solid var\(--frame\); \}\n/);
    assert.match(css, /@media \(min-width: 62rem\) \{[^@]*\n {2}\.watch-pair > \.mynotes \{ contain: size; overflow-y: auto; border: 0; border-left: var\(--u\) solid var\(--frame\); \}/,
      'as tall as the player, what it holds past its foot scrolling within it, never out through the frame (odd-data hunt F8)');
    assert.doesNotMatch(css, /\.mynotes:first-child/, 'nothing puts the box before a player any more: the home page has it alone');
    // the player as wide as it is alone: its column is the room less 23rem and the 2 of the frame at its left
    assert.match(css, /grid-template-columns: minmax\(0, 1fr\) calc\(23rem - var\(--u\) \* 4\); align-items: stretch;/);
    // printed, the player and the notes are not there, and nor is their frame
    assert.match(css, /@media print \{[^@]*\n {2}\.watch-pair \{ display: none !important; \}/);
  });

  it('puts Send it under the player, and the box under it, where the box is not beside the player', () => {
    // under the box, the big gold Send it sat straight under its gold Make it: "Which one sends my question?" (the usability
    // test of 12 Dec 2026, Jo, on a phone). Each gold has its own place: the reel's under the reel, the box's in the box. And
    // for whoever made it: under the box, its Send it was 1066 pixels down a 844-pixel phone (flow round 1216c, Dev)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const narrow = /\n@media screen and \(max-width: 61\.99rem\) \{\n([\s\S]*?)\n\}\n/.exec(css)?.[1];
    assert.ok(narrow, 'only where the box goes under the player: beside it, Send it is under the player already');
    assert.match(narrow, /^ {2}\.watch-in:has\(> \.watch-pair > \.mynotes:not\(\[hidden\]\)\) \{ display: grid; grid-template-columns: minmax\(0, 1fr\);/m, 'for whoever made it and whoever was sent it alike');
    assert.doesNotMatch(narrow, /data-made/, 'whoever is looking');
    assert.match(narrow, /\.watch-pair:has\(> \.mynotes:not\(\[hidden\]\)\) \{ display: contents; \}/, 'the one frame round both goes');
    assert.match(narrow, /> \.reel \{ margin: calc\(var\(--u\) \* 2\) var\(--shade\) 0 calc\(var\(--u\) \* 2\);\s+box-shadow: 0 0 0 var\(--u\) var\(--frame\)/, 'the player has its own');
    assert.match(narrow, /\.watch-pair > \.mynotes \{ order: 1; [^}]*border-top: 0;\s+box-shadow: 0 0 0 var\(--u\) var\(--frame\)/, 'and so does the box, after what is under the reel');
    assert.match(css, /\n@media screen and \(max-width: 39\.99rem\) \{ \.watch-in:has\(> \.watch-pair > \.mynotes:not\(\[hidden\]\)\) \{ --shade: calc\(var\(--u\) \* 3\); \} \}/, 'a phone\'s shadow, as a player alone has there');
    const page = readFileSync(root('site/pages/reel.html'), 'utf8');
    assert.ok(page.indexOf('class="watch-pair"') < page.indexOf('class="watch-foot"'), 'under the player and the box in the page itself, where the box is beside the player');
  });

  it('offers whoever was sent a reel one of their own at its end, and whoever made it to send it on or make another', () => {
    // sent a reel, Jo was offered at its end only to send it on, as the gold button under it did too (round 57); whoever made
    // it is offered first to send it, then another, as the site flow report's Direction A has it (12 Dec 2026)
    const html = readFileSync(root('site/pages/reel.html'), 'utf8'), watch = readFileSync(root('site/js/watch.js'), 'utf8');
    const end = /<div class="reel-end" hidden>([\s\S]*?)\n {6}<\/div>/.exec(html)[1];
    assert.match(end, /<div class="reel-end-do">\s*(?:<!--[\s\S]*?-->\s*)?<button class="btn btn-gold" type="button" data-send-it data-send="\{\{reeltitle\}\}">\{\{sendsays\}\}<\/button>\s*<a class="btn btn-paper" href="\/#make" data-another>Make another<\/a>\s*(?:<!--[\s\S]*?-->\s*)?<button class="btn btn-paper btn-two" type="button" data-cast-watch hidden>[\s\S]*?<\/button>\s*(?:<!--[\s\S]*?-->\s*)?<a class="btn btn-gold" href="\{\{ownhref\}\}" data-own>\{\{ownnow\}\}<\/a>\s*<\/div>/, 'side by side, the first gold');
    assert.match(end, /<\/div>\s*<p class="reel-end-says" id="watch-next-says" role="status" hidden>[^<]*<\/p>\s*<button class="btn btn-paper" type="button" data-again>Play again<\/button>$/, 'Play again under them, and under what is free, said with the questions to tap (test/next.test.js): Send it says what it did in its panel (sendit.js)');
    assert.match(watch, /const maker = Boolean\(madeHere\(mine, id\)\);\n {2}if \(maker\) document\.getElementById\('own'\)\?\.setAttribute\('hidden', ''\);\n {2}for \(const offer of holder\.querySelectorAll\(maker \? '\.reel-end \[data-own\]' : '\.reel-end :is\(\[data-send\], \[data-another\], \[data-cast-watch\], #cast\)'\)\) offer\.remove\(\);/, 'one or the other, never both');
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.reel-end-do \{ display: flex; flex-wrap: wrap; justify-content: center; gap: 0 0\.75rem; \}/);
  });

  it('has no Send it of its own at a reel\'s end on a phone where the one under the reel is on the screen as it ends', () => {
    // two golds saying Send it at once at the end, on a phone, was a picky judge's one thing there (flow round 1216d, Dev);
    // with bigger letters the one under the reel is a screen down there, and filling the screen it is not seen
    const phone = { width: 320, height: 700 };
    assert.equal(sendInSight({ top: 604, bottom: 660 }, phone), true, 'on the screen: the end leaves it to that one');
    assert.equal(sendInSight({ top: 621, bottom: 677 }, { width: 375, height: 667 }), true, 'its words whole on the screen, its foot under it, as a page goes on');
    assert.equal(sendInSight({ top: 612, bottom: 668 }, { width: 360, height: 640 }), false, 'its words cut by the screen\'s foot: the end keeps its own');
    assert.equal(sendInSight({ top: 700, bottom: 756 }, phone), false, 'all of it under the foot');
    assert.equal(sendInSight({ top: 852, bottom: 908 }, phone), false, 'the biggest letters');
    assert.equal(sendInSight({ top: -60, bottom: -4 }, phone), false, 'scrolled past');
    assert.equal(sendInSight({ top: 162, bottom: 218 }, { ...phone, full: true }), false, 'filling the screen, which covers it');
    assert.equal(sendInSight({ top: 610, bottom: 666 }, { width: 1280, height: 800 }), false, 'a computer, as before');
    assert.equal(sendInSight({ top: 300, bottom: 356 }, { width: 844, height: 390 }), false, 'a phone on its side');
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(watch, /root\.classList\.toggle\('send-under', sendInSight\(footSend\.getBoundingClientRect\(\), \{ width: innerWidth, height: innerHeight, full: root\.classList\.contains\('is-full'\) \|\| footSend\.hidden \}\)\);\n\s+player\.markEndOver\(\);/, 'the end measured again');
    assert.match(watch, /root\.addEventListener\('reelend', placeSend\);/, 'as the end comes, before it is drawn');
    assert.match(watch, /if \(root\.classList\.contains\('is-full'\) === full\) return;\n\s+full = !full;\n\s+placeSend\(\);/, 'and on leaving a full screen');
    // by a class, not hidden: what shows Send it while the reel is made sets every one's hidden, and would undo it
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\n\.reel\.send-under \.reel-end \[data-send-it\] \{ display: none; \}\n/);
    assert.match(watch, /for \(const send of sends\) send\.hidden = soon \|\| /);
  });

  it('has the home page\'s box offer to ask more about a reel just watched, ticked under it', () => {
    // flow round of 16 Dec 2026: back on the home page straight after a reel, a question about it made a new reel that knew
    // nothing of the one before. Out of sight until notes.js finds such a reel (moreAbout); beside a
    // reel the box asks more already
    const home = notesHtml(true, { shown: true });
    assert.match(home, /<h2 class="mynotes-title" id="mynotes-title">Make a reel<\/h2>\n {2}<form/, 'the heading as it was');
    assert.match(home, /<\/form>\n {2}<div class="urgent" id="mynotes-urgent" role="alert" hidden><\/div>\n {2}<label class="mynotes-more" id="mynotes-more" hidden><input type="checkbox" id="mynotes-more-on"><span class="mynotes-more-box" aria-hidden="true"><\/span><span>Ask more about your last reel<\/span><\/label>\n {2}<p class="mynotes-says"/);
    assert.equal(MORE_SAYS, 'Ask more about your last reel');
    assert.doesNotMatch(notesHtml(false, { shown: true }), /mynotes-more/);
    const notes = readFileSync(root('site/js/notes.js'), 'utf8');
    assert.doesNotMatch(notes, /mynotes-more-name|about\.called/, 'never which: the next to use the device would read it (24 Dec 2026)');
    // ticked, Make it makes the next of that reel, and nothing else changes: two choices in the heading's place were the
    // strongest thing in the box, and took away the Make a reel that says what it is for
    assert.match(notes, /const asked = follows \? noteRequest\(follows\.id, notes, \{ data, narrator: readerHere\(\) \}\) : noteRequest\(id, notes, \{ first, storage, data \}\);/);
    assert.match(notes, /more = on \? moreAbout\(readMine\(mineStorage\(\)\)\) \?\? offered : null;[^\n]*\n\s+moreTick\.checked = Boolean\(more\);\n\s+\}/);
    // the box still takes a whole letter, ticked or not: one too long for a question about the reel (which the service
    // would turn away with "A note can be 600 letters at most") is a reel of its own, never cut short
    assert.match(notes, /const follows = more && notes\.every\(noteFits\) \? more : null;/);
    assert.doesNotMatch(notes, /box\.maxLength = more/);
    assert.match(notes, /for \(const one of tries\) one\.addEventListener\('click', \(\) => \{ if \(more\) chooseMore\(false\); \}\);/, 'a thing to try is a reel of its own');
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.mynotes-more \{ position: relative; display: flex; align-items: center; gap: 0\.75rem; min-height: 2\.75rem;/, 'big enough to press');
    assert.match(css, /\n\.mynotes-more input \{ position: absolute; inset: 0;[^}]*opacity: 0;/, 'pressed anywhere on its words');
    assert.match(css, /\n\.mynotes:has\(> \.mynotes-more:not\(\[hidden\]\)\) > \.promises \{ display: none; \}/, 'in the room of the promises, which whoever has just watched their own reel knows');
  });

  it('has the box beside a reel ask more about it for whoever made it, and make one of their own for whoever was sent it', () => {
    // a stranger sent a link was shown the maker's own: My notes, Make my next reel, Make a simpler one and Make a shorter one
    // (the site flow report, 11 Dec 2026, evidence 13)
    const box = notesHtml(false, { shown: true, again: '' });
    assert.match(box, /<h2 class="mynotes-title" id="mynotes-title"><span class="mynotes-mine">Ask more about it<\/span><span class="mynotes-own">Make your own<\/span><\/h2>/);
    assert.match(box, /<div class="mynotes-again" id="watch-again">\s*<button class="btn btn-teal" type="button" data-remake="simpler">Make a simpler one<\/button>\s*<button class="btn btn-teal" type="button" data-remake="shorter">Make a shorter one<\/button>\s*<p class="mynotes-again-says" id="watch-again-says" role="status"><\/p>\s*<\/div>/, 'under the box, as the things to try are on the home page');
    assert.match(notesHtml(false, { shown: true }), /id="watch-again" hidden>/, 'out of sight unless the page says');
    assert.doesNotMatch(notesHtml(true, { shown: true }), /watch-again|mynotes-own/, 'none on the home page');
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\nhtml:not\(\[data-made\]\) :is\(#watch-again, \.mynotes-mine\), html\[data-made\] :is\(#own, \.mynotes-own\) \{ display: none !important; \}/, 'as boot.js says, before the page is drawn, who is looking');
    assert.match(notesHtml(false, { shown: true }), /<\/form>\n {2}<div class="urgent" id="mynotes-urgent" role="alert" hidden><\/div>\n {2}<p class="mynotes-says" id="mynotes-says"[\s\S]*id="watch-again"/, 'under what the box says, beside a player as under it');
    // whoever was sent it makes one of their own there, as on the home page, and the end's Make your own now leads to it
    const watch = readFileSync(root('site/js/watch.js'), 'utf8'), notes = readFileSync(root('site/js/notes.js'), 'utf8');
    assert.match(watch, /const notes = holder\.dataset\.here !== 'on' \? null : maker \? startNotes\(id\) : startOwn\(\);/);
    assert.match(watch, /holder\.querySelector\('\.reel-end \[data-own\]'\)\?\.addEventListener\('click', \(e\) => \{\n {6}e\.preventDefault\(\);\n {6}player\.leaveFull\(\)\.then\(\(\) => notes\.focus\(\)\);/, 'out of a full screen first, which the browser leaves in its own time');
    const own = /\nexport function startOwn\(\) \{([\s\S]*?)\n\}/.exec(notes)[1];
    assert.match(own, /box\.placeholder = BOX_ASKS\.first;\n {2}box\.maxLength = TEXT_MAX;\n {2}const notes = startNotes\('make', \{ first: true, from: 'own' \}\);/, 'the home page\'s box, counted apart');
    assert.match(notes, /if \(panel\.hasAttribute\('data-first'\)\) \{\n {4}document\.addEventListener\('keydown'/, 'beside a reel the keys stay the player\'s, for whoever is looking');
    // and where it can, Want one of your own? is not under it: the box beside it is
    const page = (here) => sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reeltitle: 'Tea', reelwho: 'Peter', reelstate: 'ready', here } });
    assert.match(page('on'), /<section class="section section-tint" id="own" aria-labelledby="own-title" hidden>/);
    assert.match(page('off'), /<section class="section section-tint" id="own" aria-labelledby="own-title">/);
  });

  it('has every page\'s own styles in its head, once each and after the site\'s own', () => {
    // Safari and Firefox painted what stood under one still coming, without it: Examples was a bare list of underlined words till its own came (25 Dec 2026)
    for (const name of ['home', 'examples', 'how', 'claude', 'press', 'privacy', 'not-found', 'reel']) {
      const html = sitePage(name, 'https://reels.example', { values: { here: 'on', reelid: 'abc', reeltitle: 'Tea', reelwho: 'Peter', reelstate: 'writing' } }), [head, page] = html.split('</head>');
      const files = [...head.matchAll(/<link rel="stylesheet" href="[^"]*\/([\w-]+\.css)">/g)].map(([, file]) => file);
      assert.doesNotMatch(page, /rel="stylesheet"/, name);
      assert.ok(files.length > 1 && files[0] === 'site.css' && new Set(files).size === files.length, `${name}: ${files}`);
      assert.ok(head.lastIndexOf('rel="stylesheet"') < head.indexOf('/site/js/boot.js'), `${name}: boot.js waits for them, and measures the page as it will be`);
    }
  });

  it('shows whoever asked for a reel their question, and what it will do for them or everybody they might be, beside it while there is nothing to play', () => {
    // the panel held only the box that asks more about it, before there was anything to ask about, and the rest was empty
    // cream; on a phone it was off the screen, under the empty room of Send it (23 Dec 2026)
    const page = (reelstate) => sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reeltitle: 'Tea', reelwho: 'Peter', reelstate, here: 'on' } });
    for (const state of ['queued', 'writing', 'recording']) {
      assert.match(page(state), /<div class="mynotes-wait mynotes-mine" id="mynotes-wait">\s*<h2 class="mynotes-title" id="mynotes-wait-title">On its way<\/h2>\s*<p class="mynotes-wait-asked" hidden><\/p>/, state);
      for (const words of ['It plays here when it is ready', 'Then send it to anybody', 'It stays in Your reels']) assert.ok(page(state).includes(`<span>${words}</span>`), words);
      assert.match(page(state), /<link rel="stylesheet" href="[^"]*\/site\/css\/which\.css">[\s\S]*<\/head>[\s\S]*<\/ul>\s*<div class="which"><\/div>\s*<\/div>/, 'the people are the script\'s to put in (which.js), as nothing can be pressed without it');
    }
    for (const state of ['ready', 'failed']) assert.doesNotMatch(page(state), /mynotes-wait/, state);
    assert.doesNotMatch(notesHtml(true, { shown: true, waiting: true }), /mynotes-wait/, 'none on the home page');
    const css = readFileSync(root('site/css/site.css'), 'utf8'), waits = 'html[data-made] .watch-pair:has(> .reel.is-waiting:not(.is-sorry)) > .mynotes';
    assert.ok(css.includes(`${waits} > .mynotes-wait { display: flex;`) && css.includes(`${waits}:has(> .mynotes-wait) > :is(.mynotes-title, `), 'in the box\'s place, for whoever made it alone, until it plays or cannot');
    assert.match(css, /@media screen and \(max-width: 61\.99rem\) \{\n[^\n]*:has\(\.mynotes-wait\) > \.watch-foot:not\(:has\(> \.urgent:not\(\[hidden\]\)\)\), [^\n]*:has\(\.mynotes-wait\) > \.watch-foot > :is\([^)]*\) \{ display: none; \}\n/, 'straight under the player on a phone, but for who to ring');
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(watch, /\n {4}if \(met \|\| !waiting \|\| !maker \|\| urgent \|\| helped \|\| helpBox\?\.hidden === false \|\| !moment\.asksWho\) return;\n {4}met = true;\n {4}startWhich\(/, 'nobody is asked which one they are over an emergency, who to ring, anything sad, or a paper, a photo or a link of theirs');
    assert.match(watch, /\n {4}if \(maker\) waitSide\(said, !on\);\n {2}\};/, 'and its words go as the reel can be played');
  });

  it('puts a poster\'s Play in its foot, clear of its picture, on a small poster as on a big one', () => {
    // in the corner it sat over the gas meter's last numbers and the offside pitch's goal (round 65), and on a phone's small
    // posters, where it stayed, over the meter's last red number and the pig's snout (round P1 on a phone, Sam)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\.poster \{ --foot: 1\.1rem; --side: 1\.1rem; [^\n]*padding: 0 0 var\(--foot\);/);
    assert.match(css, /\n {2}\.poster \{ --foot: 0\.8rem; --side: 0\.7rem; \}/, 'less on a phone, where the key follows both');
    assert.match(css, /\.poster-title \{ display: block; margin: 0\.9rem var\(--side\) 0;/, 'the words as far in from the left as the key from the right');
    assert.match(css, /\.poster-meta \{ [^\n]*margin: auto var\(--side\) 0;/);
    assert.match(css, /\.poster:has\(> \.shot\[data-reel\]\)::before \{ bottom: calc\(var\(--foot\) \+ var\(--u\) \* 2\); right: calc\(var\(--side\) \+ var\(--u\)\);/);
    assert.match(css, /\.poster:has\(> \.shot\[data-reel\]\)::after \{ [^\n]*bottom: calc\(var\(--foot\) \+ var\(--u\) \* 2 \+ \(var\(--play\) - var\(--h\)\) \/ 2\); right: calc\(var\(--side\) \+ var\(--u\) \+/);
    assert.doesNotMatch(css, /\.poster:has\(> \.shot\[data-reel\]\)::(?:before|after) \{[^}]*\btop:/, 'never in the picture\'s corner');
    const foot = /@container \(min-width: 17rem\) \{\n([\s\S]*?)\n\}/.exec(css)[1];
    assert.match(foot, /\.poster:has\(> \.shot\[data-reel\]\) > \.poster-meta \{ margin-right: calc\(var\(--side\) \+ var\(--play\) \+ var\(--u\) \* 4\); min-height: calc\(var\(--play\) \+ var\(--u\) \* 3\); align-content: center; \}/, 'beside a line as tall as it is');
    // on a small one there is no room beside both for A good question: the last line beside it, the kind over both
    const small = /@container \(width < 17rem\) \{\n([\s\S]*?)\n\}/.exec(css)[1];
    assert.match(small, /\.poster:has\(> \.shot\[data-reel\]\) > \.poster-meta > \.poster-length \{ display: flex; align-items: center; min-height: calc\(var\(--play\) \+ var\(--u\) \* 3\); margin-right: calc\(var\(--play\) \+ var\(--u\) \* 4\); \}/);
    // with its length under its kind it is a column, which that centred across: 62 to 87 pixels in from the name (round 74, Maureen)
    assert.match(foot, /\n {2}\.meta-under \.poster:has\(> \.shot\[data-reel\]\) > \.poster-meta \{ align-content: normal; justify-content: center; \}/, 'a column at the name\'s edge, set in its height');
    assert.match(css, /\.poster:has\(> \.shot\[data-reel\]\) \{ --play: [^;]+; position: relative; container-type: inline-size; \}/, 'the poster is what it measures');
  });

  it('names the key under each of Your reels by what it does: delete one made here, take one sent off the list', () => {
    // "Remove" under one reel and "Delete" under another, with nothing to say why they differ (round 57)
    const mine = readFileSync(root('site/js/mine.js'), 'utf8');
    assert.match(mine, /remove = button\(reel\.key \? 'Delete' : 'Take off my list'\);/);
    assert.match(mine, /'Take it off your list\?'/, 'and asks so');
    assert.match(mine, /'Delete it for good\?'/);
  });

  it('says at its end whose a reel is, to whoever made it', () => {
    // at the end of the first reel Jo made, nothing said it was theirs (round 57); the home page's reel to watch first hands over to the box
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(watch, /\n {4}if \(maker\) holder\.querySelector\('\.reel-end > p:first-child'\)\?\.replaceChildren\(yours\(\)\);/);
    assert.match(watch, /const yours = \(\) => \(moment\.named \? 'That is your pixel reel\.' : 'That is your reel\.'\);/);
    assert.match(watch, /const MINE_KEPT = \['Only people you send its link to can watch\.', 'It stays until you delete it\.'\];/, 'and its small print is said to them');
    assert.match(readFileSync(root('site/pages/reel.html'), 'utf8'), /<div class="reel-end" hidden>\s*<p>The end\.<\/p>/, 'to whoever was sent it, the end');
    assert.match(readFileSync(root('site/pages/home.html'), 'utf8'), /<button type="button" data-again>Again<\/button>\s*<a class="btn btn-gold" href="\/#make">Now make your own<\/a>/);
  });

  it('says what Pixel Reel is straight after a reel, before its scenes, where the service makes no reels', () => {
    // someone sent a link with no words met what Pixel Reel is only on the fifth screen of a phone, after six scenes (round 57)
    for (const page of ['reel', 'watch']) {
      const html = readFileSync(root(`site/pages/${page}.html`), 'utf8');
      const own = html.indexOf('<h2 id="own-title">Want one of your own?</h2>'), sheet = html.indexOf('<section class="section sheet-part strip-part" id="sheet"'), player = html.indexOf('<section class="watch sky"');
      assert.ok(player >= 0 && own > player && sheet > own, `the ${page} page: the reel, what made it, then its scenes`);
    }
    assert.match(readFileSync(root('site/js/watch.js'), 'utf8'), /document\.getElementById\('own'\)\?\.setAttribute\('hidden', ''\)/, 'whoever made the reel has the scenes straight after it');
  });

  it('is where "Want one of your own?" leads, under a reel and in the theatre, where the service makes reels itself', () => {
    // what comes after the question, under a reel, and the gold button beside it in the theatre that every page carries
    const under = (page) => /<h2 id="own-title">Want one of your own\?<\/h2>[\s\S]*?<a class="btn btn-gold btn-big" href="([^"]*)">([^<]*)<\/a>\s*<a class="btn btn-paper btn-big" href="\/how">See what it is<\/a>/.exec(page)?.slice(1);   // how it works, as the home page is now the box
    const theatre = (page) => /<p id="theatre-own">Want one of your own\?<\/p>[\s\S]*?<a class="btn btn-gold" href="([^"]*)">([^<]*)<\/a>/.exec(page)?.slice(1);
    const make = ['/#make', 'Make a pixel reel'], add = ['/claude', 'Add Pixel Reel to Claude'];
    const reel = (here) => sitePage('reel', 'https://reels.example', { ...forReel, values: { ...forReel.values, here } });
    // made here, a reel needs no Claude and no account: whoever is sent one is shown the box, not how to add a connector
    assert.deepEqual([under(reel('on')), theatre(reel('on'))], [make, make]);
    assert.deepEqual(under(watchPage('offside-rule', 'https://reels.example', { here: true })), make);
    assert.deepEqual(theatre(sitePage('home', 'https://reels.example', { values: { here: 'on' } })), make);
    // where the service does not make reels itself, adding Pixel Reel to Claude is still the only way to one
    assert.deepEqual([under(reel('off')), theatre(reel('off'))], [add, add]);
    assert.deepEqual([under(html.reel), under(html['watch/offside-rule']), theatre(html.home), theatre(html.how)], [add, add, add, add], 'and that is how it is unless the service says otherwise');
    for (const page of [reel('on'), reel('off'), html.home]) assert.doesNotMatch(page, /\{\{own/, 'nothing left unfilled');
  });

  it('has the theatre say Make your own now under its last picture, where its foot is left out of a full screen', () => {
    // straight after its player, for the player to take in (11 December 2026)
    const next = (page) => /<\/noscript>\n<\/div>\s*(?:<!--[^>]*-->\s*)?<div class="reel-turn"[^>]* hidden>\s*<button type="button" data-again>Again<\/button>\s*<a class="btn btn-gold" href="([^"]*)">([^<]*)<\/a>\s*<\/div>\s*<div class="theatre-foot">/.exec(page)?.slice(1);
    assert.deepEqual(next(sitePage('home', 'https://reels.example', { values: { here: 'on' } })), ['/#make', 'Make your own now']);
    assert.deepEqual(next(html.home), ['/claude', 'Add Pixel Reel to Claude'], 'and where reels are made only in Claude, the way to that');
    assert.match(readFileSync(root('site/js/player.js'), 'utf8'), /turn\.querySelector\('a\.btn'\)\?\.addEventListener\('click', \(\) => this\.leaveFull\(\)\);/, 'pressed in a full screen, it leaves it');
  });

  it('brings the box into sight with the keyboard in it from a link to it on the home page, closing whatever lies over the page', () => {
    // Make your own as a reel ends (over the page, or the one to watch first, in a full screen too), Make a reel in the bar
    const notes = readFileSync(root('site/js/notes.js'), 'utf8');
    assert.match(notes, /if \(to\.origin !== location\.origin \|\| to\.pathname !== location\.pathname \|\| to\.hash !== place\) return;\n {4}e\.preventDefault\(\);\n {4}const back = link\.closest\('\.reel'\)\?\.pixelreel\?\.leaveFull\(\) \?\? Promise\.resolve\(\);\n {4}link\.closest\('dialog'\)\?\.close\(\);\n {4}back\.then\(\(\) => notes\.focus\(\)\);/);
    assert.match(notes, /e\.button !== 0 \|\| e\.metaKey \|\| e\.ctrlKey \|\| e\.shiftKey \|\| e\.altKey\) return;/, 'not one opened in a new tab');
    assert.match(notes, /\n {2}bringsBack\(notes, '#make'\);[\s\S]*\n {2}bringsBack\(notes, '#mynotes-box'\);/, 'on the home page, and beside or under a reel');
    assert.match(notes, /\n {4}focus\(\) \{\n {6}box\.focus\(\{ preventScroll: true \}\);[\s\S]*?panel\.scrollIntoView\(\{ block: 'start', behavior: calm\(\) \? 'auto' : 'smooth' \}\);\n {4}\},/, 'all of it, Make it too, where it is not in sight already (test/notes.test.js)');
  });

  it('leaves the home page none of what it had for reading, which How it works holds', () => {
    // the site flow report's step 2: the box, one example and the reels someone has, and nothing to read through first
    for (const gone of [/By invitation/, /class="btn btn-reel"/, /data-reels=/, /Works with every Claude plan/, /id="comfy"/, /id="peter"/, /id="questions"/, /top-add/]) {
      assert.doesNotMatch(html.home, gone, String(gone));
    }
    assert.doesNotMatch(html.how, /class="btn btn-reel"/, 'a page of six answers needs no reel of itself');
    assert.match(html.how, /<title>How it works: your question becomes a cartoon - Pixel Reel<\/title>/);
  });

  it('has the press kit say what Pixel Reel is: a website where reels are made here, and something for Claude where they are not', () => {
    const here = sitePage('press', 'https://reels.example', { values: { here: 'on' } });
    assert.match(here, /<p data-take="In a paragraph">Pixel Reel is free\. Give it a letter, an article or a plan, on its website or by asking Claude, and it comes back as a pixel reel: /);
    assert.match(html.press, /<p data-take="In a paragraph">Pixel Reel is a free add-on for Claude\. Ask Claude to explain something, such as a letter, an article or a plan, and it comes back as a pixel reel: /);
    for (const page of [here, html.press]) assert.doesNotMatch(page, /\{\{press/);
  });

  it('says who can add it at work wherever it says it works on every Claude plan', () => {
    // programmers F6, 23 Dec 2026: on a Team or Enterprise plan only whoever runs Claude there can add a connector
    // (support.claude.com, "Get started with custom connectors using remote MCP"), so everybody else could not do the steps
    const claims = ['site/pages/claude.html', 'docs/service.md'].flatMap((file) => {
      const words = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8').replace(/\s+/g, ' ');
      return [...words.matchAll(/works? on every Claude plan/g)].map(({ index }) => [file, words.slice(index, index + 180)]);
    });
    assert.equal(claims.length, 2, 'what a search shows of the page, and the docs');
    // and the page itself, as it is sent, with accounts and without
    for (const door of [null, { sitekey: 'k', ways: ['google'], signUp: true, free: { most: 3, period: 'month' } }]) {
      const said = sitePage('claude', 'https://reels.example', { values: { here: 'on' }, door }).split('<main')[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' '), at = said.indexOf('every Claude plan');
      assert.ok(at > 0, 'the page says which plans it works on');
      assert.match(said.slice(at, at + 240), /At work\? Whoever runs Claude there adds it\./, 'and who has to, where it is somebody else');
    }
    for (const [file, after] of claims) assert.match(after, /Team or Enterprise plan, whoever runs Claude/, file);
    // for the hour's limit it is minutes, and for the day's as long as a day: Claude is told which (service/mcp.mjs)
    assert.match(readFileSync(new URL('../site/pages/claude.html', import.meta.url), 'utf8'), /If Claude says "No more reels for now", ask it when to try again\./);
    assert.match(readFileSync(new URL('../site/pages/claude.html', import.meta.url), 'utf8'), /<details id="at-work">\s*<summary>I use Claude at work<\/summary>\s*<p>[^<]*Send them this page\. Once they have added it, open <strong>Customize<\/strong> in Claude, then <strong>Connectors<\/strong>, and press <strong>Connect<\/strong> beside it\./, 'and what somebody who cannot add it does, and where');
  });

  it('never says Pixel Reel is by invitation, on any page', () => {
    for (const [name, page] of Object.entries(html)) assert.doesNotMatch(page, /invitation|invite only/i, `${name} says nothing of an invitation`);
  });

  /** How it works, as `more` has it, and what each of its rooms says big: the board at its top, and the rooms themselves. */
  const building = (more = {}) => {
    const page = sitePage('how', 'https://reels.example', more), flat = (words) => words.replace(/<[^>]+>/g, '').trim();
    const board = [...page.matchAll(/<li><a href="#([a-z]+)"><b aria-hidden="true">(\d)<\/b><span class="board-q">([^<]+)<\/span> <strong[^>]*>([^<]+)<\/strong><\/a><\/li>/g)].map(([, id, n, asks, says]) => ({ id, n, asks, says }));
    const rooms = [...page.matchAll(/<section class="floor floor-[a-z]+" id="([a-z]+)" aria-labelledby="\1-title">([\s\S]*?)\n {2}<\/section>/g)].map(([, id, room]) => ({ id, room,
      n: /<p class="floor-n"><b>([^<]+)<\/b>/.exec(room)?.[1], asks: /<h2 id="[a-z]+-title">([^<]+)<\/h2>/.exec(room)[1], says: flat(/<p class="floor-answer">([\s\S]*?)<\/p>/.exec(room)?.[1] ?? '') }));
    return { page, board, rooms, room: (id) => rooms.find((one) => one.id === id).room };
  };

  it('is a building on How it works: every answer on the board at its top, each a press from the room that says the same', () => {
    // eight fresh readers in eight chose it over the page of steps and cards, and found the price, the risk and who sees a letter on the first screen (24 Dec 2026)
    for (const more of [{}, { values: { here: 'on' } }, { values: { here: 'on' }, narrators: ['imogen', 'hugh'], usual: 'imogen' }]) {
      const { page, board, rooms } = building(more);
      assert.deepEqual(board.map(({ id }) => id), ['cost', 'check', 'peter', 'play', 'who', 'sees']);
      for (const line of board) assert.deepEqual(line, (({ id, n, asks, says }) => ({ id, n, asks, says }))(rooms.find((room) => room.id === line.id)), `${line.id}: the board and its room say the same`);
      assert.deepEqual(rooms.map(({ n }) => n), ['1', '2', '3', '4', '5', '6']);
      assert.match(page, /<h1 id="how-title"><span class="whole">In goes a letter\.<\/span> <span class="whole">Out comes a cartoon\.<\/span><\/h1>/);
      assert.match(page, /<nav class="house-board" id="questions" aria-label="Straight answers">/, 'where the bar on a home screen and /faq lead');
      assert.match(page, /<a class="house-car" href="#questions"[^>]*><img [^>]*alt="Back up to all the answers"><\/a>/, 'and the lift goes back up');
      assert.doesNotMatch(page, /\{\{/, 'nothing left to fill in');
      // the letter is nobody's, and said to be: "That was somebody's pension" had all eight ask whose
      assert.match(page, /<h2>We made that letter up\.<\/h2>/);
    }
  });

  it('says what is free, and for whom, where more are sold: never as if nobody had to sign in, nor as if they had to first', () => {
    const cost = (door) => { const { rooms, room } = building({ values: { here: 'on' }, door }); return [rooms.find(({ id }) => id === 'cost').says, /<p>([^<]*)/.exec(room('cost').split('floor-answer')[1])[1].trim()]; };
    const door = { sitekey: 'k', ways: ['google'], signUp: true, free: { most: 3, period: 'month' }, till: { seller: { name: 'A Seller', email: 'help@example.org' }, from: ['£2', '$3'], least: { reels: 40, prices: { GB: '£2', US: '$3' } }, plans: [] } };
    assert.deepEqual(cost(door), ['3 free every month.', 'That is with a free account. No sign-up to start.']);
    const none = building({ values: { here: 'on' }, door: { ...door, free: null } }).room('cost').replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(none, /free account|sign-up/i, 'where there is no free number, not a word of an account');
    // how many more, and for what: "From £2 or $3 a month" said neither what it buys nor which of the two is anybody's. In its own span, which goes by where they are (data-costs)
    const more = building({ values: { here: 'on' }, door }).room('cost');
    assert.equal(/<span data-costs="[^"]*">(.*)<\/span><\/p>/.exec(more)[1].replace(/<[^>]+>/g, '').trim(), 'Want more? 40 for £2 a month. See the prices');
    assert.match(more, /data-costs="[^"]*US[^"]*\$3/, 'and theirs is there to put in its place');
    assert.match(building({ values: { here: 'on' }, door: { ...door, till: { ...door.till, least: null } } }).room('cost'), /<a href="\/plans">See the prices<\/a>/, 'and the way to the prices where no plan is by the reel');
    assert.doesNotMatch(cost({ ...door, signUp: false }).join(' '), /every month/, 'where nobody is ever asked to sign in, no number of them is so');
  });

  it('draws the rooms of How it works by a program, and serves each one', () => {
    const css = readFileSync(root('site/css/house.css'), 'utf8'), rooms = [...css.matchAll(/url\((\/site\/art\/house-[a-z-]+\.png)\)/g)].map(([, path]) => path);
    assert.ok(rooms.length >= 8, rooms.join(' '));
    for (const path of [...rooms, '/site/art/house-lift.png', '/site/art/house-pigeon.png', '/site/css/house.css']) assert.ok(staticFile(path), path);
    assert.match(html.how, /<link rel="stylesheet" href="(?:\/v\/[\w-]+)?\/site\/css\/house\.css">/);
    assert.match(readFileSync(root('package.json'), 'utf8'), /"house-art": "node scripts\/house-art\.mjs"/);
  });

  it('says how it works truly: an AI writes it where reels are made here, Claude where they are not', () => {
    const here = building({ values: { here: 'on' } }), chat = building();
    const says = ({ rooms }, id) => rooms.find((room) => room.id === id).says;
    assert.deepEqual(['play', 'sees'].map((id) => says(here, id)), ['About half a minute.', 'The AI that reads it.']);
    assert.deepEqual(['play', 'sees'].map((id) => says(chat, id)), ['A minute or two.', 'Claude does.']);
    assert.match(here.room('check'), /<p>An AI writes it\. For money, health or the law, check with a real person\.<\/p>/);
    assert.match(chat.room('check'), /<p>Claude, an AI, writes it\. For money/);
    // a reel is deleted the way the page can: here, on its page or under Your reels, as some are on no list; elsewhere by asking Claude
    assert.match(here.room('who'), /<p>Delete it any time, on the device you made it on\./);
    assert.match(chat.room('who'), /<p>Ask Claude to delete it any time, in the chat where it was made\.<\/p>/);
    // and what to do with a letter that is all private: the pen is only in the box here
    assert.match(here.room('sees'), /<p>We never keep a photo or a PDF of it\. If you paste the words, the start of them is kept until you delete the cartoon\. Take your name, address and account number out first\. On a photo, a black pen helps you\. <a href="\/privacy">/);
    assert.match(chat.room('sees'), /<p>Take your name, address and account number out first\. <a href="\/privacy">/);
  });

  it('has a letter beside the box on a computer, and over it on a phone, for Reelie to eat, and what it said', () => {
    // the first screen was the box alone, and all three markers of the flow round said it showed no reel (15 Dec 2026); then a small
    // example played beside it with no sound; now whoever comes does it themselves, to a letter that is nobody's (24 Dec 2026)
    const peek = /<div class="hero-peek munch" id="munch">([\s\S]*?)\n {4}<\/div>/.exec(html.home)?.[1] ?? '';
    assert.match(peek, /^\s*<img class="munch-page" src="\/site\/art\/letter\.webp" data-answer="\/site\/art\/letter-answer\.png" [^>]*alt="Count Dracula\u2019s letter\. A yellow note stuck over its heading says: Not yours\. Phew\. [^"]*">/, 'said to be nobody\'s: shown as it was, half took the fine for their own');
    assert.match(peek, /<button class="munch-press" type="button">[\s\S]*?Feed me <span>Dracula\u2019s letter<\/span>/, 'one press, and no holding, and whose it is');
    assert.match(peek, /<button class="munch-watch" type="button" data-reel="dracula-letter" data-fed-only hidden>[\s\S]*?Watch it/, 'the whole of it as a reel, over the page');
    // what it said is the page's own words, for a screen reader, still pictures and no scripts
    assert.match(peek, /<div role="status">\s*<div class="munch-answer" data-fed-only hidden>[\s\S]*?Dracula must pay<\/span>[^.]*\u00a32\.50 within 14 days\.[\s\S]*?After that, \u00a372\.50 or more\./);
    assert.match(peek, /<noscript><p class="munch-told">It said: Dracula must pay \u00a32\.50 within 14 days, or \u00a372\.50 or more after that\.<\/p><\/noscript>/);
    assert.match(peek, /<button class="btn btn-gold munch-yours" type="button"><span class="sr-only">Reelie says: <\/span>Feed me yours<span class="sr-only">: a photo or a PDF of a letter<\/span><\/button>$/, 'and theirs, beside it');
    assert.match(peek, /<a href="\/credits#letter">/, 'where it is from');
    assert.match(html.credits, /<h2 id="letter">The letter<\/h2>[\s\S]*?Contains public sector information licensed under the\s+<a href="https:\/\/www\.nationalarchives\.gov\.uk\/doc\/open-government-licence\/version\/3\/">Open Government Licence v3\.0<\/a>/, 'in the words its licence asks for');
    assert.ok(html.home.indexOf('class="hero-peek munch"') > html.home.indexOf('<aside class="mynotes"') && html.home.indexOf('class="hero-peek munch"') < html.home.indexOf('</section>'), 'in the first screen, after the box for a screen reader and the keyboard');
    assert.match(html.home, /<link rel="preload" as="fetch" crossorigin href="\/reels\/pension-letter\/reel\.json">/);
    for (const name of pages.filter((page) => page !== 'home')) assert.doesNotMatch(html[name], /hero-peek|letter\.css/, name);
    // the reel says what the letter says, and no more
    const said = JSON.parse(readFileSync(root('reels/dracula-letter/reel.json'), 'utf8')).scenes.map((scene) => scene.caption).join(' ');
    for (const part of ['\u00a32.50 within 14 days', '\u00a372.50', '\u00a3105', 'challenge it']) assert.ok(said.includes(part), part);
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    // measured in the reader's letters, as a container's rem is Easier reading's size: at 1280 with the biggest, the box lost
    // a third of its width to a poster of a word a line
    assert.match(css, /\n\.hero \{ container: hero \/ inline-size; \}\n\.hero-peek \{ display: none; \}\n@container hero \(min-width: 72rem\) \{\n {2}\.hero > \.hero-in \{ grid-template-columns: minmax\(0, 46rem\) minmax\(15rem, 1fr\);/, 'beside the box only where the box keeps its own width');
    // Firefox 115, the last for Windows 7, knows @container and not :has(): where the example's own column was in a rule with :has(),
    // skipped, and its place was not, the big words went down the page a letter to a line (24 Dec 2026)
    const beside = /\n@container hero \(min-width: 72rem\) \{\n([\s\S]*?)\n\}/.exec(css)[1];
    assert.doesNotMatch(beside.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((rule) => /grid-(?:template-)?column/.test(rule)).join('\n'), /:has\(/, 'no column of it leans on :has()');
    assert.match(css, /\n@supports not selector\(:has\(\*\)\) \{\n {2}\.watch-pair > \.mynotes \{ contain: none;/, 'and the box on a reel\'s page, under the player there, is as tall as what it holds');
    assert.doesNotMatch(css.replaceAll('-webkit-mask: var(--cut); mask: var(--cut);', ''), /[;{ ]mask: /, 'a mask by both its names: a Chrome before 120 drew a solid square');
    for (const [rule] of css.matchAll(/[^{}]*height: 100dvh;/g)) assert.match(rule, /height: 100vh; height: 100dvh;$/, 'a panel is as tall as the screen in a Chrome before 108 too');
    assert.match(css, /\n {2}\.hero-in > \.hero-peek \{ display: block; grid-column: 2; grid-row: 2; align-self: start;/, 'at the box\'s top');
    // where the box is alone in its column, over it: after the words, before the box, a low strip,
    // so the box and Make it stay on a phone's first screen; not on a phone 320
    // wide or with bigger letters on one, where it pushed Make it under the first screen
    assert.match(css, /\n@container hero not \(min-width: 72rem\) \{\n {2}\.hero-in > :first-child \{ order: -2; \}[^\n]*\n {2}\.hero-in > \.hero-peek \{ display: block; order: -1;/);
    assert.match(css, /\n@container hero not \(min-width: 22rem\) \{ \.hero-in > \.hero-peek \{ display: none; \} \}\n/);
  });
});

describe('waiting for a reel that is being made', () => {
  it('says in the tab how the making goes, for whoever has gone to another tab meanwhile, and only from the page', () => {
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    // only where the page was drawn while it was being made: one opened once it was made is called what it is
    assert.match(watch, /let stage = \['queued', 'writing', 'recording'\]\.includes\(holder\.dataset\.state\) \? 'Making: ' : '';/);
    // whoever reads another tab meanwhile hears no chime, so the tab says how it goes of every reel; and what was asked of the site's own alone, as
    // a tab, and the browser's history, may be read by anybody
    const tab = /\n {4}document\.title = (.*);\n/.exec(watch)[1], called = (stage, dataset) => new Function('stage', 'holder', 'heading', `return ${tab};`)(stage, { dataset }, { textContent: 'My uncle' });
    assert.deepEqual(['Making: ', 'Ready: ', 'Not made: ', ''].map((stage) => called(stage, {})), ['Making: Pixel Reel', 'Ready: Pixel Reel', 'Not made: Pixel Reel', 'Pixel Reel']);
    assert.equal(called('Ready: ', { ours: '' }), 'Ready: My uncle - Pixel Reel');
    assert.equal((watch.match(/document\.title =/g) ?? []).length, 1, 'everything that names the tab goes through it');
    assert.match(watch, /const begin = \(play, coming\) => \{[^}]*if \(stage\) tab\('Ready: '\);/, 'Ready once it can be played');
    assert.match(watch, /root\.addEventListener\('reelplay', \(\) => \{ if \(stage\) tab\(''\); \}\);/, 'and just its name once it is');
    assert.match(watch, /if \(stage\) tab\(play\.state === 'failed' \? 'Not made: ' : ''\);/);
    // the service's own title has no such word: it is what a link to the reel says in a message, long after
    assert.doesNotMatch(readFileSync(root('service/server.mjs'), 'utf8'), /Making: /);
  });

  it('keeps room in the words for the longest thing the wait may say, from the first moment, so none of it moves what is under them', () => {
    // "Claude is reading it and writing the scenes. This takes about half a minute." took three lines at 390, at every setting, and the next words two
    const said = waitingWords('Charles');
    assert.deepEqual(said, [
      'Writing\u00a0it: about half a minute.', 'Writing\u00a0it: 12\u00a0scenes so far.', 'It is written. Pixel\u00a0Reel adds Charles’s voice next.', 'It is written. 12\u00a0reels get their voice first.', 'It is written. 12\u00a0reels go first: about 12\u00a0minutes.',
      'Pixel\u00a0Reel is adding Charles’s voice: scene 12 of 12.', 'Pixel\u00a0Reel is adding Charles’s voice. Not long now.', 'Drawing 12\u00a0pictures for it. Not long now.', 'Trying to reach Pixel\u00a0Reel. One moment.'
    ]);
    assert.ok(said.every((words) => words.length <= 53), 'each about as long as "Pixel Reel is adding Charles\'s voice: scene 12 of 12.", with no room for "Not long now."');
    assert.ok(said.every((words) => words.length < ROOM.length), 'and none as long as the room kept for a scene\'s words, so the wait keeps no more room than a reel does');
    // nobody named, Pixel Reel adding the voice: not Peter, a name nobody had met (flow round, 15 Dec 2026), nor "our
    // storyteller is reading it aloud", a person reading into a microphone there and then (16 Dec 2026), and the longest a
    // wait may say, with "Not long now.", still short of the room a reel keeps
    const told = waitingWords();
    assert.equal(told[2], 'It is written. Pixel\u00a0Reel adds the\u00a0voice next.', 'the voice, when nobody is named');
    // the count of scenes keeps room without its "Not long now.", which is said only where it fits (watch.js): each sentence
    // kept whole, it took three lines at 1366 x 650 and 320 x 700, a line more than a reel keeps, and everything under the
    // picture went up 31 pixels as the reel began (flow round, 16 Dec 2026)
    assert.equal(told[5], 'Pixel\u00a0Reel is adding the\u00a0voice: scene 12 of 12.');
    assert.deepEqual(waitingFor({ state: 'recording', lines: 12, recorded: 11 }), { sign: 'RECORDING', words: 'Pixel\u00a0Reel is adding the\u00a0voice: scene 12 of 12. Not long now.', plain: 'Pixel\u00a0Reel is adding the\u00a0voice: scene 12 of 12.', part: 0.5 + 0.5 * 11 / 12 });
    // and in how many seconds it may be played, where the service can say: "Not long now." alone left a fresh marker
    // wanting a time (flow round 1216c); the count where it would take a line more
    assert.deepEqual(waitingFor({ state: 'recording', lines: 6, recorded: 1, readyIn: 12 }), { sign: 'RECORDING', words: 'Pixel\u00a0Reel is adding the\u00a0voice: ready in about 15\u00a0seconds.', plain: 'Pixel\u00a0Reel is adding the\u00a0voice: scene 2 of 6.', part: 0.5 + 0.5 / 6 });
    assert.equal(waitingFor({ state: 'recording', lines: 6, recorded: 1, readyIn: 3, narrator: 'Charles' }).words, 'Pixel\u00a0Reel is adding Charles’s voice: ready in a few seconds.');
    assert.deepEqual(['1', '5', '6', '55', '56', '89', '91', '150'].map((n) => secondsWords(Number(n))), ['a few seconds', 'a few seconds', 'about 10\u00a0seconds', 'about 55\u00a0seconds', 'about a minute', 'about a minute', 'about 2\u00a0minutes', 'about 3\u00a0minutes']);
    assert.ok(waitingFor({ state: 'recording', lines: 12, recorded: 1, readyIn: 150, narrator: 'Charles' }).words.length < ROOM.length, 'never longer than the room kept for a scene\'s words');
    // before the first line, as long as the last few reels' first lines took, less the wait so far (Reels.firstLineIn)
    assert.deepEqual(waitingFor({ state: 'recording', readyIn: 14 }), { sign: 'RECORDING', words: 'Pixel\u00a0Reel is adding the\u00a0voice: ready in about 15\u00a0seconds.', plain: 'Pixel\u00a0Reel is adding the\u00a0voice. Not long now.', part: 0.5 });
    assert.deepEqual(waitingFor({ state: 'recording' }), { sign: 'RECORDING', words: 'Pixel\u00a0Reel is adding the\u00a0voice. Not long now.', part: 0.5 }, 'and where the service cannot say, as before');
    const said2 = readFileSync(root('site/js/watch.js'), 'utf8');
    // the time said never goes back up: on the live site the service's next guess took it from 7 seconds to 9, and from "a
    // few seconds" to none and back (flow round 1216e, Owen and Kayla). It counts down by the page's clock, takes a sooner
    // guess, and once run out says none again
    const steady = (sent) => {
      let kept = null;
      return sent.map(([readyIn, at]) => { const now = steadyReady(kept, readyIn, at * 1000); kept = now.kept; return now.readyIn; });
    };
    assert.deepEqual(steady([[7, 0], [9, 2], [9, 4], [5, 5]]), [7, 5, 3, 2], 'Owen: 7, then the service said 9');
    assert.deepEqual(steady([[4, 0], [undefined, 2], [5, 4], [undefined, 6], [3, 8]]), [4, 2, 0, 0, 0], 'Kayla: a few seconds, then none, then a few again');
    assert.deepEqual(steady([[undefined, 0], [0, 2], [25, 4], [12, 6], [12, 8]]), [0, 0, 25, 12, 10], 'none until the service says, and a sooner guess taken');
    assert.match(said2, /const steady = steadyReady\(readyIn, play\.readyIn, Date\.now\(\)\);\n\s+readyIn = steady\.kept;\n\s+const wait = waitingFor\(\{ \.\.\.now, readyIn: steady\.readyIn \}, 0, draws\.length\);/, 'what the page says');
    assert.match(said2, /if \(plain !== text && ownHeight\(words\) > Math\.max\(0, \.\.\.\[\.\.\.words\.parentElement\.children\]\.filter\(\(p\) => p !== words && !p\.hasAttribute\('data-hush'\)\)\.map\(ownHeight\)\) \+ 0\.5\) show\(plain\);/);
    assert.ok(told.every((words) => words.length <= 61 && words.length < ROOM.length), told.join(', '));
    const page = (state, who) => sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reelstate: state, reeltitle: 'Your reel', reelwho: who, here: 'on', mic: 'off' } });
    const words = (html) => /<div class="reel-words" aria-hidden="true">([\s\S]*?)<\/div>/.exec(html)[1];
    // each sentence of the wait's words kept whole where it fits (wholeSentences), as watch.js says them, in the room kept too
    const whole = (line) => wholeSentences(line).map((sentence) => `<span class="whole">${sentence}</span>`).join(' ');
    assert.equal(words(page('writing', 'Charles')), `<p class="on">${whole('Writing\u00a0it: about half a minute.')}</p>${[...said.map(whole), READY, ROOM, STILL].map((one) => `<p data-wait>${one}</p>`).join('')}`, 'the first words the right ones, not "Sound will start" until the script wakes');
    assert.match(words(page('recording', 'Anna')), /^<p class="on"><span class="whole">Pixel\u00a0Reel is adding Anna’s voice\.<\/span> <span class="whole">Not long now\.<\/span><\/p><p data-wait><span class="whole">Writing\u00a0it: about half a minute\.<\/span><\/p>/);
    // a page opened once it is made has nothing to wait for, but keeps room for words as long as a scene's longest, as the player
    // keeps it (held), holding none of the reel's own: drawn with its first line alone, it grew a line as its script put them in (round 108)
    assert.equal(words(page('ready', 'Anna')), `<p class="on" data-loud>Sound will start.<span class="by-keys"> Use\u00a0Next and Back any time.</span></p><p data-held>${ROOM}</p><p data-hush>The sound is off.<span class="by-keys"> Use\u00a0Next and Back any time.</span></p>`);
    assert.match(readFileSync(root('service/server.mjs'), 'utf8'), /reelwho: status\.narrator \? languageName\(status\.narrator\) : '',/);
    assert.match(words(page('recording', '')), /^<p class="on"><span class="whole">Pixel\u00a0Reel is adding the\u00a0voice\.<\/span> <span class="whole">Not long now\.<\/span><\/p>/, 'nobody named, the voice');
  });

  it('breaks the words under a reel between sentences, and never after It nor before "it:", on a phone', () => {
    // round P2 on a phone, at 390: "Claude is writing / it: 3 scenes so far.", and under the made reel "...can watch. It / is deleted on 8 January."
    const glued = [...waitingWords('Charles'), ...waitingWords(), waitingFor({ state: 'writing', written: 1 }).words, waitingFor({ state: 'queued', ahead: 1 }).words, waitingFor({ state: 'recording', drawing: 1 }).words, READY, ROOM, STILL]
      .flatMap((words) => words.match(/\S*\u00a0\S*(?:\u00a0\S*)*/g) ?? []);
    assert.deepEqual([...new Set(glued)].sort(), ['12\u00a0minutes.', '12\u00a0pictures', '12\u00a0reels', '12\u00a0scenes', 'One\u00a0reel', 'It\u00a0plays', 'Pixel\u00a0Reel', 'Pixel\u00a0Reel.', 'one\u00a0picture', 'one\u00a0scene', 'the\u00a0voice', 'the\u00a0voice.', 'the\u00a0voice:', 'Writing\u00a0it:'].sort());
    // each short enough for a line at the biggest letters on the narrowest phone
    assert.ok(glued.every((words) => words.length <= 13), glued.join(', '));
    assert.equal(waitingFor({ state: 'queued' }).words, 'It is written. Pixel\u00a0Reel adds the\u00a0voice next.');
    assert.equal(waitingFor({ state: 'queued', narrator: 'Stuart' }).words, 'It is written. Pixel\u00a0Reel adds Stuart’s voice next.');
    // a sentence kept whole where it fits
    const css = readFileSync(root('site/css/site.css'), 'utf8'), html = readFileSync(root('site/pages/reel.html'), 'utf8');
    assert.match(css, /\n\.whole \{ display: inline-block; \}/);
    // the wait's words too, which are balanced as a caption is, and broke inside the first of two: "Peter is reading / it
    // aloud. Not long now." on a phone, half the first line empty (flow round, 15 Dec 2026)
    assert.deepEqual(wholeSentences('Pixel\u00a0Reel is adding the\u00a0voice: scene 2 of 6. Not long now.'), ['Pixel\u00a0Reel is adding the\u00a0voice: scene 2 of 6.', 'Not long now.']);
    assert.deepEqual(wholeSentences('Writing\u00a0it: about half a minute.'), ['Writing\u00a0it: about half a minute.']);
    assert.match(readFileSync(root('site/js/watch.js'), 'utf8'), /\n {4}const show = \(line\) => words\.replaceChildren\(\.\.\.wholeSentences\(line\)\.flatMap\(\(sentence, i\) => \[\.\.\.\(i \? \[' '\] : \[\]\), Object\.assign\(document\.createElement\('span'\), \{ className: 'whole', textContent: sentence \}\)\]\)\);/);
    assert.match(html, /<p class="watch-kept" id="watch-kept"\{\{keptshown\}\}>Only people with this link can watch\.<\/p>/);
  });

  it('never ends a line on the first word of a reel\'s next sentence, nor its name on a word left behind, on a phone', () => {
    // round P4 on a phone, at 412: "Sound will start. Use / Next and Back any time.", "Your pension letter, in / plain words" and "...like this one. It / is free."
    assert.equal(keepStarts('Sound will start. Use Next and Back any time.'), 'Sound will start. Use\u00a0Next and Back any time.');
    assert.equal(keepStarts('One. Two three. Four five six.'), 'One. Two\u00a0three. Four\u00a0five six.', 'a sentence of two words ends where the next starts');
    assert.equal(keepStarts('It costs 2.5 pounds. Then "Utilisez Suivant."'), 'It costs 2.5 pounds. Then "Utilisez Suivant."', 'a number goes on, and two words too long to share any line are left');
    assert.match(readFileSync(root('site/js/player.js'), 'utf8'), /else p\.textContent = i \? text : keepStarts\(text\);/, 'the player writes it so');
    // in the biggest or the widest letters a phone's line does not hold thirteen: "When pressure" was one word too long for it, and "pressure" was cut in two (24 Dec 2026)
    const had = Object.getOwnPropertyDescriptor(globalThis, 'document'), line = 'Your foot goes numb. When pressure lifts, it wakes.';
    try {
      for (const [dataset, says] of [[{}, 'When\u00a0pressure'], [{ font: 'lexend', size: '2', space: '2' }, 'When\u00a0pressure'], [{ font: 'opendyslexic' }, 'When pressure'], [{ size: '3' }, 'When pressure'], [{ space: '3' }, 'When pressure']]) {
        Object.defineProperty(globalThis, 'document', { configurable: true, writable: true, value: { documentElement: { dataset } } });
        assert.ok(keepStarts(line).includes(says), JSON.stringify(dataset));
      }
    } finally { if (had) Object.defineProperty(globalThis, 'document', had); else delete globalThis.document; }
    assert.match(readFileSync(root('service/site.mjs'), 'utf8'), /const own = waiting \? null : reel\?\.intro \?\? INTRO;\n {2}const intro = waiting \? wholeHtml\(waitingFor\(\{ state: waiting\.state, narrator: waiting\.who \}\)\.words\) : escapeHtml\(keepStarts\(own\)\);/, 'and the page before it');
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\n\.reel-title \{[^}]*text-wrap: balance; \}/);
    for (const page of ['reel', 'watch']) {
      assert.match(readFileSync(root(`site/pages/${page}.html`), 'utf8'), /<p class="lead">\{\{freelead\}\}<\/p>/);   // "It is free." (tillWords)
    }
  });

  it('says it is ready the moment it can be played, on the page and to a screen reader, where it would say what Play does', () => {
    // the tab said Ready, and the page just went on to "Sound will start. Use Next and Back any time.", and said nothing to a screen reader
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.equal(READY, 'Your reel is ready. Press Play to watch it.', 'watch, not hear: the sound may be off (round 57)');
    assert.match(watch, /import \{ askAgainIn, askedToPlay, askToPlay, CANNOT_PLAY, endOf, LONG_NAME, readable, readReel, readyWords, showOf, steadyReady, stepOf, tellUnheard, waitingFor, wholeSentences, youIn \} from '\.\/reels\.js';/);
    const begin = /const begin = \(play, coming\) => \{([\s\S]*?)\n {2}\};/.exec(watch)[1];
    assert.match(begin, /const waited = Boolean\(stage\);/, 'only where the page was open while it was made');
    // and not where it plays by itself (below): Press Play said to someone already watching it
    assert.match(begin, /const asked = waited && pressed && may, itself = asked && [^\n]*\n {4}says\.textContent = waited && !itself \? readySaid : '';/);
    assert.match(begin, /if \(waited && !itself && show\.reel\.intro === INTRO\) show\.reel\.intro = readySaid;/, 'a reel with words of its own before Play keeps them');
    assert.ok(begin.indexOf('show.reel.intro = readySaid') < begin.indexOf('player.open('), 'before the player shows them');
  });

  it('tells only whoever made a reel that it is theirs when it is ready, not a friend who opened the link while it was made', () => {
    // bug hunt, 12 Dec 2026 (F4): Jo opened a link copied from the address bar during the wait, and was told "Your reel is ready"
    assert.equal(readyWords(true), READY);
    assert.equal(readyWords(false), 'Ready. Press Play to watch it.');
    assert.equal(READY_SENT, readyWords(false));
    assert.doesNotMatch(readyWords(false), /\byour\b/i);
    assert.ok(READY_SENT.length <= READY.length, 'no longer than the words the wait keeps room for');
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(watch, /const maker = [^\n]+\n[\s\S]*?let readySaid = readyWords\(maker\);/, 'chosen by whether this browser made it');
  });

  it('opens as its script will leave it: no flash of Play before the wait, nor of the wait before Play', () => {
    // round 108, 1536 x 730: half a second after Make my reel the reel's page showed a black screen, Play over it, its four
    // buttons on and the name Your reel; a quarter of a second later its script had hidden Play, switched them off, drawn Reelie
    // and put what was asked for in place of the name. A reel made already showed Play, then the wait, then Play again
    const page = (state, title = 'Tea') => sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reelstate: state, reeltitle: title, reelwho: 'Peter', here: 'on', mic: 'off' } });
    const player = (html) => /<div class="reel[^"]*">[\s\S]*?<\/noscript>\n<\/div>/.exec(html)[0];
    for (const state of ['queued', 'writing', 'recording', 'failed']) {
      const drawn = player(page(state));
      assert.match(drawn, /^<div class="reel is-waiting">/, state);
      assert.match(drawn, /<button class="reel-big" type="button" hidden>/, state);
      assert.equal((drawn.match(/<button class="reel-(back|play|next|sound|full)" type="button"[^>]* disabled>/g) ?? []).length, 5, `${state}: its four buttons, and the one to fill the screen, off`);
    }
    // and Stop under what the wait says, out of sight, for watch.js to show whoever asked for it while it is written (usability
    // test N1), saying what it stops: "Stop" over the picture read as losing the reel, and covered Reelie (16 Dec 2026)
    assert.match(player(page('writing')), /<button class="reel-full"[^\n]*\n {2}<\/div>/, 'nothing over the picture but the button to fill the screen');
    assert.match(player(page('writing')), /<div class="reel-words" aria-hidden="true">[^\n]*<\/div>\n {4}<button class="reel-stop" type="button" hidden>Stop and change my question<\/button>\n {2}<\/div>/);
    assert.equal(STOP_WORDS, 'Stop and change my question', 'what it does, so that whoever pressed Enter too soon knows their words are not lost');
    // what it says if it did not work goes where the wait's words go, and is no longer than they are while it writes, so the
    // line kept free under them for Stop stays free; the room is kept from the first where the page was drawn for whoever asked
    const longest = Math.max(...['writing', 'writing'].map((state, i) => waitingFor({ state, written: i ? 12 : 0 }).words.length));
    for (const words of Object.values(STOP_SAYS)) assert.ok(words.length <= longest, words);
    assert.ok(2 * longest <= ROOM.length, 'a line free under the longest of them, in the room a scene\'s longest caption keeps');
    const siteCss = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(siteCss, /\n\.reel-stop \{ grid-column: 1 \/ -1; justify-self: start; max-width: 100%; margin-top: calc\(var\(--u\) \* 3 - 1\.375rem \* 1\.45\);/, 'tucked into the last line of the words\' room');
    assert.match(siteCss, /\nhtml\[data-scripts\]\[data-made\] #watch\[data-state="writing"\] \.reel\.is-waiting:not\(\.is-full\) \.reel-stop\[hidden\] \{ display: block !important; visibility: hidden; \}/);
    assert.match(siteCss, /\n\.reel-words \{ grid-column: 1 \/ -1; display: grid; margin-top: 0\.3rem; font-size: 1\.375rem; line-height: 1\.45; \}/, 'the line Stop tucks into');
    // a name on two lines, come while it is written, keeps more room under it: over Stop, so the key is not a line lower as somebody goes to press it (24 December 2026)
    assert.match(siteCss, /\n\.reel\.is-waiting \.reel-cap:has\(> \.reel-stop\) \{ grid-template-rows: auto 1fr auto; \}/);
    // and kept as a reel starts, so nothing moves; but not under the sorry of one that could not be made, where it stood blank
    assert.match(readFileSync(root('site/js/watch.js'), 'utf8'), /\n {4}if \(state === 'failed' \|\| state === 'gone'\) stop\.remove\(\);\n {4}else stop\.hidden = !\(stoppable && state === 'writing'\);/);
    const made = player(page('ready'));
    assert.doesNotMatch(made, /reel-stop/, 'nothing to stop once it is made');
    assert.match(made, /^<div class="reel big-shown">/, 'the big Play over its picture, and the key under it plain, as player.js leaves it');
    assert.match(made, /<button class="reel-big" type="button">/);
    assert.doesNotMatch(made, / disabled>/);
    // the name it has while Claude writes it is out of sight, for whoever asked to see what they asked for there in its place
    assert.match(player(page('writing', 'Your reel')), /<p class="reel-title" data-naming>Your reel<\/p>/);
    assert.match(player(page('recording', 'Why tea goes cold')), /<p class="reel-title">Why tea goes cold<\/p>/);
    assert.match(player(page('ready', 'Your reel')), /<p class="reel-title">Your reel<\/p>/, 'a reel that kept that name');
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.reel-title\[data-naming\] \{ visibility: hidden; \}/);
    assert.match(css, /\n\.reel-screen \{ position: relative; background: linear-gradient\(#0b1220, #24476b\); \}/, 'the sky Reelie stands in, not black, till it is drawn, as every reel has (round 113)');
    assert.doesNotMatch(css, /\.reel-screen \{[^}]*background: #000/, 'black behind no reel\'s picture');
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(watch, /px\.sky\('#0b1220', '#24476b'\);/, 'the sky of the wait\'s own picture');
    assert.match(watch, /\n {2}const ready = holder\.dataset\.state === 'ready';\n {2}if \(!ready\) playable\(false\);/);
    assert.match(watch, /\n {2}name\.removeAttribute\('data-naming'\);/);
    assert.match(watch, /let waiting = !ready,/);
    assert.match(watch, /\n {2}if \(waiting\) requestAnimationFrame\(draw\);/, 'no wait drawn for a reel made already');
    // Play pressed before it has come plays it as it comes, and a reel the service cannot hand over waits after all
    assert.match(watch, /const go = [^\n]*\n[^\n]*\n {4}if \(player\.pressed\) player\.playPressed\(\);/, 'and Play pressed before it has come plays it as it comes (keepPress, player.js)');
    assert.match(watch, /if \(!waiting\) \{[^}]*\n {8}waiting = true;\n {8}playable\(false\);\n {8}requestAnimationFrame\(draw\);\n {6}\}/);
  });

  it('opens with what is under a reel made already there from the first, as its script would show it', () => {
    // round 108, 1536 x 730: as a made reel's page opened, what is under it came in four goes over half a second, Send, then
    // Make another reel, Too much to take in? and the day it is deleted, then Keep it between two that were there, and the
    // section under them moved down 169 pixels
    const foot = (values) => /<div class="watch-foot" data-quiet>[\s\S]*?\n {4}<\/div>\n/.exec(sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reeltitle: 'Tea', reelwho: 'Peter', here: 'on', ...values } }))[0];
    const unseen = (html, ...ids) => { for (const id of ids) assert.match(html, new RegExp(`id="${id}"[^>]* hidden>`), id); };
    const made = foot({ reelstate: 'ready' });
    assert.match(made, /<button class="btn btn-gold" type="button" data-send-it data-send="Tea">Send it<\/button>/);
    assert.doesNotMatch(made, /watch-video|Share video/, 'the video is what Send it sends on a phone, and in its panel on a computer');
    assert.match(made, /id="watch-keep"><span class="on">Save to Your reels<\/span><span>Take it off<\/span><\/button>/, 'as kept.js names them');
    assert.match(made, /<p class="watch-kept" id="watch-kept">Only people with this link can watch\.<\/p>/);
    assert.doesNotMatch(made, /watch-another|watch-again/, 'Make another is at its end, and the remakes are under the box beside it');
    assert.match(made, /id="watch-retry" href="\/#make" hidden>/);
    // a reel being made is not offered to send until it can be played (flow round 1216d, Tia: while its voice was added, the
    // big gold Send it under it was the one thing on a phone's screen asking for a press); what comes once it is made is
    // there, out of sight, keeping its room (round 126, Priya: it came as Peter's last line was recorded, and moved all under
    // it 169 pixels)
    const coming = (html, ...ids) => { for (const id of ids) assert.match(html, new RegExp(`id="${id}"[^>]* data-coming>`), id); };
    for (const state of ['queued', 'writing', 'recording']) {
      assert.match(foot({ reelstate: state }), /data-send="Tea" hidden>Send it/, state);
      coming(foot({ reelstate: state }), 'watch-keep', 'watch-kept');
      coming(foot({ reelstate: state, here: 'off' }), 'watch-keep', 'watch-kept');
    }
    assert.match(foot({ reelstate: 'failed' }), /data-send="Tea" hidden>Send it/);
    unseen(foot({ reelstate: 'failed' }), 'watch-keep', 'watch-kept');
    unseen(foot({ reelstate: 'gone' }), 'watch-keep', 'watch-kept');
    // the remakes, under the box beside it, come as the rest do
    const again = (values) => /<div class="mynotes-again" id="watch-again"[^>]*>/.exec(sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reeltitle: 'Tea', reelwho: 'Peter', here: 'on', ...values } }))[0];
    assert.equal(again({ reelstate: 'ready' }), '<div class="mynotes-again" id="watch-again">');
    assert.equal(again({ reelstate: 'recording' }), '<div class="mynotes-again" id="watch-again" data-coming>');
    assert.match(readFileSync(root('site/js/watch.js'), 'utf8'), /const again = document\.getElementById\('watch-again'\);[^\n]*\n {8}again\.hidden = false;\n {8}delete again\.dataset\.coming;/, 'and come, in their room, once it is made');
    for (const state of ['failed', 'gone']) assert.equal(again({ reelstate: state }), '<div class="mynotes-again" id="watch-again" hidden>', state);
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\n\.watch-foot \[data-coming\], #watch-again\[data-coming\] \{ visibility: hidden; \}/, 'the remakes beside it too, never pressed for a reel not yet made');
    // and they come in their places once it is made, Keep once Peter's last line is in; or go, if it is not made after all
    const script = readFileSync(root('site/js/watch.js'), 'utf8'), keeping = readFileSync(root('site/js/kept.js'), 'utf8');
    assert.match(script, /for \(const send of sends\) send\.hidden = false;\n[^\n]*\n[^\n]*\n {6}for \(const coming of document\.querySelectorAll\('\.watch-foot \[data-coming\]:not\(#watch-keep\)'\)\) \{ coming\.hidden = true; delete coming\.dataset\.coming; \}\n {6}document\.getElementById\('watch-kept'\)\.hidden = false;/);
    assert.match(script, /for \(const send of sends\) send\.hidden = true;[^\n]*\n {4}for \(const coming of document\.querySelectorAll\('\.watch-foot \[data-coming\], #watch-again\[data-coming\]'\)\) \{ coming\.hidden = true; delete coming\.dataset\.coming; \}/);
    assert.match(keeping, /show\(\);\n {4}button\.hidden = false;\n {4}delete button\.dataset\.coming;/);
    // Send it, out of sight but keeping its room (.watch-foot button[data-send][hidden]), comes as the reel can be played
    assert.match(script, /const soon = \['queued', 'writing'\]\.includes\(play\.state\) \|\| \(play\.state === 'recording' && !started && !play\.playable\);\n {4}\/\/ but Put it on my website comes with Save[^\n]*\n[^\n]*\n {4}if \(play\.state !== 'unreachable'\) for \(const send of sends\) send\.hidden = soon \|\| \(play\.state === 'recording' && 'website' in send\.dataset\);\n {4}if \(started\) \{/);
    // a service that does not write reels says the same
    assert.match(foot({ reelstate: 'ready', here: 'off' }), /<p class="watch-kept" id="watch-kept">/);
    assert.equal(again({ reelstate: 'ready', here: 'off' }), '<div class="mynotes-again" id="watch-again" hidden>');
    // and the remakes are there from the first too, for whoever made it, with Want one of your own? not: boot.js says who is
    // looking (the test of the box beside a reel)
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(watch, /\n {2}if \(maker\) document\.documentElement\.dataset\.made = 'yes';\n {2}else delete document\.documentElement\.dataset\.made;/, 'and its script says so again, as it knows');
  });

  it('moves nothing under the picture the moment it can be played, nor when its name comes', () => {
    // round 40, at 320: the words grew from two lines to three when it was ready ("This line is still being recorded. It plays
    // in a moment." and the longer captions take three; at 390, the captions), and what was asked for, on two lines, gave way to
    // the reel's name on one: everything under the picture moved down 28 pixels, and up 31
    const page = sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reelstate: 'writing', reeltitle: 'Your reel', reelwho: 'Peter', here: 'on', mic: 'off' } });
    const words = /<div class="reel-words" aria-hidden="true">([\s\S]*?)<\/div>/.exec(page)[1];
    assert.ok(words.endsWith(`<p data-wait>${READY}</p><p data-wait>${ROOM}</p><p data-wait>${STILL}</p>`), 'the wait keeps room for what the player says once it is ready, and for a scene\'s words, as for its own');
    // and the player keeps all the wait said, once the reel the page waited for opens: each sentence kept whole, its longest
    // ("Pixel Reel is adding the voice: scene 12 of 12. Not long now.") took a line more than any kept for a reel, and at
    // 1366 x 650 everything under the picture went up 31 pixels as the reel began (flow round, 16 Dec 2026)
    const kept = readFileSync(root('site/js/player.js'), 'utf8');
    assert.match(kept, /this\.waitRoom = \[\.\.\.this\.words\.children\]\.filter\(\(p\) => p\.hasAttribute\('data-wait'\)\);/);
    assert.match(kept, /\}\)\);\n {4}if \(this\.show\?\.waited\) this\.words\.append\(\.\.\.this\.waitRoom\);/, 'after the reel\'s own lines, in every setWords');
    assert.match(kept, /get lines\(\) \{ return \[\.\.\.this\.words\.children\]\.filter\(\(p\) => !p\.hasAttribute\('data-hush'\) && !p\.hasAttribute\('data-wait'\)\); \}/, 'never a line of the reel\'s: the one still being recorded is still the last');
    assert.ok(ROOM.length >= 66 && ROOM.split(' ').length > 12, 'as long as the longest a scene is given (12 words at most; the longest of the reels here, 68 letters)');
    const player = readFileSync(root('site/js/player.js'), 'utf8'), watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(player, /const kept = this\.show\.waited \? \[ROOM, STILL\] : this\.show\.coming \? \[STILL\] : \[\];\n {6}const own = \[reel\.intro, \.\.\.scenes\.map\(\(s, i\) => \(all \|\| this\.unsaid\.has\(i\) \? s\.say \?\? s\.caption : s\.caption\)\)\];\n[^\n]*\n {6}const ending = this\.show\.end \? \[''\] : \[\];\n {6}this\.setWords\(\[\.\.\.own, \.\.\.ending, \.\.\.this\.held, UNREACHED, \.\.\.kept\], 0, all\);/, 'and a reel it waited for keeps that room once it opens, even if Peter has finished; STILL last, where showWords looks for it');
    assert.match(watch, /player\.open\(Object\.assign\(show, \{ about: \{ \.\.\.play\.about, narrator: play\.narrator \}, lang: spoken, coming, waited \}\)\);/);
    for (const kept of [/name\.textContent = heading\.textContent;\n {2}player\.keepNameRoom\(name\.textContent\);/, /heading\.textContent = name\.textContent = title;\n {4}player\.keepNameRoom\(title\);/]) assert.match(watch, kept, 'every name it is given while it is made');
  });

  it('keeps the room of a long name until Claude names the reel, so its own name moves nothing when it comes', () => {
    // round 45, at 390: "How does a plane stay up?" took one line, "How to read your gas meter" two, and everything
    // under them moved down 31 pixels when it came
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(watch, /\n {2}if \(heading\.textContent === WRITING_TITLE\) player\.keepNameRoom\(LONG_NAME\);\n {2}const asked = /, 'from the first, before what was asked for');
    const titles = readdirSync(root('reels')).filter((name) => existsSync(root(`reels/${name}/reel.json`))).map((name) => JSON.parse(readFileSync(root(`reels/${name}/reel.json`), 'utf8')).title);
    assert.ok(titles.includes(LONG_NAME), 'a real reel\'s name');
    assert.ok(titles.every((title) => title.length <= LONG_NAME.length), 'the longest of the reels here');
  });

  it('keeps the room of the tallest name it has been given, before a reel opens and after', () => {
    // a pretend player: its names box is as tall as the lines of its name, each a line of 10 characters
    const cap = { style: { minHeight: '' }, classList: { add() {}, remove() {} }, getBoundingClientRect: () => ({ height: Math.ceil(title.textContent.length / 10) * 31 }) };
    const title = { textContent: 'Why do cats knead blankets?', offsetWidth: 300, parentElement: cap, getBoundingClientRect: () => cap.getBoundingClientRect() };
    const reelPlayer = Object.assign(Object.create(ReelPlayer.prototype), { title, time: { textContent: '' }, show: null, names: [] });
    reelPlayer.holdCaption();
    assert.equal(cap.style.minHeight, '', 'nothing to keep room for yet');
    reelPlayer.keepNameRoom(title.textContent);
    assert.equal(cap.style.minHeight, '93px', 'what was asked for: three lines');
    title.textContent = 'Why the sky is blue';
    reelPlayer.keepNameRoom(title.textContent);
    assert.equal(cap.style.minHeight, '93px', 'its own name, on two, leaves the room as it was');
    assert.equal(title.textContent, 'Why the sky is blue', 'and is what shows');
    reelPlayer.show = { reel: { title: 'Why the sky is blue', scenes: [{ title: 'Light' }, { title: 'Air' }] } };
    reelPlayer.holdCaption();
    assert.equal(cap.style.minHeight, '93px', 'and so it is once the reel opens');
    title.offsetWidth = 0;
    reelPlayer.holdCaption();
    assert.equal(cap.style.minHeight, '', 'but for a full screen, which has no names under its picture');
    // what the wait took, Stop's room under its words with it, is the reel's once it is ready, as long as the player is as wide
    title.offsetWidth = 300;
    const after = (show) => { title.textContent = 'Sky'; Object.assign(reelPlayer, { names: [], show: { reel: { title: 'Sky', scenes: [] }, ...show } }); reelPlayer.holdCaption(); return cap.style.minHeight; };
    assert.equal(after({ waited: true }), '93px');
    title.offsetWidth = 0; reelPlayer.holdCaption(); title.offsetWidth = 300;
    assert.equal(after({ waited: true }), '93px', 'back from a full screen too');
    assert.equal(after({}), '31px', 'one that was there when the page opened has only its own');
    cap.offsetWidth = 640;
    assert.equal(after({ waited: true }), '31px', 'nor on a phone since turned on its side');
  });

  it('has a reel\'s own words as big on a phone as on a computer, and the wait\'s and the player\'s own as they were', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8'), phone = css.slice(css.indexOf('@media (max-width: 40rem) {')), usual = /\n\.reel-words \{[^}]*font-size: ([\d.]+rem)/.exec(css)[1], all = /\n\.reel\.all-words \.reel-words \{ font-size: ([\d.]+rem)/.exec(css)[1];
    const own = [...phone.matchAll(/\n {2}:is\(\.watch, \.theatre\) \.reel(\.all-words)?:not\(\.is-waiting, \.is-full\) \.reel-words > p:not\(\[data-wait\], \[data-aside\]\) \{ font-size: clamp\(1em, [\d.]+vw, ([\d.]+rem)\); \}/g)].map(([, each, most]) => [Boolean(each), most]);
    assert.deepEqual(own, [[false, usual], [true, all]]);
  });

  it('gives a name that would take three lines beside its time the whole width, the time under it, where that takes less room', () => {
    // round P11 on a phone, Maureen: with the biggest letters at 360, "3. Read / left / to right" beside "0:19 / 0:39"
    // a pretend player: a name's lines hold 10 characters beside its time and 30 with the time under it, which takes a line of its own
    const classes = new Set();
    const lines = () => Math.ceil(title.textContent.length / (classes.has('time-under') ? 30 : 10));
    const cap = { style: { minHeight: '' }, classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name) },
      getBoundingClientRect: () => ({ height: (lines() + (classes.has('time-under') && time.textContent ? 1 : 0)) * 30 }) };
    const title = { textContent: '', offsetWidth: 300, parentElement: cap, getBoundingClientRect: () => ({ height: lines() * 30 }) };
    const time = { textContent: '' };
    const player = (name, names = []) => Object.assign(Object.create(ReelPlayer.prototype), { title, time, names, show: { reel: { title: name, scenes: [] }, line: { total: 39000 } } });
    title.textContent = 'How to read your gas meter';
    player('How to read your gas meter').holdCaption();
    assert.ok(classes.has('time-under'), 'three lines beside it, one under it with the time');
    assert.equal(cap.style.minHeight, '60px', 'the room that takes, not the 90 beside it');
    assert.equal(title.textContent, 'How to read your gas meter', 'and the name it showed shows again');
    title.textContent = 'Why the sky is blue';
    player('Why the sky is blue').holdCaption();
    assert.ok(!classes.has('time-under'), 'on two lines beside it, it stays there');
    assert.equal(cap.style.minHeight, '60px');
    // What was asked for, shown while the reel was made, has the room of a time beside it and one under it: kept beside it on
    // four lines while the reel's own names went under theirs, its room was more than the reel kept, and everything under the
    // picture went up 40 pixels as it began (320 x 700, the biggest letters: flow round 1216b, Kai)
    const asked = ['What makes the sky look blue to us?'];
    const waiting = Object.assign(Object.create(ReelPlayer.prototype), { title, time, names: asked, show: { waited: true } });
    waiting.holdCaption();
    assert.ok(classes.has('time-under'), 'a long name the page gave while the reel was made has the whole width too');
    assert.equal(cap.style.minHeight, '90px', 'two lines and the room of a time under them, not the 120 four lines beside it take');
    player('Why the sky is blue', asked).holdCaption();
    assert.ok(classes.has('time-under'));
    assert.equal(cap.style.minHeight, '90px', 'as the reel begins, nothing under the picture moves');
    const code = readFileSync(root('site/js/player.js'), 'utf8'), css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(code, /if \(under < most - 0\.5\) most = under;\n {6}else cap\.classList\.remove\('time-under'\);/);
    assert.match(css, /\n\.reel-cap\.time-under \{ grid-template-columns: minmax\(0, 1fr\); \}\n\.reel-cap\.time-under \.reel-time \{ text-align: left; \}/);
  });

  it('asks how far a reel has got often at first, then less and less, and never stops', () => {
    const minutes = (many) => many * 60_000, asks = (state, till, bare = false) => { let at = 0, n = 0; while (at < till) { at += askAgainIn(state, at, bare); n += 1; } return n; };
    assert.equal(askAgainIn('writing', 0, true), 1000, 'the first pictures picked for it come within a second or two');
    assert.equal(askAgainIn('writing', 0), 2000);
    assert.equal(askAgainIn('queued', minutes(1)), 2000, 'as long as nearly every reel takes');
    assert.equal(askAgainIn('writing', minutes(3), true), 5000);
    assert.equal(askAgainIn('unreachable', 0), 4000);
    for (const state of ['writing', 'queued', 'unreachable', undefined]) assert.equal(askAgainIn(state, minutes(600), true), 15_000, `${state}: still asked after ten hours`);
    assert.equal(askAgainIn('recording', minutes(9)), 2000, 'it may be playing already, and its next line must not come late');
    assert.ok(asks('writing', minutes(10), true) <= 220, 'ten minutes of being written was 600 asks');
    assert.ok(asks('queued', minutes(30)) <= 240, 'half an hour in line was 900');
    // the page counts from when the service last said something new of it, so each step of the making is asked after often at first
    const code = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(code, /if \(play\.state !== news\.state\) news = \{ state: play\.state, since: performance\.now\(\) \};\n {4}setTimeout\(look, askAgainIn\(play\.state, performance\.now\(\) - news\.since, /);
  });

  it('says which of the two jobs is being done, in a word for the screen and a plain sentence', () => {
    assert.deepEqual(waitingFor({ state: 'writing' }), { sign: 'WRITING', words: 'Writing\u00a0it: about half a minute.', part: 0 });
    assert.deepEqual(waitingFor({ state: 'writing', written: 0 }), waitingFor({ state: 'writing' }));
    assert.equal(waitingFor({ state: 'writing', written: 1 }).words, 'Writing\u00a0it: one\u00a0scene so far.');
    assert.equal(waitingFor({ state: 'writing', written: 4 }).words, 'Writing\u00a0it: 4\u00a0scenes so far.');
    // it counts what the page shows: five pictures drawn from scenes not yet finished are five scenes, not "one" (usability test, 12 Dec, N3)
    assert.equal(waitingFor({ state: 'writing', written: 1 }, 0, 5).words, 'Writing\u00a0it: 5\u00a0scenes so far.');
    assert.equal(waitingFor({ state: 'writing', written: 4 }, 0, 2).words, 'Writing\u00a0it: 4\u00a0scenes so far.');
    assert.equal(waitingFor({ state: 'writing' }, 0, 1).words, 'Writing\u00a0it: one\u00a0scene so far.');
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(watch, /const wait = waitingFor\(now, \(at - born\) \/ 1000, draws\.length\);/);
    assert.match(watch, /const wait = waitingFor\(\{ \.\.\.now, readyIn: steady\.readyIn \}, 0, draws\.length\);\n {6}if \(stop\?\.hidden === false && stopSays\) say\(stopSays\);\n {6}else say\(wait\.words, wait\.plain, wait\.sign\);/);
    assert.deepEqual(waitingFor({ state: 'queued', ahead: 0 }), { sign: 'WRITTEN', words: 'It is written. Pixel\u00a0Reel adds the\u00a0voice next.', part: 0.5 });
    assert.equal(waitingFor({ state: 'queued', ahead: 1 }).words, 'It is written. One\u00a0reel gets its voice first.');
    assert.equal(waitingFor({ state: 'queued', ahead: 3 }).words, 'It is written. 3\u00a0reels get their voice first.');
    // and for how long, where the last few reels say: the last of 47 waited half an hour, told only how many (launch day F10)
    assert.equal(waitingFor({ state: 'queued', ahead: 47, readyIn: 1810 }).words, 'It is written. 47\u00a0reels go first: about 30\u00a0minutes.');
    assert.equal(waitingFor({ state: 'queued', ahead: 1, readyIn: 33 }).words, 'It is written. One\u00a0reel goes first: about 35\u00a0seconds.');
    assert.deepEqual(waitingFor({ state: 'recording', lines: 6, recorded: 0 }), { sign: 'RECORDING', words: 'Pixel\u00a0Reel is adding the\u00a0voice: scene 1 of 6. Not long now.', plain: 'Pixel\u00a0Reel is adding the\u00a0voice: scene 1 of 6.', part: 0.5 });
    assert.deepEqual(waitingFor({ state: 'recording', lines: 6, recorded: 3 }), { sign: 'RECORDING', words: 'Pixel\u00a0Reel is adding the\u00a0voice: scene 4 of 6. Not long now.', plain: 'Pixel\u00a0Reel is adding the\u00a0voice: scene 4 of 6.', part: 0.75 });
    assert.deepEqual(waitingFor({ state: 'recording', lines: 6, recorded: 9 }), { sign: 'RECORDING', words: 'Pixel\u00a0Reel is adding the\u00a0voice: scene 6 of 6. Not long now.', plain: 'Pixel\u00a0Reel is adding the\u00a0voice: scene 6 of 6.', part: 1 }, 'never past the last scene');
    assert.deepEqual(waitingFor({ state: 'recording' }), { sign: 'RECORDING', words: 'Pixel\u00a0Reel is adding the\u00a0voice. Not long now.', part: 0.5 }, 'a recorder that does not say how far it has got, or not yet');
    // the bar never goes back: from where the voice begins, every line recorded moves it on (flow round 1216c, Jade, Sean and Priti)
    const parts = [{ state: 'queued' }, { state: 'recording' }, ...[0, 1, 2, 3, 4, 5].map((recorded) => ({ state: 'recording', lines: 6, recorded }))].map((play) => waitingFor(play).part);
    assert.deepEqual(parts.map((part) => Math.round(part * 100)), [50, 50, 50, 58, 67, 75, 83, 92]);
    // enough is recorded to play, and it waits only for pictures nobody had, which are being drawn
    assert.deepEqual(waitingFor({ state: 'recording', lines: 6, recorded: 2, drawing: 2 }), { sign: 'DRAWING', words: 'Drawing 2\u00a0pictures for it. Not long now.', part: 0.5 + 0.5 * 2 / 6 });
    assert.deepEqual(waitingFor({ state: 'recording', lines: 6, recorded: 6, drawing: 1 }), { sign: 'DRAWING', words: 'Drawing one\u00a0picture for it. Not long now.', part: 0.95 }, 'never the whole bar while it is not ready');
    assert.equal(waitingFor({ state: 'recording', lines: 6, recorded: 2, drawing: 0 }).sign, 'RECORDING');
    assert.deepEqual(waitingFor({ state: 'unreachable' }), { sign: 'ONE MOMENT', words: 'Trying to reach Pixel\u00a0Reel. One moment.', part: null });
  });

  it('fills the bar towards half way while Claude writes, and never reaches it by waiting', () => {
    const parts = [0, 5, 15, 30, 60, 600].map((waited) => waitingFor({ state: 'writing' }, waited).part);
    parts.forEach((part, i) => assert.ok(i === 0 || part > parts[i - 1], 'it only ever moves on'));
    assert.ok(parts[3] > 0.35 && parts.at(-1) < 0.5, `about ${parts[3].toFixed(2)} of the way after half a minute`);
    assert.equal(waitingFor({ state: 'writing' }, -3).part, 0);
    // each scene Claude has written moves it on for certain, however short the wait has been
    const scenes = [1, 2, 4, 6, 9].map((written) => waitingFor({ state: 'writing', written }, 1).part);
    scenes.forEach((part, i) => assert.ok(i === 0 || part >= scenes[i - 1]));
    assert.ok(scenes[0] > 0.1 && scenes[2] > 0.3 && scenes.at(-1) < 0.5, 'and still never past half way: the recording is the other half');
    assert.ok(waitingFor({ state: 'writing', written: 1 }, 600).part >= waitingFor({ state: 'writing', written: 1 }, 1).part, 'nor does it go back when the wait has been long');
  });

  it('keeps the room of the longest scene\'s name on a made reel\'s page before its script is there, and gives it back', () => {
    const page = (values) => sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reeltitle: 'Bees', reelwho: '', here: 'on', mic: 'off', ...values } });
    const reellongest = { name: '3. How a <hive> stays warm', time: '0:47 / 0:47', says: 'They huddle & shiver.' };
    assert.match(page({ reelstate: 'ready', reellongest }), /<div class="reel-cap has-room">[\s\S]*?<div class="cap-room" aria-hidden="true"><span class="cap-name"><span class="cap-two">3\. How a &lt;hive&gt;\nstays warm<\/span><span class="cap-all">3\. How a &lt;hive&gt; stays warm<\/span><\/span><span class="cap-time">0:47 \/ 0:47<\/span>/);
    // and of the longest of its words, once for the player and once for this: kept for a sentence of its own, a reel's page jumped 13 pixels on a phone (25 Dec 2026)
    assert.match(page({ reelstate: 'ready', reellongest }), /<p data-held>They huddle &amp; shiver\.<\/p>[\s\S]*?<span class="cap-words">They huddle &amp; shiver\.<\/span>/);
    assert.match(page({ reelstate: 'ready', reellongest: { ...reellongest, says: null } }), /<span class="cap-words">\w/);
    for (const values of [{ reelstate: 'ready' }, { reelstate: 'recording', reellongest }]) assert.doesNotMatch(page(values), /cap-room|has-room/, 'none where its names are not known, or it is still being made');
    const css = readFileSync(root('site/css/site.css'), 'utf8'), player = readFileSync(root('site/js/player.js'), 'utf8');
    // the letters a name and a time have, at both widths, or it wraps another way
    for (const [real, room] of [['.reel-title', '.cap-name'], ['.reel-time', '.cap-time']]) assert.equal(css.split(`\n${room} { font: `)[1].split(';')[0], css.split(`\n${real} { `)[1].split('font: ')[1].split(';')[0], room);
    assert.match(css, /\n {2}\.reel-title, \.cap-name \{ font-size: 1\.75rem; \}\n {2}\.reel-time, \.cap-time \{ font-size: 1\.25rem; \}\n {2}\.reel-words \{ font-size: 1\.1875rem; \}/);
    const big = /:is\(\.watch, \.theatre\) \.reel:not\(\.is-waiting, \.is-full\) \.reel-words > p:not\(\[data-wait\], \[data-aside\]\) \{ font-size: clamp\(1em, ([^)]+)\); \}/.exec(css);
    assert.ok(css.includes(`\n  .cap-words { font-size: clamp(1.1875rem, ${big[1]}); }`), 'and the letters its words have on a phone');
    assert.match(css, /\n\.reel-cap\.has-room \{ grid-template-rows: auto 1fr; \}/, 'after its words, which do not move');
    // a name of three lines beside its time has the whole width and the time under it (time-under): the page guessed it beside, and a friend's page moved a fifth of a phone's screen (25 Dec 2026)
    assert.match(css, /\n\.cap-room \{[^}]*display: flex; flex-wrap: wrap;[^}]*\}\n\.cap-name \{[^}]*flex: 1 1 auto; min-width: 0; \}\n\.cap-two \{ display: block; height: 0; overflow: hidden; white-space: pre; \}\n\.cap-all \{ display: block; width: 0; min-width: 100%; \}/);
    assert.equal(shapeOf("Boil it: £14.50, Mum's."), "Nnll lt: £00.00, mnm'n.", 'a page holds none of its reel\'s words');
    assert.deepEqual(['4. The water bill you can ignore', '2. Sun', 'Tea', '1. Llanfairpwllgwyngyll station'].map(inTwoLines), ['4. The water bill\nyou can ignore', '2.\nSun', 'Tea', '1. Llanfairpwllgwyngyll\nstation']);
    // and the name is the widest, not the one with most letters: this one went on two lines on a phone 375 wide, where the longer went on one
    assert.equal(widest(['1. The sky', '4. Blue bounces most', '5. So the sky is blue', '6. And sunsets?']), '4. Blue bounces most');
    assert.match(css, /\n\.cap-room \{[^}]*align-items: flex-start;/, 'level with its time: a line that shows nothing has no letters to stand on');
    assert.match(player, /this\.capRoom = find\('cap-room'\);/);
    assert.match(player, /if \(reel && this\.capRoom\) \{ cap\.classList\.remove\('has-room'\); this\.capRoom\.remove\(\); this\.capRoom = null; \}/, 'until the player has measured them all');
  });

  it('keeps the room a reel\'s words and name may need while it is made, so nothing under them moves as they come', () => {
    // a reel's page while it waits keeps room for all it may say, and two lines: at 1280 x 800 the frame grew 31 pixels as a
    // reel opened, and 69 with a long question, whose first 60 letters took two lines under the picture where a reel's name
    // keeps one (round 80, Lee: 38 at 1536 x 730)
    assert.doesNotMatch(sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reelstate: 'writing', reeltitle: 'Your reel', reelwho: 'Peter', here: 'on', mic: 'off' } }), /data-held/, 'none on a reel\'s own page');
    const player = readFileSync(root('site/js/player.js'), 'utf8'), watch = readFileSync(root('site/js/watch.js'), 'utf8'), css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(player, /this\.held = \[\.\.\.this\.words\.children\]\.filter\(\(p\) => p\.hasAttribute\('data-held'\)\)\.map\(\(p\) => p\.textContent\);/, 'the player keeps them once it opens');
    assert.match(player, /for \(const p of this\.lines\.slice\(own\.length \+ ending\.length, own\.length \+ ending\.length \+ this\.held\.length\)\) p\.setAttribute\('data-held', ''\);/, 'still marked');
    assert.match(css, /\n@media \(min-width: 62rem\) \{ \.reel-words:has\(> \[data-held\]\) \{ min-height: 2lh; \} \}\n@media \(max-width: 61\.99rem\) \{ :is\(#watch:not\(\[data-state="ready"\]\), \.embed-in\) \.reel-words > \[data-held\] \{ display: none; \} \}/, 'two lines, as a reel\'s page keeps while it waits, and only where the box stands beside the player');
    // what was asked for is the page's heading, whole, and written across the picture: under it, only that it is being made, in the room a long name keeps
    assert.match(watch, /if \(heading\.textContent === WRITING_TITLE\) player\.keepNameRoom\(LONG_NAME\);\n {2}const asked = [^\n]*\n {2}if \(asked\) \{\n {4}heading\.textContent = asked;\n {4}name\.textContent = MAKING;/, 'the page\'s heading has it whole');
    assert.equal(endAtWord('My energy bill has gone up and the'), 'My energy bill has gone up…', 'not "gone up and…"');
    for (const [text, short] of [['The bill, and', 'The bill…'], ['Why is my', 'Why is…'], ['Explain my plant', 'Explain my plant…'], ['And', 'And…'], ['Tea and toast. Or', 'Tea and toast…']]) assert.equal(endAtWord(text), short);
  });

  it('keeps the room it had for words once the reel can be played, so a reel of one-line words pulls nothing up', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.reel\.is-waiting \.reel-words, #watch:not\(\[data-state="ready"\]\) > \.watch-pair > \.reel \.reel-words \{ min-height: 2lh; \}/);
    assert.match(css, /\n\[data-state="ready"\] > \.watch-pair > \.reel\.is-waiting \.reel-words \{ min-height: 0; \}/, 'a page drawn once the reel was made keeps no room it would take back');
  });

  it('fills the bar under the picture as it goes, where the reel\'s scenes will be, and moves nothing once it is ready', () => {
    const watch = readFileSync(root('site/js/watch.js'), 'utf8'), css = readFileSync(root('site/css/site.css'), 'utf8');
    // one bar: the strip under the picture, where the player's bar is once the reel can be played; none drawn in the picture too
    assert.match(watch, /made = madeBar\(root\.querySelector\('\.reel-seek'\)\);\n {2}root\.addEventListener\('reelplay', made\.gone\);/);
    assert.match(watch, /if \(wait\.part !== null\) part = Math\.max\(part, wait\.part\);[^\n]*\n[\s\S]*?paintMaking\(px, [^\n]*\n {4}made\.show\(part\);/);
    assert.match(watch, /playable\(true\);\n {4}made\.done\(\);\n {4}const clips = /, 'done the moment it can be played');
    assert.match(readFileSync(root('site/js/making.js'), 'utf8'), /\nexport function paintMaking\(px, \{ t = 0, step = 0, words = '', things = \[\], draws = \[\], written = 0, recorded = 0, easel = new Easel\(\), still = false, me = null, alone = false \}\) \{/, 'no bar in the picture: it is not told how far it has got, and its strip is the pictures');
    // on a phone's player the strip is as tall and as long while waiting as once it plays, with the button to fill the
    // screen at its end from the start, off as the keys are (round 50: it joined the strip once ready, and the strip shrank)
    assert.match(css, /\n {2}html\[data-scripts\] \.reel:not\(\.is-full\):has\(> \.reel-screen > \.reel-full:not\(\[hidden\]\)\) \.reel-seek \{ height: calc\(2\.75rem - 2 \* var\(--u\)\); margin-right: 2\.75rem; \}\n {2}\.reel\.is-waiting:not\(\.is-sorry\):not\(\.is-full\) \.reel-full \{ display: grid; \}/);
    assert.match(css, /\n\.reel\.is-waiting \.reel-full, \.reel\.is-sorry \.reel-full \{ display: none; \}/, 'over the picture of a bigger player, it comes once it can be played, and moves nothing');
    assert.match(css, /\n\.reel-full:disabled \{ opacity: 0\.4; background: var\(--dusk\); cursor: default; \}/);
    assert.match(watch, /const keys = root\.querySelectorAll\('\.reel-keys button, \.reel-full'\);/, 'and it is off with them');
  });

  it('fills the bar to its end once the reel can be played, and then lets it go, rather than empty it', () => {
    // round 45, at 320: the bar was the player's, which starts empty, so at the ready moment it went from three quarters
    // full to empty, as if the making had gone backwards
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      const fakeSeek = () => {
        const seek = { kids: [], ownerDocument: { createElement: () => bar } };
        const bar = { className: '', style: {}, classes: new Set(), classList: { add: (name) => bar.classes.add(name) }, get isConnected() { return seek.kids.includes(bar); }, remove: () => { seek.kids = seek.kids.filter((kid) => kid !== bar); } };
        seek.append = (kid) => seek.kids.push(kid);
        return { seek, bar };
      };
      const { seek, bar } = fakeSeek(), made = madeBar(seek);
      assert.deepEqual([seek.kids, bar.className], [[bar], 'reel-seek-made'], 'a layer of its own, over the player\'s bar');
      made.show(0.75);
      assert.equal(bar.style.width, '75%');
      made.done();
      assert.equal(bar.style.width, '100%', 'done: filled to its end');
      mock.timers.tick(1399);
      assert.ok(!bar.classes.has('is-going'), 'and left so a moment');
      mock.timers.tick(1);
      assert.ok(bar.classes.has('is-going'), 'then it fades');
      mock.timers.tick(599);
      assert.ok(bar.isConnected);
      mock.timers.tick(1);
      assert.ok(!bar.isConnected, 'and is gone, leaving the player\'s bar');
      // pressed Play meanwhile, it goes at once, and nothing comes of it after
      const played = fakeSeek(), playing = madeBar(played.seek);
      playing.show(0.6);
      playing.done();
      playing.gone();
      assert.ok(!played.bar.isConnected);
      mock.timers.tick(5000);
      assert.ok(!played.bar.classes.has('is-going'));
      // a reel made when the page opened: the bar showed nothing, and has nothing to finish
      const ready = fakeSeek(), opened = madeBar(ready.seek);
      opened.done();
      assert.ok(!ready.bar.isConnected);
    } finally {
      mock.timers.reset();
    }
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.reel-seek-fill, \.reel-seek-made \{ position: absolute; inset: 0 auto 0 0; width: 0; background: var\(--gold\); \}/, 'drawn as the player\'s is');
    assert.match(css, /\n\.reel-seek-made \{ transition: width 0\.4s ease-out, opacity 0\.6s ease-in; \}\n\.reel-seek-made\.is-going \{ opacity: 0; \}/, 'fading in the time it is given (GOING_MS)');
    assert.match(readFileSync(root('site/js/watch.js'), 'utf8'), /\nconst GOING_MS = 600;/);
  });

  it('starts a reel by itself only for someone at the page, and otherwise waits with its Play and a soft chime', () => {
    // 12 Dec 2026 usability test: Sam was draining pasta and came back to two thirds of the reel gone; Maureen was startled
    // a minute, not 20 seconds: the wait says about half a minute, and Tia, who waited as told, was asked to press Play (16 Dec 2026)
    assert.equal(WATCHED_MS, 60000);
    assert.ok(watched(1000, 1000 + 35000), 'Make it pressed 35 seconds ago, and the reel ready: someone waited for it');
    assert.ok(watched(1000, 1000 + 59999), 'pressed, scrolled or typed in under a minute ago: someone is there');
    assert.ok(!watched(1000, 1000 + 60000), 'not for a minute: nobody is');
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(watch, /for \(const kind of \['pointerdown', 'keydown', 'wheel', 'scroll', 'input'\]\) addEventListener\(kind, touch, \{ capture: true, passive: true \}\);/);
    assert.match(watch, /const asked = waited && pressed && may, itself = asked && returns\(\) && \(document\.hidden \|\| watched\(touched, performance\.now\(\)\)\);/, 'a hidden tab still waits to be looked at, and then plays, where it is an ordinary question (come-back.test.js)');
    assert.match(watch, /says\.textContent = waited && !itself \? readySaid : '';/, 'waiting, it says Press Play, as a reel not asked for does');
    assert.match(watch, /else if \(itself\) come\(\);[^\n]*\n {4}else if \(asked && !document\.hidden\) chime\(\);\n/, 'and chimes only where it would have played its sound anyway');
    // the chime: two quiet notes, its sound let go after
    const made = [];
    class Sound {
      constructor() { this.currentTime = 2; this.destination = {}; made.push(this); this.notes = []; }
      resume() { return Promise.resolve(); }
      close() { this.closed = true; return Promise.resolve(); }
      createGain() { const ramps = []; return { gain: { setValueAtTime: (v) => ramps.push(v), exponentialRampToValueAtTime: (v) => ramps.push(v) }, ramps, connect: (to) => to }; }
      createOscillator() { const note = { frequency: {}, connect: (to) => to, start: (at) => { note.at = at; }, stop: () => {} }; this.notes.push(note); return note; }
    }
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      chime(Sound);
      assert.equal(made.length, 1);
      assert.deepEqual(made[0].notes.map((note) => [note.type, note.frequency.value]), [['sine', 660], ['sine', 990]], 'two soft notes going up');
      assert.ok(made[0].notes[1].at > made[0].notes[0].at);
      mock.timers.tick(1500);
      assert.ok(made[0].closed, 'and the sound is let go');
      // and none where the sound was turned off, for that reel or any before it: it rang out all the same (24 Dec 2026)
      const page = globalThis.document;
      globalThis.document = { documentElement: { dataset: { sound: 'off' } } };
      try { chime(Sound); } finally { if (page === undefined) delete globalThis.document; else globalThis.document = page; }
      assert.equal(made.length, 1, 'no chime with the sound off');
    } finally {
      mock.timers.reset();
    }
    assert.doesNotThrow(() => chime(undefined), 'a browser with no way to make one: no chime');
    assert.doesNotThrow(() => chime(class { constructor() { throw new Error('not allowed'); } }));
  });

  it('offers a way back from a reel that could not be made', () => {
    assert.match(html.reel, /<a class="btn btn-gold" id="watch-retry" href="\/#make" hidden>Try something else<\/a>/);
    // and a way back to the box from a reel that did work, at its end, for whoever made it (the test of its end, above)
    assert.match(html.reel, /<a class="btn btn-paper" href="\/#make" data-another>Make another<\/a>/);
    assert.doesNotMatch(html.reel, /watch-another/, 'not under it as well: one way, where the reel ends');
  });
});

describe('what is said about playing with no internet', () => {
  it('promises only what is kept: the pages, and a made reel only once Save is pressed', () => {
    // a made reel's page and its play.json are no-store, so the service worker keeps them only through Save (site/js/kept.js)
    const phone = JSON.parse(readFileSync(root('reels/site-phone/reel.json'), 'utf8')).scenes.map((scene) => `${scene.caption} ${scene.say}`).join(' ');
    for (const words of [html.home, html.app, html.offline, phone]) {
      assert.doesNotMatch(words, /every reel you watch|reels you watch there still play|reels you've watched there|Pages you have opened before still work\.<\/p>/);
    }
    assert.match(html.offline, /Pages you have opened before still work\. So does a reel you saved to Your reels\./);
  });
});

describe('passing a reel on', () => {
  const link = 'https://reels.example/r/abc';
  const copies = (works) => { const copied = []; return { copied, copy: async (text) => { copied.push(text); return works; } }; };

  it('opens the phone\'s own way of sending, with the title and the link, and says nothing more', async () => {
    const shared = [], { copied, copy } = copies(true);
    assert.equal(await sendReel('Your gas bill', link, { share: async (what) => { shared.push(what); }, copy }), 'shared');
    assert.deepEqual(shared, [{ title: 'Your gas bill', text: 'Your gas bill, as a pixel reel. Press Play.', url: link }]);
    assert.deepEqual(copied, []);
    await sendReel('Why do cats purr?', link, { share: async (what) => { shared.push(what); }, copy });
    assert.equal(shared.at(-1).text, 'Why do cats purr? A pixel reel. Press Play.', 'a title that is a question ends its own sentence');
    for (const title of ['Pay by 3 May!', 'What "free" means.', 'Is it "safe?"']) assert.equal(sendWords(title), `${title} A pixel reel. Press Play.`);
    assert.equal(sendWords('Pixel Reel'), 'A pixel reel. Press Play.', 'and one that is not to be named');
    assert.equal(sentWords('shared', link), '');
  });

  it('says nothing when they change their mind, and copies the link if sending fails', async () => {
    const stopped = Object.assign(new Error('no'), { name: 'AbortError' }), { copied, copy } = copies(true);
    assert.equal(await sendReel('A reel', link, { share: async () => { throw stopped; }, copy }), 'stopped');
    assert.deepEqual(copied, []);
    assert.equal(sentWords('stopped', link), '');
    assert.equal(await sendReel('A reel', link, { share: async () => { throw new Error('not allowed'); }, copy }), 'copied');
    assert.deepEqual(copied, [link]);
  });

  it('copies the link on a computer, and gives it in words if that cannot be done', async () => {
    assert.equal(await sendReel('A reel', link, copies(true)), 'copied');
    assert.equal(await sendReel('A reel', link, copies(false)), 'failed');
    assert.equal(sentWords('copied', link), 'Link copied. Now paste it into an email or a message.', 'that it did, and what to do next, under the button');
    assert.equal(sentWords('failed', link), `That did not copy. The link is ${link}`);
  });

  it("says what Send it did at a reel's end in its panel, over the page, not under it", () => {
    // the words under the reel may be off the screen when the end's button is pressed: it said Link copied, and nothing said
    // what next; then the end said it under Copy link, in room kept for it. Send it opens its panel there (sendit.js)
    const reel = readFileSync(root('site/pages/reel.html'), 'utf8'), css = readFileSync(root('site/css/site.css'), 'utf8'), send = readFileSync(root('site/js/send.js'), 'utf8');
    assert.doesNotMatch(reel, /end-sent/);
    assert.doesNotMatch(css, /reel-end-sent/);
    // an example's Copy link still copies, on a phone too, where another Send hands the link to the phone, and keeps its room
    assert.match(send, /share = \(\) => \(button\.hasAttribute\('data-copy-link'\) \? null : phoneShare\(\)\);/);
    assert.match(send, /if \(says\?\.hasAttribute\('data-room'\)\) says\.dataset\.room = share\(\) \? '' : sentWords\('copied'\);/);
    assert.match(send, /for \(const button of document\.querySelectorAll\('button\[data-send\]:not\(\[data-send-it\]\)'\)\) \{/, 'never Send it, which is sendit.js\'s');
  });

  it('keeps room under a made reel for what Save says, from the first', () => {
    // said, Now paste the link moved Too much to take in? and the small print 35 pixels down on a computer (round 75, Jo); Send
    // it says what it did in its panel, so the room is Save's, as tall as the longest it says (KEPT_HERE_SAYS, kept.js)
    const reel = readFileSync(root('site/pages/reel.html'), 'utf8'), css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(reel, /<button class="btn btn-gold" type="button" data-send-it data-send="\{\{reeltitle\}\}"\{\{sendshown\}\}>\{\{sendsays\}\}<\/button>/);
    assert.match(reel, /<div class="foot-says" data-room="\{\{keeproom\}\}">\s*<p class="watch-sent" id="watch-keep-says" role="status"><\/p>\s*<\/div>/);
    assert.equal(KEPT_HERE_SAYS, 'Saved. It plays here with no internet.', 'the room, as the service writes it');
    assert.match(html.reel, /data-room="Saved\. It plays here with no internet\."/);
    assert.match(css, /\n\.watch-sent:empty \{ display: none; \}\n/, 'no room otherwise: a phone hands the link on, and says nothing');
    assert.match(css, /\n\.watch-sent\[data-room\]:not\(\[data-room=''\]\):empty \{ display: block; \}/);
    assert.match(css, /\n\.watch-sent\[data-room\]:empty::before \{ content: attr\(data-room\); visibility: hidden; \}/, 'the words themselves, unseen');
    // one over another, so the room is as tall as the tallest: said in place of the room, one line of Making the video where
    // the room took two pulled all under it 54 pixels up on a phone
    assert.match(css, /\n\.foot-says \{ display: grid; \}\n\.foot-says > \.watch-sent, \.foot-says\[data-room\]::before \{ grid-area: 1 \/ 1; \}\n/, 'one place for them all');
    // and the room is kept under whatever is said, not only while nothing is: Taken off this computer, one line where the
    // room was two, pulled all under it 27 pixels up on a phone at 390 x 844 (round U5)
    assert.match(css, /\n\.foot-says\[data-room\]::before \{ content: attr\(data-room\); visibility: hidden; font-weight: 700; \}/);
  });

  it('gives what Keep says under a made reel one place whatever is said, beside the buttons where there is room, under them all where they go one under the other', () => {
    // round 149, Maureen, with Chrome's letters at Very large: the buttons one under the other, Now paste the link came 250
    // pixels under Send, past the foot of the screen; and a short line sat beside the last button where it fitted, a long one
    // under them, so Keep moved Too much to take in? 35 pixels down in OpenDyslexic at 1280 x 800, and taking it off 57 up.
    const css = readFileSync(root('site/css/site.css'), 'utf8'), row = '\\.watch-foot > \\.row:has\\(> \\.foot-says\\)';
    // round U5, Dev and Maureen at 1280 x 800: on a row of its own, Saved in Your reels was under the foot of the screen
    assert.match(css, /\n\.watch-foot > \.row > \.foot-says \{ flex: 1 1 18rem; min-width: 0; \}/, 'its width its own, never its words\'');
    // Kit's tablet, held upright: at 600 and 680 wide it took two thirds of the row from Save and Put it on my website, and had nothing in it
    assert.match(css.slice(css.indexOf('.foot-says { flex: 1 1 18rem;')), /\n@container \(width < 40rem\) \{ \.watch-foot > \.row > \.foot-says \{ flex-basis: 100%; \} \}/, 'and after it, or it would not win');
    assert.match(css, /\n\.watch-in\[data-away\] > \.watch-foot > \.row > \.foot-says \{ display: none; \}/);
    // Save comes before Put it on my website, for everybody the second button though few have a website (23 Dec 2026), and the
    // room after both: between two buttons it was an empty band on a phone
    const page = readFileSync(root('site/pages/reel.html'), 'utf8'), at = ['data-send-it', 'id="watch-keep"', 'data-website=', 'class="foot-says"'].map((one) => page.indexOf(one));
    assert.ok(at.every((one, i) => one > (at[i - 1] ?? 0)), `Send it, Save, Put it on my website, then what Save says: ${at}`);
    assert.doesNotMatch(css, new RegExp(`${row}[^{]*\\{ order:`), 'and on a phone in the same order, which the keyboard goes by too');
    assert.doesNotMatch(readFileSync(root('site/pages/watch.html'), 'utf8'), /id="watch-keep-says"/, 'not an example\'s Send, alone in its row, its words beside it where they fit');
    // on a phone Send it is a row wide, and the two few people want at once are side by side under it, one under another only where
    // the reader's letters leave no room: three rows of buttons put the box that makes another off the screen (23 Dec 2026)
    const phone = [...css.matchAll(/\n@container \(width < 40rem\) \{([^@]*?)\n\}/g)].map(([, rules]) => rules).find((rules) => rules.includes('[data-website]')) ?? '';
    assert.match(phone, /\n {2}\.watch-foot > \.row:has\(> \[data-website\]\) > \.btn \{ width: 100%; \}\n {2}\.watch-foot > \.row > :is\(#watch-keep, \[data-website\]\) \{ flex: 1 1 7rem; align-self: stretch; width: auto; min-width: min-content; min-height: 3rem;/, 'and no smaller than a thumb');
  });

  it('says one thing at a time under the reel, the latest, so Keep after Send moves nothing', () => {
    // round 123, Lee: Keep pressed after Send said its words on a line of their own under Send's, and Too much to take in?
    // and the small print moved down 35 pixels at 1366 x 650 and 1536 x 730
    const line = (text = '', kind = 'watch-sent') => ({ textContent: text, classList: { contains: (name) => name === kind } });
    const sent = line('Link copied. Now paste it into an email or a message.'), keep = line(), other = line('Too much to take in?', 'label');
    const row = { children: [other, sent, keep] };
    for (const one of [sent, keep, other]) one.parentElement = row;
    sayInRow(keep, 'Saved. It plays here with no internet.');
    assert.deepEqual([sent.textContent, keep.textContent, other.textContent], ['', 'Saved. It plays here with no internet.', 'Too much to take in?']);
    sayInRow(sent, 'Link copied. Now paste it into an email or a message.');
    assert.deepEqual([sent.textContent, keep.textContent], ['Link copied. Now paste it into an email or a message.', ''], 'and Copy link after Save');
    sayInRow(sent, '');
    assert.equal(sent.textContent, '', 'nothing said, as when a phone has handed the link on: nothing else emptied');
    assert.doesNotThrow(() => sayInRow({ textContent: '' }, 'alone'), 'a line in no row');
    const kept = readFileSync(root('site/js/kept.js'), 'utf8');
    assert.doesNotMatch(kept, /says\.textContent =/, 'every word Keep says, through sayInRow');
    assert.equal(kept.match(/sayInRow\(says, /g).length, 6);
  });

  it('says Link copied under the button, not on it, the theatre\'s too', () => {
    // 11 December 2026: Send it to someone said Link copied on the button for four seconds, over a line saying what next
    const send = readFileSync(root('site/js/send.js'), 'utf8'), theatre = readFileSync(root('site/js/theatre.js'), 'utf8');
    assert.match(send, /const words = sentWords\(how, url\);\n {6}sayInRow\(says, words\);/);
    assert.match(theatre, /sent\.textContent = how === 'copied' \? 'Link copied\.' : sentWords\(how, url\);/, 'short, in the room the theatre has');
    assert.match(theatre, /const how = await sendReel\(player\.show\?\.reel\.title \?\? 'A pixel reel', url\);/, 'and it copies, on a phone too');
    assert.match(theatre, /send\.hidden = !pages\.includes\(name\);\n {4}sent\.textContent = '';/, 'said of one reel, not of the next');
    for (const words of [send, theatre]) assert.doesNotMatch(words, /sayOnButton|textContent = 'Link copied'/);
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.theatre-foot \.theatre-sent \{ flex: 1 1 0; min-width: min-content; [^}]*\}\n\.theatre-foot \.theatre-sent:empty \{ display: none; \}/, 'beside the button: under it, the theatre grew taller than the screen');
    assert.match(css, /\n {2}\.theatre-foot #theatre-send:not\(\[hidden\]\) \+ \.theatre-sent:empty \{ display: block; min-height: 1lh; \}/, 'and on a phone, where it is a row of its own, its room kept');
    assert.match(html.home, /id="theatre-send" hidden>Copy link<\/button>\n\s*<p class="theatre-sent" id="theatre-sent" role="status"><\/p>\n\s*<a class="btn btn-gold"/);
  });

  it('has its button on a reel\'s page from the start, with room for what it says, and out of sight where there are no scripts to work it', () => {
    // round 108, 1536 x 730: Send came once the scripts had run, and the room for Now paste the link after it, and an example's
    // page moved the words under Send down 18 pixels, at the foot of the first screen
    assert.match(html.reel, /<button class="btn btn-gold" type="button" data-send-it data-send="Tea">Send it<\/button>/);
    assert.match(readFileSync(root('site/pages/watch.html'), 'utf8'), /<button class="btn btn-gold" type="button" data-copy-link data-send="\{\{reeltitle\}\}" data-says="#watch-sent">Copy link<\/button>/, 'and an example\'s');
    for (const page of Object.values(html)) assert.doesNotMatch(page, /Send it to someone|Keep it on this/, 'the old words nowhere');
    for (const page of Object.values(html)) assert.doesNotMatch(page, /<button [^>]*data-send="[^"]*"[^>]* hidden>/, 'none waits for the scripts to be seen');
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\nhtml:not\(\[data-scripts\]\) :is\(button\[data-send\], button\[data-website\], \.foot-keys\), html:not\(\[data-scripts\]\) \.reel-full \{ display: none !important; \}/, 'without the scripts it could not send, nor copy the lines for a website, and the foot\'s two keys opened nothing');
    assert.match(html.reel, /<button class="btn btn-paper" type="button" data-website="Tea">Put it on my website<\/button>/, 'which is there from the start too');
    // and a reel's page being made, or that could not be made, keeps its Send out of sight as it wakes
    assert.match(readFileSync(root('site/js/watch.js'), 'utf8'), /\n {2}if \(\['queued', 'writing', 'recording', 'failed'\]\.includes\(holder\.dataset\.state\)\) for \(const send of sends\) send\.hidden = true;/);
  });
});

describe('the reading ruler', () => {
  it('sits with its middle on the pointer, and never off the screen', () => {
    assert.equal(rulerTop(400, 80, 800), 360);
    assert.equal(rulerTop(5, 80, 800), 0, 'at the top');
    assert.equal(rulerTop(799, 80, 800), 720, 'at the foot');
  });

  it('on a line of words, holds whole lines with the one read in the middle, and its edges between lines', () => {
    // round 157, Maureen: one depth for every size of words put its edges through the lines above and below
    const lines = { middle: 387, step: 41.6 }, { top, height } = rulerBand(400, 104, 800, lines, 3);
    assert.deepEqual({ top, height }, { top: 323, height: 128 }, 'three lines of the usual words, as near its depth as goes');
    const between = (at) => Math.abs(Math.round((at - lines.middle) / lines.step - 0.5) - ((at - lines.middle) / lines.step - 0.5)) * lines.step;
    for (const edge of [top + 1.5, top + height - 1.5]) assert.ok(between(edge) < 1, `the edge at ${edge} is where one line meets the next`);
    assert.deepEqual(rulerBand(300, 104, 800, { middle: 300, step: 96 }), { top: 252, height: 96 }, 'one line of a headline');
    assert.deepEqual(rulerBand(300, 104, 800, { middle: 300, step: 28 }), { top: 258, height: 84 }, 'three of small words');
    assert.deepEqual(rulerBand(10, 104, 800, { middle: 20, step: 41.6 }), { top: 0, height: 125 }, 'never off the screen');
    assert.deepEqual(rulerBand(400, 104, 800), { top: 348, height: 104 }, 'off the words, the usual band on the pointer');
  });

  it('puts each edge where it cuts no words across the page, near where it was, never past its limits', () => {
    // round 157, Maureen: lines of whole words still had the column beside them, and the next paragraph, cut through
    const words = [[100, 130], [142, 172], [120, 150]];   // two lines on the left, one on the right between them
    assert.equal(edgeBetween(200, words, { edge: 3, reach: 40 }), 200, 'where it cuts nothing, it stays');
    assert.equal(edgeBetween(128, words, { edge: 3, reach: 40 }), 98.5, 'clear of all three, the nearest way: over the top of the highest');
    assert.equal(edgeBetween(128, words, { edge: 3, reach: 50, low: 110 }), 173.5, 'or under them all, where it may not go higher');
    assert.equal(edgeBetween(128, words, { edge: 3, reach: 10 }), 131.5, 'and where nowhere near is clear, the nearest that cuts fewest');
    assert.equal(edgeBetween(128, words, { edge: 3, reach: 2 }), 128, 'staying where it was when nothing near cuts fewer');
    // the home page: between the headline and the line read, Play in the player beside them; either way it cuts one
    assert.equal(edgeBetween(320, [[256, 352, 2], [336, 372]], { edge: 3, reach: 60, high: 368 }), 353.5, 'rather beside what is read than in its column');
  });

  it('is on every page, out of sight and off until it is chosen in Easier reading', () => {
    for (const name of pages) {
      assert.match(html[name], /<div class="ruler" aria-hidden="true" hidden><\/div>/, name);
      const picks = [...html[name].matchAll(/<input type="radio" name="ruler" value="([a-z]+)"( checked)?>/g)].map((found) => [found[1], Boolean(found[2])]);
      assert.deepEqual(picks, [['off', true], ['on', false]], name);
    }
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\.ruler \{[^}]*pointer-events: none;/, 'and nothing can press it, so it never gets in the way of a press');
  });
});

describe("Peter's pace", () => {
  it('has a slower and a quicker rate either side of the usual one', () => {
    assert.ok(PACES.slow < 1 && PACES.usual === 1 && PACES.quick > 1);
    assert.equal(rateOf('slow'), PACES.slow);
    assert.equal(rateOf(undefined), 1);
    assert.equal(rateOf('ludicrous'), 1, 'an odd name is the usual pace');
  });

  it("runs the reel's clock slower or quicker than the wall's, without a jump when the rate changes", () => {
    let wall = 1000;
    const clock = pacedClock({ now: () => wall });
    assert.equal(clock.now(), 0);
    wall += 2000;
    assert.equal(clock.now(), 2000, 'at the usual pace a second is a second');
    clock.setRate(0.5);
    assert.equal(clock.now(), 2000, 'changing the rate does not move the clock');
    wall += 2000;
    assert.equal(clock.now(), 3000, 'read at half the pace, two seconds on the wall is one of the reel');
    clock.setRate(2);
    wall += 1000;
    assert.equal(clock.now(), 5000);
    assert.equal(clock.rate, 2);
  });

  it("waits a timer's time on the reel's clock", () => {
    const waits = [], cleared = [];
    const clock = pacedClock({ now: () => 0, set: (fn, ms) => { waits.push(ms); return waits.length; }, clear: (id) => cleared.push(id) });
    clock.timer.set(() => {}, 1000);
    clock.setRate(0.8);
    const id = clock.timer.set(() => {}, 1000);
    clock.setRate(1.25);
    clock.timer.set(() => {}, 1000);
    assert.deepEqual(waits, [1000, 1250, 800]);
    clock.timer.clear(id);
    assert.deepEqual(cleared, [2]);
  });

  it('can have every word he says written under the pictures, chosen in Easier reading', () => {
    for (const name of pages) {
      const picks = [...html[name].matchAll(/<input type="radio" name="words" value="([a-z]+)"( checked)?>/g)].map((found) => [found[1], Boolean(found[2])]);
      assert.deepEqual(picks, [['few', true], ['all', false]], name);
    }
    // the player reads the choice from <html data-words>, and writes each scene's "say" in place of its caption
    const player = readFileSync(root('site/js/player.js'), 'utf8');
    assert.match(player, /const all = document\.documentElement\.dataset\.words === 'all';/, 'and only from there: the Sound key changes nothing but the sound');
    for (const name of ['pixel-reel', 'gas-meter']) {
      const reel = parseReelJson(readFileSync(root(`reels/${name}/reel.json`), 'utf8'));
      assert.ok(reel.scenes.some((scene) => (scene.say ?? scene.caption).length > scene.caption.length), `${name} has more to say than its captions`);
    }
  });

  it('is chosen in Easier reading, on every page, and starts as usual', () => {
    for (const name of pages) {
      const picks = [...html[name].matchAll(/<input type="radio" name="pace" value="([a-z]+)"( checked)?>/g)].map((found) => [found[1], Boolean(found[2])]);
      assert.deepEqual(picks, [['slow', false], ['usual', true], ['quick', false]], name);
      for (const [value] of picks) assert.ok(value in PACES, `${value} is a pace the players know`);
    }
  });
});

it('takes the bow off a reel that has ended, for the last picture again, as its page says who to ring', () => {
  const gone = [], player = { show: { after: { lasts: 2 } }, root: { classList: { remove: (...names) => gone.push(...names) } }, painted: 0, paint() { this.painted++; } };
  ReelPlayer.prototype.dropAfter.call(player);
  ReelPlayer.prototype.dropAfter.call(player);
  assert.deepEqual([player.show.after, gone, player.painted], [null, ['has-after', 'end-plain'], 1], 'drawn once, and nothing done where there is none');
  assert.equal(ReelPlayer.prototype.after.call(Object.assign(player, { player: { ended: true } }), 0), false);
  ReelPlayer.prototype.dropAfter.call({ show: null });
});

describe('what a reel offers at its end, taller than its picture', () => {
  // a picture from 100 to 246 on a 320 phone, the bar under it to 290, the reel's title under that
  const at = (top, bottom = top + 20, left = 0) => { const classes = new Set(); return { classes, classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) }, getBoundingClientRect: () => ({ top, bottom, left }) }; };
  const reel = (natural, hidden = false) => {
    const screen = { offsetHeight: 146, getBoundingClientRect: () => ({ top: 100, bottom: 246, left: 0, right: 260 }) };
    const end = { hidden, style: { minHeight: '' }, parentElement: screen,
      get offsetHeight() { return Math.max(natural, parseFloat(this.style.minHeight) || 0); },
      getBoundingClientRect() { return { top: 100, bottom: 100 + this.offsetHeight }; } };
    const keys = at(380);
    return { end, root: at(80), seek: at(246, 290), title: at(301), time: at(301), words: at(330), playKey: { parentElement: keys } };
  };
  const mark = (r) => (ReelPlayer.prototype.markEndOver.call(r), r);

  it('reaches on to the foot of the bar under the picture, rather than cut through it beside where the full screen button was', () => {
    const r = mark(reel(167));
    assert.equal(r.end.style.minHeight, '190px');
    assert.ok(r.root.classes.has('end-over'));
    assert.ok(r.seek.classes.has('is-under'), 'the bar it lies over goes, as the words under it do');
    assert.ok(!r.title.classes.has('is-under'), 'and what is under the bar stays');
    r.end.parentElement.offsetHeight = 200;   // a wider picture (a phone turned on its side), where its words fit
    mark(r);
    assert.equal(r.end.style.minHeight, '', 'the room it took over the bar is not kept, so it measures its own words again');
    assert.ok(!r.root.classes.has('end-over') && !r.seek.classes.has('is-under'));
  });

  it('is as tall as its own words where they reach further, and measures them afresh each time', () => {
    const r = mark(reel(243));
    assert.equal(r.end.style.minHeight, '190px', 'no taller than they make it');
    assert.ok(r.title.classes.has('is-under'));
    r.end.hidden = true;
    mark(r);
    assert.equal(r.end.style.minHeight, '', 'gone once it is');
    assert.ok(!r.root.classes.has('end-over') && !r.seek.classes.has('is-under'));
  });

  it('leaves the bar alone where it fits in the picture', () => {
    const r = mark(reel(140));
    assert.equal(r.end.style.minHeight, '');
    assert.ok(!r.root.classes.has('end-over') && !r.seek.classes.has('is-under'));
  });

  it('offers Watch it again only where it lies over the buttons, whose Again says the same', () => {
    assert.ok(!mark(reel(140)).root.classes.has('keys-under'), 'in the picture, the buttons are in sight under it');
    assert.ok(!mark(reel(243)).root.classes.has('keys-under'), 'over the words but short of the buttons');
    const r = mark(reel(300));
    assert.ok(r.root.classes.has('keys-under') && r.playKey.parentElement.classes.has('is-under'), 'over the buttons: it is the way to watch again');
    r.end.hidden = true;
    assert.ok(!mark(r).root.classes.has('keys-under'));
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\n\.reel:not\(\.keys-under\) \.reel-end \[data-again\] \{ display: none; \}/);
    // measured again when the letters change, as the words over the end take more room or less in a picture as it was
    const player = readFileSync(root('site/js/player.js'), 'utf8');
    assert.match(player, /new MutationObserver\(\(\) => \{ this\.pairKeys\(\); this\.holdCaption\(\); this\.standPlay\(\); this\.markEndOver\(\); this\.fitScreen\(\); \}\)/);
    assert.match(player, /addEventListener\('loadingdone', \(\) => \{ this\.pairKeys\(\); this\.holdCaption\(\); this\.standPlay\(\); this\.markEndOver\(\); this\.fitScreen\(\); this\.wake\(\); \}\)/);
  });

  it('leaves the words and the buttons where they stand beside the picture, on a computer\'s short screen (data-short)', () => {
    // the column beside the picture, from its right edge: the name at its top, the buttons at its foot, level with the bar's
    const r = reel(300);
    Object.assign(r, { title: at(110, 140, 264), time: at(110, 140, 264), words: at(150, 210, 264) });
    r.playKey.parentElement = at(230, 290, 264);
    mark(r);
    assert.ok(r.root.classes.has('end-over'), 'taller than the picture, it reaches on over the bar under it');
    assert.ok(r.seek.classes.has('is-under'));
    for (const part of [r.title, r.time, r.words, r.playKey.parentElement]) assert.ok(!part.classes.has('is-under'), 'beside it, in sight');
    assert.ok(!r.root.classes.has('keys-under'), 'and the buttons\' Again is the way to watch again');
  });

  it('is a plain card where its buttons are too tall for the room under everybody\'s feet, and measures that in the picture, not in the dark round it', () => {
    const box = (left, top, width, height) => ({ getBoundingClientRect: () => ({ left, top, width, height, right: left + width, bottom: top + height }) });
    const taking = (tall, wide = 320, high = 180, button = box(100, 240, 120, tall), next = null, signs = undefined) => {
      const r = reel(high - 40);
      Object.assign(r.end.parentElement, { offsetHeight: high, offsetWidth: wide });
      r.end.querySelector = (part) => (part === '.reel-end-do' ? { offsetHeight: tall, children: [button] } : next);
      return mark(Object.assign(r, { fullKey: box(268, 228, 44, 44), show: { after: { room: 0.28, signs } } })).root.classes.has('end-plain');
    };
    assert.ok(!taking(44));
    assert.ok(taking(57), 'as with the biggest letters on a phone');
    assert.ok(taking(57, 320, 400), 'a screen taller than its picture has no more room under their feet');
    assert.ok(taking(44, 320, 180, box(150, 232, 116, 44)), 'nor may a button reach the full screen key');
    assert.ok(taking(44, 320, 180, undefined, {}), 'and where it asks what to watch next, over the picture, as a friend\'s end does on a laptop, or what the reel taught was under that');
    assert.ok(!taking(0, 320, 180, box(0, 0, 0, 0), { offsetHeight: 50 }, 0.285), 'but not where that is one key with room for it on the stage');
    assert.ok(taking(0, 320, 180, box(0, 0, 0, 0), { offsetHeight: 52 }, 0.285), 'nor on a narrower phone, where its question takes more lines than that');
    assert.ok(!mark(reel(140)).root.classes.has('end-plain'), 'nor is it anything where the reel has no picture of its own for its end');
  });
});

describe('a step\'s number', () => {
  it('hangs over its card\'s corner on a computer, and on a phone stands flush with its left edge, clear of the screen\'s', () => {
    // hung out to the left on a phone too, its edge stood 2 pixels from the screen's (round 65, Dev; round 75, Jo)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.step \.step-n \{ position: absolute; margin: 0; top: calc\(var\(--u\) \* -4\); left: calc\(var\(--u\) \* -4\);/);
    const phone = /\n@media \(max-width: 40rem\) \{\n([\s\S]*?)\n\}/.exec(css)[1];
    assert.match(phone, /\n {2}\.step \.step-n \{ left: 0; \}/);
    assert.match(phone, /^ {2}:root \{ --gutter: 1\.125rem; \}/m, 'a phone\'s gutter is 18 pixels: 16 of it was the number\'s');
  });

  it('stands in the middle of its square, as every gold number does', () => {
    // the pixel font keeps room above its digits, and they sat 2 to 4 pixels low (round 90, Maureen)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.step \.step-n \{ padding-bottom: 0\.13em; \}/);
    // in a square as big as it was: a fixed size, its room inside it
    assert.match(css, /\n\.step \.step-n \{ [^\n]*width: 3\.25rem; height: 3\.25rem; display: grid; place-items: center;/);
    assert.match(css, /\n\*, \*::before, \*::after \{ box-sizing: border-box; \}/);
  });
});

describe('a poster\'s shadow', () => {
  it('is a night one in the night, and on Your reels\' paper the paper one every other card there casts', () => {
    // round 65 (Priya): on Your reels a poster cast a dark grey block beside the page's beige shadows
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.poster \{ --foot: 1\.1rem; --side: 1\.1rem; --cast: rgba\(3, 6, 12, 0\.55\);/);
    assert.equal((css.match(/\n\.poster(?::focus-visible)? \{[^}]*calc\(var\(--u\) \* [46]\) 0 0 var\(--cast\)/g) ?? []).length, 2, 'standing and lifted');
    assert.match(css, /\n {2}\.poster:hover \{[^}]*calc\(var\(--u\) \* 6\) 0 0 var\(--cast\)/, 'and lifted under a mouse');
    assert.match(css, /\n\.yours \.poster \{ --cast: rgba\(20, 27, 45, 0\.16\); \}/);
    assert.ok(css.includes('calc(var(--u) * 3) calc(var(--u) * 3) 0 0 rgba(20, 27, 45, 0.16)'), 'the paper cards\' own');
    assert.match(readFileSync(root('site/pages/yours.html'), 'utf8'), /<section class="section yours"[^>]*>[\s\S]*<ul class="posters mine-list"/, 'Your reels are on paper');
  });
});

describe('words in a night band', () => {
  it('start where what is framed beside them shows its edge, 4 pixels in, as on paper they start with its dark edge', () => {
    // on the night a frame's or a button's dark outer edge hardly shows, and the words stood out 4 pixels past them (round 90, Maureen; round 94, Lee)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    // but not in the footer, where nothing is framed: its tagline and small print start with its logo and links (round P3 on a phone)
    assert.match(css, /\n:is\(\.night, \[data-paper="night"\] \.sky\) :is\(h1, h2, h3, p\):not\(:is\(\.reel, \.poster, \.mynotes, \.theatre, dialog, \.foot\) \*, \.eyebrow, \.sr-only, \.watch-before, \.watch-what, :has\(\.btn\)\) \{ padding-inline-start: var\(--u\); \}/);
    // what is framed shows its edge there: a button's face 4 pixels in, its margin; a frame's cream line, outside its dark one
    assert.match(css, /\n\.btn \{\n[^}]*margin: var\(--u\) var\(--u\) calc\(var\(--u\) \* 3\);[^}]*box-shadow: 0 calc\(var\(--u\) \* -1\) 0 0 var\(--edge\), calc\(var\(--u\) \* -1\) 0 0 0 var\(--edge\)/);
    assert.match(css, /\n\.reel \{ [^\n]*margin: calc\(var\(--u\) \* 2\) calc\(var\(--u\) \* 4\) calc\(var\(--u\) \* 4\) calc\(var\(--u\) \* 2\);[^}]*box-shadow: 0 0 0 var\(--u\) var\(--frame\), 0 0 0 calc\(var\(--u\) \* 2\) var\(--deep\)/);
    // and the box at the top of the home page is framed so, in the same place
    assert.match(css, /\n\.hero \.mynotes \{ margin: calc\(var\(--u\) \* 2\) calc\(var\(--u\) \* 4\) calc\(var\(--u\) \* 4\) calc\(var\(--u\) \* 2\);\n {2}box-shadow: 0 0 0 var\(--u\) var\(--frame\), 0 0 0 calc\(var\(--u\) \* 2\) var\(--deep\)/);
  });
});

describe('a heading of two sentences', () => {
  it('breaks between them before it breaks inside one, at any width', () => {
    // round P3 on a phone, at 390: "Real reels. Go / on, press one.", "Same letter. Two / ways to take it in.", "Hard on the / eyes? Change it.";
    // at 1280 too: "Three steps. One of / them is pressing play."
    const headings = readdirSync(root('site/pages')).filter((file) => file.endsWith('.html'))
      .flatMap((file) => [...readFileSync(root(`site/pages/${file}`), 'utf8').matchAll(/<(h[123])\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => [file, m[2]]));
    const two = headings.filter(([, inner]) => /[.?!] [A-Z]/.test(inner.replace(/<[^>]+>/g, '')));
    // (the top's, whose second sentence has a line of its own, is put in by site.mjs: HERO_TITLE)
    assert.ok(two.length >= 3, two.map(([file, inner]) => `${file}: ${inner}`).join('\n'));
    for (const [file, inner] of two) {
      assert.match(inner, /^<span class="whole">[^<]+<\/span> <span class="whole">[^<]+<\/span>$/, `${file}: ${inner}`);
    }
    // and the questions are set as two halves, not "Can someone else read / it?"
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.faq summary \{[^}]*text-wrap: balance; \}/);
  });
});

describe('a short line of words', () => {
  it('is set as even lines, and no list leaves a word alone at its end', () => {
    // round P4 on a phone: "Which, let's be honest, is most / of us.", "Or choose who reads to / you", "At the top of / Chrome.",
    // and in lists "Remove one with its / cross.": a paragraph's lines were pretty, a list's not
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\np \{ max-width: 34em; text-wrap: pretty; \}\nli, dd \{ text-wrap: pretty; \}/);
    assert.match(css, /\n\.even, legend \{ text-wrap: balance; \}/);
    // only where it is short: balance lets go past six lines, and a long paragraph keeps pretty's care for its last line
    assert.doesNotMatch(css, /\n(p|\.lead) \{[^}]*text-wrap: balance/);
  });

  it('leaves no card\'s words on a word alone at the biggest letters on a phone', () => {
    // round P7 on a phone, Maureen: pretty let "sent to a voice / company.", "No / adverts.", "at a / glance." and "plays with
    // no / internet." through, and "By invitation, for / now. Hello." broke inside its first sentence
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    // nor a word in the menu: "Make a pixel / reel", "Add to your / phone"
    assert.match(css, /\n\.menu-list span:last-child \{ flex: 1 1 9ch; text-wrap: balance; \}/);
  });
});

describe("Easier reading's choices", () => {
  it('stand in rows as wide as the panel, not two and a third alone short of its edge', () => {
    // round P4 on a phone: at 390 Letters, Size and Space between letters and lines each broke two and one, and Paper three,
    // three and one, every row ending where its words did
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.pick label \{ position: relative; display: grid; flex: 1 1 0; min-width: fit-content; cursor: pointer; margin: var\(--u\); \}/);
    assert.match(css, /\n\.pick span \{ display: grid; align-content: center; padding: 0\.55rem 1rem; text-align: center;/);
  });

  it('go as wide as each other in a row, so two side by side meet in the middle in every row', () => {
    // round P6 on a phone, Sam: at 360 the line between two choices stood at 148 to 185 pixels across, row by row, as each
    // was as wide as its words and a share of what was over; never narrower than its words, the rows break where they did
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const rule = /\n\.pick label \{([^}]*)\}/.exec(css)?.[1] ?? '';
    assert.match(rule, /flex: 1 1 0;/, 'each starts from nothing and takes an equal share');
    assert.match(rule, /min-width: fit-content;/, 'and is never narrower than its words, while the panel has room for them');
    assert.doesNotMatch(css.slice(css.indexOf('\n.pick label {') + 1), /\n\s*\.pick label \{[^}]*flex:/, 'not undone by a later rule');
    // and as tall as each other, their words in the middle: Normal stood 6 pixels shorter than Bigger beside it
    assert.match(rule, /display: grid;/, 'a row\'s choices are as tall as the row');
    assert.match(css, /\n\.pick span \{ display: grid; align-content: center;/, 'their words in the middle of them');
  });

  it('are each marked as chosen the same way, a paper too: gold, with no bar under it that the others have not', () => {
    // round 113, Maureen: the chosen Cream had a dark gold bar under it as well as its gold, which the chosen Biggest and
    // Roomy above it had not, since the site's first version
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.pick input:checked \+ span \{ background: var\(--gold\); color: #141b2d; font-weight: 700; \}/);
    assert.doesNotMatch(css, /pick-paper/, 'no rule of its own for a chosen paper');
  });
});

describe('the page\'s one width', () => {
  it('is the bar\'s and every part\'s under it, so they start on one line at any width', () => {
    // the bar and the top were 82rem, which their big words need, and the rest 74rem: on a window over about 88rem they started 64 pixels left of
    // everything under them (round 151, Priya, on a 2560 x 1440 monitor)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n {2}--page: 82rem;\n/);
    assert.match(css, /\n\.wrap \{ width: min\(100% - 2 \* var\(--gutter\), var\(--page\)\); margin-inline: auto; \}/);
    assert.match(css, /\n\.top-in \{[^}]* width: min\(100% - 2 \* var\(--gutter\), var\(--page\)\);/);
    // the box at the top of the home page, and a page of reading (the privacy page), keep a narrower column, never a wider one
    assert.match(css, /\n\.hero-in \{[^}]* width: min\(100% - 2 \* var\(--gutter\), 46rem\);/);
    for (const [, rem] of css.matchAll(/width: min\(100% - 2 \* var\(--gutter\), (\d+(?:\.\d+)?)rem\)/g)) assert.ok(Number(rem) < 82, `${rem}rem is no wider than the page`);
    // and the player with its notes, sized by the screen's height, no wider either: at most 83rem, it stood 8 pixels past
    // the bar and the foot at each side of a tall screen (round 151, Priya, at 2560 x 1305)
    assert.match(css, /\n {2}\.watch-in:has\(> \.watch-pair > \.mynotes:not\(\[hidden\]\)\) \{ width: min\(100% - 2 \* var\(--gutter\), var\(--page\), var\(--player, 60rem\) \+ 23rem\);/);
  });
});

describe('the page\'s scrollbar', () => {
  it('is in the paper\'s colours, night on Dark paper and over a reel, square and with no arrows, and the system\'s own where colours are forced', () => {
    // the browser's own was a light grey strip down every dark page (round 97, Priya); in the night's colours beside the
    // bar on the morning's sky, it was a dark stripe down a light page (12 Dec 2026)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const block = `${css.split('\n@media (forced-colors: none) {\n')[1]?.split('\n}\n')[0] ?? ''}\n`;   // where colours are forced, none of it
    for (const rule of [
      ':is(html, .theatre)::-webkit-scrollbar { width: calc(var(--u) * 4); height: calc(var(--u) * 4); background: var(--scroll); }',
      ':is(html, .theatre)::-webkit-scrollbar-thumb { min-height: calc(var(--u) * 12); background: var(--scroll-thumb); border: var(--u) solid var(--scroll); }',
      ':is(html, .theatre)::-webkit-scrollbar-thumb:hover, :is(html, .theatre)::-webkit-scrollbar-thumb:active { background: var(--scroll-lit); }',
      ':is(html, .theatre, .comfort, .send, .person-menu, .place-list)::-webkit-scrollbar-button { display: none; }',
      ':is(html, .theatre)::-webkit-scrollbar-corner { background: var(--scroll); }',
      '@supports not selector(::-webkit-scrollbar) { html, .theatre { scrollbar-color: var(--scroll-thumb) var(--scroll); } .comfort, .send, .person-menu, .place-list { scrollbar-color: var(--ink-soft) var(--card); } }',
    ]) assert.ok(block.includes(`  ${rule}\n`), rule);
    assert.match(css, /\n:root \{ --scroll: var\(--paper\); --scroll-thumb: var\(--ink-soft\); --scroll-lit: var\(--ink\); \}\n/, 'the paper\'s');
    assert.match(css, /\nhtml\[data-paper="night"\], \.theatre \{ --scroll: var\(--night\); --scroll-thumb: var\(--mist\); --scroll-lit: var\(--cream\); \}\n/, 'mist on night, as it was, on Dark paper and over a reel, which is always night');
  });

  it('is the panels\' too, in their own paper\'s colours, as wide and as long at least as the page\'s', () => {
    // Easier reading, taller than any laptop's screen, and the Menu, in a window snapped to half of one, scrolled with the
    // browser's grey pill and its arrows on a paler strip (round 131, Lee); Your country's list of countries too
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const block = `${css.split('\n@media (forced-colors: none) {\n')[1]?.split('\n}\n')[0] ?? ''}\n`;
    for (const rule of [
      ':is(.comfort, .send, .person-menu, .place-list)::-webkit-scrollbar { width: calc(var(--u) * 4); background: var(--card); }',
      ':is(.comfort, .send, .person-menu, .place-list)::-webkit-scrollbar-thumb { min-height: calc(var(--u) * 12); background: var(--ink-soft); border: var(--u) solid var(--card); }',
      ':is(.comfort, .send, .person-menu, .place-list)::-webkit-scrollbar-thumb:hover, :is(.comfort, .send, .person-menu, .place-list)::-webkit-scrollbar-thumb:active { background: var(--ink); }',
    ]) assert.ok(block.includes(`  ${rule}\n`), rule);
    for (const panel of ['\\.comfort', '\\.send']) assert.match(css, new RegExp(`\\n${panel} \\{ position: fixed;[^}]*overflow: auto; \\}`), `${panel}: still the one that scrolls`);
  });

  it('has a bar never shorter than five times its width, so it can be seen and taken hold of on the longest page', () => {
    // round 113: on the home page at the biggest, roomiest letters it was a pale square 11 pixels tall (8 wide)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const thumb = /\n {2}:is\(html, \.theatre\)::-webkit-scrollbar-thumb \{ min-height: calc\(var\(--u\) \* (\d+)\);[^}]*border: var\(--u\) solid var\(--scroll\); \}/.exec(css);
    const track = /\n {2}:is\(html, \.theatre\)::-webkit-scrollbar \{ width: calc\(var\(--u\) \* (\d+)\);/.exec(css);
    assert.ok(thumb && track, 'a least height for the bar, set in from the scrollbar\'s edges by its border');
    const shown = { long: Number(thumb[1]) - 2, wide: Number(track[1]) - 2 };   // less the border at each end and each side, in pixels of 4
    assert.equal(shown.long, 5 * shown.wide);
  });
});

describe('a reel\'s picture', () => {
  // 9 Dec 2026: the picture looped through its scene before Play, and paused at a scene's start, as if it played
  const player = (state, lastSource = null) => Object.assign(Object.create(ReelPlayer.prototype), { fade: null, narrator: { lastSource }, show: { durations: [3000, 5000] }, player: { playing: false, ended: false, held: false, elapsedMs: 0, index: 1, ...state } });

  it('moves only while the reel plays, or changes from one scene to another', () => {
    assert.ok(!player({}).moving, 'before Play, or paused at a scene\'s start');
    assert.ok(!player({ held: true, elapsedMs: 2500 }).moving, 'paused part of the way through');
    assert.ok(!player({ ended: true, elapsedMs: 5000 }).moving, 'at its end');
    assert.ok(player({ playing: true }).moving, 'playing');
    assert.ok(Object.assign(player({}), { fade: { ms: 400 } }).moving, 'changing scene, as Next or Back is pressed');
  });

  it('is still where it is not playing: where it stopped, or the scene\'s finished picture, as Still shows it', () => {
    assert.equal(player({}).sceneTime(false), 5, 'before Play, or paused at a scene\'s start: its finished picture');
    assert.equal(player({ held: true, elapsedMs: 2500 }).sceneTime(false), 2.5, 'paused part of the way through: there');
    assert.equal(player({ playing: true, elapsedMs: 1200 }).sceneTime(false), 1.2, 'playing: where the voice is');
    assert.equal(player({ playing: true, elapsedMs: 0 }, 'waiting').sceneTime(false), 5, 'playing, its line still to come: whole, as before Play');
    // held still (less motion asked for, or Still chosen), each scene's finished picture, playing too (round 126, Priya)
    for (const state of [{}, { held: true, elapsedMs: 2500 }, { playing: true, elapsedMs: 1200 }, { playing: true, elapsedMs: 4900 }, { ended: true, elapsedMs: 5000 }]) {
      assert.equal(player(state).sceneTime(true), 5, JSON.stringify(state));
    }
    assert.equal(player({ playing: true, elapsedMs: 600, index: 0 }).sceneTime(true), 3, 'and the next scene\'s, when it comes');
    assert.match(readFileSync(root('site/js/player.js'), 'utf8'), /\n {2}sceneTime\(still = calm\(\)\) \{/, 'calm.js says whether it is held still');
    const main = readFileSync(root('src/main.js'), 'utf8');
    assert.match(main, /\n {4}return holds\(\) \? durations\[player\.index\] \/ 1000 : player\.elapsedMs \/ 1000;\n/, 'and so in the player on one page, in a chat or the skill');
    assert.match(main, /\n {2}function holds\(\) \{ return calm\.matches \|\| !\(player\.playing \|\| player\.ended \|\| player\.held\) \|\| \(player\.playing && narrator\.lastSource === 'waiting'\); \}\n/, 'which is where a move plain only part of the way through is drawn there');
    assert.doesNotMatch(main + readFileSync(root('site/js/player.js'), 'utf8'), /previewStart/, 'which loops through a scene no more');
  });
});

describe('the player\'s shadow', () => {
  it('is a night one in the night, and on paper the paper one its cards and the posters on paper cast', () => {
    // round 90 (Maureen): Or watch it cast a grey block on the cream, beside the letter's beige sheets
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.reel \{ --focus: #ffffff; --cast: rgba\(3, 6, 12, 0\.55\);[^}]*calc\(var\(--u\) \* 4\) calc\(var\(--u\) \* 4\) 0 0 var\(--cast\); \}/);
    const phone = /\n@media \(max-width: 40rem\) \{\n([\s\S]*?)\n\}/.exec(css)[1];
    assert.match(phone, /\n {2}\.reel \{ [^}]*calc\(var\(--u\) \* 3\) calc\(var\(--u\) \* 3\) 0 0 var\(--cast\); \}/, 'and on a phone, a pixel nearer');
    assert.match(css, /\.first-reel \.reel \{ --cast: rgba\(20, 27, 45, 0\.16\); \}/);
    assert.match(readFileSync(root('site/pages/home.html'), 'utf8'), /<section class="section home-first"[^>]*>[\s\S]*?<div class="first-reel">\s*\{\{player:pension-letter\}\}/, 'the home page\'s reel to watch first is on paper');
  });
});

describe('the end of a reel, under its picture', () => {
  it('names the reel and shows no scene\'s words, keeping their room', () => {
    // the last scene's name and words stayed under a picture that had given way to the end (round 65, Priya); now what the
    // end says where its page knows it, or nothing
    const player = readFileSync(root('site/js/player.js'), 'utf8');
    assert.match(player, /\n {4}this\.title\.textContent = this\.intro \? reel\.asks \?\? this\.root\.dataset\.asks \?\? reel\.title : state\.ended \? reel\.title : `\$\{state\.index \+ 1\}\. \$\{scene\.title\}`;/);
    assert.match(player, /\n {4}const ended = state\.ended && !this\.turn \? \(this\.endLine \? this\.lines\.indexOf\(this\.endLine\) : -1\) : null;\n {4}const on = this\.intro \? 0 : ended \?\? /);
    // every line of words is in the one place, and only the one shown is seen, so the room stays the tallest's
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.reel-words > p \{ grid-area: 1 \/ 1; max-width: none; color: var\(--cream\); visibility: hidden; text-wrap: balance; overflow-wrap: anywhere; \}\n\.reel-words > p\.on \{ visibility: visible; \}/);
    // balanced, which never adds a line, so that room still holds: "or so." stood alone on a 360 phone (round P1 on a phone);
    // every word Peter says is a paragraph, and wraps as one
    assert.match(css, /\n\.reel\.all-words \.reel-words > p \{ text-wrap: pretty; \}/);
    // and a question to try, on two lines, as two halves ("up?" stood alone)
    assert.match(css, /\n\.mynotes-try-one \{ [^}]*text-wrap: balance; \}/);
    // and every button's words, the end's Another? among them: "this" stood alone under Make a pixel reel about, and
    // "words" under Your pension letter, in plain, on a phone
    const button = /\n\.btn \{([^}]*)\}/.exec(css)?.[1] ?? '';
    assert.match(button, /\n {2}text-wrap: balance;/);
  });

  it('goes Back from there to the last scene, which the end no longer names, and from a scene to the one before', () => {
    const went = [], at = (ended, index) => ({ player: { ended, index, goTo: (i) => went.push(['to', i]), back: () => went.push(['back']) } });
    ReelPlayer.prototype.backward.call(at(true, 5));
    ReelPlayer.prototype.backward.call(at(false, 3));
    ReelPlayer.prototype.backward.call({ player: null });   // before the reel has come: nothing
    assert.deepEqual(went, [['to', 5], ['back']]);
    // the Back key, the left arrow and a phone's own back button alike
    const player = readFileSync(root('site/js/player.js'), 'utf8');
    assert.match(player, /\n {4}back\.onclick = \(\) => this\.backward\(\);/);
    assert.match(player, /else if \(asks === 'back'\) this\.backward\(\);/);
    assert.match(player, /previoustrack: \(\) => this\.backward\(\)/);
    assert.doesNotMatch(player, /this\.player\.back\(\)/);
  });
});

describe('the names under a reel\'s picture', () => {
  // a narrow player: the reel's own name takes two lines, its scenes' one
  const lines = { 'How to make a proper cup of tea': 2, '1. A proper cup of tea': 1, '2. Boil the kettle': 1, '2. Boil the kettle, then let it stand a moment': 3 };
  const caption = (now, scenes) => {
    const cap = { style: { minHeight: '' }, classList: { add() {}, remove() {} } }, title = { textContent: now, offsetWidth: 300, parentElement: cap };
    cap.getBoundingClientRect = () => ({ height: 100 + 31 * lines[title.textContent] });
    title.getBoundingClientRect = () => ({ height: 31 * (lines[title.textContent] ?? 1) });
    return { title, time: { textContent: '' }, cap, names: [], show: { line: { total: 47000 }, reel: { title: 'How to make a proper cup of tea', scenes: scenes.map((name) => ({ title: name })) } } };
  };
  const hold = (r) => (ReelPlayer.prototype.holdCaption.call(r), r);

  it('keep at least the room they had while a line of the reel is typed, and only what they need after', () => {
    const r = caption('1. A proper cup of tea', ['A proper cup of tea']);
    r.cap.style.minHeight = '200px';
    r.locked = true;
    assert.equal(hold(r).cap.style.minHeight, '200px', 'the letters of the box came as it opened');
    r.locked = false;
    assert.equal(hold(r).cap.style.minHeight, '162px');
  });

  it('measure each name beside the time it is shown with, so leaving a full screen, or a reel ending, moves nothing', () => {
    // round 112, 1280 x 800: what was asked for, on one line beside no time while the reel was made, took two beside 0:05 / 0:47
    // once it played; leaving full screen measured it there, and everything under the picture moved down 37 pixels
    const cap = { style: { minHeight: '' }, classList: { add() {}, remove() {} } }, title = { textContent: 'Why the sky is blue', offsetWidth: 300, parentElement: cap }, time = { textContent: '' };
    // 45 letters to a line, the time's among them, and never fewer than four of them, as its room is kept with none in it (min-width, site.css)
    const room = () => title.textContent.length + Math.max(4, time.textContent.length);
    cap.getBoundingClientRect = () => ({ height: 100 + 31 * Math.ceil(room() / 45) });
    title.getBoundingClientRect = () => ({ height: 31 * Math.ceil(room() / 45) });
    const r = { title, time, cap, names: ['What do the new rules on chatbots mean?', 'Why the sky is blue'], show: { line: { total: 47000 }, reel: { title: 'Why the sky is blue', scenes: [{ title: 'Light' }] } } };
    hold(r);
    assert.equal(r.cap.style.minHeight, '131px', 'what was asked for, beside no time as it was shown: one line');
    time.textContent = '0:05 / 0:47';
    title.textContent = '1. Light';
    hold(r);
    assert.equal(r.cap.style.minHeight, '131px', 'and so once it plays: measured again, nothing under it moves');
    assert.deepEqual([title.textContent, time.textContent], ['1. Light', '0:05 / 0:47'], 'and it shows what it showed');
    r.show.reel.title = 'Why chatbot rules matter to all of us';
    hold(r);
    assert.equal(r.cap.style.minHeight, '131px', 'the reel\'s own name beside its length, 0:47, as before Play and at the end: one line');
    r.show.reel.scenes[0].title = 'Why the new rules matter to us all';
    hold(r);
    assert.equal(r.cap.style.minHeight, '162px', 'a scene\'s beside a time as wide as it gets: two');
  });

  it('finds the widest of the times a reel shows as it plays, as the pixel font\'s figures are not all one width', () => {
    const width = (text) => [...text].reduce((room, letter) => room + ({ 1: 3, 4: 5, 7: 5 }[letter] ?? 4), 0);
    assert.equal(widestTime(47000, width), '0:44 / 0:47');
    assert.equal(widestTime(9500, width), '0:04 / 0:09');
    assert.equal(widestTime(0, width), '0:00 / 0:00');
  });

  it('show the reel\'s length beside its name at the end, as before Play, not 0:47 / 0:47', () => {
    const time = { textContent: '' };
    const r = { follow() {}, show: { coming: false, line: { total: 47000 }, reel: { scenes: [{ title: 'Offside' }] } }, intro: true, second: -1, player: { positionMs: 0, ended: false, index: 0 }, fill: { style: {} }, time, seek: { setAttribute() {} } };
    const paint = () => (ReelPlayer.prototype.paintProgress.call(r), time.textContent);
    assert.equal(paint(), '0:47', 'before Play');
    Object.assign(r, { intro: false });
    r.player.positionMs = 5200;
    assert.equal(paint(), '0:05 / 0:47', 'as it plays');
    Object.assign(r.player, { positionMs: 47000, ended: true });
    assert.equal(paint(), '0:47', 'at the end');
    r.player.ended = false;
    assert.equal(paint(), '0:47 / 0:47', 'and played on from there, where it is again');
  });

  it('tell the page each quarter of the way once, with what the reel is about, how long it is and who reads it', () => {
    const told = [], reel = { scenes: [{ title: 'Offside' }, { title: 'Onside' }] };
    const r = Object.assign(Object.create(ReelPlayer.prototype), {
      follow() {}, showWords() {}, show: { name: 'a-reel', about: { topic: 'sport', narrator: 'Imogen' }, coming: false, line: { total: 47400 }, reel }, intro: false, played: true, quarter: 0,
      player: { positionMs: 0, index: 0 }, narrator: {}, fill: { style: {} }, time: {}, seek: { setAttribute() {} }, root: { dispatchEvent: (event) => told.push([event.type, event.detail]) }
    });
    for (const at of [0, 11_000, 12_000, 13_000, 2000, 12_000]) { r.player.positionMs = at; r.paintProgress(); }
    r.show.line = { total: 44_000 };   // its last lines are recorded, and it is a little shorter
    for (const at of [36_000, 44_000]) { r.player.positionMs = at; r.paintProgress(); }
    assert.deepEqual(told.map(([what, { quarter }]) => [what, quarter]), [['reelquarter', 1], ['reelquarter', 3]], 'gone back and played again, or moved past, it is told once');
    assert.deepEqual(told[0][1], { topic: 'sport', narrator: 'Imogen', name: 'a-reel', scenes: 2, seconds: 47, quarter: 1 });
    assert.equal(told[1][1].seconds, 47, 'the same reel is never told of as two lengths');
  });

  it('keep the room the tallest needs, so nothing under the player moves up when it begins', () => {
    const r = hold(caption('How to make a proper cup of tea', ['A proper cup of tea', 'Boil the kettle']));
    assert.equal(r.cap.style.minHeight, '162px', 'the reel\'s own name, on two lines');
    assert.equal(r.title.textContent, 'How to make a proper cup of tea', 'and it shows what it showed');
    assert.equal(hold(caption('1. A proper cup of tea', ['A proper cup of tea', 'Boil the kettle, then let it stand a moment'])).cap.style.minHeight, '193px', 'or a scene\'s, if that is longer');
  });

  it('keep none on a full screen, which has no names under its picture, nor before a reel is open (unless the page has named it meanwhile)', () => {
    const full = caption('1. A proper cup of tea', ['A proper cup of tea']);
    full.cap.style.minHeight = '162px';
    full.title.offsetWidth = 0;
    assert.equal(hold(full).cap.style.minHeight, '');
    const none = caption('Your reel', []);
    none.show = null;
    assert.equal(hold(none).cap.style.minHeight, '');
    // and the page's own guess of it stands till the names are here (25 Dec 2026)
    let gone = 0;
    const sent = Object.assign(caption('Bees', ['How a hive stays warm']), { capRoom: { remove: () => { gone++; } } }), { show } = sent;
    sent.show = null;
    hold(sent);
    assert.deepEqual([gone, Boolean(sent.capRoom)], [0, true]);
    sent.show = show;
    hold(hold(sent));
    assert.deepEqual([gone, sent.capRoom], [1, null]);
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\n\.reel-cap \{ display: grid; grid-template-columns: 1fr auto; align-content: start;/, 'what is spare goes after the words');
    const code = readFileSync(root('site/js/player.js'), 'utf8');
    assert.match(code, /this\.pairKeys\(\); this\.holdCaption\(\); this\.standPlay\(\); this\.markEndOver\(\); fitSoon\(\); \}\)\.observe\(this\.canvas\);/, 'measured again when the player changes size, before the end\'s reach is');
    assert.match(code, /new MutationObserver\(\(\) => \{ this\.pairKeys\(\); this\.holdCaption\(\); this\.standPlay\(\); this\.markEndOver\(\); this\.fitScreen\(\); \}\)/, 'or the letters do');
  });
});

describe('Next on the last scene of a reel', () => {
  beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'Date'] }));
  afterEach(() => mock.timers.reset());
  // a narrator that says each scene for five seconds on the mocked clock, and what it was asked to say
  const narrator = () => {
    const said = [];
    return { said, speak(index, { from = 0 }, done) { said.push(index); const id = setTimeout(done, Math.max(0, 5000 - from)); return { stop: () => clearTimeout(id), from }; } };
  };
  const reel = (n) => new Player({ count: 3, narrator: n, durations: [5000, 5000, 5000] });
  const next = (site) => ReelPlayer.prototype.onward.call(site);

  it('goes to the end, as if it had been watched through, saying nothing more; and past the end, nowhere', () => {
    for (const playing of [true, false]) {
      const n = narrator(), p = reel(n), site = { player: p, onPast: () => false, intro: true };
      if (playing) p.play();
      next(site); next(site);
      assert.deepEqual([p.index, p.ended, site.intro], [2, false, false], 'scene by scene to the last');
      const said = n.said.length;
      next(site);
      mock.timers.tick(1);
      assert.deepEqual([p.ended, p.playing, p.positionMs], [true, false, p.timeline.total], `the end, ${playing ? 'playing' : 'paused'}: where the page has its offer`);
      assert.equal(n.said.length, said, 'with nothing more said');
      next(site);
      mock.timers.tick(1);
      assert.deepEqual([p.index, p.ended], [2, true], 'and Next at the end leaves the end, and its offer, where they are');
    }
  });

  it('rests at the end, dimmed and saying so, where it has nowhere to go; not where another reel comes next', () => {
    const rests = (state, more) => ReelPlayer.prototype.nextRests.call({ hasPast: () => more }, state);
    assert.equal(rests({ ended: true }, false), true, 'at the end of a reel on its own');
    assert.equal(rests({ ended: true }, true), false, 'at the end of one in Watch this whole page, with more to come');
    assert.equal(rests({ ended: false }, false), false, 'on the last scene it still goes to the end');
    const code = readFileSync(root('site/js/player.js'), 'utf8'), theatre = readFileSync(root('site/js/theatre.js'), 'utf8'), css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(code, /if \(this\.nextRests\(state\)\) this\.nextKey\.setAttribute\('aria-disabled', 'true'\);\n\s+else this\.nextKey\.removeAttribute\('aria-disabled'\);/, 'aria-disabled, not disabled: it keeps the keyboard\'s place');
    assert.match(theatre, /\n {4}hasPast: more\n/);
    assert.match(css, /\n\.reel-keys button:disabled, \.reel-keys button\[aria-disabled="true"\], \.reel-keys button\[aria-disabled="true"\]:hover \{ opacity: 0\.4; color: var\(--cream\); background: var\(--dusk\);/);
  });

  it('are all switched off alike while a reel is made, gold Play too, and out of the pointer\'s way', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    // Play keeps its own gold and dark words otherwise, and faded they were a muddy olive
    assert.match(css, /\n\.reel-keys \.reel-play \{ color: #141b2d; background: var\(--gold\);/);
    assert.match(css, /\n\.reel-keys button:disabled, [^{]*\{ opacity: 0\.4; color: var\(--cream\); background: var\(--dusk\); cursor: default; \}/, 'the look of Next resting, which outweighs Play\'s own');
    assert.match(css, /\n\.reel-keys button:disabled \{ pointer-events: none; \}/);
    assert.match(readFileSync(root('site/js/watch.js'), 'utf8'), /for \(const key of keys\) key\.disabled = !on;/);
  });

  it('has one gold Play at a time: the key under the picture is plain while the big Play is over it', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8'), code = readFileSync(root('site/js/player.js'), 'utf8');
    // on a phone's first screen two gold Plays, one over the other, read as two things to press (round 50)
    assert.match(code, /this\.big\.hidden = [^\n]*\n {4}this\.root\.classList\.toggle\('big-shown', !this\.big\.hidden\);/);
    assert.match(css, /\n\.reel:is\(\.big-shown, \.end-shown\) \.reel-keys \.reel-play \{ color: var\(--cream\); background: var\(--dusk\); \}\n@media \(hover: hover\) \{ \.reel:is\(\.big-shown, \.end-shown\) \.reel-keys \.reel-play:hover \{ background: #2f5d8a; \} \}/, 'as the other keys are, and their hover');
    assert.ok(css.indexOf('.reel:is(.big-shown, .end-shown) .reel-keys .reel-play {') > css.indexOf('.reel-keys .reel-play:hover {'), 'after its own gold');
    // and at the end, while the page's own offer is over the picture, its gold is the one: a gold Again under Send it
    // had Mia ask "which one?" (flow round 1216f), and Zoe and Gareth met the two again (flow round 1216g)
    assert.match(code, /\n {4}this\.root\.classList\.toggle\('end-shown', Boolean\(this\.end \?\? this\.turn\) && state\.ended\);\n/);
  });

  it('goes on to the next reel instead, where the page plays one after another', () => {
    const p = reel(narrator());
    let past = 0;
    p.goTo(2);
    next({ player: p, onPast: () => { past += 1; return true; }, intro: false });
    assert.deepEqual([past, p.ended, p.index], [1, false, 2]);
    // the keys, the arrow key and a phone's own next button all go this one way
    const code = readFileSync(root('site/js/player.js'), 'utf8');
    assert.match(code, /next\.onclick = onward;/);
    assert.match(code, /else if \(asks === 'next'\) this\.onward\(\);/);
    assert.match(code, /nexttrack: \(\) => this\.onward\(\)/);
  });
});

describe('posters, and the grids of cards on the home page', () => {
  const css = readFileSync(root('site/css/site.css'), 'utf8');

  it('balance a poster\'s title, and put what kind of reel it is at its foot, so a row of them lines up', () => {
    assert.match(css, /\n\.poster \{ --foot: 1\.1rem; --side: 1\.1rem; --cast: [^;]+; display: flex; flex-direction: column;/);
    assert.match(css, /\n\.poster-title \{ [^}]*text-wrap: balance; \}/, 'no word left on a line of its own');
    assert.match(css, /\n\.poster-meta \{ [^}]*margin: auto var\(--side\) 0; padding-top: 0\.6rem;/);
    assert.match(css, /\n {2}\.poster-meta \{ padding-top: 0\.45rem;/, 'on a phone too');
  });

  it('fill the page\'s width, three across at most, as the posters above them do', () => {
    assert.match(css, /\n\.voices-list \{ --gap: clamp\(1rem, 2vw, 1\.5rem\); display: grid; gap: var\(--gap\); margin-top: 1\.75rem;\n {2}grid-template-columns: repeat\(auto-fit, minmax\(min\(100%, max\(21ch, \(100% - 2 \* var\(--gap\)\) \/ 3\)\), 1fr\)\); \}/);
    assert.doesNotMatch(css.split('\n').find((line) => line.startsWith('.voices-list {')), /max-width/, 'no narrower than the page');
  });
});

describe('a list of posters', () => {
  // side by side, the kind and length fitted on two posters of six across a 390 phone and not on the other four
  const meta = (...tops) => ({ children: tops.map((offsetTop) => ({ offsetTop, offsetHeight: 21, textContent: 'A chore' })) });
  const list = (...metas) => {
    const classes = new Set(), wrapped = new Set(metas.filter((one) => new Set(one.children.map((kid) => kid.offsetTop)).size > 1));
    return {
      classList: { add: (name) => classes.add(name), remove: (...names) => names.forEach((name) => classes.delete(name)), contains: (name) => classes.has(name) },
      // measured with the list as it is when asked: put under, every one is on two lines
      querySelectorAll: () => metas.map((one) => (classes.has('meta-under') && !wrapped.has(one) ? meta(0, 20) : one)),
      classes
    };
  };

  it('puts every length under its kind where any one would not share a line with it, and none where all would', () => {
    const uneven = list(meta(0, 0), meta(0, 0), meta(0, 26), meta(0, 26));
    lineUpMeta(uneven);
    assert.deepEqual([...uneven.classes], ['meta-under']);
    lineUpMeta(uneven);
    assert.deepEqual([...uneven.classes], ['meta-under'], 'measured afresh each time, not from its own last answer');
    const room = list(meta(0, 0), meta(0, 0));
    room.classList.add('meta-under');
    lineUpMeta(room);
    assert.deepEqual([...room.classes], [], 'on one line again once all of them fit, as on a wider page');
    const tall = list({ children: [{ offsetTop: 8, offsetHeight: 21, textContent: 'A chore' }, { offsetTop: 0, offsetHeight: 36, textContent: '39 seconds' }] });
    lineUpMeta(tall);
    assert.deepEqual([...tall.classes], [], 'on one line, though the last starts higher, as tall as the Play beside it (a 320 phone)');
    const kept = list(meta(0, 0), { children: [{ offsetTop: 0, offsetHeight: 21, textContent: 'Made by you' }, { offsetTop: 9, offsetHeight: 0, textContent: '' }] });
    lineUpMeta(kept);
    assert.deepEqual([...kept.classes], [], 'a part with nothing in it is on no line (Your reels, a reel kept with no day it goes)');
    const empty = list();
    lineUpMeta(empty);
    assert.deepEqual([...empty.classes], [], 'a list with no posters yet');
  });

  it('has a small Play on each poster with a reel to play, in its foot, and none on one without', () => {
    // a poster on Your reels gave no sign that pressing it plays it (round 25, Maureen and the 320 phone)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.poster:has\(> \.shot\[data-reel\]\) \{ --play: clamp\(1\.5rem, 8\.5cqw, 2rem\); position: relative; container-type: inline-size; \}/, 'only where its picture is a reel\'s: one still being written, or gone, has Reelie');
    assert.match(css, /\n\.poster:has\(> \.shot\[data-reel\]\)::before \{ bottom: [^;]+; right: [^;]+; width: var\(--play\); height: var\(--play\); background: var\(--gold\);/);
    assert.match(css, /\n\.poster:has\(> \.shot\[data-reel\]\)::before, \.poster:has\(> \.shot\[data-reel\]\)::after \{ content: ''; position: absolute; pointer-events: none; \}/, 'a mark, not a button of its own: the poster is pressed');
    assert.match(readFileSync(root('site/js/mine.js'), 'utf8'), /canvas\.dataset\.reel = id;\n {4}startShots\(poster\);/, 'Your reels gives a picture its reel only when there is one to play');
    assert.match(readFileSync(root('site/js/kept.js'), 'utf8'), /poster\.querySelector\('canvas'\)\.dataset\.reel = id;/);
    assert.match(html.home, /<canvas class="shot" data-reel="gas-meter"/);
  });

  it('is lined up on every page, as its width, its letters and its posters\' words change', () => {
    const posters = readFileSync(root('site/js/posters.js'), 'utf8'), main = readFileSync(root('site/js/main.js'), 'utf8'), css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(main, /\nwake\(startPosterMeta\);\n/);
    assert.match(posters, /new ResizeObserver\(line\)\.observe\(list\);/);
    assert.match(posters, /new MutationObserver\(line\)\.observe\(list, \{ childList: true, characterData: true, subtree: true \}\);/, 'posters added, and each length once known');
    assert.match(posters, /document\.fonts\?\.addEventListener\('loadingdone', line\);/);
    assert.match(posters, /attributeFilter: \['data-font', 'data-size', 'data-space'\]/);
    assert.match(css, /\n\.meta-under \.poster-meta \{ flex-direction: column; align-items: flex-start; \}/);
    assert.doesNotMatch(css, /\n\s*\.poster-meta \{[^}]*flex-direction: column/, 'not on every phone: at 320, one poster to a row, they all fit side by side');
  });

  it('stands a poster\'s kind and its day as far apart on a phone as on a computer', () => {
    // round P6 on a phone, Sam: 8 pixels apart, a word's space and a little, Made by you Kept until 9 January read as one
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const apart = (rule) => / gap: [\d.]+rem ([\d.]+)rem;/.exec(rule)?.[1];
    const computer = /\n\.poster-meta \{[^}]*\}/.exec(css)?.[0] ?? '', phone = /\n {2}\.poster-meta \{ padding-top: 0\.45rem;[^}]*\}/.exec(css)?.[0] ?? '';
    assert.equal(apart(computer), '0.75');
    assert.equal(apart(phone), apart(computer));
  });
});

describe('Play on the page of a reel somebody was sent', () => {
  // the big Play stood on the picture, over the cat's face or the shopkeeper's, on three real reels of three (24 Dec 2026)
  const css = readFileSync(root('site/css/site.css'), 'utf8'), start = 'html:not([data-made], [data-asked], [data-low]) .watch .reel.big-shown:not(.is-full, .play-low)';
  const block = css.slice(css.indexOf(`\n${start} {`), css.indexOf('\n}\n', css.indexOf(`\n${start} {`)));

  it('is the gold key under the picture, which is left clear, with Back and Next gone until it plays', () => {
    assert.match(block, /& \.reel-big, & \.reel-keys:not\(\.as-four\) > :is\(\.reel-back, \.reel-next\) \{ display: none; \}/);
    assert.match(block, /& \.reel-keys:not\(\.as-four\) > \.reel-play \{ color: #141b2d; background: var\(--gold\);/);
    assert.match(block, /min-height: var\(--four, 0\);/, 'in the room the four take, so nothing moves as they come');
    assert.match(block, /& \.by-keys \{ visibility: hidden; \}/, 'nor is what Next and Back do said, though its room is kept');
    assert.match(block, /content: 'Starting'; content: 'Starting' \/ '';/, 'and it says a press was heard, on a slow line; a screen reader is told so already');
  });

  it('changes nothing of how the four are measured, or they would take two rows as it plays', () => {
    const from = css.indexOf(start), rules = css.slice(from, css.indexOf('.reel-off {', from)).split('\n').filter((line) => /\.reel-keys/.test(line) && !/^\s*\/\*/.test(line));
    assert.ok(rules.length > 6);
    for (const line of rules) assert.match(line, /:not\(\.as-four/, line);
  });

  it('says how long the reel is, once every line of it is recorded', () => {
    const player = readFileSync(root('site/js/player.js'), 'utf8');
    assert.match(player, /if \(this\.coming\) delete this\.playKey\.firstElementChild\.dataset\.long; else this\.playKey\.firstElementChild\.dataset\.long = lengthSaid\(line\.total\);/);
    assert.match(block, /:not\(\.as-four, \.no-long\) > \.reel-play > \.on::after \{ content: attr\(data-long\); display: inline-block; min-width: 4\.9em;/, 'but where the letters leave it no room');
    // and where the four take two rows, its two stand one over the other until they are measured, which marks them (--four), or all under them went down a row
    assert.match(css, /\n@container reel \(width < 18\.5rem\) \{ html:not\(\[data-made\], \[data-asked\], \[data-low\]\) \.watch \.reel\.big-shown:not\(\.is-full, \.play-low\) \.reel-keys:not\(\.as-four, \[style\]\) \{ grid-template-columns: minmax\(0, 1fr\); \} \}/);
    assert.match(readFileSync(root('site/js/player.js'), 'utf8'), /if \(height\) keys\.style\.setProperty\('--four', `\$\{height\}px`\);/);
    // and its room is there before the script is, five seconds later on a slow phone, or the key grew a row as it came (25 Dec 2026)
    assert.match(block, /:not\(\.as-four, \.no-long\) > \.reel-play > \.on:not\(\[data-long\]\)::after \{ content: attr\(data-room\); visibility: hidden; \}/);
    const key = (values) => /<button class="reel-play"[^>]*><span class="on"([^>]*)>/.exec(sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reeltitle: 'Tea', reelwho: '', here: 'on', mic: 'off', ...values } }))[1];
    assert.equal(key({ reelstate: 'ready', reellong: '42 seconds' }), ' data-room="42 seconds"');
    assert.equal(key({ reelstate: 'ready' }), '', 'nothing where how long it is is not known');
    assert.equal(key({ reelstate: 'recording', reellong: '42 seconds' }), '', 'nor while it is being made');
  });

  it('leaves the words that say what Next and Back do apart, wherever they come', () => {
    assert.deepEqual(beforeKeys(INTRO), ['Sound will start.', ' Use Next and Back any time.']);
    assert.deepEqual(beforeKeys(keepStarts(HUSHED)), ['The sound is off.', ' Use\u00a0Next and Back any time.']);
    assert.deepEqual(beforeKeys('Press Play to see how we did it.'), ['Press Play to see how we did it.', ''], 'a reel\'s own words are whole');
  });

  it('is over the picture after all where the key would be under the foot of the screen', () => {
    const stand = (bottom, { intro = true, height = 48 } = {}) => {
      const classes = new Set();
      Object.assign(globalThis, { innerHeight: 664, scrollY: 0 });
      ReelPlayer.prototype.standPlay.call({ intro, playKey: { getBoundingClientRect: () => ({ bottom, height }) }, root: { classList: { toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) } } });
      delete globalThis.innerHeight; delete globalThis.scrollY;
      return [...classes].join(' ');
    };
    assert.equal(stand(513), '', 'on a phone, in the usual letters');
    assert.equal(stand(678), 'play-low', 'in the biggest OpenDyslexic, spaced widest');
    assert.equal(stand(678, { intro: false }), '', 'nor once it has begun');
    assert.equal(stand(0, { height: 0 }), '', 'nor where the keys are not drawn');
  });

  it('is the one gold thing until it is pressed: Send it is gold once there is something to pass on, and no website is offered to a friend', () => {
    assert.match(css, /\nhtml:not\(\[data-made\]\) \.watch-in:has\(\.reel\.big-shown\) > \.watch-foot :is\(\[data-send-it\], \[data-copy-link\]\) \{ --bg: #fffcf2; --lip: #c9c4a3; \}/);
    assert.match(css, /\nhtml:not\(\[data-made\]\) \.watch-foot > \.row > button\[data-website\] \{ display: none !important; \}/);
    assert.match(html.reel, /<button type="button" data-send-by="website" hidden>/, 'it is in the panel Send it opens on a computer');
  });
});

describe('the player\'s four buttons', () => {
  it('are a real player\'s only: the scene taken apart in What is it? has none drawn, which nobody could press', () => {
    // with Pause lit, round 40's marker for Maureen read the drawn player as a reel playing by itself, and Sam's
    // found it had no strip, clock or full-screen key as a real one has: a scene, its picture, heading and words
    const css = readFileSync(root('site/css/site.css'), 'utf8'), code = readFileSync(root('site/js/player.js'), 'utf8');
    assert.doesNotMatch(css, /specimen-keys/);
    assert.doesNotMatch(code + readFileSync(root('site/js/main.js'), 'utf8'), /startDrawnKeys/);
    assert.match(code, /pairKeys\(\) \{\n {4}if \(!this\.keys\) return;\n {4}pairKeys\(this\.keys\);/, 'a real player pairs its own');
    assert.match(playerHtml('gas-meter'), /<span class="on"><svg[^>]*>.*?<\/svg>Turn <span>sound off<\/span><\/span>/, 'what a real player\'s sound key says while the sound is on');
  });

  /** A row of four keys as a browser lays it out: on one row or not, and paired, as wide as `pairedWidth` (the player has `room`), each button `tight` for its words on one line or not, and whether its words fit on two (`wordyFits`). */
  const row = ({ oneRow = false, room = 208, pairedWidth = 208, tight = false, wordyFits = true } = {}) => {
    const classes = new Set(), roomy = () => classes.has('wordy') && wordyFits;
    const buttons = [0, 1, 2, 3].map((n) => ({ tagName: 'BUTTON', offsetWidth: 80, get offsetTop() { return oneRow ? 0 : n * 10; }, get clientWidth() { return 80; }, get scrollWidth() { return tight && classes.has('paired') && !roomy() ? 90 : 80; } }));
    return { classes, children: buttons, querySelector: () => null, classList: { add: (...c) => c.forEach((one) => classes.add(one)), remove: (...c) => c.forEach((one) => classes.delete(one)) }, get clientWidth() { return room; }, get scrollWidth() { return classes.has('paired') && !roomy() ? Math.max(room, pairedWidth) : room; } };
  };
  const pair = (keys) => { ReelPlayer.prototype.pairKeys.call({ keys }); return [...keys.classes].sort().join(' ') || 'one row, or as they will'; };

  it('go two and two when they cannot share a row, and stay on one row when they can', () => {
    assert.equal(pair(row()), 'paired');
    assert.equal(pair(row({ oneRow: true })), 'one row, or as they will');
  });

  it('stay on one row with the Sound key\'s words on two lines, where that is enough, before they go two and two', () => {
    // Turn sound off, with its picture, was too wide for one row on a phone 360 to 390 wide, where Sound on had fitted
    const keys = row(), tried = [];
    for (const button of keys.children) Object.defineProperty(button, 'offsetTop', { get: () => (tried.push([...keys.classes].join(' ')), keys.classes.has('stacked') ? 0 : button === keys.children[3] ? 10 : 0) });
    assert.equal(pair(keys), 'stacked');
    assert.ok(tried.includes('as-four stacked'), 'measured so, all four of them, though only two show before Play on a page somebody was sent a reel');
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.reel-keys\.stacked \.reel-sound > span > span \{ display: block; \}/, 'Turn, then sound off under it');
    // and before the script has come, for whoever made it as for a friend: what is under the picture went up 54 pixels as it did (24 Dec 2026)
    assert.match(css, /\n@container reel \(18\.5rem <= width < 26rem\) \{ \.watch \.reel:not\(\.is-full\) \.reel-keys:not\(\.paired\) \.reel-sound > span > span \{ display: block; \} \}/);
  });

  it('are so at a phone\'s widths before the script has measured them, and no longer than that', () => {
    // the four of the home page's first reel were on two rows till the script woke, then on one: all under it jumped up 56 pixels (25 Dec 2026)
    assert.match(playerHtml('pension-letter'), /<div class="reel-keys at-first">/);
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.ok(css.includes('\n@media (min-width: 22.5rem) and (max-width: 26.8rem) { .reel-keys.at-first .reel-sound > span > span { display: block; } }'), 'narrower, four never share a row; wider, they do as they are');
    const keys = row({ oneRow: true });
    keys.classes.add('at-first');
    assert.equal(pair(keys), 'one row, or as they will');
    assert.ok(!keys.classes.has('at-first'));
  });

  it('stand from the first as they stood the last time, in the reader\'s own bigger letters on a window as wide', () => {
    // at a reel's page in the biggest letters all under the keys went up or down by 24 to 64 pixels as the player measured them (25 Dec 2026)
    const kept = new Map(), device = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) };
    const stood = (...as) => ({ classList: { contains: (one) => as.includes(one) } });
    keepKeys(stood('paired', 'wordy', 'at-first'), { dataset: { size: '3', space: '3', font: 'opendyslexic' } }, 390, '/r/abc', device);
    assert.deepEqual(JSON.parse(kept.get(KEYS_STOOD)), { at: 'r 390 3 3 opendyslexic', as: 'paired wordy' });
    keepKeys(stood('stacked'), { dataset: {} }, 390, '/r/abc', device);
    assert.equal(JSON.parse(kept.get(KEYS_STOOD)).as, 'paired wordy', 'in the usual letters the styles have them right already');
    keepKeys(stood('paired'), { dataset: { size: '3' } }, 390, '/r/abc', { getItem() { throw new Error('none'); } });
    const code = readFileSync(root('site/js/boot.js'), 'utf8'), from = code.indexOf("  try {\n    const { at = '', as = '' }"), part = code.slice(from, code.indexOf('\n\n', from));
    const first = (dataset, width, keep = kept.get(KEYS_STOOD), pathname = '/r/another') => {
      const keys = { className: 'reel-keys at-first' }, seen = [];
      runInNewContext(part, { root: { dataset }, innerWidth: width, location: { pathname }, localStorage: { getItem: () => keep }, addEventListener() {}, document: { querySelector: (what) => (assert.equal(what, '.watch .reel-keys.at-first'), keys) }, MutationObserver: class { constructor(run) { seen.push(run); } observe() {} disconnect() {} } });
      for (const run of seen) run();
      return keys.className;
    };
    const biggest = { size: '3', space: '3', font: 'opendyslexic' };
    assert.equal(first(biggest, 390), 'reel-keys paired wordy');
    assert.equal(first(biggest, 390, undefined, '/watch/the-big-bang'), 'reel-keys at-first', 'where it may have more room, or less');
    for (const [dataset, width, keep] of [[biggest, 844], [{ size: '3' }, 390], [{}, 390], [biggest, 390, null], [biggest, 390, 'not json'], [biggest, 390, '{"at":"r 390 3 3 opendyslexic","as":"\\"><script>"}']]) assert.equal(first(dataset, width, keep), 'reel-keys at-first', JSON.stringify([dataset, width, keep]));
  });

  it('take two lines in a pair where a button\'s words will not fit on one, rather than fall to three uneven rows (Sound off in the biggest OpenDyslexic, spaced widest, at 320)', () => {
    assert.equal(pair(row({ tight: true })), 'paired wordy');
    assert.equal(pair(row({ pairedWidth: 271 })), 'paired wordy', 'not paired out past the player\'s edge');
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.reel-keys\.paired button \{ white-space: nowrap; \}\n\.reel-keys\.paired\.wordy button \{ white-space: normal; \}/);
  });

  it('are one width in a pair, the row\'s room the same at both sides, so a button too wide for its words takes two lines', () => {
    // round P11 on a phone, Maureen: in columns of 1fr, Sound on unbroken in the biggest OpenDyslexic spaced widest took
    // 171 pixels to Back's 81 at 360, and stood 16 pixels into the row's room at its right (7 to the frame, not 23)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.reel-keys\.paired \{ display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/);
    assert.equal(pair(row({ tight: true })), 'paired wordy', 'its words too wide for its half, as the browser shows it');
  });

  it('take two lines in a pair where a button\'s words would stand past its padding on one, every word it may say', () => {
    // flow round 1216c, Kai: at 320 with the biggest letters, Sound on 2 pixels from its key's edge and Sound off 1 past it,
    // over the frame, as its scrollWidth leaves out the padding after them and is rounded (99 to a key 98 wide)
    const keys = row(), sound = keys.children[3];
    const said = (words, wordy) => ({ words, wordy });
    sound.children = [said(91, 60), said(93.6, 55)];   // Sound on, Sound off: as wide on one line, and on two
    Object.defineProperty(sound, 'scrollWidth', { get: () => 99 });
    Object.defineProperty(sound, 'clientWidth', { get: () => 98 });
    const look = globalThis.getComputedStyle, page = globalThis.document;
    globalThis.getComputedStyle = () => ({ paddingLeft: '5.2px', paddingRight: '5.2px' });
    globalThis.document = { createRange: () => ({ selectNodeContents(part) { this.part = part; }, getBoundingClientRect() { return { width: this.part.words ? (keys.classes.has('wordy') ? this.part.wordy : this.part.words) : 40 }; } }) };
    try {
      assert.equal(pair(keys), 'paired wordy');
      sound.children = [said(80, 50), said(87, 52)];
      assert.equal(pair(keys), 'paired', 'inside its padding on one line, it stays there');
      sound.children = [said(80, 50), said(88.5, 52)];
      assert.equal(pair(keys), 'paired wordy', 'and Sound off counts, though not shown: a press shows it');
    } finally {
      globalThis.getComputedStyle = look;
      if (page === undefined) delete globalThis.document; else globalThis.document = page;
    }
  });

  it('have a little less room inside them at their sides on the narrowest phones, where their words take two lines', () => {
    // flow round 1216c, Kai: "Sound" alone, in the biggest OpenDyslexic spaced widest at 320, was 90 pixels in a room of 88
    // inside its key's padding; with 2.6 more at each side, every key's words are inside it at all 27 settings at 320 to 390
    const narrow = readFileSync(root('site/css/site.css'), 'utf8').split('@media (max-width: 23.5rem) {')[1].split('\n}\n')[0];
    assert.match(narrow, /\n {2}\.reel-keys\.wordy button \{ padding-inline: 0\.125rem; \}/);
  });

  it('wrap as they will only where a single word is too wide even so', () => {
    assert.equal(pair(row({ tight: true, wordyFits: false })), 'one row, or as they will');
    const keys = row();
    keys.classes.add('wordy');
    assert.equal(pair(keys), 'paired', 'and a pair that fits again goes back to one line each');
  });
});

describe('a reel that fills the screen', () => {
  const player = playerHtml('gas-meter'), css = readFileSync(root('site/css/site.css'), 'utf8'), code = readFileSync(root('site/js/player.js'), 'utf8');

  it('has a button for it in the corner of the picture, with a name, there from the first where the scripts are on, and out of sight where they are not', () => {
    // round 108, 1536 x 730: an example's player, under the picture there, showed it once its script woke, and the bar beside it
    // grew 18 pixels, moving everything under it down, at the foot of the first screen
    assert.match(player, /<button class="reel-full" type="button" aria-label="Fill the screen"><svg class="ico on"[^>]*>.*?<\/svg><svg class="ico"[^>]*>.*?<\/svg><\/button>\s*<\/div>\s*<div class="reel-seek"/s);
    assert.match(code, /this\.fullKey\.hidden = false;/);
    assert.doesNotMatch(code, /fullKey\.setAttribute\('aria-pressed'/, 'its name says what it does: "Leave full screen, pressed" was said to have left it');
    for (const name of pages) if (/class="reel[ "]/.test(html[name])) assert.match(html[name], /class="reel-full"/, `${name}: every player has it`);
  });

  it('is not left lying on the last thing\'s name: over the picture its button goes while the reel plays and the pointer rests', () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      const classes = new Set(['is-playing']), r = Object.assign(Object.create(ReelPlayer.prototype), { goes: true, root: { classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) } } });
      const gone = () => classes.has('is-rested');
      r.stir();
      mock.timers.tick(RESTS_MS - 1);
      assert.ok(!gone(), 'seen for a moment as the reel begins');
      mock.timers.tick(1);
      assert.ok(gone());
      r.stir();
      assert.ok(!gone(), 'back at once as the pointer moves');
      mock.timers.tick(RESTS_MS - 1);
      r.stir();
      mock.timers.tick(RESTS_MS - 1);
      assert.ok(!gone(), 'and there for as long as it keeps moving');
      mock.timers.tick(1);
      assert.ok(gone());
      r.goes = false;
      r.stir();
      mock.timers.tick(60_000);
      assert.ok(!gone(), 'and there all the while it is paused, or over');
    } finally { mock.timers.reset(); }
    assert.match(code, /this\.root\.addEventListener\('pointermove', \(\) => this\.stir\(\)\);/);
    assert.match(code, /if \(this\.fullKey && this\.goes !== state\.playing\) \{ this\.goes = state\.playing; this\.stir\(\); \}/);
    // the keyboard finds it all the same, and a press where it was is the picture's, which pauses the reel
    assert.match(css, /\n\.reel\.is-rested \.reel-full:not\(:focus-visible\) \{ opacity: 0; pointer-events: none; \}/);
    const small = css.slice(css.indexOf('@container reel (max-width: 31rem)'), css.indexOf('/* A reel that fills the screen:'));
    assert.match(small, /\n {2}\.reel\.is-rested:not\(\.is-full\) \.reel-full:not\(:focus-visible\) \{ opacity: 1; pointer-events: auto; \}/, 'beside the bar it is over nothing, and stays');
  });

  it('is laid over the whole page where the browser will not make it the whole screen, as on an iPhone', () => {
    assert.match(code, /if \(!this\.root\.requestFullscreen\) \{ over\(\); return; \}/);
    assert.match(code, /this\.root\.requestFullscreen\(\)\.then\([^;]*, over\);/, 'and where the browser refuses');
    assert.match(css, /:root \.reel\.is-filling \{ position: fixed; inset: 0; z-index: 200;/);
    assert.match(css, /html\.reel-filling \{ overflow: hidden; \}/, 'with the page under it held still');
    // on a reel's own page the frame it has over the box under it outweighed that: it kept its frame, and a strip of the sky beside it (24 Dec 2026)
    const framed = css.indexOf('\n  .watch-pair:has(> .mynotes:not([hidden])) > .reel { margin: calc('), bare = css.indexOf('\n  .watch-pair:has(> .mynotes:not([hidden])) > .reel.is-filling { margin: 0; box-shadow: none; }');
    assert.ok(framed > 0 && bare > framed, 'and nothing of the page is seen beside it');
  });

  it('gives the picture all the room its words and buttons leave, and puts the words beside the buttons on a phone on its side', () => {
    assert.match(css, /:root \.reel\.is-full \{ display: grid; grid-template-rows: minmax\(0, 1fr\) auto auto auto;/);
    assert.match(css, /\.reel\.is-full canvas \{ width: min\(100cqw, 100cqh \* 16 \/ 9\); \}/);
    const side = /@media \(max-height: 34rem\) and \(min-width: 35rem\) and \(orientation: landscape\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.match(side, /\n {2}:root \.reel\.is-full \{ grid-template-columns: minmax\(30%, 1fr\) auto;/);
  });

  it('has words that grow with the screen, for the back row of a class, never smaller than on the page', () => {
    // strangers I5, 23 Dec 2026: on a board of 1920 x 1080 the picture filled it and the words under it stayed at 22 pixels
    const px = (rule, { w, h, rem = 16 }) => {
      const [, base, tall, wide] = /font-size: max\(([\d.]+)rem, min\(([\d.]+)vh, ([\d.]+)vw\)\)/.exec(rule);
      return Math.round(Math.max(base * rem, Math.min(tall * h / 100, wide * w / 100)));
    };
    const wide = /@media \(min-width: 60rem\) and \(min-height: 34\.01rem\) \{\n(\s+\.reel\.is-full[^\n]*\n)+\}/.exec(css)[0];
    const words = /\.reel\.is-full \.reel-words \{[^}]*\}/.exec(wide)[0], whole = /\.reel\.is-full\.all-words \.reel-words \{[^}]*\}/.exec(wide)[0];
    assert.deepEqual([{ w: 1920, h: 1080 }, { w: 1280, h: 720 }, { w: 1024, h: 768 }, { w: 1024, h: 768, rem: 20.8 }].map((screen) => px(words, screen)), [48, 32, 26, 29], 'a board, a laptop, an old board, and the biggest letters on that');
    assert.equal(px(whole, { w: 1920, h: 1080 }), 33, 'all of a scene\'s words by less');
    // a phone's own sizes are its page's, which a rule of the full screen's outside this would outweigh: 19 became 22 while this was being made
    assert.equal(css.replace(wide, '').match(/\.reel\.is-full[^{]*\.reel-words \{[^}]*font-size/g).length, 2, 'only half a phone\'s screen and a phone on its side have others');
  });

  it('gives the picture the room in half a phone\'s screen too, with a map in the other half: its words over its keys, and no room kept for Stop', () => {
    // 24 December 2026: at 390 x 360 the picture was 115 pixels tall beside keys two by two, and 12 where the reel had been waited for
    const half = /@media \(max-height: 34rem\) and \(max-width: 34\.99rem\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.match(half, /^\n {2}:root \.reel\.is-full \{ grid-template-columns: minmax\(0, 1fr\); \}/, 'one part under another, as a phone upright has them, none wider than the screen');
    assert.match(half, /\n {2}\.reel\.is-full \.reel-title, \.reel\.is-full \.reel-time \{ display: none; \}/);
    assert.match(half, /\n {2}\.reel\.is-full \.reel-keys button \{ min-height: 2\.75rem;/, 'still 44 pixels for a finger');
    const both = /@media \(max-height: 34rem\) \{\n( {2}\.reel\.is-full \.reel-keys\.paired [^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.match(both, /^ {2}\.reel\.is-full \.reel-keys\.paired \{ display: flex; flex-wrap: nowrap;/, 'and one row of them in the biggest letters too, there and on a phone on its side');
    assert.match(both, /\n {2}\.reel\.is-full \.reel-keys\.paired \.reel-sound > span \{ font-size: 0; \}/, 'the sound\'s words unseen, and still said by a screen reader');
    assert.match(css, /#watch\[data-state="writing"\] \.reel\.is-waiting:not\(\.is-full\) \.reel-stop\[hidden\] \{ display: block !important;/, 'Stop\'s room is the wait\'s, not a full screen\'s');
  });

  it('keeps every rule a browser with no :has() can read, as Firefox 115 is, the last for Windows 7', () => {
    // it throws the whole of a list away for one selector it does not know: with the reel's own width went its picture (24 December 2026)
    const plain = css.replace(/\/\*[\s\S]*?\*\//g, ''), commas = (list) => { const parts = ['']; let deep = 0; for (const c of list) { deep += c === '(' ? 1 : c === ')' ? -1 : 0; if (c === ',' && !deep) parts.push(''); else parts[parts.length - 1] += c; } return parts; };
    const mixed = [...plain.matchAll(/([^{};]+)\{/g)].map(([, list]) => list.trim()).filter((list) => !list.startsWith('@') && list.includes(':has(') && !commas(list).every((one) => one.includes(':has(')));
    assert.deepEqual(mixed, [], 'a list where some have :has() and some have not is two rules');
  });

  it('gives the picture the whole height of a phone on its side, the words and the keys in a column beside it, but for bigger letters', () => {
    // 24 December 2026: under the picture they left it 35 in every 100 of the screen, with an empty strip at each side of it
    const beside = [...css.matchAll(/@media \(max-height: 34rem\) and \(min-width: 35rem\) and \(orientation: landscape\) \{\n( {2}html:not[\s\S]*?)\n\}/g)].map(([, rules]) => rules)[0] ?? '';
    const usual = 'html:not([data-size="2"], [data-size="3"], [data-space="2"], [data-space="3"], [data-font="opendyslexic"]) .reel';
    for (const rule of beside.split('\n')) assert.ok(rule.trim().replace('@supports (height: 100dvh) { ', '').startsWith(usual), rule);
    assert.match(beside, /grid-template-columns: minmax\(0, 1fr\) var\(--beside\);/);
    assert.match(beside, /\.reel\.is-full > \.reel-screen \{ grid-area: 1 \/ 1 \/ 3 \/ 2; \}/);
    const column = (w, h) => Math.max(14.5 * 16, w - ((h - 16) * 16) / 9), picture = (w, h) => Math.min(w - column(w, h), ((h - 16) * 16) / 9);
    for (const [w, h] of [[844, 340], [667, 331], [800, 360], [932, 380]]) { const wide = picture(w, h); assert.ok((wide * wide * 9) / 16 / (w * h) > 0.47, `${w} by ${h}: ${Math.round((100 * wide * wide * 9) / 16 / (w * h))}`); }
  });

  it('leaves the words beside the keys, on a phone on its side, at least 30 in every 100 of the width, the keys two by two where four do not fit what is left', () => {
    // round P11 on a phone, Maureen: in the biggest OpenDyslexic spaced widest, four keys in a row took 593 of 740 pixels, and
    // left the words 106, out of which a word ran into Back (33 at 667 x 375), and the picture 184 x 103
    const side = /@media \(max-height: 34rem\) and \(min-width: 35rem\) and \(orientation: landscape\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.match(side, /\n {2}:root \.reel\.is-full \{ grid-template-columns: minmax\(30%, 1fr\) auto; grid-template-rows: minmax\(0, 1fr\) auto auto; \}/);
    assert.match(side, /\.reel\.is-full \.reel-keys \{ width: auto; margin: 0; flex-wrap: wrap;/, 'a row they can leave, so pairKeys sees four that do not fit and pairs them');
    assert.doesNotMatch(side, /flex-wrap: nowrap/);
  });

  it('has Again and Next ask for no more room than the keys had, at the end of a film in bigger or wider letters on a phone on its side', () => {
    // as wide as their words on one line, they left the last words 30 in every 100: the picture was 60 pixels wide of 667, and the key out of full screen off the top (24 December 2026)
    const bigger = 'html:is([data-size="2"], [data-size="3"], [data-space="2"], [data-space="3"], [data-font="opendyslexic"]) ';
    const rule = (selector) => css.split(`@media (max-height: 34rem) {\n  ${bigger}`)[1]?.split('\n}')[0].split(`${selector} { `)[1]?.split(' }')[0] ?? '';
    assert.match(rule('.reel.has-turn.is-full > .reel-turn'), /width: 0; min-width: 100%; flex-wrap: nowrap;/, 'nothing asked of its column, and all of it taken');
    assert.match(rule('.reel.is-full > .reel-turn > :is(button, .btn)'), /min-width: 0;.*font-size: min\(0\.9375rem, 4\.6vw\); letter-spacing: 0\.02em;/, 'their letters no wider apart than they need, as the keys\' are');
  });

  it('keeps its keys, on a phone on its side, clear of the bar and of the screen\'s foot, and the key out of full screen in line with them', () => {
    const side = /@media \(max-height: 34rem\) and \(min-width: 35rem\) and \(orientation: landscape\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.match(side, /\.reel\.is-full \.reel-keys \{[^}]*padding: calc\(var\(--u\) \* 4\) calc\(var\(--u\) \* 3\) calc\(var\(--u\) \+ max\(calc\(var\(--u\) \* 3\), env\(safe-area-inset-bottom, 0px\)\)\); \}/, '12 px clear above and below their frames, more over a home bar');
    assert.match(side, /\.reel\.is-full \.reel-full \{ bottom: calc\(var\(--u\) \* 4\); right: calc\(var\(--u\) \* 3\); \}/, '12 px above the bar, its right edge on the keys\' right edge');
  });

  it('sets a line of words, on a phone on its side, level with the keys beside it', () => {
    // round P5 on a phone: a scene's one line stood at the top of the room kept for two, 12 px over the keys' middle
    const side = /@media \(max-height: 34rem\) and \(min-width: 35rem\) and \(orientation: landscape\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.match(side, /\n {2}\.reel\.is-full \.reel-words > p \{ align-self: center; \}/);
    assert.match(side, /\.reel\.is-full \.reel-cap \{[^}]*align-content: center; \}/, 'in the room kept, itself in the middle of the band');
  });

  it('is left with the same button, with F, or with Escape', () => {
    assert.match(code, /aria-label', on \? 'Leave full screen' : 'Fill the screen'\)/);
    assert.match(code, /else if \(asks === 'full'\) \{ if \(this\.fullKey\) this\.toggleFull\(\); \}/);
    assert.match(code, /filling: this\.root\.classList\.contains\('is-filling'\)/);
    assert.match(code, /if \(key === 'Escape'\) return filling \? 'leave' : null;/);
  });

  it('shows every word of a line this device has nothing to play on, and tells the service nothing is missing', () => {
    const told = [], reel = Object.assign(Object.create(ReelPlayer.prototype), { root: { dispatchEvent: (e) => told.push(e.detail) }, unsaid: new Set(), player: { state: {} }, changed() { told.push([...this.unsaid]); } });
    for (const how of ['silent', 'silent', 'heard', 'asked', 'unsaid', 'found']) reel.unheard(2, how);
    assert.deepEqual(told, [[2], [], { scene: 3, how: 'asked' }, { scene: 3, how: 'unsaid' }, [2], { scene: 3, how: 'found' }, []]);
  });

  it('fills the screen once for F however long it is held, and switches the sound once for M', () => {
    const did = [], picture = { closest: () => null, classList: { contains: () => false } };
    const reel = Object.assign(Object.create(ReelPlayer.prototype), {
      root: picture, seek: {}, player: {}, fullKey: {}, heldDown: heldKeys(), toggleFull: () => did.push('full'), toggleShown: () => did.push('stopped'), toggleSound: () => did.push('sound'), onward: () => did.push('on')
    });
    for (const key of ['f', 'm', ' ']) for (let i = 0; i < 90; i++) reel.keyed({ key, repeat: i > 0, target: picture, preventDefault() { if (key === ' ' && i === 89) did.push('the page stays where it is'); } });
    assert.deepEqual(did.splice(0), ['full', 'sound', 'stopped', 'the page stays where it is']);
    for (let i = 0; i < 90; i++) reel.keyed({ key: 'ArrowRight', repeat: i > 0, target: picture, preventDefault() {} });
    assert.deepEqual(did, ['on'], 'and an arrow no faster than a picture may change (HELD_MS, touch.js)');
    const code = readFileSync(root('site/js/player.js'), 'utf8');
    assert.match(code, /if \(e\.repeat && e\.key === 'Enter' && e\.target\.closest\('button'\)\) e\.preventDefault\(\);/, 'nor does Enter held on the button');
    assert.match(code, /\n {6}if \(this\.heldDown\(e, true\)\) return;\n {6}this\.intro = false;\n {6}asking\(this, \(\) => this\.seekTo\(to\)\);/, 'and along the bar');
  });

  it('takes the keyboard from its button when that is pressed with a mouse, so Space stops the reel, still full', () => {
    // who-pays F4, 23 Dec 2026: a teacher filled the class's board with a press, and Space to stop it shrank it back, talking on
    const was = globalThis.matchMedia, did = [];
    const button = { closest: (selector) => (/\bbutton\b/.test(selector) ? {} : null) }, picture = { closest: () => null, focus(options) { did.push('the reel has the keyboard'); assert.deepEqual(options, { preventScroll: true }); on = picture; } };
    let on = button;
    Object.assign(picture, { classList: { contains: () => false } });
    const reel = Object.assign(Object.create(ReelPlayer.prototype), { root: picture, seek: {}, player: {}, heldDown: heldKeys(), toggleFull: () => did.push('full'), toggleShown: () => did.push('stopped') });
    const space = () => reel.keyed({ key: ' ', target: on, preventDefault() {} });
    try {
      globalThis.matchMedia = () => ({ matches: true });
      reel.pressedFull({ detail: 1 });
      space();
      assert.deepEqual(did.splice(0), ['full', 'the reel has the keyboard', 'stopped']);
      assert.equal(picture.tabIndex, -1, 'and Tab never stops on it');
      on = button;
      reel.pressedFull({ detail: 0 });
      space();
      assert.deepEqual(did.splice(0), ['full'], 'pressed with a key, it is still that key\'s: Space presses it again');
      globalThis.matchMedia = () => ({ matches: false });
      reel.pressedFull({ detail: 1 });
      assert.deepEqual(did, ['full'], 'under a finger the keyboard stays where it was');
    } finally {
      globalThis.matchMedia = was;
    }
    assert.match(code, /this\.fullKey\.onclick = \(e\) => this\.pressedFull\(e\);/);
    assert.match(css, /\n\.reel:focus \{ outline: none; \}/, 'and no ring is drawn round the whole player');
  });

  it('is left with a promise kept only once the browser has left its full screen, for what comes after to be done on the page', async () => {
    // the bug hunt of 12 December 2026: Make your own now, pressed at the end of a shared reel that filled the screen,
    // came out of it with the keyboard still on itself, as the box was given it before the browser had left
    const was = globalThis.document, done = [];
    let exits = 0, leave;
    const full = { classList: { contains: (name) => name === 'is-full' } };
    globalThis.document = { fullscreenElement: full, exitFullscreen: () => { exits += 1; return new Promise((go) => { leave = go; }); } };
    try {
      const reel = Object.assign(Object.create(ReelPlayer.prototype), { root: full, leaving: null, filled: (on) => done.push(on ? 'full' : 'put back') });
      reel.leaveFull().then(() => done.push('box'));
      reel.leaveFull().then(() => done.push('again'));   // pressed twice, or the theatre's link and its closing, as it leaves
      await new Promise((go) => setImmediate(go));
      assert.deepEqual(done, [], 'not before the browser has left');
      assert.equal(exits, 1, 'asked to leave once');
      globalThis.document.fullscreenElement = null;
      leave();
      await new Promise((go) => setImmediate(go));
      assert.deepEqual(done, ['put back', 'box', 'again'], 'the film first, should the browser not say so itself');
      assert.equal(reel.leaving, null);
      // laid over the page instead, as on an iPhone: back at once
      const filled = [];
      const over = Object.assign(Object.create(ReelPlayer.prototype), { root: { classList: { contains: (name) => name === 'is-filling' } }, leaving: null, filled: (on) => filled.push(on) });
      await over.leaveFull();
      assert.deepEqual(filled, [false]);
      // and a reel that does not fill the screen has nothing to leave
      const still = Object.assign(Object.create(ReelPlayer.prototype), { root: { classList: { contains: () => false } }, leaving: null, filled: () => assert.fail('nothing to leave') });
      await still.leaveFull();
    } finally {
      globalThis.document = was;
    }
    assert.match(code, /if \(document\.fullscreenElement === this\.root \|\| this\.root\.classList\.contains\('is-filling'\)\) \{ this\.leaveFull\(\); return; \}/, 'and its button leaves it the same way');
  });
});

describe('what a phone is told while a reel plays', () => {
  const reel = parseReelJson(readFileSync(root('reels/gas-meter/reel.json'), 'utf8')), code = readFileSync(root('site/js/player.js'), 'utf8');

  it('names the scene and the reel it is from, for the lock screen, with a picture the site serves', () => {
    const told = nowPlaying(reel, 2);
    assert.deepEqual([told.title, told.artist, told.album], [`3. ${reel.scenes[2].title}`, 'How to read your gas meter', 'Pixel Reel']);
    assert.deepEqual(told.artwork.map((picture) => picture.sizes), ['192x192', '512x512']);
    for (const picture of told.artwork) assert.ok(staticFile(picture.src), `${picture.src} is there to be shown`);
  });

  it('of a reel somebody asked for is only that it is Pixel Reel, and nothing at all once it ends, its page is left, or, over their own trouble, it is paused', () => {
    // "When someone keeps coming into your room" stood on a child's lock screen from the first scene until the page was closed (24 Dec 2026)
    const was = [Object.getOwnPropertyDescriptor(globalThis, 'navigator'), globalThis.window], keys = {}, phone = { metadata: null, playbackState: 'none', setActionHandler: (name, press) => { keys[name] = press; } };
    Object.defineProperty(globalThis, 'navigator', { value: { mediaSession: phone }, configurable: true });
    globalThis.window = { MediaMetadata: class { constructor(said) { Object.assign(this, said); } } };
    const playerOf = () => Object.assign(Object.create(ReelPlayer.prototype), { show: { name: 'one', reel }, player: { playing: true, index: 0 } });
    const shown = () => (phone.metadata ? [phone.metadata.title, phone.metadata.artist, phone.metadata.album] : null), held = () => Object.values(keys).filter(Boolean).length;
    try {
      const asked = playerOf();
      asked.hush();
      for (const index of [0, 1, 2]) { asked.tellPhone({ playing: true, index }); assert.deepEqual(shown(), ['Pixel Reel', '', '']); }
      asked.tellPhone({ playing: false, index: 2 });
      assert.deepEqual([shown(), phone.playbackState, held()], [['Pixel Reel', '', ''], 'paused', 4], 'paused, headphones still play it');
      asked.tellPhone({ playing: false, ended: true, index: 2 });
      assert.deepEqual([shown(), phone.playbackState, held()], [null, 'none', 0]);
      asked.tellPhone({ playing: true, index: 0 });
      assert.deepEqual([shown(), held()], [['Pixel Reel', '', ''], 4], 'and there again as it is played again');
      // Claude says it is their own trouble while it is paused: it goes that moment
      asked.player = { playing: false, index: 0 };
      asked.hush({ letGo: true });
      assert.deepEqual([shown(), phone.playbackState, held()], [null, 'none', 0]);
      // and one of the site's own is named while it plays, and lets go at its end as any other
      const ours = playerOf();
      ours.tellPhone({ playing: true, index: 1 });
      assert.deepEqual(shown(), [`2. ${reel.scenes[1].title}`, reel.title, 'Pixel Reel']);
      asked.leavePhone();
      assert.ok(shown(), 'only the player that has it gives it up');
      ours.tellPhone({ playing: false, ended: true, index: 1 });
      assert.equal(shown(), null);
    } finally {
      Object.defineProperty(globalThis, 'navigator', was[0]);
      globalThis.window = was[1];
    }
    assert.match(code, /addEventListener\?\.\('pagehide', \(\) => onPhone\?\.leavePhone\(\)\);/);
  });

  it('has the buttons on a lock screen and on headphones do what the player\'s own do', () => {
    assert.match(code, /phoneKeys\(phone, \{ play: \(\) => this\.start\(\), pause: \(\) => this\.pause\(\), previoustrack: \(\) => this\.backward\(\), nexttrack: \(\) => this\.onward\(\) \}\);/);
    assert.match(code, /if \(!phone \|\| !window\.MediaMetadata\) return;/, 'and leaves alone a browser that has no such thing');
    assert.match(code, /this\.tellPhone\(state\);/, 'told again whenever the scene, or playing, changes');
  });
});

describe('the whole reel on one page', () => {
  const css = readFileSync(root('site/css/site.css'), 'utf8');

  it('has, for every scene, its number, its title, its few words and the moment its picture is finished', () => {
    const source = readFileSync(root('reels/gas-meter/reel.json'), 'utf8'), manifest = JSON.parse(readFileSync(root('reels/gas-meter/audio/manifest.json'), 'utf8'));
    const show = showOf('gas-meter', source, manifest, '/reels/gas-meter/audio/'), page = sheetOf(show);
    assert.equal(page.length, show.reel.scenes.length);
    assert.deepEqual(page.map(({ n }) => n), [1, 2, 3, 4, 5, 6]);
    assert.deepEqual([page[2].title, page[2].words], ['Read left to right', 'Write down the numbers, left to right.']);
    for (const [i, { at }] of page.entries()) assert.equal(at, show.durations[i] / 1000, 'the end of the scene, when everything in its picture has arrived');
  });

  it('has every word said in it, for somebody who chose that in Easier reading', () => {
    const source = readFileSync(root('reels/gas-meter/reel.json'), 'utf8'), manifest = JSON.parse(readFileSync(root('reels/gas-meter/audio/manifest.json'), 'utf8'));
    const show = showOf('gas-meter', source, manifest, '/reels/gas-meter/audio/'), few = sheetOf(show), all = sheetOf(show, true);
    assert.deepEqual(all.map(({ words }) => words), show.reel.scenes.map((scene) => scene.say), 'what cannot be heard can be read, and printed');
    assert.notDeepEqual(all.map(({ words }) => words), few.map(({ words }) => words));
    // and to take away with nothing but words in it, whatever is chosen in Easier reading
    assert.equal(plainWordsOf({ reel: { title: 'Tea', scenes: [{ title: 'Boil it', caption: 'Boil it.', say: 'First, boil the kettle.' }, { title: 'Pour', caption: 'Pour it.' }] }, durations: [1000, 1000] }), 'Tea\n\n1. Boil it\nFirst, boil the kettle.\n\n2. Pour\nPour it.\n');
    assert.deepEqual(sheetOf({ reel: { scenes: [{ title: 'Tea', caption: 'Boil it.' }] }, durations: [1000] }, true)[0].words, 'Boil it.', 'a scene with nothing said keeps its few words');
  });

  it('ends on an empty square, for whoever is reading: the box itself under one of ours, and the way to it under one somebody was sent', () => {
    const ours = watchPage('volcano', 'https://reels.example', { here: 'on' }), sent = sitePage('reel', 'https://reels.example', { values: { here: 'on', reeltitle: 'Tea', reelid: 'abcdefghijklmnopqrstuv', reelstate: 'ready' } });
    const list = (page) => page.match(/<ol class="steps storyboard strip" id="sheet-list"[^>]*>([\s\S]*?)<\/ol>\s*<(?:\/div>\s*<\/section>|div class="scan sheet-phone">)/)[1];
    assert.match(list(ours), /<\/li><li class="strip-yours strip-box" lang="en">[\s\S]*What have you always wondered\?[\s\S]*id="mynotes-box"[\s\S]*<\/li>\s*$/, 'the last of them');
    assert.equal(ours.split('id="mynotes-box"').length, 2, 'and the one box on the page');
    assert.match(ours, /id="mynotes-box"[^>]*maxlength="60000"[^>]*placeholder="A question, a letter, a link"/, 'for anything at all from the first, not a question about this one till the script came');
    assert.match(list(sent), /^\s*<li class="strip-yours" lang="en"><a href="#mynotes-box"[^>]*><span>What have you always wondered\?<\/span>/);
    for (const page of [ours, sent]) assert.match(page, /aria-labelledby="own-title" hidden/, 'nor is it asked twice');
    // where the service makes no reels there is nothing to ask, so no empty square, and what Pixel Reel is stands after the reel
    for (const page of [html['watch/offside-rule'], html.reel]) { assert.doesNotMatch(page, /strip-yours|always wondered/); assert.match(page, /aria-labelledby="own-title">/); }
    // whoever made it has Ask more about it, and nobody is asked it under somebody's own trouble, known at once or only as it is written
    assert.match(readFileSync(root('site/js/watch.js'), 'utf8'), /\n {4}quieten\(moment\.cares\);\n[^\n]*\n {4}const unasked = Boolean\(moment\.cares \|\| moment\.quietly \|\| moment\.danger\) \|\| !above\.hidden;\n {4}document\.querySelector\('\.watch-in'\)\?\.toggleAttribute\('data-unasked', unasked\);\n {4}if \(unasked\) document\.querySelector\('\.strip-yours'\)\?\.remove\(\);/);
  });
  it('tells the box in it whether a reel can be made at all, and leads on where no script can ask', () => {
    // the second reader: a whole letter was pasted while making was paused, and was refused only as Make it was pressed; and with no scripts it was a box that did nothing
    const ours = watchPage('volcano', 'https://reels.example', { here: 'on' }), comic = readFileSync(root('site/css/answer.css'), 'utf8');
    assert.match(ours, /id="sheet-list" data-here="on" data-mic="off">/, 'as the box on the home page has it (notes.js)');
    assert.match(ours, /<a class="strip-still" href="\/how"><span>What have you always wondered\?<\/span><strong class="btn btn-gold">See what it is<\/strong><\/a><\/li>/);
    assert.match(comic, /\n:root:not\(\[data-scripts\]\) \.strip-box > \.mynotes, :root\[data-scripts\] \.strip-box > \.strip-still \{ display: none; \}/);
  });
  it('keeps the square for a phone to be pointed at, under it', () => {
    assert.match(html['watch/offside-rule'], /<\/ol>\s*<div class="scan sheet-phone">\s*<svg[\s\S]*?<h3>Watch it on your phone<\/h3><p>Point its camera at this square\.<\/p>/);
  });
  it('is paper cards on paper, as ever: no rule of a comic for a screen reaches them there', () => {
    // the second reader: an odd last scene printed two columns wide, and three scenes the whole width of a sheet turned on its side
    let comic = readFileSync(root('site/css/answer.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const blocks = [...comic.matchAll(/@media ([^{]*)\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g)];
    for (const [whole, what] of blocks) { assert.match(what, /^(screen|print|\(max-width: 40rem\))/, `${what}: said for a screen or for paper, or for a phone`); if (what.startsWith('screen')) comic = comic.replace(whole, ''); }
    for (const [, rule] of comic.matchAll(/([^{}]+)\{/g)) for (const one of rule.split(',')) assert.doesNotMatch(one.trim(), /^\.strip(\s*$| p| > li(?!\.strip-yours| > \.strip-paper))/, `${one.trim()}: not under a reel on paper`);
    assert.match(comic, /\.strip:not\(\.storyboard\) > li \{ display: flex; flex-direction: column; margin: 0; border: 2px solid #0b1322;/, "and an answer's own page says all of its own there");
  });
  it('keeps the reader\'s own room between lines, and what a letter says in it dark on its cream', () => {
    const comic = readFileSync(root('site/css/answer.css'), 'utf8');
    assert.match(comic, /\.strip > li > p \{[^}]*line-height: calc\(var\(--leading\) - 0\.15\);/, 'and only of what is said: not of the card for 999 in the box, which was made small by it');
    assert.match(comic, /\.strip\.storyboard > \.step \{ --ink: #141b2d; --ink-soft: #454f68;/, 'on dark paper "Your letter says" was cream on cream, 1.1 to 1');
  });
  it('has the empty square in the colours of the page, as the box in it is, so its words show on dark paper too', () => {
    const comic = readFileSync(root('site/css/answer.css'), 'utf8');
    assert.match(comic, /\.strip > \.strip-box \{ background: var\(--card\); color: var\(--ink\); --focus: inherit; \}/);
  });
  it('is on the page a reel is watched on, with a button to print it', () => {
    for (const name of ['reel', 'watch/offside-rule']) assert.match(html[name], /<button class="btn btn-paper" type="button" id="sheet-print">Print it<\/button>/, name);
    // a made reel's page knows nothing of the reel until it asks, so the part is out of sight until the reel is ready
    assert.match(html.reel, /<section class="section sheet-part strip-part" id="sheet" aria-labelledby="sheet-title" hidden>/);
    assert.match(html.reel, /<ol class="steps storyboard strip" id="sheet-list">\s*<\/ol>/);
    // a watch page has every scene from the start, so nothing under the part moves down when the reel has loaded
    assert.match(html['watch/offside-rule'], /<section class="section sheet-part strip-part" id="sheet" aria-labelledby="sheet-title">/);
    for (const [name, title] of [['watch/offside-rule', 'The offside rule, at last'], ['reel', 'Every scene']]) {
      assert.ok(html[name].includes(`<h2 id="sheet-title"><span class="on-screen">Or read it.</span><span class="on-paper" id="sheet-name">${title}</span></h2>`), `${name}: on paper it has the reel's own name`);
    }
    for (const script of ['sheet', 'watch']) assert.doesNotMatch(readFileSync(new URL(`../site/js/${script}.js`, import.meta.url), 'utf8'), /'sheet-title'/, `${script}.js writes the name alone, and leaves what tells the two apart`);
    const steps = html['watch/offside-rule'].match(/<ol class="steps storyboard strip" id="sheet-list"[^>]*>(.*?)<\/ol>/s)[1];
    assert.equal(steps.match(/<li class="step">/g).length, 6);
    assert.match(steps, /^<li class="step"><canvas class="shot" width="960" height="540" aria-hidden="true"><\/canvas><p class="step-n" aria-hidden="true">1<\/p><h3>[^<]+<\/h3><p class="on-screen">[^<]+<\/p><p class="on-paper">The rule everybody argues about\. It is simpler than it sounds\.<\/p><\/li>/, 'all that is said on a screen, and its few words on paper');
    assert.ok(!html.home.includes('id="sheet"'), 'and nowhere else');
  });

  it('has its player\'s caption box as tall as its longest caption before the script wakes', () => {
    const player = playerHtml('offside-rule');
    const words = player.match(/<div class="reel-words" aria-hidden="true">(.*?)<\/div>/s)[1];
    assert.equal(words.match(/<p/g).length, 8, 'the words before it starts, each scene\'s, and the words before it starts with the sound off');
    assert.match(words, /^<p class="on" data-loud>Sound will start\.<span class="by-keys">[^<]+<\/span><\/p><p>The rule everybody argues about\./, 'only the first showing');
    assert.match(css, /\.reel-time \{ min-width: 4ch;/, 'and room for its length beside the title');
  });

  it('is the only thing on paper, black on white, with no scene cut in two by the end of a sheet', () => {
    const print = css.slice(css.indexOf('@media print {\n  .top'));
    assert.match(print, /\n {2}\.page-reel main > :not\(\.sheet-part\), \.page-watch main > :not\(\.sheet-part\), #sheet-print \{ display: none !important; \}/);
    assert.match(print, /body \{ background: #fff; color: #000; \}/);
    assert.match(print, /\.storyboard \.step \{ break-inside: avoid;/);
    assert.match(print, /\.sheet-made \{ display: block;/, 'and it says where it came from');
    assert.match(css, /\n\.sheet-made \{ display: none; \}/, 'which the screen does not');
  });
});

describe('the colour of the paper', () => {
  const css = readFileSync(root('site/css/site.css'), 'utf8'), layout = readFileSync(root('site/layout.html'), 'utf8');
  const papers = [...layout.matchAll(/<input type="radio" name="paper" value="([a-z]+)"( checked)?><span class="p-([a-z]+)">(\w+)<\/span>/g)].map(([, value, usual, swatch, name]) => ({ value, usual: Boolean(usual), swatch, name }));
  /** How much brighter one colour is than another, as the rules for readable text count it: 1 (the same) to 21 (black on white). */
  const contrast = (a, b) => {
    const light = (hex) => {
      const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
    };
    const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const root0 = /:root \{([^}]*)\}/.exec(css)[1];
  const coloursOf = (value) => {
    const rule = value === 'cream' ? root0 : new RegExp(`html\\[data-paper="${value}"\\] \\{([^}]*)\\}`).exec(css)?.[1];
    const colour = (name) => new RegExp(`--${name}: (#[0-9a-f]{6})`).exec(rule ?? '')?.[1] ?? new RegExp(`--${name}: (#[0-9a-f]{6})`).exec(root0)[1];
    return rule && { paper: colour('paper'), tint: colour('tint'), card: colour('card'), ink: colour('ink'), soft: colour('ink-soft') };
  };

  it('offers cream, which is the usual one, five tints and dark', () => {
    assert.deepEqual(papers.map(({ name }) => name), ['Cream', 'Blue', 'Peach', 'Mint', 'Rose', 'Lilac', 'Dark']);
    assert.deepEqual(papers.filter(({ usual }) => usual).map(({ value }) => value), ['cream']);
  });

  it('has its colours for every paper that can be chosen, and shows each choice in its own colour', () => {
    for (const { value, swatch, name } of papers) {
      const colours = coloursOf(value);
      assert.ok(colours, `${name} has no colours in the stylesheet`);
      assert.equal(swatch, value, `${name}'s swatch is its own`);
      assert.match(css, new RegExp(`\\.pick \\.p-${value} \\{ background: ${colours.paper};`), `${name}'s swatch is the colour of its paper`);
    }
  });

  it('keeps the words standing out on every paper: far more than the least that is called readable', () => {
    for (const { value, name } of papers) {
      const { paper, tint, card, ink, soft } = coloursOf(value);
      for (const [ground, called] of [[paper, 'paper'], [tint, 'tinted paper'], [card, 'a card']]) {
        assert.ok(contrast(ink, ground) >= 12, `${name}: ink on ${called} is ${contrast(ink, ground).toFixed(1)} to 1`);
        assert.ok(contrast(soft, ground) >= 6, `${name}: the quieter ink on ${called} is ${contrast(soft, ground).toFixed(1)} to 1`);
      }
    }
  });
});

describe('following the words', () => {
  const line = "It's free. There's nothing to sign up for. No account, no name, no email address.";

  it('takes a line a sentence at a time, losing nothing of it', () => {
    const sentences = sentencesOf(line);
    assert.deepEqual(sentences, ["It's free. ", "There's nothing to sign up for. ", 'No account, no name, no email address.']);
    assert.equal(sentences.join(''), line);
    assert.deepEqual(sentencesOf('It runs 2.5 times faster! Really? "Yes." Fine'), ['It runs 2.5 times faster! ', 'Really? ', '"Yes." ', 'Fine'], 'a full stop inside a number ends nothing');
    assert.deepEqual(sentencesOf('One thing'), ['One thing']);
    assert.deepEqual(sentencesOf(''), []);
    for (const name of ['gas-meter', 'pension-letter', 'site-phone']) {
      for (const scene of parseReelJson(readFileSync(root(`reels/${name}/reel.json`), 'utf8')).scenes) assert.equal(sentencesOf(scene.say).join(''), scene.say, `${name}: ${scene.title}`);
    }
  });

  it('marks each sentence for a share of the line in proportion to its letters, and the last to the end', () => {
    const sentences = sentencesOf(line);
    assert.deepEqual([0, 0.5, 1.2, 2.5, 4, 6.5, 99].map((elapsed) => sentenceAt(sentences, 6.6, elapsed)), [0, 0, 1, 1, 2, 2, 2]);
    assert.equal(sentenceAt(['One thing'], 3, 0), 0);
    assert.equal(sentenceAt(['One thing'], 3, 30), 0);
    assert.equal(sentenceAt([], 3, 1), -1, 'a line with no sentences has none to mark');
  });

  it('is done by the player only where every word is written, and never before a reel starts or after it ends', () => {
    const code = readFileSync(root('site/js/player.js'), 'utf8'), css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(code, /follow\(\) \{\s*if \(!this\.allWords\) return;/);
    assert.match(code, /const now = this\.intro \|\| ended \|\| !line\?\.children\.length \? null :/);
    assert.match(code, /paintProgress\(\) \{\s*this\.follow\(\);/, 'as often as the bar that shows where you are is drawn');
    assert.match(css, /\.reel-words span\.now \{ color: var\(--gold\); \}/);
  });
});

describe('a reel over the page, on a laptop', () => {
  it('has its words and buttons beside its picture, wherever a reel on its own page would', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8'), wide = '@media (min-width: 70rem) and (max-height: 60rem), (min-width: 62rem) and (max-height: 46rem) {\n  .theatre {';
    assert.ok(css.includes(wide));
    const beside = css.slice(css.indexOf(wide)).split('\n}\n')[0], on = (what) => beside.includes(`html .theatre.theatre .reel:not(.is-full) > ${what}`);
    assert.ok(on('.reel-screen { display: grid; align-content: center; grid-area: 1 / 1 / 3 / 2;') && on(':is(.reel-cap, .reel-keys, .reel-turn) { grid-column: 2;') && on(':is(.reel-keys, .reel-turn) { grid-row: 2 / 4;'), 'what stands there as it plays, and at its end');
    assert.match(beside, /\.reel\.is-sorry:not\(\.is-full\) > \.reel-cap \{ grid-row: 1 \/ 4; \}/, 'and where it cannot be played');
    // three keys in a row and the sound's under them, but in bigger letters, where three do not go side by side
    const rows = [...beside.matchAll(/\n {2}(html\S* [^{]*)> \.reel-sound \{ grid-column: 1 \/ -1;/g)].map(([, which]) => which);
    assert.equal(rows.length, 1);
    for (const big of ['[data-size="3"]', '[data-space="2"]', '[data-space="3"]', '[data-font="opendyslexic"]']) assert.ok(rows[0].split(' .theatre')[0].includes(big), big);
    // every rule for it leaves the whole screen alone, which has its own
    for (const line of beside.split('\n').filter((one) => /\.reel\b/.test(one) && /\{/.test(one))) assert.match(line, /:not\(\.is-full/, line);
  });
});

describe('who reads', () => {
  const others = ['anna', 'vera', 'stuart', 'charles', 'paul'];
  const how = sitePage('how', 'https://reels.example', { narrators: others }), plain = sitePage('how', 'https://reels.example');

  it('moves nothing when Peter is heard: Stop is as wide as what it said', () => {
    // Stop, shorter, let the button after it come up beside it, and the page 40 pixels with it
    const theatre = readFileSync(root('site/js/theatre.js'), 'utf8');
    assert.match(theatre, /button\.style\.minWidth = `\$\{button\.getBoundingClientRect\(\)\.width\}px`;\n\s+button\.textContent = 'Stop';/);
    assert.match(theatre, /button\.replaceChildren\([^\n]*: label\)\);\n\s+button\.style\.minWidth = '';/, 'and its own width again once it is quiet');
  });

  it('offers a card for Peter and for each narrator the service has, each to hear and to choose, Peter chosen', () => {
    const cards = [...how.matchAll(/<li class="voice">\s*<p class="voice-name">(\w+)<\/p>\s*<p class="voice-kind">([^<]+)<\/p>\s*<button class="btn btn-teal btn-small" type="button" data-hear="([a-z-]+)">Hear (\w+)<\/button>\s*<label class="voice-pick"><input type="radio" name="narrator-british" value="([a-z]+)"( checked)?>/g)];
    assert.deepEqual(cards.map(([, name]) => name), ['Peter', 'Anna', 'Vera', 'Stuart', 'Charles', 'Paul']);
    assert.deepEqual(cards.map(([, , , , , value]) => value), ['peter', ...others]);
    assert.deepEqual(cards.filter(([, , , , , , checked]) => checked).map(([, name]) => name), ['Peter'], 'Peter reads unless someone chooses otherwise');
    for (const [, name, kind, hello, heard, value] of cards) {
      assert.equal(heard, name);
      assert.equal(hello, NARRATORS[value].hello);
      assert.match(kind, /^A (wo)?man's voice$/);
    }
    assert.match(how, /<legend>Who reads to you\?<\/legend>/);
    assert.match(how, /<p class="said" id="voices-said" role="status">Peter will read the reels you make.<\/p>/, 'somewhere to say who was chosen, with Peter from the first, so that it is said only once it changes');
  });

  it('has a hello recorded in their own voice for every narrator it knows', () => {
    for (const [narrator, { hello }] of Object.entries(NARRATORS)) {
      const { voice } = JSON.parse(readFileSync(root(`reels/${hello}/audio/manifest.json`), 'utf8'));
      // the voice the service records them in (a Speechify name may not be theirs: Vladimir is its tikhon), Peter's as he is
      assert.ok(VOICES[narrator] ? voice === VOICES[narrator].voice : voice.startsWith(narrator), `${hello} is read by ${voice}, not ${narrator}`);
      const first = parseReelJson(readFileSync(root(`reels/${hello}/reel.json`), 'utf8')).scenes[0];
      assert.match(first.say, new RegExp(`^Hello\\. I'm ${narratorName(narrator)}\\.`), `${hello} starts with their name`);
    }
  });

  it('offers only narrators the service has, and nothing at all where there is only Peter', () => {
    assert.equal(narratorsHtml(), '');
    assert.equal(narratorsHtml(['peter']), '');
    assert.equal(narratorsHtml(['nobody']), '');
    assert.ok(!plain.includes('id="voices"') && !plain.includes('{{voices}}'));
    const two = narratorsHtml(['stuart', 'zebedee', 'anna']);
    assert.deepEqual([...two.matchAll(/value="([a-z]+)"/g)].map(([, value]) => value), ['peter', 'stuart', 'anna']);
  });

  it('no longer says there is only Peter, and says no more of them than that they are computer voices', () => {
    assert.match(how, /<p class="floor-answer">You choose\.<\/p>\s*<p>Peter reads it unless you choose Anna, Vera, Stuart, Charles or Paul\. They are all computer voices\.<\/p>/);
    assert.match(sitePage('how', 'https://reels.example', { narrators: ['anna'] }), /unless you choose Anna\. They are all computer voices\.<\/p>/);
    assert.match(plain, /<p class="floor-answer">Peter\.<\/p>\s*<p>He is a computer voice\.<\/p>/);
    for (const page of [how, plain, html.press, html.terms]) assert.doesNotMatch(page, /one voice|only me|always the same voice/i);
    const peter = parseReelJson(readFileSync(root('reels/site-peter/reel.json'), 'utf8'));
    assert.doesNotMatch(peter.scenes.map((scene) => `${scene.title} ${scene.caption} ${scene.say}`).join(' '), /there's only me|one voice|every pixel reel/i);
  });

  it('says on How it works how long the wait is, as the wait itself does', () => {
    const wait = 'About half a minute.';
    assert.ok(readFileSync(root('site/js/reels.js'), 'utf8').includes(wait.slice(1, -1)), 'the wait says it too');
    assert.ok(sitePage('how', 'https://reels.example', { values: { here: 'on' } }).includes(`<span class="board-q">How long is the wait?</span> <strong>${wait}</strong>`));
    assert.match(plain, /<span class="board-q">How long is the wait\?<\/span> <strong>A minute or two\.<\/strong>/, 'where Claude writes it in a chat');
  });

  it('puts Imogen first, chosen, where Speechify\'s voices read, and Peter last', () => {
    const imogen = narratorsHtml(['imogen', 'benjamin', 'wren'], 'imogen');
    assert.deepEqual([...imogen.matchAll(/name="narrator-british" value="([a-z]+)"( checked)?/g)].map(([, name, on]) => `${name}${on ? '*' : ''}`), ['imogen*', 'benjamin', 'wren', 'peter']);
    assert.match(imogen, /id="voices" data-usual="imogen"/);
    assert.match(imogen, /data-hear="voice-imogen">Hear Imogen</);
    const how = sitePage('how', 'https://reels.example', { narrators: ['imogen', 'benjamin', 'wren'], usual: 'imogen' });
    assert.match(how, /<p>Imogen reads it unless you choose Benjamin, Wren or Peter\. They are all computer voices\.<\/p>/);
    assert.match(narratorsHtml(['anna']), /id="voices" data-usual="peter"/, 'Peter is first where he is the usual narrator');
    for (const narrator of SPEECHIFY_NARRATORS) {
      assert.ok(NARRATORS[narrator], `the site knows ${narrator}`);
      assert.equal(NARRATORS[narrator].hello, `voice-${narrator}`);
      assert.equal(JSON.parse(readFileSync(root(`reels/voice-${narrator}/audio/manifest.json`), 'utf8')).engine, 'speechify', `${narrator}'s hello is in their own voice`);
    }
  });

  it('says who reads in the home page\'s box, on a key that opens everyone to hear and choose', () => {
    const offered = { narrators: ['imogen', 'hugh', 'wren'], usual: 'imogen' };
    const home = sitePage('home', 'https://reels.example', { ...offered, values: { here: 'on' } });
    assert.match(home, /<button class="mynotes-key mynotes-voice" id="mynotes-voice" type="button" data-open="voicing" aria-haspopup="dialog" title="Choose the voice"><svg[^]*?<\/svg><span class="sr-only">Read by <\/span><span data-reader>Imogen<\/span><\/button><\/div>\s*<form class="mynotes-add"/, 'beside the box\'s name, over the box');
    const panel = /<dialog class="comfort voicing"[^]*?<\/dialog>/.exec(home)[0];
    assert.deepEqual([...panel.matchAll(/name="narrator-british" value="([a-z]+)"( checked)?/g)].map(([, name, on]) => `${name}${on ? '*' : ''}`), ['imogen*', 'hugh', 'wren', 'peter']);
    assert.deepEqual([...panel.matchAll(/data-hear="([a-z-]+)"/g)].map(([, hello]) => hello), ['voice-imogen', 'voice-hugh', 'voice-wren', 'site-peter']);
    assert.doesNotMatch(panel, /<p[ >]/, 'names and buttons, no sentences');
    assert.doesNotMatch(panel, /data-accent/, 'and no accents to go to where there is only one');
    // one choice, woken by one script: a page has the panel or the cards, under the same names, never both
    const cards = sitePage('how', 'https://reels.example', { ...offered, values: { here: 'on' } });
    for (const page of [home, cards]) assert.equal(page.match(/id="voices"/g).length, 1);
    assert.match(panel, /id="voices" data-usual="imogen"/);
    assert.ok(!cards.includes('id="voicing"'));
    // and over the cards one key says hello as whoever will read theirs, which voice.js keeps to whoever they choose, out of that one's own card
    assert.deepEqual([...cards.matchAll(/<button[^>]*data-hear="([a-z-]+)" data-hear-mine><span>Hear <span data-reader>([^<]+)</g)].map(([, ...said]) => said), [['voice-imogen', 'Imogen']]);
    for (const card of cards.split('<li class="voice').slice(1)) assert.match(card.split('</li>')[0], /type="radio"[^]*data-hear="|data-hear="[^]*type="radio"/, 'where a narrator is chosen is where their hello is');
    // and neither where there is nobody to choose, or no box to make a reel in; nor a placeholder left behind
    const alone = sitePage('home', 'https://reels.example', { values: { here: 'on' } }), connector = sitePage('home', 'https://reels.example', offered);
    for (const page of [alone, connector]) assert.ok(!page.includes('id="voicing"'));
    assert.ok(!alone.includes('mynotes-voice') && !alone.includes('{{voice'));
    // and in the keys' own row, where the box is the big words (24 Dec 2026): the same words, on a key that opens the same panel, its id only once
    assert.match(home, /<button class="mynotes-key mynotes-voice in-row" type="button" data-open="voicing" aria-haspopup="dialog" title="Choose the voice"><svg[^]*?<\/svg><span class="sr-only">Read by <\/span><span data-reader>Imogen<\/span><\/button>\s*<button class="btn btn-gold mynotes-make"/);
    // a reel asked more about from that box is read by whoever it names; beside a reel, by whoever read that one
    assert.deepEqual(noteRequest('abc', ['Why?'], { narrator: 'hugh' }), { next: 'abc', notes: ['Why?'], narrator: 'hugh' });
    assert.deepEqual(noteRequest('abc', ['Why?']), { next: 'abc', notes: ['Why?'] });
  });

  it('has the one key over the narrators say hello as whoever will read theirs, by name and by voice', async () => {
    const { startVoice } = await import('../site/js/voice.js'), names = ['imogen', 'hugh'];
    const cards = names.map((name) => { const hear = { dataset: { hear: `voice-${name}` } }, li = { querySelector: () => hear }; return { value: name, checked: false, closest: () => li }; });
    const mine = { dataset: { hear: 'voice-imogen' } }, reader = { textContent: 'Imogen' }, heard = {}, stored = {};
    const group = { dataset: { usual: 'imogen' }, querySelectorAll: (which) => (which.includes('radio') ? cards : []), addEventListener: (type, run) => { heard[type] = run; } };
    const storage = { getItem: (key) => stored[key] ?? null, setItem: (key, value) => { stored[key] = String(value); }, removeItem: (key) => { delete stored[key]; } };
    const given = { localStorage: storage, addEventListener: () => {}, dispatchEvent: () => {},
      document: { documentElement: { dataset: {} }, getElementById: (id) => (id === 'voices' ? group : null), querySelector: (which) => (which === '[data-hear-mine]' ? mine : null), querySelectorAll: (which) => (which === '[data-reader]' ? there : []) } };
    let there = [reader];
    const were = Object.keys(given).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    for (const [name, value] of Object.entries(given)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    try {
      startVoice();
      assert.deepEqual([reader.textContent, mine.dataset.hear], ['Imogen', 'voice-imogen']);
      heard.change({ target: cards[1] });
      assert.deepEqual([reader.textContent, mine.dataset.hear], ['Hugh', 'voice-hugh'], 'it said Hear Hugh, and played Imogen');
      there = [];   // as it talks its key says Stop, and its own words are out of the page
      heard.change({ target: cards[0] });
      assert.equal(reader.textContent, 'Imogen', 'and they are right once they are back');
    } finally {
      for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
    }
  });

  it('has a button for each accent, in the panel and on How it works, and one accent\'s voices in sight under them', () => {
    const offered = { narrators: SPEECHIFY_NARRATORS, usual: 'imogen' };
    const home = sitePage('home', 'https://reels.example', { ...offered, values: { here: 'on' } }), how = sitePage('how', 'https://reels.example', offered);
    const panel = /<dialog class="comfort voicing"[^]*?<\/dialog>/.exec(home)[0], cards = /<fieldset class="wrap voices"[^]*?<\/fieldset>/.exec(how)[0];
    const accents = byAccent(['imogen', ...SPEECHIFY_NARRATORS.slice(1), 'peter']), ids = accents.map(([name]) => `voices-${name.toLowerCase()}`);
    assert.ok(accents.length > 15);
    for (const choice of [panel, cards]) {
      assert.deepEqual([...choice.matchAll(/data-accent="([a-z-]+)" aria-pressed="(true|false)"( data-mine)?>(\w+)</g)].map(([, to, on, mine, name]) => [to, on, Boolean(mine), name]),
        accents.map(([name], i) => [ids[i], String(i === 0), i === 0, name]));
      const groups = choice.split('<ul ').slice(1).map((group) => [/id="([a-z-]+)" aria-label="\w+"( hidden)?>/.exec(group), [...group.matchAll(/name="narrator-([a-z]+)" value="([a-z]+)"/g)]]);
      assert.deepEqual(groups.map(([[, id, hidden]]) => [id, Boolean(hidden)]), ids.map((id, i) => [id, i > 0]), 'the first one\'s voices, and no others');
      assert.deepEqual(groups.map(([, names]) => names.map(([, , name]) => name)), accents.map(([, names]) => names), 'everyone, once, with their own accent');
      // a browser's Tab key goes by a set of radio buttons whose pressed one is out of sight, so each accent has its own
      for (const [[, id], names] of groups) assert.ok(names.every(([, set]) => `voices-${set}` === id));
      assert.equal(choice.match(/ checked>/g).length, 1);
    }
    assert.doesNotMatch(panel, /<p[ >]/, 'names and buttons, no sentences');
    assert.match(how, /<p class="voice-name">Elijah<\/p>\s*<p class="voice-kind">Man, deep<\/p>/, 'a card says what the voice is like, as its button says the accent');
    assert.match(how, new RegExp(`<p>${SPEECHIFY_NARRATORS.length + 1} computer voices, in ${accents.length} accents\\.</p>`));
  });

  it('starts with a voice from nearer home only where English is a main language, the same in the page as in the service', () => {
    for (const [place, narrator] of Object.entries(NEARER)) {
      assert.ok(isPlace(place), place);
      assert.ok(SPEECHIFY_NARRATORS.includes(narrator), narrator);
      assert.equal(nearerHome(place, SPEECHIFY_NARRATORS), narrator);
      assert.equal(nearerHome(place, ['anna']), null, 'only one that reads here');
    }
    assert.deepEqual(['US', 'CA', 'GB-SCT', 'IN', 'AU', 'NZ', 'NG', 'GH', 'PH'].map((place) => nearerHome(place, SPEECHIFY_NARRATORS)), ['harper', 'harper', 'catriona', 'mihika', 'linda', 'linda', 'elijah', 'elijah', 'mayumi']);
    for (const place of ['GB', 'GB-ENG', 'FR', 'DE', 'MX', 'BR', 'JP', 'IE', 'anywhere', null, undefined, 'constructor']) assert.equal(nearerHome(place, SPEECHIFY_NARRATORS), null, String(place));
    const voice = readFileSync(root('site/js/voice.js'), 'utf8'), server = readFileSync(root('service/server.mjs'), 'utf8');
    assert.match(voice, /unchosen = nearerHome\(currentPlace\(\), offered\) \?\? usual;/);
    assert.match(server, /source\.narrator \?\?= nearerHome\(source\.where\.place, reels\.narrators\);/);
    assert.match(voice, /addEventListener\('place', look\);/, 'and it goes with the country chosen in the bar');
  });

  it('credits where every narrator\'s voice comes from, with the licence it is used under', () => {
    const credits = html.credits;
    for (const [narrator, { from }] of Object.entries(NARRATORS)) {
      const source = VOICE_SOURCES[from];
      assert.ok(source, `${narrator} says where their voice comes from`);
      assert.ok(credits.includes(narratorName(narrator)), `the credits name ${narratorName(narrator)}`);
      assert.ok(credits.includes(source.name), `the credits name ${source.name}, where ${narratorName(narrator)}'s voice comes from`);
      assert.ok(credits.includes(source.licence), `and its licence, ${source.licence}`);
    }
    // the VCTK corpus's licence asks for credit: who made it, and a way to find it
    assert.match(credits, /Junichi Yamagishi,\s+Christophe Veaux and Kirsten MacDonald/);
    assert.match(credits, /<a href="https:\/\/doi\.org\/10\.7488\/ds\/2645">CSTR VCTK Corpus<\/a>/);
    assert.match(credits, /<a href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/">CC BY 4\.0<\/a>/);
    assert.deepEqual(Object.entries(NARRATORS).filter(([, { from }]) => from === 'vctk').map(([narrator]) => narrator), ['anna', 'vera', 'charles', 'paul']);
  });

  it('never says of every narrator what is true only of some, or that a voice is not modelled on a real person', () => {
    const everywhere = [how, plain, html.press, html.terms, html.credits, html.privacy, html.claude, html.app].join(' ');
    assert.doesNotMatch(everywhere, /All are computer voices built from public domain/i, 'only Peter\'s and Stuart\'s are from public domain readings');
    assert.doesNotMatch(everywhere, /copy a real person|sound like a real person/i, 'every narrator is modelled on a real person\'s recording: what Pixel Reel cannot do is copy anyone else');
  });

  it('keeps the choice on the device, and takes nothing odd from it', () => {
    const kept = new Map(), storage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value), removeItem: (key) => kept.delete(key) };
    assert.equal(readNarrator(storage), null, 'the usual narrator, until someone chooses');
    keepNarrator(storage, 'anna');
    assert.equal(kept.get(VOICE), '{"narrator":"anna"}');
    assert.equal(readNarrator(storage), 'anna');
    keepNarrator(storage, 'imogen');
    assert.equal(readNarrator(storage), 'imogen', 'the usual narrator too, once chosen: whoever is somewhere with a nearer one keeps her');
    for (const odd of ['not json', '{"narrator":"<b>"}', '{"narrator":7}', '[]', 'null']) {
      kept.set(VOICE, odd);
      assert.equal(readNarrator(storage), null, odd);
    }
    assert.equal(readNarrator({ getItem() { throw new Error('no storage here'); } }), null);
    assert.doesNotThrow(() => keepNarrator({ setItem() { throw new Error('full'); } }, 'anna'));
    assert.equal(narratorName('stuart'), 'Stuart');
  });

  it('has the words for Claude ask for the narrator who was chosen', () => {
    assert.equal(askFor('my gas bill', 'Anna'), 'Make me a pixel reel, read by Anna, about this: my gas bill');
    assert.equal(askFor('https://example.com/a', 'Stuart'), 'Make me a pixel reel, read by Stuart, about this page: https://example.com/a');
    assert.equal(askFor('my gas bill'), 'Make me a pixel reel about this: my gas bill', 'and say nothing of it for Peter');
    assert.equal(askFor('Council Tax: how it works\nhttps://www.gov.uk/council-tax'), 'Make me a pixel reel about this page: https://www.gov.uk/council-tax', 'a link copied with its headline is asked about as the link');
    assert.equal(askFor('my gas bill', null, 'french'), 'Make me a pixel reel in French about this: my gas bill', 'and for the language that was chosen');
    assert.equal(askFor('https://example.com/a', 'Anna', 'spanish'), 'Make me a pixel reel in Spanish, read by Anna, about this page: https://example.com/a');
    assert.equal(askFor('my gas bill', 'Anna', null), 'Make me a pixel reel, read by Anna, about this: my gas bill');
  });

  it('says why Peter reads it to whoever chose a voice that could not be had, and to nobody else', () => {
    // nothing said it: the reel played in another voice than the one asked for (25 Dec 2026)
    const at = (more) => waitingFor({ state: 'recording', recorded: 2, lines: 6, stoodFor: 'Harper', ...more });
    assert.equal(at().words, 'Harper could not read it, so Peter does: scene 3 of 6.');
    assert.equal(at().plain, 'Harper could not read it, so Peter does.', 'and without the count where that would take a line more');
    assert.equal(at({ readyIn: 3 }).words, 'Harper could not read it, so Peter does: ready in a few seconds.');
    assert.equal(at({ lines: undefined }).words, 'Harper could not read it, so Peter does. Not long now.');
    assert.equal(readyWords(true, 'Harper'), 'Your reel is ready. Harper could not read it, so Peter does.');
    assert.equal(readyWords(false, 'Harper'), READY_SENT, 'whoever is sent it never chose');
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(watch, /const chosenLost = \(play\) => \(maker && play\.stoodFor && readNarrator\(deviceStorage\(\)\) === play\.stoodFor\.toLowerCase\(\) \? play\.stoodFor : null\);/, 'nor is whoever chose nobody, though the usual voice failed');
    assert.match(watch, /readySaid = readyWords\(maker, chosenLost\(play\)\);/);
    assert.match(watch, /now = \{ \.\.\.play, stoodFor: chosenLost\(play\) \};/);
  });

  it('names whose voice is being added while a reel is recorded, a voice chosen by name', () => {
    assert.equal(waitingFor({ state: 'recording', recorded: 2, lines: 6, narrator: 'Anna' }).words, 'Pixel\u00a0Reel is adding Anna’s voice: scene 3 of 6. Not long now.');
    assert.equal(waitingFor({ state: 'recording', recorded: 11, lines: 12, narrator: 'Charles' }).words, 'Pixel\u00a0Reel is adding Charles’s voice: scene 12 of 12.', '"Not long now." only where the room kept for a scene\'s words has it');
    assert.equal(waitingFor({ state: 'recording', narrator: 'Vera' }).words, 'Pixel\u00a0Reel is adding Vera’s voice. Not long now.');
    assert.equal(waitingFor({ state: 'queued', ahead: 0, narrator: 'Paul' }).words, 'It is written. Pixel\u00a0Reel adds Paul’s voice next.');
    assert.equal(waitingFor({ state: 'queued', ahead: 2, narrator: 'Paul' }).words, 'It is written. 2\u00a0reels get their voice first.');
    assert.equal(waitingFor({ state: 'queued', ahead: 1, narrator: 'Paul' }).words, 'It is written. One\u00a0reel gets its voice first.');
    // nobody named, Pixel Reel adding the voice: "Peter" was a stranger to all three markers of the flow round (15 Dec 2026),
    // and "our storyteller is reading it aloud" a person reading into a microphone there and then. Of three wordings a fresh
    // marker chose "Pixel Reel is adding the voice: scene 2 of 6. Not long now." (4 of 5): the site doing it, nothing to do,
    // and not for long, where "Adding the voice" left them asking if they had to, and "recording the voice-over" went for the
    // microphone (3 each, 16 Dec 2026)
    assert.equal(waitingFor({ state: 'recording', recorded: 0, lines: 4 }).words, 'Pixel\u00a0Reel is adding the\u00a0voice: scene 1 of 4. Not long now.', 'the voice, when nobody is named');
    assert.equal(waitingFor({ state: 'recording', recorded: 0, lines: 4, narrator: '<b>x</b>' }).words, 'Pixel\u00a0Reel is adding the\u00a0voice: scene 1 of 4. Not long now.', 'and nothing odd is taken for a name');
    for (const play of [{ state: 'queued' }, { state: 'recording' }, { state: 'recording', lines: 3, recorded: 1 }]) {
      assert.doesNotMatch(waitingFor(play).words, /storyteller|Peter|reading|recording/i, 'nobody reading it there and then, and nobody being recorded');
    }
    for (const lines of [1, 6, 12, 99]) {
      for (const narrator of [undefined, 'Anna', 'Charles', 'Stuart']) assert.ok(waitingFor({ state: 'recording', recorded: lines - 1, lines, narrator }).words.length < ROOM.length, `${lines} ${narrator}`);
    }
  });
});

describe('before the page is drawn', () => {
  // Runs site/js/boot.js on a pretend page. Its bar holds a name, some links that are not
  // shown, and a button that drops to a second row until the bar is at step `fitsFrom`.
  const boot = ({ saved = null, mine = null, tried = null, passed = null, list = null, fitsFrom = 0, voice = false, share = false, coarse = false, dark = null, at = null, hearing = {}, letters = null, asked = null, sound = null, toolbar = null, screen = null, opened = null, beside = false, door = null, account = null, left = null, last = null, joined = null, places = {} } = {}) => {
    const bar = {
      dataset: {}, stood: [],
      // the whole bar, its own row or two, or as tall as it is held
      parentElement: { style: { height: '' }, getBoundingClientRect() { return { height: parseFloat(this.style.height) || (Number(bar.dataset.tight ?? 0) < fitsFrom ? 116.5 : 72.25) }; } },
      get children() {
        const wrapped = Number(this.dataset.tight ?? 0) < fitsFrom;
        bar.stood.push(this.parentElement.getBoundingClientRect().height);   // how tall it is as it is measured, and so where the page under it stands
        return [{ offsetWidth: 120, offsetTop: 10, offsetHeight: 30 }, { offsetWidth: 0, offsetTop: 0, offsetHeight: 0 }, { offsetWidth: 130, offsetTop: wrapped ? 58 : 4, offsetHeight: 44 }];
      }
    };
    const page = {
      watchers: [], heard: {}, html: { dataset: { code: 'the-page-of-now', ...(opened ? { opened } : {}), ...(beside ? { beside: '' } : {}), ...(door ? { door } : {}) }, style: { said: {}, setProperty(name, value) { this.said[name] = value; } } },
      localStorage: { getItem: (key) => (key === 'pixelreel-mine' ? mine : key === 'pixelreel-tried' ? tried : key === 'pixelreel-passed' ? passed : key === 'pixelreel-sound' ? sound : key === ACCOUNT_SEEN ? account : key === REELS_LEFT ? left : key === LAST ? last : saved) },
      MutationObserver: class { constructor(run) { this.run = run; page.watchers.push(this); } observe(target, options) { this.options = options; if (target === bar) page.watchers.splice(page.watchers.indexOf(this), 1); /* the one of the bar's own words is early-press.test.js's */ } disconnect() {} },
      addEventListener: (name, run) => { page.heard[name] = run; if (name === 'click') page.clicks.push(run); }, clicks: [],
      ...(voice ? { speechSynthesis: {}, SpeechSynthesisUtterance: class {} } : {}),
      navigator: { ...(share ? { share() {} } : {}), ...hearing.navigator },
      matchMedia: (query) => (query === '(prefers-color-scheme: dark)' && dark ? dark : { matches: coarse && query === '(pointer: coarse)' }),
      Event: class { constructor(type) { this.type = type; } }, dispatchEvent: (event) => page.heard[event.type]?.(), setTimeout() {},
      ...Object.fromEntries(Object.entries(hearing).filter(([name]) => name !== 'navigator')),
      ...(at ? { location: new URL(at, 'https://reels.example'), URLSearchParams } : {}),
      ...(asked ? { sessionStorage: { getItem: (key) => (key === 'pixelreel-play' ? asked.note : null) }, setTimeout: (run, ms) => asked.timers.push([run, ms]) } : {}),
      ...(joined ? { sessionStorage: { getItem: (key) => (key === JOINED ? joined.id : null), removeItem: (key) => { joined.gone = key; } } } : {}),
      ...(letters ? { setTimeout: (run, ms) => letters.timers.push([run, ms]) } : {}),
      // the window's size, and the size of a rem in the letters chosen (Easier reading's sizes: 1, 1.15 and 1.3 of 16 pixels)
      ...(screen ? { innerWidth: screen.width, innerHeight: screen.height, getComputedStyle: () => ({ fontSize: `${16 * ({ 2: 1.15, 3: 1.3 }[page.html.dataset.size] ?? 1)}px` }) } : {})
    };
    page.document = {
      documentElement: page.html, querySelector: (selector) => (selector === '.top-in' ? bar : selector === '.mynotes-try-list' ? list : selector === 'meta[name="theme-color"]' ? toolbar : null), querySelectorAll: (selector) => (places[selector] ? [places[selector]] : []), getElementById: () => ({}),
      fonts: { addEventListener: (name, run) => { page.heard[name] = run; }, ...(letters ? { load: (face) => (letters.asked.push(face), letters.here) } : {}) }
    };
    runInNewContext(readFileSync(root('site/js/boot.js'), 'utf8'), page);
    delete page.html.dataset.code;   // the service's, not boot.js's
    page.watchers[0].run();   // the page has been read as far as the bar
    return { bar, page };
  };

  /** Runs boot.js on a page of `code`, `gone` or not, whose browser keeps `kept` for the tab, and gives { page, heard, timers, reached }: how often it was loaded anew is page.loads. */
  const opens = ({ code, gone = false, kept = {}, online = true, forgets = false, reach = async () => {} } = {}) => {
    const heard = {}, timers = [], page = { loads: 0, html: { dataset: code ? { code } : {}, style: { setProperty() {} } } };
    Object.assign(page, {
      location: { reload: () => { page.loads++; }, search: '', hash: '' }, navigator: { onLine: online }, fetch: (path, how) => { page.asked = [path, how.cache]; return reach(); }, setTimeout: (run, ms) => timers.push([run, ms]),
      localStorage: { getItem: () => null }, MutationObserver: class { observe() {} disconnect() {} }, matchMedia: () => ({ matches: false }), addEventListener: (name, run) => { const before = heard[name]; heard[name] = (event) => { before?.(event); run(event); }; }, TypeError,
      sessionStorage: { getItem: (key) => kept[key] ?? null, setItem: (key, value) => { if (forgets) throw new Error('nowhere to keep it'); kept[key] = value; }, removeItem() {} },
      document: { documentElement: page.html, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, addEventListener() {} }
    });
    if (gone) page.pixelreelGone = true;
    runInNewContext(readFileSync(root('site/js/boot.js'), 'utf8'), page);
    return { page, heard, timers };
  };
  const settled = () => new Promise((done) => { setImmediate(done); });
  const script = { localName: 'script', src: 'https://reels.example/v/abcdefghijkl/site/js/main.js' };

  it('loads anew, once, a page kept from another version than its scripts, and never one that is as it should be', async () => {
    // on 23 Dec 2026 a page and the script of another release ran together, and its Sign in button did nothing when pressed
    const loads = async ({ then = () => {}, ...how } = {}) => { const { page, heard } = opens(how); then(heard); await settled(); return page.loads; };
    assert.equal(await loads({ code: 'now' }), 0, 'as it should be');
    const kept = {}, lost = (target) => (heard) => heard.error({ target });
    assert.equal(await loads({ kept }), 1, 'a page from before pages said their version');
    assert.equal(await loads({ kept }), 0, 'still so, loaded anew: once is enough');
    assert.equal(await loads({ code: 'now', kept, then: lost(script) }), 1, 'one whose script, or one it imports, did not come');
    assert.equal(await loads({ code: 'now', kept, then: lost(script) }), 0, 'still so: something keeps it back, and once is enough for each version');
    assert.equal(await loads({ code: 'now', then: lost({ localName: 'link', rel: 'stylesheet', href: 'https://reels.example/v/abcdefghijkl/site/css/site.css' }) }), 1, 'or its styles');
    assert.equal(await loads({ code: 'now', then: (heard) => heard.unhandledrejection({ reason: new TypeError('Failed to fetch dynamically imported module: x') }) }), 1, 'or what it fetches as it opens');
    for (const target of [{ localName: 'img', src: '/site/art/logo.png' }, { localName: 'script', src: 'https://elsewhere.example/count.js' }, null]) {
      assert.equal(await loads({ code: 'now', then: lost(target) }), 0, 'never for a picture, or a script that is not the site\'s');
    }
    assert.equal(await loads({ code: 'before', gone: true }), 1, 'a page of a version that is gone');
    assert.equal(await loads({ online: false }), 0, 'never with no internet: there is no newer one to be had');
    assert.equal(await loads({ forgets: true }), 0, 'nor where it could go round for ever');
  });

  it('puts itself right once the signal is back, where something was lost as it opened, and says so until then', async () => {
    // 24 Dec 2026: with no signal for a second as the page opened, as a phone goes from the wifi to the street, it was dead for good
    let signal = false;
    const { page, heard, timers } = opens({ code: 'now', online: false, reach: async () => { if (signal === 'hangs') await new Promise(() => {}); if (!signal) throw new TypeError('Failed to fetch'); } });
    heard.error({ target: script });
    heard.error({ target: script });   // each of the sixty it lost says so
    await settled();
    assert.deepEqual(page.asked, ['/health', 'no-store'], 'Pixel Reel is asked for first: a page loaded anew with no signal is the browser\'s own, and nothing brings it back');
    assert.deepEqual([page.loads, page.html.dataset.lost], [0, 'yes'], 'and the page says so meanwhile');
    page.navigator.onLine = true;
    heard.online();   // the browser says the signal is back a moment before it is
    await settled();
    assert.equal(page.loads, 0);
    const [again, wait] = timers.at(-1);
    assert.equal(wait, 1500);
    signal = 'hangs';   // as one asked for in the moment it comes back can
    again();
    await settled();
    const [hung, patience] = timers.at(-1);
    assert.deepEqual([patience, page.loads], [4000, 0]);
    hung();
    await settled();
    signal = true;
    timers.at(-1)[0]();
    await settled();
    assert.equal(page.loads, 1);
  });

  it('says on a copy of the page that it is one, and leads to the real page, where nothing on a copy works', async () => {
    // 24 Dec 2026: on the copy Google makes for "Translate this page" every button was dead, and nothing said so
    const { page, heard } = opens({ code: 'now' }), said = [];
    page.URL = URL;
    page.location.host = 'pixelreel-pro.translate.goog';
    let line = null;
    page.document.createElement = (tag) => ({ tag });
    page.document.querySelector = (which) => (which === 'link[rel="canonical"]' ? { href: 'https://pixelreel.pro/how' } : which === '.reload' ? line : null);
    heard.error({ target: script });   // before the line has been read
    line = { replaceChildren: (...parts) => said.push(...parts) };
    heard.DOMContentLoaded();
    await settled();
    assert.deepEqual(JSON.parse(JSON.stringify(said)), ['This is a copy: its buttons do not work. ', { tag: 'a', className: 'whole', href: 'https://pixelreel.pro/how', textContent: 'Open Pixel Reel' }]);
    assert.deepEqual([page.loads, page.asked, page.html.dataset.lost], [0, undefined, 'yes'], 'never loaded anew: that brings the copy again');
    let stopped = 0;
    heard.click({ target: { closest: (which) => (which === '.reload a' ? {} : null) }, preventDefault: () => { stopped++; } });
    assert.deepEqual([stopped, page.loads], [0, 0], 'its link is followed');
  });

  it('says so where loading anew did not mend it, where it cannot be remembered, and where the page is long in waking', async () => {
    const once = opens({ code: 'now', kept: { 'pixelreel-anew': 'now' } }), forgets = opens({ code: 'now', forgets: true });
    for (const { page, heard } of [once, forgets]) {
      heard.error({ target: script });
      await settled();
      assert.deepEqual([page.loads, page.html.dataset.lost], [0, 'yes']);
    }
    let stopped = 0;
    once.heard.click({ target: { closest: (which) => (which === '.reload a' ? {} : null) }, preventDefault: () => { stopped++; } });
    assert.deepEqual([stopped, once.page.loads], [1, 1], 'its link keeps the end of the address, where the sign-in link in an email carries its key');
    for (const [ready, said] of [[undefined, 'yes'], ['true', undefined]]) {
      const { page, timers: [[look, wait]] } = opens({ code: 'now' });
      if (ready) page.html.dataset.ready = ready;
      look();
      assert.deepEqual([wait, page.html.dataset.lost], [20_000, said]);
    }
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\nhtml:is\(:not\(\[data-scripts\]\), \[data-lost\]\):not\(\[data-ready\]\) \.reload \{ display: block; \}/, 'seen where boot.js itself did not come, too, and gone as the page wakes');
    assert.match(css, /\n@media \(scripting: none\) \{ \.reload \{ display: none !important; \} \}/, 'never by somebody whose scripts are off, for whom the page is whole');
  });

  it('shows letters as wide and as tall as ours until they come, so that nothing moves as they do', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n {2}--font: 'Lexend', 'Lexend by Verdana', 'Lexend by Roboto', Verdana, Tahoma, sans-serif;\n/);
    assert.match(css, /\n {2}--pixel: 'Orange Kid', 'Orange Kid by Verdana', 'Orange Kid by Roboto', 'Lexend', monospace;\n/);
    const faces = [...css.matchAll(/@font-face \{ font-family: '(Lexend|Orange Kid) by (\w+)'; src: ([^;]+);(?: font-weight: ([\d ]+);)? size-adjust: ([\d.]+)%; ascent-override: ([\d.]+)%; descent-override: ([\d.]+)%; line-gap-override: 0%;( unicode-range: [^;]+;)? \}/g)].map((face) => face.slice(1));
    const weights = (ours, theirs) => faces.filter(([one, other]) => one === ours && other === theirs).map(([, , , weight]) => weight);
    assert.deepEqual(weights('Lexend', 'Verdana'), ['100 400', '500', '600', '700', '800 900'], 'each weight we use, as Lexend grows wider as it grows heavier');
    assert.deepEqual(weights('Lexend', 'Roboto'), ['100 400', '500', '599'], 'none says it is heavy: Android finds no bold one, and thickens only what says it is lighter');
    assert.deepEqual([weights('Orange Kid', 'Verdana'), weights('Orange Kid', 'Roboto')], [[undefined], [undefined]], 'the pixel letters are of one weight');
    for (const [ours, theirs, src, , size, up, down, only] of faces) {
      assert.match(src, new RegExp(`^local\\('${theirs}`), 'the device\'s own');
      assert.doesNotMatch(src, /url\(/, 'and nothing is fetched for a second of it');
      const [tall, deep] = ours === 'Lexend' ? [100, 25] : [97.8, 22.2];
      assert.ok(Math.abs(up * size / 100 - tall) < 0.1 && Math.abs(down * size / 100 - deep) < 0.1, `${theirs} is as tall as ${ours}`);
      assert.equal(Boolean(only), ours === 'Orange Kid', 'what the pixel letters have not got is in Lexend, before and after');
    }
  });

  it('says when the sound was left switched off, so a reel\'s Sound key and its words before Play are right from the first moment', () => {
    assert.equal(boot({ sound: 'off' }).page.html.dataset.sound, 'off');
    assert.equal(boot().page.html.dataset.sound, undefined, 'on, as ever, with nothing kept');
    assert.equal(boot({ sound: 'on' }).page.html.dataset.sound, undefined, 'only off is kept');
    assert.equal(boot({ sound: 'off', saved: '{"font":"atkinson"}' }).page.html.dataset.font, 'atkinson', 'beside what Easier reading keeps');
    assert.equal(SOUND_KEPT, 'pixelreel-sound', 'the name boot.js reads it by');
  });

  it('takes a press of the Sound key before the player has come: it says so at once, and the reel opens so', () => {
    for (const refuses of [false, true]) {
      const { page } = boot(), kept = {}, reel = {}, key = { disabled: false, closest: (what) => ({ '.reel-sound': key, '.reel': reel })[what] ?? null };
      const no = () => { throw new Error('nothing may be kept'); };
      Object.assign(page.localStorage, refuses ? { setItem: no, removeItem: no } : { setItem: (name, value) => { kept[name] = value; }, removeItem: (name) => { delete kept[name]; } });
      const press = () => { for (const run of page.clicks) run({ target: key, preventDefault() {} }); return [page.html.dataset.sound, kept[SOUND_KEPT]]; };
      assert.deepEqual(press(), ['off', refuses ? undefined : 'off']);
      assert.deepEqual(press(), [undefined, undefined], 'and on again');
      key.disabled = true;
      assert.deepEqual(press(), [undefined, undefined], 'not under a reel still being made');
      Object.assign(key, { disabled: false }); reel.pixelreel = {};
      assert.deepEqual(press(), [undefined, undefined], 'and left to a player that is awake');
    }
  });

  it('has the front page of somebody signed in from the first moment: that they have reels, and how many new ones are left', () => {
    const at = (more) => boot({ door: 'k', account: 'in', ...more }).page.html.dataset;
    const mine = (key) => JSON.stringify([{ id: 'a', key }]), kept = (left, until) => JSON.stringify({ none: left === 0, until, says: { 'reels-left': `${left} left`, refilled: '3 more on 1 January' } });
    assert.deepEqual([at({ mine: mine('k1') }).mine, at({ mine: mine('k1') }).newest], ['yes', undefined], 'that there is one, for the bar, and nothing of which');
    const later = Date.now() + 60_000, tag = { textContent: '' }, title = { textContent: '' }, places = { '[data-reels-left]': tag, '[data-refilled]': title };
    assert.equal(at({ left: kept(2, later), places }).left, undefined);
    assert.deepEqual([tag.textContent, title.textContent], ['2 left', '3 more on 1 January']);
    assert.equal(at({ left: kept(0, later) }).left, 'none');
    assert.equal(at({ left: kept(0, Date.now() - 1) }).left, undefined, 'more have come since');
    assert.equal(at({ left: kept(0, later), account: 'out' }).left, undefined, 'signed out');
    assert.equal(at({ left: '{' }).left, undefined);
    // back from paying, what was kept is from before it: nothing is said until the service has (till.js)
    tag.textContent = '';
    const paid = at({ left: kept(0, later), places, at: '/you#paid=yes' });
    assert.deepEqual([paid.left, paid.paying, tag.textContent], [undefined, 'yes', '']);
    assert.equal(at({ at: '/you#paid=wait' }).paying, 'wait', 'how it went, as only yes is thanked for');
    assert.equal(at({ left: kept(2, later), at: '/you' }).paying, undefined);
  });

  it('knows, beside a reel of theirs, once their last without an account is made', () => {
    const at = (more) => boot({ door: 'k', account: 'out', ...more }).page.html.dataset.last;
    assert.equal(at({ last: String(Date.now() + 60_000) }), 'yes');
    assert.equal(at({ last: String(Date.now() - 1) }), undefined, 'more have come since');
    assert.equal(at({}), undefined);
    assert.equal(at({ last: String(Date.now() + 60_000), account: 'in' }), undefined, 'they have joined');
    assert.equal(boot({ last: String(Date.now() + 60_000) }).page.html.dataset.last, undefined, 'nothing with the front door off');
  });

  it('says once, over a reel made straight after signing in, that they are in', () => {
    const id = 'abcdefghijklmnopqrstuv', joined = { id };
    assert.equal(boot({ door: 'k', account: 'in', at: `/r/${id}`, joined }).page.html.dataset.joined, 'yes');
    assert.equal(joined.gone, JOINED, 'and not when it is opened again');
    const other = { id: 'ABCDEFGHIJKLMNOPQRSTUV' };
    assert.equal(boot({ door: 'k', account: 'in', at: `/r/${id}`, joined: other }).page.html.dataset.joined, undefined);
    assert.equal(other.gone, undefined, 'kept for the reel it is of');
  });

  it('says when a device has so many reels that Your reels has a line to find one by', () => {
    // one listed when reels went after 30 days, past its day, counts as any other: it is still there
    const reels = (n) => JSON.stringify(Array.from({ length: n }, (_, i) => ({ id: `reel-${i}`, expires: i === 0 ? '2000-01-01T00:00:00Z' : null })));
    assert.equal(boot({ mine: reels(7) }).page.html.dataset.many, 'yes', 'seven, one of them long past its old day');
    assert.equal(boot({ mine: reels(6) }).page.html.dataset.many, undefined, 'six');
    assert.equal(boot({ mine: reels(6) }).page.html.dataset.mine, 'yes');
    assert.equal(boot({ mine: reels(1) }).page.html.dataset.mine, 'yes', 'the one it had, past its old day, is still there');
    assert.equal(boot().page.html.dataset.many, undefined);
  });

  it('marks a reel\'s page whose poster was pressed a moment ago, so its big Play is not drawn before it starts', () => {
    const id = 'abcdefghijklmnopqrstuv', now = Date.now();
    const pressed = (note, at = `/r/${id}`) => { const asked = { note, timers: [] }; return { asked, html: boot({ at, asked }).page.html }; };
    const marked = pressed(JSON.stringify({ id, at: now - 400 }));
    assert.equal(marked.html.dataset.asked, 'play');
    assert.deepEqual(marked.asked.timers.map(([, ms]) => ms), [20_000, 3000], 'and unmarked by itself, should the page\'s script never come');
    marked.asked.timers[1][0]();
    assert.equal(marked.html.dataset.asked, undefined);
    assert.equal(pressed(JSON.stringify({ id, at: now - 16000 })).html.dataset.asked, undefined, 'pressed too long ago');
    assert.equal(pressed(JSON.stringify({ id: 'ABCDEFGHIJKLMNOPQRSTUV', at: now })).html.dataset.asked, undefined, 'another reel');
    assert.equal(pressed(JSON.stringify({ id, at: now }), '/yours').html.dataset.asked, undefined, 'not a reel\'s page');
    assert.equal(pressed('{').html.dataset.asked, undefined);
    assert.equal(pressed(null).html.dataset.asked, undefined);
    assert.equal(boot({ at: `/r/${id}` }).page.html.dataset.asked, undefined, 'a browser with nowhere to keep the note');
  });

  describe('Play, pressed before the player\'s script has come', () => {
    /** A reel on the page, as playerHtml writes it, with nothing awake yet; `part` gives something in it to press. */
    const reel = (state = 'big-shown') => {
      const on = new Set(state.split(' ')), label = { textContent: 'Play' }, live = { textContent: '' };
      const box = {
        classList: { toggle: (name, yes) => { if (yes) on.add(name); else on.delete(name); } },
        matches: (names) => names.split(', ').some((name) => on.has(name.slice(1))),
        querySelector: (name) => (name === '.reel-live' ? live : { lastElementChild: label })
      };
      const part = (name) => ({ closest: (wanted) => (wanted.split(', ').some((one) => one.endsWith(name)) ? { closest: () => box } : null) });
      return { box, part, says: () => [label.textContent, live.textContent, on.has('is-pressed')] };
    };
    const awake = () => {
      const { page } = boot();
      page.made = [];
      page.Audio = class { constructor(src) { this.src = src; page.made.push(this); } play() { this.playing = true; return Promise.reject(new Error('its sound is not here yet')); } };
      return page;
    };

    it('is kept on its reel and shown, with the sound started in the press itself, wherever Play is', () => {
      for (const name of ['.reel-big', '.reel-play', 'canvas']) {
        const page = awake(), one = reel();
        page.heard.click({ target: one.part(name) });
        assert.deepEqual(one.says(), [PRESSED.button, PRESSED.told, true], name);
        assert.deepEqual([page.made.length, page.made[0].src, page.made[0].playing], [1, '/site/art/silence.mp3', true]);
        assert.equal(one.box.pixelreelPressed, page.made[0], 'for the player to talk with: an iPhone lets that one make a sound later');
        page.heard.click({ target: one.part(name) });
        assert.equal(page.made.length, 1, 'pressed again, nothing more');
      }
    });

    it('leaves alone a player that is awake, a reel still being made or that cannot play, and every other press', () => {
      const page = awake();
      for (const one of [Object.assign(reel(), { awake: true }), reel('is-waiting'), reel('is-sorry')]) {
        if (one.awake) one.box.pixelreel = {};
        page.heard.click({ target: one.part('.reel-big') });
        assert.deepEqual([one.says(), one.box.pixelreelPressed], [['Play', '', false], undefined]);
      }
      page.heard.click({ target: reel().part('.btn') });
      page.heard.click({ target: null });
      assert.equal(page.made.length, 0);
    });

    it('is the last of two, and is forgotten if the scripts do not come', () => {
      const page = awake(), first = reel(), second = reel();
      page.heard.click({ target: first.part('.reel-big') });
      page.heard.click({ target: second.part('.reel-big') });
      assert.deepEqual([first.says(), first.box.pixelreelPressed], [['Play', '', false], undefined], 'only one of them talks');
      assert.equal(second.says()[0], PRESSED.button);
      page.heard.error({ target: { type: '' } });
      assert.equal(second.says()[0], PRESSED.button, 'a picture that did not come is nothing to it');
      page.heard.error({ target: { type: 'module' } });
      assert.deepEqual([second.says(), second.box.pixelreelPressed], [['Play', '', false], undefined], 'nothing is starting');
    });

    it('is the player\'s once that is awake', () => {
      const code = readFileSync(root('site/js/player.js'), 'utf8');
      assert.match(code, /this\.pressed = Boolean\(root\.pixelreelPressed\);[^\n]*\n {4}this\.audio = root\.pixelreelPressed \?\? new Audio\(\);/);
      assert.match(readFileSync(root('site/js/main.js'), 'utf8'), /player\.load\(reel\)\)\.then\(\(\) => player\.playPressed\(\)/);
    });
  });

  it('shows a page in letters chosen other than the usual ones once they are here, or after a second without them', async () => {
    // round 113: asked for only as the page was first drawn, they came after it, and it jumped from the browser's own letters to them
    const coming = () => { const letters = { asked: [], timers: [] }; letters.here = new Promise((resolve) => { letters.come = resolve; }); return letters; };
    const dyslexic = coming(), { page } = boot({ saved: JSON.stringify({ font: 'opendyslexic' }), letters: dyslexic });
    assert.equal(page.html.dataset.letters, 'coming', 'not shown before they are here');
    assert.deepEqual([...new Set(dyslexic.asked)], ['400 1em OpenDyslexic', '700 1em OpenDyslexic'], 'and asked for at once, both weights the page draws in');
    dyslexic.come();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(page.html.dataset.letters, undefined, 'shown once they are here');
    const slow = coming(), late = boot({ saved: JSON.stringify({ font: 'atkinson' }), letters: slow });
    assert.deepEqual([...new Set(slow.asked)], ['400 1em "Atkinson Hyperlegible Next"', '700 1em "Atkinson Hyperlegible Next"']);
    assert.deepEqual(slow.timers.map(([, ms]) => ms), [20_000, 1000]);
    slow.timers[1][0]();
    assert.equal(late.page.html.dataset.letters, undefined, 'shown after a second without them, in what there is');
    for (const saved of [null, JSON.stringify({ font: 'lexend' }), JSON.stringify({ font: 'constructor' })]) {
      const usual = coming(), { page: shown } = boot({ saved, letters: usual });
      assert.equal(shown.html.dataset.letters, undefined, `shown at once with ${saved}: the head asks for Lexend first`);
      assert.deepEqual(usual.asked, ['700 1em Lexend'], 'and only to fit the bar in it');
    }
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\nhtml\[data-letters="coming"\] body \{ opacity: 0; \}/);
  });

  it('puts the things to try on the make page that a reel has been made of last, as soon as they have been read', () => {
    const words = ['Why do cats knead blankets?', 'How does a plane stay up?', 'Why is yawning catching?', 'How do bees make honey?', 'Why is the sea salty?', 'How do fireflies glow?'];
    const list = () => ({ children: words.map((w) => ({ textContent: `\n  ${w}\n` })), append(li) { this.children = [...this.children.filter((one) => one !== li), li]; } });
    const shown = (l) => l.children.map((li) => li.textContent.trim());
    const others = boot().page.watchers.length;   // the bar's
    const made = list(), { page } = boot({ tried: JSON.stringify(['How do bees make honey?', 'Why do cats knead blankets?', 'Why is a thing no longer offered?']), list: made });
    assert.equal(page.watchers.length, others + 1, 'it watches for the list while the page is read');
    page.watchers.at(-1).run();
    assert.deepEqual(shown(made), ['How does a plane stay up?', 'Why is yawning catching?', 'Why is the sea salty?', 'How do fireflies glow?', 'How do bees make honey?', 'Why do cats knead blankets?'], 'the first four are ones not made, and the ones made go last, the latest last');
    page.heard.DOMContentLoaded();
    assert.equal(shown(made).at(-1), 'Why do cats knead blankets?', 'once only');
    // those the arrow round has put away go after the rest too, oldest first, before the ones made
    const turned = list(), { page: back } = boot({ passed: JSON.stringify([words[0], words[1], words[2], words[3]]), tried: JSON.stringify([words[1]]), list: turned });
    back.watchers.at(-1).run();
    assert.deepEqual(shown(turned), [words[4], words[5], words[0], words[2], words[3], words[1]]);
    assert.deepEqual((() => { const l = list(), { page: one } = boot({ passed: JSON.stringify([words[0]]), tried: 'not json', list: l }); one.watchers.at(-1).run(); return shown(l).at(-1); })(), words[0], 'with nothing made');
    // none made, or a page with no such list: nothing is watched, or nothing changes
    assert.equal(boot({ list: list() }).page.watchers.length, others);
    assert.equal(boot({ tried: 'not json', list: list() }).page.watchers.length, others);
    const elsewhere = boot({ tried: JSON.stringify(['Why is the sea salty?']) }).page;
    assert.doesNotThrow(() => { elsewhere.watchers.at(-1).run(); elsewhere.heard.DOMContentLoaded(); });
  });

  it('puts back the comfort settings chosen last time, and nothing odd', () => {
    assert.deepEqual(boot({ saved: '{"font":"opendyslexic","size":"3","paper":"<b>","colour":"red","pace":"slow","words":"all","ruler":"on"}' }).page.html.dataset, { font: 'opendyslexic', size: '3', pace: 'slow', words: 'all', ruler: 'on', scripts: 'on' });
    assert.deepEqual(boot({ saved: 'not json' }).page.html.dataset, { scripts: 'on' });
  });

  it('gives somebody whose Dark Reader add-on has darkened the page Dark paper, and asks the add-on to leave it be', () => {
    // 24 Dec 2026: it turned the words over the sky pale, and cannot darken a sky that is a picture, so the first words on the
    // site were pale grey on pale blue
    const opens = (options, marks = { darkreaderMode: 'dynamic', darkreaderScheme: 'dark' }) => {
      const added = [], bar = { content: '#8bcff5', setAttribute(name, value) { this[name] = value; } }, { page } = boot({ toolbar: bar, ...options }), { dataset } = page.html;
      page.document.head = { append: (el) => added.push(el) };
      page.document.createElement = (tag) => ({ tag });
      const watcher = page.watchers.find(({ options: { attributeFilter } }) => attributeFilter?.includes('data-darkreader-mode'));
      assert.deepEqual([...watcher.options.attributeFilter], ['data-darkreader-mode', 'data-darkreader-scheme'], 'the marks it leaves on a page');
      assert.deepEqual(added, [], 'nothing is asked of a page it has not touched');
      const before = dataset.paper;
      Object.assign(dataset, marks);
      watcher.run();
      return { before, paper: dataset.paper, from: dataset.paperFrom, added, bar, page };
    };
    const theirs = opens({});
    assert.equal(theirs.before, undefined);
    assert.equal(theirs.paper, 'night', 'the site\'s own dark page');
    assert.equal(theirs.from, 'phone', 'never kept as chosen in Easier reading');
    assert.deepEqual(theirs.added.map((el) => ({ ...el })), [{ tag: 'meta', name: 'darkreader-lock' }], 'the add-on\'s own way to be asked');
    assert.equal(theirs.bar.content, '#0b1220', 'and the phone\'s bar over it is as dark');
    theirs.bar.content = '#8bcff5';   // as the add-on leaves it, when it goes and once more a moment later
    theirs.page.watchers.at(-1).run();
    assert.equal(theirs.bar.content, '#0b1220', 'and stays so');
    theirs.page.heard.comfort();
    assert.equal(theirs.page.html.dataset.paper, 'night', 'it stays so when something else is chosen in Easier reading');
    const chosen = opens({ saved: '{"paper":"cream"}' });
    assert.equal(chosen.paper, 'cream', 'a paper chosen here always wins');
    assert.equal(chosen.added.length, 1, 'and its words can be read, as the add-on leaves it be');
    for (const marks of [{ darkreaderMode: 'filter' }, { darkreaderMode: 'static' }, { darkreaderMode: 'dynamic', darkreaderScheme: 'dimmed' }]) {
      const other = opens({}, marks);
      assert.deepEqual([other.paper, other.added], [undefined, []], `left as it is: ${JSON.stringify(marks)}`);
    }
  });

  it('gives a phone set to dark Dark paper while no paper is chosen, and follows it as it changes', () => {
    // round P21 on a phone: left cream, the page was the brightest thing on a dark phone, and a browser that darkens pages itself
    // turned the gold buttons' letters pale and the pictures' colours inside out
    const phone = () => ({ matches: true, addEventListener(name, run) { this.changed = run; } });
    const night = phone(), { page } = boot({ dark: night });
    assert.equal(page.html.dataset.paper, 'night');
    assert.equal(page.html.dataset.paperFrom, 'phone', 'marked as the phone\'s, so Easier reading never keeps it as chosen');
    night.matches = false;
    night.changed();
    assert.equal(page.html.dataset.paper, undefined, 'the phone gone light, the page is the usual cream at once');
    assert.equal(page.html.dataset.paperFrom, undefined);
    night.matches = true;
    night.changed();
    assert.equal(page.html.dataset.paper, 'night', 'and dark again');
    for (const saved of ['{"paper":"cream"}', '{"paper":"blue","size":"2"}']) {
      const chosen = boot({ saved, dark: phone() }).page.html.dataset;
      assert.equal(chosen.paper, JSON.parse(saved).paper, `a paper chosen in Easier reading always wins: ${saved}`);
      assert.equal(chosen.paperFrom, undefined);
    }
    for (const saved of ['{"size":"2"}', '{"paper":"<b>"}', 'not json']) {
      assert.equal(boot({ saved, dark: phone() }).page.html.dataset.paper, 'night', `no paper chosen: ${saved}`);
    }
    assert.equal(boot({ dark: { matches: false } }).page.html.dataset.paper, undefined, 'a light phone has the usual cream');
    const css = readFileSync(root('site/css/site.css'), 'utf8'), layout = readFileSync(root('site/layout.html'), 'utf8');
    assert.match(css, /\n:root \{ color-scheme: only light; \}/, 'every light paper is light only, so a browser that darkens pages leaves it be');
    assert.match(css, /\nhtml\[data-paper="night"\] \{[^}]* color-scheme: dark; \}/, 'and Dark paper says it is dark');
    assert.match(layout, /<meta name="color-scheme" content="light dark">/, 'told before the styles come: the site does dark itself');
  });

  it('colours the phone\'s own bar over the page as the site\'s bar under it: the morning\'s sky, or night on Dark paper', () => {
    // left night, it stood as a dark strip over the morning's sky (12 Dec 2026)
    const layout = readFileSync(root('site/layout.html'), 'utf8');
    assert.match(layout, new RegExp(`<meta name="theme-color" content="${SKY}">`), 'the morning, before any script runs');
    const meta = () => ({ content: SKY, setAttribute(name, value) { this[name] = value; } });
    const shown = (options) => { const toolbar = meta(); return { toolbar, ...boot({ ...options, toolbar }) }; };
    assert.equal(shown().toolbar.content, SKY, 'nothing kept: the morning');
    assert.equal(shown({ saved: '{"paper":"blue"}' }).toolbar.content, SKY, 'any paper but Dark');
    assert.equal(shown({ saved: '{"paper":"night"}' }).toolbar.content, '#0b1220', 'Dark paper chosen');
    const phone = { matches: true, addEventListener(name, run) { this.changed = run; } };
    const { toolbar, page } = shown({ dark: phone });
    assert.equal(toolbar.content, '#0b1220', 'or the phone\'s');
    phone.matches = false;
    phone.changed();
    assert.equal(toolbar.content, SKY, 'and the morning again as soon as the phone goes light');
    page.html.dataset.paper = 'night';   // Dark paper chosen in Easier reading, which says so with a comfort event
    page.heard.comfort();
    assert.equal(toolbar.content, '#0b1220');
    assert.doesNotThrow(() => boot(), 'and a page without one is left be');
  });

  it('says whether the browser has a voice, so what needs one is there from the first moment', () => {
    assert.equal(boot({ voice: true }).page.html.dataset.speech, 'yes');
    assert.equal(boot().page.html.dataset.speech, undefined);
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\nhtml:not\(\[data-speech\]\) \[data-needs-speech\] \{ display: none !important; \}/, 'and without one, or without the scripts, it stays out of sight');
  });

  it('says the scripts are on, so Copy link is there from the first moment', () => {
    // a reel's Copy link copies on a phone too, so there is no longer a phone's way of sending to say (11 December 2026)
    assert.equal(boot({ share: true, coarse: true }).page.html.dataset.sharing, undefined);
    assert.equal(boot().page.html.dataset.scripts, 'on', 'and that the scripts are on, for what needs them');
  });

  it('says how the box\'s microphone can hear, as notes.js will find, so it is in the line from the first moment', () => {
    // round 108: it came a moment after the page, once the scripts had run, into the room kept for it at the end of the line
    class Speech {}
    const FIREFOX = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:162.0) Gecko/20100101 Firefox/162.0';
    const record = { navigator: { mediaDevices: { getUserMedia() {} } }, AudioWorkletNode: class {}, AudioContext: class {} };
    const browsers = [
      [{ webkitSpeechRecognition: Speech, navigator: {} }, 'speech'],   // Chrome, Edge, Safari
      [{ SpeechRecognition: Speech, ...record }, 'speech'],
      [{ webkitSpeechRecognition: Speech, ...record, navigator: { ...record.navigator, brave: {} } }, 'record'],   // Brave, whose own does not work
      [record, 'record'],   // Firefox to 159
      [{ SpeechRecognition: Speech, webkitSpeechRecognition: Speech, ...record, navigator: { ...record.navigator, userAgent: FIREFOX } }, 'record'],   // and since, whose own must be downloaded first, and says nothing till it is
      [{ SpeechRecognition: Speech, navigator: { userAgent: FIREFOX } }, undefined],
      [{ navigator: {} }, undefined],
      [{ webkitSpeechRecognition: Speech, navigator: { brave: {} } }, undefined]
    ];
    for (const [hearing, said] of browsers) {
      assert.equal(boot({ hearing }).page.html.dataset.microphone, said);
      // as the scripts will find it
      assert.equal(said === 'speech' ? Boolean(speechHere(hearing)) : said === 'record' ? !speechHere(hearing) && canRecord(hearing) : !speechHere(hearing) && !canRecord(hearing), true, String(said));
    }
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\nhtml:not\(\[data-microphone\]\) \.mynotes-mic, html\[data-microphone='record'\] \.mynotes-mic:not\(\[data-mic='on'\] \.mynotes-mic\) \{ display: none !important; \}/, 'out of sight where it cannot hear, or would record for a service that cannot write it down');
    for (const page of ['home', 'reel']) assert.match(readFileSync(root(`site/pages/${page}.html`), 'utf8'), /data-mic="\{\{mic\}\}"/, page);
  });

  it('says whether the reel a page is for was made on this device, so it offers its maker Make another reel from the first moment', () => {
    const id = 'abcdefghijklmnopqrstuv', made = (at, mine = null) => boot({ at, mine }).page.html.dataset.made;
    assert.equal(made(`/r/${id}`, JSON.stringify([{ id, title: 'Tea', key: 'k' }])), 'yes', 'its key kept');
    assert.equal(made(`/r/${id}#key=k`), 'yes', 'or in the address it was opened at, from the button for Chrome, for its script to keep');
    assert.equal(made(`/r/${id}`, JSON.stringify([{ id, title: 'Tea' }])), undefined, 'opened before, without its key: someone it was sent to');
    assert.equal(made(`/r/${id}`, JSON.stringify([{ id: 'another-one-of-theirs00', key: 'k' }])), undefined);
    assert.equal(made('/', JSON.stringify([{ id, key: 'k' }])), undefined, 'only a reel\'s own page');
    assert.equal(made(`/r/${id}`, '{spoilt'), undefined);
    assert.equal(made(null), undefined);
  });

  it('says whether this device has reels of its own, so the home page knows it from the first moment', () => {
    const kept = (days) => ({ id: 'abcdefghijklmnopqrstuv', title: 'Tea', expires: new Date(Date.now() + days * 86400000).toISOString() });
    assert.equal(boot({ mine: JSON.stringify([{ id: 'abcdefghijklmnopqrstuv' }]) }).page.html.dataset.mine, 'yes');
    assert.equal(boot({ mine: JSON.stringify([kept(-1)]) }).page.html.dataset.mine, 'yes', 'one listed when reels went after 30 days, past its old day, is still there');
    for (const none of [null, '[]', 'not json', '{"id":"x"}', JSON.stringify([null, 7, { title: 'no id' }])]) {
      assert.equal(boot({ mine: none }).page.html.dataset.mine, undefined, String(none));
    }
    // the home page has both what someone new is shown and what someone coming back is, and the stylesheet shows one
    // (site.css), so nothing changes once the scripts run; mine.js takes the mark away if it finds none after all, so
    // someone new's part is shown after all
    const css = readFileSync(root('site/css/site.css'), 'utf8'), mine = readFileSync(root('site/js/mine.js'), 'utf8');
    assert.match(mine, /\nexport const HOME_MOST = 4;\n/);
    assert.match(mine, /\n {4}if \(reels\.length\) dataset\.mine = 'yes';[^\n]*\n {4}else delete dataset\.mine;/);
    assert.match(readFileSync(root('site/js/main.js'), 'utf8'), /\nwake\(startMine\);\nwake\(startMineHere\);\n/);
    // the tag over each section's heading has its capitals in its middle: 3 pixels low, 4 with the biggest letters (round 90, Maureen)
    assert.match(css, /\n\.eyebrow \{ [^\n]*padding: 0\.15rem 0\.8rem 0\.35rem; font: 1\.5rem\/1\.1 var\(--pixel\);/);
    // and Your reels has the way to another, under them
    assert.match(html.yours, /<ul class="posters mine-list" id="mine-list" aria-labelledby="mine-title"><\/ul>\s*<div class="mine-tins" id="mine-tins" hidden><\/div>\s*<template id="mine-can">[\s\S]*?<\/template>\s*<a class="btn btn-gold btn-big" href="\/#make">Make another reel<\/a>\s*<\/div>/);
    // as near them as one reel is to the next
    assert.match(css, /\n\.yours \.mine > \.btn \{ margin-top: 1rem; \}/);
  });

  it('has Your reels show the list from the first moment to someone coming back, with room for it, and no "No reels yet"', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8'), mine = readFileSync(root('site/js/mine.js'), 'utf8');
    // the page is written with the list hidden and No reels yet shown; boot.js marks a device with reels before it is drawn
    assert.match(html.yours, /<div class="mine" id="mine" hidden>[\s\S]*<div class="mine-none" id="mine-none">/);
    assert.match(css, /\n:root\[data-mine\] \.mine\[hidden\] \{ display: block; \}\n:root\[data-mine\] \.mine-none \{ display: none; \}\n:root\[data-mine\] \.mine \.mine-list:empty \{ min-height: 100svh; \}\n/);
    // and what is under it is out of sight until it is drawn, so it is not seen to move up into its place either; only on Your
    // reels, not the home page's few under the box, whose foot is far below
    assert.match(css, /\n:root\[data-mine\] \.mine \.mine-list:empty ~ \.btn \{ visibility: hidden; \}\n:root\[data-mine\]:has\(\.mine \.mine-list:empty\) \.foot \{ visibility: hidden; \}\n/);
    // and where the list turns out to have none, the mark goes, so No reels yet is shown after all
    assert.match(mine, /block\.hidden = reels\.length === 0 && !gone;\n[^\n]*\n[^\n]*\n {4}if \(block\.hidden\) delete document\.documentElement\.dataset\.mine;\n {4}const none = document\.getElementById\('mine-none'\);\n {4}if \(none\) none\.hidden = !block\.hidden;/);
  });

  it('says what was done to a reel on Your reels where it was done, and to a screen reader even once the last has gone', () => {
    // the page's status line is out of sight and outside the list, which is hidden when it is empty
    assert.match(html.yours, /<h1 id="mine-title" data-quiet>Your reels<\/h1>\s*<button class="plain-btn mine-edit"[^>]*><span>Rename or delete<\/span><\/button>[\s\S]*?<\/form>\s*<\/div>\s*<p class="sr-only" id="mine-said" role="status"><\/p>\s*<div class="mine" id="mine" hidden>/);
    const mine = readFileSync(root('site/js/mine.js'), 'utf8'), css = readFileSync(root('site/css/site.css'), 'utf8');
    // "Edit" told nobody that it is where a reel is deleted. It says what the page has as it is done with, and never moves the reels under it
    assert.match(mine, /const EDITS = 'Rename or delete';[\s\S]*edit\.firstElementChild\.textContent = on \? 'Done' : EDITS;/);
    assert.match(css, /\n\.mine-edit > span, \.mine-edit::after \{ grid-area: 1 \/ 1; \}\n\.mine-edit::after \{ content: attr\(data-room\); content: attr\(data-room\) \/ ''; visibility: hidden; \}\n/);
    // Renamed, or a delete that did not work: under the reel's own buttons
    assert.match(mine, /if \(told && !told\.gone && told\.id === reel\.id\) keys\.append\(el\('span', 'mine-told', told\.words\)\);/);
    assert.match(css, /\n\.mine-told \{ flex-basis: 100%; font-weight: 700; \}/);
    // a reel deleted or taken off: in its place, which is given the keyboard (no longer lost to the top of the page)
    assert.match(mine, /const place = el\('li', 'mine-reel mine-gone'\), words = Object\.assign\(el\('p', null, gone\.words\), \{ tabIndex: -1 \}\);/);
    assert.match(mine, /shelves\[nth\]\.items\.splice\(gone\.at - before, 0, place\);/);
    assert.match(mine, /block\.querySelector\('\.mine-gone > p'\)\?\.focus\(\{ preventScroll: true \}\);/);
    assert.match(mine, /block\.hidden = reels\.length === 0 && !gone;/, 'the last one gone still says so, with Make another reel under it');
    assert.match(mine, /said\.textContent = told\?\.gone \? '' : words;/, 'said once: a place given the keyboard is read out');
    assert.match(css, /\n\.mine-gone > p \{ display: grid; place-content: center;/);
  });

  it('shows the start of a reel\'s name in the box Rename opens, all of it chosen', () => {
    // a name longer than the box was shown from its end, "make a proper cup of tea" with How to out of sight: 90 pixels
    // of it at the biggest letters at 1366, 4 at the usual at 1280 (round 138, Maureen)
    const mine = readFileSync(root('site/js/mine.js'), 'utf8');
    assert.match(mine, /box\.focus\(\);\n(?: {8}\/\/[^\n]*\n)+ {8}box\.setSelectionRange\(0, box\.value\.length, 'backward'\);\n {8}box\.scrollLeft = 0;\n/);
    assert.doesNotMatch(mine, /box\.select\(\)/, 'which chose it all from its end');
  });

  it('gives the keyboard back to Rename or Delete once done with, and leaves the page where it is', () => {
    // the reel's poster had it, and the browser scrolled up to the poster's top to show it: Rename then Escape, Cancel or
    // Save, or Delete then No, moved the reel 150 to 184 pixels down at the biggest letters (round 138, Maureen)
    const mine = readFileSync(root('site/js/mine.js'), 'utf8');
    assert.match(mine, /const backTo = \(reel, does\) => block\.querySelector\(`a\[href="\/r\/\$\{reel\.id\}"\]`\)\?\.closest\('li'\)\?\.querySelector\(`\[data-does="\$\{does\}"\]`\)\?\.focus\(\{ preventScroll: true \}\);/);
    assert.match(mine, /draw\(\);\n {10}backTo\(reel, 'rename'\);/, 'Rename: saved, or let be with Escape or Cancel');
    assert.match(mine, /const keep = \(\) => \{ draw\(\); backTo\(reel, 'remove'\); \};/, 'Delete, or Take off my list: not after all');
    assert.equal((mine.match(/backTo\(reel\)/g) ?? []).length, 0);
  });

  it('lets go of one thing at a time until the bar across the top is on one row', () => {
    assert.equal(boot().bar.dataset.tight, undefined, 'nothing goes when everything fits');
    for (const step of [1, 2, 3, 4, 5, 6, 7]) assert.equal(boot({ fitsFrom: step }).bar.dataset.tight, String(step));
    assert.equal(boot({ fitsFrom: 12 }).bar.dataset.tight, '7', 'and stops at the last step');
  });

  it('says how tall the bar is once it is fitted, for a part of the page a link leads to (site.css, section[id])', () => {
    assert.equal(boot({ fitsFrom: 3 }).page.html.style.said['--bar'], '72.25px', 'on its one row, not as it was on two');
    assert.equal(boot({ fitsFrom: 10 }).page.html.style.said['--bar'], '116.5px', 'or two, where nothing more can go');
  });

  it('fits the bar again when the room or the letters change, or the space between them, or what is in it', () => {
    const { bar, page } = boot({ fitsFrom: 2 });
    // round P9 on a phone: Roomy in Easier reading left the last key on a second row until the page was opened again
    assert.deepEqual([...page.watchers[1].options.attributeFilter], ['data-font', 'data-size', 'data-space', 'data-account', 'data-mine', 'data-more', 'data-left', 'data-make'], 'and somebody signing in or out, who has reels here, could buy more or pays, and Make a reel joining it');
    for (const again of [page.heard.resize, page.heard.loadingdone, page.watchers[1].run]) {
      bar.dataset.tight = '4';
      again();
      assert.equal(bar.dataset.tight, '2');
    }
  });

  it('moves nothing under the bar while it is fitted again, or on a phone the page went back down each time the box came in sight', () => {
    // 24 Dec 2026: two rows for a moment, the page moved down by one and kept there, and Make a reel came and went as fast as a finger could drag
    const { bar, page } = boot({ fitsFrom: 4 });
    bar.stood.length = 0;
    page.watchers[1].run();
    assert.ok(bar.stood.length >= 5, 'every step tried again');
    assert.deepEqual([...new Set(bar.stood)], [72.25]);
    assert.deepEqual([bar.parentElement.style.height, page.html.style.said['--bar']], ['', '72.25px'], 'and let go of after, to be as tall as it needs');
  });

  it('measures the site\'s name afresh each time, as an older Safari took one put back for as narrow as it was let go of, and printed it over Examples', () => {
    const { bar, page } = boot({ fitsFrom: 2 }), did = [];
    const name = { style: { set display(how) { did.push(how === 'none' ? 'taken out' : 'put back'); } }, get offsetWidth() { did.push(`measured, let go of: ${bar.dataset.tight ?? 'nothing'}`); return 0; } };
    bar.querySelector = (what) => (what === '.logo span' ? name : null);
    page.heard.resize();
    assert.deepEqual(did, ['taken out', 'measured, let go of: nothing', 'put back'], 'once, with all of the bar there, before anything is let go of');
    assert.equal(bar.dataset.tight, '2');
    // and every release looks at it in Safari's engine as it was in iOS 17.4 and 18.0 (scripts/visit-older-iphones.mjs)
    assert.match(readFileSync(root('scripts/visit-older-iphones.sh'), 'utf8'), /for box in 1\.22\.2-focal 1\.40\.1-focal 1\.48\.2-jammy; do/);
    assert.match(readFileSync(root('scripts/visit-older-iphones.mjs'), 'utf8'), /name\.right <= next\.getBoundingClientRect\(\)\.left/);
  });

  it('shares no lines out evenly in Safari 17.5 to 18.6, which adds up the space between words wrongly as it does', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n@supports \(text-wrap-style: balance\) and \(not \(text-wrap-style: pretty\)\) and \(-webkit-nbsp-mode: space\) \{ \* \{ text-wrap-style: auto !important; \} \}\n/, 'how lines are shared out, never whether words may break: text-wrap is both, and would undo every nowrap');
    assert.match(readFileSync(root('scripts/visit-older-iphones.mjs'), 'utf8'), /look\('Watch the answer keeps to one line', '\/'/, 'and every release looks');
  });

  it('fits the bar again once our letters are here, which Safari never says', async () => {
    const letters = { asked: [], timers: [], here: Promise.resolve([]) }, { bar, page } = boot({ fitsFrom: 2, letters }), come = () => new Promise((done) => { setImmediate(done); });
    bar.dataset.tight = '5';   // as measured in the letters that stood in for them
    await come();
    assert.deepEqual([letters.asked.splice(0), bar.dataset.tight], [['700 1em Lexend'], '2']);
    // and again where others are chosen in Easier reading
    page.html.dataset.font = 'opendyslexic';
    page.watchers[1].run();
    bar.dataset.tight = '5';
    await come();
    assert.deepEqual([letters.asked, bar.dataset.tight], [['400 1em OpenDyslexic', '700 1em OpenDyslexic'], '2']);
  });

  it('shows somebody signed in here last so from the first moment, where the front door is on', () => {
    const shown = (seen, door) => boot({ account: seen, door }).page.html.dataset.account;
    assert.deepEqual([shown('in', 'key'), shown('out', 'key'), shown(null, 'key'), shown('in', null)], ['in', 'out', 'out', undefined]);
  });

  it('says when a computer\'s screen is too short for a reel\'s player one part under another, in the letters chosen', () => {
    // the biggest letters at 1366 x 650, a 1366 x 768 laptop less the browser's bars: Back, Pause and Next were 125 pixels
    // under its foot while a reel played (flow round, 16 Dec 2026, Maureen)
    const short = (width, height, saved = null) => boot({ screen: { width, height }, saved }).page.html.dataset.short;
    const biggest = JSON.stringify({ size: '3' }), bigger = JSON.stringify({ size: '2' });
    assert.equal(short(1366, 650, biggest), '');
    assert.equal(short(1366, 650, bigger), '');
    assert.equal(short(1366, 650), undefined, 'the usual letters fit, with the box beside the reel');
    assert.equal(short(1366, 600), '', 'not on a screen shorter still');
    assert.equal(short(1366, 650, JSON.stringify({ space: '3' })), '', 'nor spaced widest, its lines taller');
    assert.equal(short(1366, 700, JSON.stringify({ font: 'opendyslexic' })), '', 'nor in OpenDyslexic');
    assert.equal(short(1536, 730), undefined, 'a 1920 x 1080 screen at 125%, the usual letters');
    assert.equal(short(1536, 730, biggest), '', 'the biggest');
    assert.equal(short(1280, 800, bigger), undefined, 'room enough with bigger letters');
    assert.equal(short(1920, 1080, biggest), undefined, 'and with the biggest, on a screen this tall');
    assert.equal(short(900, 600), undefined, 'a narrow window, which has the player one part under another as a phone does');
    assert.equal(short(390, 844), undefined, 'a phone');
    assert.equal(short(844, 390), undefined, 'a phone on its side, which fills the screen as a reel plays');
    assert.equal(boot().page.html.dataset.short, undefined, 'nor where the window cannot be measured');
    // a page opened while its reel is made, the wait's words and the making's steps under them, with the usual letters at
    // 1366 x 650: its steps 26 pixels under the foot, and Back, Pause and Next 2 as it played (flow round 1216c, Priti)
    const making = (width, height, saved = null) => boot({ screen: { width, height }, saved, opened: 'making' }).page.html.dataset.short;
    assert.equal(making(1366, 650), '');
    assert.equal(making(1366, 657), '', 'a 1366 x 768 laptop with fewer bars');
    assert.equal(making(1536, 730), undefined, 'room enough on a 1920 x 1080 screen at 125%');
    assert.equal(making(1280, 800), undefined, 'nor with the usual letters on a 1280 x 800 laptop');
    assert.equal(making(1280, 800, bigger), '', 'but bigger, the steps there 14 pixels under its foot');
    assert.equal(making(390, 844), undefined, 'a phone');
    assert.equal(short(1366, 657), undefined, 'where one opened once made keeps the box beside it');
    const opened = (reelstate) => /<html lang="en-GB" data-code="[\w-]{12}"( data-opened="making")?>/.exec(sitePage('reel', 'https://reels.example', { values: { reelid: 'abcdefghijklmnopqrstuv', reelstate, reeltitle: 'Tea' } }))?.[1] ?? 'not';
    assert.deepEqual(['queued', 'writing', 'recording', 'ready', 'failed', ''].map(opened), [' data-opened="making"', ' data-opened="making"', ' data-opened="making"', 'not', 'not', 'not'], 'as the service says from the first');
    // an answer's page has its words over the picture, so on a phone Play is on the picture, there before the player's own script is
    const answer = (width, height) => { const { short: wide, low } = boot({ screen: { width, height }, beside: true }).page.html.dataset; return [wide, low]; };
    assert.deepEqual([answer(390, 664), answer(844, 390), answer(820, 1180)], [[undefined, ''], [undefined, ''], [undefined, '']]);
    assert.deepEqual([answer(1366, 650), answer(1280, 800)], [['', undefined], ['', undefined]], 'and on a computer it is the gold key');
    assert.equal(boot({ screen: { width: 390, height: 664 } }).page.html.dataset.low, undefined, 'nor on any other reel\'s page');
    // and again when the window or the letters change
    const { page } = boot({ screen: { width: 1366, height: 800 } });
    assert.equal(page.html.dataset.short, undefined);
    page.html.dataset.size = '3';
    page.watchers[1].run();
    assert.equal(page.html.dataset.short, '', 'the biggest letters chosen');
    delete page.html.dataset.size;
    page.heard.resize();
    assert.equal(page.html.dataset.short, undefined);
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\nhtml\[data-short\] \.watch \.reel:not\(\.is-full\) \{ display: grid; grid-template-columns: minmax\(0, max\(12rem, \(100svh - var\(--over\) - var\(--fit, 0px\)\) \* 16 \/ 9\)\) minmax\(calc\(23rem - var\(--u\) \* 4\), 1fr\);/, 'site.css puts its words and buttons beside its picture there');
  });

  it('keeps the lines of a heading apart in OpenDyslexic, whose letters are half as tall again, and leaves the pixel letters as they are', () => {
    const files = readdirSync(root('site/css')).map((name) => readFileSync(root(`site/css/${name}`), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''));
    const [, but, lead] = /\nhtml\[data-font="opendyslexic"\] :is\(h1, h2, h3\):not\(([^{\n]+)\),\nhtml\[data-font="opendyslexic"\] :is\(\.asked-one span, \.starter, \.poster-title, \.floor-answer, \.drop-over-title, \.real-list strong\):not\(\.asked-big \*\) \{ line-height: ([\d.]+); \}/.exec(files.join('\n'));
    assert.ok(lead >= 1.4, 'it stands 1.12 of its size over the line and hangs 0.3 under it');
    const left = but.split(', '), titled = files.flatMap((css) => [...css.matchAll(/(?:^|\n)\s*([^{}@]+?)\s*\{([^{}]*)\}/g)]).filter(([, , says]) => /var\(--pixel\)/.test(says)).flatMap(([, named]) => named.split(', '));
    for (const one of titled.filter((named) => /\bh[123]$|-title$/.test(named))) assert.ok(left.some((name) => one.endsWith(name)), `${one} is in the pixel letters, which are not OpenDyslexic's`);
  });

  // 23 Dec 2026: from 641 to 651 tall, a 1366 x 768 laptop's page among them, boot.js said it fits and the player, measured
  // as its reel came, that it does not, and the box dropped from beside the reel to a screen further down
  it('has the player fit wherever that rule says it does, so the page is not drawn one way and then another', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8'), boots = readFileSync(root('site/js/boot.js'), 'utf8');
    const rule = /\n@media \(min-width: 62rem\) and \(orientation: landscape\) \{\n {2}\.watch-in \{ --need: ([\d.]+)rem; --snug: clamp\(0px, var\(--need\) \+ var\(--name, 0rem\) \+ var\(--row, 0rem\) - 100svh, ([\d.]+)rem\); --less: clamp\(0rem, \(var\(--need\) \+ var\(--row, 0rem\) \+ 3\.1rem - 100svh\) \* 100, 0\.625rem\); \}\n([\s\S]*?)\n\}/.exec(css);
    const [, usual, gives, others] = rule;
    const said = Object.fromEntries([...others.matchAll(/^ {2}html(\S+) \.watch-in \{ --need: ([\d.]+)rem; \}$/gm)].map(([, letters, rem]) => [letters, Number(rem)]));
    assert.equal(Object.keys(said).length, 5);
    const needs = (font, space) => {   // the last of the most particular, as a browser has it
      const f = font && `[data-font="${font}"]`, s = space && `[data-space="${space}"]`;
      return said[`${f}${s}`] ?? said[f] ?? said[s] ?? Number(usual);
    };
    // what boot.js asks, in rem of the letters chosen
    const [, least] = /SHORT_REM = ([\d.]+)/.exec(boots), [, spaced] = /dataset\.space === '3' \? ([\d.]+)/.exec(boots), [, dyslexic] = /dataset\.font === 'opendyslexic' \? ([\d.]+)/.exec(boots);
    const row = Number(/html\[data-made\] \.watch-in \{ --row: ([\d.]+)rem; \}/.exec(others)[1]);
    assert.equal(row, Number(/ROW_REM = ([\d.]+)/.exec(boots)[1]));
    assert.match(boots, /\(root\.dataset\.made && root\.dataset\.space > 1 \? ROW_REM : 0\)/);
    for (const font of ['', 'opendyslexic']) {
      for (const space of ['', '2', '3']) {
        const asked = Number(least) + (space === '3' ? Number(spaced) : 0) + (font ? Number(dyslexic) : 0), short = needs(font, space) - asked;
        assert.ok(short >= 0 && short <= Number(gives), `${font || 'the usual letters'}, spacing ${space || 1}: ${short}rem short, of the ${gives} it can give`);
        const made = short + row - (space > 1 ? row : 0);   // and for whoever made it, who has Change the words there too
        assert.ok(made >= 0 && made <= Number(gives) + 1e-9, `whoever made it, ${font || 'the usual letters'}, spacing ${space || 1}: ${made}rem short, of the ${gives} it can give`);
      }
    }
    assert.deepEqual([needs('', ''), needs('', '2'), needs('opendyslexic', '2')], [40.1, 40.85, 46.65], 'measured: the player ends 641 pixels down, its frame and all, with 16 pixel letters and its names on one line');
    assert.match(others, /html\[data-short\] \.watch-in \{ --snug: 0px; --less: 0rem; \}/, 'nothing to give where its words are beside its picture');
    // a longer name, or a scene's, took a second line, and moved the page at up to 688 tall: names are on one line there in
    // smaller letters, or, too long for that, given the room of two from the first
    const named = (reeltitle, reelstate = 'ready') => /<html lang="en-GB" data-code="[\w-]{12}"([^>]*)>/.exec(sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reelstate, reeltitle } }))[1];
    assert.deepEqual(['Tea', 'Why your phone gets hot', 'Why we forget what we came in for', 'Why do songs get stuck in your head all day long?'].map((title) => named(title)), ['', '', '', ' data-named="long"']);
    assert.equal(named('Bees&#39; honey &amp; what&#39;s in it'), '', 'letters are counted, not how they are written in a page');
    assert.equal(named('Why do songs get stuck in your head all day long?', 'writing'), ' data-opened="making"', 'what it is called while it is made is not its name yet, and its page has more room than either');
    assert.match(css, /\n\.reel-title \{ font: calc\(2\.125rem - var\(--less, 0rem\)\)\/1\.1 var\(--pixel\);/);
    const [, line] = /NAME_REM = ([\d.]+)/.exec(boots);
    assert.match(others, new RegExp(`html\\[data-named="long"\\] \\.watch-in \\{ --name: ${line}rem; \\}`), 'as much as boot.js asks for it');
    assert.ok(Number(line) + 1e-9 >= 1.5 * 1.1, 'a line of the smaller letters');
    // the parts it comes from add up to all of it
    assert.match(css, /\n\.reel-cap \{ [^\n]*padding: calc\(0\.9rem - var\(--snug, 0px\) \/ 6\) 1\.25rem calc\(1\.1rem - var\(--snug, 0px\) \/ 3\); \}/);
    assert.match(css, /\n\.reel-keys \{ [^\n]*calc\(1\.25rem \+ var\(--u\) - var\(--snug, 0px\) \/ 2\); \}/);
  });

  it('takes from the picture as much as the page measures it needs, so the whole player is on a computer\'s screen', () => {
    // the rooms are guesses for each setting: with the biggest OpenDyslexic spaced widest, Back, Pause and Next were 25 pixels
    // under the foot at 1024 x 700, the frame 22 and 28 at 1280 x 720 on a page opened while its reel was made (flow round
    // 1216c), and 1 to 18 at 1366 x 650 and 1536 x 730 with other letters (flow round 1216d)
    const player = readFileSync(root('site/js/player.js'), 'utf8');
    const fit = /\n {2}fitScreen\(\) \{\n[\s\S]*?\n {2}\}\n/.exec(player)?.[0] ?? '';
    assert.match(fit, /const holder = this\.root\.closest\?\.\('\.watch-in, \.embed-in'\)/, 'a reel\'s own page, or another website\'s frame of it, never one over another');
    assert.match(fit, /if \(this\.root\.classList\.contains\('is-full'\) \|\| \(!framed && \(innerWidth < 62 \* 16 \|\| innerWidth <= innerHeight\)\)\) return;/, 'never on a phone, a narrow window or a full screen, but in a frame at every size, as a frame cannot scroll');
    assert.match(fit, /const frameOver = \(\) => \(framed \? holder\.lastElementChild : this\.root\)/, 'in a frame, to the foot of the line under the reel');
    assert.match(fit, /this\.pairKeys\(\);\n {6}this\.holdCaption\(\);/, 'each try with its buttons and its names as they would fall');
    assert.match(fit, /if \(fit === null && !framed && html\.dataset\.short === undefined\) \{\n {6}html\.dataset\.short = '';/, 'its words and buttons beside it where one under another cannot fit');
    assert.match(fit, /settle\(fit \?\? least\(keysOver\) \?\? 0\);/, 'and where nothing fits the frame, its buttons in sight');
    // again after any change of its size, in the next frame (told of a change it made itself in the same frame, it would be
    // told of it again), and at once when the letters change
    assert.match(player, /const fitSoon = \(\) => \{ cancelAnimationFrame\(fitting\); fitting = requestAnimationFrame\(\(\) => \{ if \(!this\.locked\) this\.fitScreen\(\); \}\); \};/, 'but not round a line that is being typed');
    assert.match(player, /this\.markEndOver\(\); fitSoon\(\); \}\)\.observe\(this\.canvas\);\n {4}new ResizeObserver\(fitSoon\)\.observe\(root\);/);
    assert.match(player, /this\.markEndOver\(\); this\.fitScreen\(\); \}\)\.observe\(document\.documentElement, \{ attributes: true, attributeFilter: \['data-font', 'data-size', 'data-space'\] \}\);/);
  });

  it('has a rule in the stylesheet for every step, and the stylesheet in before it measures', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8'), layout = readFileSync(root('site/layout.html'), 'utf8');
    const steps = Number(/const STEPS = (\d+);/.exec(readFileSync(root('site/js/boot.js'), 'utf8'))[1]);
    assert.ok(css.includes('\n.top-in[data-tight]:not([data-tight="1"]) .logo span,\n'), 'step 2, the name beside Reelie');
    for (let step = 3; step <= steps; step++) assert.ok(css.includes(`[data-tight="${step}"]`), `step ${step}`);
    // what is said somewhere else too goes first: the "reels" of Get more reels, then a way that is at the foot or in the account's menu;
    // Sign in keeps its words longer than Make a reel keeps its own, and Make itself is the last to go
    assert.ok(css.includes('\n.top-in[data-tight] .top-more-what,\n'));
    assert.match(css, /\n\.top-in:is\(\[data-tight="4"\],[^\n]*\) \.top-nav,\n\.top-in\[data-tight="7"\] \.top-make \{ display: none; \}/);
    for (const [step, what] of [[5, '.top-make-what'], [6, '.top-account .account-out']]) assert.ok(css.split('\n').some((line) => line.startsWith(`.top-in:is([data-tight="${step}"]`) && line.includes(`) ${what}`)), what);
    assert.doesNotMatch(css, /data-tight="(1\d|[0-9]\d+)"/, 'no step past the last');
    assert.ok(layout.indexOf('rel="stylesheet"') < layout.indexOf('/site/js/boot.js'), 'boot.js waits for the stylesheet only if it comes first');
    // Add to Claude is not in the bar: it made people think they needed Claude (the site flow report, 11 December 2026)
    assert.doesNotMatch(layout, /top-add/);
    assert.match(css, /\n\.top \.btn \{ flex: none; gap: 0;[^}]*white-space: pre; \}/, 'the words of a button in it one run of text, with one space between two');
    assert.doesNotMatch(layout, /top-comfort|top-place/, 'neither Easier reading nor the country is in the bar');
    // and Easier reading at the foot, Aa with the words of the dialog it opens: alone, all three markers of the flow round
    // took Aa for a font picker or nothing at all (15 Dec 2026), and Comfy alone meant nothing; Easier reading said what it
    // was for, 5 of 5, over Reading help (3), 16 Dec 2026
    assert.match(layout, /<p><span class="whole">Ask anything\.<\/span> <span class="whole">Watch the answer\.<\/span><\/p>\n(\s*<!--[^\n]*-->\n)*\s*<div class="foot-keys">\s*<button class="foot-key" type="button" data-open="comfort" aria-haspopup="dialog"><span class="aa" aria-hidden="true" translate="no">Aa<\/span><span>Easier reading<\/span><\/button>/, 'Aa and its words, under the site\'s own');
    assert.match(layout, /<h2 id="comfort-title"><span>Easier reading<\/span><\/h2>/, 'the same words as the dialog it opens');
    assert.doesNotMatch(readFileSync(root('site/layout.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, ''), /comfy/i, 'and nothing on the page still calls it by its old name');
  });

  it('stands its framed key a frame\'s width from the button beside it', () => {
    // round P6 on a phone, Sam: a frame is drawn outside its key, and Make's dark edge all but vanishes into the bar
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.top-account \{[^}]*margin: var\(--u\);[^}]*box-shadow: [^}]*; \}/, 'framed outside itself, a frame\'s width from its neighbours');
    assert.match(css, /\n\.top \.btn \{[^}]*margin: 0 var\(--u\);/, 'and the buttons keep their own at their sides');
  });
});

describe('getting the site onto a phone with no address to type', () => {
  const code = qrSvg('https://reels.example/app', { label: 'A QR code. It opens Pixel Reel on a phone.' });

  it('shows a QR code for the page about the phone, on that page, which every page leads to', () => {
    assert.ok(html.app.includes(code), 'the first thing a computer is shown');
    assert.match(html.app, /<div class="pocket-computer">\s*<div class="pocket-aim"><svg class="qr"/);
    assert.match(html.how, /<a href="\/app"/, 'from its foot, as every page does');
  });

  it('keeps the code with its words from a phone, which has no use for it', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.scan \{ display: none;/);
    assert.match(css, /@media \(hover: hover\) and \(pointer: fine\) \{\n {2}\.scan \{ display: flex; \}\n\}/);
  });

  it('lights what a pointer goes over only where there is a mouse, as a phone keeps it on what was last tapped', () => {
    // round P2 on a phone: Take it off this phone stood white beside the cream Make another reel once pressed, and Sound off a
    // lighter blue than Back and Next, as if it were on, until something else was tapped
    const css = readFileSync(root('site/css/site.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const outside = [], within = [];
    let depth = 0;
    const open = [];
    for (const [part] of css.matchAll(/[^{}]+\{|\}/g)) {
      if (part === '}') { open.pop(); depth--; continue; }
      const prelude = part.slice(0, -1).trim();
      open.push(prelude);
      depth++;
      if (!prelude.includes(':hover')) continue;
      // the scrollbar's own, and a disabled key's, which only takes a hover's light away
      const lights = prelude.split(',').map((one) => one.trim()).filter((one) => one.includes(':hover') && !one.includes('::-webkit-scrollbar') && !one.includes('[aria-disabled="true"]'));
      if (!lights.length) continue;
      (open.slice(0, -1).some((at) => /^@media \(hover: hover\)/.test(at)) ? within : outside).push(...lights);
    }
    assert.equal(depth, 0, 'every block closed');
    assert.deepEqual(outside, [], 'all for a mouse');
    assert.ok(within.length >= 16, `${within.length}: the buttons, the reel's keys, the posters, the menu, the box and the links`);
    for (const one of ['.btn:hover', '.reel-keys button:hover', '.reel-turn > button:hover', '.poster:hover', '.menu-list > *:hover', '.mynotes-try-one:hover']) assert.ok(within.includes(one), one);
    // still lifted and lit when come to by keyboard, and the page someone is on still underlined in the foot, on a phone too
    assert.match(css, /\n\.poster:focus-visible \{ transform: translateY/);
    assert.match(css, /\n\.foot-nav a\[aria-current="page"\] \{ text-decoration: underline;/);
  });
});

describe('any page on paper', () => {
  const css = readFileSync(root('site/css/site.css'), 'utf8');
  const print = css.slice(css.indexOf('@media print {\n  .top'));

  it('has the home page\'s top black on white for somebody who reads on the dark paper too', () => {
    // the night paper's sky stayed, with black words on it: 4 lines nobody could read of 8 (24 Dec 2026)
    assert.match(print, /\n {2}:root:root \.hero \{ background: #fff; \}/);
    assert.match(print, /\n {2}:root:root \.hero :is\(h1, h1 span, h2, mark\) \{ color: #000; \}/);
  });
  it('prints: only the page a reel is watched on is cut down to its sheet', () => {
    // the rule that hides everything but the sheet used to apply to every page, which printed blank
    assert.doesNotMatch(css, /[,{]\s*main > :not\(\.sheet-part\)/, 'never without saying which page');
    assert.match(html.reel, /<body class="page-reel">/);
    assert.match(html['watch/offside-rule'], /<body class="page-watch">/);
    for (const name of ['home', 'how', 'claude', 'privacy', 'terms', 'credits', 'press', 'app']) assert.doesNotMatch(html[name], /<body class="page-(reel|watch)">/, name);
  });

  it('leaves off what only works on a screen, and is black on white whatever paper was chosen', () => {
    assert.match(print, /\n {2}\.top, \.foot, \.skip, dialog, \.scene, \.reel, \.reel-end, button, /);
    assert.match(print, /\n {2}:root:root \{ --paper: #fff; --tint: #fff; --card: #fff; --ink: #000;/, 'over Dark paper too');
    assert.match(print, /\n {2}\.night, \.sky \{ background: #fff; color: #000; \}/, 'the morning too');
    assert.match(print, /\.doc a\[href\^="http"\]::after \{ content: ' \(' attr\(href\) '\)';/, 'and a link that leads off the site says where to');
  });

  it('opens closed questions for the printing, and closes them again after', () => {
    const main = readFileSync(root('site/js/main.js'), 'utf8');
    assert.match(main, /addEventListener\('beforeprint', \(\) => \{\s*for \(const image of document\.querySelectorAll\('img\[loading="lazy"\]'\)\) image\.loading = 'eager';\s*for \(const closed of document\.querySelectorAll\('details:not\(\[open\]\)'\)\) \{ closed\.open = true; closed\.dataset\.forPaper = ''; \}/);
    assert.match(main, /addEventListener\('afterprint', \(\) => \{\s*for \(const opened of document\.querySelectorAll\('details\[data-for-paper\]'\)\) \{ opened\.open = false;/);
  });

  it('prints in the letter size the reader chose in Easier reading, as it does their letters and spacing', () => {
    // round 147, Maureen at the biggest letters: paper had one size for everyone, three quarters of the usual, so the
    // sheet for her fridge came out exactly as small as anyone's
    assert.match(css, /\nhtml \{ font-size: calc\(100% \* var\(--size\)\);/);
    assert.match(print, /\n {2}html \{ font-size: calc\(75% \* var\(--size\)\); \}/);
    assert.doesNotMatch(print, /html \{ font-size: [\d.]+%; \}/, 'never a size of its own');
  });

  it('takes the number of a card over to the next page with it, not the top of the number left at the foot of the last', () => {
    // a card's number stands 4 --u over its top, outside the card that break-inside keeps whole: on A5, or when the
    // reader's letters make the sheet longer than a page, the number's top stayed behind and the rest of it was cut
    assert.match(css, /\n\.step \.step-n \{ position: absolute; margin: 0; top: calc\(var\(--u\) \* -4\);/);
    assert.match(print, /\n {2}\.steps\.storyboard \{ [^}]*gap: 0 1\.25rem; margin-top: -1\.25rem; \}/);
    assert.match(print, /\n {2}\.storyboard \.step \{ margin-top: calc\(1\.25rem \+ var\(--u\)\); \}/, 'room enough for it in the margin of the card, the rows as far apart as before');
  });

  it('puts the square beside the name of the reel, so a sheet of nine scenes fits one page of US Letter', () => {
    // round 148: under the name it took a sixth of the page for a square no wider than a card, and a sheet of seven or
    // nine scenes went over onto a second page of Letter with nothing on it but where it came from, or nothing at all
    for (const page of [html.reel, html['watch/offside-rule']]) {
      const sheet = page.slice(page.indexOf('<section class="section sheet-part strip-part" id="sheet"'));
      const head = sheet.match(/<div class="head strip-head">(.*?)\n {4}<\/div>\n {4}<ol class="steps storyboard strip"/s)[1];
      assert.match(head, /<div class="scan sheet-scan">.*<\/div>\s*(<!--[^>]*-->\s*)?<p class="sheet-made">A pixel reel, from pixelreel\.pro(<span class="sheet-official" id="sheet-official"><\/span>)?<\/p>$/s, 'where it came from, under the words beside the square');
      assert.doesNotMatch(page, /<\/ol>\s*(<!--[^>]*-->\s*)?<p class="sheet-made">/, 'not under the scenes');
    }
    assert.match(print, /\n {2}\.sheet-part \.head \{ display: grid; grid-template-columns: minmax\(0, 1fr\) auto; grid-template-rows: auto auto 1fr;/);
    assert.match(print, /\n {2}\.sheet-part \.sheet-scan:has\(\.qr\) \{ display: contents; \}/);
    assert.match(print, /\n {2}\.sheet-part \.sheet-scan \.qr \{ grid-column: 2; grid-row: 1 \/ span 3; \}/);
    assert.match(print, /\n {2}\.sheet-made \{ display: block; margin-top: 0\.5rem;/);
  });

  it('puts three scenes across only where each is wide enough for the longest words whole, and fewer where not', () => {
    // round 148: three across broke words in two on A5 at every size, and in OpenDyslexic with the biggest letters on A4
    assert.match(print, /\n {2}\.steps\.storyboard \{ --column: 12\.5rem; grid-template-columns: repeat\(auto-fill, minmax\(max\(var\(--column\), \(100% - 2\.5rem\) \/ 3\), 1fr\)\);/, 'never more than three, as two gaps of 1.25rem leave a third each');
    assert.match(print, /\n {2}:root\[data-font="opendyslexic"\] \.steps\.storyboard \{ --column: 14\.5rem; \}/, 'whose letters are wider');
  });

  it('leaves out a picture that has not been drawn yet, but never the scenes under a reel', () => {
    assert.match(print, /\n {2}canvas\.shot\[data-reel\]:not\(\[data-drawn\]\) \{ display: none !important; \}/);
    assert.match(readFileSync(root('site/js/shots.js'), 'utf8'), /if \(shot\.scene\) shot\.canvas\.dataset\.drawn = '';/, 'drawn means its scene is in it');
    // the scenes under a reel are drawn by sheet.js with no data-reel, so the rule above cannot touch them
    assert.doesNotMatch(readFileSync(root('site/js/sheet.js'), 'utf8'), /dataset\.reel|data-reel/);
  });
});

describe('a picture on a page', () => {
  // round P7 on a phone, Maureen: How it works' first step is a scene timed to Peter's words, its first thing 2.1 seconds
  // in, and as a picture on the page, where he is not speaking, it stood empty for that long as it came into view
  const frames = (at) => (ms) => {
    const d = new Uint8ClampedArray(320 * 180 * 4);   // the kit's 320 by 180, a pixel four numbers
    for (const [from, count, shade] of at) if (ms >= from) d.fill(shade, 0, count * 4);
    return d;
  };

  it('knows how long its scene shows its place alone before the first thing in it appears', async () => {
    assert.equal(await leadIn(frames([[2100, 315, 200]]), 5000), 2100, 'an icon, more than one pixel in 200');
    assert.equal(await leadIn(frames([[500, 60, 90], [1500, 400, 200]]), 5000), 1500, 'past a star or two twinkling, fewer than one in 200');
  });

  it('starts at once where something is there from the start, or the place moves, or nothing comes', async () => {
    assert.equal(await leadIn(frames([[100, 2000, 200]]), 5000), 0, 'from its first tenth of a second');
    assert.equal(await leadIn((ms) => new Uint8ClampedArray(320 * 180 * 4).fill(ms % 200 ? 50 : 200), 5000), 0, 'the sea, moving all the time');
    assert.equal(await leadIn(frames([]), 5000), 0, 'a picture that stays as it is');
    assert.equal(await leadIn(frames([[4000, 400, 200]]), 5000), 0, 'and it looks only so far into a scene');
    assert.equal(await leadIn(frames([[2100, 400, 200]]), 1500), 0, 'or into one shorter than that');
  });

  // 24 Dec 2026, a thumb sliding down How it works on a slow phone: the page stood still for 0.24 s as each picture came near
  it('gives the page its turn while it looks, so that a page being slid never stands still for it', async () => {
    let clock = 0, looked = 0, longest = 0, given = 0;
    const slow = (ms) => { clock += 8; looked += 8; longest = Math.max(longest, looked); return frames([[2900, 400, 200]])(ms); };
    const turn = turns(5, () => clock, async () => { given += 1; looked = 0; });
    assert.equal(await leadIn(slow, 5000, turn), 2900, 'it finds the same');
    assert.equal(longest, 8, 'one picture at a time, where one takes longer than a turn');
    assert.equal(given, 29);
    const quick = turns(5, () => clock, async () => { given += 1; });
    given = 0;
    await leadIn((ms) => { clock += 1; return frames([])(ms); }, 5000, quick);
    assert.equal(given, 5, 'and five at a time where it takes a fifth of one');
  });

  it('starts at once, and is moved on to its first thing when that is found, never back', () => {
    assert.equal(movedOn(1000, 1700, 1300), 1300, 'found after 0.3 s: from there it is 1.7 s in');
    assert.equal(movedOn(1000, 200, 1300), 1200, 'it had got 0.3 s in, past the 0.2 s to pass over, and stays at 0.3 s');
    assert.equal(movedOn(1000, 0, 1300), 1000, 'nothing to pass over');
    assert.equal(movedOn(null, 1700, 1300), null, 'one waiting for the pointer has not begun');
  });

  it('passes over all but a beat of it, each time round, and keeps to the end where it was', () => {
    const shots = readFileSync(root('site/js/shots.js'), 'utf8');
    assert.match(shots, /\nconst BEAT_MS = 400;/);
    assert.match(shots, /return Math\.max\(0, await leadIn\(look, shot\.span, turns\(TURN_MS\)\) - BEAT_MS\);/);
    assert.match(shots, /shot\.span = durations\[i\];\n\s*if \(shot\.whole\) \{[\s\S]*?\} else \{[\s\S]*?leadOf\(shot\)\.then\(\(lead\) => \{ shot\.from = movedOn\(shot\.from, lead, performance\.now\(\)\); shot\.lead = lead; \}\);/);
    assert.match(shots, /if \(shot\.loop\) return Math\.min\(shot\.span, lead \+ at % \(shot\.span - lead \+ HOLD_MS\)\);/);
    assert.match(shots, /if \(shot\.hover\) return shot\.over \? lead \+ at % \(shot\.span - lead \+ HOLD_MS\) : null;/);
    assert.match(shots, /return lead \+ at < shot\.span \? lead \+ at : null;/);
  });

  it('plays a whole reel beside the box once through, on the player\'s clock, then holds still, and round again under the pointer', () => {
    // the poster beside the box on a computer (peekHtml): the first screen showed no reel to all three markers of the
    // flow round (15 Dec 2026). Pressed, it plays with its sound over the page, as any poster does: it draws pictures only
    const reel = { from: 1000, over: false, first: true, total: 40000 };
    assert.equal(wholeClock(reel, 1000), 0, 'from its start when first seen');
    assert.equal(wholeClock(reel, 30000), 29000);
    assert.equal(wholeClock(reel, 41000), null, 'once through, then still');
    assert.equal(wholeClock({ ...reel, first: false }, 2000), null, 'and still once the pointer has been and gone');
    assert.equal(wholeClock({ ...reel, over: true }, 41000 + 1600 + 500), 500, 'round again, after a rest, while the pointer is on it');
    assert.equal(wholeClock(reel, 2000, true), null, 'still when calm');
    assert.equal(wholeClock({ ...reel, from: null }, 2000), null, 'and before it is seen');
    assert.deepEqual(sceneAt([5000, 7000, 6000], 0), { i: 0, ms: 0 });
    assert.deepEqual(sceneAt([5000, 7000, 6000], 5000), { i: 1, ms: 0 });
    assert.deepEqual(sceneAt([5000, 7000, 6000], 13000), { i: 2, ms: 1000 });
    assert.deepEqual(sceneAt([5000, 7000, 6000], 99000), { i: 2, ms: 6000 }, 'past its end, the last at its end');
    const shots = readFileSync(root('site/js/shots.js'), 'utf8');
    assert.match(shots, /Object\.assign\(shot, \{ scenes: reel\.scenes, spans: line\.spans, total: line\.total, still: i, first: true, from: performance\.now\(\) \}\);/, 'each scene as long as the player gives it');
    assert.match(shots, /\(shot\.whole \? loaded\(\) : Promise\.resolve\(\)\)\.then\(\(\) => loadReel/, 'not until the page has loaded, so the first screen comes no later');
    assert.doesNotMatch(shots, /Audio|\.play\(\)/, 'and never a sound');
  });
});

describe('on a tablet, steps as many across as fit', () => {
  it('lays the three steps, and the scenes under a reel, out across the page, not down one side of it', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const tablet = css.slice(css.indexOf('@media (max-width: 60rem) {'), css.indexOf('@media (max-width: 40rem) {'));
    assert.match(tablet, /\n {2}\.steps \{ grid-template-columns: repeat\(auto-fit, minmax\(min\(100%, 13rem\), 1fr\)\);/, 'in rem, so bigger letters take fewer across');
    assert.doesNotMatch(tablet, /\.steps \{[^}]*max-width/, 'and nothing holds them to the left half');
    assert.doesNotMatch(css.slice(css.indexOf('@media (max-width: 40rem) {')), /\n {2}\.steps \{/, 'a phone gets one across by the same rule, with no rule of its own');
  });
});

describe('on a phone, posters and narrators two across', () => {
  const css = readFileSync(root('site/css/site.css'), 'utf8');
  const phone = css.slice(css.indexOf('@media (max-width: 40rem) {'), css.indexOf('@media (max-width: 23.5rem) {'));

  it('lays posters out as many across as fit with their words whole, not one to a row', () => {
    assert.match(phone, /\n {2}\.posters \{ grid-template-columns: repeat\(auto-fill, minmax\(min\(100%, 9\.25rem\), 1fr\)\);/, 'in rem, so bigger letters bring it back to one');
    assert.doesNotMatch(phone, /\.posters[^{]*\{ grid-template-columns: minmax\(0, 1fr\); \}/, 'no rule left that puts them one to a row');
    assert.doesNotMatch(phone, /\.facts, \.points, \.posters/);
  });

  it('does the same for the narrators, with each card\'s buttons at its foot so that they line up along a row', () => {
    assert.match(phone, /\n {2}\.voices-list \{ --gap: 0\.5rem; grid-template-columns: repeat\(auto-fit, minmax\(min\(100%, 13ch\), 1fr\)\); \}/, 'in ch, so wider letters bring it back to one');
    assert.match(phone, /\n {2}\.voice \{ display: grid; grid-template-rows: auto 1fr auto auto;/);
    // the rows are a card's four parts, in this order
    assert.match(narratorsHtml(['anna']), /<li class="voice">\s*<p class="voice-name">[^<]+<\/p>\s*<p class="voice-kind">[^<]+<\/p>\s*<button [^>]*>[^<]+<\/button>\s*<label class="voice-pick">/);
  });

  it('keeps a narrator\'s words on one line at 360, with no word alone under the rest', () => {
    // round P6 on a phone, Sam: A woman's voice was 2 pixels short of its card at 360 and Hear Charles 1.3, so "voice" stood
    // alone under A woman's in two cards. The narrowest phones' cards have a little less room at their sides
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const narrowest = /\n@media \(max-width: 23\.5rem\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.match(narrowest, /\n {2}\.voice \{ padding-inline: 0\.65rem; \}/);
    assert.ok(css.indexOf(narrowest) > css.indexOf(phone), 'after the phone\'s own, so it is the one taken');
    assert.match(narratorsHtml(['anna']), /<p class="voice-kind">A woman's voice<\/p>/, 'the words it was measured with');
  });
});

describe('a reel\'s own page says what a reel is', () => {
  // round P8 on a phone, Jo, sent a reel's link with no words: nothing on its first screen said what it was
  // data-quiet: the stars keep clear of it (scenery.js)
  const what = '<p class="watch-what" id="watch-what" data-quiet>A short cartoon, read aloud.</p>';

  it('in one line over its player, to everyone, as it cannot tell who made it', () => {
    for (const page of [html.reel, html['watch/offside-rule']]) {
      assert.ok(page.includes(what), 'the line');
      assert.ok(page.indexOf('id="watch-title"') < page.indexOf(what) && page.indexOf(what) < page.indexOf('class="reel'), 'after its name for a screen reader, and over the player');
      assert.doesNotMatch(page, /[Ss]ent to you/, 'nothing it cannot know');
    }
    assert.ok(!html.home.includes('watch-what'), 'not on the home page, a page about making one');
  });

  it('takes its room from the room over the player, so the player is where it was', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.watch-what \{ max-width: none; margin: 0 calc\(var\(--u\) \* 4\) 0 calc\(var\(--u\) \* 2\); color: inherit; \}\n\.watch:has\(\.watch-what\) \{ padding-top: 0\.5rem; \}/,
      'lined up with the frame, as Before this is, and ending at it: as wide as the page, it fitted one line 1 to 11 pixels past the frame from 410 to 420 wide (round P13 on a phone)');
    assert.match(css, /\n@media \(orientation: portrait\) \{ \.watch:has\(\.watch-what\) \{ padding-top: 1rem; \} \}/, 'more room upright, where the screen\'s height is to spare');
    const side = /@media \(orientation: landscape\) and \(max-height: 500px\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.match(side, /\n {2}\.watch-what \{ width: max-content; max-width: calc\(\(100vw - 100%\) \/ 2 \+ 100% - var\(--gutter\) - 2 \* var\(--u\)\); \}/, 'held sideways, as wide as the page lets it');
  });

  it('is left to a screen reader on a phone held upright where it would take three lines or more', () => {
    // round P11 on a phone, Maureen: with the biggest letters in OpenDyslexic spaced widest it took 197 pixels at 360 x 740,
    // and pushed the reel's words under the screen's foot; the biggest letters, or any two of the three, pushed its keys there
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const which = 'html:is([data-size="3"], [data-size="2"]:is([data-space="2"], [data-space="3"], [data-font="opendyslexic"]), [data-font="opendyslexic"]:is([data-space="2"], [data-space="3"])) ';
    const upright = /\n@media \(max-width: 40rem\) and \(orientation: portrait\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.ok(upright.includes(`\n  ${which}.watch-what { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }`), 'hidden, but read');
    assert.ok(upright.includes(`\n  ${which}.watch:has(.watch-what) { padding-top: 1.75rem; }`), 'the room over the player it had without it');
    const short = /\n@media \(max-width: 40rem\) and \(orientation: portrait\) and \(max-height: 42\.5rem\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.ok(short.includes(`\n  ${which}.watch:has(.watch-what) { padding-top: 1.25rem; }`), 'and on a short phone, as there');
    assert.ok(css.indexOf(upright) > css.indexOf('\n@media (max-height: 42.5rem) { .watch { padding-top: 1.25rem; } }'), 'after the rules for every screen, so they are the ones taken');
    assert.doesNotMatch(which, /\[data-size="2"\] |\[data-space="3"\] \.|\[data-font="opendyslexic"\] \./, 'not with one of the three alone, where it takes two lines and the player fits under it');
  });

  it('is left to a screen reader for whoever made the reel, on any screen, so what they can do with it is on the first one', () => {
    // Send it under the reel, the only one at its end on a phone, ended 14 pixels under the foot of a 320 x 700 screen and 40
    // under a 360 x 640 one (flow round 1216e), and all three buttons were cut by the foot of a 1280 x 720 laptop's (23 Dec
    // 2026); whoever was sent the reel keeps the line, which was made for them (round P8)
    const css = readFileSync(root('site/css/site.css'), 'utf8'), made = '\nhtml[data-made] .watch-what { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }\nhtml[data-made] .watch:has(.watch-what) { padding-top: 1.25rem; }';
    assert.ok(css.includes(made), 'hidden, but read, with the room over the player a short phone has without it');
    assert.ok(css.indexOf(made) > css.indexOf('\n@media (max-width: 40rem) and (orientation: portrait) and (max-height: 42.5rem) {'), 'after the rules for the bigger letters');
  });

  it('is left to a screen reader with the same letters on a short laptop screen, where it pushed the line under the reel\'s name under the foot', () => {
    // round 152, Maureen, at 1366 x 650 with the biggest letters: Claude is writing it, then Your reel is ready, cut through
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const which = 'html:is([data-size="3"], [data-size="2"]:is([data-space="2"], [data-space="3"], [data-font="opendyslexic"]), [data-font="opendyslexic"]:is([data-space="2"], [data-space="3"])) ';
    const laptop = /\n@media \(orientation: landscape\) and \(max-height: 42\.5rem\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.ok(laptop.includes(`\n  ${which}.watch-what { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }`), 'hidden, but read');
    assert.ok(laptop.includes(`\n  ${which}.watch:has(.watch-what) { padding-top: 1.25rem; }`), 'the room over the player it had without it');
    assert.ok(css.indexOf(laptop) > css.indexOf('\n@media (max-height: 42.5rem) { .watch { padding-top: 1.25rem; } }'), 'after the rules for every screen');
  });
});

describe('a short laptop screen', () => {
  it('gives the player the room above it, so the whole of it is on the screen', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    // the player is as narrow as it goes there (32rem, for its four buttons on one row): at 1366 x 650 it ended 9 pixels under the foot of the screen
    assert.match(css, /\.watch-in \{ --room: 28\.25rem; width: min\(100% - 2 \* var\(--gutter\), 60rem, max\(32rem \+ var\(--u\) \* 4, \(100svh - var\(--room\) - var\(--fit, 0px\)\) \* 16 \/ 9\)\); \}/);
    assert.match(css, /\n@media \(max-height: 60rem\) \{ \.watch \{ padding-top: 1\.75rem; \} \}\n@media \(max-height: 42\.5rem\) \{ \.watch \{ padding-top: 1\.25rem; \} \}/, 'less room above it where the height sizes it, and less again where it is as narrow as it goes');
    for (const page of ['reel', 'watch']) assert.match(readFileSync(root(`site/pages/${page}.html`), 'utf8'), /<section class="watch sky[ "]/, `the ${page} page has the player in it`);
  });

  it('keeps the first row of buttons under a reel on the screen of its own page, Send it first', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    // at 1280 x 800 the foot of the screen cut through Send it to someone, by 36 pixels where a reel's words took two
    // lines (round 50): the page leaves room for that row, with the words on two lines, and the notes beside the player too
    assert.match(css, /\.watch-in \{ --room: 28\.25rem;/);
    assert.match(css, /--player: min\(60rem, max\(32rem, \(100svh - var\(--room\) - var\(--fit, 0px\)\) \* 16 \/ 9\)\); \}/);
    assert.doesNotMatch(css, /100svh - 2\d/, 'one room, said once');
    for (const page of ['reel', 'watch']) assert.match(readFileSync(root(`site/pages/${page}.html`), 'utf8'), /<div class="wrap watch-in"[^>]*>[\s\S]*\n {4}<div class="watch-foot"/, `the ${page} page has the row in its own room`);
  });

  it('stands the row under a reel as far under its frame as its buttons stand apart', () => {
    // the frame's room for its shadow and the row's margin fall together, so at 1rem the row stood right on the foot
    // of the shadow, 16 pixels under the cream line where its buttons stand 20 apart (round 80, Lee)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.watch-foot \{ display: grid; align-content: start; gap: 0\.6rem; min-height: 6\.25rem; margin-top: 1\.25rem;/);
    assert.match(css, /\n\.row \{ display: flex; flex-wrap: wrap; gap: 0\.5rem 0\.75rem;/, 'the gap between its buttons, and their 4 pixel edges, make the 20');
    assert.match(css, /\n\.watch-pair:has\(> \.mynotes:not\(\[hidden\]\)\) \{ margin: calc\(var\(--u\) \* 2\) calc\(var\(--u\) \* 4\) calc\(var\(--u\) \* 4\) calc\(var\(--u\) \* 2\);/, 'under a 16 pixel room for the shadow, which the margin takes in');
  });

  it('gives every page with a player the one room, so a reel\'s frame is the same size wherever it plays', () => {
    // a page with no row under its player kept less room for it, so its frame was wider, and the frame round the player and
    // the box narrowed as a reel began (round 65: 931 to 860 pixels across at 1536 x 730, 1055 to 984 at 1280 x 800)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.equal(css.match(/--room: /g).length, 1, 'the room is said once, for every page alike');
    assert.doesNotMatch(css, /\.watch-in:has\(> \.watch-foot\)/, 'no other room for a page with a row under its player');
  });

  it('has the box and Make it whole on the home page\'s first screen', () => {
    // at 1366 x 650 the old top's gold button was cut by the foot of the screen with the biggest letters: less room above
    // the words and between them where the screen is short, the headline no taller than 11% of it, and only on a computer
    // (a phone's top is laid out otherwise)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const short = /\n@media \(max-height: 51rem\) and \(min-width: 60\.0625rem\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.match(short, /\n {2}\.hero-in \{ padding-top: 1\.25rem; row-gap: 1\.25rem; \}/);
    assert.match(short, /\n {2}\.hero h1 \{ font-size: min\(clamp\(2\.6rem, 3\.6vw \+ 1rem, 4\.75rem\), 11svh\); \}/, 'the headline as on a tall screen, but no taller than 11% of this one');
    assert.match(short, /\n {2}\.hero-lead \{ margin-top: 0\.75rem; \}/);
    assert.match(css, /\n\.hero h1 \{ font-size: clamp\(2\.6rem, 3\.6vw \+ 1rem, 4\.75rem\);/, 'which is its size everywhere else');
    assert.doesNotMatch(css, /\.hero-(go|reel|words|watch)\b/, 'nothing left of the old top');
  });
});

describe('the big Play over a reel\'s picture', () => {
  it('stands clear of it by its own dark edge, with no dark box round it over the picture', () => {
    // a halo 20 pixels wide dimmed whatever of the opening picture lay round Play, a dark box with the picture
    // showing above and below it (round 75, Jo); its edge, 4 pixels of near black, keeps it clear on any picture
    const css = readFileSync(root('site/css/site.css'), 'utf8'), big = /\n\.reel-big \{([\s\S]*?)\}/.exec(css)?.[1] ?? '';
    assert.match(big, /box-shadow: 0 calc\(var\(--u\) \* -1\) 0 0 #05080f, calc\(var\(--u\) \* -1\) 0 0 0 #05080f, var\(--u\) 0 0 0 #05080f,/);
    assert.match(big, /, 0 calc\(var\(--u\) \* 2\) 0 0 #05080f; $/, 'its edge is the last of its shadows');
    assert.doesNotMatch(css, /--big-halo/, 'and no halo for a picture to put back');
  });
});

describe('a reel being made', () => {
  const reel = JSON.parse(readFileSync(root('reels/volcano/reel.json'), 'utf8'));
  const draws = drawersOf({ scenes: reel.scenes, drawings: reel.drawings });

  it('says which step of the making it is at, in the order they happen', () => {
    // Voice, not Record: a bold Record with a microphone, over the box's own, read as "record yourself" to a fresh marker
    // even in cream (flow round, 15 Dec 2026); and Ready at the end, not Play, a button a fresh marker would have pressed
    // (16 Dec 2026)
    assert.deepEqual(STEPS.map(([, word]) => word), ['Read', 'Write', 'Voice', 'Draw', 'Ready'], 'the pictures are made ready once the voice is recorded');
    assert.deepEqual([{ state: 'writing' }, { state: 'writing', written: 2 }, { state: 'queued', ahead: 1 }, { state: 'recording', recorded: 1, lines: 6 }, { state: 'recording', recorded: 6, lines: 6 }, { state: 'recording', drawing: 2 }, { state: 'ready' }, { state: 'unreachable' }, null].map(stepOf), [0, 1, 2, 2, 3, 3, 4, null, null]);
  });

  it('shows the steps over the buttons it will have, which keep their room, so nothing moves when it can be played', () => {
    const steps = stepsHtml(1);
    assert.match(steps, /^<ol class="reel-steps" aria-label="Making it">/);
    assert.deepEqual([...steps.matchAll(/<li data-step="(\w+)"([^>]*)>/g)].map(([, name, marks]) => `${name}${marks}`), ['read data-done', 'write aria-current="step"', 'voice', 'draw', 'ready']);
    assert.equal([...steps.matchAll(/<svg class="ico"/g)].length, 5, 'each with its picture');
    assert.equal([...steps.matchAll(/<svg class="ico ico-done"/g)].length, 5, 'and a tick, for when it is done');
    assert.deepEqual([...steps.matchAll(/<\/svg><span>(\w+)<\/span><\/li>/g)].map(([, word]) => word), ['Read', 'Write', 'Voice', 'Draw', 'Ready'], 'and its word under them');
    // the last a flag, not Play: a play arrow there was a button to press, to a fresh marker (16 Dec 2026)
    assert.match(/<li data-step="ready">(<svg[^>]*>.*?<\/svg>)/.exec(steps)[1], /viewBox="0 0 10 10"/);
    // the voice's picture is a speaker, its cone and two waves, not the microphone the box under it speaks with
    const speaker = /<li data-step="voice">(<svg[^>]*>.*?<\/svg>)/.exec(steps)[1];
    assert.match(speaker, /viewBox="0 0 10 10"/);
    assert.notEqual(speaker, /<li data-step="read"[^>]*>(<svg[^>]*>.*?<\/svg>)/.exec(steps)[1]);
    assert.ok(!notesHtml(true).includes(speaker), 'and not the box\'s microphone either');
    // the page of a reel being made has them, inside the row of its buttons; a made reel's page has none
    const waiting = playerHtml(null, { waiting: { state: 'writing', who: null } }), made = playerHtml('volcano');
    assert.match(waiting, /<button class="reel-sound"[^>]*>[\s\S]*?<\/button>\n {4}<ol class="reel-steps" aria-label="Making it"><li data-step="read" aria-current="step">/);
    assert.doesNotMatch(made, /reel-steps/);
    assert.match(playerHtml(null, { waiting: { state: 'recording', who: null } }), /<li data-step="voice" aria-current="step"><svg class="ico"[^>]*>.*?<\/svg><svg class="ico ico-done"[^>]*>.*?<\/svg><span>Voice<\/span><\/li>/, 'the step it is at when the page is drawn');
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.reel-keys \{ position: relative; \}\n\.reel-steps \{ display: none; \}\n\.reel\.is-waiting:not\(\.is-sorry\) \.reel-keys > button \{ visibility: hidden; \}\n\.reel\.is-waiting:not\(\.is-sorry\) \.reel-steps \{ --join: 1\.25rem; --clear: 0\.3125rem; --ico: 1\.375rem; position: absolute; inset: 0; display: flex;[^}]*gap: var\(--join\); padding: inherit;/, 'in the room of the buttons, inside their padding, at every size');
    // each its picture over its word, on one line through them all, and a tick in place of the picture once done: pictures
    // alone, or with only the word of the step it was at, were a row of keys to fresh markers, the speaker a volume key and
    // the Play at the end a button to press (2 of 5 on a 390 phone), and short dashes between them a row of tabs (16 Dec 2026)
    assert.match(css, /\n\.reel-steps li \{ position: relative; isolation: isolate; display: flex; flex-direction: column; align-items: center;[^}]*font-size: 1rem;[^}]*opacity: 0\.7; \}\n/);
    // done in teal, and the line teal up to the step it is at, as a track fills: done and to come, both a paler cream, were
    // "almost the same grey" to two fresh markers (16 Dec 2026)
    assert.match(css, /\n\.reel-steps li\[data-done\] \{ opacity: 1; color: var\(--teal\); \}\n\.reel-steps li\[aria-current\]::before \{ background: var\(--teal\); \}\n\.reel-steps li\[aria-current\]::after \{ opacity: 0\.7; \}\n\.reel-steps li\[aria-current\] \{ opacity: 1; font-weight: 700; \}/);
    // where colours are forced, the line, drawn as a background, is kept, and the pictures, which keep their own colours
    // there, lose their navy
    const forced = css.slice(css.indexOf('@media (forced-colors: active) {'));
    assert.match(forced, /\n {2}\.reel-steps li::before, \.reel-steps li::after, \.reel-steps li\[aria-current\]::before \{ forced-color-adjust: none; background: CanvasText; \}\n {2}\.reel-steps \.ico \{ background: Canvas; box-shadow: 0 0 0 var\(--clear\) Canvas; \}/);
    // each step draws the line from its picture half way to the next on either side, under its picture, which keeps the
    // panel's navy round it
    assert.match(css, /\n\.reel-steps li::before, \.reel-steps li::after \{ content: ''; position: absolute; z-index: -1; top: calc\(var\(--ico\) \/ 2 - var\(--u\) \/ 2\); height: var\(--u\); background: currentColor; \}\n\.reel-steps li::before \{ left: calc\(var\(--join\) \/ -2\); right: 50%; \}\n\.reel-steps li::after \{ left: 50%; right: calc\(var\(--join\) \/ -2\); \}\n\.reel-steps li:first-child::before, \.reel-steps li:last-child::after \{ content: none; \}\n\.reel-steps \.ico \{ width: calc\(var\(--ico\) \* 10 \/ 11\); height: var\(--ico\);[^}]*background: var\(--navy\); box-shadow: 0 0 0 var\(--clear\) var\(--navy\); \}/);
    // bigger and further apart where the player is wide (a computer): at a phone's size there it was "small and squeezed",
    // and an eye skipped over it (16 Dec 2026)
    assert.match(css, /\n@container reel \(min-width: 34rem\) \{\n {2}\.reel\.is-waiting:not\(\.is-sorry\) \.reel-steps \{ --join: 2\.5rem; --ico: 1\.75rem; \}\n {2}\.reel-steps li \{ gap: 0\.125rem; font-size: 1\.25rem; \}\n\}/);
    assert.match(css, /\n\.reel-steps li:not\(\[data-done\]\) \.ico-done, \.reel-steps li\[data-done\] \.ico:not\(\.ico-done\) \{ display: none; \}/);
    // lit up in turn in the row's own cream, brightest where it is at, never in gold, which in that row is the button to press
    // (Play, Again): two of three visitors took a gold Record and its microphone, over the box's own, for one (15 Dec 2026)
    assert.doesNotMatch(css.match(/\n\.reel-steps[^\n]*/g).join(''), /var\(--gold\)/);
    // the words kept as long as they can be: closer together from edge to edge in smaller words (snug), closer and smaller
    // still (smaller), then only the step it is at with its word, the rest said to a screen reader (crowded), and last no
    // word at all (bare)
    assert.match(css, /\n\.reel\.is-waiting:not\(\.is-sorry\) \.reel-steps\.snug \{ --join: 0\.75rem; padding-inline: 0; \}\n\.reel\.is-waiting:not\(\.is-sorry\) \.reel-steps\.smaller \{ --join: 0\.5rem; \}\n\.reel-steps\.smaller li \{ font-size: 0\.8125rem; \}/);
    // with no words between them, room for the line, and as tall as the one with its word, so the pictures and the line stay
    // level: the one with its word stood higher, and its line with it
    assert.match(css, /\n\.reel\.is-waiting:not\(\.is-sorry\) \.reel-steps\.crowded \{ --join: 1rem; \}[^\n]*\n\.reel-steps\.crowded:not\(\.bare\) li:not\(\[aria-current\]\) \{ padding-bottom: calc\(1\.2em \+ 0\.25rem\); \}/);
    assert.match(css, /\n\.reel-steps\.crowded li:not\(\[aria-current\]\) > span, \.reel-steps\.bare span \{ position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset\(50%\); white-space: nowrap; \}/);
    const fitting = (needs) => {
      const row = { classes: new Set(), get scrollWidth() { return needs - (this.classes.has('snug') ? 50 : 0) - (this.classes.has('smaller') ? 30 : 0) - (this.classes.has('crowded') ? 60 : 0) - (this.classes.has('bare') ? 40 : 0); }, clientWidth: 250, classList: { add(c) { row.classes.add(c); }, remove(...c) { c.forEach((one) => row.classes.delete(one)); } } };
      const keys = { children: [], querySelector: (at) => (at === ':scope > .reel-steps' ? row : null), classList: { add() {}, remove() {} } };
      ReelPlayer.prototype.pairKeys.call({ keys });
      return [...row.classes];
    };
    assert.deepEqual(fitting(240), [], 'all of it, where it fits');
    assert.deepEqual(fitting(300), ['snug'], 'closer together on a phone');
    assert.deepEqual(fitting(330), ['snug', 'smaller'], 'then closer and smaller');
    assert.deepEqual(fitting(380), ['snug', 'smaller', 'crowded'], 'then the word of the step it is at alone');
    assert.deepEqual(fitting(430), ['snug', 'smaller', 'crowded', 'bare'], 'and last no word');
    const row = { classes: new Set(['snug', 'smaller', 'crowded', 'bare']), scrollWidth: 200, clientWidth: 250, classList: { add(c) { row.classes.add(c); }, remove(...c) { c.forEach((one) => row.classes.delete(one)); } } };
    ReelPlayer.prototype.pairKeys.call({ keys: { children: [], querySelector: () => row, classList: { add() {}, remove() {} } } });
    assert.deepEqual([...row.classes], [], 'and back with its words where they fit again');
    assert.match(readFileSync(root('site/js/watch.js'), 'utf8'), /player\.pairKeys\(\); {3}\/\/ its word is wider or narrower than the last one's/, 'fitted again at each step');
    // and the buttons are still paired as they will be (pairKeys counts only the buttons)
    assert.match(readFileSync(root('site/js/player.js'), 'utf8'), /const shown = \[\.\.\.keys\.children\]\.filter\(\(button\) => button\.tagName === 'BUTTON' && button\.offsetWidth\);/);
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(watch, /stepTo\(stepOf\(play\)\);/, 'each time the service says how it is getting on');
  });

  it('draws the pictures on the easel one at a time, and into the strip in the order they come', () => {
    const easel = new Easel();
    assert.deepEqual(easel.at(0, 0), { placed: 0, i: null, k: 0, fly: 0 }, 'nothing to draw yet');
    assert.deepEqual(easel.at(1, 1), { placed: 0, i: 0, k: 0, fly: 0 }, 'the first, as soon as it comes');
    assert.deepEqual(easel.at(1, 1 + DRAW_S / 2), { placed: 0, i: 0, k: 0.5, fly: 0 }, 'half drawn');
    assert.equal(easel.at(1, 1 + DRAW_S + HOLD_S + FLY_S / 2).fly, 0.5, 'then on its way to the strip');
    assert.deepEqual(easel.at(1, 1 + DRAW_S + HOLD_S + FLY_S), { placed: 1, i: null, k: 0, fly: 0 }, 'in the strip');
    // many at once (a page opened late), twice as fast, and every one in turn
    const late = new Easel(), every = (DRAW_S + HOLD_S + FLY_S) / 2;
    assert.deepEqual(late.at(4, 0), { placed: 0, i: 0, k: 0, fly: 0 });
    assert.deepEqual(late.at(4, every * 3 + 0.01).placed, 3);
    assert.deepEqual(new Easel().at(4, 0, { still: true }), { placed: 4, i: null, k: 0, fly: 0 }, 'held still, all at once');
    assert.equal(late.at(2, 100).placed, 2, 'fewer than before (a reel written again): no more than there are');
  });

  it('writes what was asked across the sky, as big as it goes in whole, until there is a scene to draw', () => {
    const px = createKit(fakeContext()), [, , w, h] = SKY_ROOM;
    const sizes = ['mitosis', 'Why do volcanoes erupt?', 'my landlord wants to keep my deposit because of a stain on the carpet', 'x'.repeat(200), 'why '.repeat(60).trim(), 'なぜ空は青いのですか'.repeat(9)].map((words) => {
      const { size, lines } = skyWords(px, words);
      assert.ok(lines.length * (size - 1) <= h, `${words.slice(0, 20)}: no taller than its room`);
      for (const line of lines) assert.ok(px.textW(line, size) <= w, `${line}: no wider`);
      return size;
    });
    assert.deepEqual(sizes.slice(0, 3), [40, 32, 20], 'the longer, the smaller');
    assert.match(skyWords(px, 'why '.repeat(90)).lines.at(-1), /why\u2026$/, 'longer than there is room for ends at a word');
    // as even as the lines go: one word was left on a line of its own
    const { lines } = skyWords(px, 'Why has my gas bill gone up?');
    assert.ok(lines.length === 1 || lines.at(-1).split(' ').length > 1, lines.join(' / '));
    // the light goes along the words, one at a time, and leaves them lit
    const colours = (t, still = false) => { const g = fakeContext(); paintMaking(createKit(g), { t, words: 'Why is it blue?', easel: new Easel(), still }); return Object.fromEntries(g.texts.filter(({ c }) => c !== '#141b2d').map(({ str, c }) => [str, c])); };
    assert.deepEqual(colours(0), { Why: '#ffcc4d', is: '#8ea3c4', it: '#8ea3c4', 'blue?': '#8ea3c4' });
    assert.deepEqual(colours(0.3), { Why: '#fdf6e3', is: '#ffcc4d', it: '#8ea3c4', 'blue?': '#8ea3c4' });
    for (const lit of [colours(60), colours(0, true)]) assert.deepEqual([...new Set(Object.values(lit))], ['#fdf6e3'], 'all of them, read or held still');
    const arabic = fakeContext();
    paintMaking(createKit(arabic), { t: 0.3, words: 'لماذا السماء زرقاء؟', easel: new Easel() });
    assert.ok(arabic.texts.some(({ str }) => str.includes(' ')), 'words read from right to left are drawn a line at a time, in their own order');
  });

  it('stands the pictures picked for it in a row with Reelie, and clears them away for the first scene', () => {
    const things = thingsOf({ things: ['house', 'spoon-rest', 'zorblax', 'sun'], drawings: { 'spoon-rest': { rows: ['kk', 'kk'] } } });
    assert.equal(things.length, 3, "the player's own, and those it is given a drawing of");
    assert.deepEqual(thingsOf({ things: null }), []);
    assert.deepEqual(thingsOf(null), []);
    const many = rowOf(Array.from({ length: 30 }, () => things[0]));
    assert.ok(many.row.length > 1 && many.row.length < 30 && many.wide <= 306, 'only as many as there is room for');
    const low = (g) => g.rects.filter((r) => r.y + r.h > STRIP.y).length, draw = (easel, t, more = {}) => { const g = fakeContext(); paintMaking(createKit(g), { t, words: 'Why?', things, easel, ...more }); return g; };
    const easel = new Easel(), bare = draw(easel, 1, { things: [] }), first = draw(easel, 2), later = draw(easel, 6);
    assert.ok(later.rects.length > first.rects.length && draw(easel, 2.7).rects.length > first.rects.length, 'one after another');
    assert.equal(low(later) - low(bare), 0, 'on the strip, never over it');
    assert.equal(draw(new Easel(), 0, { still: true }).rects.length, later.rects.length, 'held still, they stand there at once');
    // the first scene: the words and the pictures go, as the big screen comes down
    const change = draw(easel, 7, { draws: draws.slice(0, 1), written: 1 }), after = draw(easel, 8, { draws: draws.slice(0, 1), written: 1 });
    assert.ok(change.texts.some(({ str }) => str === 'Why?'));
    assert.ok(!after.texts.some(({ str }) => str === 'Why?'));
    assert.ok(after.rects.some((r) => r.x === SCREEN[0] && r.y === SCREEN[1] && r.w === SCREEN[2] && r.h === SCREEN[3]), 'and the first scene is drawn there');
  });

  it('draws each scene on the big screen, the strip with a frame for each written, and the one being recorded framed in gold', () => {
    const draw = (opts) => { const g = fakeContext(); paintMaking(createKit(g), opts); return g; };
    const writing = draw({ t: 1, step: 1, draws: draws.slice(0, 2), written: 3, easel: new Easel() });
    const strip = framesOf(5);
    assert.equal(strip.length, 5, 'room for five scenes from the first, so the strip does not grow at every one');
    assert.ok(writing.rects.some((r) => r.x === strip[2][0] && r.y === strip[2][1] && r.w === strip[2][2] && r.c === '#3b4a66'), 'a scene written but not yet drawn: its frame, blank');
    assert.ok(writing.rects.some((r) => r.x === strip[3][0] && r.y === strip[3][1] && r.c === '#1c2740'), 'one to come, darker');
    assert.ok(writing.clips.length > 0, 'a picture drawn into the paper, only as far as the pencil has gone');
    const gold = (g, [x, y, w]) => g.rects.some((r) => r.c === '#ffcc4d' && r.x === x - 2 && r.y === y - 2 && r.w === w + 4);
    const recording = draw({ t: 0, step: 2, draws, written: draws.length, recorded: 2, easel: new Easel(), still: true });
    const frames = framesOf(draws.length);
    assert.ok(gold(recording, frames[2]), 'the scene Peter is recording');
    assert.ok(!gold(recording, frames[1]) && !gold(recording, frames[3]), 'and no other');
    assert.equal(framesOf(9).at(-1)[0] + framesOf(9).at(-1)[2] <= 320 - 12, true, 'nine fit across');
    // a scene that will not draw (a thing the player has no picture of, and no drawing given) is its plain card
    const [card] = drawersOf({ scenes: [{ title: 'Odd', caption: 'x', picture: { type: 'stage', place: 'kitchen', things: [{ id: 'z', is: 'zorblax', spot: 'left' }] } }] });
    const g = fakeContext();
    card(2, createKit(g));
    assert.ok(g.texts.some((t) => t.str === 'ODD'), 'its name on it');
  });

  it('plays by itself once it can, when it was asked for and the browser lets it make a sound', () => {
    const watch = readFileSync(root('site/js/watch.js'), 'utf8'), notes = readFileSync(root('site/js/notes.js'), 'utf8');
    // Make it, on the home page or beside a reel, asks for it as it goes to its page, as Simpler and Shorter do
    assert.match(notes, /try \{ askToPlay\(sessionStorage, answer\.id\); \} catch \{[^}]*\}[^\n]*\n(?:[^\n]*\n){1,4}? {6}location\[offWall \? 'replace' : 'assign'\]\(answer\.watch\);/);
    assert.match(watch, /try \{ askToPlay\(sessionStorage, answer\.id\); \} catch \{[^}]*\}[^\n]*\n {8}location\.assign\(answer\.watch\);/);
    // where the press on the page before does not carry over (Safari), a press on this one while it is made lets it, only for a reel asked for
    assert.match(watch, /const woken = \(\) => \{\n {4}if \(!waiting \|\| !pressed \|\| may\) return;\n {4}player\.unlock\(\);\n {4}may = true;\n {2}\};/);
    const begin = /const begin = \(play, coming\) => \{([\s\S]*?)\n {2}\};/.exec(watch)[1];
    assert.match(begin, /if \(player\.pressed\) player\.playPressed\(\);[^\n]*\n {4}else if \(itself\) come\(\);/, 'not in a tab nobody is looking at');
    assert.match(begin, /else if \(pressed && !waited\) mayPlay\.then\(\(yes\) => \{ if \(yes\) come\(\); \}\);/, 'a poster pressed in Your reels, as before');
  });
});

describe('the full screen key over a reel\'s picture', () => {
  it('is solid night, so the picture does not show through it in half tones no picture has', () => {
    // round 112: a little see-through, a card's cream corner showed as a grey band in it, and the stars as faint squares
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.reel-full \{ [^}]*background: var\(--night\);/);
    assert.match(css, /\n {2}\.reel:not\(\.is-full\) \.reel-full:disabled \{ opacity: 1; background: var\(--night\); \}/, 'and so beside the bar, off, while a reel is made');
    assert.doesNotMatch(css, /\.reel-full[^{]*\{[^}]*background: rgba/, 'nowhere a little see-through');
  });
});

describe('the full screen key at the end of a small player\'s bar', () => {
  it('has the bar\'s lines over and under it, bright even while it is off', () => {
    // drawn outside it, as over a picture, its lines stood 4 pixels over and under the bar's, and while a reel was made
    // the whole key was dimmed, lines and all, so the bar's line went grey along it (round 86, Sam)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const small = css.slice(css.indexOf('@container reel (max-width: 31rem) {'));
    assert.match(small, /^@container reel \(max-width: 31rem\) \{[^@]*\n {2}\.reel:not\(\.is-full\) \.reel-full \{ box-shadow: inset 0 var\(--u\) 0 0 var\(--frame\), inset 0 calc\(var\(--u\) \* -1\) 0 0 var\(--frame\), calc\(var\(--u\) \* -1\) 0 0 0 var\(--frame\), var\(--u\) 0 0 0 var\(--frame\); \}/);
    assert.match(small, /^@container reel \(max-width: 31rem\) \{[^@]*\n {2}\.reel:not\(\.is-full\) \.reel-full:disabled \{ opacity: 1; [^}]*\}\n {2}\.reel:not\(\.is-full\) \.reel-full:disabled \.ico \{ opacity: 0\.4; \}/, 'off, only its picture is dimmed');
    assert.match(small, /\.reel-seek \{ height: calc\(2\.75rem - 2 \* var\(--u\)\); margin-right: 2\.75rem; \}/, 'the bar as tall as the key, its lines inside it');
  });
});

describe('no choice of how much is drawn', () => {
  it('is offered nowhere: every reel is drawn the one way', () => {
    // Drawing: Low, Medium, High, under the box beside a reel, had all five visitors of a usability test stop on it, four
    // asking whether the most cost money (12 Dec 2026); with the bank and the blind test, it was taken away (16 Dec 2026)
    for (const box of [notesHtml(false, { shown: true }), notesHtml(true, { shown: true })]) assert.doesNotMatch(box, /mynotes-draw|radiogroup/);
    assert.doesNotMatch(sitePage('reel', 'https://reels.example', { values: { reelid: 'abc', reelstate: 'ready', reeltitle: 'Tea', here: 'on', mic: 'off' } }), /mynotes-draw|>Drawing<|>Pictures</);
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.doesNotMatch(css, /mynotes-draw|data-draw\]|data-draw=|--box-on|--box-set/);
    assert.doesNotMatch(readFileSync(root('service/server.mjs'), 'utf8'), /draws: |effortOf/);
    // a reel made again from its page asks for nothing but how
    assert.match(readFileSync(root('site/js/watch.js'), 'utf8'), /asked = JSON\.stringify\(\{ again: id, how: button\.dataset\.remake \}\);\n[^\n]*body: asked, signal \}\), \{ check, asked, still: [^\n]*, wanted: /);
  });
});

describe('what the box says', () => {
  it('is said under the box beside the player, which is straight under its name, so the line and Make it stay where they were', () => {
    // with the box at the panel's foot, said under the button it took its room from above: the line and the button just
    // pressed went up 108 pixels with "Pixel Reel cannot watch a video" at 1280 x 800 (round 85, Priya), so it stood over
    // the box. The box is now straight under its name (usability test, 12 Dec 2026: the panel's top was an empty room), so
    // the panel grows downwards beside the player as under it, and what it says is under the box, moving nothing pressed
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.doesNotMatch(css, /\.mynotes-title \{ margin-bottom: auto; \}/, 'the box under its name, the spare room at the foot');
    assert.doesNotMatch(css, /\.mynotes-says \{ order:/, 'said where it is in the page, under the box');
    assert.match(css, /\n {2}\.watch-pair > \.mynotes \{ contain: size;/, 'where the panel is as tall as the player (the same width)');
    // alone at the top of the home page, with nothing beside it, it is said under the box, over the things to try
    assert.match(css, /\n\.mynotes\[data-first\] > \* \{ order: 0; \}\n/);
    // under the player (a phone) it is still said under the box: the panel grows downwards there, and the words are read in that order
    // (with an emergency first, urgent.js, and Ask more about between them, where it is offered: it belongs to the box)
    assert.match(notesHtml(true), /<button class="btn btn-gold mynotes-make"[^>]*>Watch the answer<\/button>\s*<\/div>\s*<input id="mynotes-files"[^>]*>\s*<\/form>\s*<div class="urgent"[^>]*><\/div>\s*(?:<label class="mynotes-more"[^\n]*<\/label>\s*)?<p class="mynotes-says" id="mynotes-says" role="status"><\/p>/);
  });

  it('has its button at the end of the box\'s row of keys, small, with room for its edge and lip inside the frame', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.mynotes-keys \{ display: flex; flex-wrap: wrap; align-items: center;/);
    assert.match(css, /\n\.mynotes \.mynotes-make \{ width: auto; min-height: 2\.75rem; padding: 0\.4rem 1\.1rem; margin: calc\(var\(--u\) \* 2\) calc\(var\(--u\) \* 2\) calc\(var\(--u\) \* 3\) auto;/);
    assert.match(css, /\n\.mynotes \.mynotes-make:focus-visible \{ outline-offset: calc\(var\(--u\) \/ 2\); \}/, 'its ring inside the frame');
  });

  it('keeps its keys 12 pixels apart both ways on a phone, 4 of dark between their frames', () => {
    // each key's frame stands 4 pixels out from it: 8 across on a phone stood their cream sides back to back, a bar twice
    // as thick as the frame, with 4 of dark between the rows (round P9 on a phone)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.reel-keys \{ display: flex; flex-wrap: wrap; gap: calc\(var\(--u\) \* 3\);/);
    assert.match(css, /\n\.reel-keys button, \.reel-turn > button \{[^}]*box-shadow: 0 calc\(var\(--u\) \* -1\) 0 0 var\(--frame\), 0 var\(--u\) 0 0 var\(--frame\), calc\(var\(--u\) \* -1\) 0 0 0 var\(--frame\), var\(--u\) 0 0 0 var\(--frame\); \}/);
    const phone = /\n@media \(max-width: 40rem\) \{\n([\s\S]*?)\n\}/.exec(css)[1];
    assert.match(phone, /\n {2}\.reel-keys \{ padding: var\(--u\) calc\(0\.9rem \+ var\(--u\)\) calc\(0\.9rem \+ var\(--u\)\); \}/);
    assert.doesNotMatch(phone, /\.reel-keys(\.paired)? \{[^}]*gap/, 'no gap of its own');
    // the room comes from inside each key, so all four still share one row at 360
    assert.match(phone, /\n {2}\.reel-keys button \{ padding: 0\.3rem 0\.25rem;/);
  });
});

describe('the keys under a reel on Your reels', () => {
  it('start at the card\'s edge as it is seen, where the heading and Make another reel start', () => {
    // the card's frame is drawn outside its own edge, 8 pixels of cream and dark line, and its keys started at its own
    // edge, inside that frame: Rename stood 8 pixels in from the heading, the card and the button under them (round 80, Lee)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.mine-keys, \.mine-sure, \.mine-rename \{ [^}]*margin: calc\(var\(--u\) \* 3\) 0 clamp\(1\.5rem, 3vw, 2\.5rem\); \}/, 'no margin to the sides: the cell the card and its keys share starts at its frame');
    assert.match(css, /\n\.poster \{ [^}]*width: calc\(100% - var\(--u\) \* 4\); margin: calc\(var\(--u\) \* 2\);/, 'where the card is 8 pixels in, for its frame');
  });

  it('stand clear of the card\'s shadow, so the keyboard\'s ring round them stands clear of its frame', () => {
    // round 112, Priya: 14 pixels under the card, inside its shadow (16), the ring round the box for a new name, 8 pixels
    // out, lay on the frame's dark line, 8 pixels under the card; and so did Rename's and Delete's
    const css = readFileSync(root('site/css/site.css'), 'utf8'), px = (u) => 4 * u;
    const [, under] = css.match(/\n\.mine-keys, \.mine-sure, \.mine-rename \{ [^}]*margin: calc\(var\(--u\) \* (\d+)\) 0 /);
    const [, around] = css.match(/\n\.poster \{ [^}]*margin: calc\(var\(--u\) \* (\d+)\);/);
    const [, cast] = css.match(/\n\.poster \{[^}]*box-shadow: [^;]*, calc\(var\(--u\) \* \d+\) calc\(var\(--u\) \* (\d+)\) 0 0 var\(--cast\)/);
    assert.match(css, /\n:focus-visible \{ outline: var\(--u\) solid var\(--focus\); outline-offset: var\(--u\); \}/, 'a ring 8 pixels out');
    const keys = px(Number(around) + Number(under)), frame = px(2), shadow = px(Number(cast));
    assert.ok(keys >= shadow + 4, `the keys ${keys} pixels under the card, 4 clear of its shadow (${shadow})`);
    assert.ok(keys - 8 >= frame + 4, 'and the ring round them 4 pixels clear of its frame');
    assert.match(css, /\n\.mine-sure, \.mine-rename \{ align-items: baseline; \}/, 'Save and Cancel, Yes and No, their words on one line');
  });

  it('go three across on a phone on its side, each name on the first screen', () => {
    // round P5 on a phone: two across at 844 x 390, a picture took the rest of the first screen and every name was under it
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const side = /@media \(orientation: landscape\) and \(max-height: 500px\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.match(side, /\n {2}\.yours \{ padding-top: 1\.25rem; \}\n {2}\.posters\.mine-list \{ grid-template-columns: repeat\(auto-fill, minmax\(min\(100%, 13rem\), 1fr\)\); \}/);
    assert.ok(css.indexOf(side) > css.indexOf('\n.posters.mine-list {'), 'after the rule for every screen, so it is the one taken');
  });
});

describe('a question\'s + and -', () => {
  it('are the same width, and in the middle of their box', () => {
    // the open one's was a hyphen, a stub two thirds as wide as the +, and both sat 3.5 pixels low in their 36 pixel box,
    // 15 over them and 8 under (round 80, Lee)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.faq details\[open\] summary::after \{ content: '\\2212'; content: '\\2212' \/ ''; background: var\(--teal\); \}/, 'the pixel letters\' own minus, as wide as their +');
    assert.match(css, /\n\.faq summary::after \{ content: '\+'; content: '\+' \/ ''; flex: none; width: 2\.25rem; height: 2\.25rem; padding-bottom: 0\.2em; display: grid; place-items: center; font: 2\.25rem\/0\.5 var\(--pixel\);/, 'lifted 0.1em, on a line short enough to be lifted');
  });
});

describe('a part of the page a link leads to', () => {
  it('starts right under the bar, with no strip of the part before it showing', () => {
    // the room kept over anything brought into sight (6rem) is more than the bar: 20 pixels of the part before showed
    // under it at 1536 x 730, and 38 on a phone (round 80, Lee)
    const css = readFileSync(root('site/css/site.css'), 'utf8'), boot = readFileSync(root('site/js/boot.js'), 'utf8');
    assert.match(css, /\nhtml \{[^}]*scroll-padding-top: 6rem;/, 'the room over anything else brought into sight is as it was');
    assert.match(css, /\nsection\[id\] \{ scroll-margin-top: calc\(var\(--bar, 6rem - var\(--u\)\) \+ var\(--u\) - 6rem\); \}/, 'the bar and its shadow, as boot.js measures it, or as before without it');
    assert.match(css, /\n {2}\.top \{ position: static; \}\n {2}html \{ scroll-padding-top: 1rem; \}\n {2}section\[id\] \{ scroll-margin-top: 0; \}/, 'where the bar goes up with the page (a phone on its side), none');
    const fit = /const fit = \(\) => \{([\s\S]*?)\n {2}\};/.exec(boot)?.[1] ?? '';
    assert.match(fit, /const head = bar\.parentElement;/);
    assert.match(fit, /head\.style\.height = '';\n(?: *\/\/.*\n)* *root\.style\.setProperty\('--bar', `\$\{head\.getBoundingClientRect\(\)\.height\}px`\);$/, 'measured each time the bar is fitted, once it is let go of, before the page is drawn, to the part of a pixel');
  });

  it('stays there while a page opened at it settles, unless whoever opened it moves', () => {
    // a page opened at Questions on a 320 phone ended 31 pixels too low: the home page's player over it woke after the
    // browser had taken it there, and kept a line more for its names (round 80, Lee)
    const menu = readFileSync(root('site/js/menu.js'), 'utf8'), main = readFileSync(root('site/js/main.js'), 'utf8');
    const hold = /\nexport function holdPart\(page = document\) \{([\s\S]*?)\n\}/.exec(menu)?.[1] ?? '';
    assert.match(hold, /if \(!part \|\| \(how && how !== 'navigate'\)\) return;/, 'not on a page opened again or gone back to, where the browser puts back where they were');
    assert.match(hold, /new ResizeObserver\(\(\) => part\.scrollIntoView\(\{ block: 'start', behavior: 'instant' \}\)\)/);
    assert.match(hold, /for \(const type of \['wheel', 'touchstart', 'pointerdown', 'keydown'\]\) addEventListener\(type, stop, \{ once: true, passive: true \}\);/, 'let go as soon as they move');
    assert.match(hold, /addEventListener\('load', \(\) => setTimeout\(stop, 2000\), \{ once: true \}\);/, 'and once the page has settled');
    assert.match(main, /\nwake\(startMakeKey\);\nwake\(holdPart\);\n/);
  });
});

describe('the buttons under a reel on a phone', () => {
  it('end where the frame round the reel does, not 8 pixels past it', () => {
    // the frame stands 12 pixels in at its right on a phone (for its shadow) and 8 at its left; a button a row wide less the usual
    // 8 pixels stood out past it at the right (round 65, Dev). Under the player only: elsewhere a button a row wide has no frame over it
    const css = readFileSync(root('site/css/site.css'), 'utf8'), phone = /\n@media \(max-width: 40rem\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.match(css, /\n\.watch \.reel \{ margin: calc\(var\(--u\) \* 2\) calc\(var\(--u\) \* 4\) calc\(var\(--u\) \* 4\) calc\(var\(--u\) \* 2\); \}/, 'on a computer, 8 pixels in at the left, 16 at the right');
    assert.match(phone, /\n {2}\.btn \{ width: calc\(100% - var\(--u\) \* 2\);/, 'a button a row wide elsewhere');
    assert.match(phone, /\n {2}\.make-elsewhere \.btn \{ width: calc\(100% - var\(--u\) \* 3\); \}/, 'and in the box\'s place, as wide as its frame would be');
    // under a reel's own, wherever the row is no wider than a phone's: held on its side, a phone's row is 32rem, and its
    // buttons went one under the other, each as wide as its words (round P1 on a phone, Sam, 844 x 390)
    // There the frame keeps the room it keeps at its right, a computer's 16 pixels wherever the window is wider than a phone's
    // though the row is not: a window snapped to half a laptop's screen, a phone on its side, an example's page at 1280 x 800.
    // The buttons kept a phone's 12 there, and stood 4 pixels out past the frame (round 131, Lee, at 768 x 730).
    assert.match(css, /\n\.watch-foot \{ container-type: inline-size; --frame-room: calc\(var\(--u\) \* 4\); \}[^\n]*\n@container \(width < 40rem\) \{ \.watch-foot \.btn \{ width: calc\(100% - var\(--frame-room\)\); \} \}\n/);
    assert.match(phone, /\n {2}\.watch \.reel \{ margin: calc\(var\(--u\) \* 2\) calc\(var\(--u\) \* 3\) calc\(var\(--u\) \* 3\) calc\(var\(--u\) \* 2\); \}\n {2}\.watch-foot \{ --frame-room: calc\(var\(--u\) \* 3\); \}\n/, 'a phone\'s 12, as its frame keeps');
  });

  it('end where the box at the top of the home page does, and the reel under it', () => {
    // a frame on a phone stands 12 pixels in at its right, for a shadow of 12, where a reel's page lines up its buttons
    // (round 86, Sam): the box at the top kept a computer's 16 and stood 4 pixels in from the reel under it
    const css = readFileSync(root('site/css/site.css'), 'utf8'), phone = /\n@media \(max-width: 40rem\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.match(phone, /\n {2}\.reel \{ margin: calc\(var\(--u\) \* 2\) calc\(var\(--u\) \* 3\) calc\(var\(--u\) \* 3\) calc\(var\(--u\) \* 2\);/, 'the home page\'s player, 12 pixels in at its right, as a reel page\'s');
    assert.match(phone, /\n {2}\.hero \.mynotes \{ margin: calc\(var\(--u\) \* 2\) calc\(var\(--u\) \* 3\) calc\(var\(--u\) \* 3\) calc\(var\(--u\) \* 2\);\n {4}box-shadow: [^}]*calc\(var\(--u\) \* 3\) calc\(var\(--u\) \* 3\) 0 0 rgba\(3, 6, 12, 0\.55\); \}/, 'and the box over it');
  });

  it('end with the column as the home page\'s player does: the frame keeps a phone\'s room for its shadow, alone or with My notes', () => {
    // with a computer's room on a phone, the frame and the buttons under it stood 8 pixels short of the cream section's (round 75, Jo)
    const css = readFileSync(root('site/css/site.css'), 'utf8'), phone = /\n@media \(max-width: 40rem\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
    const room = 'margin: calc\\(var\\(--u\\) \\* 2\\) calc\\(var\\(--u\\) \\* 3\\) calc\\(var\\(--u\\) \\* 3\\) calc\\(var\\(--u\\) \\* 2\\);';
    const shadow = 'calc\\(var\\(--u\\) \\* 3\\) calc\\(var\\(--u\\) \\* 3\\) 0 0 rgba\\(3, 6, 12, 0\\.55\\)';
    // the player's own shadow is its --cast, the night one but on paper (round 90)
    assert.match(phone, new RegExp(`\\n {2}\\.reel \\{ ${room}\\n {4}box-shadow: [^}]*${shadow.replace('rgba\\(3, 6, 12, 0\\.55\\)', 'var\\(--cast\\)')}; \\}`), 'the home page\'s');
    assert.match(phone, new RegExp(`\\n {2}\\.watch \\.reel \\{ ${room} \\}`), 'a reel\'s own, alone');
    assert.match(phone, new RegExp(`\\n {2}\\.watch-pair:has\\(> \\.mynotes:not\\(\\[hidden\\]\\)\\) \\{ ${room}\\n {4}box-shadow: [^}]*${shadow}; \\}`), 'and with My notes');
  });
});

describe('the keyboard on a reel', () => {
  it('goes on to the Play key under the picture as the big Play or the end\'s Watch it again goes, not to the top of the page', () => {
    const was = globalThis.document, box = (...inside) => ({ contains(x) { return x === this || inside.includes(x); } });
    const words = {}, again = {}, big = box(words), end = box(again), elsewhere = {};
    const press = (at, bigStays, endStays, ending = end) => {
      let moved = null;
      globalThis.document = { activeElement: at };
      try { ReelPlayer.prototype.keepKeys.call({ big, end: ending, playKey: { focus: (how) => { moved = how; } } }, bigStays, endStays); } finally { globalThis.document = was; }
      return moved;
    };
    assert.deepEqual(press(big, false, false), { preventScroll: true }, 'the big Play, as the reel starts: without moving the page');
    assert.deepEqual(press(words, false, false), { preventScroll: true }, 'whatever in it holds the keyboard');
    assert.deepEqual(press(again, false, false), { preventScroll: true }, 'the end\'s Watch it again');
    assert.equal(press(big, true, false), null, 'the big Play staying, the keyboard stays on it');
    assert.equal(press(again, false, true), null, 'and on the end, while it stays');
    assert.equal(press(elsewhere, false, false), null, 'the keyboard anywhere else is left where it is');
    assert.equal(press(elsewhere, false, false, null), null, 'a page with no end of its own');
    // the two at the end of the site's own reels stand where the keys do (takeTurn): from a key to Again as they come, as the key under
    // them can no longer be seen, and back to Play as they go
    const key = {}, own = {}, turn = { ...box(own), querySelector: (what) => (what === '[data-again]' ? { focus: () => { went = 'again'; } } : null) };
    let went = null;
    const swap = (at, ended) => {
      went = null;
      globalThis.document = { activeElement: at };
      const keys = box(key), play = { parentElement: keys, focus: () => { went = 'play'; } };
      try { ReelPlayer.prototype.keepKeys.call({ big, end: null, turn, playKey: play }, false, ended); } finally { globalThis.document = was; }
      return went;
    };
    assert.equal(swap(key, true), 'again');
    assert.equal(swap(own, false), 'play');
    assert.equal(swap(own, true), null, 'and stays on one of them while they are there');
    assert.equal(swap(elsewhere, true), null);
    const player = readFileSync(root('site/js/player.js'), 'utf8');
    assert.match(player, /this\.root\.classList\.toggle\('end-shown', [^\n]*\n {4}this\.keepKeys\(big, state\.ended\);\n {4}this\.big\.hidden = !big;/, 'before either goes, and once the keys, or what stands for them, can be moved to');
  });
});

describe('the bar under a reel\'s picture', () => {
  it('has the keyboard\'s ring 4 pixels clear over and under it, as every key has, cut where it ends so the frame closes it', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n:focus-visible \{ outline: var\(--u\) solid var\(--focus\); outline-offset: var\(--u\); \}/);
    assert.doesNotMatch(css, /\.reel-seek:focus-visible \{[^}]*outline-offset/, 'not close against its cream lines, where it showed as no more than a thicker line');
    assert.match(css, /\n\.reel-seek:focus-visible \{ clip-path: inset\(calc\(var\(--u\) \* -2\) 0\); \}/);
  });

  it('has its playhead over the marks where scenes start, which Back and Next leave it on, in both players', () => {
    // The marks come after the gold, so they were drawn over its playhead: the white cut in two (round 129).
    const css = readFileSync(root('site/css/site.css'), 'utf8'), one = readFileSync(root('src/pixelreel.css'), 'utf8');
    assert.match(css, /\n\.reel-seek \{[^}]*overflow: hidden; isolation: isolate; \}/, 'over them only, not over what is round the bar');
    assert.match(css, /\n\.reel-seek-fill::after, \.reel-seek-made::after \{ content: ''; position: absolute; z-index: 1;/);
    assert.match(css, /\n\.reel-seek \.tick \{ position: absolute;(?![^}]*z-index)[^}]*\}/, 'the marks themselves on no layer of their own');
    assert.match(one, /\n\.seek \{[^}]*touch-action: pan-y; isolation: isolate; \}/);
    assert.match(one, /\n\.seek-fill::after \{ content: ''; position: absolute; z-index: 1;/);
    assert.match(one, /\n\.seek \.tick \{ position: absolute;(?![^}]*z-index)[^}]*\}/);
  });
});

describe('the link to skip to the main part', () => {
  it('has the bar\'s ring, as it shows over the bar: ink on the morning\'s sky, and white on the night, where the paper\'s blue barely showed', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.top \{ --focus: var\(--ink\);/);
    assert.match(css, /\nhtml\[data-paper="night"\] \.top \{ --focus: #ffffff;/);
    assert.match(css, /\n\.skip \{ --focus: var\(--ink\); position: absolute;/, 'ink, which Dark paper makes near white');
    assert.match(css, /\nhtml\[data-paper="night"\] \{[^}]* --ink: #f4f1dc;/);
    assert.match(css, /\n\.skip:focus \{ top: 1rem;/, 'over the bar');
  });
});

describe('a finger\'s press', () => {
  const css = ['site', 'letter', 'bank'].map((name) => readFileSync(root(`site/css/${name}.css`), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, names, says]) => ({ names: names.split(',').map((name) => name.trim()), says }));
  const drawn = ['.scene', '.reel canvas', '.munch-press', '.munch-watch', '.daft-screen'];

  it('never shades the page grey: only a link or a key, whose own look does not say it was pressed', () => {
    // Reelie is painted on the page, so a phone shaded the whole band it stands in, at every press of it (24 Dec 2026)
    const said = (name) => rules.filter(({ names, says }) => names.includes(name) && says.includes('tap-highlight')).map(({ says }) => says.match(/-webkit-tap-highlight-color: (\w+)/)[1]);
    assert.deepEqual(said('html'), ['transparent'], 'the page, so whatever is painted on it');
    for (const name of ['a', 'button', 'summary', 'label', 'input', 'select', 'textarea']) assert.deepEqual(said(name), ['initial'], `${name}: the phone's own shading, unless its class says otherwise`);
    for (const name of drawn) assert.deepEqual(said(name), ['transparent'], name);
    const off = rules.filter(({ says }) => says.includes('tap-highlight-color: transparent')).flatMap(({ names }) => names).filter((name) => name !== 'html' && !drawn.includes(name));
    assert.ok(off.length >= 3);
    for (const name of off) assert.ok(rules.some(({ names }) => names.some((one) => one === `${name}:active` || one === `${name}:is(:active`)), `${name} is never shaded, so it has a look of its own as it is pressed`);
  });

  it('does not pick up a drawing, or the words near Reelie, as if to copy them', () => {
    for (const name of drawn) assert.ok(rules.some(({ names, says }) => names.includes(name) && /-webkit-touch-callout: none; -webkit-user-select: none; user-select: none;/.test(says)), name);
    assert.match(css, /@media \(pointer: coarse\) \{ \.on-reelie, \.on-reelie \* \{ -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; \} \}/);
    const scenery = readFileSync(root('site/js/scenery.js'), 'utf8');
    assert.match(scenery, /addEventListener\('pointermove', over, \{ passive: true \}\);/);
    assert.match(scenery, /addEventListener\('pointerdown', \(e\) => \{[^\n]*\n {4}over\(e\);/, 'a finger comes down with no move before it');
    // on a phone, Safari makes no click of a finger on what is only painted: Reelie slept on through it (24 Dec 2026)
    assert.doesNotMatch(scenery, /addEventListener\('click'/);
    assert.match(scenery, /addEventListener\('pointerup', \(e\) => \{\n {4}const scene = down && Math\.hypot\(e\.clientX - down\.x, e\.clientY - down\.y\) < TAP \? down\.scene : null;/);
    assert.match(scenery, /addEventListener\('mousedown', \(e\) => \{ if \(e\.detail > 1 && !calm\(\) && onReelie\(e\)\) e\.preventDefault\(\); \}\);/);
  });
});

describe('high contrast (colours forced by the system)', () => {
  const css = readFileSync(root('site/css/site.css'), 'utf8');
  const block = css.split('\n@media (forced-colors: active) {\n')[1]?.split('\n}\n')[0] ?? '';
  it('marks where each scene starts on a reel\'s bar, on the black and the highlight, so the empty bar is not a box to type in', () => {
    assert.match(block, /\n {2}\.reel-seek \.tick \{ forced-color-adjust: none; background: linear-gradient\(90deg, Canvas 50%, CanvasText 50%\); opacity: 1; \}/);
  });
  it('keeps the words that say what Pixel Reel is, and the box says Ask anything alone', () => {
    // a mark's own black stayed there and its gold went: on a dark theme the line said "turns anything wordy into      , read to you" (24 Dec 2026)
    assert.match(block, /\n {2}:root:root :is\(\.hero-lead, \.mynotes-get\) > mark \{[^}]*color: MarkText; background: Mark; \}/);
    // and what the line is for came back over it, as its colour is not ours to take away: "Ask anything.letter, a link"
    assert.match(css, /\n {2}& \.mynotes-box::placeholder \{ color: transparent; opacity: 0; \}/);
    assert.match(css, /\.mynotes-box\.is-long\)::placeholder \{ color: var\(--box-soft\); opacity: 1; \}/);
  });
  it('keeps the black pen\'s mark on its key, and the tails of a heading\'s letters clear of the line under them', () => {
    assert.match(css, /\n\.pen-mark \{ --line: linear-gradient\(currentColor, currentColor\);/, 'drawn as a background, which the system puts out: there was a gap before Black out more');
    assert.match(block, /\n {2}\.pen-mark \{ forced-color-adjust: none; color: ButtonText; \}/);
    // the system puts words on a plate as tall as the font, 1.25 of its size: at 1.04 the second line's covered the foot of the first ("In goes a letter.", /how)
    assert.match(block, /\n {2}:root:root :is\(h1, h2, #hero-title, #plans-title, \.floor-answer, \.drop-over-title, \.asked-one span, \.asked-line, \.strip-yours span\) \{ line-height: 1\.25; \}/);
  });
  it('keeps the reel\'s mark on the buttons that make or play a reel, in the buttons\' words\' colour', () => {
    assert.match(css, /\n\.btn-reel::before \{[^}]*background: currentColor;/, 'a background, which the system puts out');
    assert.match(block, /\n {2}\.btn-reel::before \{ forced-color-adjust: none; background: ButtonText; \}/);
    for (const page of ['home.html', 'claude.html']) assert.doesNotMatch(readFileSync(root(`site/pages/${page}`), 'utf8'), /<a [^>]*class="[^"]*btn-reel/, 'each a button, in ButtonText');
  });
  it('draws nothing behind the words a reel\'s Send keeps room for', () => {
    assert.match(block, /\n {2}\.watch-sent\[data-room\]:empty, \.foot-says\[data-room\]::before \{ forced-color-adjust: none; \}/);
  });
  it('runs the scenes into the screen\'s own colour where the paper was, and draws them again if the setting changes', () => {
    const scenery = readFileSync(root('site/js/scenery.js'), 'utf8');
    assert.match(scenery, /\n {2}const forced = matchMedia\('\(forced-colors: active\)'\);\n {2}const paper = \(\) => \(forced\.matches \? 'Canvas' : getComputedStyle\(document\.documentElement\)\.getPropertyValue\('--paper'\)/);
    assert.match(scenery, /\n {2}onComfortChange\(again\);\n {2}forced\.addEventListener\('change', again\);/);
    const landscape = readFileSync(root('site/js/landscape.js'), 'utf8');
    assert.match(landscape, /\n {4}ground\(px, front, paper, h\);/, 'the hero\'s nearest hill');
  });
});

describe('a phone held on its side', () => {
  it('is a screen wider than it is tall, too short for a reel with its words under it, and with no mouse', () => {
    assert.equal(onItsSide({ width: 844, height: 390 }), true, 'a phone on its side');
    assert.equal(onItsSide({ width: 667, height: 375 }), true, 'a small one');
    assert.equal(onItsSide({ width: 390, height: 844 }), false, 'a phone held upright');
    assert.equal(onItsSide({ width: 1024, height: 768 }), false, 'a tablet has room');
    assert.equal(onItsSide({ width: 1280, height: 720 }), false, 'so has a computer');
    assert.equal(onItsSide({ width: 900, height: 400, mouse: true }), false, 'a small window on a computer is not a phone');
  });

  it('fills the screen with a reel in the press that plays it: the big Play button, and a reel opened over the page', () => {
    const player = readFileSync(root('site/js/player.js'), 'utf8'), theatre = readFileSync(root('site/js/theatre.js'), 'utf8');
    assert.match(player, /this\.big\.onclick = \(\) => \{ this\.start\(\); this\.fillOnItsSide\(\); \};/);
    assert.match(player, /fillOnItsSide\(\) \{\s*if \(!this\.fullKey \|\| this\.root\.classList\.contains\('is-full'\) \|\| !onItsSide\(/, 'only where it can fill the screen, and has not already');
    assert.match(theatre, /dialog\.showModal\(\);[\s\S]*?player\.fillOnItsSide\(\);[^\n]*\n\s*play\(run, 0\);/, 'before the reel is fetched, while the press still counts');
    assert.match(theatre, /player\.leaveFull\(\); {3}\/\/ closed while it filled the screen/, 'and closing it gives the page back');
  });

  it('keeps a player in the page no taller than the screen there, so its picture and its Play button can be seen', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const side = /@media \(orientation: landscape\) and \(max-height: 500px\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.match(side, /\n {2}\.first-reel \.reel \{ width: min\(100%, calc\(\(100svh - 2\.5rem\) \* 16 \/ 9\)\); margin-inline: auto; \}/);
    assert.match(side, /\n {2}\.top \{ position: static; \}/, 'and the bar across the top goes up with the page, not stuck over a fifth of the screen');
  });

  it('has a reel\'s own page open with its whole picture, and Play, on the first screen under the bar', () => {
    // round P7 on a phone, Maureen: as wide as the page let it, the picture ran 98 pixels under the screen's foot at the
    // biggest letters at 844 x 390, and cut Play in half; 41 at Bigger, and 15 at the usual letters at 740 x 360
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const side = /@media \(orientation: landscape\) and \(max-height: 500px\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.match(side, /\n {2}\.watch \.watch-in \{ width: min\(100% - 2 \* var\(--gutter\), \(100svh - 6rem - 1lh - 2 \* var\(--u\)\) \* 16 \/ 9 \+ 6 \* var\(--u\)\); \}/,
      'the bar, the room over the picture, the line saying what a reel is and its frame above it, and a rem under it, in the letters chosen');
    // round P8 on a phone, Jo: that line took two lines or three at bigger settings, and pushed Play under the screen's foot
    const bigger = 'html:is\\(\\[data-size="2"\\], \\[data-size="3"\\], \\[data-space="2"\\], \\[data-space="3"\\], \\[data-font="opendyslexic"\\]\\) ';
    assert.match(side, new RegExp(`\\n {2}${bigger}\\.watch-what \\{ position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset\\(50%\\); white-space: nowrap; \\}`), 'there it is left to a screen reader');
    assert.match(side, new RegExp(`\\n {2}${bigger}\\.watch:has\\(\\.watch-what\\) \\{ padding-top: 1\\.25rem; \\}`), 'with the room over the player it had');
    assert.match(side, new RegExp(`\\n {2}${bigger}\\.watch \\.watch-in \\{ width: min\\(100% - 2 \\* var\\(--gutter\\), \\(100svh - 6\\.75rem - 2 \\* var\\(--u\\)\\) \\* 16 \\/ 9 \\+ 6 \\* var\\(--u\\)\\); \\}`), 'and the picture it had');
    assert.ok(css.indexOf(side) > css.indexOf('\n.watch-in { --room'), 'after the rule for every screen, so it is the one taken');
    // and Play a phone's, as held upright: a computer's stood on the picture's foot at the biggest letters, giving way to
    // the smaller one a player under 19rem has
    assert.match(side, /\n {2}:where\(\.watch\) \.reel-big \{ font-size: 1\.375rem; --big-h: 3\.5rem; padding: 0\.5rem 1\.25rem 0\.5rem 1\.1rem; \}/);
    assert.match(css, /\n {2}\.reel-big \{ font-size: 1\.375rem; --big-h: 3\.5rem; padding: 0\.5rem 1\.25rem 0\.5rem 1\.1rem; \}/, 'the same as a phone\'s held upright');
    assert.match(side, /\n {2}:where\(\.watch\) \.reel-big \.ico \{ width: 1\.05rem; height: 1\.2rem; \}/);
    assert.match(css, /\n {2}\.reel-screen \.reel-big \{ gap: 0\.6rem; --big-h: 2\.75rem;/, 'which stays the stronger rule');
  });
});

describe('the foot of every page', () => {
  it('has its links three across where there is room, so that none is left over, on the home screen too', () => {
    const links = [.../<nav class="foot-nav"[^>]*>([\s\S]*?)<\/nav>/.exec(html.home)[1].matchAll(/<a href="([^"]+)"( data-(?:not-)?in-app| data-not-app)?>([^<]+)<\/a>/g)];
    for (const [shown, hidden] of [['data-not-app', 'data-in-app'], ['data-in-app', 'data-not-app']]) {
      const seen = links.filter(([, , only]) => only?.trim() !== hidden);
      assert.equal(seen.length % 3, 0, `${seen.length} links where ${shown} is shown: a number that makes whole rows of three`);
    }
    // round P22 on a phone: opened from the home screen, the foot offered Add to your phone, which leads to "You have it"
    assert.deepEqual(links.filter(([, , only]) => only).map(([, href, only, words]) => [href, only.trim(), words]), [['/app', 'data-not-app', 'Add to your phone'], ['/how#questions', 'data-in-app', 'Questions']]);
    for (const way of ['/#make', '/how', '/#examples', '/yours']) assert.ok(links.some(([, href]) => href === way), `${way}: what the bar has, or had, is here`);
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\n\.foot-nav \{ display: grid; grid-template-columns: repeat\(auto-fill, minmax\(max\(13rem, \(100% - 3rem\) \/ 3 - 1px\), 1fr\)\);/, 'never four');
    // "How it works and questions" stood on two lines on a laptop at 1280, in three columns of one width (25 Dec 2026)
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\n@media \(min-width: 37\.5rem\) \{\n {2}html:not\(\[data-size="2"\], \[data-size="3"\], \[data-space="2"\], \[data-space="3"\], \[data-font="opendyslexic"\]\) \.foot-nav \{ grid-template-columns: repeat\(3, auto\); justify-content: space-between; \}\n\}/, 'each as wide as its longest name');
  });
});

describe('the narrowest phones', () => {
  it('have smaller words in a reel\'s scenes, so that none is cut in two', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const narrow = css.slice(css.indexOf('@media (max-width: 23.5rem) {'));
    assert.match(narrow, /\n {2}\.storyboard \.step p:not\(\.step-n\) \{ font-size: 1\.0625rem; \}/);
    assert.match(narrow, /\n {2}\.step > :not\(\.shot\):not\(\.step-n\) \{ margin-inline: 1rem; \}/);
  });

  it('have Easier reading\'s choices in letters a touch smaller, so the chosen OpenDyslexic fits its panel at the biggest, widest letters', () => {
    // at 320 wide, OpenDyslexic, biggest and most spaced, it was 16 pixels wider than the panel, which scrolled sideways
    const narrow = readFileSync(root('site/css/site.css'), 'utf8').split('@media (max-width: 23.5rem) {')[1];
    assert.match(narrow, /\n {2}\.pick span \{ padding-inline: 0\.75rem; font-size: 1rem; \}/);
  });
});

describe('a reel over the page', () => {
  it('has Close beside its name while the name has room, and above it when it has not', () => {
    for (const name of pages) assert.match(html[name], /<div class="theatre-head">\s*<div class="theatre-words">\s*<p class="theatre-kicker" id="theatre-kicker">[^<]+<\/p>\s*<h2 id="theatre-title">[^<]+<\/h2>\s*<\/div>\s*<button class="btn btn-paper btn-small theatre-close" type="button" data-close>Close<\/button>\s*<\/div>/, name);
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.theatre-head \{ display: flex; flex-wrap: wrap-reverse;/, 'wrapping upwards, so that Close is the one on top');
    assert.match(css, /\n\.theatre-words \{ flex: 1 1 12ch;/);
  });

  it('is measured by the layout checker, with Easier reading and the account\'s menu', () => {
    const fit = readFileSync(root('scripts/site-fit.js'), 'utf8');
    assert.match(fit, /for \(const panel of document\.querySelectorAll\('dialog\[id\]'\)\) \{/);
    assert.match(fit, /panel\.showModal\(\);\s*if \(panel\.scrollWidth > panel\.clientWidth\)/);
    for (const id of ['comfort', 'theatre']) assert.match(html.home, new RegExp(`<dialog class="[a-z]+" id="${id}"`), `${id} is one of them`);
    assert.match(fit, /getElementById\('person-menu'\)/, 'which is no panel, but hangs under the bar');
  });
});

describe('the design log', () => {
  const log = readFileSync(root('docs/site/README.md'), 'utf8');

  it('numbers its versions one after another, none twice', () => {
    // three of us add to its end, and a rebase can leave two entries under one number without any conflict
    const numbers = [...log.matchAll(/^### Version (\d+)$/gm)].map((found) => Number(found[1]));
    assert.ok(numbers.length > 50);
    assert.deepEqual(numbers, numbers.map((_, i) => i + 1));
  });

  it('shows only pictures that are there', () => {
    for (const [, picture] of log.matchAll(/\]\((log\/[^)]+)\)/g)) assert.ok(existsSync(root(`docs/site/${picture}`)), picture);
  });
});

describe('the box', () => {
  it('is one box, as a chat\'s is: what was given with it, the line, and under them a paperclip, a microphone and Make it, the same beside every reel', () => {
    const panel = (page) => /<aside class="mynotes"[\s\S]*?<\/aside>/.exec(page)[0];
    // its name says what it is for: making a first reel on the home page, asking more beside a reel
    // (beside a reel, for whoever made it and for whoever was sent it: site.css shows the one for who is looking)
    for (const [name, page, most, called, hint] of [['the home page', html.home, 60000, 'Make a reel', 'A question, a letter, a link'], ['a reel\'s page', html.reel, 600, 'Ask more about it Make your own', 'A question about it']]) {
      const first = page === html.home;
      // the home page's things to try, there only while nothing of the visitor's own is in it, the remakes beside a reel, and the promises under the box, are their own tests
      const box = panel(page).replace(/\n {2}<div class="mynotes-(?:try|again)" id="(?:mynotes-try|watch-again)"[^>]*>[\s\S]*?\n {2}<\/div>/, '').replace(/\n {2}<ul class="promises[^"]*"[^>]*>[\s\S]*?\n {2}<\/ul>/, ''), form = /<form class="mynotes-add" id="mynotes-add" autocomplete="off">([\s\S]*?)<\/form>/.exec(box)[1];
      // in the order they are seen: what was given with it, the line, then the paperclip, the microphone and the one button
      assert.deepEqual([...form.matchAll(/<(?:ul|button|textarea|input)[^>]* id="([a-z-]+)"/g)].map(([, id]) => id), ['mynotes-list', 'mynotes-box', 'mynotes-file', 'mynotes-mic', 'mynotes-make', 'mynotes-files'], name);
      assert.match(form, new RegExp(`<textarea class="mynotes-box" id="mynotes-box" rows="1" autocomplete="off" maxlength="${most}" enterkeyhint="send" aria-labelledby="${first ? 'mynotes-say' : 'mynotes-title'}" placeholder="${hint}"${first ? ' aria-describedby="mynotes-hint"' : ''}></textarea>`), name);
      // each key is a small picture with no word on it, named for a screen reader and for a mouse held over it
      // (by its title alone: an aria-label of the same words as well made Chrome describe it by its name, said twice)
      const keys = [...form.matchAll(/<button class="mynotes-key mynotes-[a-z]+" id="mynotes-([a-z]+)" title="([^"]+)" type="(button|submit)"([^>]*)><svg class="ico(?: by-mouse)?"[^>]*aria-hidden="true"[^>]*><path d="[^"]+"\/><\/svg>(?:<svg class="ico by-finger"[^>]*aria-hidden="true"[^>]*><path d="[^"]+"\/><\/svg>)?<\/button>/g)];
      assert.deepEqual(keys.map(([, id, title, type, more]) => [id, title, type, more.trim()]), [
        ['file', 'Add a photo or a document', 'button', ''],
        ['mic', 'Speak', 'button', 'aria-pressed="false"']   // there from the start where the microphone can hear (site.css, boot.js)
      ], name);
      assert.equal((box.match(/<button/g) ?? []).length, 3, `${name}: two small keys and one button with words`);
      assert.match(form, /<\/svg><\/button>\s*<button class="btn btn-gold mynotes-make" id="mynotes-make" type="submit" disabled>(?:Make it|Watch the answer)<\/button>\s*<\/div>/, name);
      // beside a reel no words of instruction: its name, and the one button (what the line is for is its placeholder, which goes as it is written in).
      // On the home page the big words are the line itself, with what may go in it under them (24 Dec 2026)
      // (and on the home page Ask more about, out of sight but for a few minutes after a reel made there)
      assert.equal(box.replace(/<template[\s\S]*?<\/template>/g, '').replace(/<label class="mynotes-more"[\s\S]*?<\/label>/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), first
        ? 'Make a reel Ask anything. Type it, paste a link, or attach a photo or file. Watch the answer Pixel Reel turns anything wordy into a short cartoon , read to you in a warm voice.' : `${called} Make it`, name);
      // the pictures the script puts in it: a PDF's, a link's, and the X
      assert.match(box, /<template id="mynotes-paper"><svg class="px"[\s\S]*?<\/svg><\/template>\s*<template id="mynotes-link"><svg class="px"[\s\S]*?<\/svg><\/template>\s*<template id="mynotes-cross"><svg class="ico"[^>]*><path d="[^"]+"\/><\/svg><\/template>/, name);
    }
    assert.match(panel(html.home), /^<aside class="mynotes" id="mynotes" aria-labelledby="mynotes-title" data-first hidden>/);
    assert.match(panel(html.reel), /^<aside class="mynotes" id="mynotes" aria-labelledby="mynotes-title" hidden>/);
    // where the service writes reels itself the script always wakes it: sent showing, it holds its room, so the page's foot does not jump down
    assert.match(sitePage('home', 'https://reels.example', { values: { here: 'on' } }), /<aside class="mynotes" id="mynotes" aria-labelledby="mynotes-title" data-first>/);
    assert.match(sitePage('reel', 'https://reels.example', { ...forReel, values: { ...forReel.values, here: 'on' } }), /<aside class="mynotes" id="mynotes" aria-labelledby="mynotes-title">/);
    // one frame round all of it, not a stack of blocks ("too blocky"); what was given with it out of the way while there is none
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.mynotes-add \{ display: flex; flex-direction: column;[^}]*\n {2}box-shadow: 0 calc\(var\(--u\) \* -1\) 0 0 var\(--box-line\),/);
    assert.match(css, /\n\.mynotes-list:empty \{ display: none; \}/, 'so a screen reader is not told of an empty list');
  });

  it('says Free, No sign-up and Delete any time in one line straight under the box, on the home page and to whoever was sent a reel', () => {
    // the wary looked for them at the moment of making, and found them three to six screens down the home page, or not at
    // all beside a reel they were sent (usability test, 12 Dec 2026: Sam, Jo and Maureen)
    const promises = (page) => [.../<ul class="(promises[^"]*)" aria-label="Good to know"[^>]*>([\s\S]*?)<\/ul>/g.exec(page) ?? []];
    for (const [name, page, kind] of [['the home page', html.home, 'promises'], ['a reel\'s page', html.reel, 'promises mynotes-own']]) {
      const [, called, items] = promises(page);
      assert.equal(called, kind, `${name}: on a reel's page, for whoever was sent it only (site.css hides .mynotes-own from whoever made it)`);
      // labels, each with its picture, two to one as the box's pictures are; no sentence of instruction
      assert.deepEqual([...items.matchAll(/<li(?: class="promise-new")?><svg class="px"[^>]*>[\s\S]*?<\/svg><span>([^<]+)<\/span><\/li>/g)].map(([, words]) => words), ['Free', 'No sign-up', 'Delete any time'], name);
      // straight under the box: after what it says, inside the panel, before the things to try or the remakes
      assert.match(page, /<p class="mynotes-says" id="mynotes-says" role="status"><\/p>\s*(?:<p class="mynotes-get"[^>]*>[^\n]*<\/p>\s*)?<ul class="promises/, name);
    }
    assert.equal((html.home.match(/class="promises/g) ?? []).length, 1, 'said once on the home page, not again under the examples');
  });

  it('has things to try under the box on the home page, each put in the box with a press, ticked where it is, and not made', () => {
    const tries = /<div class="mynotes-try" id="mynotes-try">([\s\S]*?)\n {2}<\/div>/.exec(html.home)?.[1];
    assert.ok(tries, 'the home page has them');
    assert.match(tries, /^\s*<div class="mynotes-try-head"[^>]*>\s*<p class="mynotes-try-title" id="mynotes-try-title">Try one<\/p>\s*<button class="mynotes-key mynotes-turn" id="mynotes-turn" type="button" title="Show others"><svg class="ico" [^>]*aria-hidden="true"[^>]*><path d="[^"]+"\/><\/svg><\/button>\s*<button class="mynotes-comfort"[^>]*>(?:(?!<\/button>)[\s\S])*<\/button>\s*<\/div>\s*<button class="mynotes-try-one has-film munch-ask"[\s\S]*?<\/button>\s*<ul class="mynotes-try-list" aria-labelledby="mynotes-try-title">/, 'Try one, and beside the arrow round, named and with no words beside it');
    assert.match(tries, /<\/ul>\s*<p class="sr-only" id="mynotes-try-says" role="status"><\/p>$/, 'what it shows is said to a screen reader, out of sight');
    const ones = [...tries.matchAll(/<li><button class="mynotes-try-one(?: has-film)?" type="button" data-try-note="[^"]+"(?: data-x="\d" data-y="\d")?>(?:<span class="film"><img [^>]+><\/span>)?([^<]+)<\/button><\/li>/g)].map(([, words]) => words);
    assert.deepEqual([ones.slice(0, TRY_ONE.length), [...ones].sort()], [TRY_ONE, [...TRY_ONE, ...TRY_MORE].sort()], 'each is a button of its own, the words it puts in');
    assert.ok(ones.length >= 90, `ninety or more, so the arrow round keeps bringing up others: ${ones.length}`);
    assert.equal(new Set(ones.map((words) => keyOf(words))).size, ones.length, 'no two the same question');
    assert.equal(TRY_ONE.length, 4, 'the four a computer shows first');
    // every ready reel was watched on 23 Dec 2026, and twenty-four had pictures against their own answers: penguins on ice in
    // sunshine, a chameleon that never changes colour. They are offered to nobody, and kept ready for whoever asks (saved.test.js)
    assert.equal(TRY_KEPT.length, 24);
    for (const words of TRY_KEPT) assert.equal(ones.some((one) => keyOf(one) === keyOf(words)), false, `not offered: ${words}`);
    for (const words of ones) {
      assert.ok(words.length <= 45 && /^[A-Z].*\?$/.test(words), `a short question: ${words}`);
      assert.ok(timeless(words), `as true next year: ${words}`);
      assert.equal(/^(?:my|our)\b|\b(?:my|our|me|I)\b/.test(words), false, `nobody's own: ${words}`);
    }
    // four are shown (two on a phone): the others wait for someone who has made one already (boot.js puts those last)
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\n\.mynotes-try-list > li:nth-child\(n \+ 5\) \{ visibility: hidden; \}\n[\s\S]*@media \(max-width: 61\.99rem\) \{ \.mynotes-try-list > li:nth-child\(n \+ 3\) \{ visibility: hidden; \} \}/, 'out of sight in the places they come up in, so a press of the arrow moves nothing under them');
    // after the box, and what it says, where they are seen, so the keyboard and a screen reader come to them in that order;
    // and only on the home page: beside a reel, the box is about that reel
    assert.ok(html.home.indexOf('id="mynotes-add"') < html.home.indexOf('id="mynotes-says"') && html.home.indexOf('id="mynotes-says"') < html.home.indexOf('id="mynotes-try"'));
    assert.doesNotMatch(html.reel, /mynotes-try|data-try-note/);
    // one press puts its words in the box, and plays its reel where that is ready (strangers I1, 23 Dec 2026); one
    // that is not makes nothing: Make it does (26 Nov 2026)
    const notes = readFileSync(root('site/js/notes.js'), 'utf8');
    const press = /\n {2}for \(const one of tries\) \{[\s\S]*?\n {2}\}/.exec(notes)?.[0] ?? '';
    assert.match(press, /if \(busy \|\| trying\.hidden\) return;/, 'never from a list given way to something of the visitor\'s own');
    assert.match(press, /const again = picked\(\) === one;\s*if \(again\) \{\s*\(\{ link, words: box\.value, clipped \} = aside \?\? \{ link: null, words: '', clipped: null \}\);\s*aside = null;\s*\} else \{\s*putAside\(\);\s*link = null;\s*clipped = null;\s*box\.value = tidyNote\(asks\(one\), \{ first \}\);/, 'another press puts that one in instead, the same one again takes it out, and puts back what it was picked over (offered in place of a reel that cannot be made)');
    assert.match(press, /if \(again\) return;(\s*\/\/[^\n]*)*\s*make\.focus\(\{ preventScroll: true \}\);\s*make\.scrollIntoView\(\{ block: 'nearest' \}\);/, 'and the button that makes it is brought into sight, no further (put in the middle, it took the page up 320 pixels)');
    assert.match(press, /const ready = await readyNow\(\);\s*if \(busy \|\| picked\(\) !== one \|\| !ready\.includes\(asks\(one\)\)\) return;[^\n]*\n\s*pressedBy = 'tried';\s*make\.click\(\);\s*pressedBy = 'button';/, 'pressed for them only where its reel is ready');
    assert.equal(press.match(/makeFrom|make\.click/g).length, 1, 'and nowhere else');
    // the arrow round shows the next ones, takes a ticked one out of the box as it goes out of sight, and asks the service nothing (12 Dec 2026)
    const turned = /\n {2}if \(turn\) hears\(turn, \(\) => \{[\s\S]*?\n {2}\}\);/.exec(notes)?.[0] ?? '';
    assert.match(turned, /if \(busy \|\| trying\.hidden\) return;\s*if \(picked\(\)\) \{\s*\(\{ link, words: box\.value, clipped \} = aside \?\? \{ link: null, words: '', clipped: null \}\);\s*aside = null;/);
    assert.match(turned, /list\.append\(\.\.\.othersFirst\(items, shown\(\)\)\);\s*\}\s*if \(turnSays\) turnSays\.textContent = /);
    assert.match(turned, /if \(!calm\(\)\) \{\s*turn\.querySelector\('\.ico path'\)\?\.animate\?\.\([^\n]*\s*shown\(\)\.forEach\([^\n]*--box-fresh[^\n]*\s*[^\n]*\s*\}\n/, 'it goes round once and the new ones come up lit, unless the page is to be still');
    // a list that could scroll had a sideways scrollbar come and go, a black bar, as the arrow's corners went past its edge (17 Dec 2026)
    for (const [rule] of readFileSync(root('site/css/site.css'), 'utf8').matchAll(/\.mynotes-try(?:-list)? \{[^}]*\}/g)) assert.doesNotMatch(rule, /overflow/);
    assert.doesNotMatch(turned, /makeFrom|make\.click|fetch|count\(|step/);
    assert.match(notes, /\n {6}if \(turn\) turn\.disabled = busy;/);
    // the one pressed stays where it was, ticked, while its words are all there is in the box
    assert.match(notes, /const picked = \(\) => \(!link && !clipped \? tries\.find\(\(one\) => box\.value\.trim\(\) && asks\(one\) === box\.value\.trim\(\) && inSight\(one\)\) \?\? null : null\);/, 'only one this screen shows');
    assert.match(notes, /const inSight = \(one\) => one\.getClientRects\(\)\.length > 0 && getComputedStyle\(one\)\.visibility !== 'hidden';/);
    assert.match(notes, /const ticked = picked\(\);(\s*\/\/[^\n]*)*\s*trying\.hidden = offering \? noneReady : !ticked && \(words \|\| Boolean\(link\) \|\| Boolean\(clipped\)\);\s*for \(const one of tries\) \{\s*one\.disabled = busy;\s*one\.setAttribute\('aria-pressed', String\(one === ticked\)\);/, 'and they go once something of the visitor\'s own is in it, unless they are offered in its place (where none is kept for the visitor, they go then too: offerOnly)');
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    // an arrow up into the box, never a +, which read as "add to basket" (usability test, 12 Dec): drawn, so it has no words for a screen reader
    assert.match(css, /\.mynotes-try-one::before \{ content: ''; flex: none; align-self: stretch; min-inline-size: 2\.75rem; background: var\(--box-mark\);\s*--cut: url\("data:image\/svg\+xml,[^"]+viewBox='0 0 8 9'[^"]+"\) center \/ calc\(var\(--u\) \* 4\) calc\(var\(--u\) \* 4\.5\) no-repeat; -webkit-mask: var\(--cut\); mask: var\(--cut\); \}/);
    assert.doesNotMatch(css, /\.mynotes-try-one::before \{ content: '\+'/);
    assert.match(css, /@media \(forced-colors: active\) \{[\s\S]*?\n {2}\.mynotes-try \.mynotes-try-one::before \{ forced-color-adjust: none; background: ButtonText; \}/, 'and in high contrast it is still there');
    assert.match(css, /\n\.mynotes-try \{ container-type: inline-size; \}\n@container \(max-width: 16\.5rem\) \{\n {2}\.mynotes-try-one \{ gap: 0\.6rem; padding: var\(--u\) calc\(var\(--u\) \* 3\); \}\n {2}\.mynotes-try-one::before \{ min-inline-size: calc\(var\(--u\) \* 5\); \}\n\}/);
    // on a phone the room inside the panel's edges does not grow with the letters (round P12 on a phone, Maureen)
    assert.match(css, /\n@media \(max-width: 30rem\) \{ \.mynotes \{ padding-inline: calc\(var\(--u\) \* 3\); \} \}/);
    assert.match(css, /\n\.mynotes-try-one\[aria-pressed='true'\] \{ box-shadow: inset 0 0 0 calc\(var\(--u\) \/ 2\) var\(--box-mark\); \}/);
    assert.match(css, /\n\.mynotes-try-one\[aria-pressed='true'\]::before \{\s*--cut: url\("data:image\/svg\+xml,[^"]+"\) center \/ calc\(var\(--u\) \* 5\) calc\(var\(--u\) \* 3\.5\) no-repeat; -webkit-mask: var\(--cut\); mask: var\(--cut\); \}/);
    // as wide as the panel, never as wide as a long word (1.5 pixels too wide, it scrolled sideways)
    assert.match(css, /\n\.mynotes-try \{[^}]*display: grid; grid-template-columns: minmax\(0, 1fr\);/);
    assert.match(css, /\n\.mynotes-try-list \{ display: grid; grid-template-columns: minmax\(0, 1fr\);/);
    assert.match(css, /\n@container \(min-width: 32rem\) \{ \.mynotes-try-list \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \} \}/, 'two by two where the box is wide enough');
    // under the big words' box they keep their room once something is in it, under all the rest, so the hills do not jump up the page
    // as somebody types (165 pixels, 24 Dec 2026); anywhere else they go with it
    assert.match(css, /\n {2}& > \.mynotes:not\(\[data-closed\]\) > \.mynotes-try\[hidden\] \{ display: grid !important; visibility: hidden; order: 4; \}/);
    assert.equal(css.match(/\.mynotes-try\[hidden\] \{[^}]*visibility/g).length, 1);
    // and the box is seen in the order it is read, what it says under it too, where beside a player it stands over it
    assert.match(css, /\n\.mynotes\[data-first\] > \* \{ order: 0; \}\n/);
    // and anything in the box that scrolls has a cream scrollbar, never the browser's grey (round 65, Lee), square and with no
    // arrows where the browser can draw it so, not a rounded pill with a triangle at each end (round 97, Priya), on a track
    // and four times as tall as wide at least, not a loose cream block beside the arrow key (round 150, Lee, a letter pasted in)
    // and so has the panel beside a player, which scrolls where it holds more than the player is tall (odd-data hunt F8)
    const bars = (part) => `.mynotes-box::-webkit-scrollbar${part}, .watch-pair > .mynotes::-webkit-scrollbar${part}`;
    for (const rule of [
      `${bars('')} { width: calc(var(--u) * 2); background: transparent; }`,
      `${bars('-track')} { margin-block: var(--u); background: var(--box-chip-line); }`,   // dusk at night, the tint's line on the morning
      `${bars('-thumb')} { min-height: calc(var(--u) * 8); background: var(--box-line); }`,   // cream at night, ink on the morning
      `${bars('-button')} { display: none; }`,
      '@supports not selector(::-webkit-scrollbar) { .mynotes-box, .watch-pair > .mynotes { scrollbar-color: var(--box-line) var(--box-chip-line); } }',
    ]) assert.ok(css.includes(`\n${rule}\n`), rule);
    // given scrollbar-color, a browser that can draw the square one draws its own instead, so it is only for one that cannot
    assert.doesNotMatch(css.replace(/@supports not selector\(::-webkit-scrollbar\) \{[^\n]*\n/g, ''), /\.mynotes-(?:try|box)[^{\n]*\{[^}]*scrollbar-color/);
    assert.match(css, /\n@media \(min-width: 62rem\) \{\n {2}\.watch-in:has\(> \.watch-pair > \.mynotes:not\(\[hidden\]\)\)/, 'which is where the panel stands beside it');
    assert.match(html.home, /<aside class="mynotes" id="mynotes" aria-labelledby="mynotes-title" data-first/);
  });

  it('shows a link given with it as one line of its site and one of its page, each cut short, with its X', () => {
    // a long link "comes out all weird"; pasted in, it broke over eight lines of letters, slashes and tracking codes
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.mynotes-note > p \{ max-width: none; padding-block: 0\.25rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; \}/);
    assert.match(css, /\n\.mynotes-link-words > span \{ overflow: hidden; text-overflow: ellipsis; white-space: nowrap; \}/);
    const notes = readFileSync(root('site/js/notes.js'), 'utf8');
    assert.match(notes, /words\.append\(el\('span', 'mynotes-link-site', site\), \.\.\.\(page \? \[el\('span', 'mynotes-link-page', page\)\] : \[\]\)\);/);
    assert.match(notes, /item\.title = link;/, 'the whole address for a mouse held over it');
    assert.match(notes, /if \(pasted\?\.words && loneLink\(pasted\.words\) && !link && !box\.value\.trim\(\)\) \{ e\.preventDefault\(\); put\(pasted\.words\); return; \}/, 'a link alone pasted into an empty box');
  });

  it('takes all it says it takes: a link, a question, writing, a PDF or a photo', () => {
    // a link, a question or some writing go in the line; a letter, as a PDF or a photo of it, in its own chooser
    assert.match(html.home, /<textarea class="mynotes-box" id="mynotes-box"[^>]*maxlength="60000"[^>]*placeholder="A question, a letter, a link"/, 'a link, a question, or a letter\'s words');
    assert.match(html.home, /<input id="mynotes-files" type="file" accept="application\/pdf,image\/\*,application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document,\.docx" multiple hidden>/, 'a PDF, a photo, or a Word document');
  });
});

describe('Easier reading', () => {
  it('is opened by Aa at the foot of every page, and by the box at the top of the home page, the part of it that tried it having gone (11 December 2026)', () => {
    for (const name of pages) {
      assert.match(html[name], /<button class="foot-key" type="button" data-open="comfort" aria-haspopup="dialog"><span class="aa" aria-hidden="true" translate="no">Aa<\/span><span>Easier reading<\/span><\/button>/, name);
      assert.doesNotMatch(html[name], /data-comfy|comfy-try/, name);
    }
    // somebody new has just met all the words of the box, and the menu that has it is only for somebody signed in (23 Dec 2026)
    assert.match(sitePage('home', 'https://reels.example', { values: { here: 'on' } }), /<button class="mynotes-comfort" type="button" data-open="comfort" aria-haspopup="dialog"><span class="aa" aria-hidden="true" translate="no">Aa<\/span><span>Easier reading<\/span><\/button>/, 'at the end of the first row under the box');
    assert.doesNotMatch(readFileSync(root('site/js/comfort.js'), 'utf8'), /data-comfy/);
    assert.doesNotMatch(readFileSync(root('site/css/site.css'), 'utf8'), /\.comfy-(try|list|say|more|words|on|glyph|rule)\b/, 'nor any rule for it');
  });

});

describe('your country', () => {
  it('is a panel on every page, opened from the foot, and from the voices, with a box to find a country by and the list under it', () => {
    for (const name of pages) {
      const panel = /<dialog class="comfort place" id="place" aria-labelledby="place-title">([\s\S]*?)<\/dialog>/.exec(html[name])?.[1];
      assert.ok(panel, name);
      assert.match(panel, /<h2 id="place-title"><span>Your country<\/span><\/h2>\s*<button class="btn btn-paper btn-small" value="close">Done<\/button>/, name);
      assert.match(panel, /<label class="place-find"><span>Find it<\/span><input type="search" name="place-find"[^>]*><\/label>\s*<ul class="place-list" aria-label="Countries"><\/ul>/, name);
      assert.match(html[name], /<button class="foot-key" type="button" data-open="place" aria-haspopup="dialog"><svg class="px"[^>]*>[\s\S]*?<\/svg><span>Your country<span data-place-name><\/span><\/span><\/button>/, name);
    }
    // who reads is somebody near there (nearer.js), so it is with the voices as well, over them
    const voices = /<dialog class="comfort voicing"[^]*?<\/dialog>/.exec(sitePage('home', 'https://reels.example', { narrators: ['imogen', 'hugh'], usual: 'imogen', values: { here: 'on' } }))[0];
    assert.match(voices, /<button class="place-key" type="button" data-open="place" aria-haspopup="dialog">/);
    assert.match(readFileSync(root('site/js/main.js'), 'utf8'), /\nwake\(startComfort\);\nwake\(startPlace\);\n/);
  });

  it('goes with every reel the site asks for, and with the page that offers one ready when none can be made', () => {
    for (const file of ['notes.js', 'watch.js']) {
      const code = readFileSync(root(`site/js/${file}`), 'utf8');
      // a file with the notes goes by sendWatched, which says how much has gone, its words by fetch (notes.js)
      const asks = code.match(/(fetch\('\/try', |send\()\{ method: 'POST'[^\n]*/g) ?? [];
      assert.ok(asks.length, file);
      // and the front door's robot check, where it is on (door.js)
      for (const ask of asks) assert.match(ask, /headers: \{ 'content-type': 'application\/json', \.\.\.placeHeaders\(\), (?:\.\.\.owned, )?\.\.\.headers \}/, file);
    }
    assert.match(readFileSync(root('site/js/watch.js'), 'utf8'), /inquire\(`\/r\/\$\{id\}\/play\.json\?seen=\$\{encodeURIComponent\(seen\)\}`, \{ cache: 'no-store', headers: \{ \.\.\.placeHeaders\(\), \.\.\.owned \} \}\)/);
  });

  it('brings the key of a reel made here with every look at it, for what only its maker is told, and none for one they were sent', () => {
    const watch = readFileSync(root('site/js/watch.js'), 'utf8'), looks = watch.match(/(?:fetch|inquire)\(`\/r\/\$\{id\}\/play\.json[^\n]*/g);
    assert.equal(looks.length, 4);
    for (const look of looks) assert.match(look, /headers: (?:owned|\{ \.\.\.placeHeaders\(\), \.\.\.owned \}) \}/);
    assert.match(watch, /\n {2}const owned = keyHeaders\(id, mine\);/, 'read as the page opens: a reel that fails comes off their list');
    // the reel before it is shown from what the service says, and from nothing else
    assert.equal(watch.match(/leadBack\(/g).length, 1);
    assert.match(watch, /\n {4}leadBack\(play\.follows\);/);
  });
});

describe('press words to hear them', () => {
  // a pretend part of a page: text, or an element with children
  const text = (data) => ({ nodeType: 3, data });
  const el = (tagName, children = [], { hidden = false, attrs = {}, classes = [] } = {}) => ({
    nodeType: 1, tagName, hidden, childNodes: children.map((child) => (typeof child === 'string' ? text(child) : child)),
    getAttribute: (name) => attrs[name] ?? null, classList: { contains: (name) => classes.includes(name) }
  });

  it('reads what can be seen, in order, and stops for breath after a heading with no full stop', () => {
    const card = el('LI', [el('SPAN', [el('SVG', ['a picture'])]), el('DIV', [el('H3', ['Reading is hard work']), el('P', ['Dyslexia, or just   tired eyes.\n Let the reel do the reading.'])])]);
    assert.equal(wordsOf(card), 'Reading is hard work. Dyslexia, or just tired eyes. Let the reel do the reading.');
    assert.equal(wordsOf(el('H1', ['Watch it. ', el('SPAN', ["Don't read it."])])), "Watch it. Don't read it.");
    assert.equal(wordsOf(el('SUMMARY', ['Does it cost anything?'])), 'Does it cost anything?', 'a question keeps its own mark');
  });

  it('leaves out what is hidden, what is only for a screen reader or only a picture, and the words on buttons', () => {
    const part = el('P', [
      'Rather not read the rest? ', el('BUTTON', ['Watch this whole page']), el('SPAN', ['unseen'], { hidden: true }), el('SPAN', ['for show'], { attrs: { 'aria-hidden': 'true' } }),
      el('SPAN', ['said to a screen reader'], { classes: ['sr-only'] }), el('LABEL', [el('INPUT'), el('SPAN', ['Choose'])]), el('A', ['Show me how'])
    ]);
    assert.equal(wordsOf(part), 'Rather not read the rest? Show me how.');
    assert.equal(wordsOf(el('P', [el('CANVAS')])), '');
  });

  // a pretend press: what was pressed, and what is round it
  const target = ({ inside = [], block = null }) => ({ closest: (selector) => (selector === NOT_READ ? (inside.length ? {} : null) : selector === READABLE ? block : null) });
  const block = (tagName, words, more = {}) => ({ ...el(tagName, [words]), matches: (selector) => selector === 'summary' && tagName === 'SUMMARY', closest: () => null, ...more });

  it('reads the nearest heading, paragraph or line round a press', () => {
    const p = block('P', 'It is free.');
    assert.deepEqual(pressed(target({ block: p })), { block: p, words: 'It is free.' });
    assert.equal(pressed(target({})), null, 'a press on nothing with words');
    assert.equal(pressed(null), null);
  });

  it('leaves alone what does something of its own when pressed, the players, and what is not for reading', () => {
    assert.equal(pressed(target({ inside: ['button'], block: block('P', 'x') })), null);
    assert.equal(pressed(target({ block: block('P', 'in a dialog', { closest: (selector) => (selector === NOT_READ ? {} : null) }) })), null, 'words inside something that is left alone');
    for (const kind of ['a', 'button', 'label', 'input', '.reel', '[aria-hidden="true"]']) assert.ok(NOT_READ.split(', ').includes(kind), kind);
    for (const kind of ['h1', 'h2', 'h3', 'p', 'li', 'summary']) assert.ok(READABLE.split(', ').includes(kind), kind);
  });

  it('reads a question and its answer when the press opens it, and has no words for the press that closes it', () => {
    const details = { ...el('DETAILS', [el('SUMMARY', ['Does it cost anything?']), el('P', ['No. It is free.'])]), open: false };
    const question = block('SUMMARY', 'Does it cost anything?', { parentElement: details });
    assert.deepEqual(pressed(target({ block: question })), { block: details, words: 'Does it cost anything? No. It is free.' });
    details.open = true;
    assert.deepEqual(pressed(target({ block: question })), { block: details, words: '' });
  });

  it('reads a question with the answer that always stands under it, where the page marks the two as one, as in How it works', () => {
    const room = el('DIV', [el('H2', ['Who sees my letter?']), el('P', ['We do not keep it.'])]);
    const asks = block('H2', 'Who sees my letter?', { matches: (selector) => selector === 'h2', closest: (selector) => (selector === '[data-read-together]' ? room : null) });
    assert.deepEqual(pressed(target({ block: asks })), { block: room, words: 'Who sees my letter? We do not keep it.' });
    const own = block('P', 'We do not keep it.', { closest: (selector) => (selector === '[data-read-together]' ? room : null) });
    assert.equal(pressed(target({ block: own })).words, 'We do not keep it.', 'and the answer by itself, where that is pressed');
    const page = readFileSync(root('site/pages/how.html'), 'utf8'), rooms = [...page.matchAll(/<div data-read-together>\n +<h2 id="[a-z]+-title">[^<]+<\/h2>\n +<p class="floor-answer">/g)];
    assert.equal(rooms.length, [...page.matchAll(/<section class="floor /g)].length, 'every room of it');
  });

  it('reads a line that opens choices, without the choices it opens', () => {
    const choice = (name) => el('LABEL', [el('INPUT'), el('SPAN', [name])]);
    const details = { ...el('DETAILS', [
      el('SUMMARY', [el('SPAN', ['Read by ', el('B', ['Peter']), ' in ', el('B', ['English'])])]),
      el('FIELDSET', [el('LEGEND', ['Read by']), choice('Peter'), choice('Anna')]),
      el('FIELDSET', [el('LEGEND', ['Read it to me in']), choice('English'), choice('Français')])
    ]), open: false };
    const line = block('SUMMARY', 'Read by Peter in English', { parentElement: details });
    assert.deepEqual(pressed(target({ block: line })), { block: details, words: 'Read by Peter in English.' });
    assert.equal(wordsOf(el('P', [el('SPAN', [el('SVG', ['a link'])]), el('SPAN', ['Paste a link here'])])), 'Paste a link here.');
  });

  it('takes a voice in the page\'s own language, or one of the same tongue, or leaves it to the device', () => {
    const voices = [{ lang: 'fr-FR' }, { lang: 'en-US' }, { lang: 'en_GB' }];
    assert.equal(voiceFor(voices, 'en-GB'), voices[2], 'some devices write en_GB');
    assert.equal(voiceFor(voices.slice(0, 2), 'en-GB'), voices[1]);
    assert.equal(voiceFor([{ lang: 'fr-FR' }], 'en-GB'), null);
  });

  // a pretend voice: it keeps what it is given to say, and `end()` has it finish the last of them
  const voice = () => {
    const speech = { said: [], cancelled: 0, getVoices: () => [{ lang: 'en-GB', name: 'Daniel' }], speak(u) { this.said.push(u); }, cancel() { this.cancelled++; } };
    class Utterance { constructor(words) { this.text = words; } }
    const changes = [], timers = [];
    const aloud = createAloud({ speech, Utterance, rate: () => 1.25, onChange: (about) => changes.push(about), timer: { set: (fn, ms) => timers.push({ fn, ms }) - 1, clear: (id) => { timers[id].cleared = true; } } });
    return { speech, aloud, changes, timers };
  };

  it('says the words a sentence at a time, in a British voice, at the pace chosen in Easier reading', () => {
    const { speech, aloud, changes } = voice();
    aloud.say('That is a pixel reel. No waffle. Just the bits that matter.', 'a paragraph');
    assert.deepEqual(speech.said.map((u) => u.text), ['That is a pixel reel.', 'No waffle.', 'Just the bits that matter.']);
    for (const u of speech.said) assert.deepEqual([u.lang, u.voice.name, u.rate], ['en-GB', 'Daniel', 0.95 * 1.25]);
    assert.deepEqual(changes, ['a paragraph']);
    assert.equal(aloud.about, 'a paragraph');
    assert.equal(aloud.sentences, 3, 'and holds on to them until they are said');
  });

  it('is over when the last sentence has been said, and not before', () => {
    const { speech, aloud, changes, timers } = voice();
    aloud.say('One. Two.', 'a line');
    assert.equal(speech.said[0].onend, undefined);
    speech.said[1].onend();
    assert.deepEqual(changes, ['a line', null]);
    assert.deepEqual([aloud.about, aloud.sentences], [null, 0]);
    assert.ok(timers[0].cleared, 'and stops waiting');
  });

  it('stops when told to, and takes no notice when the voice it stopped says it has finished', () => {
    const { speech, aloud, changes } = voice();
    aloud.say('One. Two.', 'the first');
    const old = speech.said[1];
    aloud.say('Three.', 'the second');
    assert.deepEqual(changes, ['the first', null, 'the second']);
    old.onend();
    old.onerror();
    assert.equal(aloud.about, 'the second', 'still reading the second');
    aloud.stop();
    assert.deepEqual(changes, ['the first', null, 'the second', null]);
    aloud.stop();
    assert.equal(changes.length, 4, 'stopping twice says so once');
  });

  it('gives up marking the words if a voice fails, or never says that it has finished', () => {
    const failing = voice();
    failing.aloud.say('One. Two.', 'a line');
    failing.speech.said[0].onerror();
    assert.equal(failing.aloud.about, null);
    const silent = voice();
    silent.aloud.say('One. Two.', 'a line');
    assert.ok(silent.timers[0].ms > 1000, 'it waits a good while first');
    silent.timers[0].fn();
    assert.deepEqual(silent.changes, ['a line', null]);
  });

  it('reads several things one after another, all handed over in the one press, and says which it has come to', () => {
    const { speech, aloud, changes } = voice();
    aloud.sayAll([{ words: 'Privacy', about: 'the heading' }, { words: 'It keeps little. For a short time.', about: 'a paragraph' }, { words: '  ', about: 'nothing' }, { words: 'Questions', about: 'the last' }]);
    assert.deepEqual(speech.said.map((u) => u.text), ['Privacy', 'It keeps little.', 'For a short time.', 'Questions'], 'a browser may refuse a voice that starts later than the press');
    assert.deepEqual(changes, ['the heading']);
    assert.ok(speech.said.every((u) => typeof u.onstart === 'function'), 'every sentence says when it begins');
    speech.said[2].onstart();
    assert.deepEqual(changes, ['the heading'], 'but a sentence that is not the first of its part does not change what is being read');
    speech.said[1].onstart();
    assert.deepEqual([changes.at(-1), aloud.about], ['a paragraph', 'a paragraph']);
    speech.said[3].onstart();
    assert.equal(aloud.about, 'the last');
    assert.equal(speech.said[2].onend, undefined, 'it is not over until the last of them');
    speech.said[3].onend();
    assert.deepEqual(changes, ['the heading', 'a paragraph', 'the last', null]);
  });

  it('says which sentence of what it is reading has begun, for the page to mark, and that none has at the end', () => {
    const { speech } = voice(), begun = [];
    const aloud = createAloud({ speech, Utterance: class { constructor(words) { this.text = words; } }, onSentence: (about, nth) => begun.push([about, nth]) });
    aloud.sayAll([{ words: 'One. Two.', about: 'first' }, { words: 'Three.', about: 'second' }]);
    for (const u of speech.said) u.onstart();
    assert.deepEqual(begun, [['first', 0], ['first', 1], ['second', 0]]);
    speech.said[2].onend();
    assert.deepEqual(begun.at(-1), [null, -1]);
    const late = speech.said[0];
    aloud.say('Four.', 'third');
    late.onstart();
    assert.deepEqual(begun.at(-1), [null, -1], 'a sentence of something already stopped says nothing');
  });

  /** A page of these paragraphs with a Read this page to me on it, awake, while `work` runs: its button, what the voice is given, and choose(), a choice made in Easier reading. */
  async function readingPage(paragraphs, work, { tall = 60, open = false, out = false } = {}) {
    const said = [], heard = {}, scrolls = [], moves = [], shut = new Set(), comfort = { addEventListener: (type, run) => { comfort[type] = run; } }, root = { lang: 'en-GB', dataset: { pace: 'usual' } }, awake = [];
    const key = () => { const marks = new Set(), one = { textContent: '', offsetHeight: 48, hidden: false, addEventListener: (type, run) => { one.press = run; }, focus: () => { given.document.activeElement = one; }, getBoundingClientRect: () => ({ top: 640 }), classList: { toggle(name, on) { marks[on ? 'add' : 'delete'](name); }, contains: (name) => marks.has(name) } }; return one; };
    const button = Object.assign(key(), { textContent: 'Read this page to me' }), stop = key();
    class Element { constructor(given) { Object.assign(this, given); } }
    const parts = paragraphs.map((words) => {
      const classes = new Set();
      return new Element({ ...block('P', words), offsetParent: {}, matches: (what) => what === 'details:not([open])' && shut.has(words), querySelector: () => null, offsetHeight: tall, scrollIntoView: (how) => { scrolls.push(`${words.split(' ')[0]} ${how.block}`); }, classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name), contains: (name) => classes.has(name) } });
    });
    const speech = { cancelled: 0, speaking: false, pending: false, getVoices: () => [], speak(u) { said.push(u); this.speaking = true; }, cancel() { this.cancelled++; this.speaking = false; } };
    const given = {
      window: { speechSynthesis: speech, SpeechSynthesisUtterance: class { constructor(words) { this.text = words; } } }, Element,
      document: { documentElement: root, visibilityState: 'visible', body: { appendChild: (one) => one }, createElement: () => stop, createRange: () => ({ setStart() {}, setEnd() {}, getBoundingClientRect: () => (out ? { top: 2000, bottom: 2030 } : { top: 200, bottom: 230 }) }), activeElement: button, addEventListener() {}, getElementById: (id) => (id === 'comfort' ? comfort : null), querySelector: (what) => (what === 'main' ? { querySelectorAll: () => parts } : what === 'dialog[open]' && open ? {} : null), querySelectorAll: (what) => (what === '.is-aloud' ? parts.filter((one) => one.classList.contains('is-aloud')) : [button]) },
      matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener: (type, run) => { (heard[type] ??= []).push(run); }, innerHeight: 700, scrollY: 0, scrollBy: ({ top }) => { moves.push(top); },
      navigator: { wakeLock: { request: async () => { awake.push('on'); return { release: async () => { awake.push('off'); } }; } } }
    };
    const were = Object.keys(given).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    for (const [name, value] of Object.entries(given)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    try {
      (await import('../site/js/aloud.js')).startAloud();
      const tell = (type, event = {}) => { for (const run of heard[type]) run(event); };
      await work({ button, stop, said, speech, scrolls, moves, comfort, shut: (n) => shut.add(paragraphs[n]), awake, tell, has: () => (given.document.activeElement === stop ? 'stop' : 'button'), choose: (choice, detail = null) => { Object.assign(root.dataset, choice); tell('comfort', { detail }); }, reading: () => parts.findIndex((one) => one.classList.contains('is-aloud')) });
    } finally {
      if (stop.textContent === 'Stop reading' && !stop.hidden) stop.press();   // nothing is left reading, or waiting to have read
      for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
    }
  }

  it('reads the page on through a choice made in Easier reading: bigger letters or other paper stop nothing', () => readingPage(['One is first.', 'Two is next.'], ({ button, stop, said, speech, choose, reading }) => {
    button.press();
    said[0].onstart();
    for (const choice of [{ size: '3' }, { paper: 'blue' }, { font: 'opendyslexic' }]) choose(choice);
    assert.deepEqual([stop.textContent, stop.hidden, button.classList.contains('is-reading')], ['Stop reading', false, true], 'it is still being read');
    assert.deepEqual([speech.cancelled, said.length, reading()], [0, 2, 0], 'without a break');
    choose({ aloud: 'on' });
    choose({ aloud: 'off' });
    assert.equal(button.textContent, 'Read this page to me', 'pressing words to hear them, switched off, is still quiet at once');
  }));

  it('takes up a pace chosen while it reads at once, from the sentence it is in, as every player does', () => readingPage(['One is first. Two is next.', 'Three is last.'], ({ button, stop, said, speech, choose, reading }) => {
    button.press();
    assert.deepEqual(said.map((u) => [u.text, u.rate]), [['One is first.', 0.95], ['Two is next.', 0.95], ['Three is last.', 0.95]]);
    said[0].onstart();
    said[1].onstart();
    choose({ pace: 'slow' });
    const again = said.slice(3);
    assert.deepEqual(again.map((u) => [u.text, u.rate]), [['Two is next.', 0.95 * 0.8], ['Three is last.', 0.95 * 0.8]], 'never back to the top of the page');
    assert.equal(speech.cancelled, 1, 'and the rest of it at the old pace is dropped');
    said[1].onerror();   // as a browser says of what it was told to drop
    assert.deepEqual([stop.hidden, reading()], [false, 0]);
    again[1].onstart();
    assert.equal(reading(), 1);
    choose({ pace: 'slow', paper: 'blue' });
    assert.equal(said.length, 5, 'and only a pace that is another one begins the sentence again');
    again[1].onend();
    assert.deepEqual([button.textContent, reading()], ['Read this page to me', -1]);
  }));

  it('keeps the key that stops it in sight, leaves a page alone once they have moved it, and goes on from where it was stopped', () => readingPage(['One is first.', 'Two is next.', 'Three is last.'], async ({ button, stop, said, scrolls, awake, tell, has }) => {
    // the only key was at the foot of the page, and each new part took whoever scrolled down to it back up again (25 Dec 2026)
    button.press();
    assert.deepEqual([stop.hidden, has()], [false, 'stop'], 'and the keyboard is on it');
    said[0].onstart();
    said[1].onstart();
    assert.deepEqual(scrolls, ['One center', 'Two center']);
    tell('touchmove');
    said[2].onstart();
    assert.equal(scrolls.length, 2, 'they have it now');
    tell('keydown', { key: 'Escape' });
    assert.deepEqual([stop.hidden, stop.textContent, button.textContent, has()], [false, 'Go on reading', 'Read this page to me', 'stop'], 'the way on is in sight too');
    stop.press();
    assert.deepEqual(said.slice(3).map((u) => u.text), ['Three is last.'], 'not from the top');
    said[3].onstart();
    said[3].onend();
    assert.deepEqual([stop.hidden, has()], [true, 'button'], 'and once it has all been said the key goes');
    await new Promise(setImmediate);
    assert.deepEqual([awake.at(0), awake.at(-1), awake.length % 2], ['on', 'off', 0], 'the phone stays awake for it, and no longer');
  }));

  it('goes on from the very sentence, or from the top by the page\'s own key, and the way on goes once they have gone on by themselves or play a reel', () => readingPage(['One is first. It is long. It goes on.', 'Two is next.'], ({ button, stop, said, tell }) => {
    // a long paragraph was said again from its beginning, 84 seconds of it on the privacy page, and once begun a page could not be had from its top (25 Dec 2026)
    button.press();
    said[0].onstart();
    said[1].onstart();
    stop.press();
    stop.press();
    assert.deepEqual(said.slice(4).map((u) => u.text), ['It is long.', 'It goes on.', 'Two is next.']);
    said[4].onstart();
    stop.press();
    button.press();
    assert.equal(said[7].text, 'One is first.');
    for (const goes of [() => { globalThis.scrollY = 720; tell('scroll'); }, () => tell('reelplay')]) {
      stop.press();
      assert.equal(stop.hidden, true, 'nothing to go on from in its first sentence');
      button.press();
      said.at(-3).onstart();
      stop.press();
      assert.deepEqual([stop.hidden, stop.textContent], [false, 'Go on reading']);
      goes();
      assert.equal(stop.hidden, true);
      button.press();
    }
  }));

  it('goes back to the voice as Easier reading shuts, whatever was moved in the panel, and to no answer that is shut', () => readingPage(['One is first.', 'Two is next. It has an answer.', 'Three is last.'], ({ button, said, scrolls, moves, tell, comfort, shut }) => {
    // Slower, chosen while it read, left the voice going on out of sight for good (25 Dec 2026)
    button.press();
    said[0].onstart();
    tell('wheel');
    said[1].onstart();
    assert.deepEqual(scrolls, ['One center'], 'moved by hand, it stays where it was put');
    comfort.close();
    shut(1);
    said[2].onstart();
    assert.deepEqual(moves, [], 'a shut question\'s answer is said, and is nowhere to be gone to');
    said[3].onstart();
    assert.deepEqual(scrolls, ['One center', 'Three center']);
  }, { out: true }));

  it('brings the next sentence of a long paragraph up as the voice comes to it', () => readingPage(['One is first. It is long.'], ({ button, said, moves }) => {
    button.press();
    said[0].onstart();
    said[1].onstart();
    assert.equal(moves.length, 1);
  }, { tall: 900, out: true }));

  it('moves where Moving is chosen, whatever the device asks, and is still where nothing is', async () => {
    // on a phone set to less motion Moving was ticked, with everything still, and choosing it did nothing (25 Dec 2026)
    const was = ['document', 'matchMedia'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    const looks = async (motion, still) => {
      Object.defineProperty(globalThis, 'document', { value: { documentElement: { dataset: motion ? { motion } : {} } }, configurable: true });
      Object.defineProperty(globalThis, 'matchMedia', { value: () => ({ matches: still, addEventListener() {} }), configurable: true });
      return (await import(`../site/js/calm.js?asks=${still}`)).calm();   // a copy of its own, as it asks the device once
    };
    try {
      assert.deepEqual([await looks('on', true), await looks(null, true), await looks('off', false), await looks(null, false)], [false, true, true, false]);
    } finally { for (const [name, had] of was) { if (had) Object.defineProperty(globalThis, name, had); else delete globalThis[name]; } }
    const css = readFileSync(root('site/css/site.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [rule] of css.matchAll(/@media \(prefers-reduced-motion: reduce\)[^{]*\{\s*[^{]*\{[^}]*\}/g)) if (/animation(?:-[a-z]+)?: ?(?:none|0)/.test(rule)) assert.match(rule, /data-motion="on"/, rule.slice(0, 160));
  });

  it('is read the first step of Add to Claude, and two words on each side of a gap', () => {
    assert.match(sitePage('claude', 'https://reels.example'), /Press <[^>]*>Open Claude<|Press Open Claude\./);
    assert.doesNotMatch(readFileSync(root('site/pages/delete.html'), 'utf8'), /[a-z.]<\/(?:strong|b|span)><(?:strong|b|span)>[A-Za-z]/);
  });

  it('begins a paragraph longer than the screen at its beginning, and leaves Escape to a panel that stands open', () => readingPage(['One is first.', 'Two is next.'], ({ button, stop, scrolls, tell }) => {
    button.press();
    assert.deepEqual(scrolls, ['One start']);
    tell('keydown', { key: 'Escape' });
    assert.equal(stop.hidden, false);
  }, { tall: 900, open: true }));

  it('says that it is on where it was chosen, and not in every other tab', () => readingPage(['One is first.'], ({ said, choose }) => {
    choose({ aloud: 'on' }, 'elsewhere');
    assert.equal(said.length, 0);
    choose({ aloud: 'off' });
    choose({ aloud: 'on' });
    assert.deepEqual(said.map((u) => u.text), ['On.', 'Press a heading or a sentence to hear it.']);
    choose({ aloud: 'off' });   // and nothing is left talking
  }));

  it('says which key to press, where the page shows only a picture of it', () => {
    // read aloud, or to a screen reader, it was "Press to the right of the address." (25 Dec 2026)
    const list = /<dl class="written">[\s\S]*?<\/dl>/.exec(sitePage('app', 'https://reels.example'))[0], lines = [...list.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(([, line]) => line).filter((line) => line.includes('<svg'));
    assert.ok(lines.length >= 5);
    for (const line of lines) assert.doesNotMatch(line, /<svg[^>]* aria-hidden/, line.replace(/<svg[\s\S]*?<\/svg>/g, '[]'));
    assert.match(lines[0], /^Press <svg [^>]*role="img" aria-label="the three lines"/);
    const el = (tagName, childNodes, more = {}) => ({ nodeType: 1, tagName, childNodes, getAttribute: (name) => more[name] ?? null }), text = (data) => ({ nodeType: 3, data });
    assert.equal(wordsOf(el('LI', [text('Press '), el('svg', [], { role: 'img', 'aria-label': 'the three dots' }), text(' to the right.')])), 'Press the three dots to the right.');
  });

  it('has Hear say Hear again when the phone stops the voice itself, for a call or the headphones pulled out', async () => {
    // it went on saying Stop over silence, and pressed, it began to talk
    const { startHearing } = await import('../site/js/theatre.js'), { haveReel } = await import('../site/js/reels.js');
    haveReel({ name: 'hello-from-a-test', reel: { scenes: [{ say: 'Hello.' }] }, clipFor: () => ({ url: '/hello.mp3' }) });
    const button = { classList: { toggle() {} }, dataset: { hear: 'hello-from-a-test' }, childNodes: ['Hear'], textContent: 'Hear', style: {}, getBoundingClientRect: () => ({ width: 80 }), replaceChildren(...nodes) { this.textContent = nodes.join(''); }, addEventListener: (type, run) => { button.press = run; } };
    let audio;
    class Audio { constructor() { Object.assign(this, { paused: true, heard: {} }); audio = this; } addEventListener(type, run) { (this.heard[type] ??= []).push(run); } async play() { this.paused = false; } pause() { if (!this.paused) this.stops(); } stops() { this.paused = true; for (const run of this.heard.pause ?? []) run(); } }
    const given = { Audio, document: { documentElement: { dataset: {} }, querySelectorAll: () => [button] } }, were = Object.keys(given).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    for (const [name, value] of Object.entries(given)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    try {
      startHearing();
      await button.press();
      assert.equal(button.textContent, 'Stop');
      audio.stops();
      assert.equal(button.textContent, 'Hear');
      await button.press();
      assert.deepEqual([button.textContent, audio.paused], ['Stop', false], 'and one press has it talk again');
      await button.press();
      assert.deepEqual([button.textContent, audio.paused], ['Hear', true]);
    } finally {
      for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
    }
  });

  it('has one voice talk at a time, the last one asked for, though the first is still on its way', async () => {
    // on a slow line Imogen began over Hugh: her Hear was pressed first, and her reel came after his had begun
    const { startHearing } = await import('../site/js/theatre.js'), { haveReel } = await import('../site/js/reels.js'), said = (url) => ({ reel: { scenes: [{ say: 'Hello.' }] }, clipFor: () => ({ url }) });
    let come;
    haveReel({ name: 'quick-voice', ...said('/quick.mp3') });
    haveReel({ name: 'slow-voice', then(ok) { come = () => ok(said('/slow.mp3')); } });
    const talking = new Set(), hearOf = (name) => { const key = { classList: { toggle() {} }, dataset: { hear: name }, childNodes: ['Hear'], textContent: 'Hear', style: {}, getBoundingClientRect: () => ({ width: 80 }), replaceChildren(...nodes) { this.textContent = nodes.join(''); }, addEventListener: (type, run) => { key.press = run; } }; return key; };
    class Audio { constructor() { this.paused = true; } set src(url) { talking.delete(this.from); this.paused = true; this.from = url; } get src() { return this.from; } addEventListener() { /* nothing stops it here */ } async play() { this.paused = false; talking.add(this.src); } pause() { this.paused = true; talking.delete(this.src); } }
    const slow = hearOf('slow-voice'), quick = hearOf('quick-voice'), given = { Audio, document: { documentElement: { dataset: {} }, querySelectorAll: () => [slow, quick] } }, were = Object.keys(given).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    for (const [name, value] of Object.entries(given)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    try {
      startHearing();
      const first = slow.press();
      assert.deepEqual([...talking], ['/site/art/silence.mp3'], 'begun in the press itself, before its words have come: an iPhone plays nothing that begins later');
      await new Promise((done) => { setImmediate(done); });
      await quick.press();
      come();
      await first;
      assert.deepEqual([[...talking], slow.textContent, quick.textContent], [['/quick.mp3'], 'Hear', 'Stop']);
      await slow.press();
      assert.deepEqual([[...talking], slow.textContent, quick.textContent], [['/slow.mp3'], 'Stop', 'Hear'], 'and pressed again it is heard');
    } finally {
      for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
    }
  });

  it('has Hear say that a voice is on its way, and that one did not come, and pressed twice on a slow line it still talks', async (t) => {
    // it said nothing either way: pressed again as nothing seemed to happen, it was stopped as it was about to talk (25 Dec 2026)
    const { startHearing } = await import('../site/js/theatre.js'), { haveReel } = await import('../site/js/reels.js');
    haveReel({ name: 'a-slow-hello', reel: { scenes: [{ say: 'Hello.' }] }, clipFor: () => ({ url: '/slow.mp3' }) });
    const marks = new Set(), button = { classList: { toggle(name, on) { marks[on ? 'add' : 'delete'](name); } }, dataset: { hear: 'a-slow-hello' }, childNodes: ['Hear'], textContent: 'Hear', style: {}, getBoundingClientRect: () => ({ width: 80 }), replaceChildren(...nodes) { this.textContent = nodes.join(''); }, addEventListener(type, run) { this.press = run; } };
    let begins, fails;
    class Audio { constructor() { this.paused = true; } addEventListener() { /* nothing stops it here */ } play() { this.paused = false; return new Promise((ok, no) => { begins = ok; fails = no; }); } pause() { this.paused = true; } }
    const given = { Audio, document: { documentElement: { dataset: {} }, querySelectorAll: () => [button] } }, were = Object.keys(given).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    for (const [name, value] of Object.entries(given)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    const soon = () => new Promise((done) => { setImmediate(done); });
    try {
      startHearing();
      const first = button.press();
      await soon();
      assert.deepEqual([button.textContent, [...marks]], ['Hear', ['is-coming']]);
      await button.press();
      begins();
      await first;
      assert.deepEqual([button.textContent, [...marks]], ['Stop', []], 'the second press did not stop it');
      await button.press();
      for (const lose of [() => fails(new TypeError('gone')), () => { t.mock.timers.tick(15_000); fails(new Error('stopped')); }]) {
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const lost = button.press();
        await soon();
        lose();
        await lost;
        t.mock.timers.reset();
        assert.deepEqual([button.textContent, [...marks]], ['Try again', []]);
      }
      const again = button.press();
      await soon();
      begins();
      await again;
      assert.equal(button.textContent, 'Stop', 'and pressed again it is heard');
    } finally {
      for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
    }
  });

  it('has Hear say its own words again though it was pressed before its script had come, and talk though it is pressed twice as it waits', async () => {
    const { startHearing } = await import('../site/js/theatre.js'), { haveReel } = await import('../site/js/reels.js');
    let come;
    haveReel({ name: 'late-voice', then(ok) { come = () => ok({ reel: { scenes: [{ say: 'Hello.' }] }, clipFor: () => ({ url: '/late.mp3' }) }); } });
    const key = { classList: { toggle() {} }, dataset: { hear: 'late-voice' }, childNodes: ['One moment.'], style: {}, getBoundingClientRect: () => ({ width: 80 }), get textContent() { return this.childNodes.join(''); }, set textContent(words) { this.childNodes = [words]; }, replaceChildren(...nodes) { this.childNodes = nodes; }, addEventListener: (type, run) => { key.press = run; } };
    let talking = null;
    class Audio { constructor() { this.paused = true; } set src(url) { this.paused = true; this.from = url; } addEventListener() { /* nothing stops it here */ } async play() { this.paused = false; talking = this.from; } pause() { this.paused = true; talking = null; } }
    const given = { Audio, document: { documentElement: { dataset: {} }, querySelectorAll: () => [key] } }, were = Object.keys(given).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    for (const [name, value] of Object.entries(given)) Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    try {
      startHearing();
      key.replaceChildren('Hear ', 'Imogen');   // as boot.js puts them back, once the script is awake
      const first = key.press();
      await new Promise((done) => { setImmediate(done); });
      const comes = come, again = key.press();   // a second later, as nothing had changed: it stopped the silence, and nobody ever talked
      await new Promise((done) => { setImmediate(done); });
      comes();
      come();
      await Promise.all([first, again]);
      assert.deepEqual([talking, key.textContent], ['/late.mp3', 'Stop']);
      await key.press();
      assert.deepEqual([talking, key.textContent], [null, 'Hear Imogen'], 'it said One moment. for good');
    } finally {
      for (const [name, was] of were) { if (was) Object.defineProperty(globalThis, name, was); else delete globalThis[name]; }
    }
  });

  it('knows where in the page each letter of the words came from, so that a sentence can be marked there', () => {
    const heading = text('Reading is hard work'), words = text('Dyslexia,  or tired eyes.\n Let the reel read.');
    const card = el('LI', [el('H3', [heading]), el('P', [words])]);
    const { words: all, at } = placedWords(card);
    assert.equal(all, 'Reading is hard work. Dyslexia, or tired eyes. Let the reel read.');
    assert.equal(at.length, all.length, 'a place, or none, for every letter');
    assert.deepEqual(at[0], { node: heading, offset: 0 });
    assert.equal(at[all.indexOf('.')], null, 'the full stop put in after the heading came from nowhere');
    assert.deepEqual(at[all.indexOf('Dyslexia')], { node: words, offset: 0 });
    assert.deepEqual(at[all.indexOf('or tired')], { node: words, offset: 11 }, 'two spaces in the page are one in the words, and the place is still right');
    assert.deepEqual(at[all.indexOf('Let')], { node: words, offset: 27 });
    // each sentence, as it is said, and the letters it runs between
    const spans = sentenceSpans(all);
    assert.deepEqual(spans.map(([from, to]) => all.slice(from, to)), ['Reading is hard work.', 'Dyslexia, or tired eyes.', 'Let the reel read.']);
    assert.deepEqual(sentenceSpans('  '), []);
    // the second sentence, found again in the page
    const [from, to] = spans[1], letters = at.slice(from, to).filter(Boolean);
    assert.equal(words.data.slice(letters[0].offset, letters.at(-1).offset + 1), 'Dyslexia,  or tired eyes.');
  });

  it('reads out only what is on show: not the other phone\'s browser, which the style sheet keeps out of sight', () => {
    // "Open Safari", with Chrome there for Android alone, was read as "Open SafariChrome." (25 Dec 2026)
    const safari = el('B', [text('Safari')]), chrome = el('B', [text('Chrome')]), press = el('LI', [text('Open '), safari, chrome, text('.')]);
    assert.equal(wordsOf(press), 'Open SafariChrome.', 'with no style to ask, all of it');
    globalThis.getComputedStyle = (part) => ({ display: part === chrome ? 'none' : 'inline' });
    try { assert.equal(wordsOf(press), 'Open Safari.'); } finally { delete globalThis.getComputedStyle; }
  });

  it('marks the sentence being said in gold, where the browser can mark words without changing the page', () => {
    const aloud = readFileSync(root('site/js/aloud.js'), 'utf8'), css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n::highlight\(aloud\) \{ background-color: var\(--gold\); color: #141b2d; \}/);
    assert.match(aloud, /const marks = window\.CSS\?\.highlights && window\.Highlight \? window\.CSS\.highlights : null;/, 'and does without where it cannot');
    assert.match(aloud, /marks\?\.set\('aloud', new window\.Highlight\(range\)\);/);
  });

  it('takes no notice of a part starting once it has been stopped, or once something else is being read', () => {
    const { speech, aloud, changes } = voice();
    aloud.sayAll([{ words: 'One.', about: 'first' }, { words: 'Two.', about: 'second' }]);
    const late = speech.said[1];
    aloud.stop();
    late.onstart();
    assert.deepEqual(changes, ['first', null]);
    aloud.say('Three.', 'third');
    late.onstart();
    assert.equal(aloud.about, 'third');
  });

  it('offers to read the whole page on the plain pages and the pages of steps, out of sight where the browser has no voice', () => {
    const read = '<button class="btn btn-paper" type="button" data-read-page data-needs-speech>Read this page to me</button>';
    for (const name of ['privacy', 'terms']) assert.ok(html[name].includes(`Make a pixel reel about this</button>${read}</p>`), `${name}: beside its reel`);
    assert.ok(html.credits.includes(`<p class="doc-reel">${read}</p>`), 'credits: on its own, since it has no reel');
    for (const name of ['claude', 'app']) assert.match(html[name], new RegExp(`<div class="row">\\s*<button class="btn btn-reel"[^>]*>Make a pixel reel about this</button>\\s*${read.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*</div>`), name);
    assert.ok(!html.home.includes('data-read-page'), 'the home page has Watch this whole page');
    assert.match(html.press, /<div class="row" data-needs-speech>\s*<button class="btn btn-paper" type="button" data-read-page>Read this page to me<\/button>\s*<\/div>/, 'the press kit: the button and the room it takes, out of sight together');
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.ok(css.includes('\n.doc .doc-reel:not(:has(> :not([hidden]))), html:not([data-speech]) .doc .doc-reel:not(:has(> :not([hidden]):not([data-needs-speech]))) { display: none; }'), 'and leaves no gap where it is not shown');
  });

  it('reads a page in the parts a press would read, with each question and its answer together', () => {
    const aloud = readFileSync(root('site/js/aloud.js'), 'utf8');
    assert.match(aloud, /if \(block\.closest\(NOT_READ\) \|\| block\.closest\('\[hidden\]:not\(\[data-styled\]\)'\) \|\| block\.offsetParent === null\) continue;/, 'nothing that is not for reading, or not on show');
    assert.match(aloud, /if \(!question && \(block\.closest\('details'\) \|\| block\.querySelector\(READABLE\)\)\) continue;/, 'an answer goes with its question, and a card is read part by part');
  });

  it('tells the voice to stop only when it is talking or has more waiting', () => {
    const quiet = voice();
    Object.assign(quiet.speech, { speaking: false, pending: false });
    quiet.aloud.say('One.', 'a line');
    assert.equal(quiet.speech.cancelled, 0, 'nothing was being said: nothing to stop');
    assert.equal(quiet.speech.said.length, 1);
    quiet.speech.speaking = true;
    quiet.aloud.say('Two.', 'another');
    assert.ok(quiet.speech.cancelled > 0, 'the first is stopped for the second');
    const waiting = voice();
    Object.assign(waiting.speech, { speaking: false, pending: true });
    waiting.aloud.say('One.', 'a line');
    assert.ok(waiting.speech.cancelled > 0, 'something was waiting to be said');
  });

  it('says nothing for no words', () => {
    const { speech, aloud, changes } = voice();
    aloud.say('   ', 'nothing');
    assert.deepEqual([speech.said.length, changes.length], [0, 0]);
  });

  it('is a choice in Easier reading on every page, out of sight where the browser has no voice, and off until it is chosen', () => {
    for (const name of pages) {
      const choice = /<fieldset class="pick" data-needs-speech>([\s\S]*?)<\/fieldset>/.exec(html[name])?.[1] ?? '';
      assert.match(choice, /<legend>Press words to hear them<\/legend>/, name);
      const picks = [...choice.matchAll(/<input type="radio" name="aloud" value="([a-z]+)"( checked)?>/g)].map((found) => [found[1], Boolean(found[2])]);
      assert.deepEqual(picks, [['off', true], ['on', false]], name);
      assert.match(choice, /In your device's own voice, not our storyteller's\./, `${name}: and it says whose voice it is`);
    }
    assert.match(readFileSync(root('site/js/boot.js'), 'utf8'), /'ruler', 'aloud'\]/, 'it is put back before the page is drawn');
    assert.match(readFileSync(root('site/js/comfort.js'), 'utf8'), /aloud: 'off'/);
  });

  it('shows a hand over words that a press reads, and marks what is being read', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\nhtml\[data-aloud="on"\] :is\(h1, h2, h3, p, li, summary, dt, dd, figcaption, legend\):not\([^{]*\) \{ cursor: pointer; \}/, 'which is also what has a phone send the press');
    assert.match(css, /\n\.is-aloud \{ outline: var\(--u\) solid var\(--gold-lip\);/);
  });
});

describe('adding it to Claude from a phone', () => {
  it('tells someone on a phone that it is added on a computer, before anything else there is to do', () => {
    assert.match(html.claude, /<div class="add-now" data-not-phone>\s*<a class="btn btn-gold btn-big" [^>]*>Add it to Claude<\/a>\s*<p>[^\n]*<\/p>\s*<\/div>\s*<div class="add-phone" data-on-phone hidden>\s*<p>Claude is an AI you talk to\. You add Pixel Reel to it on a computer, once\./);
    const app = readFileSync(root('site/js/app.js'), 'utf8');
    assert.match(app, /querySelectorAll\('\[data-on-phone\]'\)\) part\.hidden = device === 'computer';/);
    assert.match(app, /querySelectorAll\('\[data-not-phone\]'\)\) part\.hidden = device !== 'computer';/);
  });

  it('offers to send the page to their computer, with words that say what the page is', async () => {
    assert.match(html.claude, /<button class="btn btn-gold btn-big" type="button" data-send="Add Pixel Reel to Claude" data-words="How to add Pixel Reel to Claude\. It takes about a minute\." data-says="#claude-sent">Send it to my computer<\/button>\s*<p class="said" id="claude-sent" role="status"><\/p>/);
    const shared = [];
    assert.equal(await sendReel('Add Pixel Reel to Claude', 'https://reels.example/claude', { share: async (what) => { shared.push(what); }, words: 'How to add Pixel Reel to Claude.' }), 'shared');
    assert.deepEqual(shared, [{ title: 'Add Pixel Reel to Claude', text: 'How to add Pixel Reel to Claude.', url: 'https://reels.example/claude' }], 'not "as a pixel reel. Press Play.", which it is not');
    assert.match(readFileSync(root('site/js/send.js'), 'utf8'), /words: button\.dataset\.words \?\? null/);
  });
});

describe('every page is put together whole', () => {
  it('closes everything it opens', () => {
    const tags = ['div', 'section', 'ul', 'ol', 'li', 'p', 'button', 'a', 'span', 'nav', 'figure', 'details', 'summary', 'dialog', 'form', 'fieldset', 'label', 'h1', 'h2', 'h3', 'svg', 'canvas', 'main', 'header', 'footer'];
    for (const name of pages) {
      for (const tag of tags) {
        const opened = (html[name].match(new RegExp(`<${tag}[\\s>]`, 'g')) ?? []).length, closed = (html[name].match(new RegExp(`</${tag}>`, 'g')) ?? []).length;
        assert.equal(opened, closed, `${name}: <${tag}> opened ${opened} times and closed ${closed}`);
      }
    }
  });
});

describe('on Dark paper, which is chosen so that nothing dazzles', () => {
  const css = readFileSync(root('site/css/site.css'), 'utf8');

  it('gives the picture of a phone a light edge, since the phone is nearly black', () => {
    assert.match(readFileSync(root('site/css/pocket.css'), 'utf8'), /\nhtml\[data-paper="night"\] \.fone \{ outline: var\(--u\) solid var\(--line\);/);
  });

  it('makes the top of the home page and the band round a reel a morning on every paper but Dark, and keeps the night everywhere else', () => {
    // the site flow report's third question (11 December 2026): morning for the main pages, night kept inside the player
    assert.match(html.home, /<section class="hero sky" aria-labelledby="hero-title">\s*<canvas class="scene" data-scene="hero"/);
    for (const page of ['reel', 'watch']) assert.match(readFileSync(root(`site/pages/${page}.html`), 'utf8'), /<section class="watch sky" aria-labelledby="watch-title">\s*<canvas class="scene" data-scene="sky"/, page);
    assert.match(html.home, /<section class="section night cinema" id="examples"/, 'the examples are still a cinema');
    assert.match(html.home, /<footer class="foot night">/, 'and the foot of the page still night, Reelie asleep in it');
    assert.match(css, new RegExp(`--sky: ${SKY};`), 'the sky behind the scene is the one it draws');
    assert.match(css, /\n\.sky \{ position: relative; background: var\(--sky\); color: var\(--ink\); --sky-soft: var\(--ink\); --sky-mark: var\(--ink\);/);
    assert.match(css, /\nhtml\[data-paper="night"\] \.sky \{ --sky: var\(--night\); --focus: #ffffff; color: var\(--cream\); --sky-soft: var\(--mist\); --sky-mark: var\(--gold\);/);
    assert.match(css, /\.sky \.reel \{ --cast: inherit; \}/, 'a player\'s shadow is the sky\'s');
    // the box: its colours by name, the night's on Dark paper, as they were; none of the night's in its own rules
    const night = /\nhtml\[data-paper="night"\] \.mynotes \{ ([^}]*) \}/.exec(css)?.[1] ?? '';
    for (const [name, value] of [['--box', 'var(--navy)'], ['--box-ink', 'var(--cream)'], ['--box-soft', 'var(--mist)'], ['--box-mark', 'var(--gold)'], ['--box-well', 'var(--night)'],
      ['--box-line', 'var(--frame)'], ['--box-chip', '#1d3050'], ['--box-chip-line', 'var(--dusk)'], ['--box-lit', 'var(--dusk)'], ['--box-off', 'var(--dusk)'], ['--box-off-edge', 'var(--deep)']]) {
      assert.ok(night.includes(`${name}: ${value};`), name);
    }
    const box = css.slice(css.indexOf('\n.mynotes { position'), css.indexOf('\n/* ---------------------------------------------------------------- an address to copy'));
    assert.doesNotMatch(box, /var\(--(?:navy|cream|mist|dusk|night)\)|#1d3050/);
    // a line for each light paper's tint, round the things to try
    for (const paper of ['blue', 'peach', 'mint', 'rose', 'lilac']) assert.match(css, new RegExp(`\\nhtml\\[data-paper="${paper}"\\] \\{ [^}]*--tint-line: #[0-9a-f]{6}; \\}`), paper);
    // Watch the answer. marked in gold on the morning, and gold words at night
    // (and each half on a line of its own, never answer. alone on a third: on a phone, and with OpenDyslexic's wide letters)
    assert.match(css, /\n {2}\.hero h1 \{ font-size: min\(2\.6rem, 9vw\); \}/);
    assert.match(css, /html\[data-font="opendyslexic"\] \.hero h1 \{ font-size: min\(max\(2\.6rem, 3\.6vw \+ 1rem\), 3\.4rem, 6\.6vw\); \}/);
    assert.match(css, /\n\.hero h1 span \{ [^}]*color: var\(--ink\); background: var\(--gold\); box-shadow: 0 var\(--u\) 0 0 var\(--gold-lip\); \}/);
    assert.match(css, /\nhtml\[data-paper="night"\] \.hero h1 span \{ [^}]*color: var\(--gold\); background: none; box-shadow: none; \}/);
  });

  it('sits the bar across the top on the morning\'s sky, one sky with the top of the home page, and leaves it night on Dark paper', () => {
    // as the site flow report's mock-up drew it (12 Dec 2026): left night, the bar was a dark strip over the sky
    const morning = /\n\.top \{ (--focus[^}]*) \}/.exec(css)?.[1] ?? '', night = /\nhtml\[data-paper="night"\] \.top \{ ([^}]*) \}/.exec(css)?.[1] ?? '';
    for (const [name, day, dark] of [['--bar', 'var(--sky)', 'var(--night)'], ['--bar-ink', 'var(--ink)', 'var(--cream)'], ['--bar-soft', 'var(--ink)', 'var(--mist)'],
      ['--bar-mark', 'var(--ink)', 'var(--gold)'], ['--bar-line', 'var(--sky)', 'var(--deep)'], ['--bar-key', '#ffffff', 'transparent'], ['--bar-key-edge', 'var(--line)', '#3b5173'],
      ['--bar-key-lit', '#d4f0fd', 'var(--navy)']]) {
      assert.ok(morning.includes(`${name}: ${day};`), `${name} on the morning`);
      assert.ok(night.includes(`${name}: ${dark};`), `${name} on Dark paper, as it was`);
    }
    assert.match(css, /\n\.top \{ position: sticky; top: 0; z-index: 50; background: var\(--bar\); color: var\(--bar-ink\); box-shadow: 0 var\(--u\) 0 0 var\(--bar-line\);/, 'no line under it on the morning: its sky goes on into the top\'s');
    assert.match(css, /\.hero \{[^}]*background: linear-gradient\(var\(--sky\) /, 'which starts with the same sky');
    // none of the night's left in the bar's own rules
    const bar = css.slice(css.indexOf('\n.top { position: sticky'), css.indexOf('\n/* ---------------------------------------------------------------- night bands'));
    assert.doesNotMatch(bar.replace(/\nhtml\[data-paper="night"\][^\n]*/g, ''), /var\(--(?:navy|cream|mist|night)\)|#3b5173/);
    assert.match(css, /\n\.logo \{[^}]*color: inherit;/, 'its name the bar\'s ink, and the night\'s cream at the foot');
  });

  it('makes a paper button on the paper its dark card framed in cream, so the cream one is never the brightest thing there, and leaves one on a night band cream', () => {
    const rule = /\nhtml\[data-paper="night"\] \.btn-paper:not\(([^)]*)\) \{ ([^}]*) \}/.exec(css);
    assert.ok(rule, 'a rule for a paper button on Dark paper');
    assert.deepEqual(rule[1].split(', '), ['.night .btn-paper', '.sky .btn-paper', '.theatre .btn-paper'], 'not on a night band, nor a sky (night there), nor on the reel laid over the page');
    for (const [name, value] of [['--bg', 'var(--card)'], ['--fg', 'var(--ink)'], ['--edge', 'var(--line)'], ['--lip', 'var(--tint)']]) assert.ok(rule[2].includes(`${name}: ${value};`), name);
  });
});

describe("a reel's own QR code", () => {
  const css = readFileSync(root('site/css/site.css'), 'utf8');
  const label = 'A QR code. It opens this page on a phone.';

  it("is on the page a reel is watched on, and opens that reel's own address", () => {
    assert.ok(html.reel.includes(`<div class="scan sheet-scan">\n        ${qrSvg('https://reels.example/r/abcdefghijklmnopqrstuv', { label })}`), 'a made reel');
    assert.ok(html['watch/offside-rule'].includes(`<div class="scan sheet-scan">\n        ${qrSvg('https://reels.example/watch/offside-rule', { label })}`), "one of the site's own");
    for (const name of ['reel', 'watch/offside-rule']) {
      assert.match(html[name], /<p class="on-paper">To hear it read out, point a phone's camera at this square\.<\/p>/, name);
    }
  });

  it('names no day on paper that a made reel stops working, as it stays until whoever made it deletes it', () => {
    assert.doesNotMatch(html.reel, /sheet-until|It works until/);
    assert.doesNotMatch(readFileSync(root('site/js/watch.js'), 'utf8'), /sheet-until|play\.expires/);
  });

  it('plays a made reel while Peter is still recording it, as the player in a chat does', () => {
    const watch = readFileSync(root('site/js/watch.js'), 'utf8'), player = readFileSync(root('site/js/player.js'), 'utf8'), kept = readFileSync(root('site/js/kept.js'), 'utf8');
    assert.match(watch, /play\.state === 'recording' && play\.playable && readable\(play\.reel\) && play\.clips/, 'it starts once the service says a player will not catch Peter up');
    assert.match(watch, /player\.takeReel\(play\.reel, local\(play\.clips\), true, play\.guesses\)/, 'and hands over each line as it comes, with the reel as it is by then (mended.test.js)');
    assert.match(watch, /if \(started\) \{\s+player\.takeReel\(play\.reel, local\(play\.clips\), false\)/, 'and the last');
    assert.match(player, /expecting: \(scene\) => this\.coming && !clipFor\(scene\)/, 'a line still to come is waited for, not read in the browser\'s voice');
    assert.equal(STILL, 'This line is still being recorded. It\u00a0plays in a moment.', 'and the wait is said');
    assert.match(player, /import \{ beforeKeys, HUSHED, keepSound, keepStarts, lengthSaid, loadReel, readReel, ROOM, SOUND_KEPT, soundKeptOff, STILL, unreached, UNREACHED \} from '\.\/reels\.js';/);
    assert.match(kept, /addEventListener\('reelready'/, 'a reel is kept on the device only once every line is in');
  });

  it('waits for the internet in the same voice when a line cannot be had, and says so under the picture', () => {
    // a train in a tunnel: the browser's own voice read the scene instead (bug hunt on phones, 18 Dec 2026); narrator.test.js has the waiting itself
    const player = readFileSync(root('site/js/player.js'), 'utf8');
    assert.equal(UNREACHED, 'Waiting for the internet.');
    assert.match(player, /narrator\?\.lastSource === 'offline'/);
    assert.match(player, /const waits = this\.unreached \? this\.lines\.indexOf\(this\.unreachedLine\)/);
  });

  it('stands in on the printed home page for the box, which paper cannot use', () => {
    assert.ok(html.home.includes(`<div class="scan sheet-scan">\n        ${qrSvg('https://reels.example/', { label })}`));
    assert.match(html.home, /<div class="on-paper">\s*<h2>Make a pixel reel<\/h2>\s*<p>Go to https:\/\/reels\.example\.<\/p>/, 'the address, which prints even where there is no code');
    assert.match(html.home, /<p>Or point a phone's camera at this square\.<\/p>/);
    assert.match(css.slice(css.indexOf('@media print {\n  .top')), /\.mynotes, \.make-elsewhere, \.hero-peek \{ display: none !important; \}/, 'nor the letter beside it');
  });

  it('always shows on the printed page, with the words for paper and not the words for a screen', () => {
    const print = css.slice(css.indexOf('@media print {\n  .top'));
    assert.match(print, /\.sheet-scan:has\(\.qr\) \{ display: flex;/);
    assert.match(print, /\.on-screen \{ display: none; \}/);
    assert.match(print, /\.on-paper:not\(\[hidden\]\) \{ display: block; \}/, 'but not a line that has nothing to say yet');
    assert.match(css.slice(0, css.indexOf('@media print {\n  .top')), /\n\.on-paper \{ display: none; \}/);
  });

  it('is made only for a page that shows one', () => {
    for (const name of ['claude', 'privacy', 'press']) assert.doesNotMatch(html[name], /class="qr"/, name);
  });

  it('is left out, words and all, where the address is too long to make a code of', () => {
    const long = `https://${'a-very-long-name-for-a-service.'.repeat(4)}example`;
    const page = sitePage('reel', long, forReel);
    assert.doesNotMatch(page, /class="qr"/);
    assert.match(page, /<div class="scan sheet-scan">\s*<div class="words">/, 'the page is still made');
    assert.match(css, /\n\.scan:not\(:has\(\.qr\)\) \{ display: none; \}/);
    assert.match(sitePage('home', long), /<div class="scan sheet-scan">\s*<div class="words">/, 'and the home page');
  });
});

describe('a section that ends on its heading', () => {
  // round P8 on a phone, Jo: under a reel, Want one of your own? kept its heading's room for what comes under it, with
  // nothing under it, 100 pixels from its last button to the section's edge against 56 over its first words
  it('leaves no room under its heading but the section\'s own', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.head \{ display: grid;[^\n]*margin-bottom: clamp\(2\.5rem, 5vw, 4rem\); \}/, 'room for what comes under a heading');
    assert.match(css, /\n\.head:last-child \{ margin-bottom: 0; \}/, 'none where nothing does');
    for (const page of [html.reel, html['watch/offside-rule']]) {
      assert.match(page, /<h2 id="own-title">Want one of your own\?<\/h2>[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/section>/, 'its heading is the last thing in it');
    }
  });
});

describe('a link to the page someone is on, and a list of big rows', () => {
  const css = readFileSync(root('site/css/site.css'), 'utf8');

  it('is in a panel with a line at its left, as Easier reading has, only where there is page beside it', () => {
    // filling a phone's screen, the line stood down the screen's left edge, a dark strip with nothing beside it (round P1 on a phone, Sam)
    assert.match(css, /\n\.send \{ position: fixed; width: min\(26rem, 100vw\);[^\n]* border-left: clamp\(0px, \(100vw - 26rem\) \* 100, var\(--u\)\) solid var\(--line\);/);
    assert.match(css, /\n\.comfort \{ position: fixed; width: min\(28rem, 100vw\);[^\n]* border-left: clamp\(0px, \(100vw - 28rem\) \* 100, var\(--u\)\) solid var\(--line\);/, 'each as wide as its own panel');
  });

  it('puts every row\'s words under its picture where any one\'s would not fit beside it, and none where all would', () => {
    // a row: a picture 47 high at the top, and its words beside it (top 10) or under it (top 52)
    const row = (wordsTop) => {
      const picture = { getBoundingClientRect: () => ({ top: 0, bottom: 47 }) }, words = { getBoundingClientRect: () => ({ top: wordsTop, bottom: wordsTop + 30 }) };
      return { firstElementChild: picture, querySelector: (selector) => (selector === ':scope > span:last-child' ? words : null) };
    };
    const list = (...tops) => {
      const classes = new Set();
      return { classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name) }, get children() { return tops.map(row); }, classes };
    };
    const mixed = list(10, 10, 52, 52, 10);
    lineUpRows(mixed);
    assert.deepEqual([...mixed.classes], ['words-under'], 'Examples and Questions under, so all of them');
    const room = list(10, 10, 10);
    room.classList.add('words-under');
    lineUpRows(room);
    assert.deepEqual([...room.classes], [], 'all beside again once all of them fit, as on a wider screen');
    // one not there yet, as Download video before it is made, takes no room, so it says nothing of where the others' words go: in
    // Send it's panel every word stood under its picture until the reel had been watched to its end (24 Dec 2026)
    const nothing = { getBoundingClientRect: () => ({ top: 0, bottom: 0 }) }, away = { hidden: true, firstElementChild: nothing, querySelector: () => ({ ...nothing }) };
    const some = list(10, 10);
    Object.defineProperty(some, 'children', { value: [row(10), away, row(10)] });
    lineUpRows(some);
    assert.deepEqual([...some.classes], []);
    const none = list();
    lineUpRows(none);
    assert.deepEqual([...none.classes], []);
    assert.match(css, /\n\.menu-list\.words-under span:last-child \{ flex-basis: 100%; \}/);
  });

  it('marks the links to the page someone is on, and no others, where the page is drawn: the bar and the foot', () => {
    assert.equal(leadsHere('/yours', '/yours'), true);
    assert.equal(leadsHere('/', '/'), true, 'the home page');
    assert.equal(leadsHere('/app', '/app/'), true, 'with or without a slash on the end');
    assert.equal(leadsHere('/#examples', '/'), false, 'a part of the home page is not the page');
    assert.equal(leadsHere('/#make', '/'), false, 'nor is the box');
    assert.equal(leadsHere('/#make', '/how'), false);
    assert.equal(leadsHere('/how#questions', '/how'), false);
    assert.equal(leadsHere('/claude', '/yours'), false);
    assert.equal(leadsHere('/', '/yours'), false);
    assert.equal(leadsHere('', '/'), false, 'Load it again, a way to do something and not a place');
    const marked = (page) => [...page.matchAll(/<a [^>]*aria-current="page"[^>]*>/g)].map(([tag]) => /href="([^"]*)"/.exec(tag)[1]);
    // the bar never said which page was open (round 40, Priya's marker): now its link to it says so from the first paint
    assert.match(html.yours, /<nav class="top-nav" aria-label="Main">[\s\S]*?<a class="top-yours" href="\/yours" aria-current="page">Your reels<\/a>/);
    for (const name of ['how', 'yours', 'claude', 'privacy']) assert.deepEqual([...new Set(marked(html[name]))], [`/${name}`], `${name}: its own links are marked, and only those`);
    assert.deepEqual(marked(html.home), ['/', '/'], 'Reelie, in the bar and at the foot: a part of the home page, the box or the examples, is not the page');
    assert.doesNotMatch(readFileSync(root('site/js/menu.js'), 'utf8'), /aria-current/);
    // Make a reel in the bar is white on a page with a sky, a reel's, and gold on paper (test/bar.test.js says why)
    for (const page of ['home', 'reel', 'watch']) assert.match(readFileSync(root(`site/pages/${page}.html`), 'utf8'), /<section class="(?:[^"]* )?sky[" ]/, `${page}: a page with a sky`);
    for (const page of ['how', 'yours', 'claude', 'app']) assert.doesNotMatch(readFileSync(root(`site/pages/${page}.html`), 'utf8'), /class="(?:[^"]* )?sky[" ]/, `${page}: a page of paper`);
  });
});

describe('the head of Easier reading and of the other panels', () => {
  // 24 Dec 2026: "Sent to" and an address of 28 letters held the panel wider than a small phone, and Close was off its edge; one of 45 did it on every phone, and on a laptop
  it('is no wider than the screen for a long email address, so Close is on it', () => {
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\n\.account-says \{[^}]* overflow-wrap: anywhere; \}/);
  });

  // round 113: the panel is longer than the screen at every size, and Done went out of sight with the first turn of the wheel
  it('stays at the top of the panel as it scrolls, where it was, so Done and Close are always in sight', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.comfort-head \{ position: sticky; top: 0; z-index: 2; margin: calc\(var\(--pad\) \* -1\) calc\(var\(--pad\) \* -1\) -0\.75rem; padding: var\(--pad\) var\(--pad\) 0\.75rem; background: var\(--card\); \}/,
      'from edge to edge, on the panel\'s paper, its words where they were: what it takes from the panel\'s padding it gives back, and what it adds under it it takes back');
    for (const panel of ['\\.comfort-in', '\\.send-in']) assert.match(css, new RegExp(`\\n${panel} \\{ --pad: 1\\.5rem;[^}]*padding: var\\(--pad\\);`), `${panel}: its padding said once, for its head as well`);
    assert.match(css, /\n {2}\.comfort-in, \.send-in \{ --pad: 1\.125rem; \}/, 'and on a small screen');
    assert.match(css, /\n\.comfort, \.send \{ scroll-padding-top: 9rem; \}/, 'a key reached from the keyboard brought into sight below it');
    // at 400% zoom on a laptop the window is 320 by 180, and the panel's head kept 56% of it (25 Dec 2026)
    assert.match(css, /\n@media \(max-width: 30rem\) and \(max-height: 20rem\) \{ \.comfort-head \{ position: static; \} \.comfort-head\[data-under\] \{ box-shadow: none; \} \.comfort, \.send \{ scroll-padding-top: 1rem; \} \}/, 'nor in the way in a very small window');
    assert.match(css, /\n\.comfort-head\[data-under\] \{ box-shadow: 0 var\(--u\) 0 0 var\(--line\); \}/);
    assert.match(css, /\n\.comfort \.comfort-head h2 \{ container-type: inline-size; min-width: calc\(1\.125rem \* 4\.1\); \}\n\.comfort \.comfort-head h2 > span \{ display: block; font-size: min\(2rem, 100cqi \/ 4\.1\); \}/, 'Easier reading\'s title as big as the room beside Done has for "reading", and no smaller than the words under it');
    assert.match(css, /\n:root\[data-font="opendyslexic"\] \.comfort \.comfort-head h2 \{ min-width: calc\(1\.125rem \* 5\.1\); \}\n:root\[data-font="opendyslexic"\] \.comfort \.comfort-head h2 > span \{ font-size: min\(1\.4rem, 100cqi \/ 5\.1\); \}/, 'one row with Done in the widest letters too');
    assert.match(css, /\n\.comfort-lead \{ font-size: 1\.125rem;/, 'the words under it the size its floor is');
    assert.match(css, /\n\.comfort-head h2 \{ font-size: min\(2rem, 100cqi \/ 4\); \}/, 'and the other panels\' titles no bigger than the panel has room for, on a phone zoomed in');
    assert.match(css, /\n\.comfort-in \{[^}]*container-type: inline-size; \}/, 'that room the panel\'s own');
    assert.match(css, /\n {2}\.comfort \.pick \.f-opendyslexic \{ font-size: min\(1rem, \(100cqi - 2 \* var\(--u\) - 1\.5rem\) \/ 10\.4\); \}/, 'and "OpenDyslexic", one word in its own wide letters, as big as its card has room for');
    assert.match(readFileSync(root('site/js/main.js'), 'utf8'), /\nfor \(const panel of \['comfort', 'place', 'account'\]\) wake\(lineUnderHead, document\.getElementById\(panel\)\);/, 'the free account panel too, where the front door is on');
  });

  it('keeps Done or Close on its row, the panel\'s name taking two lines first', () => {
    // round P7 on a phone, Maureen: at the biggest letters Done went under Easier reading as it was pressed, top right to left
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.comfort-head \{ display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; \}/,
      'under it only where not even the name\'s longest word fits beside it, Menu in OpenDyslexic at its roomiest at 320 and 360');
    assert.match(css, /\n\.comfort-head h2 \{ flex: 1 1 0; text-wrap: balance; \}/, 'its row taken from its longest word, not all its words on one line');
  });

  it('never keeps the phone\'s Dark paper as chosen, and keeps a paper chosen on a dark phone, Cream too', () => {
    // round P21 on a phone: with nothing kept, a phone set to dark has Dark paper (boot.js); a choice made here always wins
    const dataset = { paper: 'night', paperFrom: 'phone' }, heard = {}, kept = [];
    let reset;
    const label = { getBoundingClientRect: () => ({ top: 0 }) };
    const dialog = {
      scrollTop: 0, addEventListener: (name, run) => { heard[name] = run; },
      querySelector: (selector) => (selector === '[data-comfort-reset]' ? { addEventListener: (name, run) => { reset = run; } } : null)
    };
    const pick = (name, value) => heard.change({ target: { name, value, closest: () => label } });
    const saved = Object.fromEntries(['document', 'localStorage', 'addEventListener', 'dispatchEvent'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
    try {
      Object.assign(globalThis, {
        document: { documentElement: { dataset }, getElementById: (id) => (id === 'comfort' ? dialog : null), querySelectorAll: () => [] },
        localStorage: { setItem: (key, value) => kept.push(JSON.parse(value)), removeItem: () => kept.push(null) }, addEventListener() {}, dispatchEvent() {}
      });
      startComfort();
      pick('size', '2');
      assert.deepEqual(kept.at(-1), { size: '2' }, 'the bigger letters kept, the phone\'s paper not');
      pick('paper', 'cream');
      assert.deepEqual(kept.at(-1), { size: '2', paper: 'cream' }, 'Cream, chosen, is kept, though it is the usual paper');
      assert.equal(dataset.paper, 'cream');
      assert.equal(dataset.paperFrom, undefined);
      reset();
      assert.equal(kept.at(-1), null, 'Put it all back keeps nothing, so the phone\'s dark is followed again');
      assert.deepEqual(dataset, {});
    } finally {
      for (const [key, was] of Object.entries(saved)) {
        if (was) Object.defineProperty(globalThis, key, was); else delete globalThis[key];
      }
    }
  });

  it('keeps a choice under the finger as its letters come, unless they have moved on in the panel by then', async () => {
    const heard = {}, dataset = {}, saved = Object.fromEntries(['document', 'localStorage', 'addEventListener', 'dispatchEvent'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
    let grown = 0, come;
    const dialog = { scrollTop: 0, addEventListener: (name, run) => { heard[name] = run; }, querySelector: (one) => (one === '[data-easier]' ? null : { addEventListener() {} }) }, label = { getBoundingClientRect: () => ({ top: 200 + grown - dialog.scrollTop }) };
    try {
      Object.assign(globalThis, {
        document: { documentElement: { dataset }, getElementById: (id) => (id === 'comfort' ? dialog : null), querySelectorAll: () => [], fonts: { get ready() { return new Promise((done) => { come = done; }); } } },
        localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, addEventListener() {}, dispatchEvent() {}
      });
      startComfort();
      for (const [moves, at] of [[() => {}, 240], [() => { heard.wheel(); dialog.scrollTop = 500; }, 500], [() => { heard.touchmove(); dialog.scrollTop = 90; }, 90]]) {
        Object.assign(dialog, { scrollTop: 0 });
        grown = 0;
        heard.change({ target: { name: 'font', value: 'opendyslexic', closest: () => label } });
        moves();
        grown = 240;   // the words above it in the new letters
        come();
        await new Promise((done) => { setImmediate(done); });
        assert.equal(dialog.scrollTop, at);
      }
    } finally {
      for (const [key, was] of Object.entries(saved)) { if (was) Object.defineProperty(globalThis, key, was); else delete globalThis[key]; }
    }
  });

  it('keeps what was chosen in another tab, and follows it there and back', () => {
    // two hunters, 24 Dec 2026: the biggest letters, chosen in one tab, went as blue paper was chosen in another
    const saved = Object.fromEntries(['document', 'localStorage', 'addEventListener', 'dispatchEvent'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
    let words = null, full = false;
    const localStorage = { getItem: () => words, setItem: (key, value) => { if (full) throw new Error('full'); words = value; }, removeItem: () => { words = null; } };
    const tab = () => {
      const dataset = {}, page = {}, panel = {}, ticked = {};
      let told = 0, reset;
      const dialog = { addEventListener: (name, run) => { panel[name] = run; }, querySelector: (which) => {
        if (which === '[data-easier]') return null;
        const [, name, value] = /name="(\w+)"\]\[value="(\w+)"/.exec(which) ?? [];
        return name ? { set checked(on) { ticked[name] = value; } } : { addEventListener: (_, run) => { reset = run; } };
      } };
      const on = (what) => {
        Object.assign(globalThis, { document: { documentElement: { dataset }, getElementById: () => dialog, querySelectorAll: () => [], fonts: { ready: Promise.resolve() } }, localStorage, addEventListener: (name, run) => { page[name] = run; }, dispatchEvent: () => { told++; } });
        what();
      };
      on(startComfort);
      const label = { getBoundingClientRect: () => ({ top: 0 }) };
      return {
        dataset, ticked, told: () => told, reset: () => on(() => reset()),
        pick: (name, value) => on(() => panel.change({ target: { name, value, closest: () => label } })),
        hear: (key = 'pixelreel-comfort') => on(() => page.storage({ key })), back: (persisted) => on(() => page.pageshow({ persisted }))
      };
    };
    try {
      const one = tab(), other = tab();
      one.pick('size', '3');
      one.pick('font', 'opendyslexic');
      other.pick('paper', 'blue');   // before it has heard of the letters
      assert.deepEqual(JSON.parse(words), { size: '3', font: 'opendyslexic', paper: 'blue' }, 'nothing chosen is lost');
      one.hear(); other.hear();
      assert.deepEqual([one.dataset, other.dataset], [{ size: '3', font: 'opendyslexic', paper: 'blue' }, { size: '3', font: 'opendyslexic', paper: 'blue' }]);
      assert.deepEqual([other.ticked.size, other.ticked.font, one.ticked.paper], ['3', 'opendyslexic', 'blue'], 'and ticked in the panel');
      const told = one.told();
      one.hear(); one.hear('pixelreel-place');
      assert.equal(one.told(), told, 'nothing is drawn again for nothing');
      other.pick('size', '1');
      one.back(false);
      assert.equal(one.dataset.size, '3');
      one.back(true);   // gone back to, as the browser kept it
      assert.equal(one.dataset.size, undefined, 'the usual letters chosen there are the usual here');
      other.reset(); one.hear(null);
      assert.deepEqual([words, one.dataset], [null, {}]);
      // a phone set to dark: its paper is its own, and another tab's choice of letters leaves it
      Object.assign(one.dataset, { paper: 'night', paperFrom: 'phone' });
      other.pick('size', '2'); one.hear();
      assert.deepEqual([one.dataset, JSON.parse(words)], [{ paper: 'night', paperFrom: 'phone', size: '2' }, { size: '2' }]);
      // nowhere to keep one: it lasts here, and is kept with the next that can be
      full = true; one.pick('space', '2'); one.back(true);
      assert.equal(one.dataset.space, '2');
      full = false; one.pick('motion', 'off');
      assert.deepEqual(JSON.parse(words), { size: '2', space: '2', motion: 'off' });
      words = '{oops'; one.pick('ruler', 'on');
      assert.deepEqual(JSON.parse(words), { ruler: 'on' }, 'nor is it stopped by what cannot be read');
    } finally {
      for (const [key, was] of Object.entries(saved)) {
        if (was) Object.defineProperty(globalThis, key, was); else delete globalThis[key];
      }
    }
  });

  it('keeps the choice pressed where it was as the panel\'s words grow above it, and again once chosen letters come', async () => {
    // round P7 on a phone, Maureen: Biggest went 240 pixels down the panel from under the finger that pressed it
    const dataset = {}, heard = {};
    let late = 0, letters;
    const dialog = { scrollTop: 0, addEventListener: (name, run) => { heard[name] = run; }, querySelector: (which) => (which === '[data-easier]' ? null : { addEventListener() {} }) };
    const label = { getBoundingClientRect: () => ({ top: (dataset.size === '3' ? 748 : 508) + late - dialog.scrollTop }) };
    const input = { name: 'size', value: '3', closest: (selector) => (selector === 'label' ? label : null) };
    const fonts = { get ready() { return new Promise((done) => { letters = done; }); } };
    const saved = Object.fromEntries(['document', 'localStorage', 'addEventListener', 'dispatchEvent'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
    try {
      Object.assign(globalThis, {
        document: { documentElement: { dataset }, getElementById: (id) => (id === 'comfort' ? dialog : null), querySelectorAll: () => [], fonts },
        localStorage: { setItem() {}, removeItem() {} }, addEventListener() {}, dispatchEvent() {}
      });
      startComfort();
      heard.change({ target: input });
      assert.equal(dataset.size, '3');
      assert.equal(dialog.scrollTop, 240, 'the panel goes up as far as the words above it grew');
      assert.equal(label.getBoundingClientRect().top, 508, 'so Biggest is where it was pressed');
      late = 30;   // the letters chosen come a moment later, and move it again
      letters();
      await new Promise((done) => setTimeout(done, 0));
      assert.equal(label.getBoundingClientRect().top, 508, 'and it is put back again');
    } finally {
      for (const [key, was] of Object.entries(saved)) {
        if (was) Object.defineProperty(globalThis, key, was); else delete globalThis[key];
      }
    }
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.comfort \{ overflow-anchor: none; \}/, 'the browser\'s own keeping would add to it');
  });

  it('has a line under it once anything has gone under it, and none when nothing has', () => {
    const marks = new Set(), heard = {};
    const head = { toggleAttribute: (name, on) => (on ? marks.add(name) : marks.delete(name)) };
    const dialog = { scrollTop: 0, querySelector: (selector) => (selector === '.comfort-head' ? head : null), addEventListener: (name, run, how) => { heard[name] = [run, how]; } };
    lineUnderHead(dialog);
    assert.deepEqual(heard.scroll[1], { passive: true });
    dialog.scrollTop = 40; heard.scroll[0]();
    assert.ok(marks.has('data-under'));
    dialog.scrollTop = 0; heard.scroll[0]();
    assert.ok(!marks.has('data-under'), 'back at the top');
    assert.doesNotThrow(() => lineUnderHead(null), 'a page with no such panel');
    assert.doesNotThrow(() => lineUnderHead({ querySelector: () => null }), 'or one with no head');
  });
});

describe('the words for Claude', () => {
  it('asks about a few words, or about a page when given a link', () => {
    assert.equal(askFor('  my   gas bill '), 'Make me a pixel reel about this: my gas bill');
    assert.equal(askFor('https://example.com/news/story'), 'Make me a pixel reel about this page: https://example.com/news/story');
    assert.equal(askFor('www.example.com/a'), 'Make me a pixel reel about this page: www.example.com/a');
    assert.equal(askFor('how https://example.com works'), 'Make me a pixel reel about this: how https://example.com works');
    assert.equal(askFor(''), 'Make me a pixel reel about this: my gas bill', 'with nothing typed, it shows an example');
  });

  it('says a reel that is made but that the player cannot read cannot be played, and offers nothing to pass on', () => {
    // "How bees make honey" as it was written on 11 Dec 2026, by a service from before a walk could not end where something
    // stands: its page showed a dark picture, Play did nothing, and Send it and Put it on my website were offered beside it
    const bees = JSON.parse(readFileSync(root('test/fixtures/bees-11-dec.json'), 'utf8'));
    assert.equal(readable({ format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'Kettle', caption: 'Boil it.' }] }), true);
    for (const reel of [bees, null, undefined, { title: 'No scenes' }]) assert.equal(readable(reel), false, JSON.stringify(reel)?.slice(0, 40));
    assert.deepEqual(CANNOT_PLAY, { sign: 'THIS REEL CANNOT PLAY', words: 'This reel cannot be played.' });
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    const nothing = /const nothingToPlay = \(sign, words\) => \{([\s\S]*?)\n {2}\};/.exec(watch)[1];
    assert.match(nothing, /for \(const send of sends\) send\.hidden = true;/, 'no Send it, no Put it on my website');
    assert.match(nothing, /root\.classList\.add\('is-sorry'\);/, 'and no buttons that would play it');
    assert.match(nothing, /say\(words\);/);
    const ready = /if \(play\.state === 'ready' && !started && !readable\(play\.reel\)\) \{([\s\S]*?)\n {4}\}/.exec(watch)[1];
    assert.match(ready, /#watch-keep, #watch-kept, #watch-again/, 'nor Save to Your reels');
    assert.match(ready, /nothingToPlay\(CANNOT_PLAY\.sign, CANNOT_PLAY\.words\);\n {6}return;/, 'and the page stops asking');
    assert.ok(watch.indexOf("!readable(play.reel)") < watch.indexOf('else begin(play, false);'), 'before the player is given it');
    assert.match(watch, /play\.state === 'recording' && play\.playable && readable\(play\.reel\)/, 'nor begun early');
  });

  it('gets a reel ready to play from its data and its recordings', () => {
    const reel = { format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'Kettle', caption: 'Boil it.', picture: { type: 'title', text: 'TEA' } }, { title: 'Cup', caption: 'Pour it.', say: 'Pour away.' }] };
    const show = showOf('tea', reel, { clips: [{ text: 'Pour away.', file: 'b.mp3', seconds: 7.5 }] }, '/r/x/audio/');
    assert.equal(show.reel.title, 'Tea');
    assert.equal(show.opens, 'title', 'it says what kind of picture it opens on');
    assert.deepEqual(show.durations, [4000, 7500], 'a recorded scene lasts as long as its clip; the other is a guess');
    assert.equal(show.clipFor(show.reel.scenes[1]).url, '/r/x/audio/b.mp3');
    assert.equal(showOf('tea', JSON.stringify(reel), null).clipFor(show.reel.scenes[1]), null, 'it takes the JSON as text too');
    assert.throws(() => showOf('bad', { title: 'No scenes' }, null), /problems/);
  });

  it('says how long a reel lasts in words', () => {
    assert.equal(lengthWords(39400), '39 seconds');
    assert.equal(lengthWords(60000), '1 minute');
    assert.equal(lengthWords(76000), '1 minute 16');
    assert.equal(lengthWords(75900), '1 minute 15', 'whole seconds, as the clock in the player counts them');
    assert.equal(lengthWords(125000), '2 minutes 5');
    // and on the key that plays it, as somebody says it
    assert.deepEqual([44000, 59900, 60000, 63000, 75000, 104000, 105000, 125000, 185000].map(lengthSaid), ['44 seconds', '59 seconds', '1 minute', '1 minute', '90 seconds', '90 seconds', '2 minutes', '2 minutes', '3 minutes']);
  });
});

describe('Find a reel, on Your reels', () => {
  const page = readFileSync(root('site/pages/yours.html'), 'utf8'), css = readFileSync(root('site/css/site.css'), 'utf8'), mine = readFileSync(root('site/js/mine.js'), 'utf8');

  it('is one line to write in, over the list, named for a screen reader', () => {
    assert.match(page, /id="mine-edit" data-room="Rename or delete"><span>Rename or delete<\/span><\/button>\s*<!--[\s\S]*?-->\s*<form class="mine-find" id="mine-find" role="search">\s*<input class="mine-find-box" id="mine-find-box" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" maxlength="80" aria-label="Find a reel" placeholder="Find a reel">\s*<\/form>\s*<\/div>\s*<p class="sr-only" id="mine-said" role="status"><\/p>\s*<div class="mine" id="mine" hidden>\{\{doorstayed\}\}\s*<p class="mine-found" id="mine-found" hidden>None of your reels is called that\.<\/p>\s*<ul class="posters mine-list"/);
    assert.equal(page.match(/<p class="mine-found" id="mine-found" hidden>([^<]+)</)[1], foundWords(0), 'the page and the screen reader are told the same');
  });

  it('is there only with many reels, from before the page is drawn', () => {
    assert.match(css, /\n\.mine-find \{ display: none; [^}]*\}\n:root\[data-many\] \.mine-find \{ display: block; \}/);
    assert.match(readFileSync(root('site/js/boot.js'), 'utf8'), /if \(kept\.length >= 7\) root\.dataset\.many = 'yes';/);
    assert.equal(FIND_FROM, 7, 'boot.js counts as mine.js does');
    assert.match(mine, /if \(many\) document\.documentElement\.dataset\.many = 'yes';\n {4}else \{ delete document\.documentElement\.dataset\.many; if \(findBox\) findBox\.value = ''; \}/, 'and goes, emptied, once reels are deleted down to few');
  });

  it('moves the posters without drawing them again, and narrows a list drawn again (a rename, a delete) too', () => {
    assert.match(mine, /names = \(item\) => \[item\.called, item\.querySelector\('\.poster-title'\)\?\.textContent \?\? ''\]\.filter\(\(name\) => findsReel\(name, sought\)\);\n {4}const finds = sought \? reels\.filter\(\(item\) => names\(item\)\.length\) : \[\];/, 'by its name on the page too, which a browser that translates it changes');
    assert.match(mine, /const best = finds\.map\([^\n]+\n {6}if \(place\) best\.splice\(told\.found, 0, place\);\n {6}list\.replaceChildren\(\.\.\.best\);/);
    assert.match(mine, /\n {4}narrow\(\);\n {2}\}\n {2}draw\(\);/);
  });

  it('is drawn as the box a reel is renamed in, its hint in the soft ink that can be read', () => {
    assert.match(css, /\n\.mine-find-box \{ display: block; width: 100%; min-height: 3\.25rem; padding: 0\.6rem 0\.8rem; font: 500 1\.25rem\/1\.4 var\(--font\); letter-spacing: var\(--tracking\); color: var\(--ink\); background: var\(--card\); border: var\(--u\) solid var\(--line\); border-radius: 0; \}\n\.mine-find-box::placeholder \{ color: var\(--ink-soft\); opacity: 1; \}/);
  });
});

describe('a poster pressed in Your reels', () => {
  // overnight round 2, someone with a dozen reels: a poster has a Play in its foot, but pressing it opened the reel's page
  // with another Play to press, two presses for every reel watched, where an example's poster on the home page plays at one
  const session = () => {
    const kept = new Map();
    return { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k), kept };
  };
  const ID = 'abcdefghijklmnopqrstuv', OTHER = 'ABCDEFGHIJKLMNOPQRSTUV';

  it('is noted for the move to the reel\'s page, and asked of once', () => {
    const s = session();
    assert.equal(askedToPlay(s, ID, 1000), false, 'nothing pressed');
    askToPlay(s, ID, 1000);
    assert.deepEqual(JSON.parse(s.kept.get(ASKED_TO_PLAY)), { id: ID, at: 1000 });
    assert.equal(askedToPlay(s, ID, 1400), true);
    assert.equal(s.kept.has(ASKED_TO_PLAY), false, 'the note is gone once read');
    assert.equal(askedToPlay(s, ID, 1500), false, 'so the page loaded again waits for Play');
  });

  it('is for that reel only, and only for the moment its page takes to come', () => {
    const s = session();
    askToPlay(s, ID, 1000);
    assert.equal(askedToPlay(s, OTHER, 1100), false, 'another reel\'s page');
    assert.equal(s.kept.has(ASKED_TO_PLAY), false, 'and the note does not wait for the right one');
    askToPlay(s, ID, 1000);
    assert.equal(askedToPlay(s, ID, 1000 + ASKED_MS), false, 'too long ago');
    askToPlay(s, ID, 5000);
    assert.equal(askedToPlay(s, ID, 4000), false, 'a clock put back');
    assert.equal(ASKED_MS, 15000);
  });

  it('asks nothing of a browser that keeps nothing, or keeps something else there', () => {
    const refuses = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() {} };
    assert.doesNotThrow(() => askToPlay(refuses, ID));
    assert.equal(askedToPlay(refuses, ID), false);
    assert.doesNotThrow(() => askToPlay(null, ID));
    assert.equal(askedToPlay(null, ID), false);
    for (const junk of ['{', '"yes"', '{"id":7}', `{"id":"${ID}"}`, `{"id":"${ID}","at":"now"}`]) {
      const s = session();
      s.setItem(ASKED_TO_PLAY, junk);
      assert.equal(askedToPlay(s, ID, 1000), false, junk);
    }
  });

  it('plays only where the browser lets a sound start with no press on the page itself', async () => {
    const player = (play) => Object.assign(Object.create(ReelPlayer.prototype), { audio: { src: '', play } });
    const yes = player(() => Promise.resolve());
    assert.equal(await yes.soundAllowed(), true);
    assert.equal(yes.audio.src, '/site/art/silence.mp3', 'asked with a sound that is none');
    assert.equal(await player(() => Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' }))).soundAllowed(), false, 'a page opened cold from a link');
    assert.equal(await player(() => { throw new Error('no'); }).soundAllowed(), false);
    assert.equal(await player(() => undefined).soundAllowed(), true, 'an old browser, whose play() promises nothing, plays');
  });

  it('plays the reel as its page comes, unless Play was pressed first or the reel was still being made', () => {
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(watch, /try \{ pressed = askedToPlay\(sessionStorage, id\); \}/);
    assert.match(watch, /const mayPlay = pressed \? player\.soundAllowed\(\) : Promise\.resolve\(false\);/, 'asked while the reel is fetched');
    assert.match(watch, /const go = \(\) => \{ if \(player\.intro && !player\.player\?\.playing\) player\.start\(\); \};\n[^\n]*\n {4}if \(player\.pressed\) player\.playPressed\(\);[^\n]*\n[^\n]*\n {4}else if \(asked && !document\.hidden\) chime\(\);\n {4}else if \(pressed && !waited\) mayPlay\.then\(\(yes\) => \{ if \(yes\) come\(\); \}\);/);
  });

  it('shows no Play for the moment before it starts: the page is marked before it is drawn, and unmarked as soon as it is known', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8'), watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(css, /html\[data-asked\] \.watch \.reel-big \{ visibility: hidden; \}/);
    assert.match(watch, /mayPlay\.then\(\(may\) => \{ if \(!may\) unasked\(\); \}\);/, 'the browser will not: Play is back at once');
    assert.match(watch, /else if \(pressed\) mayPlay\.then\(\(yes\) => \{ if \(yes\) \(document\.hidden \|\| watched\(touched, performance\.now\(\)\) \? come\(\) : chime\(\)\); \}\);/, 'and where the reel is ready before the browser has answered, it starts when it does');
    assert.match(watch, /mayPlay\.then\(unasked\);/, 'started, or waiting after all');
  });
});

describe('Play, pressed before its reel has come', () => {
  /** A player whose reel is still on its way, on a page where `come` brings it. */
  const waiting = (state = '') => {
    const on = new Set(state ? [state] : []);
    const r = Object.assign(Object.create(ReelPlayer.prototype), {
      root: { classList: { toggle: (name, yes) => { if (yes) on.add(name); else on.delete(name); }, contains: (name) => on.has(name) }, matches: (names) => names.split(', ').some((name) => on.has(name.slice(1))) },
      big: { lastElementChild: { textContent: 'Play' } }, live: { textContent: '' }, title: { textContent: 'The gas meter' }, said: [],
      audio: { src: '', plays: 0, play() { this.plays++; return Promise.resolve(); } },
      player: null, intro: true, pressed: false, tellScene() { this.live.textContent = 'Scene 1 of 7.'; }, fillOnItsSide() {}, stop() {}, hearSound() {}, setWords(list) { this.said = list; }, seek: {},
      come() { this.player = { plays: 0, playing: false, state: {}, play() { this.playing = true; this.plays++; }, pause() { this.playing = false; } }; }
    });
    return { r, says: () => [r.big.lastElementChild.textContent, on.has('is-pressed')] };
  };
  const key = (key) => ({ key, target: null, stopped: false, preventDefault() { this.stopped = true; } });

  it('is heard, shown and kept, and the reel plays once as it comes, however it was pressed', () => {
    for (const [how, press] of Object.entries({ 'the big Play': (r) => r.start(), 'the Play key': (r) => r.toggle(), 'the picture': (r) => r.toggleShown(), Space: (r) => { const e = key(' '); r.keyed(e); assert.ok(e.stopped, 'the page stays where it is'); } })) {
      const { r, says } = waiting();
      press(r);
      assert.deepEqual([...says(), r.live.textContent], [PRESSED.button, true, PRESSED.told], how);
      assert.deepEqual([r.audio.src, r.audio.plays], ['/site/art/silence.mp3', 1], 'the sound is started in the press, for an iPhone');
      press(r);
      assert.equal(r.audio.plays, 1, 'pressed again, nothing more');
      r.come();
      r.playPressed();
      assert.deepEqual([r.player.plays, r.intro, r.pressed, says()[1], r.live.textContent], [1, false, false, false, 'Scene 1 of 7.'], how);
      r.playPressed();
      assert.equal(r.player.plays, 1, 'played once');
    }
  });

  it('leaves a reel nobody pressed waiting for Play', () => {
    const { r } = waiting();
    r.come();
    r.playPressed();
    assert.deepEqual([r.player.plays, r.intro], [0, true]);
    for (const other of ['ArrowRight', 'm', 'f', 'Escape', 'x']) {
      const { r: late, says } = waiting(), e = key(other);
      late.keyed(e);
      assert.deepEqual([says(), e.stopped], [['Play', false], false], other);
    }
  });

  it('is not taken while the reel is made or cannot play, and Space still moves the page', () => {
    for (const state of ['is-waiting', 'is-sorry']) {
      const { r, says } = waiting(state), e = key(' ');
      r.toggleShown();
      r.keyed(e);
      assert.deepEqual([says(), r.audio.plays, e.stopped], [['Play', false], 0, false], state);
    }
  });

  it('is let go when something else on the page talks first', () => {
    const { r: one, says } = waiting(), { r: other, says: otherSays } = waiting();
    addTalker(one); addTalker(other);
    one.start();
    other.start();
    assert.deepEqual([says(), otherSays()], [['Play', false], [PRESSED.button, true]]);
    one.come();
    one.playPressed();
    assert.equal(one.player.plays, 0);
    other.dropPress();
  });

  it('says why when the reel does not come, and Play pressed again asks for it again', async () => {
    const was = [globalThis.fetch, console.error], { r, says } = waiting();
    let asked = 0;
    globalThis.fetch = async () => { asked++; throw new TypeError('Failed to fetch'); };
    console.error = () => {};
    Object.assign(r, { open() { this.come(); } });
    try {
      r.start();
      await assert.rejects(r.load('lost-on-the-way'), TypeError);
      assert.deepEqual([says(), r.said, r.title.textContent], [['Play', false], [unreached(true)], 'The gas meter'], 'never the browser\'s own words, and the reel keeps its name');
      const first = asked;
      r.start();
      assert.deepEqual(says(), [PRESSED.button, true]);
      await new Promise((done) => setImmediate(done));
      assert.ok(asked > first, 'asked for again');
      assert.deepEqual(says(), ['Play', false]);
      const reel = readFileSync(root('reels/pension-letter/reel.json'), 'utf8');
      globalThis.fetch = async (path) => (path.endsWith('reel.json') ? new Response(reel) : new Response('', { status: 404 }));
      r.start();
      await new Promise((done) => setTimeout(done, 20));
      assert.equal(r.player?.plays, 1, 'and it plays as it comes');
    } finally { [globalThis.fetch, console.error] = was; }
  });

  // two readers of the code, 25 Dec 2026: the test above began with no reel in the player, and the theatre has one player for every reel on its page
  it('and so is the second reel opened in the same player: Play never plays the first in its place', async () => {
    const was = [globalThis.fetch, console.error], { r, says } = waiting();
    let asked = 0;
    globalThis.fetch = async () => { asked++; throw new TypeError('Failed to fetch'); };
    console.error = () => {};
    r.come();   // the first, played and closed
    const first = r.player;
    try {
      const coming = r.load('the-second');
      r.start();
      assert.deepEqual([first.plays, says()], [0, [PRESSED.button, true]], 'pressed while it is on its way, it is kept for it');
      await assert.rejects(coming, TypeError);
      const had = asked;
      r.start();
      await new Promise((done) => setImmediate(done));
      assert.deepEqual([first.plays, asked > had], [0, true], 'and pressed under the sorry, it is asked for again');
    } finally { [globalThis.fetch, console.error] = was; }
  });
});

describe('a reel\'s next voice', () => {
  it('is fetched as soon as Play is pressed on scene 1, so scene 2 follows it without a stop', () => {
    // On Slow 4G every reel stood about a second at scene 2: scene 1 is shown before Play is
    // pressed, and the next scene's voice was asked for only as a scene came (bug hunt on phones, 12 Dec 2026)
    const scenes = ['One', 'Two', 'Three'].map((say) => ({ title: say, caption: say, say }));
    const clips = { One: { url: 'audio/one.mp3' }, Two: { url: 'audio/two.mp3' }, Three: { url: 'audio/three.mp3' } };
    const fetched = [], quiet = () => {};
    const was = [globalThis.document, globalThis.matchMedia, globalThis.Audio];
    globalThis.document = { documentElement: { dataset: {} } };
    globalThis.matchMedia = () => ({ matches: false, addEventListener: quiet });
    globalThis.Audio = class { set src(url) { fetched.push(url); } };
    try {
      const r = Object.assign(Object.create(ReelPlayer.prototype), {
        show: { reel: { title: 'Three scenes', intro: '', scenes }, clipFor: (scene) => clips[scene.say] },
        shown: -1, intro: true, played: false, wasEnded: false, begun: new Map(), owed: new Set(), late: new Map(), righting: null, warmed: new Set(), allWords: false, held: [], lastT: 0, scrubbing: false,
        live: { textContent: '' }, playKey: { children: [] }, nextKey: { setAttribute: quiet, removeAttribute: quiet }, big: { hidden: false, lastElementChild: {} },
        root: { dataset: {}, classList: { toggle: quiet } }, title: {}, end: null,
        tell: quiet, tellScene: quiet, showTurn: quiet, showSound: quiet, nextRests: () => false, keepKeys: quiet, markEndOver: quiet,
        showWords: quiet, tellPhone: quiet, keepAwake: quiet, paintProgress: quiet, wake: quiet, onEnd: quiet,
      });
      const at = (index, started) => r.changed({ index, started, playing: started, ended: false, muted: false });
      at(0, false);
      assert.deepEqual(fetched, [], 'nothing before Play: the page may never be played');
      at(0, true);
      assert.deepEqual(fetched, ['audio/two.mp3'], 'Play pressed on scene 1: scene 2\'s voice is asked for then, not as scene 2 comes');
      at(0, true);
      assert.deepEqual(fetched, ['audio/two.mp3'], 'once');
      at(1, true);
      assert.deepEqual(fetched, ['audio/two.mp3', 'audio/three.mp3'], 'and each next one as a scene comes');
      at(2, true);
      assert.equal(fetched.length, 2, 'none after the last');
    } finally {
      [globalThis.document, globalThis.matchMedia, globalThis.Audio] = was;
    }
  });
});

describe('the keys of a reel', () => {
  it('are a video page\'s: Space or K plays and pauses, the arrows move a scene, M the sound, F the screen', () => {
    assert.equal(keyAsks({ key: ' ' }), 'toggle');
    assert.equal(keyAsks({ key: 'k' }), 'toggle');
    assert.equal(keyAsks({ key: 'K' }), 'toggle');
    assert.equal(keyAsks({ key: 'ArrowRight' }), 'next');
    assert.equal(keyAsks({ key: 'ArrowLeft' }), 'back');
    assert.equal(keyAsks({ key: 'm' }), 'sound');
    assert.equal(keyAsks({ key: 'F' }), 'full');
    assert.equal(keyAsks({ key: 'Escape' }), null, 'Escape is the page\'s, unless the reel is laid over it');
    assert.equal(keyAsks({ key: 'Escape' }, { filling: true }), 'leave');
    assert.equal(keyAsks({ key: ' ' }, { onButton: true }), null, 'Space on a button presses the button');
    assert.equal(keyAsks({ key: 'k' }, { onButton: true }), 'toggle');
    for (const held of ['altKey', 'ctrlKey', 'metaKey']) assert.equal(keyAsks({ key: 'f', [held]: true }), null, `${held} is the browser's`);
    for (const key of ['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'x', '']) assert.equal(keyAsks({ key }), null, key);
    assert.equal(keyAsks(), null);
  });

  /** A player with nothing behind it but what a key reaches, and a note of what each key did. */
  const keyed = ({ playing = true, filling = false, full = true } = {}) => {
    const did = [];
    const r = Object.assign(Object.create(ReelPlayer.prototype), {
      did, seek: {}, held: [], heldDown: heldKeys(), fullKey: full ? {} : null, player: playing === null ? null : {}, toggleSound: () => did.push('sound'),
      root: { classList: { contains: (cls) => cls === 'is-filling' && filling }, contains: (el) => el?.inside === true },
      toggleShown: () => did.push('toggle'), onward: () => did.push('next'), backward: () => did.push('back'), toggleFull: () => did.push('full')
    });
    return r;
  };
  const press = (r, key, target = {}, more = {}) => {
    const e = { key, target, prevented: false, stopped: false, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; }, ...more };
    r.keyed(e);
    return e;
  };

  it('do what they say, and Space moves the page no further', () => {
    const r = keyed();
    assert.equal(press(r, ' ').prevented, true);
    press(r, 'k'); press(r, 'ArrowRight'); press(r, 'ArrowLeft'); press(r, 'm'); press(r, 'f');
    assert.deepEqual(r.did, ['toggle', 'toggle', 'next', 'back', 'sound', 'full']);
    assert.equal(press(r, 'm').prevented, false);
    assert.equal(press(r, 'x').prevented, false, 'any other key is left as it was');
  });

  it('are left alone, as its picture and strip are, while a line of the reel is typed', () => {
    const r = keyed();
    r.canvas = {};
    r.lock(true);
    assert.equal(press(r, ' ').prevented, false);
    press(r, 'ArrowRight');
    assert.deepEqual([r.did, r.canvas.inert, r.seek.inert, r.fullKey.inert], [[], true, true, true]);
    r.lock(false);
    press(r, 'k');
    assert.deepEqual([r.did, r.canvas.inert, r.seek.inert, r.fullKey.inert, r.held], [['toggle'], false, false, false, []]);
  });

  // 23 Dec 2026: measured with the box in it, the player stood up to 112 pixels too tall for a tenth of a second as the box went, and a small laptop's page was laid out another way
  it('hold the room round a line still while it is typed, and have it measured once, as the box goes', () => {
    const held = [];
    const r = { locked: true, begun: new Map(), owed: new Set(), player: { state: {} }, show: { reel: { scenes: [{}] } }, takeClips() {}, changed() {}, wake() {}, holdCaption: () => held.push('held') };
    ReelPlayer.prototype.takeScenes.call(r, [{ say: 'Tuesday' }], []);
    assert.deepEqual([held, r.show.reel.scenes], [[], [{ say: 'Tuesday' }]]);
    r.locked = false;
    ReelPlayer.prototype.takeScenes.call(r, [{ say: 'Monday' }], []);
    assert.deepEqual(held, ['held']);
    assert.match(readFileSync(root('site/js/line.js'), 'utf8'), /\n {4}typing\(false\);\n {4}mark\(\);\n {4}player\.fitScreen\(\);/, 'what it says is there by then');
  });

  it('leave Space to a button it is on, the bar to its own arrows, and a reel that has not come alone', () => {
    const r = keyed();
    const onButton = { closest: (selector) => (/\bbutton\b/.test(selector) ? {} : null) };
    assert.equal(press(r, ' ', onButton).prevented, false);
    press(r, 'ArrowRight', r.seek);
    assert.deepEqual(r.did, []);
    const none = keyed({ playing: null });
    none.root.matches = (names) => names.includes('.is-waiting');
    assert.equal(press(none, ' ').prevented, false, 'Space still moves the page while the reel is made');
    assert.deepEqual(none.did, []);
    const plain = keyed({ full: false });
    press(plain, 'f');
    assert.deepEqual(plain.did, [], 'no key to fill the screen, no F');
    const over = keyed({ filling: true }), escape = press(over, 'Escape');
    assert.deepEqual([over.did, escape.prevented, escape.stopped], [['full'], true, true], 'Escape leaves a reel laid over the page, and goes no further');
  });

  // overnight round 1, a first visit on a laptop: on a made reel's page Space, K, the arrows, M and F did nothing until
  // the player had been clicked, where a video's page plays on Space wherever the keyboard is
  it('work wherever on a reel\'s own page the keyboard is, but not while someone writes, in a panel, or handled already', () => {
    const was = globalThis.document;
    let heard = null;
    globalThis.document = { addEventListener: (type, fn) => { assert.equal(type, 'keydown'); heard = fn; } };
    const r = keyed();
    try { r.takePageKeys(); } finally { globalThis.document = was; }
    const key = (target, more) => heard({ key: 'k', target, defaultPrevented: false, preventDefault() {}, stopPropagation() {}, ...more });
    key({ closest: () => null });
    assert.deepEqual(r.did, ['toggle'], 'on the page itself, a link, a heading');
    key({ inside: true, closest: () => null });
    assert.deepEqual(r.did, ['toggle'], 'in the player, its own listener has it: not twice');
    key({ closest: (selector) => { assert.match(selector, /textarea.*dialog/); return {}; } });
    assert.deepEqual(r.did, ['toggle'], 'a K written in My notes is a K');
    key({ closest: () => null }, { defaultPrevented: true });
    assert.deepEqual(r.did, ['toggle']);
  });

  it('are taken from the whole page on a made reel\'s page and an example\'s, and nowhere else', () => {
    assert.match(readFileSync(root('site/js/watch.js'), 'utf8'), /const player = new ReelPlayer\(root\)[^\n]*\n {2}player\.takePageKeys\(\);/);
    assert.match(readFileSync(root('site/js/main.js'), 'utf8'), /if \(root\.closest\('section\.watch'\)\) player\.takePageKeys\(\);/);
    assert.doesNotMatch(readFileSync(root('site/js/theatre.js'), 'utf8'), /takePageKeys/);
    for (const page of ['reel', 'watch']) assert.match(readFileSync(root(`site/pages/${page}.html`), 'utf8'), /<section class="watch sky"/, page);
  });
});

describe('a press on the picture that pauses a reel or plays it on', () => {
  // overnight round 3, a child of eight who taps things: a tap on the picture stopped it with nothing there to say why,
  // the only sign the Play key under it turning gold, out of sight with the reel filling the screen
  it('shows which it did on the picture, as a video\'s page does', () => {
    assert.equal(pulseFor({}, false), 'pause');
    assert.equal(pulseFor({}, true), 'play');
  });

  it('shows nothing for the press that starts the reel, or starts it again, or where pictures are held still', () => {
    assert.equal(pulseFor({ intro: true }, true), null, 'the big Play it pressed is the sign');
    assert.equal(pulseFor({ ended: true }, true), null);
    assert.equal(pulseFor({ still: true }, false), null, 'Still, in Easier reading, or a device that asks for less motion');
    assert.equal(pulseFor(undefined, true), 'play');
  });

  /** A player with a reel part-way through, and a note of the marks it showed. */
  const part = ({ playing = true, intro = false, ended = false, still = false } = {}) => {
    const was = [globalThis.matchMedia, globalThis.document];
    globalThis.matchMedia = () => ({ matches: still });
    globalThis.document = { documentElement: { dataset: {} } };
    const r = Object.assign(Object.create(ReelPlayer.prototype), {
      shown: [], intro, player: { playing, ended, pause() { this.playing = false; } },
      start() { this.intro = false; this.player.playing = true; this.player.ended = false; }, pulse(mark) { this.shown.push(mark); }
    });
    return { r, done: () => { [globalThis.matchMedia, globalThis.document] = was; } };
  };

  it('is shown by a press on the picture and by Space or K, each time', () => {
    const { r, done } = part();
    try {
      r.toggleShown(); r.toggleShown(); r.toggleShown();
      assert.deepEqual(r.shown, ['pause', 'play', 'pause']);
      const first = part({ playing: false, intro: true });
      first.r.toggleShown();
      assert.deepEqual([first.r.shown, first.r.player.playing], [[], true], 'the first press plays, with no mark');
      const over = part({ playing: false, ended: true });
      over.r.toggleShown();
      assert.deepEqual(over.r.shown, []);
      const none = Object.assign(Object.create(ReelPlayer.prototype), { player: null, shown: 0, keepPress() { this.shown++; } });
      none.toggleShown();
      assert.equal(none.shown, 1, 'a reel that has not come keeps the press, with no mark');
    } finally { done(); }
    const code = readFileSync(root('site/js/player.js'), 'utf8');
    assert.match(code, /this\.canvas\.onclick = \(e\) => \{ if \(!secondOfTwo\(e\) && !this\.swiped\) this\.toggleShown\(\); \};/);
    assert.match(code, /if \(asks === 'toggle'\) this\.toggleShown\(\);/);
    assert.match(code, /this\.playKey\.onclick = \(e\) => \{ if \(!secondOfTwo\(e\)\) this\.toggle\(\); \};/, 'the Play key says what it did itself');
  });

  it('is a square of night with its mark in cream, there for a moment and gone, taking no press and said to no screen reader', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8'), code = readFileSync(root('site/js/player.js'), 'utf8');
    assert.match(css, /\n\.reel-pulse \{ position: absolute; left: 50%; top: 50%; z-index: 2; display: grid; place-items: center; width: 4rem; height: 4rem; margin: -2rem 0 0 -2rem; color: var\(--cream\); background: var\(--night\); pointer-events: none; opacity: 0;\n/);
    assert.match(css, /\n\.reel-pulse\.is-on \{ animation: reel-pulse 0\.6s steps\(6, end\) both; \}\n@keyframes reel-pulse \{ 0%, 50% \{ opacity: 1; \} 100% \{ opacity: 0; \} \}/);
    assert.equal(PULSE_MS, 600, 'as long as site.css takes over it');
    assert.match(code, /this\.pulseMark\.setAttribute\('aria-hidden', 'true'\);/);
  });
});

describe('the sound switched off, kept for the next reel', () => {
  // overnight rounds 2 and 4, someone who makes dozens in an office and a teenager on a bus: the sound was on again with every
  // reel and every visit, to be switched off before each Play
  const store = (kept = {}) => ({ kept, getItem: (key) => kept[key] ?? null, setItem: (key, value) => { kept[key] = value; }, removeItem: (key) => { delete kept[key]; } });
  const refuses = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); }, removeItem() { throw new Error('no'); } };

  it('is kept on the device as off, and forgotten when switched on again', () => {
    const storage = store();
    assert.equal(soundKeptOff(storage), false, 'on, with nothing kept');
    keepSound(storage, true);
    assert.deepEqual(storage.kept, { 'pixelreel-sound': 'off' });
    assert.equal(soundKeptOff(storage), true);
    keepSound(storage, false);
    assert.deepEqual(storage.kept, {}, 'nothing is kept with the sound on');
    assert.equal(soundKeptOff(store({ 'pixelreel-sound': 'on' })), false);
    assert.doesNotThrow(() => { keepSound(refuses, true); keepSound(null, true); }, 'a browser that keeps nothing');
    assert.equal(soundKeptOff(refuses), false);
    assert.equal(soundKeptOff(null), false);
  });

  it('has words before Play that promise no sound, as long as the ones that do, so they take the same room', () => {
    assert.equal(HUSHED, 'The sound is off. Use Next and Back any time.');
    assert.equal(HUSHED.length, INTRO.length);
    assert.equal(keepStarts(HUSHED), 'The sound is off. Use\u00a0Next and Back any time.', 'broken between sentences as those are');
    assert.equal(HUSHED.split('. ')[1], INTRO.split('. ')[1], 'what the keys do, said the same');
  });

  it('has them on the page from the first, beside words that promise sound, and beside no others', () => {
    const words = (html) => /<div class="reel-words" aria-hidden="true">([\s\S]*?)<\/div>/.exec(html)[1];
    const example = words(playerHtml('volcano'));
    assert.match(example, /^<p class="on" data-loud>Sound will start\.<span class="by-keys"> Use\u00a0Next and Back any time\.<\/span><\/p><p>/);
    assert.match(example, /<p data-hush>The sound is off\.<span class="by-keys"> Use\u00a0Next and Back any time\.<\/span><\/p>$/, 'last, so every line of the reel keeps its place');
    assert.equal(example.match(/data-hush/g).length, 1);
    assert.match(words(playerHtml()), /data-loud.*data-hush/, 'a made reel\'s page, until its reel has come');
    assert.doesNotMatch(words(playerHtml('pixel-reel')), /data-loud|data-hush/, 'a reel\'s own words before Play are its own');
    assert.doesNotMatch(words(playerHtml(null, { waiting: { state: 'writing', who: 'Peter' } })), /data-loud|data-hush/, 'nor is the wait about sound');
    const player = readFileSync(root('site/js/player.js'), 'utf8');
    assert.match(player, /if \(first && list\[0\] === INTRO\) \{\n {6}first\.setAttribute\('data-loud', ''\);/, 'the player writes them so too');
    assert.match(player, /for \(const \[p, line\] of \[\[first, INTRO\], \[quiet, HUSHED\]\]\) \{\n {8}const \[said, keys\] = beforeKeys\(keepStarts\(line\)\);\n {8}p\.replaceChildren\(said, Object\.assign\(document\.createElement\('span'\), \{ className: 'by-keys', textContent: keys \}\)\);\n {6}\}\n {6}quiet\.setAttribute\('data-hush', ''\);\n {6}this\.words\.append\(quiet\);/);
  });

  it('shows them, and Turn sound on on the key, by the page\'s mark alone, so they are right before any script wakes', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\nhtml\[data-sound="off"\] \.reel-sound > span:first-child \{ visibility: hidden; \}\nhtml\[data-sound="off"\] \.reel-sound > span:last-child \{ visibility: visible; \}\n/);
    assert.match(css, /\nhtml\[data-sound="off"\] \.reel-words > p\.on\[data-loud\] \{ visibility: hidden; \}\nhtml\[data-sound="off"\] \.reel-words:has\(> p\.on\[data-loud\]\) > p\[data-hush\] \{ visibility: visible; \}\n/, 'only while the first words are the ones showing');
    assert.match(playerHtml(), /<button class="reel-sound" type="button"><span class="on"><svg class="ico"[^>]*><path d="[^"]+"\/><\/svg>Turn <span>sound off<\/span><\/span><span><svg class="ico"[^>]*><path d="[^"]+"\/><\/svg>Turn <span>sound on<\/span><\/span><\/button>/, 'what a press does, the second Turn sound on, each after a picture of the sound as it is, all but its first word in a part that can go under it; no aria-pressed against its words');
  });

  it('are no line of the reel\'s: each scene\'s words keep their place, and the last is still the wait for a line', () => {
    const line = (hush = false) => ({ on: false, hasAttribute: (name) => hush && name === 'data-hush', classList: { on: false, toggle(cls, on) { this.on = on; } } });
    const children = [line(), line(), line(), line(), line(true)];
    const r = Object.assign(Object.create(ReelPlayer.prototype), { words: { children }, intro: false, live: { textContent: '' }, narrator: { lastSource: 'clip' }, show: { coming: true } });
    assert.equal(r.lines.length, 4);
    r.showWords({ playing: true, index: 1, ended: false });
    assert.deepEqual(children.map((p) => p.classList.on), [false, false, true, false, false], 'the second scene\'s');
    r.narrator.lastSource = 'waiting';
    r.showWords({ playing: true, index: 1, ended: false });
    assert.deepEqual(children.map((p) => p.classList.on), [false, false, false, true, false], 'the wait for a line, the last of the reel\'s');
  });

  it("says at a made reel's end what it taught and what it was made from, in place of its last scene's words", () => {
    // every marker who saw a reel's end called it plain, and one wanted "a one-line answer to keep" (flow round 1216c)
    const line = (on = false) => ({ hasAttribute: () => false, classList: { on, toggle(cls, now) { this.on = now; } } });
    const children = [line(), line(), line(), line()];
    const r = Object.assign(Object.create(ReelPlayer.prototype), { words: { children }, intro: false, live: { textContent: '' }, narrator: { lastSource: 'clip' }, show: {}, endLine: children[3] });
    r.showWords({ playing: false, index: 1, ended: true });
    assert.deepEqual(children.map((p) => p.classList.on), [false, false, false, true], 'what the end says');
    r.endLine = null;
    r.showWords({ playing: false, index: 1, ended: true });
    assert.deepEqual(children.map((p) => p.classList.on), [false, false, false, false], 'or nothing, where the page knows nothing of it');
    const player = readFileSync(root('site/js/player.js'), 'utf8');
    assert.match(player, /this\.live\.textContent = this\.endLine\?\.textContent \? `The end\. \$\{this\.endLine\.textContent\}` : 'The end\.';/, 'said to a screen reader too');
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\n\.reel-words > p\[data-end\] :is\(\.end-label, \.end-from\) \{ color: var\(--mist\); \}\n/);
  });

  it("says what it taught and what it was made from as whoever is looking would, and nothing where its page knows neither", () => {
    const taught = 'Cold slows a battery, so it shows less.';
    // a question's reel says what it taught as its answer, and not "From your question.", which read as a label left over
    // (flow round 1216d)
    assert.deepEqual(endOf({ taught, from: { what: 'question' } }, true), { label: 'Your answer:', taught, from: '' });
    assert.deepEqual(endOf({ taught, from: { what: 'question' } }), { label: 'The answer:', taught, from: '' }, 'to whoever was sent it, who did not ask it');
    // strangers F3, 23 Dec 2026: a shop's spring offer, and "the water cycle, for year 4", both ended "Your answer:"
    for (const maker of [true, false]) assert.deepEqual(endOf({ taught, from: { what: 'question', asked: false } }, maker), { label: '', taught, from: '' }, 'nobody asked, so it is no answer');
    assert.equal(endOf({ from: { what: 'question', asked: false } }, true), null);
    assert.deepEqual(endOf({ from: { what: 'question' } }, true), { label: '', taught: '', from: 'From your question.' }, 'one made before it was asked what it taught: no answer to label');
    assert.deepEqual(endOf({ taught: ' Tea  is  leaves. ', from: { what: 'document' } }), { label: '', taught: 'Tea is leaves.', from: 'From a document.' });
    assert.deepEqual(endOf({ from: { what: 'picture' } }, true), { label: '', taught: '', from: 'From your picture.' }, 'a reel kept ready before it was asked what it taught');
    assert.deepEqual(endOf({ from: { what: 'writing' } }), { label: '', taught: '', from: 'From some writing.' });
    assert.deepEqual(endOf({ taught, from: { what: 'page', sites: ['which.co.uk'] } }, true), { label: '', taught, from: 'From which.co.uk.' }, 'a page by its website, to anybody');
    assert.deepEqual(endOf({ taught, from: { what: 'page', sites: ['a.example', 'b.example', 'c.example'] } }).from, 'From a.example, b.example and c.example.');
    // a reel that looked something up is from the pages its search gave, as its last caption says, answer or not
    const checked = { on: '2026-12-12', from: [{ site: 'Sky Sports', url: 'https://www.skysports.com/' }, { site: 'LiveScore', url: 'https://www.livescore.com/' }] };
    assert.deepEqual(endOf({ taught, from: { what: 'question' }, checked }, true), { label: 'Your answer:', taught, from: 'From Sky Sports and LiveScore.' });
    assert.deepEqual(endOf({ taught, checked: { on: '2026-12-12', from: [] } }, true), { label: '', taught, from: '' }, 'and from nothing it can name, where none came back');
    assert.deepEqual(endOf({ taught: 'Tea.' }), { label: '', taught: 'Tea.', from: '' });
    for (const none of [{}, { taught: '' }, { from: { what: 'reel' } }, { taught: 7, from: { what: 'page', sites: [] } }]) assert.equal(endOf(none, true), null, JSON.stringify(none));
    assert.equal(endOf(), null, 'an example, or a reel made in a chat');
  });

  it("writes what the end says in the room its other words keep under the picture, all of it, else what it taught, else where it is from", () => {
    // a line as tall as its words: 30 pixels for every 40 letters
    const tall = (parts) => Math.ceil(parts.map((part) => (typeof part === 'string' ? part : part.textContent)).join('').length / 40) * 30;
    const line = { isConnected: true, hidden: false, parts: [], replaceChildren(...parts) { this.parts = parts; }, getBoundingClientRect() { return { height: this.hidden ? 0 : tall(this.parts) }; } };
    const was = globalThis.document;
    globalThis.document = { createElement: () => ({}) };
    try {
      const fit = (room, end, width = 300) => {
        fitEnd(line, { offsetWidth: width, getBoundingClientRect: () => ({ height: room }) }, end);
        return line.parts.map((part) => (typeof part === 'string' ? part : `${part.className}: ${part.textContent}`));
      };
      const end = { taught: 'Cold slows a battery, so it shows less.', from: 'From your question.' };
      assert.deepEqual(fit(60, end), ['end-taught: Cold slows a battery, so it shows less.', ' ', 'end-from: From your question.'], 'two lines kept: both');
      assert.deepEqual(fit(30, end), ['end-taught: Cold slows a battery, so it shows less.'], 'one: what it taught');
      assert.deepEqual(fit(30, { taught: 'A'.repeat(60), from: 'From your question.' }), ['end-from: From your question.'], 'and where that is too long for one, where it is from');
      assert.deepEqual(fit(30, { taught: '', from: 'From your question.' }), ['end-from: From your question.']);
      assert.deepEqual(fit(0, end, 0), ['end-taught: Cold slows a battery, so it shows less.', ' ', 'end-from: From your question.'], 'not to be seen: all of it, measured when it is');
      // an answer: what goes in front of it, where it fits, and else what it taught alone
      const answer = { label: 'Your answer:', taught: 'Cold slows a battery.', from: '' };
      assert.deepEqual(fit(30, answer), ['end-label: Your answer:', ' ', 'end-taught: Cold slows a battery.'], 'one line kept: the whole answer');
      assert.deepEqual(fit(30, { ...answer, taught: 'Cold slows a battery, so it shows less.' }), ['end-taught: Cold slows a battery, so it shows less.'], 'what it taught, where the two do not fit');
      const searched = { label: 'Your answer:', taught: 'Cold slows a battery.', from: 'From Sky Sports.' };
      assert.deepEqual(fit(60, searched), ['end-label: Your answer:', ' ', 'end-taught: Cold slows a battery.', ' ', 'end-from: From Sky Sports.'], 'and the sites a search gave after it');
      assert.deepEqual(fit(30, searched), ['end-label: Your answer:', ' ', 'end-taught: Cold slows a battery.'], 'which go first');
      assert.equal(line.hidden, false);
    } finally {
      globalThis.document = was;
    }
  });

  /** Two reels of one page: one that has come, and one that has not. */
  const pair = () => {
    const key = () => ({ said: {}, children: ['Turn sound off', 'Turn sound on'].map((textContent) => ({ textContent, on: textContent === 'Turn sound off', classList: { toggle(cls, on) { this.owner.on = on; } } })), setAttribute(name, value) { this.said[name] = value; } });
    const make = (player) => {
      const soundKey = key();
      for (const span of soundKey.children) span.classList.owner = span;
      return Object.assign(Object.create(ReelPlayer.prototype), { soundKey, player, pause() {} });
    };
    const come = make({ muted: false, set: [], setMuted(muted) { this.muted = muted; this.set.push(muted); } }), coming = make(null);
    addTalker(come); addTalker(coming);
    return { come, coming, shows: (r) => r.soundKey.children.find((span) => span.on).textContent };
  };

  it('pauses a reel that the page puts away as somebody signs in, and no other', () => {
    const were = globalThis.addEventListener, hears = [];
    globalThis.addEventListener = (type, hear) => hears.push([type, hear]);
    try {
      const paused = [];
      for (const [name, seen] of [['the letter', []], ['one in sight', [{}]]]) hushUnseen({ root: { getClientRects: () => seen }, pause: () => paused.push(name) });
      for (const [type, hear] of hears) { assert.equal(type, 'pixelreel-account'); hear({}); }
      assert.deepEqual(paused, ['the letter']);
    } finally { globalThis.addEventListener = were; }
    assert.match(readFileSync(root('site/js/main.js'), 'utf8'), /new ReelPlayer\(root\);\n {2}hushUnseen\(player\);/);
  });

  it('is switched for every reel on the page at once, kept, and marked on the page', () => {
    const was = [globalThis.document, globalThis.localStorage], storage = store();
    globalThis.document = { documentElement: { dataset: {} } };
    Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });
    try {
      const { come, coming, shows } = pair();
      come.toggleSound();
      assert.deepEqual([come.player.muted, storage.kept, globalThis.document.documentElement.dataset.sound], [true, { 'pixelreel-sound': 'off' }, 'off']);
      assert.deepEqual([shows(coming), coming.soundKey.said['aria-pressed']], ['Turn sound on', undefined], 'a reel that has not come says so on its key, and is never marked pressed');
      come.toggleSound();
      assert.deepEqual([come.player.muted, storage.kept, globalThis.document.documentElement.dataset.sound], [false, {}, undefined]);
      assert.equal(shows(coming), 'Turn sound off');
      assert.deepEqual(come.player.set, [true, false], 'told once each time, not again by its own news');
      coming.toggleSound();
      assert.deepEqual([storage.kept, come.player.muted, shows(coming), globalThis.document.documentElement.dataset.sound], [{ 'pixelreel-sound': 'off' }, true, 'Turn sound on', 'off'], 'pressed before its reel has come, on a slow line, it is kept for it');
      coming.toggleSound();
      assert.deepEqual([storage.kept, come.player.muted, shows(coming)], [{}, false, 'Turn sound off']);
      coming.soundKey.disabled = true;
      coming.toggleSound();
      assert.deepEqual(storage.kept, {}, 'a reel still being made has no sound to switch');
      Object.defineProperty(globalThis, 'localStorage', { value: null, configurable: true, writable: true });
      coming.soundKey.disabled = false;
      coming.toggleSound();
      assert.deepEqual([isQuiet(), come.player.muted], [true, true], 'where the browser keeps nothing, it lasts as long as the page');
      coming.toggleSound();
      assert.deepEqual([isQuiet(), come.player.muted], [false, false]);
    } finally {
      globalThis.document = was[0];
      Object.defineProperty(globalThis, 'localStorage', { value: was[1], configurable: true, writable: true });
    }
    const player = readFileSync(root('site/js/player.js'), 'utf8');
    assert.match(player, /this\.soundKey\.onclick = \(\) => this\.toggleSound\(\);/);
    assert.match(player, /else if \(asks === 'sound'\) this\.toggleSound\(\);/, 'M too');
    assert.match(player, /this\.player\.muted = isQuiet\(\);/, 'a reel opens as the sound was left');
    assert.match(player, /if \(isQuiet\(\)\) this\.showSound\(true\);/, 'and its key says so before it has come');
  });

  it('is said on the privacy page, with the other choices kept on the device', () => {
    assert.match(readFileSync(root('site/pages/privacy.md'), 'utf8'), /- What you type in the box stays in the tab you typed it in\. It goes when you close\s+the tab or sign out, and what you never sent goes in a day too\. Your browser can bring back a tab you closed, with your words in it\.\{\{waits\}\}\s+If the page says who to ring, your words go as you leave the page, and no tab brings them back\./);
  });
});

describe('a finger drawn across a reel\'s picture', () => {
  // overnight rounds 1 and 4, a teenager on a phone: it did nothing, where stories and pictures in a row go on at a swipe
  it('goes on a scene drawn to the left, as a page is turned, and back one drawn to the right', () => {
    assert.equal(swipeAsks({ dx: -120, dy: 0, ms: 200 }), 'next');
    assert.equal(swipeAsks({ dx: 120, dy: 0, ms: 200 }), 'back');
    assert.equal(swipeAsks({ dx: -SWIPE_PX, dy: 10, ms: 150 }), 'next', 'a short flick is enough');
    assert.equal(swipeAsks({ dx: -120, dy: -40, ms: 300 }), 'next', 'a thumb never moves dead level');
  });

  it('is not a finger that taps, rests, or moves the page up and down', () => {
    assert.equal(swipeAsks({ dx: -SWIPE_PX + 1, dy: 0, ms: 100 }), null, 'a tap that slid a little');
    assert.equal(swipeAsks({ dx: 0, dy: 0, ms: 80 }), null);
    assert.equal(swipeAsks({ dx: -60, dy: -160, ms: 250 }), null, 'moving the page, with a slant');
    assert.equal(swipeAsks({ dx: -90, dy: 61, ms: 250 }), null, 'more down than across counts for the page');
    assert.equal(swipeAsks({ dx: -200, dy: 0, ms: SWIPE_MS + 1 }), null, 'a finger resting on the picture, then let go further along');
    assert.equal(swipeAsks(), null);
    assert.deepEqual([SWIPE_PX, SWIPE_MS], [40, 800]);
  });

  /** A player wired to a pretend picture, and what each finger drawn over it did. */
  const wired = ({ player = {} } = {}) => {
    const heard = {}, did = [];
    const canvas = { addEventListener: (type, run) => { heard[type] = run; } };
    const r = Object.assign(Object.create(ReelPlayer.prototype), {
      big: {}, canvas, playKey: {}, soundKey: {}, fullKey: null, seek: { addEventListener() {} }, root: { addEventListener() {} }, player,
      onward: () => did.push('next'), backward: () => did.push('back'), toggleShown: () => did.push('toggle')
    });
    ReelPlayer.prototype.wire.call(r, {}, {});
    const draw = (dx, { dy = 0, ms = 200, type = 'touch', up = 1 } = {}) => {
      heard.pointerdown({ pointerType: type, pointerId: 1, clientX: 200, clientY: 100, timeStamp: 1000 });
      heard.pointerup({ pointerType: type, pointerId: up, clientX: 200 + dx, clientY: 100 + dy, timeStamp: 1000 + ms });
    };
    return { r, heard, did, draw, canvas };
  };

  it('moves the reel, and its lifting is not a press that pauses it', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { r, did, draw, canvas } = wired();
    draw(-150);
    assert.deepEqual(did, ['next']);
    canvas.onclick({ detail: 1 });
    assert.deepEqual(did, ['next'], 'a press counted by the browser as the finger lifts is let go');
    t.mock.timers.tick(400);
    canvas.onclick({ detail: 1 });
    assert.deepEqual(did, ['next', 'toggle'], 'a press of its own, a moment later, pauses as ever');
    draw(150);
    assert.deepEqual(did, ['next', 'toggle', 'back']);
    assert.equal(r.swiped, true);
  });

  it('leaves a mouse, a tap, a finger the browser took for the page, and a reel that has not come', () => {
    const { did, draw, heard, canvas } = wired();
    draw(-150, { type: 'mouse' });
    draw(-10);
    draw(-150, { up: 2 });   // another finger's lift
    heard.pointerdown({ pointerType: 'touch', pointerId: 1, clientX: 200, clientY: 100, timeStamp: 0 });
    heard.pointercancel({});   // the browser is moving the page with it
    heard.pointerup({ pointerType: 'touch', pointerId: 1, clientX: 20, clientY: 100, timeStamp: 100 });
    assert.deepEqual(did, []);
    canvas.onclick({ detail: 1 });
    assert.deepEqual(did, ['toggle'], 'and a tap still pauses');
    const none = wired({ player: null });
    none.draw(-150);
    assert.deepEqual(none.did, []);
  });

  it('leaves up and down to the browser, which moves the page', () => {
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\n\.reel canvas \{ touch-action: pan-y pinch-zoom; \}\n:root\[data-near\] \.reel canvas \{ touch-action: auto; \}/, 'and two fingers make it bigger, then one moves about in it');
    let heard = null;
    const marks = new Set(), page = { toggleAttribute: (name, on) => (on ? marks.add(name) : marks.delete(name)) }, view = { scale: 1, addEventListener: (_, fn) => { heard = fn; } };
    markNear(page, view);
    assert.equal(marks.has('data-near'), false);
    view.scale = 2.4;
    heard();
    assert.equal(marks.has('data-near'), true);
    view.scale = 1;
    heard();
    assert.equal(marks.has('data-near'), false, 'and as it was, once it is');
    // overnight round 11: two quick presses on Next made an iPhone zoom the page; pinching and moving the page are left alone
    assert.match(readFileSync(root('site/css/site.css'), 'utf8'), /\nbutton, \.btn, summary, label, input, select, textarea \{ touch-action: manipulation; \}/);
    assert.doesNotMatch(readFileSync(root('site/css/site.css'), 'utf8'), /user-scalable|maximum-scale/, 'the page can always be made bigger with two fingers');
    assert.doesNotMatch(readFileSync(root('site/layout.html'), 'utf8'), /user-scalable|maximum-scale/);
  });
});

describe('a double-click on a reel', () => {
  // the big Play goes as it starts the reel, so a double-click's second half landed on the picture and paused it at once,
  // at 0:00 with no Play to press, on the home page, every reel's page and the one-page player (round 134, Priya)
  it('is one press: its second half neither pauses a reel just started nor undoes the press before it', () => {
    const listens = () => ({ addEventListener() {} });
    let toggles = 0;
    const r = Object.assign(Object.create(ReelPlayer.prototype), { big: {}, canvas: listens(), playKey: {}, soundKey: {}, fullKey: null, seek: listens(), root: listens(), toggle() { toggles++; }, toggleShown() { toggles++; } });
    ReelPlayer.prototype.wire.call(r, {}, {});
    for (const [name, key] of [['the picture', r.canvas], ['the Play key', r.playKey]]) {
      toggles = 0;
      key.onclick({ detail: 1 }); key.onclick({ detail: 2 }); key.onclick({ detail: 3 });
      assert.equal(toggles, 1, `${name}: a double- or triple-click plays or pauses once`);
      key.onclick({ detail: 0 });
      assert.equal(toggles, 2, `${name}: pressed from the keyboard, which counts 0, it always plays or pauses`);
      key.onclick({ detail: 1 });
      assert.equal(toggles, 3, `${name}: a press of its own, a click of one, does too`);
    }
    assert.equal(secondOfTwo({ detail: 2 }), true);
    assert.equal(secondOfTwo({ detail: 1 }), false);
  });

  it('is one press in the one-page player too', () => {
    const page = readFileSync(root('src/main.js'), 'utf8');
    assert.match(page, /const play = \(e\) => \{ if \(e\?\.detail > 1\) return; leaveIntro\(\); putRight\(\); player\.toggle\(\); \};\n/);
    assert.match(page, /const playShown = \(e\) => \{\n {4}if \(e\?\.detail > 1 \|\| swiped\) return;\n/, 'on the picture, where the press also shows what it did');
    assert.match(page, /\n {2}playBtn\.onclick = play;\n {2}bigPlay\.onclick = [^\n]*\n {2}canvas\.onclick = playShown;/);
  });
});

describe('the home page on a phone on its side', () => {
  it('has the box and Make it on the first screen: the big words on one line, the line under them smaller', () => {
    // round P15 on a phone: the old make page's button was 377 to 433 pixels down, under a 390 screen's foot; the box at the
    // top of the home page put Make it 50 pixels under it at 844 x 390, and now ends 11 pixels clear of it at 740 x 360
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const side = /@media \(orientation: landscape\) and \(max-height: 500px\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    for (const rule of ['.hero-in { padding-top: 0.5rem; row-gap: 0.625rem; }', '.hero .hero-in h1 { font-size: clamp(1.75rem, 5.5vw, 2.25rem); }', '.hero h1 span { display: inline; }', '.hero-lead { margin-top: 0.25rem; font-size: 1.125rem; }']) {
      assert.ok(side.includes(`\n  ${rule}`), rule);
    }
  });
});

describe('a scene\'s number under a reel', () => {
  it('is a tab on its card\'s top, over no part of its picture, its left line going on into the card\'s', () => {
    // round P12 on a phone, Jo: over the picture's corner, as How it works has it, it stood on a sunset's bands at 412 and a
    // volcano's smoke at 1280, where How it works' own pictures leave that corner empty
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const screen = /\n@media screen \{\n {2}\.storyboard \.step \.step-n \{([^}]*)\}\n {2}\.steps\.storyboard \{([^}]*)\}\n\}/.exec(css);
    assert.ok(screen, 'on a screen only: the printed sheet keeps its own');
    assert.match(screen[1], /top: calc\(-3\.25rem - var\(--u\)\); left: 0;/, 'as tall as it is, and its line, over the card');
    assert.match(screen[1], /calc\(var\(--u\) \* -1\) 0 0 0 var\(--line\), calc\(var\(--u\) \* -1\) var\(--u\) 0 0 var\(--line\)/, 'its left line down to the card\'s');
    assert.match(screen[2], /row-gap: calc\(3\.25rem \+ var\(--u\) \* 2 \+ 1\.5rem\); padding-top: calc\(3\.25rem - var\(--u\) \* 3\);/, 'room for it over each card');
    assert.match(css, /\n\.step \.step-n \{ position: absolute; margin: 0; top: calc\(var\(--u\) \* -4\); left: calc\(var\(--u\) \* -4\);/, 'How it works keeps its own');
  });
});

describe('the big Play on a reel that opens on a title', () => {
  // at a fixed 60% of the picture it stood 3 to 24 pixels under the title's words as the player was smaller or bigger, 10 on
  // the home page beside 16 on a reel's, and over a question that took two lines (round 134, Priya)
  it('stands 12 pixels under where the words end, or in the middle of what room there is under them', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /\n\.reel\[data-opens="title"\] \.reel-big, \.reel:not\(\[data-opens\]\) \.reel-big \{ --words: calc\(var\(--words-end, 0\.5667\) \* 100%\);\n {2}top: min\(calc\(var\(--words\) \+ var\(--u\) \* 4\), calc\(\(var\(--words\) \+ 100% - var\(--big-h\) - var\(--u\)\) \/ 2\)\); transform: translateX\(-50%\); \}/);
    assert.equal((102 / 180).toFixed(4), '0.5667', 'the default is where most titles\' words end, row 102 of 180 (src/pictures.js)');
    assert.match(css, /\n\.reel-big \{ --big-h: 4\.5rem; [^}]*min-height: var\(--big-h\);/, 'its height, which the rule reckons with');
    for (const rule of css.match(/[^}]*\.reel-big[^{]*\{[^}]*\}/g)) assert.doesNotMatch(rule, /min-height: (?!var)/, `each smaller Play sets --big-h, not a height of its own: ${rule.trim().slice(0, 80)}`);
  });

  it('on a narrow player, is no taller than the room under the words leaves with 8 pixels over it and 12 under it', () => {
    // round P11 on a phone, Maureen: it grew with bigger letters and the picture did not, standing on the picture's foot it
    // was 2 pixels under the words at 360 with the biggest letters, and over "Read it in a minute" at 320
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const narrow = /\n@container \(max-width: 19rem\) \{([^@]*?)\n\}/.exec(css)?.[1] ?? '';
    assert.match(narrow, /\.reel\[data-opens="title"\] \.reel-screen \.reel-big, \.reel:not\(\[data-opens\]\) \.reel-screen \.reel-big \{ top: auto; bottom: calc\(var\(--u\) \* 3\);\n {4}--big-h: min\(2\.75rem, \(1 - var\(--words-end, 0\.5667\)\) \* 56\.25cqw - var\(--u\) \* 5\); \}/,
      'the picture is 9/16 of its width; 12 under it and 8 over it are 5 of its pixels');
    assert.match(css, /\n\.reel-screen \{ container-type: inline-size; \}/, 'the width it is measured by');
  });

  it('is told where they end by the player, from the title the reel opens on', () => {
    const props = new Map(), root = { style: { setProperty: (k, v) => props.set(k, v), removeProperty: (k) => props.delete(k) } };
    const at = (scenes) => {
      const r = Object.assign(Object.create(ReelPlayer.prototype), { px: createKit(fakeContext(), {}), root, show: showOf('x', { format: 'pixelreel/1', title: 'X', scenes }, null) });
      r.placeBig();
      return props.get('--words-end');
    };
    const scene = (picture) => ({ title: 'A', caption: 'A', say: 'A.', picture });
    assert.equal(at([scene({ type: 'title', text: 'TEA', sub: 'The proper way' })]), '0.5667');
    assert.equal(at([scene({ type: 'title', text: 'TEA', sub: 'The proper way to make a cup of tea, as the people who grow it make it' })]), (119 / 180).toFixed(4), 'a second line of two rows');
    assert.equal(at([scene({ type: 'big', text: '8 AM' })]), undefined, 'a reel that opens on anything else has none');
  });
});

describe('a double-click on the site', () => {
  // many people double-click everything they press: its second click kept a reel and took it off again, opened Aa and
  // shut it, and ticked another thing to try once the first had moved the page (round 138, Maureen)
  const started = () => {
    const heard = {};
    startOnePress({ addEventListener: (kind, fn, capture) => { assert.equal(capture, true, 'on the way down, before anything else hears it'); heard[kind] = fn; } });
    const el = (matches) => ({ closest: (sel) => (sel.split(', ').some((s) => matches.includes(s)) ? {} : null) });
    const send = (kind, target, detail) => {
      const e = { target, detail, stopped: false, prevented: false, preventDefault() { this.prevented = true; }, stopImmediatePropagation() { this.stopped = true; } };
      heard[kind](e);
      return e;
    };
    const dbl = (first, second = first) => [send('mousedown', first, 1), send('click', first, 1), send('mousedown', second, 2), send('click', second, 2)];
    return { el, send, dbl };
  };

  it('is one press on anything pressed, wherever its second click lands', () => {
    const { el, dbl } = started();
    for (const what of ['button', 'a[href]', 'summary', 'label', '[role="button"]']) {
      const [down1, click1, down2, click2] = dbl(el([what]));
      assert.ok(!down1.prevented && !click1.prevented && !click1.stopped, `${what}: its first click is a press`);
      assert.ok(click2.prevented && click2.stopped, `${what}: its second is let go`);
      assert.ok(down2.prevented, `${what}: and chooses no word`);
    }
    const [, , down2, click2] = dbl(el(['button']), el([]));
    assert.ok(down2.prevented && click2.stopped, 'the page moved, and it landed on words: let go too');
  });

  it('chooses a word in words, counts each click on Next and Back, and never stops a key', () => {
    const { el, send, dbl } = started();
    const [, , down2, click2] = dbl(el([]));
    assert.ok(!down2.prevented && !click2.stopped, 'a double-click on words chooses one, as anywhere');
    for (const key of ['.reel-next', '.reel-back']) {
      const [, , down, click] = dbl(el(['button', key]));
      assert.ok(!down.prevented && !click.stopped && !click.prevented, `${key}: each click is a scene`);
    }
    send('click', el(['button']), 1);
    const key = send('click', el(['button']), 0);
    assert.ok(!key.stopped && !key.prevented, 'a key\'s press counts no clicks');
  });

  it('is not an answer to the question it asks, where Yes comes under the same finger; any other press of Yes is, at once', () => {
    const first = { detail: 1, clientX: 200, clientY: 300 }, yes = (clientX, since, detail = 1) => sameAgain({ detail, clientX, clientY: 300 }, first, since);
    assert.deepEqual([yes(200, 200), yes(215, KEY_RESTS_MS - 1), yes(200, KEY_RESTS_MS), yes(260, 200), yes(200, 200, 0)], [true, true, false, false, false], 'a key counts no clicks, and never has its keyboard on Yes');
  });

  // 24 Dec 2026: Enter pressed twice, or held down, on Delete had its second press land on Yes, and the reel was gone for good
  it('is one press of a key too, where the page has moved the keyboard since the first', () => {
    const { el } = started(), heard = {};
    startOnePress({ addEventListener: (kind, fn) => { heard[kind] = fn; } });
    const [remove, yes, words] = [el(['button']), el(['button']), el([])];
    const send = (kind, key, target, timeStamp, repeat = false) => {
      let stopped = 0;
      heard[kind]({ key, target, timeStamp, repeat, preventDefault() { stopped += 1; }, stopImmediatePropagation() { stopped += 1; } });
      return stopped === 2;
    };
    let now = 0;
    const press = (key, target, after = 130) => { now += after; const down = send('keydown', key, target, now); return [down, send('keyup', key, target, now)]; };
    const [went, letGo] = [[false, false], [true, true]];
    for (const key of ['Enter', ' ']) {
      assert.deepEqual(press(key, remove, 5000), went, 'the first is a press');
      assert.deepEqual([press(key, yes), press(key, yes, KEY_RESTS_MS - 1), press(key, yes, KEY_RESTS_MS)], [letGo, letGo, went], 'the next is let go on another key, and answers once it has rested');
      assert.deepEqual([press(key, remove, 5000), press(key, remove), press(key, remove)], [went, went, went], 'on the same key each one counts');
      press(key, remove, 5000);
      press('Tab', remove);
      assert.deepEqual(press(key, yes), went, 'they moved the keyboard there themselves');
    }
    press('Enter', remove, 5000);
    now += 40;
    assert.ok(send('keydown', 'Enter', remove, now, true), 'held, it presses a key once');
    now += 3000;
    assert.ok(send('keydown', 'Enter', yes, now, true), 'and never the one it is moved to, however long it is held');
    assert.deepEqual([send('keydown', 'Enter', words, now + 5000), send('keydown', 'Enter', words, now + 5040, true)], [false, false], 'but in a letter being written it makes line after line');
  });

  it('is let go on every page, before Counting hears it', () => {
    const main = readFileSync(root('site/js/main.js'), 'utf8');
    assert.ok(main.indexOf('wake(startOnePress);') >= 0 && main.indexOf('wake(startOnePress);') < main.indexOf('wake(startCounting, askFirst);'));
  });
});

describe('what a screen reader says on the site', () => {
  // walked with a screen reader, the site's drawn marks were read out as words: "Does it cost anything? +", "Make one
  // now >", "✓ Chosen", and Who reads to you was announced on every visit before anything else (round 139, Lee)
  it('calls a poster by its lines with their stops, each against its word', () => {
    // its words alone ran together, "How to read your gas meter A chore 39 seconds" (round 139, Lee)
    assert.equal(posterName('How to read your gas meter', 'A chore', '39 seconds'), 'How to read your gas meter. A chore, 39 seconds');
    assert.equal(posterName('Why is the sky blue?', 'Homework', '1 minute 4'), 'Why is the sky blue? Homework, 1 minute 4', 'a name with its own stop keeps it alone');
    assert.equal(posterName('Tea', 'Yours', ''), 'Tea. Yours', 'and nothing more where there is nothing more to say');
    const kept = readFileSync(root('site/js/kept.js'), 'utf8'), shots = readFileSync(root('site/js/shots.js'), 'utf8');
    assert.match(kept, /poster\.setAttribute\('aria-label', posterName\(title, kind, words\)\);/, 'a made reel\'s poster');
    assert.match(shots, /poster\?\.setAttribute\('aria-label', posterName\(poster\.querySelector\('\.poster-title'\)\.textContent, poster\.querySelector\('\.poster-kind'\)\?\.textContent \?\? '', el\.textContent\)\);/, 'an example\'s, once its length is known');
    const pages = [html.home, postersHtml({ links: true })];
    assert.equal(pages.join('').match(/class="poster"[^>]*aria-label=/g).length, 7 + 6, 'every poster, on the home page and on the examples\' pages');
    for (const page of pages) for (const [, called] of page.matchAll(/class="poster"[^>]*aria-label="([^"]*)"/g)) assert.doesNotMatch(called, / [.,]/, called);
  });

  it('names the reel that Rename and Delete are for, and keeps the keyboard on the key after a rename', () => {
    const mine = readFileSync(root('site/js/mine.js'), 'utf8');
    assert.match(mine, /for \(const key of \[rename, remove\]\) key\.append\(el\('span', 'sr-only', ` \$\{calledMine\(reel\)\}`\)\);/);
    // a key is found again by what it does: with the reel's name in its words, a renamed reel's Rename was not found, nor either on a page the browser translates
    assert.match(mine, /rename\.dataset\.does = 'rename';\n {6}remove\.dataset\.does = 'remove';/);
    assert.match(mine, /backTo\(reel, 'rename'\);/);
  });

  it('names each small key once, by its title, which a mouse held over it shows too', () => {
    // an aria-label and a title of the same words, Chrome gave a screen reader as its name and its description, said twice:
    // "Add a photo or a document, button, Add a photo or a document"; the one-page player's dots, "Scene 1: Sunlight" then "1. Sunlight"
    const notes = readFileSync(root('site/js/notes.js'), 'utf8'), page = readFileSync(root('src/main.js'), 'utf8');
    assert.match(notes, /const nameMic = \(does\) => \{ mic\.title = does; \};/);
    assert.match(page, /d\.title = filled\(words\.dot, \{ n: i \+ 1, title: s\.title \}\);\n {4}d\.onclick/);
  });

  it('takes Press Play out of the line a screen reader reads once the reel plays', () => {
    // it stayed there under the playing reel, for anyone reading the page again (round 139, Lee)
    const watch = readFileSync(root('site/js/watch.js'), 'utf8');
    assert.match(watch, /says\.textContent = waited && !itself \? readySaid : '';/, 'said when the reel is ready, and does not play by itself');
    assert.match(watch, /root\.addEventListener\('reelplay', \(\) => \{ says\.textContent = ''; \}\);/, 'and gone once it plays');
  });

  it('says none of the marks the stylesheet draws', () => {
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const drawn = [...css.matchAll(/content: '([^']+)';( content: '\1' \/ '';)?/g)];
    assert.ok(drawn.length >= 5, 'the marks are found');
    for (const [, mark, silent] of drawn) assert.ok(silent, `the mark '${mark}' is drawn, and said: give it the words '' after a slash`);
  });

  it('draws each of them in a browser too old for the words after its slash', () => {
    // Safari before 17.4 and Firefox before 128 leave out a whole line written so. A sent reel's gold Play is as wide as the
    // picture, and for the moment between a press and the reel it was blank there (Safari 16.4, 17.0 and an early 17.4, 24 Dec 2026)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    const silent = [...css.matchAll(/(.*?)content: ('[^']*'|[a-z-]+\([^)]*\)) \/ '';/g)];
    assert.ok(silent.length >= 6, 'the lines are found');
    for (const [, before, mark] of silent) assert.ok(before.endsWith(`content: ${mark}; `), `${mark} has no plain line before the one with a slash`);
  });

  it('announces who reads the reels only when someone else is chosen', () => {
    const voice = readFileSync(root('site/js/voice.js'), 'utf8');
    assert.match(voice, /const name = narratorName\(readerHere\(\)\), words = `\$\{name\} will read the reels you make\.`;\n {4}if \(says && says\.textContent !== words\) says\.textContent = words;/);
    assert.match(narratorsHtml(['peter', 'anna']), /<p class="said" id="voices-said" role="status">Peter will read the reels you make\.<\/p>/, 'the page comes with Peter\'s');
    assert.match(narratorsHtml(['imogen', 'benjamin'], 'imogen'), /<p class="said" id="voices-said" role="status">Imogen will read the reels you make\.<\/p>/, 'or the usual narrator\'s');
  });

  // access hunt F6, 18 Dec 2026: 23 accents were 23 stops for Tab before the first voice, and a focused one could be half off
  // the panel's edge ("Port" for Portuguese), as the browser scrolls the row only for one wholly out of sight
  it('has its accents one stop for Tab, moved along by the arrows, the one with the keyboard wholly in sight', () => {
    assert.equal(accentAfter('ArrowRight', 0, 23), 1);
    assert.equal(accentAfter('ArrowDown', 21, 23), 22);
    assert.equal(accentAfter('ArrowRight', 22, 23), 0, 'round from the last to the first');
    assert.equal(accentAfter('ArrowLeft', 0, 23), 22, 'and back');
    assert.equal(accentAfter('ArrowUp', 5, 23), 4);
    assert.deepEqual([accentAfter('Home', 9, 23), accentAfter('End', 9, 23)], [0, 22]);
    assert.equal(accentAfter('Tab', 3, 23), null, 'Tab leaves the row');
    assert.equal(accentAfter('Enter', 3, 23), null);
    const row = { left: 100, width: 400, scrollLeft: 50 };
    assert.equal(scrolledToShow(row, { left: 200, width: 100 }), 50, 'wholly in sight already: left where it is');
    assert.equal(scrolledToShow(row, { left: 450, width: 113 }), 50 + 450 + 113 + 8 - 500, 'cut at the right: scrolled until its ring shows');
    assert.equal(scrolledToShow(row, { left: 60, width: 75 }), 50 - (100 - 60 + 8), 'cut at the left');
    assert.equal(scrolledToShow(row, { left: 300, width: 600 }), 50 + 300 - 8 - 100, 'wider than the row: its start');
    const voice = readFileSync(root('site/js/voice.js'), 'utf8');
    assert.match(voice, /one\.tabIndex = one === accent \? 0 : -1;/, 'the pressed one the only stop');
    assert.match(voice, /row\.addEventListener\('keydown', [\s\S]*?accentAfter\(e\.key, at, accents\.length\)[\s\S]*?open\(accents\[to\]\);\n {6}accents\[to\]\.focus\(\);/, 'an arrow presses the next, as it chooses the next voice');
    assert.match(voice, /row\.addEventListener\('focusin', [\s\S]*?row\.scrollLeft = scrolledToShow\(/);
  });
});
