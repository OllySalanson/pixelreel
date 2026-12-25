import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fakeContext } from './fake-canvas.js';
import { GUESSES, guessFor, LABEL_MOST, LEANS } from '../service/guess.mjs';
import { isOurs } from '../service/next.mjs';
import { Reels } from '../service/reels.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { askFirst, keptBack, lineUp, saidOf, STAYS, verdict } from '../site/js/guess.js';
import { showOf } from '../site/js/reels.js';
import { createKit } from '../src/kit.js';
import { drawingOf } from '../src/stage.js';
import { pageOf } from './small-page.js';
import { watching } from './watched.js';

const POPCORN = 'Why does popcorn pop?';
const reelOf = (...says) => ({ format: 'pixelreel/1', title: 'It', scenes: says.map((say) => ({ title: 'One', caption: say, say, picture: { type: 'title', text: 'It' } })) });
const popcorn = () => reelOf('Popcorn pops because water inside turns to steam.', 'A kernel has a hard, tight shell.', 'So when you heat it, the water boils.', 'The shell splits.');
/** What the line-up's own words are tried over: a reel whose first line has the word that proves it, whatever that is. */
const proving = (question) => {
  const words = ['water', 'brain', 'brake', 'sweet', 'second sound', 'air', 'gas', 'copies', 'loose end', 'warm', 'earth', 'fresh', 'bacteria', 'room', 'dry', 'diaphragm', 'electric', 'no water', 'lend', 'rough', 'map',
    'spin', 'size', 'alarm', 'computers', 'paper', 'protein', 'light', 'wash', 'radio', 'bubbles', 'numbers', 'trust', 'magnetic', 'sensors', 'soil', 'pressure', 'nine', 'skull', 'wings', 'rivers', 'doorway', 'babylon', 'cool', 'fast',
    'moving heat', 'pushes', 'meaning', 'cuts', 'ground', 'scent', 'camera', 'flies', 'left', 'chains', 'spare clues'];
  return reelOf(words.find((word) => GUESSES[question].proof.test(word)), 'One.', 'Two.', 'Three.');
};

