import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createKit, H, W } from '../src/kit.js';
import { THINGS, WEARS } from '../src/library.js';
import { PALETTE } from '../src/palette.js';
import { PLACES } from '../src/stage.js';
import { reelFromData } from '../src/format.js';
import { readPictures } from '../service/bank.mjs';

const canvas = await import('@napi-rs/canvas').catch(() => null);

const rgb = (hex) => (hex ? [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) : null);
const plainRed = (c) => Boolean(c) && c[0] > 120 && c[1] < 0.5 * c[0] && c[2] < 0.5 * c[0];
const paleRed = (c) => Boolean(c) && c[0] - Math.max(c[1], c[2]) > 12 && Math.abs(c[1] - c[2]) < 30;   // a wall is drawn faint, behind what stands before it
const isWhite = (c) => Boolean(c) && Math.min(...c) > 195;

/** Where `at(x, y)`, a picture `w` by `h`, has a red cross standing alone on white: arms the same all round, white in its corners. */
function redCrosses(w, h, at, isRed = plainRed) {
  const seen = new Set(), found = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (seen.has(y * w + x) || !isRed(at(x, y))) continue;
    const cells = [], todo = [[x, y]]; seen.add(y * w + x);
    while (todo.length) {
      const [cx, cy] = todo.pop(); cells.push([cx, cy]);
      for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) if (nx >= 0 && ny >= 0 && nx < w && ny < h && !seen.has(ny * w + nx) && isRed(at(nx, ny))) { seen.add(ny * w + nx); todo.push([nx, ny]); }
    }
    const xs = cells.map((c) => c[0]), ys = cells.map((c) => c[1]), left = Math.min(...xs), top = Math.min(...ys), wide = Math.max(...xs) - left + 1, tall = Math.max(...ys) - top + 1;
    if (Math.min(wide, tall) < 3 || Math.max(wide, tall) > 1.6 * Math.min(wide, tall)) continue;
    const red = new Set(cells.map(([cx, cy]) => `${cx - left},${cy - top}`)), has = (cx, cy) => red.has(`${cx},${cy}`);
    const across = [...Array(wide).keys()], down = [...Array(tall).keys()], midX = Math.floor(wide / 2), midY = Math.floor(tall / 2);
    // two bars and nothing else: every row is the whole width or the upright's, so a ball, a diamond or a heart is none
    const widths = down.map((cy) => across.filter((cx) => has(cx, cy)).length), arm = widths[0];
    if (!across.every((cx) => has(cx, midY)) || !down.every((cy) => has(midX, cy)) || !widths.every((n) => n === wide || n === arm) || arm > wide / 2) continue;
    if (!cells.every(([cx, cy]) => has(wide - 1 - (cx - left), cy - top) && has(cx - left, tall - 1 - (cy - top)))) continue;
    const corners = [[0, 0], [wide - 1, 0], [0, tall - 1], [wide - 1, tall - 1]];
    const ends = [[midX, -1], [midX, tall], [-1, midY], [wide, midY]].map(([cx, cy]) => [left + cx, top + cy]).filter(([cx, cy]) => cx >= 0 && cy >= 0 && cx < w && cy < h);
    if (corners.every(([cx, cy]) => !has(cx, cy) && isWhite(at(left + cx, top + cy))) && ends.filter(([cx, cy]) => isWhite(at(cx, cy))).length >= 3) found.push(`${left},${top}`);
  }
  return found;
}
const inRows = ({ rows, colours }) => { const all = { ...PALETTE, ...colours }; return redCrosses(Math.max(...rows.map((row) => row.length)), rows.length, (x, y) => rgb(all[rows[y][x]])); };

// a red cross on white is no first aid sign: it is the Red Cross's own, kept for it and for the armed forces' medics by the
// Geneva Conventions Act 1957, as in a war it says who may not be attacked (24 Dec 2026). First aid is white on green
describe('the red cross on white', () => {
  it('is found where there is one, whole or shaded', () => {
    assert.deepEqual(inRows({ rows: ['wwwwwwww', 'wwwrrwww', 'wwrrrrww', 'wwwrrwww', 'wwwwwwww'] }), ['2,1']);
    assert.deepEqual(inRows({ rows: ['wwwww', 'wwrww', 'wrrrw', 'wwRww', 'wwwww'] }), ['1,1']);
    assert.deepEqual(inRows({ rows: ['wwwwwww', 'wwwrwww', 'wwrrrww', 'wrrrrrw', 'wwrrrww', 'wwwrwww', 'wwwwwww'] }), []);
    assert.deepEqual(inRows({ rows: ['wwwww', 'wwgww', 'wgggw', 'wwgww', 'wwwww'] }), []);
  });

  it('is on nothing in the library', () => {
    assert.deepEqual(Object.entries(THINGS).filter(([, thing]) => thing.rows && inRows(thing).length).map(([name]) => name), []);
  });

  it('is on nothing in the bank but the flags that bear one and an army\'s ambulance, which may', () => {
    // a spot of blood and a puppet's nose are four dots across too, and nobody takes them for a cross
    const round = ['wound-dressing', 'puppet'];
    assert.deepEqual(readPictures().filter((picture) => !picture.name.startsWith('flag-') && !round.includes(picture.name) && inRows(picture).length).map((picture) => picture.name), ['army-ambulance']);
  });

  it('is on no wall, and on nobody\'s clothes', { skip: !canvas && 'needs @napi-rs/canvas (npm install)' }, () => {
    const held = (picture) => {
      const page = canvas.createCanvas(W, H), g = page.getContext('2d'); g.imageSmoothingEnabled = false;
      reelFromData({ format: 'pixelreel/1', title: 'A', scenes: [{ title: 'A', caption: 'A', say: 'A', picture: { type: 'stage', moves: [{ do: 'pulse', on: 'a' }], ...picture } }] }).scenes[0].draw(5, createKit(g));
      const { data } = g.getImageData(0, 0, W, H);
      return redCrosses(W, H, (x, y) => [...data.slice(4 * (y * W + x), 4 * (y * W + x) + 3)], paleRed);
    };
    const things = [{ id: 'a', is: 'dog', spot: 'middle' }];
    assert.deepEqual(Object.keys(PLACES).filter((place) => held({ place, things }).length), []);
    assert.deepEqual(Object.keys(WEARS).filter((wears) => held({ place: 'outside', things: [{ id: 'a', is: 'woman', wears, spot: 'middle' }] }).length), []);
  });
});
