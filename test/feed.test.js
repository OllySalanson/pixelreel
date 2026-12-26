// Somebody's own letter, fed to Reelie on the home page (site/js/feed.js): what he says of it, what comes out of him, and where he gives way to the reel's own page.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it, mock } from 'node:test';
import { ASK_MS, besideOf, chewingSays, COMES_MS, EATS_MS, laidOut, lineOf, ownPageFirst, roomFor, saidOf, shownOf } from '../site/js/feed.js';
import { BLACKED_SAYS, FILE_SAYS } from '../site/js/notes.js';
import { fakeContext } from './fake-canvas.js';

const SCENES = [
  { title: 'Zoo visit', caption: 'Year 4 is off to the zoo.', picture: { type: 'title', text: 'ZOO VISIT' } },
  { title: 'The money', caption: 'Give £14 by Monday 1 June.', picture: { type: 'title', text: '£14' } }
];
/** A canvas that letter.js paints Reelie and the letter on: the fake one, and the few more things those ask of it. */
const canvasOf = () => Object.assign(fakeContext(), { setTransform() {}, clearRect() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {}, arc() {} });
const file = (more = {}) => ({ file: { size: 9 }, type: 'image/jpeg', name: 'IMG_1.jpg', told: '', ...more });

/** The page as feed.js sees it, with a clock of its own: what is done to it in `did`, what the service says next in `plays`. */
async function onThePage({ calm = false, plays = [], pen = false } = {}) {
  const did = [], frames = [], asked = [], leaves = [], page = new EventTarget();
  let clock = 0;
  const node = (name) => {
    const heard = new Map(), marks = new Set(), kids = [];
    return Object.assign(kids, {
      name, dataset: {}, style: { setProperty() {}, removeProperty() {} }, hidden: false, textContent: '', width: 0, height: 0, id: '', tabIndex: 0, attributes: {},
      setAttribute(at, value) { this.attributes[at] = value; }, append(...more) { kids.push(...more); }, remove() { did.push(`${name} gone`); },
      addEventListener: (type, fn) => heard.set(type, fn), press: () => heard.get('click')(), click: () => { did.push(`${name} pressed`); },
      focus: () => { did.push(`${name} has the keyboard`); }, contains: (one) => kids.includes(one), cloneNode: () => node('cross'),
      toggleAttribute: (mark, on) => marks[on ? 'add' : 'delete'](mark), hasAttribute: (mark) => marks.has(mark), querySelector: () => null, getClientRects: () => [1],
      getBoundingClientRect: () => ({ width: 240, height: 420, top: 80, bottom: 500 }), scrollIntoView: () => { did.push(`${name} in sight`); }, getContext() { const it = this, g = canvasOf(); g.drawImage = (picture) => { it.of = picture.of ?? it.of; }; return g; }
    });
  };
  const parts = Object.fromEntries(['make', 'mynotes-make', 'mynotes-file', 'mynotes', 'mynotes-cross'].map((id) => [id, node(id)])), yours = node('Feed me yours'), theirs = node('their X'), blacker = pen ? node('the box\'s pen') : null, made = [];
  parts['mynotes-cross'].content = { firstElementChild: node('cross') };
  const holder = node('Reelie'), canvas = Object.assign(node('canvas'), { getBoundingClientRect: () => ({ width: 240, height: 420 }) });
  const names = ['document', 'location', 'fetch', 'requestAnimationFrame', 'cancelAnimationFrame', 'getComputedStyle', 'matchMedia', 'devicePixelRatio', 'innerHeight', 'createImageBitmap', 'performance', 'localStorage', 'sessionStorage', 'addEventListener'];
  const was = names.map((one) => [one, Object.getOwnPropertyDescriptor(globalThis, one)]), set = (one, value) => Object.defineProperty(globalThis, one, { value, configurable: true, writable: true });
  const store = { getItem: () => null, setItem() {}, removeItem() {} };
  const seen = [];   // which photo is in his hands, each time he is drawn
  const penOut = { is: null };   // the pen's panel, while it is over the page
  for (const [one, value] of Object.entries({
    document: Object.assign(page, {
      getElementById: (id) => parts[id] ?? null, createElement: (tag) => { const one = node(tag); made.push(one); return one; }, querySelector: (which) => (which === 'dialog.pen' ? penOut.is : which.includes('mynotes-pen') ? blacker : theirs), querySelectorAll: () => [yours],
      documentElement: { dataset: calm ? { motion: 'off' } : {} }, visibilityState: 'visible', body: {}, activeElement: null
    }),
    location: { assign: (to) => { did.push(`to ${to}`); } }, fetch: async (url) => { asked.push(url); return { json: async () => plays.shift() ?? { state: 'writing' } }; },
    requestAnimationFrame: (fn) => frames.push(fn), cancelAnimationFrame: () => { frames.length = 0; }, getComputedStyle: () => ({ fontFamily: 'Lexend', getPropertyValue: () => 'Pixel' }),
    matchMedia: () => ({ matches: calm, addEventListener() {} }), devicePixelRatio: 1, innerHeight: 800, createImageBitmap: async (photo) => ({ of: photo.of, width: 900, height: 1200, close() {} }),
    performance: { now: () => clock }, localStorage: store, sessionStorage: store, addEventListener: (type, fn) => { if (type === 'pagehide') leaves.push(fn); }
  })) set(one, value);
  mock.timers.enable({ apis: ['setTimeout'] });
  const { startFeed } = await import('../site/js/feed.js');
  const feed = startFeed({ holder, canvas, x: Object.assign(canvasOf(), { drawImage: (what) => { if (what.of) seen.push(what.of); } }), small: canvas });
  const settled = async () => { for (let i = 0; i < 20; i++) await new Promise(setImmediate); };
  const by = (className) => made.find((one) => one.className?.split(' ').includes(className));
  return {
    goes: () => { for (const each of leaves) each(); },
    seen, penOut, did, asked, parts, holder, feed, by, settled, theirs, key: (words) => made.find((one) => one.textContent === words),
    tell: (type, detail) => !page.dispatchEvent(new CustomEvent(type, { detail, cancelable: true })),
    /** `ms` go by, a frame drawn in every hundred of them. */
    async pass(ms) { for (let gone = 0; gone < ms; gone += 100) { clock += 100; for (const draw of frames.splice(0)) draw(clock); mock.timers.tick(100); await settled(); } },
    back() { mock.timers.reset(); for (const [one, had] of was) { if (had) Object.defineProperty(globalThis, one, had); else delete globalThis[one]; } }
  };
}

