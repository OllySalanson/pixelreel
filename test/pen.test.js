// The black pen (site/js/pen.js): whatever is rubbed over on a photo of a letter goes black in the picture itself, before any of it is sent.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { blackOut, FIRST_MS, partSays, partsOf, rubbed, spotsOn, STROKE_MS, strokes, TURNED_MS } from '../site/js/pen.js';
import { BLACKED_SAYS, blackedOut, penFirst, penned, sentFile, startNotes, UNBLACKED_SAYS } from '../site/js/notes.js';
import { NUMBERS } from '../site/js/reader.js';
import { fakeContext } from './fake-canvas.js';
import { LETTER, photographed } from './letter-photo.js';
import { settle } from './small-page.js';

/** Waits for the thing itself, however slow the machine is: a time by the clock was too short on a busy one. */
const until = async (there, most = 20_000) => { for (const end = Date.now() + most; !there() && Date.now() < end;) await settle(5); };

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

describe('the black pen', () => {
  it('leaves no gap in a line, however fast the finger went', () => {
    const squares = new Set(rubbed([10, 20], [60, 24]).map(String));
    for (let x = 10; x <= 60; x++) assert.ok([20, 21, 22, 23, 24].some((y) => squares.has(`${x},${y}`)), `nothing at ${x}`);
    assert.equal(rubbed([5, 5], [5, 5]).length, 12, 'and a press alone is one dab of its tip, three squares by four');
  });

  it('takes a letter of several pages one at a time, and a long picture in parts that overlap, down to its last line', () => {
    assert.deepEqual(partsOf([{ width: 1000, height: 1400 }, { width: 1000, height: 1410 }]), [{ page: 0, top: 0, height: 1400 }, { page: 1, top: 0, height: 1410 }]);
    const parts = partsOf([{ width: 1000, height: 6000 }]);
    assert.ok(parts.length > 3);
    assert.equal(parts[0].top, 0);
    assert.equal(parts.at(-1).top + parts.at(-1).height, 6000);
    for (let i = 1; i < parts.length; i++) assert.ok(parts[i].top < parts[i - 1].top + parts[i - 1].height, 'a line cut in two by one part is whole in the next');
    assert.deepEqual([partSays(0, 1), partSays(1, 3)], ['', '2 of 3']);
  });

  it('can never send what was rubbed out: the photo it came from is not looked at again', async () => {
    const first = new File(['with a name on it'], 'letter.jpg', { type: 'image/jpeg' }), black = new File(['blacked out'], 'letter.jpg', { type: 'image/jpeg' });
    // as the box keeps a photo: what it was made from is read again as it is sent, and here it still can be
    const was = { file: first, from: first, whole: true, type: 'image/jpeg', name: 'letter.jpg', told: '' };
    assert.equal(await (await sentFile(was)).text(), 'with a name on it');
    const now = blackedOut(was, { photos: [black], file: black });
    assert.equal(await sentFile(now), black);
    assert.deepEqual(Object.values(now).filter((kept) => kept === first), []);
    assert.equal(now.told, BLACKED_SAYS);
  });

  it('keeps every page of a letter where it was, for another to be added', () => {
    const [one, two, both] = ['one', 'two', 'both'].map((words) => new File([words], 'photo.jpg'));
    const now = blackedOut({ file: both, pages: [two, two], photos: 2, name: '' }, { photos: [one, two], file: both });
    assert.deepEqual([now.pages, now.photos, now.file], [[one, two], 2, both]);
  });

  // found by the testers on 24 Dec 2026: the pen shut before the black copy was drawn, and Make it, pressed in that second, sent the name
  it('lets the first photo go the moment it is done with, and has nothing to send until the black one is there', async () => {
    const first = new File(['with a name on it'], 'letter.jpg'), black = new File(['blacked out'], 'letter.jpg'), clip = { file: first, from: first, whole: true, pages: [first], type: 'image/jpeg', name: 'letter.jpg' };
    let done = null;
    const over = penned(clip, async ([photo], { letGo, keep }) => { assert.equal(photo, first); letGo(); await new Promise((go) => { done = go; }); await keep([black]); return true; }, { thumb: async () => null });
    assert.deepEqual(Object.values(clip).flat().filter((kept) => kept === first), [], 'nowhere in it, for whatever else holds it');
    await assert.rejects(sentFile(clip), new RegExp(UNBLACKED_SAYS.slice(0, 40)));
    done();
    assert.equal(await over, true);
    assert.equal(await sentFile(clip), black);
  });

  it('has no photo at all where no black one could be made, and leaves it be where nothing was rubbed out', async () => {
    const first = new File(['with a name on it'], 'letter.jpg'), clip = { file: first, from: first, whole: true, type: 'image/jpeg', name: 'letter.jpg' };
    assert.equal(await penned(clip, async () => false), false);
    assert.equal(clip.file, first);
    const two = { file: first, pages: [first, first], photos: 2, type: 'image/jpeg', name: '' };
    await assert.rejects(penned(two, async (files, { letGo, keep }) => { letGo(); await keep(files); }, { join: async () => null }));
    await assert.rejects(sentFile(two), /Your photo was taken out, and not sent/);
  });

  describe('in the box, with the very pen and the very Make it', () => {
    /** Runs `work` with a page just big enough for the box and the pen: `copy(done, make)` is how a picture comes of a canvas, and `sent` every photo asked for. */
    async function boxed(copy, work, { photo = null, still = false } = {}) {
      const kept = {}, heard = new Map(), all = [], sent = [];
      const part = (tag, id = '') => {
        const one = {
          tag, id, value: '', textContent: '', dataset: {}, kids: [], disabled: false, hidden: false, scrollHeight: 40, offsetHeight: 40, width: 0, height: 0,
          style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, setAttribute() {}, removeAttribute() {}, hasAttribute: () => false, getAttribute: () => null, closest: () => null,
          append(...kids) { one.kids.push(...kids); }, prepend() {}, remove() { one.gone = true; }, replaceChildren(...kids) { one.kids = kids; one.textContent = kids.map((kid) => kid.textContent ?? kid).join(''); },
          cloneNode: () => part(tag), focus() {}, select() {}, scrollIntoView() {}, showModal() { one.open = true; }, close() { one.fire('close'); }, setPointerCapture() {}, hasPointerCapture: () => true, getClientRects: () => [],
          getBoundingClientRect: () => ({ left: 0, top: 0, bottom: 0, width: 960, height: 1280 }), getContext: () => { const g = fakeContext(); if (photo) g.getImageData = () => photo; g.drawImage = (picture) => { one.of = picture.of; }; return g; },
          toBlob(done) { copy(done, () => new File([`black over ${one.of}`], 'copy.jpg', { type: 'image/jpeg' })); },
          addEventListener(type, fn) { heard.set(one, { ...heard.get(one), [type]: [...(heard.get(one)?.[type] ?? []), fn] }); },
          fire(type, more = {}) { let kept = true; for (const fn of heard.get(one)?.[type] ?? []) fn({ type, button: 0, pointerId: 1, clientX: 100, clientY: 100, preventDefault() { kept = false; }, ...more }); return kept; },
          find(test) { for (const kid of one.kids) { if (typeof kid !== 'object') continue; if (test(kid)) return kid; const in_ = kid.find?.(test); if (in_) return in_; } return null; },
          querySelector: (what) => one.find((kid) => (kid.className ?? '').split(' ').includes(what.replace('.', ''))), querySelectorAll: () => []
        };
        all.push(one);
        return one;
      };
      const parts = Object.fromEntries(['mynotes', 'mynotes-list', 'mynotes-add', 'mynotes-box', 'mynotes-mic', 'mynotes-make', 'mynotes-says', 'mynotes-file', 'mynotes-files'].map((id) => [id, part('div', id)]));
      for (const id of ['mynotes-paper', 'mynotes-cross', 'mynotes-link']) parts[id] = { ...part('template', id), content: { firstElementChild: part('svg') } };
      const given = {
        document: { getElementById: (id) => parts[id] ?? null, querySelector: () => null, querySelectorAll: () => [], createElement: (tag) => part(tag), addEventListener() {}, dispatchEvent: () => true, documentElement: { dataset: {} }, readyState: 'complete', body: part('body'), activeElement: null },
        createImageBitmap: async (file) => ({ of: await file.text(), width: 960, height: 1280, close() {} }), getComputedStyle: () => ({ visibility: 'visible' }), addEventListener() {}, MutationObserver: class { observe() {} },
        requestAnimationFrame: (fn) => setTimeout(fn, 5), matchMedia: () => ({ matches: still, addEventListener() {} }), location: { hash: '', pathname: '/', search: '' }, navigator: { onLine: true, languages: ['en-GB'] }, localStorage: undefined, sessionStorage: undefined,
        fetch: async (at) => { if (at !== NUMBERS) throw new TypeError('nothing else is asked for'); return new Response(readFileSync(new URL('../site/art/reader.bin', import.meta.url))); },
        XMLHttpRequest: class { upload = {}; open() {} setRequestHeader() {} send(body) { sent.push(Buffer.from(JSON.parse(body).file.data, 'base64').toString()); this.onerror?.(); } addEventListener(type, fn) { if (type === 'error') this.onerror = fn; } abort() {} }
      };
      for (const [name, value] of Object.entries(given)) { kept[name] = Object.getOwnPropertyDescriptor(globalThis, name); Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }); }
      const pen = () => all.findLast((one) => one.className === 'pen'), key = (words) => pen().find((one) => one.textContent === words);
      try {
        startNotes('make', { first: true }).ready();
        const jpg = (name) => new File([Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]), 'the name'], name, { type: 'image/jpeg' });
        const box = {
          sent, pen, key, says: () => parts['mynotes-says'].textContent, item: () => parts['mynotes-list'].kids.find((one) => (one.className ?? '').includes('is-file')),
          make: () => { for (const fn of heard.get(parts['mynotes-add']).submit) fn({ preventDefault() {} }); },
          choose: (...names) => { parts['mynotes-files'].files = names.map(jpg); parts['mynotes-files'].fire('change'); },
          clip: async (...names) => { box.choose(...names); await until(() => box.item()?.find((one) => (one.className ?? '').includes('mynotes-pen')) && (names.length < 2 || box.says().startsWith(`${names.length} photos added`))); },
          open: async () => { box.item().find((one) => (one.className ?? '').includes('mynotes-pen')).fire('click'); await until(() => pen()?.open && pen().find((one) => one.tag === 'canvas').of); },
          rub: () => { const photo = pen().find((one) => one.tag === 'canvas'); for (const type of ['pointerdown', 'pointermove', 'pointerup']) photo.fire(type, { clientX: type === 'pointerdown' ? 100 : 400 }); }
        };
        await work(box);
      } finally {
        for (const [name, had] of Object.entries(kept)) if (had) Object.defineProperty(globalThis, name, had); else delete globalThis[name];
      }
    }
    const named = (sent) => sent.filter((words) => words.includes('the name') && !words.startsWith('black over'));

    it('is closed before it is taken off the page, as a browser gives the keyboard back to the key that opened it only then', async () => {
      for (const rubbed of [false, true]) {
        await boxed((done, make) => done(make()), async (box) => {
          await box.clip('one.jpg');
          await box.open();
          if (rubbed) box.rub();
          const pen = box.pen(), closed = [];
          pen.close = () => { closed.push(pen.gone); };
          box.key('Done').fire('click');
          await until(() => pen.gone);
          assert.deepEqual(closed, [undefined]);
        });
      }
    });

    for (const pages of [['one.jpg'], ['one.jpg', 'two.jpg']]) {
      it(`waits for the black copy of ${pages.length} ${pages.length > 1 ? 'pages' : 'page'}, with Done and Make it pressed in the same moment`, async () => {
        const held = []; let holding = false;
        await boxed((done, make) => { if (holding) held.push(() => done(make())); else done(make()); }, async (box) => {
          await box.clip(...pages);
          await box.open();
          box.rub();
          if (pages.length > 1) { box.key('Next page').fire('click'); await settle(TURNED_MS + 30); }
          holding = true;
          box.key('Done').fire('click');
          box.make();
          await until(() => held.length);
          await settle();
          assert.deepEqual([box.sent, box.pen().gone, box.pen().find((one) => one.className === 'pen-says').textContent], [[], undefined, 'One moment.'], 'nothing goes, and the pen stays over the page');
          box.make();
          holding = false;
          for (const go of held) go();
          await until(() => box.sent.length && box.pen().gone);
          await settle();
          assert.equal(box.sent.length, 1, 'and then it is made, once');
          assert.deepEqual(named(box.sent), []);
          assert.match(box.sent[0], /^black over/);
          assert.equal(box.pen().gone, true);
        });
      });
    }

    it('is not done until every page has been looked at, whatever closes it', async () => {
      await boxed((done, make) => done(make()), async (box) => {
        const at = () => [box.pen().find((one) => one.tag === 'span' && /^\d of \d$/.test(one.textContent ?? '')).textContent, Boolean(box.key('Done')), box.pen().gone ?? false];
        await box.clip('one.jpg', 'two.jpg', 'three.jpg');
        await box.open();
        assert.deepEqual(at(), ['1 of 3', false, false], 'its key is Next page, not Done');
        box.rub();
        box.key('Next page').fire('click');
        assert.match(box.pen().find((one) => one.className === 'pen-says').textContent, /^Is your name on this page too\?/);
        box.key('Next page').fire('click');
        assert.deepEqual(at(), ['2 of 3', false, false], 'a double press turns one page');
        assert.equal(box.pen().fire('cancel'), false);
        assert.deepEqual(at(), ['3 of 3', true, false], "a phone's Back goes on to the page not looked at");
        box.key('Done').fire('click');
        await settle();
        assert.equal(box.pen().gone ?? false, false, 'nor does a press straight after it finish');
        await settle(TURNED_MS + 30);
        box.key('Done').fire('click');
        await until(() => box.pen().gone);
        await until(() => box.says() === BLACKED_SAYS);
      });
    });

    // a reader of the code, 25 Dec 2026: it opened at "2 of 3", the first page with a name it could read, and page 3 ended on Done. Nobody was shown page 1, or asked about it
    it('nor until a page before the one it opens over has been', async () => {
      const bar = { page: 1, bars: [[[0.1, 0.1], [0.4, 0.1], [0.4, 0.15], [0.1, 0.15]]] };
      for (const way of ['the key', 'a phone\'s Back', 'Undo']) {
        await boxed((done, make) => done(make()), async (box) => {
          let sent = 0;
          const over = blackOut([1, 2, 3].map((at) => new File([new Uint8Array(20)], `${at}.jpg`, { type: 'image/jpeg' })), { spots: [bar], later: [], letGo() {}, keep: async () => { sent += 1; } });
          await until(() => box.pen()?.open);
          const at = () => [box.pen().find((one) => one.tag === 'span' && /^\d of \d$/.test(one.textContent ?? '')).textContent, Boolean(box.key('Done'))];
          const on = async () => { if (way === 'a phone\'s Back') box.pen().fire('cancel'); else box.key('Next page').fire('click'); await settle(TURNED_MS + 30); };
          assert.deepEqual(at(), ['2 of 3', false]);
          await on();
          assert.deepEqual(at(), ['3 of 3', false], 'with one still to look at');
          await on();
          assert.deepEqual(at(), ['1 of 3', true], 'and then it is done, with none looked at twice');
          if (way === 'Undo') {
            box.key('Undo').fire('click');
            assert.equal(at()[0], '2 of 3', 'where what it takes back was');
            assert.match(box.pen().find((one) => one.className === 'pen-says').textContent, /^Is your name on this page too\?/);
          }
          box.key('Done').fire('click');
          await over;
          assert.equal(sent, way === 'Undo' ? 0 : 1);
        });
      }
    });

    // a reader of that mend, the same night: a page that had only said "One moment." was counted as seen, so a name on it that the pen had missed went with nobody asked
    it('nor while one has only said that it is still being looked at', async () => {
      const bar = (page) => ({ page, bars: [[[0.1, 0.1], [0.4, 0.1], [0.4, 0.15], [0.1, 0.15]]] });
      for (const way of ['the page before', 'Undo', 'a phone\'s Back']) {
        await boxed((done, make) => done(make()), async (box) => {
          let found = null, sent = 0;
          const at = () => [box.pen().find((one) => one.tag === 'span' && /^\d of \d$/.test(one.textContent ?? '')).textContent, Boolean(box.key('Done')), box.pen().find((one) => one.className === 'pen-says').textContent];
          const over = blackOut([1, 2].map((n) => new File([new Uint8Array(20)], `${n}.jpg`, { type: 'image/jpeg' })), { spots: [bar(0)], later: [{ page: 1, found: new Promise((done) => { found = done; }) }], letGo() {}, keep: async () => { sent += 1; } });
          await until(() => box.pen()?.open);
          box.key('Next page').fire('click');
          assert.deepEqual(at(), ['2 of 2', true, 'One moment.']);
          if (way === 'Undo') box.key('Undo').fire('click');
          else box.key('<').fire('click');
          assert.deepEqual(at().slice(0, 2), ['1 of 2', false], way);
          await settle(TURNED_MS + 30);
          if (way === 'a phone\'s Back') box.pen().fire('cancel'); else box.key('Next page').fire('click');
          assert.equal(at()[0], '2 of 2');
          found([]);
          await settle(TURNED_MS + 30);
          assert.deepEqual(at(), ['2 of 2', true, 'Is your name on this page too? Rub it out here as well.']);
          box.key('Done').fire('click');
          await over;
          assert.equal(sent, way === 'Undo' ? 0 : 1);
        });
      }
    });

    it('nor where a phone\'s Back is pressed again and again, till each has been', async () => {
      const bar = (page) => ({ page, bars: [[[0.1, 0.1], [0.4, 0.1], [0.4, 0.15], [0.1, 0.15]]] });
      await boxed((done, make) => done(make()), async (box) => {
        const over = blackOut([1, 2, 3].map((n) => new File([new Uint8Array(20)], `${n}.jpg`, { type: 'image/jpeg' })), { spots: [bar(1), bar(2)], letGo() {}, keep: async () => {} });
        await until(() => box.pen()?.open);
        const at = () => (box.pen().gone ? 'shut' : box.pen().find((one) => one.tag === 'span' && /^\d of \d$/.test(one.textContent ?? '')).textContent), seen = [at()];
        for (const may of [true, false, false, false]) {   // the first may be put off; then none may
          box.pen().fire('cancel', { cancelable: may });
          if (!may) box.pen().fire('close');
          await settle(TURNED_MS + 30);
          seen.push(at());
        }
        await over;
        assert.deepEqual(seen, ['2 of 3', '3 of 3', '1 of 3', 'shut', 'shut']);
      });
    });

    it('and Undo takes back what was done to the page in front of them, theirs before the pen\'s own', async () => {
      await boxed((done, make) => done(make()), async (box) => {
        let found = null;
        const bar = (page) => ({ page, bars: [[[0.1, 0.1], [0.4, 0.1], [0.4, 0.15], [0.1, 0.15]]] }), at = () => box.pen().find((one) => one.tag === 'span' && /^\d of \d$/.test(one.textContent ?? '')).textContent;
        const over = blackOut([1, 2].map((n) => new File([new Uint8Array(20)], `${n}.jpg`, { type: 'image/jpeg' })), { spots: [bar(0)], later: [{ page: 1, found: new Promise((done) => { found = done; }) }], letGo() {}, keep: async () => {} });
        await until(() => box.pen()?.open);
        box.rub();
        found([bar(1)]);
        await settle(20);
        const undo = box.key('Undo');
        undo.fire('click');
        assert.equal(at(), '1 of 2', 'what they rubbed, and not the lines on the page after, drawn since');
        undo.fire('click');
        assert.deepEqual([at(), undo.disabled], ['1 of 2', false], 'then the pen\'s own there');
        assert.equal(box.pen().find((one) => one.className === 'pen-says').textContent, 'Is your name on this page too? Rub it out here as well.', 'and it is asked about, with nothing over it now');
        undo.fire('click');
        assert.deepEqual([at(), undo.disabled], ['2 of 2', true], 'and then the other page\'s, shown as it goes');
        await settle(TURNED_MS + 30);
        box.key('Done').fire('click');
        await over;
      });
    });

    it('goes through the pages again for whoever goes back to them', async () => {
      await boxed((done, make) => done(make()), async (box) => {
        const at = () => [box.pen().find((one) => one.tag === 'span' && /^\d of \d$/.test(one.textContent ?? '')).textContent, Boolean(box.key('Done'))];
        await box.clip('one.jpg', 'two.jpg', 'three.jpg');
        await box.open();
        for (let i = 0; i < 2; i++) { box.key('Next page').fire('click'); await settle(TURNED_MS + 30); }
        assert.deepEqual(at(), ['3 of 3', true]);
        for (let i = 0; i < 2; i++) box.key('<').fire('click');
        assert.deepEqual(at(), ['1 of 3', false]);
        box.key('Next page').fire('click');
        assert.deepEqual(at(), ['2 of 3', false]);
      });
    });

    it('draws nothing with two fingers, which make the photo bigger, and keeps what was rubbed out before a second one touched it', async () => {
      await boxed((done, make) => done(make()), async (box) => {
        await box.clip('one.jpg');
        await box.open();
        const photo = box.pen().find((one) => one.tag === 'canvas'), undo = box.key('Undo');
        photo.fire('pointerdown', { isPrimary: true });
        photo.fire('pointerdown', { isPrimary: false, pointerId: 2 });
        photo.fire('pointermove', { clientX: 500 });
        assert.equal(undo.disabled, true, 'the line the first finger began is taken back, and it draws no more');
        photo.fire('pointerup');
        photo.fire('pointerdown', { isPrimary: true });
        photo.fire('pointermove', { clientX: 300 });
        await settle(450);
        photo.fire('pointerdown', { isPrimary: false, pointerId: 2 });
        assert.equal(undo.disabled, false, 'a hand laid on the glass half way through a name does not bring it back');
        photo.fire('pointerdown', { isPrimary: true });
        photo.fire('pointercancel');
        assert.equal(undo.disabled, false, 'and the browser taking the finger takes back only that one');
        const says = box.pen().find((one) => one.className === 'pen-says'), on = [];
        for (const one of [says, box.key('Done')]) one.focus = () => { on.push(one); };
        box.key('Undo').fire('click');
        assert.equal(undo.disabled, true);
        assert.deepEqual([on.map((one) => one === says), says.tabIndex], [[true], -1], 'and the keyboard is on the words, never on Done: another Enter sent it with nothing rubbed out (24 Dec 2026)');
      });
    });

    it('is over the name and address of a letter by itself, before the photo is in the box or anything can be sent', async () => {
      for (const still of [false, true]) {
        await boxed((done, make) => done(make()), async (box) => {
          box.choose('letter.jpg');
          await until(() => box.pen()?.open);
          assert.equal(box.item(), undefined, 'nothing is in the box yet');
          assert.match(box.pen().find((one) => one.tag === 'h2').textContent, /^Is that your name gone\?$/);
          assert.equal(box.key('Undo').disabled, false, 'and what it did can be taken back');
          box.make();
          await settle(30);
          assert.deepEqual(box.sent, [], 'a reel asked for already waits for it');
          box.key('Done').fire('click');
          await until(() => box.sent.length);
          assert.deepEqual([named(box.sent), box.sent[0].startsWith('black over')], [[], true]);
        }, { photo: photographed(LETTER).photo, still });
      }
    });

    it('opens over the first page while the second is still to be looked at, and lets nobody past the second before it has been', async () => {
      await boxed((done, make) => done(make()), async (box) => {
        const says = () => box.pen().find((one) => one.className === 'pen-says').textContent;
        box.choose('one.jpg', 'two.jpg');
        await until(() => box.pen()?.open);
        assert.equal(box.key('Next page').disabled, false);
        box.key('Next page').fire('click');
        assert.deepEqual([says(), box.key('Done').disabled], ['One moment.', true], 'two photos kept a slow phone seven seconds, with nothing to see');
        assert.equal(box.pen().fire('cancel'), false);
        assert.equal(box.pen().gone ?? false, false, "nor does a phone's Back get past it");
        await until(() => !box.key('Done').disabled);
        assert.equal(says(), 'Rub over anything else that is yours.', 'and it asks for no name to be rubbed out where it goes over that one too');
        await settle(TURNED_MS + 30);
        box.key('Done').fire('click');
        await until(() => box.pen().gone);
      }, { photo: photographed(LETTER).photo, still: true });
    });

    it('looks at a page it had not got to before anything goes, where the browser itself closes it', async () => {
      await boxed((done, make) => done(make()), async (box) => {
        box.choose('one.jpg', 'two.jpg');
        await until(() => box.pen()?.open);
        const forced = () => { box.pen().fire('cancel', { cancelable: false }); box.pen().fire('close'); };   // a phone's second Back, which nothing may put off
        forced();
        assert.deepEqual([box.pen().gone ?? false, box.pen().find((one) => one.className === 'pen-says').textContent], [false, 'One moment.'], 'it is open again, at the page nobody has seen');
        forced();
        await until(() => box.pen().gone);
        await until(() => box.item());
        box.make();
        await until(() => box.sent.length);
        assert.deepEqual([named(box.sent), box.sent.length], [[], 1]);
      }, { photo: photographed(LETTER).photo, still: true });
    });

    it('takes the photo out where no black copy comes, and sends nothing', async () => {
      let broken = false;
      await boxed((done, make) => done(broken ? null : make()), async (box) => {
        await box.clip('one.jpg');
        await box.open();
        box.rub();
        broken = true;
        assert.equal(box.pen().fire('cancel'), false, 'Escape waits as well, where the browser lets it');
        box.make();
        await until(() => box.says() === UNBLACKED_SAYS);
        box.make();
        await settle(60);
        assert.deepEqual([box.sent, box.item(), box.says()], [[], undefined, UNBLACKED_SAYS]);
      });
    });

    it('holds a reel asked for before it has even opened, and lets it go as it was where nothing is rubbed out', async () => {
      await boxed((done, make) => done(make()), async (box) => {
        await box.clip('one.jpg');
        const opening = box.open();
        box.make();
        await opening;
        assert.deepEqual(box.sent, []);
        box.pen().fire('cancel');
        await until(() => box.sent.length);
        assert.equal(named(box.sent).length, 1, 'nothing was blacked out, so it is the photo they gave');
      });
    });
  });

  it('goes over the lines one after another, once the letter has been seen for what it is', () => {
    assert.deepEqual(strokes(3, FIRST_MS), [0, 0, 0]);
    assert.deepEqual(strokes(3, FIRST_MS + STROKE_MS * 1.5), [1, 0.5, 0]);
    assert.deepEqual(strokes(3, FIRST_MS + STROKE_MS * 3), [1, 1, 1]);
  });

  it('comes by itself only for a letter to somebody, on the pages that are new, and keeps what else is said of the photo', async () => {
    const one = new File(['1'], '1.jpg'), two = new File(['2'], '2.jpg'), black = new File(['black'], 'black.jpg'), seen = [];
    const how = { thumb: async () => null, join: async () => black, open: async (files, { spots, letGo, keep }) => { seen.push(spots); letGo(); await keep([files[0], black]); return true; } };
    const plain = { file: one, type: 'image/jpeg', name: '1.jpg', told: '' };
    assert.equal(await penFirst(plain, { ...how, look: async () => [] }), true);
    assert.deepEqual([seen, plain.file], [[], one], 'a photo of a cat goes in as it always did');
    const clip = { file: one, pages: [one, two], photos: 2, type: 'image/jpeg', name: '', told: 'Photo 2 looks blurred.' };
    assert.equal(await penFirst(clip, { ...how, first: 1, look: async (files) => { assert.deepEqual(files, [two]); return [{ page: 0, bars: [] }]; } }), true);
    assert.deepEqual([seen, clip.file, clip.told], [[[{ page: 1, bars: [] }]], black, 'Photo 2 looks blurred.']);
    assert.equal(await penFirst({ file: one, told: '' }, { ...how, look: async () => { throw new Error('no canvas here'); } }), true, 'a browser that cannot look');
    assert.equal(await penFirst({ file: one, told: '' }, { ...how, look: async () => [{ page: 0, bars: [] }], open: async (files, { letGo }) => { letGo(); throw new Error('no black copy'); } }), false, 'and one whose black copy cannot be made is not put in');
  });

  // found by the testers on 24 Dec 2026: a second page with only a name in its corner was left as it was, though page one had said whose it is
  it('takes whose letter it is from one page to the others, whichever is read first, and to one photographed later', async () => {
    const had = [globalThis.document, globalThis.createImageBitmap];
    globalThis.createImageBitmap = async () => ({ width: 1000, height: 1400, close() {} });
    globalThis.document = { createElement: () => ({ getContext: () => ({ drawImage() {}, getImageData: () => ({}) }) }) };
    try {
      const row = (y, text) => ({ left: 0, right: text.length * 10, top: y - 15, bottom: y, em: 20, text, at: [...text].flatMap((one, i) => (one === ' ' ? [] : [i * 10])) });
      const front = { address: [[[0, 0], [100, 0], [100, 140], [0, 140]]], dear: [], numbers: [], to: { called: ['ogilvie'], known: [], homes: [] } };
      const back = { address: [], dear: [], numbers: [], seen: { said: [row(140, 'Mr K Ogilvie'), row(700, 'How to pay'), row(740, 'Ring 0345 835 1111')], quarter: 0, width: 1000, height: 1400, turned: 0 } };
      const looks = (...each) => async (pixels) => { const [ms, whose] = each.shift(); await pixels(); await settle(ms); return whose; }, on = (spots) => spots.map(({ page, bars }) => [page, bars.length]);
      assert.deepEqual(on(await spotsOn(['1', '2'], looks([30, front], [1, back]))), [[0, 1], [1, 1]]);
      assert.deepEqual(on(await spotsOn(['2', '1'], looks([1, back], [30, front]))), [[0, 1], [1, 1]]);
      const theirs = {};
      await spotsOn(['1'], looks([1, front]), theirs);
      assert.deepEqual(on(await spotsOn(['2'], looks([1, back]), theirs)), [[0, 1]], 'page two, added a minute later');
      assert.deepEqual(await spotsOn(['2', '3'], looks([1, back], [1, null])), [], 'and where none of them says, none of them is gone over');
    } finally { [globalThis.document, globalThis.createImageBitmap] = had; }
  });

  it('draws the black into the new picture itself, after the photo, and gives back the very file where nothing was rubbed out', () => {
    const code = read('site/js/pen.js');
    assert.match(code, /on\.drawImage\(photo, 0, 0\);\s*on\.fillStyle = BLACK;\s*for \(const \{ bars = \[\] \} of own\) for \(const bar of bars\) barOn\(on, bar, 1\);/);
    assert.match(code, /if \(!own\.length\) return file;/);
    assert.doesNotMatch(code, /fetch\(|from '\.\/(?!maker\.js|whose\.js|beside\.js|calm\.js)/, 'it sends nothing, and knows nothing of the box');
  });
});
