// On a phone, Count Dracula's letter is the first of the things to try, and a press brings it there to be eaten (site/js/letter.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { sitePage } from '../service/site.mjs';
import { fakeContext } from './fake-canvas.js';

const css = readFileSync(new URL('../site/css/letter.css', import.meta.url), 'utf8');
const site = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');

/** The page as letter.js sees it: the letter, its key among the things to try, and whatever is done to them, in `did`. */
async function onThePage({ calm = false, hidden = false, lost = false, writing = false, feeds = null } = {}) {
  const did = [], frames = [], heard = new Map(), marks = new Set();
  const node = (name) => ({
    name, style: { setProperty() {} }, hidden: true, complete: true, naturalWidth: lost ? 0 : 704, childNodes: [], classList: { add() {}, remove() {} }, replaceChildren() {}, naturalHeight: 985, dataset: {}, setAttribute() {}, append() {},
    addEventListener: (type, fn, how) => { heard.set(`${name} ${type}`, fn); how?.signal?.addEventListener('abort', () => heard.delete(`${name} ${type}`)); }, focus: () => { did.push(`${name} has the keyboard`); }, getBoundingClientRect: () => ({ width: 343, height: 112 }), getContext: () => fakeContext()
  });
  const parts = Object.fromEntries(['.munch-page', '.munch-press', '.munch-watch', '.munch-answer'].map((part) => [part, node(part)]));
  parts['.munch-page'].dataset.answer = '/site/art/letter-answer.png';
  const holder = Object.assign(node('letter'), {
    parentElement: node('hero'), offsetWidth: hidden ? 0 : 352,
    querySelector: (part) => parts[part], querySelectorAll: () => [], matches: () => false, scrollIntoView: (how) => { did.push(`scrolled ${how.block} ${how.behavior}`); },
    hasAttribute: (mark) => marks.has(mark), toggleAttribute: (mark, on) => { marks[on ? 'add' : 'delete'](mark); }
  });
  const ask = Object.defineProperties(node('ask'), Object.getOwnPropertyDescriptors({ replaceChildren(...now) { this.childNodes = now; }, get lastElementChild() { return this.childNodes.findLast((one) => typeof one !== 'string') ?? null; }, childNodes: [{ textContent: 'What does this letter want?' }], replaceWith: (other) => { did.push(`${other.name} in the place of ask`); } }));
  const yours = node('yours');
  const box = { 'mynotes-files': Object.assign(node('photos'), { click: () => { did.push('photos asked for'); } }), 'munch-ask': ask, 'mynotes-box': node('box'), 'mynotes-try-says': Object.assign(node('says'), { textContent: '' }) };
  const was = ['document', 'Image', 'ResizeObserver', 'requestAnimationFrame', 'cancelAnimationFrame', 'getComputedStyle', 'matchMedia', 'devicePixelRatio', 'addEventListener'].map((one) => [one, Object.getOwnPropertyDescriptor(globalThis, one)]);
  const set = (one, value) => Object.defineProperty(globalThis, one, { value, configurable: true, writable: true });
  const answer = node('answer');
  set('Image', function Image() { return answer; }); set('addEventListener', (type, fn) => { heard.set(`page ${type}`, fn); });
  set('ResizeObserver', class { observe() {} });
  set('requestAnimationFrame', (fn) => frames.push(fn)); set('cancelAnimationFrame', () => {});
  set('getComputedStyle', () => ({ position: 'absolute' })); set('devicePixelRatio', 1);
  set('matchMedia', (asks) => ({ matches: /hover: hover/.test(asks) || calm, addEventListener() {} }));
  set('document', undefined);
  const { startLetter } = await import('../site/js/letter.js');
  const doc = Object.assign(new EventTarget(), { querySelectorAll: () => [yours], querySelector: () => null, getElementById: (id) => box[id] ?? null, createElement: (tag) => node(tag), documentElement: { dataset: calm ? { motion: 'off' } : {} }, activeElement: writing ? { matches: () => true } : null });
  set('document', doc);
  startLetter(holder, feeds ?? (async () => ({ startFeed: () => ({ hold: (clip) => { did.push(`he holds ${clip.type}`); } }) })));
  await new Promise(setImmediate);
  const gives = (clip) => { const e = new CustomEvent('boxfile', { detail: clip, cancelable: true }); doc.dispatchEvent(e); return e; };
  return { did, holder, gives, ask, says: box['mynotes-try-says'], hero: holder.parentElement, page: parts['.munch-page'], answer, press: (name, how = 'click') => heard.get(`${name} ${how}`)(), back: () => { for (const [one, had] of was) { if (had) Object.defineProperty(globalThis, one, had); else delete globalThis[one]; } } };
}

