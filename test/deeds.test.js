// The moves that show what one thing does to another, or becomes (src/stage.js): fight, change, eat,
// pour and orbit, with pictures of every size the bank has, held still, and timed and handed their
// pictures by the service. And that a reel which names none of them is drawn as it was before them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { createBank, fill } from '../service/bank.mjs';
import { laidOut } from '../service/layout.mjs';
import { paceStage } from '../service/pacing.mjs';
import { reelFromData, reelSchema } from '../src/format.js';
import { createKit } from '../src/kit.js';
import { drawPicture, pictureProblems } from '../src/pictures.js';
import { GROUND, isPlaceDrawing, LIQUIDS, liquidOf, MOVES, SPOTS, takenBy } from '../src/stage.js';
import { stagesDrawn } from './drawn.js';
import { fakeContext } from './fake-canvas.js';

const bank = createBank();
/** Drawings of the reel's own, each in a colour nothing else on the stage is, so what is drawn of it can be found. */
const ONE = '#123456', TWO = '#345612', THREE = '#561234';
const block = (cols, rows, colour) => ({ rows: Array.from({ length: rows }, () => 'z'.repeat(cols)), colours: { z: colour } });
const drawn = { one: block(8, 10, ONE), two: block(10, 6, TWO), three: block(6, 8, THREE), cup: block(10, 10, TWO), jug: block(8, 8, ONE) };
const scene = (moves, things = [{ id: 'a', is: 'one', spot: 'left', label: 'First' }, { id: 'b', is: 'two', spot: 'right', label: 'Second' }], place = 'plain') => ({ type: 'stage', place, things, moves });
/** What is drawn `t` seconds into stage `p`: every rect in order, the words, and what there is of a colour: { n, box, first, last } (its pixels, where they are, and when in the drawing). */
function at(p, t, still = false) {
  const g = fakeContext();
  drawPicture(p, t, Object.assign(createKit(g), { still }), drawn);
  assert.equal(g.depth, 0, 'leaves the canvas as it found it');
  const of = (colour) => {
    const mine = g.rects.map((r, i) => ({ ...r, i })).filter((r) => r.c === colour);
    return mine.length ? {
      n: mine.reduce((sum, r) => sum + r.w * r.h, 0), first: mine[0].i, last: mine.at(-1).i,
      box: { left: Math.min(...mine.map((r) => r.x)), right: Math.max(...mine.map((r) => r.x + r.w)), top: Math.min(...mine.map((r) => r.y)), bottom: Math.max(...mine.map((r) => r.y + r.h)) }
    } : { n: 0, box: null };
  };
  return { of, rects: g.rects, words: [...new Set(g.texts.map((tx) => tx.str))] };
}
const problems = (moves, things) => pictureProblems(scene(moves, things), [], drawn);
const middle = ({ box }) => (box.left + box.right) / 2;
const reel = (picture, say = 'Look at this.') => ({ format: 'pixelreel/1', title: 'Deeds', scenes: [{ title: 'One', caption: 'Look.', say, picture }] });

describe('a reel written before fight, change, eat, pour and orbit', () => {
  const [before, still] = ['drawn', 'still'].map((name) => JSON.parse(readFileSync(new URL(`./fixtures/stage-${name}.json`, import.meta.url), 'utf8')));

  it('is drawn exactly as it was, every move of it, moving or held still', () => {
    assert.ok(Object.keys(before).length > 80, 'every move there was, three ways');
    assert.deepEqual(stagesDrawn(), before);
    assert.deepEqual(stagesDrawn({ still: true }), still);
  });
});

