// The examples page (service/examples.mjs, site/js/examples.js): a wall of the questions the site has a drawn answer to, and one empty frame.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { bigOnes, cutHtml, fullWall, ON_FRONT, onWall, wallHtml } from '../service/examples.mjs';
import { createService } from '../service/server.mjs';
import { sitePage, TRY_MORE, TRY_ONE } from '../service/site.mjs';
import { staticFile } from '../service/static.mjs';
import { askedOn, dayIn, DAYS, threeOf } from '../service/today.mjs';
import { filmOf } from '../service/tries.mjs';
import { WALL } from '../service/wall.mjs';
import { startWall } from '../site/js/examples.js';
import { askedToPlay } from '../site/js/reels.js';
import { WALL_ASKED, wordsAt } from '../site/js/unsent.js';

const canvas = await import('@napi-rs/canvas').catch(() => null);

/** What is left empty as a browser fills rows of `across` with these, each one small place or (big) two by two, the next that fits going in the first gap. */
function gaps(bigs, across) {
  const taken = new Set(), free = (x, y) => x < across && !taken.has(y * across + x);
  for (const big of bigs) {
    for (let at = 0; ; at++) {
      const x = at % across, y = Math.floor(at / across), its = big ? [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]] : [[x, y]];
      if (!its.every(([a, b]) => free(a, b))) continue;
      for (const [a, b] of its) taken.add(b * across + a);
      break;
    }
  }
  return across * (Math.max(...[...taken].map((at) => Math.floor(at / across))) + 1) - taken.size;
}

