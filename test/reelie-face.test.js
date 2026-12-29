// Reelie's face, as he is drawn at a letter (site/js/letter.js): a smile as he waits, a mouth that opens, and a mouthful that goes round. Where he stands on the home page is first-film.test.js.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { SPRITES } from '../site/js/sprites.js';
import { fakeContext } from './fake-canvas.js';

const { chewSide, mouthAt, paintReelie } = await import('../site/js/letter.js');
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

  it('chews the same way with a letter of somebody\'s own', () => {
    assert.match(readFileSync(new URL('../site/js/feed.js', import.meta.url), 'utf8'), /full: at === 'chewing', side: chewSide\(munch, bite \* Math\.PI \* 2\) \}\);/);
  });
});