describe('what goes and comes back', () => {
  const seen = (moves, t, still) => at(scene(moves), t, still).of(ONE).n > 0;

  it('is there until it goes, and again from when it is back', () => {
    // 25 Dec 2026: a nurse who left at noon and was back at six was in no moment of her scene
    for (const goes of ['leave', 'shrink', 'launch']) for (const comes of ['arrive', 'grow']) {
      const moves = [{ do: goes, who: 'a', at: 2 }, { do: comes, who: 'a', at: 6 }];
      assert.deepEqual([1.5, 5.8, 7.5].map((t) => seen(moves, t)), [true, false, true], `${goes}, then ${comes}`);
      assert.ok(seen(moves, 9, true), 'and in the still picture of it');
      assert.ok(!seen([moves[0], moves[1], { do: goes, who: 'a', at: 9 }], 12), 'and gone for good when it goes again');
    }
    const eaten = [{ do: 'eat', who: 'b', what: 'a', at: 2 }, { do: 'arrive', who: 'a', at: 7 }];
    assert.deepEqual([1.5, 6.5, 8.5].map((t) => seen(eaten, t)), [true, false, true], 'the plate, filled again');
  });

  it('comes back with nothing over it, or under it, of how it went, and to its own place', () => {
    const back = (moves, more = []) => scene([...moves, { do: 'leave', who: 'a', at: 4 }, { do: 'arrive', who: 'a', at: 7 }, ...more]), plain = at(back([]), 9);
    for (const did of [{ do: 'say', who: 'a', text: 'Goodbye' }, { do: 'count', on: 'a', to: 4 }, { do: 'burn', on: 'a' }, { do: 'mark', on: 'a', with: 'star' }]) assert.deepEqual(at(back([{ ...did, at: 2 }]), 9).rects, plain.rects, did.do);
    assert.notDeepEqual(at(back([], [{ do: 'burn', on: 'a', at: 8 }]), 9).rects, plain.rects, 'but what is done to it since is seen');
    assert.deepEqual(at(back([{ do: 'put', what: 'a', on: 'b', at: 2 }]), 9).of(ONE).box, plain.of(ONE).box, 'not in the bed that it was put to');
    const flown = scene([{ do: 'launch', who: 'a', at: 2 }, { do: 'arrive', who: 'a', at: 7 }]);
    assert.deepEqual(at(flown, 12).rects, plain.rects.length ? at(scene([{ do: 'leave', who: 'a', at: 2 }, { do: 'arrive', who: 'a', at: 7 }]), 12).rects : [], 'nor with its fire under it');
  });

  it('is brought once where it was not there before', () => {
    const moves = [{ do: 'arrive', who: 'a', at: 2 }, { do: 'leave', who: 'a', at: 4 }, { do: 'arrive', who: 'a', at: 7 }];
    assert.deepEqual([1, 3, 6, 8].map((t) => seen(moves, t)), [false, true, false, true]);
  });
});

describe('a fight', () => {
  const moves = [{ do: 'fight', who: 'a', to: 'b', at: 1 }];

  it('is two things rushing at each other, a clash, and both springing back, again and again', () => {
    const stood = at(scene(moves), 0.9), gap = (t) => at(scene(moves), t).of(TWO).box.left - at(scene(moves), t).of(ONE).box.right;
    const apart = stood.of(TWO).box.left - stood.of(ONE).box.right;
    assert.ok(gap(1.2) > apart, 'they draw back');
    const clash = at(scene(moves), 1.6);
    assert.ok(gap(1.6) < 8 && middle(clash.of(ONE)) > middle(stood.of(ONE)) + 20 && middle(clash.of(TWO)) < middle(stood.of(TWO)) - 20, 'both come, and meet between where they stood');
    assert.ok(clash.rects.some((r) => r.c === '#ffcc4d') && !stood.rects.some((r) => r.c === '#ffcc4d'), 'with a bang');
    assert.ok(gap(2.1) > apart - 6, 'and spring back');
    for (const t of [1.6 + 1.26, 1.6 + 1.26 * 4]) assert.ok(gap(t) < 8, `and again at ${t}`);
    const red = (got) => got.rects.filter((r) => r.c === '#d63a3a').length;
    for (let t = 1; t < 4; t += 0.05) assert.equal(red(at(scene(moves), t)), 0, 'never blood');
  });

  it('is over once one of them does something else, and both stand where they stood', () => {
    const won = [...moves, { do: 'cheer', who: 'a', at: 4 }], stood = at(scene(moves), 0.9);
    for (const t of [9.6, 10.2, 11.4]) assert.deepEqual(at(scene(won), t).of(TWO).box, stood.of(TWO).box);   // once it has come forward again, in its own colours
  });

  it('turns creatures to face each other, however the writer has them, and keeps both inside the picture', () => {
    const side = { rows: ['ykkkkk', 'kkkkkk'], colours: { y: ONE } }, p = (flip) => ({ type: 'stage', place: 'plain', things: [{ id: 'a', ...side, spot: 'far-left', flip }, { id: 'b', ...side, spot: 'far-right', flip }], moves: [{ do: 'fight', who: 'b', to: 'a', at: 0.5 }] });
    for (const flip of [undefined, true]) {
      const noses = at(p(flip), 0.2).rects.filter((r) => r.c === ONE).map((r) => r.x);
      assert.ok(noses.some((x) => x > SPOTS['far-left'] && x < 160) && noses.some((x) => x > 160 && x < SPOTS['far-right']), `${flip}: each nose is towards the other: ${noses}`);
    }
    const wide = scene([{ do: 'fight', who: 'a', to: 'b', at: 0.5 }], [{ id: 'a', is: 'one', spot: 'far-left' }, { id: 'b', is: 'two', spot: 'far-right' }]);
    for (let t = 0; t < 4; t += 0.06) for (const c of [ONE, TWO]) { const { box } = at(wide, t).of(c); assert.ok(box.left >= 0 && box.right <= 320, `${t}: ${JSON.stringify(box)}`); }
  });
});

