// The film on the home page's first screen (service/first.mjs, site/js/first.js): a question and the cartoon that answers it, silent, which plays with its voice once pressed.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it, mock } from 'node:test';
import { FIRST_FILM, FIRST_THEN, firstFilmHtml } from '../service/first.mjs';
import { lastingAt } from '../service/lasting.mjs';
import { TRY_MORE, TRY_ONE } from '../service/site.mjs';
import { sitePage } from '../service/site.mjs';
import { reelFromData } from '../src/format.js';
import { fakeContext } from './fake-canvas.js';

const read = (path, how = 'utf8') => readFileSync(new URL(`../${path}`, import.meta.url), how), canvas = existsSync(new URL('../node_modules/@napi-rs/canvas', import.meta.url));
const css = read('site/css/first.css'), reel = read(`reels/${FIRST_FILM}/reel.json`), clips = read(`reels/${FIRST_FILM}/audio/manifest.json`);
const { BAKED_MS, sceneAt, startFirst } = await import('../site/js/first.js');

/** What a moving WebP file is: { ms, loops }, how long it takes, and how many times it goes round. */
function webpOf(file) {
  let ms = 0, loops = null;
  for (let at = 12; at < file.length;) {
    const name = file.toString('latin1', at, at + 4), size = file.readUInt32LE(at + 4);
    if (name === 'ANMF') ms += file.readUIntLE(at + 8 + 12, 3);
    if (name === 'ANIM') loops = file.readUInt16LE(at + 8 + 4);
    at += 8 + size + (size % 2);
  }
  return { ms, loops };
}