describe('the letter among the things to try, on a phone', () => {
  it('is first of them, a question as they are, with somebody holding it up, and no name on it', () => {
    const home = sitePage('home', 'https://reels.example', { values: { here: 'on' } });
    const [, between] = /<div class="mynotes-try" id="mynotes-try">[\s\S]*?Easier reading<\/span><\/button>\s*<\/div>([\s\S]*?)<ul class="mynotes-try-list"/.exec(home);
    assert.match(between, /^\s*<button class="mynotes-try-one has-film munch-ask" id="munch-ask" type="button"><span class="film"><img src="\/site\/art\/film-letter\.png" width="107" height="61" alt="" loading="lazy"><\/span><span>What does this letter want\?<\/span><\/button>\s*$/);
    assert.equal(home.split('id="munch-ask"').length, 2);
  });

  it('is on a phone alone, where the letter itself waits out of sight', () => {
    const whose = ':root[data-scripts]:not([data-account="in"]) #make[data-here="on"] > .mynotes:not([data-closed])', narrow = '@container hero not (min-width: 34rem) {\n';
    assert.ok(css.split(narrow)[1].split('\n}')[0].includes(`${whose} ~ .munch { display: none; }`));
    assert.ok(site.includes(`\n.mynotes-try-one.munch-ask { display: none; }\n${narrow}  ${whose} .munch-ask { display: flex; }\n}`), 'neither with no scripts, nor signed in, nor where no reels are made');
  });

  it('is said to be so before the box is drawn, or a computer draws it with this in it, and the list under it jumps a row as it goes', () => {
    const home = sitePage('home', 'https://reels.example', { values: { here: 'on' } }), box = home.indexOf('id="mynotes-try"');
    const before = [...home.matchAll(/<link rel="stylesheet" href="\/(?:v\/[^/"]+\/)?(site\/css\/[\w-]+\.css)"/g)].filter(({ index }) => index < box).map(([, file]) => file);
    const inTime = before.map((file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')).join('\n');
    assert.match(inTime, /\.munch-ask \{ display: none; \}/);
    assert.match(inTime, /\.munch-ask \{ display: flex; \}/);
    assert.doesNotMatch(css, /\.munch-ask[^{}]*\{[^}]*display:/, 'and nothing after the box says otherwise');
  });

  it('pressed, has the letter come there in its place, with the keyboard on it, to be eaten at once', async () => {
    const page = await onThePage();
    try {
      await page.press('ask');
      assert.deepEqual(page.did, ['letter in the place of ask', '.munch-press has the keyboard', 'scrolled nearest smooth']);
      assert.equal(page.holder.dataset.going, '', 'eaten from that press, not from another');
    } finally { page.back(); }
  });

  it('gives way only to a letter in hand: where its pictures are lost its key is still there, says so, and asks for them again', async (t) => {
    // the key went at once, and on a line that dropped them there was a hole in its place until the page was loaded again (25 Dec 2026)
    const page = await onThePage({ hidden: true, lost: true });
    try {
      const pressed = page.press('ask');
      await new Promise(setImmediate);
      assert.deepEqual(page.did, [], 'nothing has moved');
      page.press('answer', 'error');
      await pressed;
      assert.deepEqual([page.did, page.ask.lastElementChild.textContent, page.says.textContent], [[], 'That did not come. Try again.', 'That did not come. Try again.']);
      Object.assign(page.page, { src: '', naturalWidth: 704 }); Object.assign(page.answer, { src: '', naturalWidth: 704 });
      await page.press('ask');
      assert.equal(page.answer.src, '/site/art/letter-answer.png', 'asked for again');
      assert.deepEqual([page.did[0], page.says.textContent], ['letter in the place of ask', ''], 'and nothing says any longer that it did not come');
    } finally { page.back(); }
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const never = await onThePage({ hidden: true, lost: true });
    try {
      const pressed = never.press('ask');
      t.mock.timers.tick(20_000);
      await pressed;
      assert.deepEqual([never.did, never.ask.lastElementChild.textContent], [[], 'That did not come. Try again.'], 'nor does it wait for ever on a line that never answers');
    } finally { t.mock.timers.reset(); never.back(); }
  });

  it('wakes him when his pictures come, however late, and gives each press a wait of its own', async (t) => {
    // the wait itself was given up after 20 seconds: a second picture that took 22 left him asleep, a flat picture with no keys, for good (25 Dec 2026)
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const shown = await onThePage({ lost: true });
    try {
      t.mock.timers.tick(21_000);
      assert.equal(shown.holder.dataset.on, undefined);
      shown.press('.munch-page', 'load'); shown.press('answer', 'load');
      await new Promise(setImmediate);
      assert.equal(shown.holder.dataset.on, '');
    } finally { shown.back(); }
    const phone = await onThePage({ hidden: true, lost: true });
    try {
      phone.press('page', 'load');
      t.mock.timers.tick(500 + 18_000);   // on their way for 18 seconds when the key is pressed
      const pressed = phone.press('ask');
      t.mock.timers.tick(4_000);
      await new Promise(setImmediate);
      assert.equal(phone.ask.lastElementChild, null, 'One moment. still');
      phone.press('.munch-page', 'load'); phone.press('answer', 'load');
      await pressed;
      assert.deepEqual([phone.did[0], phone.says.textContent], ['letter in the place of ask', '']);
    } finally { t.mock.timers.reset(); phone.back(); }
  });

  it('leaves a second letter to the box while he has his mouth full, where it can be seen', async () => {
    const page = await onThePage();
    try {
      page.press('letter', 'drop');
      await new Promise(setImmediate);
      page.holder.dataset.own = 'chewing';
      assert.deepEqual([page.gives({ type: 'image/jpeg' }).defaultPrevented, page.did.includes('he holds image/jpeg')], [false, false]);
      assert.match(css, /#make\[data-feeding\]:not\(\[data-feeding="chewing"\]\) #mynotes-list \{ display: none; \}/);
    } finally { page.back(); }
  });

  it('leaves the keyboard with whoever has gone on to write in the box while it came', async () => {
    const page = await onThePage({ writing: true });
    try {
      await page.press('ask');
      assert.deepEqual(page.did, ['letter in the place of ask']);
    } finally { page.back(); }
  });

  it('is the box\'s, on show there, where what would hold their own letter has not come', async () => {
    // on a page left open over a release feed.js was gone, and the photo sat in the box with nothing to show it (25 Dec 2026)
    for (const feeds of [async () => { throw new TypeError('Failed to fetch dynamically imported module'); }, () => new Promise(() => {})]) {
      const page = await onThePage({ feeds });
      try {
        page.press('yours');
        await new Promise(setImmediate);
        assert.deepEqual([page.gives({ type: 'image/jpeg' }).defaultPrevented, page.hero.dataset.feeding], [false, undefined]);
      } finally { page.back(); }
    }
  });

  it('is fetched there once the page has come, and not beside its scripts, or as it is asked for, if that is sooner', async (t) => {
    assert.match(sitePage('home', 'https://reels.example', { values: { here: 'on' } }), /<img class="munch-page" [^>]* loading="lazy"/, 'out of sight it is not fetched by itself: 56 KB came down the line with the scripts');
    const theirs = '/site/art/letter-answer.png';
    const shown = await onThePage();
    try { assert.deepEqual([shown.answer.src, shown.page.loading], [theirs, 'eager'], 'on a computer it is on show, and there at once'); } finally { shown.back(); }
    const waits = await onThePage({ hidden: true });
    try {
      assert.deepEqual([waits.answer.src, waits.page.loading], [undefined, undefined]);
      t.mock.timers.enable({ apis: ['setTimeout'] });
      waits.press('page', 'load');
      t.mock.timers.tick(499);
      assert.equal(waits.answer.src, undefined, 'nor in the moment the page is made ready to press');
      t.mock.timers.tick(1);
      assert.deepEqual([waits.answer.src, waits.page.loading], [theirs, 'eager'], 'so it is in hand before most ask for it');
    } finally { t.mock.timers.reset(); waits.back(); }
    for (const [who, how] of [['ask', 'click'], ['yours', 'click'], ['.munch-page', 'load']]) {
      const page = await onThePage({ hidden: true });
      try { page.press(who, how); assert.deepEqual([page.answer.src, page.page.loading], [theirs, 'eager'], `${who} ${how}: nobody waits for the rest of the page`); await new Promise(setImmediate); } finally { page.back(); }
    }
  });

  it('then has his key for their own under it, in a place kept for it from the first', async () => {
    // on a phone there was nothing after the letter but popcorn (24 Dec 2026). It asks nothing before that: "Feed me yours", with no letter in sight, had readers asking whose
    assert.match(css, /\.munch\[data-going\] > \.munch-yours, \.mynotes-try > \.munch:not\(\[data-fed\]\) > \.munch-yours \{ visibility: hidden; \}/, 'nothing under it moves');
    assert.match(css, /\n\.mynotes-try > \.munch > \.munch-yours \{ position: static; display: block;/);
    const page = await onThePage();
    try {
      page.press('yours');
      assert.deepEqual(page.did.splice(0), ['photos asked for'], 'as by the box\'s own key for one, and nothing is made by itself');
      await new Promise(setImmediate);   // what holds it has come (feed.js)
      const given = page.gives({ type: 'image/jpeg' });
      assert.deepEqual([given.defaultPrevented, page.hero.dataset.feeding, page.did.splice(0)], [true, 'held', ['he holds image/jpeg']], 'he has it, and the box says nothing of it');
      page.press('yours');
      page.press('photos', 'cancel');
      assert.deepEqual([page.gives({ type: 'image/jpeg' }).defaultPrevented, page.did.at(-1)], [false, 'box has the keyboard'], 'nothing chosen: he waits for nothing, and whoever is at a computer can paste it in the box');
    } finally { page.back(); }
  });

  it('is his where a letter is dropped on him', async () => {
    const page = await onThePage();
    try {
      page.press('letter', 'drop');
      await new Promise(setImmediate);   // what holds it has come (feed.js)
      assert.equal(page.gives({ type: 'image/jpeg' }).defaultPrevented, true);
      assert.equal((await onThePage()).gives({ type: 'image/jpeg' }).defaultPrevented, false, 'and not where it is put in the box');
    } finally { page.back(); }
  });

  it('puts what it said under the film where the page is narrow, its room kept from the first, so nothing under it moves', async () => {
    const { pictureIn, placesOf } = await import('../site/js/letter.js');
    const at = placesOf(288, 112), beside = pictureIn(at), under = pictureIn(at, true);
    assert.ok(under.w > beside.w * 1.4, `the picture has the film to itself: ${under.w}, not ${beside.w}`);
    assert.ok(under.x + under.w <= at.film.x + at.film.w, 'and stays on it');
    assert.match(css, /@container hero not \(min-width: 21rem\) \{[\s\S]*?\.munch-answer \{ position: static;[\s\S]*?\.munch-answer\[hidden\] \{ display: block !important; visibility: hidden; \}/);
  });
});

describe('what the letter said, on the tall film', () => {
  /** His words, `lines` high at their own size, and what was done to them. */
  const words = () => { const marks = new Set(), node = { fit: 1, marks, style: { setProperty: (_, fit) => { node.fit = Number(fit); } }, toggleAttribute: (mark, on) => { marks[on ? 'add' : 'delete'](mark); } }; return node; };

  it('stays as it was drawn where there is room, and is smaller only by as much as it must be', async () => {
    const { fitWords, SAYS_FIT } = await import('../site/js/letter.js');
    const roomy = words(); fitWords(roomy, () => true);
    assert.deepEqual([roomy.fit, [...roomy.marks]], [1, []]);
    const tight = words(); fitWords(tight, () => tight.fit <= 0.9);
    assert.deepEqual([tight.fit, [...tight.marks]], [0.85, ['data-tight']]);
    assert.deepEqual(SAYS_FIT, [...SAYS_FIT].sort((a, b) => b - a));
  });

  it('leaves out whose letter it was, and nothing else, before the words are little', async () => {
    const { fitWords, SAYS_FIT } = await import('../site/js/letter.js');
    const less = words(); fitWords(less, () => less.fit <= (less.marks.has('data-less') ? 0.92 : 0.8));
    assert.deepEqual([less.fit, less.marks.has('data-less')], [0.92, true]);
    const never = words(); fitWords(never, () => false);   // and never goes round for ever
    assert.equal(never.fit, SAYS_FIT.at(-1));
    assert.match(css, /\.munch-answer\[data-less\] > \.munch-from \{ display: none; \}/);
  });

  it('is never smaller than can be read, and what their own letter said begins under its picture', () => {
    const tall = css.split('@container hero (min-width: 72rem) {\n')[1].split('\n}')[0];
    for (const [part, least] of [['says', 24 * 0.64], ['after', 16], ['from', 14]]) {
      const [, size] = new RegExp(`\\.munch-answer > \\.munch-${part} \\{[^}]*font-size: ([^;]+);`).exec(tall);
      assert.match(size, /var\(--fit, 1\)/, part);
      const floor = /max\(([\d.]+)rem/.exec(size)?.[1] * 16 || Number(/calc\(([\d.]+)rem/.exec(size)[1]) * 16 * 0.64;
      assert.ok(floor >= least && floor >= 14, `${part}: ${floor}`);
    }
    assert.match(css, /\n\.munch-own-answer \{[^}]*bottom: auto;[^}]*align-content: normal;/, 'in the middle of the room, at bigger letters, it was across his head');
  });
});
