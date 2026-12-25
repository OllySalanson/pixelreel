// Reelie's face where he stands at the letter (site/js/letter.js): a smile as he waits, a mouth that opens, a mouthful that goes round, and eyes that follow.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it, mock } from 'node:test';
import { SPRITES } from '../site/js/sprites.js';
import { fakeContext } from './fake-canvas.js';

const { chewSide, mouthAt, paintReelie, startLetter } = await import('../site/js/letter.js');
const INK = '#141a2e', GOLD = '#ffcc4d', MID = 15;

/** A canvas that keeps the colour of every pixel painted on it: `at(x, y)`. */
function pixels() {
  const seen = new Map();
  return Object.assign(fakeContext(), {
    clearRect: () => seen.clear(), at: (x, y) => seen.get(`${x},${y}`),
    fillRect(x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) seen.set(`${i},${j}`, this.fillStyle); }
  });
}
/** His face as rows of letters, from his eyes to his chin: k ink, . his own gold, and x anything else. */
const faceOf = (g) => Array.from({ length: 10 }, (_, y) => Array.from({ length: 11 }, (_, x) => { const c = g.at(MID - 5 + x, MID - 3 + y); return c === INK ? 'k' : c === GOLD ? '.' : 'x'; }).join(''));
const drawn = (look) => { const g = pixels(); paintReelie(g, look); return faceOf(g); };

/** The home page as he is on it, with a clock of its own: `to(ms)` draws every frame up to then, and gives his face. */
async function onThePage({ calm = false } = {}) {
  // only his own small canvas is kept pixel by pixel: the whole letter's, at every frame, took half a minute
  const frames = [], heard = new Map(), g = pixels(), letter = Object.assign(fakeContext(), { clearRect() {}, moveTo() {}, lineTo() {}, fillRect() {} });
  let clock = 1, over = false;
  const node = (canvas) => ({
    style: { setProperty() {} }, complete: true, naturalWidth: 704, naturalHeight: 985, dataset: {}, setAttribute() {}, append() {}, addEventListener: (type, fn) => { heard.set(type, fn); }, hidden: true,
    getBoundingClientRect: () => ({ left: 900, top: 90, width: 352, height: 540 }), getContext: () => (canvas === 1 ? g : letter)
  });
  let made = 0;
  const parts = Object.fromEntries(['.munch-page', '.munch-press', '.munch-watch', '.munch-answer'].map((part) => [part, node()]));
  const holder = Object.assign(node(), { parentElement: node(), offsetWidth: 352, querySelector: (part) => parts[part], querySelectorAll: () => [], matches: () => over, hasAttribute: () => false, toggleAttribute() {} });
  const doc = Object.assign(new EventTarget(), { querySelectorAll: () => [], querySelector: () => null, getElementById: () => null, createElement: () => node(made++), documentElement: { dataset: calm ? { motion: 'off' } : {} } });
  const was = ['document', 'Image', 'ResizeObserver', 'requestAnimationFrame', 'cancelAnimationFrame', 'getComputedStyle', 'matchMedia', 'devicePixelRatio', 'performance', 'addEventListener'].map((one) => [one, Object.getOwnPropertyDescriptor(globalThis, one)]);
  for (const [one, value] of Object.entries({
    document: doc, Image: function Image() { return node(); }, ResizeObserver: class { observe() {} }, requestAnimationFrame: (fn) => frames.push(fn), cancelAnimationFrame: () => { frames.length = 0; },
    getComputedStyle: () => ({ position: 'absolute' }), matchMedia: () => ({ matches: calm, addEventListener() {} }), devicePixelRatio: 1, performance: { now: () => clock }, addEventListener() {}
  })) Object.defineProperty(globalThis, one, { value, configurable: true, writable: true });
  startLetter(holder);
  await new Promise(setImmediate);
  return {
    to(ms) { for (; clock < ms; clock += 16) for (const draw of frames.splice(0)) draw(clock); return faceOf(g); },
    /** A mouse comes over him, or goes. */
    mouse(on) { over = on; heard.get(on ? 'pointerenter' : 'pointerleave')(); },
    get resting() { return frames.length === 0; },
    point(clientX, clientY, type = 'pointermove') { doc.dispatchEvent(Object.assign(new Event(type), type === 'touchmove' ? { touches: [{ clientX, clientY }] } : { clientX, clientY })); },
    back() { for (const [one, had] of was) { if (had) Object.defineProperty(globalThis, one, had); else delete globalThis[one]; } }
  };
}