describe('a fight with somebody between', () => {
  it('meets clear of them, and in front of them on the way', () => {
    const things = [{ id: 'a', is: 'one', spot: 'left' }, { id: 'c', is: 'three', spot: 'middle' }, { id: 'b', is: 'two', spot: 'far-right' }], p = scene([{ do: 'fight', who: 'a', to: 'b', at: 1 }, { do: 'mark', on: 'c', with: 'star', at: 1 }], things);   // spoken of too, so it is in its own colours
    const clash = at(p, 1.6), between = clash.of(THREE).box;
    assert.ok(clash.of(TWO).box.left > between.right && middle(clash.of(ONE)) > between.right, 'in the wider gap, beyond them');
    assert.ok(clash.of(ONE).first > clash.of(THREE).last, 'drawn over them');
    assert.ok(at(p, 0.9).of(ONE).last < at(p, 0.9).of(THREE).first, 'and in its own place before');
  });
});

describe('a change', () => {
  const moves = [{ do: 'change', who: 'a', what: 'three', label: 'Other', at: 1 }], things = [{ id: 'a', is: 'one', spot: 'middle', label: 'First' }];

  it('turns one thing into the other where it stands, part of both on the way, and not in one swap', () => {
    const p = scene(moves, things), amounts = [0.9, 1.6, 2, 2.3, 4].map((t) => [at(p, t).of(ONE).n, at(p, t).of(THREE).n]);
    assert.ok(amounts[0][0] > 0 && amounts[0][1] === 0, 'as it was before its cue');
    assert.ok(amounts.slice(1, 4).filter(([one, three]) => one > 0 && three > 0).length >= 2, `some of each on the way: ${JSON.stringify(amounts)}`);
    assert.deepEqual(amounts.at(-1), [0, 6 * 8 * 9], 'and wholly the other after');
    assert.equal(at(p, 4).of(THREE).box.bottom, GROUND, 'standing where it stood');
    assert.deepEqual([at(p, 0.9).words, at(p, 4).words], [['First'], ['Other']], 'called what it is each time');
    assert.deepEqual(at(scene([{ ...moves[0], label: undefined }], things), 4).words, [], 'and not by a name it no longer has');
  });

  it('may turn into somebody, who keeps their own look and name, dressed as the move says', () => {
    const you = [{ id: 'a', is: 'boy', spot: 'middle', label: 'You', skin: 'deep' }], grown = [{ do: 'change', who: 'a', what: 'man', wears: 'superhero', at: 1 }];
    assert.deepEqual(problems(grown, you), []);
    assert.deepEqual(at(scene(grown, you), 4).words, ['You']);
    assert.match(problems([{ do: 'change', who: 'a', what: 'three', wears: 'superhero' }], things)[0], /only a person wears/);
    assert.match(problems([{ do: 'change', who: 'a', what: 'no such thing' }], things)[0], /what must be what it turns into/);
    assert.match(problems([{ do: 'send', what: 'letter', from: 'a', to: 'b', label: 'Post' }])[0], /only a change takes label/);
  });

  it('is drawn narrower where what it turns into is too wide for its room, so it is not drawn over its neighbour', () => {
    const wide = { ...drawn, vast: block(30, 12, THREE) }, g = fakeContext();
    drawPicture(scene([{ do: 'change', who: 'a', what: 'vast', at: 0.5 }], [{ id: 'a', is: 'one', spot: 'middle' }, { id: 'b', is: 'two', spot: 'right' }]), 5, createKit(g), wide);
    const mine = g.rects.filter((r) => r.c === THREE), theirs = g.rects.filter((r) => r.c === TWO);
    assert.ok(Math.max(...mine.map((r) => r.x + r.w)) <= Math.min(...theirs.map((r) => r.x)) + 6);
  });

  it('is told apart, held still, by what it was beside it', () => {
    const held = at(scene(moves, things), 6, true);
    assert.ok(held.of(ONE).n > 0 && held.of(ONE).box.right < held.of(THREE).box.left, 'the old one, then the new');
    assert.equal(at(scene(moves, things), 6).of(ONE).n, 0, 'though not as it plays');
  });
});