describe('what comes out of Reelie, fed a letter', () => {
  it('says how it is getting on, and never a joke about the letter', () => {
    assert.equal(chewingSays(null), 'Reading it: about half a minute.', 'how long it is said to take there too');
    assert.equal(chewingSays({ state: 'writing' }, true), 'Drawing it.');
    assert.equal(chewingSays({ state: 'recording' }, true), 'Nearly done.');
    assert.match(chewingSays({ state: 'recording' }, true, 10), /^Ready in .*10\sseconds\.$/);
  });

  it('gives way to the reel\'s own page where something else must be said first', () => {
    for (const play of [{ state: 'failed' }, { state: 'gone' }, { help: {} }, { cannot: 'x' }, { instead: 'x' }, { moment: 'debt' }]) assert.equal(ownPageFirst(play), true, JSON.stringify(play));
    for (const play of [null, { state: 'writing' }, { state: 'ready', moment: 'ordinary' }]) assert.equal(ownPageFirst(play), false, JSON.stringify(play));
    const of = (...says) => ({ state: 'ready', reel: { title: 'Your letter', scenes: says.map((say) => ({ say })) } });
    assert.equal(ownPageFirst(of('Your house has a gas leak.', 'Open the windows and ring the gas emergency line now.')), true, 'a danger now, though Claude has not said so yet');
    assert.equal(ownPageFirst(of('Your gas bill is sixty pounds.', 'If you smell gas, ring the number on it.')), false, 'an ordinary bill is his to eat');
  });

  it('shows each scene that can be drawn, and what it says', () => {
    const shown = shownOf({ scenes: [...SCENES, { title: 'Odd', picture: { type: 'stage', things: [{ is: 'no such thing' }] } }] });
    assert.deepEqual(shown.map(({ line }) => line), SCENES.map(lineOf), 'one that cannot be was an empty picture with its name on');
    assert.deepEqual(shownOf(null), []);
  });

  it('ends on the one line the reel teaches, beside the scene it is about', () => {
    const said = saidOf({ title: 'Year 4 zoo visit', taught: 'Give £14 by 1 June.' });
    assert.deepEqual(said, { over: 'Year 4 zoo visit', says: 'Give £14 by 1 June.' });
    assert.equal(besideOf(SCENES.map(lineOf), said), 1, 'under the £14, not the reel\'s title');
    assert.equal(besideOf(SCENES.map(lineOf), { says: 'Nothing the same' }), 0);
    assert.equal(besideOf([], said), 0);
    assert.equal(saidOf({ title: 'Zoo', reel: { scenes: SCENES } }).says, 'Year 4 is off to the zoo.', 'or its first scene\'s, where it teaches none');
  });
});

