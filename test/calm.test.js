// A place is quiet behind what stands in it (src/calm.js, and SETTLES in src/stage.js): only what the
// story is about has an outline, only that moves, and the place is still the place.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { boxesOf, calmed, between } from '../src/calm.js';
import { createKit, H, W } from '../src/kit.js';
import { reelFromData } from '../src/format.js';
import { LEGS } from '../src/library.js';
import { drawStage, GROUND, PLACE_SIZE, PLACES } from '../src/stage.js';
import { fakeContext } from './fake-canvas.js';

const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const light = (c) => rgb(c).reduce((n, v, i) => n + v * [0.3, 0.59, 0.11][i], 0);

/** What draw(px) paints, as a grid of the colours that are seen: whole boxes only, so not its words, nor the shade behind a title. */
function seen(draw) {
  const g = fakeContext(), cells = new Array(W * H).fill('#000000');
  draw(createKit(g));
  for (const { x, y, w, h, c } of g.rects) if (c.startsWith('#')) for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) cells.fill(c, j * W + Math.max(0, x), j * W + Math.min(W, Math.max(0, x + w)));
  const colours = [...new Set(cells)], at = new Map(colours.map((c, i) => [c, i]));
  return { w: W, h: H, cells: Int32Array.from(cells, (c) => at.get(c)), colours };
}
/** What one picture of a stage paints, as a colour for every picture pixel. */
function painted(stage, t = 5, { still = false, drawn = {} } = {}) {
  return seen((px) => drawStage(t, Object.assign(px, { still }), { things: [], moves: [], ...stage }, () => null, drawn));
}
/** How busy a picture is, right across or from column `from`: hard steps in light from one pixel to the next along a row, in every hundred, so the edge of a floor is none. */
function busy({ cells, colours }, from = 0) {
  const lights = colours.map(light);
  let n = 0, all = 0;
  for (let y = 0; y < H; y++) for (let x = from; x < W - 1; x++) { const p = y * W + x, l = lights[cells[p]]; all++; if (Math.abs(l - lights[cells[p + 1]]) > 20) n++; }
  return (100 * n) / all;
}

/** A place a reel brings: a pale tiled wall with a shelf of small bright books, a big blue door with a black outline, and a floor. */
const LIBRARY = {
  rows: Array.from({ length: PLACE_SIZE.rows }, (_, y) => Array.from({ length: PLACE_SIZE.cols }, (_, x) => {
    if (y >= 49) return 'f';
    if (x >= 60 && x < 84 && y >= 18) return x === 60 || x === 83 || y === 18 ? 'k' : 'd';
    if (y >= 30 && y < 36 && x < 50) return 'rgby'[x % 4];
    return x % 6 && y % 6 ? 'w' : 't';
  }).join('')),
  colours: { w: '#e8efe6', t: '#a8b8b0', d: '#2a5fb0', f: '#c9b48a', r: '#c03030', g: '#2f8f3f', b: '#2040a0', y: '#f0d040' }
};
/** The colour of cell x, y of the brought place in a painted picture. */
const cell = ({ cells, colours }, x, y) => colours[cells[(PLACE_SIZE.y + y * PLACE_SIZE.scale + 1) * W + PLACE_SIZE.x + x * PLACE_SIZE.scale + 1]];
const far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));