describe('a meal', () => {
  const things = [{ id: 'a', is: 'cow', spot: 'right' }, { id: 'b', is: 'one', spot: 'left', label: 'First' }];
  const p = (moves) => ({ picture: scene(moves, things.map((th) => (th.is === 'cow' ? { id: 'a', is: 'two', spot: 'right' } : th))) });

  it('goes in bites: a thing on the stage goes to the mouth and is gone a piece at a time', () => {
    const { picture } = p([{ do: 'eat', who: 'a', what: 'b', at: 1 }]), left = [2.1, 2.7, 3.3, 3.9].map((t) => at(picture, t).of(ONE).n);
    assert.ok(at(picture, 0.9).of(ONE).n === 8 * 10 * 9 && at(picture, 0.9).words.includes('First'), 'whole before');
    assert.ok(left[0] > left[1] && left[1] > left[2] && left[3] === 0, `less of it after each bite: ${left}`);
    assert.ok(left[0] === at(picture, 2.15).of(ONE).n, 'and no less between them');
    assert.ok(middle(at(picture, 1.95).of(ONE)) > 160, 'at the mouth of whoever eats it');
    assert.ok(!at(picture, 5).words.includes('First'), 'its name goes with it');
  });

  it('may be any food by name, again and again, and is never somebody', () => {
    const again = scene([{ do: 'eat', who: 'a', what: 'one', again: true, at: 1 }], [{ id: 'a', is: 'woman', spot: 'middle' }]);
    assert.ok(at(again, 1.9).of(ONE).n > 0 && at(again, 4.1).of(ONE).n === 0 && at(again, 1.9 + 3.6).of(ONE).n > 0);
    assert.match(problems([{ do: 'eat', who: 'a', what: 'b' }], [{ id: 'a', is: 'one', spot: 'left' }, { id: 'b', is: 'man', spot: 'right' }])[0], /nobody is eaten/);
    assert.match(problems([{ do: 'eat', who: 'a', what: 'a' }])[0], /cannot eat itself/);
    assert.match(problems([{ do: 'eat', who: 'a', what: 'woman' }])[0], /what must be a thing/);
  });

  it('may stand closer to its food than two things may, nose in the grass, and no other pair may', () => {
    const wide = { one: block(20, 10, ONE), two: block(28, 10, TWO) }, stage = (moves) => ({ type: 'stage', place: 'plain', things: [{ id: 'a', is: 'one', spot: 'left' }, { id: 'b', is: 'two', spot: 'middle' }], moves });
    const wrong = (moves) => pictureProblems(stage(moves), [], wide);
    assert.deepEqual([wrong([{ do: 'eat', who: 'a', what: 'b' }]), wrong([{ do: 'eat', who: 'b', what: 'one' }])], [[], []], 'by its id or by what it is');
    assert.match(wrong([{ do: 'fight', who: 'a', to: 'b' }])[0], /too wide to stand side by side/);
    assert.match(wrong([{ do: 'eat', who: 'a', what: 'apple' }])[0], /too wide to stand side by side/);
  });

  it('frees the spot of what is eaten, for another to walk to, in the checks and as the service mends a scene', () => {
    const walked = scene([{ do: 'eat', who: 'a', what: 'b' }, { do: 'walk', who: 'a', to: 'left' }], [{ id: 'a', is: 'woman', spot: 'right' }, { id: 'b', is: 'cake', spot: 'left' }]);
    assert.deepEqual(pictureProblems(walked), []);
    assert.deepEqual(laidOut(reel(walked)).steps, []);
    assert.equal(takenBy({ do: 'eat', who: 'a', what: 'b' }), 'b');
  });
});