describe('the photo he holds up, asking whether a name is covered', () => {
  const apart = (a, b) => a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01;
  const SIZES = [[1200, 1600], [1600, 1200], [900, 1950], [3000, 700], [1000, 1000]].map(([width, height]) => ({ width, height }));

  it('is shown whole, clear of him, his keys and the X, whatever its shape and whatever the screen', () => {
    // a photo taken sideways filled the sheet from its middle: the name at its left edge and the account number at its right were cut off, and she said yes
    for (const { width, height } of SIZES) for (const [w, h, reelie, keys] of [[352, 540, 155, 230], [350, 540, 155, 290], [280, 472, 124, 300], [280, 472, 124, 340]]) {
      const taken = [{ x: 0, y: h - reelie, w: reelie, h: reelie }, { x: reelie + 8, y: h - 20 - keys, w: w - reelie - 20, h: keys }, { x: w - 47, y: 3, w: 44, h: 44 }];
      const at = roomFor(height / width, { w, h }, taken), photo = { ...at, h: (at.w * height) / width }, name = `${width} x ${height} in ${w} x ${h}, keys ${keys}`;
      assert.ok(photo.x >= 0 && photo.y >= 0 && photo.x + photo.w <= w + 0.01 && photo.y + photo.h <= h + 0.01, `${name}: all of it on the canvas`);
      for (const one of taken) assert.ok(apart(photo, one), `${name}: nothing stands on it`);
      assert.ok(photo.w > 40 && photo.w * photo.h > 5000, `${name}: and big enough to see, ${Math.round(photo.w)} x ${Math.round(photo.h)}`);
    }
    assert.equal(roomFor(1, { w: 100, h: 100 }, [{ x: 0, y: 0, w: 100, h: 100 }]), null, 'nowhere, where there is nowhere');
  });

  it('is every page of it, each whole, and none over another', () => {
    for (let many = 1; many <= 8; many++) {
      const sizes = Array.from({ length: many }, (_, i) => SIZES[i % SIZES.length]), { width, height, at } = laidOut(sizes);
      assert.equal(at.length, many, 'only the last of them was held up');
      at.forEach((one, i) => {
        assert.ok(Math.abs(one.h / one.w - sizes[i].height / sizes[i].width) < 0.01, 'in its own shape');
        assert.ok(one.x >= -0.01 && one.y >= -0.01 && one.x + one.w <= width + 1 && one.y + one.h <= height + 1);
        for (const other of at.slice(i + 1)) assert.ok(apart(one, other));
      });
      assert.ok(Math.max(width, height) <= 1600, 'on a sheet a phone can hold');
    }
    assert.deepEqual([laidOut([SIZES[0], SIZES[0]]).at.map(({ y }) => y), laidOut([SIZES[1], SIZES[1]]).at.map(({ x }) => x)], [[0, 0], [0, 0]], 'two tall ones side by side, two wide ones one over the other');
  });
});

