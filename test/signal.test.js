// The page of a reel that has gone (site/pages/reel-gone.html): an old telly with nothing on it but fuzz (site/js/signal.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fuzz, GLOW, telly } from '../site/js/signal.js';

const page = readFileSync(new URL('../site/pages/reel-gone.html', import.meta.url), 'utf8');
/** The gold ones are the last three colours, after the six greys. */
const gold = (cell) => cell >= 6;

describe('the fuzz on the page of a reel that has gone', () => {
  it('is as much gold as an old telly\'s was the glow of the Big Bang, one speck in a hundred, as the page says', () => {
    for (let t = 0; t < 60; t += 0.37) {
      const { cells } = fuzz(t), share = cells.filter(gold).length / cells.length;
      assert.ok(share > GLOW * 0.4 && share <= GLOW * 1.05, `${t.toFixed(2)} s: ${(share * 100).toFixed(2)} in a hundred`);
    }
    assert.match(page, /1 speck in 100 was the glow of the Big Bang/);
  });

  it('shimmers and never flashes: no moment is much brighter than the one before', () => {
    const bright = (cells) => cells.reduce((sum, cell) => sum + (gold(cell) ? 5 : cell), 0) / cells.length;
    let was = fuzz(0).cells;
    for (let t = 1 / 60; t < 20; t += 1 / 60) {
      const { cells } = fuzz(t);
      assert.ok(cells.filter((cell, i) => cell !== was[i]).length < cells.length * 0.4, `${t.toFixed(2)} s: too much of it changed at once`);
      assert.ok(Math.abs(bright(cells) - bright(was)) < 0.25, `${t.toFixed(2)} s: the whole screen changed how bright it is`);
      was = cells;
    }
  });

  it('is the same at the same moment, so it holds still for whoever asked for that', () => {
    assert.deepEqual(fuzz(0), fuzz(0));
    assert.deepEqual(fuzz(7.3), fuzz(7.3));
  });

  it('speaks of a speck that is on the screen, and gold while it is spoken of', () => {
    for (let t = 0; t < 120; t += 1.1) {
      const { cells, told: { x, y, says } } = fuzz(t), cols = 72;
      assert.ok(x > 0 && x < cols - 1 && y > 0 && y < cells.length / cols - 1);
      assert.ok(gold(cells[y * cols + x]), 'the one in the ring');
      assert.ok(says);
    }
  });

  it('says only that there is no signal for its first three seconds, and nothing of the Big Bang before that has been read', () => {
    const said = (t) => { const all = []; telly(t, { rect() {}, grid() {}, textW: (words) => words.length * 6, text: (words) => all.push(words), bubble: (words) => all.push(words) }); return all; };
    for (const t of [0, 1, 2.9]) assert.deepEqual(said(t), ['NO SIGNAL'], `${t} s`);
    assert.deepEqual(said(3), ['NO SIGNAL', 'This one is 13.8 billion years old'], 'and that is where it is held for whoever asked for calm');
  });

  it('gives a friend something to watch, with scripts or without', () => {
    assert.match(page, /<a class="btn btn-gold btn-big" href="\/watch\/the-big-bang" data-reel="the-big-bang"/);
    assert.equal((page.match(/btn-gold/g) ?? []).length, 1, 'one thing to press');
    assert.match(readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8'), /:root:not\(\[data-scripts\]\) :is\(\.telly, \.fuzz-ours\) \{ display: none; \}/, 'no hole where the telly would be');
  });
});