describe('a pour', () => {
  const things = [{ id: 'a', is: 'jug', spot: 'left' }, { id: 'b', is: 'cup', spot: 'middle' }], water = LIQUIDS.water.colours[0];

  it('lifts the one over the other, runs a stream from it, and fills it up', () => {
    const p = scene([{ do: 'pour', from: 'a', to: 'b', at: 1 }], things), stood = at(p, 0.9);
    const tipped = at(p, 3);
    assert.ok(tipped.of(ONE).box.bottom < stood.of(ONE).box.top + 6 && middle(tipped.of(ONE)) > middle(stood.of(ONE)) + 10, 'up, and over the cup');
    const full = [2.4, 3.4, 4.6, 5.3].map((t) => at(p, t).rects.filter((r) => r.c === `${water}d9`).length);
    assert.ok(full[0] < full[1] && full[1] < full[2] && full[2] < full[3], `fuller and fuller: ${full}`);
    assert.ok(tipped.rects.some((r) => r.c === water), 'by a stream of it');
    assert.deepEqual(at(p, 8).of(ONE).box, stood.of(ONE).box, 'and it is put back where it stood');
  });

  it('runs down and off what holds nothing, from a jug where a person pours, in the colour of what is poured', () => {
    const milk = scene([{ do: 'pour', from: 'a', to: 'b', what: 'milk', at: 1 }], [{ id: 'a', is: 'woman', spot: 'left' }, { id: 'b', is: 'two', spot: 'right' }]);
    const got = at(milk, 4), woman = (t) => at(milk, t).rects.filter((r) => r.x < 120).length;
    assert.ok(got.rects.some((r) => r.c === LIQUIDS.milk.colours[0]) && !got.rects.some((r) => r.c === water));
    assert.ok(got.rects.some((r) => r.c === LIQUIDS.milk.colours[0] && r.y >= GROUND - 2), 'a puddle at its foot');
    assert.ok(woman(4) >= woman(0.5), 'she stays where she is');
    assert.deepEqual(['Lukewarm water', 'orange-juice', 'a cup of tea', 'bee', undefined].map(liquidOf), ['water', 'juice', 'tea', null, null]);
    assert.deepEqual(problems([{ do: 'pour', from: 'a', to: 'b', what: 'warm milk' }]), []);
    assert.match(problems([{ do: 'send', what: 'warm milk', from: 'a', to: 'b' }])[0], /what must be a thing/, 'only for a pour');
  });
});

describe('a pour, where the stage makes it hard', () => {
  const water = LIQUIDS.water.colours[0], wet = (got) => got.rects.filter((r) => r.c === water);

  it('lands on the ground where what it is for has not grown yet, and on that once it has', () => {
    const p = scene([{ do: 'pour', from: 'a', to: 'b', at: 1 }, { do: 'grow', who: 'b', at: 3 }], [{ id: 'a', is: 'jug', spot: 'left' }, { id: 'b', is: 'two', spot: 'middle' }]);
    const before = wet(at(p, 2.9)), after = wet(at(p, 5)).filter((r) => r.w === 5);
    assert.ok(before.some((r) => r.w === 5 && r.y >= GROUND - 6), 'down to the ground');
    assert.ok(after.length && after.every((r) => r.y < GROUND - 14), `onto its top: ${JSON.stringify(after.at(-1))}`);
  });

  it('is from no lower than what pours hangs in the air, so it is not over its own name', () => {
    const p = scene([{ do: 'pour', from: 'a', to: 'b', at: 1 }], [{ id: 'a', is: 'jug', spot: 'left', up: true, label: 'Lukewarm water' }, { id: 'b', is: 'cup', spot: 'middle' }]);
    const stood = at(p, 0.9).of(ONE).box.bottom;
    for (let t = 1; t < 7; t += 0.1) assert.ok(at(p, t).of(ONE).box.bottom <= stood + 4, `at ${t}`);
    assert.ok(wet(at(p, 3)).length > 0);
  });
});

describe('what is on a thing that fights or goes round another', () => {
  it('goes with it: its badge, and no badge where it was', () => {
    const LIGHT = '#fdf6e3', badge = (p, t) => { const g = fakeContext(); drawPicture(p, t, createKit(g), drawn); return g; };
    for (const [move, t] of [['fight', 2.0 - 0.4], ['orbit', 3]]) {
      const p = scene([{ do: move, who: 'a', to: 'b', at: 1 }, { do: 'mark', on: 'a', with: 'tick', at: 0.5 }]), plain = scene([{ do: move, who: 'a', to: 'b', at: 1 }]);
      const added = badge(p, t).rects.filter((r) => r.c === LIGHT).length - badge(plain, t).rects.filter((r) => r.c === LIGHT).length;
      assert.ok(added > 0, `${move}: there is a badge`);
      const xs = badge(p, t).rects.slice(-40).map((r) => r.x), { box } = at(p, t).of(ONE);
      assert.ok(Math.min(...xs) > box.right - 24 && Math.max(...xs) < box.right + 24, `${move}: beside it at ${t}: ${Math.min(...xs)} to ${Math.max(...xs)}, it is ${box.left} to ${box.right}`);
    }
  });
});