describe('a letter of their own, fed to Reelie', () => {
  it('is held up to be seen, says who reads it and that it is not kept, and goes nowhere until he is fed', async () => {
    const page = await onThePage();
    try {
      await page.feed.hold(file());
      assert.equal(page.holder.dataset.own, 'held');
      const [question, reads] = page.by('munch-bubble');
      assert.equal(question.textContent, 'Name covered?');
      assert.equal(reads.textContent, FILE_SAYS.join(' '), 'in the box\'s own words');
      assert.equal(reads.hidden, false);
      assert.equal(page.by('munch-go').attributes['aria-describedby'], 'munch-bubble', 'and to a screen reader, on the key itself');
      await page.pass(3000);
      assert.deepEqual([page.asked, page.did.filter((one) => /pressed/.test(one))], [[], []]);
      page.by('munch-go').press();
      assert.ok(page.did.includes('mynotes-make pressed'), 'the box makes it, by the box\'s own rules');
    } finally { page.back(); }
  });

  it('has the box\'s black pen for a photo, where the box has one, and gives the keyboard back to his own key', async () => {
    const page = await onThePage({ pen: true });
    try {
      await page.feed.hold(file());
      const [black, more] = [page.key('Black it out'), page.key('Add another page')];
      assert.deepEqual([black.hidden, more.hidden], [false, false]);
      black.press();
      assert.deepEqual(page.did.slice(-2), ['button has the keyboard', 'the box\'s pen pressed']);
      page.tell('boxfile', file({ told: BLACKED_SAYS, black: true }));
      await page.settled();
      assert.equal(page.by('munch-bubble')[0].textContent, BLACKED_SAYS, 'and he says it is gone, and asks no more');
      await page.feed.hold(file({ type: 'application/pdf', name: 'trip.pdf' }));
      assert.deepEqual([black.hidden, more.hidden], [true, true], 'neither is of any use to a PDF');
      page.tell('boxsending', 0.5);
      page.tell('boxunmade');
      assert.deepEqual([page.holder.dataset.own, black.hidden, more.hidden], ['held', true, true], 'nor once it is turned away: Add another page came up for it');
    } finally { page.back(); }
    const bare = await onThePage();
    try {
      await bare.feed.hold(file());
      assert.deepEqual([bare.key('Black it out').hidden, bare.key('Add another page').hidden], [true, false], 'no pen in the box, no key that does nothing');
    } finally { bare.back(); }
  });

  it('has a clean page in his hands from when the pen is out until the black copy is there, and never the name again', async () => {
    const page = await onThePage({ pen: true }), first = { size: 9, of: 'the name' }, black = { size: 9, of: 'black over it' };
    const seen = async () => { page.seen.length = 0; await page.pass(300); return [...new Set(page.seen)]; };
    try {
      await page.feed.hold(file({ file: first }));
      assert.deepEqual(await seen(), ['the name']);
      page.penOut.is = {};
      assert.deepEqual(await seen(), []);
      page.penOut.is = null;
      assert.deepEqual(await seen(), ['the name'], 'closed with nothing rubbed out, it is the one he had');
      page.penOut.is = {};
      await seen();
      const drawing = [], quick = globalThis.createImageBitmap;
      globalThis.createImageBitmap = (photo) => new Promise((done) => { drawing.push(() => done(quick(photo))); });
      page.penOut.is = null;
      page.tell('boxfile', file({ file: black, told: BLACKED_SAYS, black: true }));
      assert.deepEqual(await seen(), [], 'the pen is put away, and the black one still being drawn');
      for (const draw of drawing) draw();
      await page.settled();
      assert.deepEqual(await seen(), ['black over it']);
    } finally { page.back(); }
  });

  it('holds the last letter he was given, though the one before it was longer in being drawn', async () => {
    const page = await onThePage({ pen: true });
    try {
      await page.feed.hold(file());
      const drawing = [];
      globalThis.createImageBitmap = () => new Promise((done) => { drawing.push(() => done({ width: 900, height: 1200, close() {} })); });
      page.tell('boxfile', file({ told: 'Photo added, but it is blurred.' }));
      page.tell('boxfile', file({ told: BLACKED_SAYS, black: true }));
      for (const draw of drawing.reverse()) { draw(); await page.settled(); }
      assert.equal(drawing.length, 2);
      assert.equal(page.by('munch-bubble')[0].textContent, BLACKED_SAYS, 'or he held up the one with the name on it, while the black one went');
    } finally { page.back(); }
  });

  it('says what the box would have said of it: that it is blurred, or how many pages', async () => {
    const page = await onThePage();
    try {
      await page.feed.hold(file({ told: 'Photo added, but it is blurred.' }));
      assert.equal(page.by('munch-bubble')[0].textContent, 'Photo added, but it is blurred. Name covered?', 'and still asks: with a fifth photo turned away, the most pages of all, he did not');
      assert.equal(page.tell('boxfile', file({ photos: 2, pages: [{}, {}] })), true, 'another page is his too');
      await page.settled();
      assert.equal(page.by('munch-bubble')[0].textContent, '2 pages. Name covered?');
      await page.feed.hold(file({ type: 'application/pdf', name: 'letter.pdf' }));
      assert.equal(page.by('munch-bubble')[0].textContent, 'Is this it?');
      assert.equal(page.by('munch-more').hidden, true, 'a PDF has all its pages');
    } finally { page.back(); }
  });

  it('is eaten no faster than it is sent, chewed while its reel is made, and comes out scene by scene', async () => {
    const page = await onThePage({ plays: [{ state: 'writing' }, { state: 'writing', pictures: { mark: 'a', scenes: SCENES.slice(0, 1) } }, { state: 'recording', pictures: { mark: 'b', scenes: SCENES } }, { state: 'ready', title: 'Year 4 zoo visit', taught: 'Give £14 by 1 June.' }] });
    try {
      await page.feed.hold(file());
      page.tell('boxsending', 0);
      await page.pass(EATS_MS + 1000);
      assert.equal(page.holder.dataset.own, 'going', 'a slow line: he is still eating');
      page.tell('boxsending', 1);
      assert.equal(page.tell('boxbegun', { id: 'r1', watch: '/r/r1' }), true, 'the page stays');
      await page.pass(200);
      assert.equal(page.holder.dataset.own, 'chewing');
      assert.match(page.asked[0], /^\/r\/r1\/play\.json/);
      const answer = page.by('munch-own-answer');
      assert.equal(answer.hidden, true, 'nothing to say yet');
      const [bubble] = page.by('munch-bubble');
      assert.equal(bubble.textContent, chewingSays(null));
      bubble.textContent = 'Je lis.';
      await page.pass(300);
      assert.equal(bubble.textContent, 'Je lis.', 'a browser that has put the page in French is not written over sixty times a second');
      await page.pass(ASK_MS);
      assert.equal(answer.hidden, true, 'white and yellow, it waits for the film to be behind it');
      await page.pass(COMES_MS);
      assert.deepEqual([answer.hidden, answer[1].textContent], [false, 'Year 4 is off to the zoo.']);
      await page.pass(ASK_MS * 3);
      assert.equal(page.holder.dataset.own, 'out');
      assert.deepEqual([answer[0].textContent, answer[1].textContent], ['Year 4 zoo visit', 'Give £14 by 1 June.']);
      assert.equal(page.by('munch-see').href, '/r/r1');
      assert.equal(page.by('munch-see').hidden, false);
      assert.ok(!page.did.some((one) => one.startsWith('to ')), 'and nobody is taken anywhere');
    } finally { page.back(); }
  });

  it('is given back where it is turned away, and put down where there are no reels to be had', async () => {
    const page = await onThePage();
    try {
      await page.feed.hold(file());
      page.tell('boxsending', 0);
      page.tell('boxunmade', { message: 'Too big.' });
      assert.equal(page.holder.dataset.own, 'held');
      page.tell('boxsending', 0);
      page.tell('boxunmade', { full: true });
      assert.equal(page.holder.dataset.own, undefined);
    } finally { page.back(); }
  });

  it('is on its way to its own page at once where there is somebody to ring, or nothing came of it', async () => {
    for (const play of [{ state: 'writing', help: { kind: 'x' } }, { state: 'failed' }]) {
      const page = await onThePage({ plays: [play] });
      try {
        await page.feed.hold(file());
        page.tell('boxsending', 1);
        page.tell('boxbegun', { id: 'r1', watch: '/r/r1' });
        await page.pass(EATS_MS + 300);
        assert.ok(page.did.includes('to /r/r1'), JSON.stringify(play));
      } finally { page.back(); }
    }
  });

  it('shows nothing out of it until it is known to be nobody\'s trouble', async () => {
    const drawn = { state: 'writing', pictures: { mark: 'a', scenes: SCENES } };
    const page = await onThePage({ plays: [{ ...drawn, unsaid: true }, { ...drawn, unsaid: true }, drawn] });
    try {
      await page.feed.hold(file());
      page.tell('boxsending', 1);
      page.tell('boxbegun', { id: 'r1', watch: '/r/r1' });
      await page.pass(EATS_MS + ASK_MS + 200);
      const answer = page.by('munch-own-answer');
      assert.deepEqual([page.asked.length, answer.hidden, answer[1].textContent], [2, true, ''], 'a letter about being hurt stood on the family\'s screen for a second or two');
      await page.pass(ASK_MS + COMES_MS);
      assert.deepEqual([answer.hidden, answer[1].textContent], [false, 'Year 4 is off to the zoo.']);
    } finally { page.back(); }
  });

  it('shows its first scenes once there is no sign of any in those, and gives way at once if the rest of it has', async () => {
    const drawn = { state: 'writing', unsaid: true, pictures: { mark: 'a', scenes: SCENES } };
    const page = await onThePage({ plays: [drawn, { ...drawn, fineSoFar: 2 }, { ...drawn, fineSoFar: 2, state: 'recording' }, { ...drawn, unsaid: undefined, state: 'recording', moment: 'baby' }] });
    try {
      await page.feed.hold(file());
      page.tell('boxsending', 1);
      page.tell('boxbegun', { id: 'r1', watch: '/r/r1' });
      await page.pass(EATS_MS + 200);
      const answer = page.by('munch-own-answer');
      assert.equal(answer.hidden, true);
      await page.pass(ASK_MS + COMES_MS);   // and the film is behind it
      assert.deepEqual([answer.hidden, answer[1].textContent], [false, 'Year 4 is off to the zoo.']);
      assert.ok(!page.did.includes('to /r/r1'));
      await page.pass(ASK_MS * 2);
      assert.ok(page.did.includes('to /r/r1'));
    } finally { page.back(); }
  });

  it('shows the first scenes that somebody has judged, and none after them until all of it is', async () => {
    const scene = (title, caption) => ({ ...SCENES[0], title, caption }), all = [scene('Term ends', 'School ends on Friday.'), scene('Back again', 'Back on the 5th.'), scene('Coats', 'Take your coat home.'), scene('A note', 'Miss Cole believes you.')];
    const so = (n, more = {}) => ({ state: 'writing', unsaid: true, fineSoFar: 3, pictures: { mark: `m${n}`, scenes: all.slice(0, n), drawings: {} }, ...more }), kept = { mark: 'm4' };
    const page = await onThePage({ plays: [so(3), so(4), ...Array(6).fill({ ...so(4), pictures: kept }), ...Array(6).fill({ state: 'recording', pictures: kept })] }), seen = [];
    try {
      await page.feed.hold(file());
      page.tell('boxsending', 1);
      page.tell('boxbegun', { id: 'r1', watch: '/r/r1' });
      const line = () => page.by('munch-own-answer')[1].textContent;
      for (let n = 0; n < 7; n++) { await page.pass(n ? ASK_MS : EATS_MS + 200); seen.push(line()); }
      assert.ok(seen.includes('Take your coat home.') && !seen.includes('Miss Cole believes you.'), seen.join(' | '));
      for (let n = 0; n < 6; n++) await page.pass(ASK_MS);
      assert.equal(line(), 'Miss Cole believes you.', 'and the rest once somebody has read the whole of it, sent before that and not again');
    } finally { page.back(); }
  });

  it('waits a moment more for that where the reel can be played already, and then leaves it to the reel\'s own page', async () => {
    const ready = { state: 'ready', title: 'Zoo', unsaid: true, reel: { scenes: SCENES } };
    for (const [plays, ends] of [[[ready, { ...ready, unsaid: undefined }], 'out'], [Array(9).fill(ready), 'to /r/r1']]) {
      const page = await onThePage({ plays });
      try {
        await page.feed.hold(file());
        page.tell('boxsending', 1);
        page.tell('boxbegun', { id: 'r1', watch: '/r/r1' });
        await page.pass(EATS_MS + ASK_MS + 200);
        assert.ok(!page.did.includes('to /r/r1'), 'nobody is taken away for being a second early');
        await page.pass(ASK_MS * 3);
        assert.ok(page.holder.dataset.own === ends || page.did.includes(ends), ends);
      } finally { page.back(); }
    }
  });

  it('is a second one\'s own answer that comes, and not the first one\'s again', async () => {
    const page = await onThePage({ plays: [{ state: 'ready', title: 'Zoo', reel: { scenes: SCENES } }] });
    try {
      await page.feed.hold(file());
      page.tell('boxsending', 1);
      page.tell('boxbegun', { id: 'r1', watch: '/r/r1' });
      await page.pass(EATS_MS + 300);
      assert.equal(page.holder.dataset.own, 'out');
      await page.feed.hold(file());
      page.tell('boxsending', 1);   // all of it sent, and nobody has said yet which reel it is
      await page.pass(3000);
      assert.equal(page.holder.dataset.own, 'going');
    } finally { page.back(); }
  });

  it('is gone from the page once they have left it, for whoever presses Back on it', async () => {
    const page = await onThePage({ plays: [{ state: 'ready', title: 'Zoo', reel: { scenes: SCENES } }] });
    try {
      await page.feed.hold(file());
      page.tell('boxsending', 1);
      page.tell('boxbegun', { id: 'r1', watch: '/r/r1' });
      await page.pass(EATS_MS + 300);
      assert.equal(page.holder.dataset.own, 'out');
      page.goes();
      assert.deepEqual([page.holder.dataset.own, page.by('munch-own-answer')[1].textContent], [undefined, '']);
    } finally { page.back(); }
  });

  it('is all there at once for whoever asked for no movement', async () => {
    const page = await onThePage({ calm: true, plays: [{ state: 'ready', title: 'Zoo', reel: { scenes: SCENES } }] });
    try {
      await page.feed.hold(file());
      page.tell('boxsending', 1);
      page.tell('boxbegun', { id: 'r1', watch: '/r/r1' });
      await page.pass(200);
      assert.equal(page.holder.dataset.own, 'out');
    } finally { page.back(); }
  });
});