describe('a guess before a reel somebody was sent', () => {
  it('has three to choose from for each question, all of them drawn, and none always in the same place', () => {
    const places = [0, 0, 0];
    for (const [question, { of, did, it: says }] of Object.entries(GUESSES)) {
      assert.ok(isOurs(question), `${question} is one of the site's own`);
      const guess = guessFor(question, proving(question));
      assert.ok(guess, `${question} has a line-up, every picture of it found`);
      assert.equal(guess.of.length, 3);
      assert.equal(new Set(of.map(([picture]) => picture)).size, 3, `${question}: three different pictures`);
      assert.equal(new Set(of.map(([, label]) => label)).size, 3);
      for (const { is, label } of guess.of) {
        assert.ok(label.length <= LABEL_MOST, `${label} goes under its picture on a phone`);
        assert.ok(drawingOf(is, guess.drawings)?.rows.length <= 26, `${is} stands under the board`);
      }
      assert.ok(drawingOf(guess.about, guess.drawings)?.rows, `${question}: what it is about`);
      assert.ok(did >= 0 && did < 3);
      assert.match(guess.it, says ? /^(It|They) .*[^.]\.$/ : /^It was .*[^.]\.$/);
      places[did]++;
    }
    assert.ok(Math.max(...places) < Object.keys(GUESSES).length / 2, 'whoever always presses the first is not always right');
  });

  it('says "probably" or "may be" where the page itself only thinks so', () => {
    // "Not the mirror. It was the flies.", and then the page: "Zebras may have stripes to keep biting flies off" (25 Dec 2026)
    const pages = Object.values(JSON.parse(readFileSync(new URL('../service/lasting.json', import.meta.url), 'utf8')));
    const wonders = pages.filter(({ question, scenes: [[, , first]] }) => GUESSES[question] && /^(?:\S+ ){0,8}(?:may|might|probably)\b|\bscientists think\b|\bone idea is\b/i.test(first)).map(({ question }) => question);
    assert.deepEqual(wonders.sort(), ['Why do flamingos stand on one leg?', 'Why do you jolt awake as you fall asleep?', 'Why do you walk in and forget why?', 'Why do zebras have stripes?']);
    for (const question of wonders) assert.match(GUESSES[question].it ?? '', /\b(?:may be|probably)\b/, question);
  });

  it('has each answer borne out by the first words of its own page, as they are now', () => {
    const pages = Object.values(JSON.parse(readFileSync(new URL('../service/lasting.json', import.meta.url), 'utf8')));
    for (const { question, scenes: [[, , first]] } of pages) if (GUESSES[question]) assert.match(first, GUESSES[question].proof, question);
  });

  it('is there only where the reel\'s own words bear it out', () => {
    assert.ok(guessFor(POPCORN, popcorn()));
    assert.ok(guessFor('why does  popcorn pop', popcorn()), 'however its letters were typed');
    assert.equal(guessFor('Why does my popcorn pop?', popcorn()), null, 'nothing anybody else asked');
    assert.equal(guessFor(POPCORN, reelOf('It pops as it is hot.', 'A kernel has a shell.', 'It splits.', 'Pop.')), null, 'a first line that does not say the answer');
    assert.equal(guessFor(POPCORN, reelOf('Water inside turns to steam.', 'That steam is trapped.', 'It splits.', 'Pop.')), null, 'a second line that leans on the first, which it would no longer follow');
    assert.equal(guessFor(POPCORN, reelOf('Water inside turns to steam.', 'A kernel has a shell.', 'It splits.')), null, 'too short a reel to keep anything back in');
    assert.equal(guessFor(POPCORN, null), null);
    for (const line of ['The driver behind brakes harder.', 'So it splits.', 'It pops.', 'Those grapes are seedless.', 'In there is a chemical.']) assert.match(line, LEANS);
    for (const line of ['Items cost more.', 'A kernel has a shell.', 'Heat moves.', 'Theirs is a small one.']) assert.doesNotMatch(line, LEANS);
  });

  it('keeps the answer to the end, with every line still said once', () => {
    const reel = popcorn(), kept = keptBack(reel);
    assert.deepEqual(kept.scenes.map(({ say }) => say), [...reel.scenes.slice(1), reel.scenes[0]].map(({ say }) => say));
    assert.equal(reel.scenes.length, 4, 'the reel as it came is as it was');
  });

  it('says who did it as the lamp finds them, and what each guess was', () => {
    const guess = guessFor(POPCORN, popcorn()), g = fakeContext(), px = createKit(g);
    assert.deepEqual([0, 1, 2].map((at) => saidOf(guess, at)), ['Not the air.', 'You got it.', 'Not the oil.']);
    assert.equal(saidOf({ did: 1, of: [{ says: 'Gravity is there.' }, { says: 'their speed' }] }, 0), 'Gravity is there.');
    const board = (at, t) => { g.texts.length = 0; g.rects.length = 0; verdict(px, guess, at, t); return g.texts.map(({ str }) => str).join(' '); };
    assert.equal(board(2, 0.2), 'Why does popcorn pop?', 'nothing is said until it has been along all three');
    assert.equal(board(2, 1.5), 'Not the oil. It was the water.');
    assert.equal(board(1, 99), 'You got it. It was the water.');
    assert.equal(board(-1, 99), 'It was the water.', 'for whoever only pressed Play, the answer and no marks');
    // the two that did not do it have gone, however late it is looked at
    const things = (at, t) => { board(at, t); return g.rects.filter(({ y, h, x }) => y > 60 && y + h < 128 && (x < 100 || x > 220) && h === 4).length; };
    assert.ok(things(2, 0.2) > 0);
    assert.equal(things(2, 99), 0);
  });

  it('breaks a long verdict between its sentences, and keeps every word on the board', () => {
    const g = fakeContext(), px = createKit(g);
    for (const question of Object.keys(GUESSES)) {
      const guess = guessFor(question, proving(question));
      for (const at of [0, 1, 2]) {
        g.texts.length = 0;
        lineUp(px, guess, [saidOf(guess, at), guess.it], guess.of.map(() => ({ lit: true })));
        assert.equal(g.texts.map(({ str }) => str).join(' '), `${saidOf(guess, at)} ${guess.it}`);
        assert.ok(g.texts.length <= 2, `${question}: two lines at most`);
      }
      g.texts.length = 0;
      lineUp(px, guess, [guess.asks], guess.of.map(() => ({ lit: true })));
      assert.equal(g.texts.map(({ str }) => str).join(' '), question);
    }
  });

  it('has whoever is pressed ask whether it was them', () => {
    const guess = guessFor(POPCORN, popcorn()), g = fakeContext(), px = createKit(g);
    for (const at of [0, 1, 2]) {
      g.texts.length = 0;
      lineUp(px, guess, [guess.asks], guess.of.map((_, i) => ({ lit: i === at, asked: i === at })));
      const me = g.texts.filter(({ str }) => str === 'Me?');
      assert.equal(me.length, 1);
      assert.ok(me[0].x > 0 && me[0].x < 300, 'in the picture');
    }
  });

  /** The page of somebody sent the popcorn reel, its names `tall` in a picture 200 tall: { asks, player, keys, root, played, reelOf }, where `asks` is the show to open, or null. */
  const sent = (tall = 40) => {
    const document = pageOf('<html><body><div class="reel"><div class="reel-screen"></div></div></body></html>'), root = document.querySelector('.reel'), make = document.createElement;
    Object.assign(document.querySelector('.reel-screen'), { offsetHeight: 200 });
    document.createElement = (tag) => Object.assign(make(tag), { scrollWidth: 80, clientWidth: 80, offsetHeight: tall });
    Object.assign(globalThis, { document, matchMedia: () => ({ matches: false, addEventListener() {} }), ResizeObserver: class { observe() {} disconnect() {} } });
    const source = popcorn(), show = showOf('A', source, { clips: [] }), started = [];
    const player = {
      root, playKey: make('button'), show: null, intro: true, open(what) { this.show = what; this.intro = true; }, takeEnd(what) { Object.assign(this.show, what); },
      start() { this.intro = false; started.push(1); root.dispatchEvent({ type: 'reelplay' }); }
    };
    const asks = askFirst({ player, id: 'A', source, clips: [], show, guess: guessFor(POPCORN, source) });
    if (asks) player.open({ ...show, ...asks, end: { label: 'The answer:', taught: 'Steam bursts it.' }, after: null });
    return { asks, player, root, started, keys: () => root.querySelectorAll('.guess-key'), says: () => player.show.reel.scenes.map(({ say }) => say) };
  };
  const [first, second, , fourth] = popcorn().scenes.map(({ say }) => say);

  it('plays the reel for a press on any of the three, and for Play, its answer last for both', async () => {
    const one = sent();
    assert.deepEqual(one.keys().map((key) => key.textContent), ['The air', 'The water', 'The hot oil']);
    assert.match(one.player.show.reel.intro, /Press your guess, or just Play\. Sound will start\./);
    assert.deepEqual([one.says()[0], one.says().at(-1)], [second, first]);
    await one.keys()[2].press();
    assert.equal(one.started.length, 1);
    assert.equal(one.player.show.end.label, 'Not the oil.');
    assert.ok(one.player.show.before.stands, 'and it says "Me?" a moment');
    await one.keys()[0]?.press();
    assert.equal(one.started.length, 1, 'one guess');
    const plain = sent();
    plain.player.start();
    assert.equal(plain.keys().length, 0, 'the names go as it plays');
    assert.equal(plain.player.show.end.label, 'The answer:');
    assert.equal(plain.says().at(-1), first);
  });

  it('is not there where the names have no room, and the reel is as it came', () => {
    const big = sent(90);
    assert.equal(big.asks, null);
    assert.equal(big.keys().length, 0);
    assert.ok(!big.root.classes.has('is-guessing'));
  });

  it('goes, and its joke at the end with it, once the page says who to ring', async () => {
    const before = sent();
    before.player.show.hush();
    assert.equal(before.keys().length, 0);
    assert.deepEqual([before.says()[0], before.says().at(-1)], [first, fourth], 'not played yet, it is the reel as it came');
    assert.equal(before.player.show.before, null);
    assert.doesNotMatch(before.player.show.reel.intro ?? '', /guess/);
    const during = sent();
    await during.keys()[2].press();
    during.player.show.hush();
    assert.equal(during.player.show.end.label, 'The answer:');
    const g = fakeContext();
    during.player.show.reel.scenes.at(-1).draw(9, createKit(g));
    assert.ok(!g.texts.some(({ str }) => /It was|Not the/.test(str)), 'the line\'s own picture, and nobody found out');
    assert.ok(!during.player.show.before.stands);
  });

  it('is sent to a page only where the reel was asked for in our own words: the same reel, asked for in anybody\'s own, has none, nor what they typed', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-guess-'));
    const record = async (dir) => {
      const { scenes } = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
      mkdirSync(join(dir, 'audio'), { recursive: true });
      scenes.forEach((scene, i) => writeFileSync(join(dir, 'audio', `clip${i}.mp3`), 'ID3'));
      writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips: scenes.map(({ say }, i) => ({ text: say, file: `clip${i}.mp3`, seconds: 6 })) }));
    };
    const reels = new Reels({ store: new DiskStore(tmp), record, video: async (dir, out) => writeFile(out, 'an mp4'), picture: async () => Buffer.from('a png'), log: () => {} });
    const server = createService({ reels, baseUrl: 'https://reels.example', writer: async () => popcorn(), log: () => {} });
    await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
    const local = `http://127.0.0.1:${server.address().port}`, headers = { 'content-type': 'application/json', origin: 'https://reels.example', 'x-reel-place': 'GB' };
    // what somebody who was sent it is given: its page, and all that its page asks for, with no key
    const sent = async (notes) => {
      const { id } = await (await fetch(`${local}/try`, { method: 'POST', headers, body: JSON.stringify({ notes }) })).json();
      await server.written();
      await reels.idle();
      const [page, play, next] = await Promise.all(['', '/play.json', '/next.json'].map(async (at) => (await fetch(`${local}/r/${id}${at}`)).text()));
      assert.equal(JSON.parse(play).state, 'ready');
      return { all: page + play + next, play: JSON.parse(play), next: JSON.parse(next).next };
    };
    try {
      assert.equal((await sent([POPCORN])).play.guess.did, 1);
      for (const typed of ['Why does popcorn pop? My Doris always asks', 'my Doris has dementia, why does popcorn pop when she cooks', 'why does popcorn pop for Doris', 'Doris popcorn']) {
        const { all, play, next } = await sent([typed]);
        assert.equal(play.guess, undefined, typed);
        assert.equal(play.playful, undefined, 'so no faces, no bow and no film either');
        assert.deepEqual(next, []);
        assert.doesNotMatch(all, /Doris|dementia/i, 'nor a word of what was typed');
      }
    } finally {
      server.close(); server.closeAllConnections();
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('is only for whoever was sent the reel, and only before Play', () => {
    const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
    const watch = read('site/js/watch.js'), server = read('service/server.mjs'), css = read('site/css/site.css');
    const [, when] = /\n {4}if \((play\.guess && [^\n]*)\) \{\n {6}Object\.assign\(show, askFirst\(/.exec(watch);
    for (const not of ['moment.plays', '!maker', '!coming', '!helped', '!asked', '!pressed', '!player.pressed']) assert.ok(when.split(' && ').includes(not), not);
    assert.ok(watch.indexOf('askFirst({') < watch.indexOf('Object.assign(show, endFor(play, show))'), 'before its end is put together, whose film is wound back from the last line it plays');
    assert.match(server, /const guess = play\.playful && play\.reel && !status\.language \? guessFor\(/, 'and told only of the site\'s own questions');
    assert.ok(STAYS <= 1000, 'whoever pressed one waits no longer than it takes to see it was heard');
    // Play is still the one gold thing to press: to three of eight a gold key under each of them was a quiz, and they went elsewhere
    assert.match(css, /\n\.guess-key > span \{[^}]*background: #fffdf2;/);
  });

  // a reader of the code, 25 Dec 2026: the reel went back to its first order with a guess asked, said one line twice and never the one that answers it
  it('is answered though a recording of it would not load', async () => {
    const id = 'guessedwithonelinelost', scenes = popcorn().scenes, reel = popcorn(), sized = { scrollWidth: () => 80, clientWidth: () => 80, offsetHeight() { return this.classList?.contains?.('reel-screen') ? 200 : 40; } };
    const now = { state: 'ready', title: 'Popcorn', reel, taught: 'Steam bursts it.', playful: true, guess: guessFor(POPCORN, reel), clips: scenes.map(({ say }, i) => ({ text: say, file: `https://reels.example/r/${id}/audio/c${i}.mp3`, seconds: 4 })) };
    for (const [name, get] of Object.entries(sized)) Object.defineProperty(Object.prototype, name, { configurable: true, get, set(value) { Object.defineProperty(this, name, { value, writable: true, configurable: true }); } });
    try {
      await watching({ id, state: 'ready', answer: (path) => (path.includes('play.json') ? now : {}), seconds: (src) => (src.endsWith('/c2.mp3') ? null : 4) }, async ({ page, said, pass }) => {
        await pass(500);
        assert.ok(page.root.classList.contains('is-guessing'));
        page.start();
        await pass(45_000);
        const lines = said.map(({ under }) => under);
        assert.deepEqual([lines.at(-1), lines.length, new Set(lines).size, page.player.ended], [scenes[0].caption, 3, 3, true], 'every line that can be heard, once');
      });
    } finally {
      for (const name of Object.keys(sized)) delete Object.prototype[name];
    }
  });
});