describe('a place behind the things in it', () => {
  const calm = painted({ place: 'library' }, 5, { drawn: { library: LIBRARY } });

  it('has no outline: a line round something is the colour of what it goes round', () => {
    assert.ok(!calm.colours.some((c) => light(c) < 60), `nothing near black is left: ${calm.colours.filter((c) => light(c) < 60)}`);
    assert.ok(light(cell(calm, 60, 40)) > light(cell(calm, 70, 40)) - 5, 'the door\'s edge is no darker than the door');
  });

  it('has its small bits quiet, and every shape where it was', () => {
    const book = (c, x) => cell(c, x, 32), was = ['r', 'g', 'b', 'y'].map((l) => LIBRARY.colours[l]);
    for (const [i, a] of was.entries()) for (const [j, b] of was.entries()) if (i < j) assert.ok(far(book(calm, 20 + i), book(calm, 20 + j)) < far(a, b) * 0.45, `books ${i} and ${j} are less than half as far apart`);
    assert.equal(new Set([0, 1, 2, 3].map((i) => book(calm, 20 + i))).size, 4, 'and still four books, not a blot');
    assert.ok(far(cell(calm, 8, 8), cell(calm, 6, 8)) < far(LIBRARY.colours.w, LIBRARY.colours.t) * 0.45, 'the lines between tiles hardly show');
    const [r, , b] = rgb(cell(calm, 70, 40));
    assert.ok(b > r + 60, `the big blue door is a blue door: ${cell(calm, 70, 40)}`);
    assert.ok(far(cell(calm, 8, 8), cell(calm, 70, 40)) > 90, 'and stands out from its wall');
  });

  it('has nothing in it that could be taken for a thing on the stage: a car on the drive goes quiet as its small bits do', () => {
    // the blue side of a car, in front of a brick wall
    const rows = Array.from({ length: PLACE_SIZE.rows }, (_, y) => Array.from({ length: PLACE_SIZE.cols }, (_, x) => (y >= 40 && y < 48 && x >= 60 && x < 71 ? 'c' : 'w')).join(''));
    const colours = { w: '#c4704a', c: '#1f4e9e' }, wall = { rows, colours }, calm = painted({ place: 'wall' }, 5, { drawn: { wall } });
    const was = far(colours.c, colours.w), now = far(cell(calm, 65, 44), cell(calm, 20, 43));
    assert.ok(now < was * 0.45, `${now.toFixed(0)} from the wall, and ${was.toFixed(0)} as it was drawn`);
  });

  it('keeps a window at night a window: a dark pane is a shape of its own, and not a knot in an outline', () => {
    const pane = painted({ place: 'bedroom' }), dark = [[20, 9], [22, 13], [29, 12]].map(([x, y]) => cell(pane, x, y));
    for (const c of dark) assert.ok(far(c, dark[0]) < 12 && far(c, cell(pane, 40, 13)) > 15, `${dark.join(' ')} on ${cell(pane, 40, 13)}`);
  });

  it('is quiet in the player\'s own places too, which most scenes are in', () => {
    let now = 0, clear = 0;
    for (const place of Object.keys(PLACES)) {
      const calm = busy(painted({ place })), drawn = busy(painted({ place, arrives: true }, 0));
      assert.ok(calm <= drawn, `${place}: ${calm.toFixed(1)} hard steps in a hundred, and ${drawn.toFixed(1)} as it was drawn`);
      now += calm; clear += drawn;
    }
    assert.ok(now < clear * 0.55, `half as busy as they were drawn, or near it: ${now.toFixed(1)} and ${clear.toFixed(1)}`);
  });

  it('is never the colour of the trousers of whoever stands in it, as they have no outline', () => {
    // a wall that would be lost behind a pair of trousers, once quiet
    for (const legs of LEGS) {
      const wall = { rows: Array.from({ length: PLACE_SIZE.rows }, () => 'w'.repeat(PLACE_SIZE.cols)), colours: { w: legs } };
      assert.ok(far(cell(painted({ place: 'wall' }, 5, { drawn: { wall } }), 40, 45), legs) > 38, legs);
    }
  });

  it('is told from every other: no two of the player\'s places come out alike, and night is still night', () => {
    const middles = Object.keys(PLACES).map((place) => { const { cells, colours } = painted({ place }), of = colours.map(rgb); return [0, 1].flatMap((half) => [0, 1, 2].map((i) => cells.slice(half * (W * H) / 2, (half + 1) * (W * H) / 2).reduce((n, c) => n + of[c][i], 0) / (W * H / 2))); });
    middles.forEach((a, i) => middles.forEach((b, j) => { if (i < j) assert.ok(Math.hypot(...a.map((v, k) => v - b[k])) > 12, `${Object.keys(PLACES)[i]} and ${Object.keys(PLACES)[j]}`); }));
    const night = painted({ place: 'night' });
    assert.ok(night.cells.reduce((n, c) => n + light(night.colours[c]), 0) / night.cells.length < 90, 'dark');
  });

  it('keeps still, so that what moves is what the story is about', () => {
    for (const place of Object.keys(PLACES)) assert.deepEqual(painted({ place }, 9.3), painted({ place }, 2.1), place);
  });

  it('leaves what stands in it as bold as ever', () => {
    const things = [{ id: 'you', is: 'hero', spot: 'middle' }], hero = { rows: ['kkkkk', 'krrrk', 'kkkkk'], colours: { r: '#d02020' } };
    const seen = painted({ place: 'library', things }, 5, { drawn: { library: LIBRARY, hero } });
    assert.ok(seen.colours.includes('#1a1a1a') && seen.colours.includes('#d02020'));
  });

  it('is a small number of boxes to draw, each cell painted once', () => {
    const grid = { w: 4, h: 3, cells: Int32Array.from([0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0]), colours: ['#ffffff', '#ff0000'] };
    assert.deepEqual(boxesOf(grid, grid), [['#ffffff', '#ffffff', 0, 0, 2, 2], ['#ff0000', '#ff0000', 2, 0, 2, 2], ['#ffffff', '#ffffff', 0, 2, 4, 1]]);
    const whole = { w: W, h: H, ...createKit(fakeContext()).cells((px) => px.rect('#abcdef', 0, 0, W, H)) };
    assert.deepEqual(new Set(calmed(whole, { unit: 3, ground: GROUND }).cells).size, 1, 'one plain colour stays one plain colour');
    assert.equal(between('#000', '#ffffff', 0.5), '#808080');
  });
});