describe('an orbit', () => {
  const p = scene([{ do: 'orbit', who: 'a', to: 'b', at: 1 }], [{ id: 'a', is: 'three', spot: 'right' }, { id: 'b', is: 'one', spot: 'middle', size: 'big' }]);

  it('goes round and round, behind the other and then in front of it, inside the picture', () => {
    const seen = { behind: false, front: false, left: false, right: false };
    for (let t = 2; t < 14; t += 0.1) {
      const got = at(p, t), small = got.of(THREE), big = got.of(ONE);
      assert.ok(small.box.left >= 0 && small.box.right <= 320 && small.box.top >= 0 && small.box.bottom <= 180, `${t}`);
      const across = small.box.right > big.box.left && small.box.left < big.box.right;
      if (across && small.last < big.first) seen.behind = true;
      if (across && small.first > big.last) seen.front = true;
      if (small.box.right < big.box.left) seen.left = true;
      if (small.box.left > big.box.right) seen.right = true;
    }
    assert.deepEqual(seen, { behind: true, front: true, left: true, right: true });
  });

  it('takes its label with it once it has been read, rather than leave it in the empty sky', () => {
    const named = scene([{ do: 'orbit', who: 'a', to: 'b', at: 1 }], [{ id: 'a', is: 'three', spot: 'right', up: true, label: 'Moon' }, { id: 'b', is: 'one', spot: 'middle', label: 'Earth' }]), up = (t, still) => at(named, t, still).words;
    for (const t of [1.2, 1.8]) assert.deepEqual(up(t).sort(), ['Earth', 'Moon'], `both are named at ${t}`);
    for (const t of [2.2, 4, 9]) assert.deepEqual(up(t), ['Earth'], `only what stays is named at ${t}`);
    assert.deepEqual(up(4, true).sort(), ['Earth', 'Moon'], 'and both where the picture is held still');
  });

  it('follows what it goes round, where that goes round something else, and two that go round each other are drawn all the same', () => {
    const things = [{ id: 'sun', is: 'one', spot: 'middle' }, { id: 'earth', is: 'two', spot: 'far-right' }, { id: 'moon', is: 'three', spot: 'right', up: true }];
    const nested = scene([{ do: 'orbit', who: 'earth', to: 'sun', at: 0.5 }, { do: 'orbit', who: 'moon', to: 'earth', at: 0.5 }], things);
    for (let t = 2; t < 12; t += 0.5) { const got = at(nested, t); assert.ok(Math.abs(middle(got.of(THREE)) - middle(got.of(TWO))) < 60, `the moon keeps by the Earth at ${t}`); }
    const each = scene([{ do: 'orbit', who: 'earth', to: 'sun', at: 0.5 }, { do: 'orbit', who: 'sun', to: 'earth', at: 0.5 }], things.slice(0, 2));
    for (const t of [0, 1, 3, 9]) assert.ok(at(each, t).of(ONE).n > 0);
    assert.match(problems([{ do: 'orbit', who: 'a', to: 'a' }])[0], /not round itself/);
    assert.match(problems([{ do: 'fight', who: 'a', to: 'a' }])[0], /not a thing and itself/);
  });
});