describe('Reelie\'s face at the letter', () => {
  it('waits with the smile he has on the hills', () => {
    const { rows, colours } = SPRITES.reelie, smile = (lines) => lines.map((row) => row.replace(/[^k]/g, '.')).join('\n');
    const hills = rows.map((row) => row.slice(MID - 5 - 2, MID + 6 - 2));   // his drawing for the hills is two pixels nearer its own edge
    assert.ok(colours);
    const mouth = drawn({}).slice(5, 7);
    assert.ok(hills.some((row, y) => smile([row, hills[y + 1] ?? '']) === smile(mouth)), `the same two rows: ${mouth.join(' ')}`);
  });

  it('opens by steps, each wider and deeper than the last, with a tongue in it and no plain black slot', () => {
    assert.deepEqual([0, 0.3, 0.55, 1].map(mouthAt), [0, 1, 2, 3]);
    let before = 0;
    for (const open of [0, 0.3, 0.55, 1]) {
      const g = pixels(); paintReelie(g, { open });
      const inside = []; for (let y = MID; y < MID + 8; y++) for (let x = MID - 6; x <= MID + 6; x++) if (![GOLD, undefined].includes(g.at(x, y))) inside.push(g.at(x, y));
      const size = inside.length;
      assert.ok(size > before, `${open}: ${size} pixels, over ${before}`); before = size;
      if (open) assert.ok(inside.includes('#c2384e'), `${open}: a tongue`);
      if (open === 1) assert.ok(inside.filter((c) => c === INK).length < size / 2, 'more mouth than outline: it was a black slot with a red strip along its floor');
    }
  });

  it('chews a mouthful from one side to the other, with his eyes shut because he likes it', () => {
    const left = drawn({ full: true, shut: true, side: -1 }), middle = drawn({ full: true, shut: true }), right = drawn({ full: true, shut: true, side: 1 });
    assert.notDeepEqual(left, middle);
    assert.deepEqual(left.slice(4).map((row) => [...row].reverse().join('')), right.slice(4), 'one side as the other');
    const sides = Array.from({ length: 200 }, (_, i) => chewSide(Math.sin(i / 10), i / 20));
    assert.ok([-1, 0, 1].every((side) => sides.includes(side)));
    for (let i = 1; i < sides.length; i++) assert.ok(Math.abs(sides[i] - sides[i - 1]) < 2, 'through the middle, never across in one');
  });

  it('opens his mouth twice as the page opens, then smiles and is still', async () => {
    const page = await onThePage();
    try {
      const smile = drawn({}).slice(4), faces = [];
      for (let ms = 100; ms <= 4600; ms += 50) faces.push(page.to(ms).slice(4).join('\n'));
      const wide = drawn({ open: 1 }).slice(4).join('\n'), shut = smile.join('\n');
      assert.equal(faces.filter((face, i) => face === wide && faces[i - 1] !== wide).length, 2, 'twice');
      assert.equal(faces.at(-1), shut, 'and smiles');
      assert.ok(page.resting, 'with nothing left to draw');
    } finally { page.back(); }
  });

  it('opens wide for a mouse on him, by steps and not in one jump, and smiles again when it goes', async () => {
    const page = await onThePage();
    try {
      page.to(5000); page.mouse(true);
      const faces = []; for (let ms = 5016; ms < 5400; ms += 16) faces.push(page.to(ms).slice(4).join('\n'));
      assert.deepEqual([...new Set(faces)], [0.3, 0.55, 1].map((open) => drawn({ open }).slice(4).join('\n')));
      page.mouse(false);
      assert.deepEqual(page.to(6000).slice(4), drawn({}).slice(4));
      assert.ok(page.resting);
    } finally { page.back(); }
  });

  it('follows a mouse, or a finger that is moving the page, with his eyes, and looks ahead again once it has been still a while', async () => {
    const page = await onThePage();
    mock.timers.enable({ apis: ['setTimeout'] });
    try {
      page.to(5000);
      const eyes = () => page.to(performance.now() + 48).slice(0, 3).join('\n');
      page.point(1600, 560); const right = eyes();
      assert.equal(right, drawn({ look: [1, 0] }).slice(0, 3).join('\n'));
      page.point(200, 100, 'touchmove'); assert.equal(eyes(), drawn({ look: [-1, -1] }).slice(0, 3).join('\n'));
      page.point(900 + 75, 540, 'pointerdown'); assert.equal(eyes(), drawn({}).slice(0, 3).join('\n'), 'a finger on his own face');
      page.point(1600, 560); assert.equal(eyes(), right);
      mock.timers.tick(6000); assert.equal(eyes(), drawn({}).slice(0, 3).join('\n'));
    } finally { mock.timers.reset(); page.back(); }
  });

  it('holds still for whoever wants pictures still, his mouth a little open for the letter', async () => {
    const page = await onThePage({ calm: true });
    try {
      const at = page.to(400);
      page.point(1600, 560);
      assert.deepEqual(page.to(900), at);
      assert.deepEqual(at.slice(4), drawn({ open: 0.55 }).slice(4));
    } finally { page.back(); }
  });

  it('chews the same way with a letter of somebody\'s own', () => {
    assert.match(readFileSync(new URL('../site/js/feed.js', import.meta.url), 'utf8'), /full: at === 'chewing', side: chewSide\(munch, bite \* Math\.PI \* 2\) \}\);/);
  });
});
