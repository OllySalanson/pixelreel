// The sofa on the prices page (site/js/sofa.js): that as many come out as a price is for, and where each lies. What it looks like is looked at.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { WALL } from '../service/wall.mjs';
import { CAST } from '../site/js/sofa-cast.js';
import { pileOf, restOf, standsUnder } from '../site/js/sofa.js';

describe('The sofa on the prices page', () => {
  it('has a place for every one a price is for, however many, each on two others or the seat, and none on another', () => {
    for (const many of [1, 2, 3, 10, 40, 41, 80, 100, 137, 300]) for (const across of [96, 180, 288, 430]) for (const middle of [0.15, 0.5, 0.85]) {
      const how = pileOf(many, across, 64), rests = restOf(many, how, middle * how.beside, 1.1), said = `${many} on ${across}`;
      assert.equal(rests.length, many, said);
      assert.equal(new Set(rests.map(({ row, x }) => `${row} ${x}`)).size, many, `${said}: no two in one place`);
      const there = new Set(rests.map(({ row, x }) => `${row} ${x}`));
      for (const { row, x } of rests) {
        assert.ok(x >= 0 && x + 1 <= how.beside, `${said}: on the sofa`);
        if (row) for (const under of [x - 0.5, x + 0.5].filter((at) => at >= 0 && at + 1 <= how.beside)) assert.ok(there.has(`${row - 1} ${under}`), `${said}: nothing hangs in the air`);
      }
      assert.ok(Math.max(...rests.map(({ row }) => row)) < how.rows, `${said}: no higher than it was measured for`);
    }
  });

  it('has the fewer the bigger, and a hundred of them no higher than the four-year-old\'s chin', () => {
    const [few, many] = [pileOf(40, 288, 64), pileOf(100, 288, 64)];
    assert.ok(few.w > many.w && many.rows * many.h <= 64);
  });

  it('begins the heap where it is thrown', () => {
    const how = { beside: 14, rows: 9 };
    for (const middle of [2.5, 7, 11.5]) assert.ok(Math.abs(restOf(40, how, middle, 1.5)[0].x + 0.5 - middle) <= 0.5);
  });

  it('has everybody on its sheet in every way they are drawn', () => {
    const png = readFileSync(new URL('../site/art/sofa.png', import.meta.url)), [wide, high] = [png.readUInt32BE(16), png.readUInt32BE(20)];
    for (const [name, { x, y, w, h, poses }] of Object.entries(CAST)) {
      assert.ok(x + 9 * w <= wide && y + Object.keys(poses).length * h <= high, name);
      if (name !== 'reelie') for (const pose of ['rest', 'ask', 'sleep', 'blink']) assert.ok(pose in poses, `${name} ${pose}`);
    }
    assert.ok(png.length < 90_000, 'and light enough for a slow phone');
  });

  it('has three short questions for its screen, each with a reel of the most moments', () => {
    for (const { words, name } of WALL.slice(0, 3)) assert.ok(words.length <= 40 && existsSync(new URL(`../answers/${name}.json`, import.meta.url)), words);
  });

  it('has a tail on what is said only where Reelie stands under it', () => {
    assert.ok(standsUnder({ x: 10, r: 90 }, 50), 'a phone, where the words are over him');
    assert.ok(!standsUnder({ x: 19, r: 157 }, 202), 'a laptop, where they are by the big words');
    assert.ok(!standsUnder({ x: 10, r: 90 }, 88), 'nor off a corner of the box');
  });
});