describe('the five of them', () => {
  const FIVE = { fight: { who: 'a', to: 'b' }, change: { who: 'a', what: 'other' }, eat: { who: 'a', what: 'b' }, pour: { from: 'a', to: 'b' }, orbit: { who: 'a', to: 'b' } };

  it('are drawn inside the picture at every moment, with a picture of every size the bank has', () => {
    const sizes = new Map();
    for (const { name } of bank.things()) { const p = bank.find(name); if (p?.rows && !isPlaceDrawing(p)) sizes.set(`${p.rows[0].length} by ${p.rows.length}`, p); }
    assert.ok(sizes.size > 100, `${sizes.size} sizes`);
    const all = [...sizes.values()];
    all.forEach((picture, i) => {
      const other = all[(i * 7 + 3) % all.length], pictures = { a: { rows: picture.rows.map((r) => r.replace(/[^.]/g, 'z')), colours: { z: ONE } }, b: { rows: other.rows.map((r) => r.replace(/[^.]/g, 'z')), colours: { z: TWO } }, other };
      const [one, two] = [['far-left', 'middle'], ['left', 'far-right'], ['right', 'far-left']][i % 3];
      for (const [move, more] of Object.entries(FIVE)) {
        const p = { type: 'stage', place: 'outside', things: [{ id: 'a', is: 'a', spot: one, up: i % 4 === 1 }, { id: 'b', is: 'b', spot: two, up: i % 5 === 2 }], moves: [{ do: move, ...more, at: 0.4 }] };
        for (const [t, still] of [[0.6, false], [1.1, false], [1.6, false], [2.9, false], [9, true]]) {
          const g = fakeContext();
          drawPicture(p, t, Object.assign(createKit(g), { still }), pictures);
          assert.equal(g.depth, 0);
          const mine = g.rects.filter((r) => r.c === ONE);
          // what goes round a thing at the picture's very edge may go a little out of it, but never half
          if (move === 'orbit' && mine.length) { const mid = (Math.min(...mine.map((r) => r.x)) + Math.max(...mine.map((r) => r.x + r.w))) / 2; assert.ok(mid >= 0 && mid <= 320, `orbit with one ${picture.rows[0].length} by ${picture.rows.length} at ${t}: ${mid}`); }
          for (const r of g.rects) if (r.c === TWO || (r.c === ONE && move !== 'orbit')) assert.ok(r.x >= -3 && r.x + r.w <= 323 && r.y + r.h <= 183 && Number.isFinite(r.y), `${move} with one ${picture.rows[0].length} by ${picture.rows.length} at ${t}: ${JSON.stringify(r)}`);
        }
      }
    });
  });

  it('are each held at a moment that shows it, for somebody who asks for less motion, whenever the scene is drawn', () => {
    const p = (move) => scene([{ do: move, ...FIVE[move], ...(move === 'change' ? { what: 'three' } : {}), at: 1 }], [{ id: 'a', is: 'one', spot: 'left' }, { id: 'b', is: 'cup', spot: 'right' }]);
    for (const t of [4, 5.3, 9]) {
      const [fight, eat, pour] = ['fight', 'eat', 'pour'].map((move) => at(p(move), t, true));
      assert.ok(fight.rects.some((r) => r.c === '#ffcc4d'), `the clash at ${t}`);
      assert.ok(eat.of(TWO).n > 0 && eat.of(TWO).n < 900, `part eaten at ${t}`);
      assert.ok(pour.rects.some((r) => r.c === LIQUIDS.water.colours[0]), `still running at ${t}`);
      assert.deepEqual(at(p('orbit'), t, true).of(ONE).box, at(p('orbit'), 6, true).of(ONE).box, 'and an orbit does not move');
    }
  });

  it('are held at it still where somebody goes, or cheers, once it is over, unless their place is taken', () => {
    const things = [{ id: 'a', is: 'one', spot: 'left' }, { id: 'b', is: 'two', spot: 'middle' }], ends = [{ do: 'leave', who: 'b', at: 4 }, { do: 'cheer', who: 'a', at: 4 }];
    const fought = scene([{ do: 'fight', who: 'a', to: 'b', at: 1 }, ...ends], things);
    assert.ok(at(fought, 7, true).rects.some((r) => r.c === '#ffcc4d') && at(fought, 7, true).of(TWO).n > 0, 'the clash, and both of them');
    assert.equal(at(fought, 7).of(TWO).n, 0, 'though the loser has gone as it plays');
    const round = scene([{ do: 'orbit', who: 'a', to: 'b', at: 1 }, { do: 'launch', who: 'a', at: 5 }], things);
    assert.ok(at(round, 9, true).of(ONE).n > 0 && at(round, 9).of(ONE).n === 0);
    const taken = scene([{ do: 'fight', who: 'a', to: 'b', at: 1 }, { do: 'leave', who: 'b', at: 4 }, { do: 'arrive', who: 'c', at: 5 }], [...things, { id: 'c', is: 'three', spot: 'middle' }]);
    assert.ok(at(taken, 9, true).of(TWO).n === 0 && at(taken, 9, true).of(THREE).n > 0, 'never one on top of another');
  });

  it('are told to whoever writes a reel, and in the schema', () => {
    const move = reelSchema().$defs.picture.oneOf.find((picture) => picture.title === 'stage').properties.moves.items.properties;
    for (const name of Object.keys(FIVE)) assert.ok(MOVES[name].says && move.do.enum.includes(name), name);
    assert.ok(move.wears.enum.includes('superhero') && move.label);
  });
});