describe('the wall of questions', () => {
  const html = wallHtml(), frames = html.match(/<li[\s\S]*?<\/li>/g), asked = frames.flatMap((one) => one.match(/data-asked="([^"]+)"/)?.[1].replace(/&#39;/g, "'") ?? []);

  it('has each of them once, one of the things to try, with a still of its own film and its words', () => {
    assert.ok(asked.length >= 50, `${asked.length}`);
    assert.equal(new Set(asked).size, asked.length);
    assert.deepEqual(asked.filter((words) => ![...TRY_ONE, ...TRY_MORE].includes(words)), [], 'each is kept ready, so a press plays it');
    for (const words of asked) {
      const { name, scene } = filmOf(words), one = frames.find((frame) => frame.includes(`data-asked="${words}"`));
      assert.ok(one.includes(`src="/site/art/film-${name}.png"`) && one.includes(`data-still="${name}"`) && one.includes(`<span>${words}</span>`), words);
      const png = Buffer.from(staticFile(`/site/art/film-${name}.png`).bytes);
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [107, 61], `${words}: npm run films`);
      // pointed at, the still starts to move: the film over it is of the same scene, or the picture would jump to another
      assert.equal(WALL.find((film) => film.words === words)?.scene, scene, `${words}: the still in service/tries.mjs and the film in service/wall.mjs`);
    }
  });

  it('keeps one frame for whoever is looking, on the first screen, which leads to the box', () => {
    assert.equal(frames.findIndex((one) => one.includes('asked-yours')), 3);
    assert.match(frames[3], /<a href="\/#make"><span class="asked-line">What about you\?<\/span><strong class="btn btn-gold">Ask your own<\/strong><\/a>/);
  });

  it('ends the letters with a frame that reaches the end of its row, however many letters there are', () => {
    const css = readFileSync(new URL('../site/css/examples.css', import.meta.url), 'utf8');
    const wide = css.match(/@container asked \(min-width: 36rem\) \{\n([\s\S]*?)\n\}/)[1], phone = css.replace(wide, '');
    const span = (rules, nth) => Number(rules.match(new RegExp(`\\.asked-letters > \\.asked-yours:nth-child\\(${nth.replace('+', '\\+')}\\) \\{ grid-column: span (\\d)`))?.[1] ?? 0);
    for (let letters = 8; letters < 24; letters++) {
      const nth = letters + 1, two = nth % 2 ? span(phone, 'odd') : 1;
      const four = nth % 4 === 1 ? span(wide, '4n + 1') : nth % 4 === 2 ? span(wide, '4n + 2') : two;
      assert.equal((letters + two) % 2, 0, `${letters} letters on a phone`);
      assert.equal((letters + four) % 4, 0, `${letters} letters on a laptop`);
    }
  });

  it('says of each that it plays, and for how long, where its reel is ready to be played', () => {
    const lasts = new Map([[asked[0], 41], [asked[1], 64]]), said = wallHtml({ lasts }).match(/<li[\s\S]*?<\/li>/g);
    assert.match(said[0], /alt=""><time class="asked-lasts" datetime="PT41S">0:41<\/time><span>Why does popcorn pop\?<\/span>/);
    assert.match(said[1], /datetime="PT64S">1:04<\/time>/);
    assert.equal(said.filter((one) => one.includes('asked-lasts')).length, 2, 'and nothing of one that a press would only put in the box');
  });

  it('has something useful near the top, among the odd ones', () => {
    for (const words of ['How do you make a strong password?', 'How do you keep cut flowers alive longer?']) assert.ok(asked.indexOf(words) < 6, words);
    assert.equal(asked[0], WALL[0].words, 'after the popcorn, whose film comes first (films.js)');
  });

  it('says that asking needs no sign-up, in the box\'s own words, and leaves the gold to its own key', () => {
    const page = (door) => sitePage('examples', 'https://reels.example', { door, values: { here: 'on' } }), css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(page(null), /Ask your own<\/strong><span class="asked-free">No sign-up<\/span><\/a>/);
    assert.match(page({ sitekey: 'k', signUp: true, free: { most: 3, period: 'month' }, ways: [] }), /Ask your own<\/strong><span class="asked-free promise-start">No sign-up to start<\/span><\/a>/);
    assert.match(css, /\nbody:is\([^{]*\.page-examples[^{]*\) \.top \.top-make \{ --bg: #ffffff;/);
  });

  it('has no gap in it and no short last row, on a laptop, a tablet or a wide screen, now and as more are drawn', () => {
    const bigs = frames.map((one) => one.includes('asked-big'));
    for (const across of [4, 6, 8]) assert.equal(gaps(bigs, across), 0, `${across} across`);
    assert.equal(bigs.filter((big) => !big).length % 2, 0, 'on a phone a big one is a row, and the rest are in twos');
    for (let n = 56; n < 118; n++) {
      const all = Array.from({ length: n }, (_, i) => `Question ${i}?`), { asked: up, big } = fullWall(all);
      assert.ok(n - up.length < 3 && big > 0 && big < up.length / 3, `${n}: ${up.length} up, ${big} big`);
      assert.equal((up.length + 3 * big + 4) % 24, 0, `${n}`);
      assert.equal(new Set(bigOnes(up, big)).size, big, `${n}`);
      // whichever of them have the fewest words, and so are the big ones
      for (const turn of [3, 5, 7, 11]) {
        const said = up.map((_, i) => `${i} ${'?'.repeat((i * turn) % 13)}`), isBig = new Set(bigOnes(said, big)), them = said.map((words) => isBig.has(words));
        them.splice(3, 0, true);   // the empty frame
        for (const across of [4, 6, 8]) assert.equal(gaps(them, across), 0, `${n}, ${across} across`);
      }
    }
  });

  it('leaves out the three over it, whichever day it is, and is as full without them', () => {
    for (let n = 0; n < DAYS.length; n++) {
      const three = threeOf(dayIn(Date.UTC(2026, 11, 26 + n, 12))), wall = wallHtml({ besides: three }), up = wall.match(/<li[\s\S]*?<\/li>/g), words = [...wall.matchAll(/data-asked="([^"]+)"/g)].map(([, one]) => one.replace(/&#39;/g, "'"));
      assert.equal(new Set([...three, ...words]).size, onWall(), `${three[1]}: every one of them is on the page, once`);
      assert.equal(words.length, onWall() - 3, three[1]);
      for (const across of [4, 6, 8]) assert.equal(gaps(up.map((one) => one.includes('asked-big')), across), 0, `${three[1]} ${across} across`);
    }
  });

  it('draws the shortest big, as their words are as big as a poster', () => {
    const last = Array.from({ length: 8 }, (_, i) => `${i}?`);   // the last eight are always small, however short
    assert.deepEqual(bigOnes(['Why does rain smell so good?', 'Why is it?', 'How do ants all find your picnic?', 'Who?', ...last], 2), ['Why is it?', 'Who?']);
  });
});

describe('the cut of the wall on the front page', () => {
  const home = (here, lasts = null) => sitePage('home', 'https://reels.example', { values: { here, lasts } }), html = cutHtml(), frames = html.match(/<li[\s\S]*?<\/li>/g), wall = wallHtml();

  it('is there where reels are made here, and the posters of the site\'s own reels are where none are', () => {
    assert.match(home('on'), /<section class="asked asked-cut" id="examples" aria-labelledby="examples-title">/);
    assert.doesNotMatch(home('on'), /class="posters"/);
    assert.match(home('off'), /<section class="section night cinema" id="examples"[\s\S]*?<ul class="posters">\s*<li/);
    assert.doesNotMatch(home('off'), /asked-(cut|wall)/);
    for (const here of ['on', 'off']) { assert.doesNotMatch(home(here), /\{\{|\$\{/, here); assert.match(home(here), /<a href="\/how">How it works and questions/, here); }
  });

  it('fills its rows on a phone, a tablet and a laptop, and its last frame, which leads to the rest, ends the last of them', () => {
    const bigs = frames.map((one) => one.includes('asked-big'));
    assert.equal(bigs.length, ON_FRONT.length + 1);
    for (const across of [4, 6]) assert.equal(gaps(bigs, across), 0, `${across} across`);
    assert.equal(bigs.slice(0, -1).filter((big) => !big).length % 2, 0, 'on a phone a big one is a row, and the rest are in twos');
    assert.match(frames.at(-1), new RegExp(`<a href="/examples"><span class="asked-line">And ${onWall() - ON_FRONT.length} more\\.</span><strong class="btn btn-gold">See them all</strong></a>`));
    for (const width of ['36rem', '100rem']) assert.match(readFileSync(new URL('../site/css/examples.css', import.meta.url), 'utf8'), new RegExp(`@container asked \\(min-width: ${width}\\) \\{[^\\n]*--across: ${width === '36rem' ? 4 : 6};`), 'never eight, which leaves a hole');
  });

  it('says how many more there are with the day\'s question counted among those it shows', () => {
    const shows = (html) => [html.match(/data-asked="/g).length, Number(/And (\d+) more\./.exec(html)[1])];
    for (const besides of [[], [askedOn('2026-12-27')]]) { const [shown, more] = shows(cutHtml({ besides, today: besides.join('') })); assert.equal(shown + besides.length + more, onWall(), `${besides}`); }
    const [shown, more] = shows(cutHtml({ besides: [askedOn('2026-12-31'), 'How do you open a stuck jar?'], today: 'a' }));
    assert.equal(shown + 1 + more, onWall(), 'and not the one ready in the box, which a computer does not show');
  });

  it('is of other questions than the box has over it, and the wall itself opens on others again', () => {
    assert.deepEqual(ON_FRONT.filter((words) => TRY_ONE.includes(words)), []);
    const asked = [...wall.matchAll(/data-asked="([^"]+)"/g)].map(([, words]) => words.replace(/&#39;/g, "'"));
    assert.deepEqual(ON_FRONT.filter((words) => !asked.includes(words)), [], '"And 51 more" is of the same wall');
    assert.deepEqual(asked.slice(0, 24).filter((words) => ON_FRONT.includes(words)), [], 'met again at the top, six readers in eight wondered if they had left the front page');
    assert.equal(asked.length, onWall());
    const page = sitePage('examples', 'https://reels.example', { values: { here: 'on' } }), title = /<h2 id="examples-title">([^<]+)</.exec(html)[1];
    assert.match(page, new RegExp(`<h1 id="asked-title">${onWall()} things somebody had to ask\\.</h1>`));
    assert.doesNotMatch(page, new RegExp(`<h1[^>]*>${title}`), 'and says that it is the lot');
  });

  it('has its headings a little smaller on a phone, so another number at the head of one makes no third line of it', () => {
    // "80 things / somebody / had to ask." at 384 to 393, where "62 things" had taken two lines (25 Dec 2026)
    const css = readFileSync(new URL('../site/css/examples.css', import.meta.url), 'utf8');
    for (const [head, most] of [['h1', '3.875rem'], ['h2', '3.25rem']]) assert.ok(new RegExp(`\\.asked-head ${head} \\{[^}]*font-size: clamp\\(1\\.5rem, max\\(5vw, min\\(6\\.75vw, 1\\.75rem\\)\\), ${most.replace('.', '\\.')}\\);`).test(css), head);
  });

  it('is of links to each one\'s own page: one that led to the box would only bring the box on this page into sight', () => {
    for (const one of frames.slice(0, -1)) assert.match(one, /<a class="asked-one" href="\/watch\/([a-z0-9-]+)" data-asked="[^"]+" data-still="\1"/);
  });

  it('says how long each is, as the wall does', () => {
    assert.match(home('on', new Map([[ON_FRONT[0], 42]])), /datetime="PT42S">0:42<\/time><span>Why do flamingos stand on one leg\?<\/span>/);
  });

  it('has its small words in the letters the reader chose, and only the big ones in the pixel font', () => {
    const css = readFileSync(new URL('../site/css/examples.css', import.meta.url), 'utf8');
    assert.match(css, /\n\.asked-one span \{[^}]*font: 500 min\(1\.0625rem, [^;]*\)\/1\.25 var\(--font\);/);
    assert.match(css, /\n\.asked-big \.asked-one span \{[^}]*font: min\(2\.875rem, 11\.5cqi\)\/0\.95 var\(--pixel\);/);
  });
});

describe('a question on the wall', () => {
  it('has no word cut in two, however many are in a row and whatever letters the reader chose', { skip: canvas ? false : 'npm install brings @napi-rs/canvas, which measures the words' }, () => {
    const css = readFileSync(new URL('../site/css/examples.css', import.meta.url), 'utf8'), g = canvas.createCanvas(9, 9).getContext('2d');
    const said = (rule, name) => Number(new RegExp(`\\n${rule} \\{[^}]*${name}: ([\\d.]+)`).exec(css)[1]), usual = '\\.asked-wall', by = (what) => `:root\\[data-${what}\\] \\.asked-wall`;
    const words = [...new Set(WALL.flatMap((one) => one.words.split(/[\s-]+/)))], letters = Math.max(...words.map((word) => word.length));
    for (const [file, room] of [['lexend', said(usual, '--word')], ['atkinson-hyperlegible-next', said(usual, '--word')], ['opendyslexic-regular', said(by('font="opendyslexic"'), '--word')]]) {
      assert.ok(canvas.GlobalFonts.registerFromPath(new URL(`../site/fonts/${file}.woff2`, import.meta.url).pathname, file), file);
      g.font = `500 100px ${file}`;
      for (const word of words) assert.ok(g.measureText(word).width / 100 + (file.startsWith('open') ? 0 : 0.012 * word.length) <= room, `"${word}" is longer than ${room} in ${file}: say so in --word`);
    }
    for (const [space, tracking] of [[2, 0.05], [3, 0.09]]) assert.ok(tracking * letters <= said(by(`space="${space}"`), '--airy') + 1e-9, `the room between ${letters} letters, at ${space}`);
    const small = /\n\.asked-one span \{([^}]*)\}/.exec(css)[1];
    assert.match(small, /letter-spacing: var\(--tracking\);/, 'in its own letters: handed down, the room between them is that of the page, in bigger ones, and a word at the widest was still cut');
    // and the letters are no bigger than lets the longest be in one piece, by how many there are in a row
    assert.match(css, /min\(1\.0625rem, \(100cqi \/ var\(--across\) - 2 \* var\(--in\) - 0\.2rem\) \/ \(var\(--word\) \+ var\(--airy\)\)\)/);
    assert.doesNotMatch(css.replace('repeat(var(--across), minmax(0, 1fr))', ''), /asked-wall \{ grid-template-columns/, 'how many is said in --across alone');
  });
});

describe('the examples page', () => {
  const page = (here) => sitePage('examples', 'https://reels.example', { values: { here } });

  it('is where Examples in the bar leads, marked there as the page it is, where reels are made here', () => {
    assert.match(page('on'), /<a class="top-examples" href="\/examples" aria-current="page">/);
    assert.match(sitePage('home', 'https://reels.example', { values: { here: 'on' } }), /<a class="top-examples" href="\/examples">/);
    assert.match(sitePage('home', 'https://reels.example', { values: { here: 'off' } }), /<a class="top-examples" href="\/#examples">/, 'and to the posters where none are');
    assert.doesNotMatch(page('on'), /\{\{/);
  });

  it('is there only where a press would play something', async () => {
    const reels = { narrators: [], usual: 'peter' };
    for (const [writer, status, to] of [[{ made: {} }, 200, null], [null, 302, '/#examples']]) {
      const server = createService({ reels, writer, baseUrl: 'http://localhost:8787' });
      await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
      try {
        const res = await fetch(`http://127.0.0.1:${server.address().port}/examples`, { redirect: 'manual' });
        assert.deepEqual([res.status, res.headers.get('location')], [status, to]);
      } finally {
        server.close();
        server.closeAllConnections();
      }
    }
  });

  it('has a picture of the wall itself for a link to it, and a name that says examples of what', () => {
    assert.match(page('on'), /<title>Examples: questions answered in short cartoons - Pixel Reel<\/title>/);
    assert.match(page('on'), /<meta property="og:image" content="https:\/\/reels\.example\/site\/art\/share-examples\.png">/);
    const png = Buffer.from(staticFile('/site/art/share-examples.png').bytes);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
    assert.ok(png.length < 60_000, `${png.length}`);
  });

  it('weighs little: every still together is less than one photo', () => {
    const all = [...page('on').matchAll(/\/site\/art\/(film-[a-z0-9-]+\.png)/g)].reduce((sum, [, name]) => sum + readFileSync(new URL(`../site/art/${name}`, import.meta.url)).length, 0);
    assert.ok(all < 90_000, `${all}`);
  });
});

describe('a question on the wall', () => {
  it('is one with a film: tomorrow\'s, still in the dark, is not played, and pressed does nothing', async () => {
    await stand(async ({ heard, fetched, frames }) => {
      const next = { closest: (what) => (what === '.asked-one' ? next : null), matches: () => true, dataset: {} };
      heard.click({ target: next });
      heard.pointerover({ target: next, pointerType: 'mouse' });
      assert.deepEqual([fetched, frames], [[], []]);
    });
  });
  const settled = () => new Promise((go) => { setImmediate(go); });
  /** A wall with one question on it, and what is heard and kept, where no film ever comes. */
  async function stand(run, { still = false, saveData = false, pathname = '/' } = {}) {
    const heard = {}, kept = new Map(), frames = [], canvas = { getContext: () => ({}), isConnected: false, remove() { canvas.isConnected = false; } };
    const one = { pathname, dataset: { asked: 'Why does popcorn pop?', still: 'why-does-popcorn-pop', film: '0' }, matches: () => true, closest: (what) => (['.asked-one', 'a.asked-one'].includes(what) ? one : null), querySelector: () => ({ after: () => { canvas.isConnected = true; } }) };
    const watched = [];
    const was = ['document', 'sessionStorage', 'fetch', 'requestAnimationFrame', 'cancelAnimationFrame', 'matchMedia', 'navigator', 'IntersectionObserver', 'MutationObserver'].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
    const set = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    const fetched = [], root = { dataset: still ? { motion: 'off' } : {}, hasAttribute: (name) => name === 'data-ring' && 'ring' in root.dataset };
    set('document', { readyState: 'complete', createElement: () => canvas, documentElement: root });
    set('MutationObserver', class { constructor(fn) { root.changed = fn; } observe() {} });
    set('sessionStorage', { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value), removeItem: (key) => kept.delete(key) });
    set('fetch', async (url) => { fetched.push(url); throw new TypeError('Failed to fetch'); });
    set('requestAnimationFrame', (step) => frames.push(step));
    set('cancelAnimationFrame', () => { frames.length = 0; });
    set('navigator', { connection: { saveData } });
    set('IntersectionObserver', class { constructor(fn) { this.fn = fn; watched.push(this); } observe(target) { this.target = target; } });
    set('matchMedia', () => ({ matches: false, addEventListener() {} }));
    try {
      startWall({ addEventListener: (type, fn) => { heard[type] = fn; }, querySelectorAll: () => [one] });
      await run({ heard, one, fetched, frames, watched, root });
      await settled();
    } finally {
      for (const [name, had] of was) { if (had) Object.defineProperty(globalThis, name, had); else delete globalThis[name]; }
    }
  }

  it('stands still while the page says who to ring, to somebody who has typed their own trouble in the box over it', async () => {
    await stand(({ heard, one, frames, root }) => {
      heard.pointerover({ pointerType: 'mouse', target: one });
      assert.equal(frames.length, 1, 'pointed at, it plays');
      root.dataset.ring = '';
      root.changed();
      assert.equal(frames.length, 0, 'and is stopped where it was playing');
      heard.pointerover({ pointerType: 'mouse', target: one });
      assert.equal(frames.length, 0);
    }, { pathname: '/watch/why-does-popcorn-pop' });
  });

  it('is noted for its own page as it is pressed, which plays it as it opens', async () => {
    await stand(({ heard, one }) => {
      heard.click({ target: one, ctrlKey: true });
      assert.equal(askedToPlay(globalThis.sessionStorage, 'why-does-popcorn-pop'), false, 'opened in a tab of its own, it waits there for Play');
      heard.click({ target: one });
      assert.equal(askedToPlay(globalThis.sessionStorage, 'why-does-popcorn-pop'), true);
      assert.deepEqual(wordsAt(globalThis.sessionStorage, WALL_ASKED), [], 'and nothing goes to the box');
    }, { pathname: '/watch/why-does-popcorn-pop' });
  });

  it('is kept for the box as it is pressed, which plays its reel, where it has no page yet', async () => {
    await stand(({ heard, one }) => {
      for (const held of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) heard.click({ target: one, ...held });
      assert.equal(globalThis.sessionStorage.getItem('pixelreel-asked:wall') ?? null, null, 'opened in a tab of its own, this one asks for nothing');
      heard.click({ target: one });
      assert.deepEqual(wordsAt(globalThis.sessionStorage, WALL_ASKED), ['Why does popcorn pop?', 'why-does-popcorn-pop'], 'and the name of its still, which is big in the dark until the reel comes (boot.js)');
    });
  });

  it('is played once by itself as it comes to the middle of the screen, where nobody can point, and never where movement or data is to be kept down', async () => {
    await stand(({ one, fetched, frames, watched: [watch] }) => {
      assert.equal(watch.target, one);
      watch.fn([{ target: one, isIntersecting: false }]);
      assert.deepEqual([fetched, frames.length], [[], 0], 'nothing until it is there');
      watch.fn([{ target: one, isIntersecting: true }]);
      assert.deepEqual([fetched, frames.length], [['/site/art/wall-3.films'], 1], 'the small pack it is in, and no more');
      watch.fn([{ target: one, isIntersecting: true }]);
      assert.equal(frames.length, 1, 'not twice');
    });
    for (const quiet of [{ still: true }, { saveData: true }]) await stand(({ watched }) => assert.equal(watched.length, 0), quiet);
  });

  // the wall drew nothing sixty times a second for as long as the page was open, and no other film on it ever played (24 Dec 2026)
  it('is let go where its film does not come, so that the next plays, and is asked for again when it is next there', async () => {
    await stand(async ({ one, fetched, frames, watched: [watch] }) => {
      watch.fn([{ target: one, isIntersecting: true }]);
      assert.equal(frames.length, 1);
      await settled();
      assert.equal(frames.length, 0, 'nothing is waited for any more');
      watch.fn([{ target: one, isIntersecting: false }]);
      watch.fn([{ target: one, isIntersecting: true }]);
      assert.deepEqual([fetched.length, frames.length], [2, 1], 'and the internet may be back by then');
    });
  });

  it('asks for the films only once one is pointed at with a mouse, never for a finger, nor for whoever wants less movement', async () => {
    await stand(({ heard, one, fetched }) => {
      assert.deepEqual(fetched, [], 'nothing on the way in');
      heard.pointerover({ target: one, pointerType: 'touch' });
      assert.deepEqual(fetched, []);
      heard.pointerover({ target: one, pointerType: 'mouse' });
      assert.ok(fetched.length > 0);
    });
    await stand(({ heard, one, fetched }) => {
      heard.pointerover({ target: one, pointerType: 'mouse' });
      assert.deepEqual(fetched, []);
    }, { still: true });
  });
});