describe('the film on the first screen', () => {
  const home = sitePage('home', 'https://reels.example', { values: { here: 'on' } });

  it('ends over the page on two questions to press, each with a page of its own that plays at once, and nowhere else', () => {
    // with nothing in mind, whoever had watched it had nothing to type: 12 fresh readers of 12 left there (29 Dec 2026)
    const page = sitePage('home', 'https://reels.example', { values: { here: 'on' } }), [, after, then] = /<div class="reel-nexts" data-after="([^"]+)" hidden>([\s\S]*?)<\/div>/.exec(page), theatre = read('site/js/theatre.js');
    assert.equal(after, FIRST_FILM);
    assert.deepEqual([...then.matchAll(/<a href="([^"]+)" data-still="([^"]+)">.*?<span>([^<]+)<\/span>/g)].map(([, href, still, words]) => [href, still, words]), FIRST_THEN.map((words) => [lastingAt(words), lastingAt(words).split('/').pop(), words]));
    for (const words of FIRST_THEN) assert.ok([...TRY_ONE, ...TRY_MORE].includes(words), `${words}: one the home page offers, whose pictures show the answer`);
    assert.match(theatre, /nexts\.hidden = nexts\.dataset\.after !== name;/, 'not after a reel of somebody\'s letter');
    assert.match(theatre, /askToPlay\(tabStorage\(\), one\.dataset\.still\);/, 'pressed, it plays as its page opens');
    for (const other of [sitePage('home', 'https://reels.example', { values: { here: 'off' } }), sitePage('how', 'https://reels.example', { values: { here: 'on' } })]) assert.doesNotMatch(other, /reel-nexts|\{\{thennext/);
  });

  it('is there before the box, one press on it playing the reel over the page, and is only on the home page', () => {
    assert.ok(home.indexOf('id="first-film"') < home.indexOf('id="mynotes-box"') && home.indexOf('id="first-film"') > home.indexOf('id="make"'));
    assert.match(home, new RegExp(`<button class="ff-press" type="button" data-reel="${FIRST_FILM}" data-kicker="[^"]+" aria-label="Play with sound: [^"]+"></button>`), 'its voice begins at the beginning (theatre.js)');
    assert.doesNotMatch(sitePage('how', 'https://reels.example'), /first-film|first\.css/);
    assert.ok(home.indexOf('/site/css/first.css') < home.indexOf('</head>'), 'and is never seen undressed');
    const film = home.match(/id="first-film"[\s\S]*?class="ff-perch"/)[0];
    assert.deepEqual([film.match(/<button/g).length, film.match(/class="ff-key"/g).length], [2, 1], 'the whole of it, and a pause: 41 of 48 fresh readers said that one key more was too much at once (26 Dec 2026)');
  });

  it('is put there by one line, with its question on the note, and is nobody\'s letter', () => {
    const other = firstFilmHtml('blue-sky'), titled = (name) => JSON.parse(read(`reels/${name}/reel.json`)).title;
    assert.match(other, /data-film="blue-sky"/); assert.doesNotMatch(other, new RegExp(FIRST_FILM));
    for (const [html, name] of [[other, 'blue-sky'], [home, FIRST_FILM]]) assert.ok(html.includes(`<p class="ff-note"><small>You ask: </small>${titled(name)}</p>`) && html.includes(`aria-label="Play with sound: ${titled(name)}"`), name);
    for (const file of ['site/js/first.js', 'site/css/first.css', 'site/pages/home.html']) assert.doesNotMatch(read(file), /wombat|poo\b/i, file);
    // 30 of 48 took Dracula's fine for a real one, note and all (26 Dec 2026)
    assert.match(titled(FIRST_FILM), /\?$/);
    assert.doesNotMatch(home.match(/id="first-film"[\s\S]*?class="ff-perch"/)[0], /letter|penalty|\bfine\b|\bpay\b/i);
  });

  it('has its pause in the corner of sky, over none of the words drawn in it (29 Dec 2026)', () => {
    const css = read('site/css/first.css'), CORNER = 13;   // of the picture's own cells, at its largest: a small phone
    assert.match(css, /\n\.ff-hold \{ position: absolute; right: 0; top: 0;/, 'at its foot on the left it stood on what the first scene is about');
    for (const { picture, caption } of JSON.parse(reel).scenes) for (const { text, x, y } of picture.labels ?? []) assert.ok(y > CORNER + 3 || x + text.length * 1.2 < 107 - CORNER, `${caption}: ${text} at ${x}, ${y}`);
  });

  it('can be followed in silence: its words are short enough to stand beside its key on a phone', () => {
    for (const { caption } of reelFromData(JSON.parse(reel)).scenes) assert.ok(caption && caption.length <= 36, `${caption?.length}: ${caption}`);
  });

  it('moves with no scripts, once, and small enough for a slow phone: npm run first-film', { skip: canvas ? false : 'npm install brings @napi-rs/canvas, which draws it' }, async () => {
    const { FPS, firstFrames } = await import('../scripts/first-film.mjs'), { loadImage, createCanvas } = await import('@napi-rs/canvas'), { frames, still } = await firstFrames();
    const film = read('site/art/first-film.webp', null), held = webpOf(film);
    assert.equal(held.loops, 1);
    assert.ok(Math.abs(held.ms - (frames / FPS) * 1000) < 100, `${held.ms} ms, and not ${(frames / FPS) * 1000}: made again after a change to the film`);
    assert.ok(film.length < 40 * 1024, `${film.length}`);
    // the picture held still is the end of its first scene, to the pixel: its labels are drawn a little otherwise from one machine to the next, so nearly all of them
    const now = still().getContext('2d').getImageData(0, 0, 640, 360).data, g = createCanvas(640, 360).getContext('2d');
    g.drawImage(await loadImage(read('site/art/first-still.webp', null)), 0, 0);
    const kept = g.getImageData(0, 0, 640, 360).data;
    let off = 0; for (let i = 0; i < kept.length; i += 4) if (Math.abs(kept[i] - now[i]) + Math.abs(kept[i + 1] - now[i + 1]) + Math.abs(kept[i + 2] - now[i + 2]) > 24) off += 1;
    assert.ok(off < 640 * 360 * 0.02, `${off} pixels are not as they are drawn now: npm run first-film`);
  });

  it('knows which scene it is at', () => {
    assert.deepEqual([sceneAt([1000, 500], 0), sceneAt([1000, 500], 1200), sceneAt([1000, 500], 9999)], [{ i: 0, ms: 0 }, { i: 1, ms: 200 }, { i: 1, ms: 499 }]);
  });

  it('is one picture, with nothing to pause, for whoever asks for less movement, on their device or here', () => {
    assert.match(home, /<source media="\(prefers-reduced-motion: reduce\)" srcset="\/site\/art\/first-still\.webp">/);
    assert.match(css, /\n:root\[data-motion="off"\] :is\(\.ff-moves, \.ff-hold\) \{ display: none; \}\n:root\[data-motion="off"\] \.ff-still \{ display: block; \}/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ :root:not\(\[data-motion="on"\]\) \.ff-hold \{ display: none; \}/);
  });

  it('says what this is over the film on a phone, once, where there is room: under the box it was below the first screen of an iPhone with its bars on', () => {
    const [, over] = css.match(/\n@media \(min-height: 38rem\) \{\n {2}@container hero \(min-width: 19\.9rem\) and \(max-width: 33\.99rem\) \{\n([\s\S]*?)\n {2}\}\n\}/);
    assert.match(over, /:root\[data-scripts\]:not\(\[data-account="in"\], \[data-ring\], \[data-size\], \[data-font\], \[data-space\]\) #make/, 'not beside who to ring, nor in letters too big or wide for it');
    assert.match(over, /& \.hero-lead \{ display: block;/); assert.match(over, /& \.mynotes-get \{ display: none; \}/);
    const words = (one) => home.match(one)[1].replace(/<[^>]+>/g, '').trim();
    assert.equal(words(/<p class="hero-lead">([\s\S]*?)<\/p>/), words(/<p class="mynotes-get"[^>]*>([\s\S]*?)<\/p>/), 'the one is the other, in another place');
  });

  it('holds the strip under it open for the tallest of its lines, unseen and unread, so nothing under it moves as they change', () => {
    const [, room] = home.match(/<p class="ff-says">[^<]+<\/p><div class="ff-room" aria-hidden="true">([\s\S]*?)<\/div>/), held = [...room.matchAll(/<span()>([^<]*)<\/span>/g)];
    assert.deepEqual(held.map(([, , line]) => line), JSON.parse(reel).scenes.map(({ caption }) => caption));
    assert.match(css, /\.ff-room \{ display: grid; visibility: hidden;/);
    assert.match(css, /:is\(\.ff-says, \.ff-room > span\) \{/, 'in the same letters');
  });

  it('gives way to the box where letters are bigger, wider or OpenDyslexic, so its key is on a phone\'s first screen', () => {
    assert.match(css, /\n:root:is\(\[data-size="2"\], \[data-size="3"\], \[data-space="2"\], \[data-space="3"\]\) \.ff \{ --rest: 31rem; --least: 5rem; \}/);
    assert.match(css, /\n@media \(max-width: 30rem\) and \(max-height: 50rem\) \{ :root\[data-font="opendyslexic"\] \.ff \{ display: none; \} \}/);
    for (const [high, size] of [[42, 3], [38, 2]]) assert.ok(css.includes(`\n@media (max-width: 25rem) and (max-height: ${high}rem) { :root[data-size="${size}"] .ff { display: none; } }\n`), `size ${size} on a small phone`);
  });

  it('gives a browser with no nested styles the plain page, and not half of this one', () => {
    assert.match(css, /\n\.ff \{ display: none; \}\n@supports selector\(&\) \{ \.ff \{ display: block; \} \}\n/, 'on an iPhone that stops at iOS 15 the film stood over the box, which began at 630 of 553');
    // Firefox 115, the last for Windows 7: a column for the film and none for the words had them down the page a letter to a line
    for (const [, block] of css.matchAll(/#make\[data-here="on"\] \{\n([\s\S]*?)\n {2,4}\}/g)) assert.match(block, /^ {4,6}& /, 'nothing outside a nest');
    assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').filter((rule) => /grid-(?:template-)?column/.test(rule)).join('\n'), /:has\(/, 'and no column of it leans on :has()');
  });
});

/** The home page as the film is on it, with a clock of its own: `to(ms)` draws every frame up to then. */
async function onThePage({ calm = false, late = 0, still = false } = {}) {
  const frames = [], heard = new Map(), drew = [], marks = new Map(), INK = '#141a2e', eyes = new Map();
  let clock = 1000 + late, seen = null, dialog = null;
  const face = Object.assign(fakeContext(), { clearRect: () => eyes.clear(), fillRect(x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) eyes.set(`${i},${j}`, this.fillStyle); } });
  const node = (name, more = {}) => ({
    name, dataset: {}, style: {}, textContent: '', toggleAttribute: (mark, on) => { marks.set(`${name} ${mark}`, on); }, setAttribute: (mark, said) => { marks.set(`${name} ${mark}`, String(said)); }, addEventListener: (type, fn) => { heard.set(`${name} ${type}`, fn); },
    offsetHeight: 225, get offsetWidth() { return name === 'film' && !('on' in holder.dataset) ? 0 : 400; }, getBoundingClientRect: () => ({ left: 900, top: 40, width: 62, height: 66 }), getContext: () => (name === 'reelie' ? face : Object.assign(fakeContext(), { rect() {}, clip() {}, clearRect: () => { drew.push(clock); } })), ...more
  });
  let holder = null;
  const parts = Object.fromEntries(['film', 'says', 'reelie', 'perch', 'hello', 'hold'].map((name) => [`.ff-${name}`, node(name)]));
  parts['.ff-moves > img'] = node('moves', { complete: true, naturalWidth: 640, currentSrc: `https://reels.example/site/art/first-${still ? 'still' : 'film'}.webp` });
  holder = node('holder', { querySelector: (part) => parts[part] });
  const root = { dataset: calm ? { motion: 'off' } : {}, hasAttribute: (mark) => mark === 'data-ring' && Boolean(root.ring) };
  holder.dataset = { film: FIRST_FILM };
  const doc = Object.assign(new EventTarget(), { hidden: false, documentElement: root, querySelector: () => dialog, createElement: () => ({ getContext: () => Object.assign(fakeContext(), { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} }) }), fonts: { load: async () => { throw new Error('no letters'); } } });
  const was = ['document', 'fetch', 'IntersectionObserver', 'requestAnimationFrame', 'cancelAnimationFrame', 'matchMedia', 'devicePixelRatio', 'performance', 'addEventListener'].map((one) => [one, Object.getOwnPropertyDescriptor(globalThis, one)]);
  for (const [one, value] of Object.entries({
    document: doc, fetch: async (url) => new Response(/manifest/.test(url) ? clips : reel), IntersectionObserver: class { constructor(fn) { seen = (on) => fn([{ isIntersecting: on }]); } observe() {} }, requestAnimationFrame: (fn) => frames.push(fn), cancelAnimationFrame: () => { frames.length = 0; },
    matchMedia: () => ({ matches: false, addEventListener() {} }), devicePixelRatio: 1, performance: { now: () => clock, getEntriesByName: (name) => (/first-film/.test(name) ? [{ responseEnd: 1000 }] : [{ startTime: 400 }]) }, addEventListener: (type, fn) => { heard.set(`page ${type}`, fn); }
  })) Object.defineProperty(globalThis, one, { value, configurable: true, writable: true });
  startFirst(holder);
  for (let i = 0; i < 20; i++) await new Promise(setImmediate);
  return {
    holder, root, film: parts['.ff-film'], says: parts['.ff-says'], perch: parts['.ff-perch'], hello: parts['.ff-hello'], marks, drew,
    to(ms) { for (; clock < 1000 + ms; clock += 20) for (const draw of frames.splice(0)) draw(clock); },
    press: (name) => heard.get(`${name} click`)(), setting: () => heard.get('page comfort')(), onScreen: (on) => seen(on), over: (on) => { dialog = on ? {} : null; },
    /** Where his left eye is, from where it is as he looks ahead. */
    get looks() { for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) if (eyes.get(`${12 + x},${12 + y}`) === INK && eyes.get(`${18 + x},${12 + y}`) === INK && eyes.get(`${12 + x},${13 + y}`) === INK) return [x, y]; return null; },
    point(clientX, clientY, type = 'pointermove') { doc.dispatchEvent(Object.assign(new Event(type), type === 'touchmove' ? { touches: [{ clientX, clientY }] } : { clientX, clientY })); },
    back() { for (const [one, had] of was) { if (had) Object.defineProperty(globalThis, one, had); else delete globalThis[one]; } }
  };
}
const sceneOne = 5200;   // how long its first scene lasts

describe('the film as it goes round', () => {
  const captions = reelFromData(JSON.parse(reel)).scenes.map(({ caption }) => caption);
  const page = async (how, does) => { mock.timers.enable({ apis: ['setTimeout'] }); const it = await onThePage(how); try { await does(it); } finally { mock.timers.reset(); it.back(); } };

  it('is drawn in whole pixels, however wide it stands, or what is under it shows between them', () => page({}, (it) => {
    it.to(sceneOne + 200);
    assert.deepEqual([it.film.width, it.film.height], [640, 360], 'two to one where it stands 400 wide');
  }));

  it('leaves the picture that came with the page to move, says its words with it, and goes on from its end', () => page({}, (it) => {
    it.to(300);
    assert.deepEqual([it.says.textContent, it.drew.length, it.hello.textContent], [captions[0], 0, 'Hello!']);
    it.to(sceneOne + 200);
    assert.deepEqual([it.holder.dataset.on, it.says.textContent], ['', captions[1]]);
    assert.ok(it.drew.length > 1);
  }));

  it('is where that picture has got to on a slow line, whenever this has come', () => page({ late: 3000 }, (it) => {
    it.to(3100);
    assert.deepEqual([it.says.textContent, it.drew.length], [captions[0], 0]);
    it.to(sceneOne + 200); assert.equal(it.says.textContent, captions[1]);
  }));

  it('goes on from its end at once where that picture had come to it', () => page({ late: 30_000 }, (it) => {
    it.to(30_200); assert.deepEqual([it.says.textContent, it.holder.dataset.on], [captions[0], '']);
    it.to(30_000 + sceneOne - BAKED_MS + 200); assert.equal(it.says.textContent, captions[1]);
  }));

  it('comes round to its beginning again', () => page({}, (it) => {
    it.to(60_000);
    const said = []; for (let ms = 60_000; ms < 110_000; ms += 200) { it.to(ms); if (said.at(-1) !== it.says.textContent) said.push(it.says.textContent); }
    assert.ok(said.join('|').includes([captions.at(-1), captions[0], captions[1]].join('|')), said.join('|'));
  }));

  it('holds where it is while it is paused, out of sight, under the reel it plays, or beside who to ring', () => page({}, (it) => {
    it.to(3000);
    const holds = (what, on, off) => { on(); it.to(it.now = (it.now ?? 3000) + 200); const at = it.says.textContent, many = it.drew.length; it.to(it.now += 20_000); assert.deepEqual([it.says.textContent, it.drew.length], [at, many], what); off(); };
    const many = it.drew.length;
    holds('paused', () => it.press('hold'), () => it.press('hold'));
    assert.ok(it.drew.length > many, 'and what it holds on is drawn: shown before it had a size, it was blank until it went on');
    assert.equal(it.marks.get('hold aria-pressed'), 'false');
    assert.equal(it.holder.dataset.on, '', 'drawn here from then on, as the picture that came with the page would not stop');
    holds('out of sight', () => it.onScreen(false), () => it.onScreen(true));
    holds('under the reel', () => it.over(true), () => it.over(false));
    holds('who to ring', () => { it.root.ring = true; }, () => { it.root.ring = false; });
    it.to(it.now += 6000); assert.equal(it.says.textContent, captions[1], 'and goes on from there');
  }));

  it('has him look at a mouse, or a finger that is moving the page, and ahead again once it has been still a while', () => page({}, (it) => {
    it.to(3000);
    it.point(1600, 73); it.to(3060); assert.deepEqual(it.looks, [1, 0]);
    it.point(200, -900, 'touchmove'); it.to(3120); assert.deepEqual(it.looks, [-1, -1]);
    it.point(931, 70, 'pointerdown'); it.to(3180); assert.deepEqual(it.looks, [0, 0]);
    it.point(1600, 73); it.to(3240); assert.deepEqual(it.looks, [1, 0]);
    it.to(12_000); assert.deepEqual(it.looks, [0, 0]);
  }));

  it('has him say hello once, and something else each time he is pressed', () => page({}, (it) => {
    it.to(100);
    assert.deepEqual([it.perch.dataset.says, it.hello.textContent], ['', 'Hello!']);
    mock.timers.tick(3000); assert.equal(it.perch.dataset.says, undefined);
    it.press('perch'); assert.deepEqual([it.perch.dataset.says, it.hello.textContent], ['', 'Tea?']);
    mock.timers.tick(3000); it.to(60_000); assert.equal(it.perch.dataset.says, undefined, 'and not each time the film comes round');
  }));

  it('is held still for whoever asked for that, and moves again as they change their mind', () => page({ calm: true }, (it) => {
    it.to(20_000);
    assert.deepEqual([it.holder.dataset.on, it.says.textContent, it.drew.length, it.perch.dataset.says], [undefined, captions[0], 0, undefined]);
    it.root.dataset.motion = 'on'; it.setting(); it.to(20_100);
    assert.equal(it.holder.dataset.on, '');
    it.root.dataset.motion = 'off'; it.setting(); it.to(20_200);
    assert.equal(it.holder.dataset.on, undefined);
  }));

  it('moves for whoever chose Moving here, though their device asks for less and gave them the still picture', () => page({ still: true }, (it) => {
    it.to(100); assert.equal(it.holder.dataset.on, '');
  }));
});