describe('a picture held still (25 Dec 2026)', () => {
  // two scenes in three send something, and with less motion asked for, or on the picture before Play, none of it was there
  const sends = (more = {}) => ({ do: 'send', what: 'three', from: 'a', to: 'b', at: 0.8, ...more });

  it('has in it what is sent, half way between the two', () => {
    const p = scene([sends()]), sent = at(p, 8, true).of(THREE);
    assert.ok(sent.n > 0);
    assert.ok(middle(sent) > SPOTS.left + 10 && middle(sent) < SPOTS.right - 10);
    assert.equal(at(p, 0.5, true).of(THREE).n, 0, 'not before it is sent');
    assert.equal(at(p, 8).of(THREE).n, 0, 'and as it moves, it has gone by then');
  });

  it('has the last of what goes there and back, and what is stopped on its own side of what stops it', () => {
    const both = scene([sends(), { do: 'send', what: 'cup', from: 'b', to: 'a', at: 3 }], [{ id: 'a', is: 'one', spot: 'left' }, { id: 'b', is: 'one', spot: 'right' }]);
    assert.deepEqual([at(both, 8, true).of(THREE).n, at(both, 8, true).of(TWO).n > 0], [0, true]);
    const stopped = at(scene([{ do: 'block', from: 'a', to: 'b', at: 0.5 }, sends({ again: true })]), 8, true).of(THREE);
    assert.ok(stopped.box.right <= (SPOTS.left + SPOTS.right) / 2 + 2);
  });

  it('has what lifts off on its way, all of it in the picture, unless somebody else has its place', () => {
    for (const spot of ['left', 'middle', 'far-right']) {
      const { box } = at(scene([{ do: 'launch', who: 'a', at: 0.8 }], [{ id: 'a', is: 'one', spot }]), 8, true).of(ONE);
      assert.ok(box && box.left >= 0 && box.right <= 320 && box.top >= 0, spot);
    }
    const taken = scene([{ do: 'launch', who: 'a', at: 0.8 }, { do: 'walk', who: 'b', to: 'left', at: 3 }]);
    assert.equal(at(taken, 8, true).of(ONE).n, 0);
  });

  it('has nothing going on round a thing that has gone, moving or held still', () => {
    const things = [{ id: 'a', is: 'one', spot: 'left' }, { id: 'b', is: 'two', spot: 'right' }], gone = { do: 'leave', who: 'a', at: 3 };
    for (const move of [{ do: 'burn', on: 'a' }, { do: 'glow', on: 'a' }, { do: 'rise', on: 'a' }, { do: 'wave', from: 'a', to: 'b' }, { do: 'flow', from: 'a', to: 'b' }]) for (const still of [false, true]) {
      assert.deepEqual(at(scene([{ ...move, at: 0.8 }, gone], things), 8, still).rects, at(scene([gone], things), 8, still).rects, `${move.do}, ${still}`);
    }
  });
});

describe('the service, with them', () => {
  const filled = (things, moves) => fill(reel({ type: 'stage', place: 'outside', things, moves }), bank);

  it('hands over the pictures they name, and none for water, for food that stands on the stage or for a person', () => {
    const { raw, missing } = filled(
      [{ id: 'c', is: 'cow', spot: 'left' }, { id: 'g', is: 'Grass', spot: 'middle' }, { id: 't', is: 'watering can', spot: 'far-right' }],
      [{ do: 'pour', from: 't', to: 'g', what: 'Lukewarm water' }, { do: 'eat', who: 'c', what: 'Grass' }, { do: 'change', who: 'c', what: 'butterflies' }, { do: 'change', who: 'c', what: 'judge', label: 'Judge' }]);
    const moves = raw.scenes[0].picture.moves;
    assert.deepEqual([moves[0].what, moves[1].what, moves[2].what], ['water', 'g', 'butterfly'], 'the grass there is, by its id');
    assert.deepEqual([moves[3].what, moves[3].wears, moves[3].label], ['person', 'judge', 'Judge'], 'a judge is somebody');
    assert.deepEqual(missing, []);
    assert.ok(reelFromData(raw));
  });

  it('labels a card for what a thing turns into, and dresses somebody who only changes their clothes', () => {
    const { raw, missing } = filled([{ id: 'a', is: 'kettle', spot: 'left' }, { id: 'b', is: 'man', spot: 'right' }], [{ do: 'change', who: 'a', what: 'flux gizmo' }, { do: 'change', who: 'b', wears: 'superhero' }]);
    const [card, hero] = raw.scenes[0].picture.moves;
    assert.deepEqual([missing, card.label], [['flux-gizmo'], 'Flux gizmo']);
    assert.deepEqual([hero.what, hero.wears], ['man', 'superhero']);
    assert.ok(reelFromData(raw));
  });

  it('times them in the order they depend on: nothing happens to food once it is eaten, and one change follows another', () => {
    const things = [{ id: 'a', is: 'woman', spot: 'left' }, { id: 'b', is: 'cake', spot: 'right' }], say = 'It glows, she eats the cake, and then it grows old.';
    const times = (moves) => paceStage(scene(moves, things), say, 6).moves.map((m) => m.at);
    const [glows, eats] = times([{ do: 'glow', on: 'b', cue: 'grows old' }, { do: 'eat', who: 'a', what: 'b', cue: 'It glows' }]);
    assert.ok(eats >= glows + 0.2, `${[glows, eats]}`);
    const [first, second] = times([{ do: 'change', who: 'a', what: 'older-woman', cue: 'grows old' }, { do: 'change', who: 'a', what: 'star', cue: 'It glows' }]);
    assert.ok(second >= first + 0.2, `${[first, second]}`);
  });
});