describe('the box, while Reelie has the letter', () => {
  const notes = readFileSync(new URL('../site/js/notes.js', import.meta.url), 'utf8'), css = readFileSync(new URL('../site/css/first.css', import.meta.url), 'utf8');
  it('tells the page of a file, how it is sent, and how it went, and stays where it is if he has it', () => {
    assert.match(notes, /if \(clipped !== shown\) \{ shown = clipped; taken = tellPage\('boxfile', clipped\); \}/);
    assert.match(notes, /if \(tellPage\('boxbegun', answer\)\) \{ busy = false; says\.textContent = ''; over\(all\); return; \}\n {6}addEventListener\('pagehide', \(\) => over\(left\), \{ once: true \}\);\n {6}location\[offWall \? 'replace' : 'assign'\]\(answer\.watch\);/);
    assert.match(notes, /\} catch \(err\) \{\n {6}tellPage\('boxunmade', err\);/);
  });
  it('asks for no letter where no reel can be had of one, nor under who to ring', () => {
    assert.match(css, /\n#make:not\(\[data-here="on"\]\) \.munch-yours, #make:has\(> \.mynotes\[data-closed\]\) \.munch-yours \{ display: none; \}/);
    // and while he has it, or the page says who to ring, the film gives him its place, and plays nothing
    assert.match(css, /\n#make\[data-feeding\] > \.ff, :root\[data-account="in"\] #make > \.ff \{ display: none; \}/);
    assert.match(css, /\n:root\[data-ring\] :is\(\.ff, \.ff \*\) \{ visibility: hidden !important; \}/);
  });
});