describe('a place a reel comes to', () => {
  const things = [{ id: 'you', is: 'person', spot: 'middle', label: 'You' }], picture = (place) => ({ type: 'stage', place, things, moves: [{ do: 'pulse', on: 'you' }] });
  const reel = (...pictures) => reelFromData({ format: 'pixelreel/1', title: 'Places', scenes: pictures.map((p, i) => ({ title: `Scene ${i}`, caption: 'Look.', say: 'Look at this one here.', picture: p })) });
  /** How busy the place is beside whoever is in scene `n`, at time t. */
  const at = (r, n, t, still = false) => busy(seen((px) => r.scenes[n].draw(t, Object.assign(px, { still }), r.scenes[n])), 210);

  it('shows itself clearly first, then settles back once somebody is on it', () => {
    const r = reel(picture('kitchen'));
    assert.ok(at(r, 0, 0.3) > at(r, 0, 2) * 3, `clear at first (${at(r, 0, 0.3).toFixed(1)}), then calm (${at(r, 0, 2).toFixed(1)})`);
    const going = [0.3, 0.8, 1.1, 1.5].map((t) => at(r, 0, t));
    assert.deepEqual(going, [...going].sort((a, b) => b - a), 'and never the other way');
  });

  it('does it once: the scenes after it in the same place start calm, and a new place shows itself again', () => {
    const r = reel(picture('kitchen'), picture('kitchen'), picture('shop'), picture('kitchen'));
    assert.ok(at(r, 1, 0.3) < at(r, 0, 0.3) / 3, 'the second is calm from the start');
    assert.ok(Math.abs(at(r, 3, 0.3) - at(r, 0, 0.3)) < 1, 'and come back to, it shows itself again');
  });

  it('does it under the title, and not again in the scene that title was drawn over', () => {
    const r = reel({ type: 'title', text: 'IN THE KITCHEN' }, picture('kitchen'));
    assert.ok(at(r, 0, 0.3) > at(r, 0, 2) * 3, 'under the title');
    assert.ok(at(r, 1, 0.3) < at(r, 0, 0.3) / 3, 'then calm from the start');
  });

  it('is calm from the start for anybody who asks for less motion', () => {
    const r = reel(picture('kitchen'));
    assert.equal(at(r, 0, 0.3, true), at(r, 0, 5, true));
  });
});
