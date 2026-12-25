import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FILM, momentOf, PACKS, paintFilm, SHAPE, unpack } from '../site/js/films.js';
import { momentsOf, WALL } from '../service/wall.mjs';
import { staticFile } from '../service/static.mjs';
import { readFilm } from '../scripts/films.mjs';
import { stripAt } from '../scripts/wall.mjs';

const pack = (last) => unpack(new Uint8Array(staticFile(`/site/art/wall-${last}.films`).bytes));

describe('the hundred little reels', () => {
  it('come in three packs, each film with its question and all its moments, in the order they are named', () => {
    const all = PACKS.flatMap(pack);
    assert.deepEqual(all.map(({ words }) => words), WALL.map(({ words }) => words), 'made again since they were chosen: npm run wall');
    for (const [i, { png, words }] of all.entries()) {
      const head = Buffer.from(png.subarray(0, 24));
      assert.deepEqual([head.toString('latin1', 1, 4), head.readUInt32BE(16), head.readUInt32BE(20)], ['PNG', FILM.wide, FILM.high * momentsOf(i)], words);
    }
    assert.equal(new Set(WALL.map(({ name, scene }) => `${name} ${scene}`)).size, WALL.length, 'none of them twice');
  });

  it('are as their answers are drawn now', () => {
    const behind = PACKS.flatMap(pack).filter(({ png }, i) => { const { cells, colours } = readFilm(Buffer.from(png)), now = stripAt(i); return Buffer.compare(cells, now.cells) !== 0 || colours.join() !== now.colours.join(); });
    assert.deepEqual(behind.map(({ words }) => words), [], 'their answers are drawn again since: npm run wall');
  });

  it('are all scenes of answers that are drawn', () => {
    for (const { name, scene, words } of WALL) assert.ok(JSON.parse(readFileSync(new URL(`../answers/${name}.json`, import.meta.url), 'utf8')).scenes[scene], words);
  });

  it('weigh little: the first three no more than a small photo, and all of them less than one big one', () => {
    const [first, ...rest] = PACKS.map((last) => staticFile(`/site/art/wall-${last}.films`).bytes.length);
    assert.ok(first < 30_000, `${first}`);
    assert.ok(first + rest[0] + rest[1] < 400_000, `${first + rest[0] + rest[1]}`);
  });

  it('play once through and stand at their end, or go round again after a while', () => {
    assert.deepEqual([0, 2100, 4199, 4200, 99_999].map((gone) => momentOf(gone, 10)), [0, 5, 9, 9, 9]);
    assert.deepEqual([4200, 5899, 5900].map((gone) => momentOf(gone, 10, { holds: 1700 })), [9, 9, 0]);
    assert.equal(momentOf(-5, 10), 0);
  });

  it('are drawn whole in a place of their own shape, and from the middle in any other', () => {
    const drawn = [], g = { drawImage: (_, ...at) => drawn.push(at.map(Math.round)) }, film = { strip: {}, frames: 10 };
    paintFilm(g, film, { x: 5, y: 6, w: SHAPE * 183, h: 183 }, 2);
    paintFilm(g, film, { x: 0, y: 0, w: 183, h: 183 }, 0);
    assert.deepEqual(drawn, [[0, 122, 107, 61, 5, 6, 321, 183], [23, 0, 61, 61, 0, 0, 183, 183]]);
    paintFilm(g, { strip: null }, { x: 0, y: 0, w: 9, h: 9 }, 0);
    assert.equal(drawn.length, 2, 'nothing until it is here');
  });
});
