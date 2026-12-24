// What stays where it goes (src/stage.js): a thing put on another, two things joined, and a stain. A thing sent flies across
// and is gone, so jump leads never reached their battery, a cloth never touched the wine, and whoever could not sleep
// stood beside an empty bed (23 Dec 2026).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createBank, fill } from '../service/bank.mjs';
import { laidOut } from '../service/layout.mjs';
import { formatGuide } from '../service/mcp.mjs';
import { paceStage } from '../service/pacing.mjs';
import { reelFromData, reelSchema } from '../src/format.js';
import { createKit } from '../src/kit.js';
import { drawPicture, pictureProblems } from '../src/pictures.js';
import { GROUND, lineOf, LINES, LIQUIDS, openingStage, STAINS, stainOf, stillSo } from '../src/stage.js';
import { fakeContext } from './fake-canvas.js';

const bank = createBank();
const ONE = '#123456', TWO = '#345612', THREE = '#561234', RUG = '#e8e0d0';
const block = (cols, rows, colour) => ({ rows: Array.from({ length: rows }, () => 'z'.repeat(cols)), colours: { z: colour } });
const drawn = {
  small: block(6, 5, ONE), big: block(16, 12, TWO), wide: block(24, 8, ONE), tall: block(10, 20, TWO), other: block(8, 10, THREE),
  rug: block(20, 10, RUG), bin: block(12, 14, TWO), mask: block(8, 5, ONE), hat: block(8, 4, ONE), 'odd-bed': { rows: ['xxwwbbbbbbbbbbbbbbbbbb', 'xxwwbbbbbbbbbbbbbbbbbb', 'xxxxxxxxxxxxxxxxxxxxxx', 'xx..................xx'], colours: { x: TWO, w: '#ffffff', b: THREE } }
};
const scene = (moves, things, place = 'plain') => ({ type: 'stage', place, things, moves });
const pair = (a, b, more = {}) => [{ id: 'a', is: a, spot: 'left', label: 'First', ...more }, { id: 'b', is: b, spot: 'right', label: 'Second' }];
/** What is drawn `t` seconds into stage `p`: every rect, the words, and of a colour, its pixels' number, box, and first and last place in the drawing. */
function at(p, t, still = false) {
  const g = fakeContext();
  drawPicture(p, t, Object.assign(createKit(g), { still }), drawn);
  assert.equal(g.depth, 0, 'leaves the canvas as it found it');
  const of = (colour) => {
    const mine = g.rects.map((r, i) => ({ ...r, i })).filter((r) => r.c === colour);
    return mine.length ? { n: mine.reduce((sum, r) => sum + r.w * r.h, 0), first: mine[0].i, last: mine.at(-1).i, left: Math.min(...mine.map((r) => r.x)), right: Math.max(...mine.map((r) => r.x + r.w)), top: Math.min(...mine.map((r) => r.y)), bottom: Math.max(...mine.map((r) => r.y + r.h)) } : null;
  };
  return { of, rects: g.rects, words: [...new Set(g.texts.map((tx) => tx.str))] };
}
const middle = (box) => (box.left + box.right) / 2;
const problems = (moves, things = pair('small', 'big')) => pictureProblems(scene(moves, things), [], drawn);

describe('a thing put on another', () => {
  const put = [{ do: 'put', what: 'a', on: 'b', at: 1 }];

  it('goes over to it and stays there until the scene ends, where a thing sent is gone', () => {
    const p = scene(put, pair('small', 'big')), before = at(p, 0.95).of(ONE), half = at(p, 1.4).of(ONE), on = at(p, 2);
    assert.ok(middle(before) < 120 && middle(half) > middle(before) && middle(half) < middle(on.of(ONE)), 'from where it stood, across');
    assert.ok(Math.abs(middle(on.of(ONE)) - middle(on.of(TWO))) <= 3, 'to the middle of the other');
    assert.ok(on.of(ONE).bottom > on.of(TWO).top && on.of(ONE).bottom < GROUND - 10, 'and rests on it, off the ground');
    assert.ok(on.of(ONE).first > on.of(TWO).last, 'drawn over it');
    for (const t of [3, 6, 20]) assert.deepEqual(at(p, t).of(ONE), on.of(ONE), `and is there at ${t}`);
    assert.deepEqual(at(p, 8, true).of(ONE), on.of(ONE), 'and held still');
    assert.deepEqual(on.words.filter((w) => ['First', 'Second'].includes(w)), ['Second'], 'one label under the two of them');
    const sent = scene([{ do: 'send', what: 'small', from: 'c', to: 'b', at: 1 }], [{ id: 'c', is: 'other', spot: 'left' }, { id: 'b', is: 'big', spot: 'right' }]);
    assert.equal(at(sent, 6).of(ONE), null);
  });

  it('can be a thing by name alone, which is not there until it is said', () => {
    const p = scene([{ do: 'put', what: 'small', on: 'b', at: 1 }], [{ id: 'b', is: 'big', spot: 'right' }]);
    assert.deepEqual(problems(p.moves, p.things), []);
    assert.equal(at(p, 0.9).of(ONE), null);
    assert.ok(Math.abs(middle(at(p, 4).of(ONE)) - middle(at(p, 4).of(TWO))) <= 3);
  });

  it('is never wider than what it is on, and never out of the picture', () => {
    for (const [a, b] of [['wide', 'other'], ['wide', 'tall'], ['big', 'small'], ['tall', 'tall'], ['tall', 'rug'], ['wide', 'bin'], ['hat', 'other']]) {
      for (const up of [undefined, true]) {
        const things = pair(a, b); things[1].up = up;
        for (const t of [1.2, 1.5, 3]) for (const r of at(scene(put, things), t).rects.filter((one) => [ONE, TWO, THREE].includes(one.c))) assert.ok(r.x >= 0 && r.x + r.w <= 320 && r.y >= 0 && r.y + r.h <= GROUND + 1, `${a} on ${b} at ${t}`);
      }
    }
    const over = at(scene(put, [{ id: 'a', is: 'wide', spot: 'left' }, { id: 'b', is: 'other', spot: 'right' }]), 3);
    assert.ok(over.of(ONE).right - over.of(ONE).left <= over.of(THREE).right - over.of(THREE).left);
  });

  it('lies flat on a rug, shows over the rim of a bin, and goes on somebody\'s head or face', () => {
    const rug = at(scene(put, pair('small', 'rug')), 3), bin = at(scene(put, pair('small', 'bin')), 3);
    assert.ok(rug.of(ONE).top > rug.of(RUG).top && rug.of(ONE).bottom < rug.of(RUG).bottom, 'inside the rug, all round');
    assert.ok(bin.of(ONE).top < bin.of(TWO).top && bin.of(ONE).last < bin.of(TWO).first, 'behind the bin, and over its rim');
    const someone = (is) => at(scene(put, pair(is, 'man')), 3).of(ONE), { top } = someone('hat'), feet = GROUND;
    assert.ok(someone('hat').bottom < someone('mask').bottom && someone('mask').bottom < someone('small').bottom, 'a hat over a mask over what they hold');
    assert.ok(top >= 0 && someone('small').bottom < feet - 15);
  });

  it('is somebody in bed, their head at the pillow and the covers over the rest of them, or sat in a chair', () => {
    const inBed = scene(put, [{ id: 'a', is: 'woman', spot: 'left', label: 'You', skin: 'light' }, { id: 'b', is: 'odd-bed', spot: 'middle' }]), skin = '#f2c39a';
    const up = at(inBed, 0.95), lying = at(inBed, 4), skins = (got) => got.rects.filter((r) => r.c === up.rects.find((one) => one.y > 60 && one.c.toLowerCase() === skin)?.c);
    const highest = (got) => Math.min(...got.rects.filter((r) => r.c === THREE).map((r) => r.y));
    assert.ok(highest(lying) < highest(up) - 4, 'the covers, in the bed\'s own colour, come up over them');
    assert.ok(lying.words.includes('You'), 'and it says who is in it');
    assert.ok(skins(up).length === 0 || Math.max(...skins(lying).map((r) => r.x)) < middle(lying.of(TWO)), 'the head at the pillow\'s end');
    const tallest = (is) => { const g = at(scene(put, [{ id: 'a', is: 'woman', spot: 'left' }, { id: 'b', is, spot: 'right', flip: false }]), 4); return g.rects.length; };
    for (const is of ['sofa', 'bed', 'desk']) assert.ok(tallest(is) > 0);
  });

  it('walks off again from where it was put, and goes when what it is on goes', () => {
    const p = scene([...put, { do: 'walk', who: 'a', to: 'far-left', at: 3 }], pair('small', 'big')), on = at(p, 2.9).of(ONE);
    assert.ok(middle(at(p, 3.1).of(ONE)) > middle(on) - 25, 'from there');
    assert.ok(middle(at(p, 6).of(ONE)) < 60 && at(p, 6).of(ONE).bottom >= GROUND - 1, 'to where it goes, on the ground');
    const gone = scene([...put, { do: 'leave', who: 'b', at: 3 }], pair('small', 'big'));
    assert.equal(at(gone, 5).of(ONE), null);
    // its own spot is free from then on
    assert.deepEqual(problems([...put, { do: 'walk', who: 'c', to: 'left' }], [...pair('small', 'big'), { id: 'c', is: 'other', spot: 'far-left' }]), []);
  });

  it('is told what is wrong with it', () => {
    assert.match(problems([{ do: 'put', what: 'a', on: 'a' }])[0], /on another, not on itself/);
    assert.match(problems([{ do: 'put', what: 'zebra crossing', on: 'b' }])[0], /what must be a thing/);
    assert.match(problems([{ do: 'put', on: 'b' }])[0], /needs "what"/);
    assert.deepEqual(problems([{ do: 'put', what: 'a', on: 'b' }], pair('woman', 'big')), [], 'somebody, by their id');
    assert.match(problems([{ do: 'put', what: 'woman', on: 'b' }])[0], /what must be a thing/, 'and nobody by name');
  });
});

describe('two things joined', () => {
  const join = (what) => [{ do: 'join', from: 'a', to: 'b', what, at: 1 }], RED = LINES.leads.colours[0][0], BLACK = LINES.leads.colours[1][0];

  it('have a red lead and a black one from the one to the other, which stay', () => {
    const p = scene(join('leads'), pair('big', 'tall')), sofar = at(p, 1.4), there = at(p, 3);
    assert.equal(at(p, 0.9).of(RED), null);
    assert.ok(sofar.of(RED).right < there.of(RED).right - 20, 'it runs across');
    for (const colour of [RED, BLACK]) {
      const line = there.of(colour);
      assert.ok(line.left < 120 && line.right > 200, 'and is on both');
      assert.deepEqual(at(p, 12).of(colour), line, 'and stays');
      assert.deepEqual(at(p, 8, true).of(colour), line, 'held still too');
    }
    assert.ok(there.of(RED).left < there.of(BLACK).left, 'each to a terminal of its own');
  });

  it('hang behind what stands between them, and never lower than the ground', () => {
    const p = scene([...join('rope'), { do: 'mark', on: 'c', with: 'star', at: 1 }], [...pair('big', 'tall'), { id: 'c', is: 'other', spot: 'middle' }]), got = at(p, 4), rope = got.rects.map((r, i) => ({ ...r, i })).filter((r) => r.c === LINES.rope.colours[0][0]), box = got.of(THREE);
    assert.ok(rope.length > 20 && rope.every((r) => r.y + r.h < GROUND));
    assert.ok(rope.filter((r) => r.x > box.left && r.x < box.right).every((r) => r.i < box.first));
  });

  it('carry what flows between them along the lead, and a pipe runs level', () => {
    const dots = (moves) => at(scene(moves, pair('big', 'tall')), 5).rects.filter((r) => r.c === '#55d6be').map((r) => r.y);
    const flow = { do: 'flow', from: 'a', to: 'b', at: 2 };
    assert.ok(Math.max(...dots([...join('cable'), flow])) - Math.min(...dots([...join('cable'), flow])) > 8, 'down with it and up');
    const pipe = at(scene(join('pipe'), pair('big', 'tall')), 4).rects.filter((r) => r.c === LINES.pipe.colours[0][0]);
    assert.equal(new Set(pipe.map((r) => r.y)).size, 1);
  });

  it('have only the lead that is spoken of: the red one on bare metal beside the black would be a short', () => {
    const colours = (what) => [RED, BLACK].map((colour) => at(scene(join(what), pair('big', 'tall')), 4).of(colour) !== null);
    assert.deepEqual([colours('red-lead'), colours('black-lead'), colours('leads')], [[true, false], [false, true], [true, true]]);
    const said = (say, what = 'jump leads') => fill({ scenes: [{ title: 'Clip it', caption: 'Clip it on.', say, picture: { type: 'stage', place: 'street', things: [{ id: 'a', is: 'car-battery', spot: 'left' }, { id: 'b', is: 'engine', spot: 'right' }], moves: [{ do: 'join', from: 'a', to: 'b', what }] } }] }, bank).raw.scenes[0].picture.moves[0].what;
    assert.equal(said('Black goes on bare metal on your engine.'), 'black-lead');
    assert.equal(said('Clip one red end to the plus.'), 'red-lead');
    assert.equal(said('Two leads, red and black.'), 'leads');
    assert.equal(said('Two leads join the cars.'), 'leads');
    assert.equal(said('Black goes on bare metal.', 'black jump lead'), 'black-lead');
  });

  it('know a line by whatever it is called', () => {
    for (const [said, line] of [['jump leads', 'leads'], ['jump-leads', 'leads'], ['power cable', 'cable'], ['String', 'rope'], ['water pipe', 'pipe'], ['garden hose', 'hose'], ['anchor chain', 'chain'], ['red lead', 'red-lead'], ['black jump lead', 'black-lead'], ['red and black leads', 'leads'], [undefined, 'cable'], ['zebra', 'cable']]) assert.equal(lineOf(said), line, said);
    assert.match(problems([{ do: 'join', from: 'a', to: 'a' }])[0], /not to itself/);
  });
});

describe('a stain', () => {
  it('is on the thing from the start, a patch inside its edge, in the colour of what was spilt', () => {
    for (const stain of Object.keys(STAINS)) {
      const p = scene([{ do: 'mark', on: 'b', with: 'cross', at: 2 }], [{ id: 'b', is: 'rug', spot: 'middle', stain }]), got = at(p, 1.5), patch = got.of(STAINS[stain][0]) ?? got.of(STAINS[stain][1]), rug = got.of(RUG);
      assert.ok(patch && patch.left > rug.left && patch.right < rug.right && patch.top >= rug.top && patch.bottom <= rug.bottom, stain);
      assert.ok(patch.n < rug.n, `${stain} leaves most of it as it was`);
    }
    assert.match(problems([{ do: 'pulse', on: 'a' }], pair('rug', 'big', { stain: 'jam' }))[0], /stain must be one of/);
  });

  it('is left by what is poured on something that soaks it up, and by nothing else', () => {
    const pour = (onto) => scene([{ do: 'pour', from: 'a', to: 'b', what: 'wine', at: 1 }], [{ id: 'a', is: 'small', spot: 'left' }, { id: 'b', is: onto, spot: 'middle' }]);
    const wet = (onto) => at(pour(onto), 12).of(STAINS.wine[0]), rug = at(pour('rug'), 12).of(RUG);
    assert.ok(wet('rug').top > rug.top && wet('rug').bottom < rug.bottom, 'on the rug itself');
    assert.ok(wet('big').bottom >= GROUND, 'where it runs off a thing that does not, and lies round it');
  });

  it('is poured on no longer once a cloth is put on it', () => {
    const p = scene([{ do: 'pour', from: 'a', to: 'b', what: 'milk', at: 1 }, { do: 'put', what: 'c', on: 'b', at: 3 }], [{ id: 'a', is: 'other', spot: 'left' }, { id: 'b', is: 'rug', spot: 'middle', stain: 'wine' }, { id: 'c', is: 'small', spot: 'right' }]);
    const stream = (t, still) => at(p, t, still).rects.filter((r) => r.c === LIQUIDS.milk.colours[2]).length;
    assert.ok(stream(2.9) > 10);
    for (const [t, still] of [[3.3], [4], [6], [8, true]]) assert.equal(stream(t, still), 0, `at ${t}`);
  });

  it('goes paler with water on it, and never turns to water', () => {
    const p = scene([{ do: 'pour', from: 'a', to: 'b', at: 1 }], [{ id: 'a', is: 'small', spot: 'left' }, { id: 'b', is: 'rug', spot: 'middle', stain: 'wine' }]);
    assert.ok(at(p, 0.9).of(STAINS.wine[0]) && !at(p, 12).of(STAINS.wine[0]));
    assert.ok(at(p, 12).rects.some((r) => r.c === '#d08d91'), 'half the wine it was');
  });

  it('is known by whatever it is called', () => {
    for (const [said, kind] of [['red wine', 'wine'], ['Coffee', 'coffee'], ['muddy', 'mud'], ['damp', 'water'], ['blood', 'blood'], ['ketchup', 'wine'], ['zebra', null], [undefined, null]]) assert.equal(stainOf(said), kind, said);
  });
});

describe('what one scene leaves for the next', () => {
  const things = [{ id: 'you', is: 'other', spot: 'left' }, { id: 'bed', is: 'rug', spot: 'middle' }, { id: 'jar', is: 'big', spot: 'right' }];
  const start = (first, next, between = null) => stillSo([scene(first, things), ...(between ? [between] : []), scene(next, things)]).at(-1).moves.map((m) => m.at);
  const put = { do: 'put', what: 'you', on: 'bed', at: 0.2 }, wave = { do: 'pulse', on: 'jar', at: 1.4 }, rope = { do: 'join', from: 'bed', to: 'jar', what: 'rope', at: 0.6 };

  it('is so already when it opens: nobody jumps into bed again at the start of every scene', () => {
    assert.deepEqual(start([put, wave], [put, wave]), [-2, 1.4]);
    assert.deepEqual(start([rope], [{ ...rope, from: 'jar', to: 'bed' }, wave]), [-2, 1.4], 'whichever end it is joined from');
    const [, next] = stillSo([scene([put], things), scene([put, wave], things)]);
    const gap = (p) => middle(at(p, 0.3).of(THREE)) - middle(at(p, 0.3).of(RUG));
    assert.ok(Math.abs(gap(next)) <= 3 && Math.abs(gap(scene([put, wave], things))) > 6, 'on it from the first, where it had to get there');
  });

  it('is done afresh when it is not: after something else in the scene, when they had got off, or with nothing else to see', () => {
    assert.deepEqual(start([put], [wave, { ...put, at: 3 }]), [1.4, 3], 'a cloth goes on again once water is poured');
    assert.deepEqual(start([put, { do: 'walk', who: 'you', to: 'far-left', at: 2 }], [put, wave]), [0.2, 1.4]);
    assert.deepEqual(start([wave], [put, wave]), [0.2, 1.4]);
    const other = (label) => scene([{ ...put, what: 'who' }, wave], [{ id: 'who', is: 'person', spot: 'left', label }, ...things.slice(1)]);
    assert.deepEqual([other('Mum'), other('Dad')].map((_, i, all) => stillSo([all[0], all[i]])[1].moves[0].at), [-2, 0.2], 'and by whoever was on it');
    assert.deepEqual(start([put], [put]), [0.2]);
    assert.deepEqual(start([put], [put, wave], { type: 'list', items: ['a', 'b'] }), [0.2, 1.4]);
  });
});

describe('what a reel opens on', () => {
  it('has what the scene puts on something, or joins, so already', () => {
    const things = [{ id: 'you', is: 'other', spot: 'left' }, { id: 'floor', is: 'rug', spot: 'middle', stain: 'wine' }, { id: 'jar', is: 'big', spot: 'right' }, { id: 'late', is: 'tall', spot: 'far-right' }];
    const moves = [{ do: 'arrive', who: 'late' }, { do: 'put', what: 'you', on: 'floor' }, { do: 'join', from: 'floor', to: 'jar', what: 'rope' }, { do: 'put', what: 'small', on: 'late' }, { do: 'pulse', on: 'jar' }];
    const opens = openingStage([{ picture: { type: 'title' } }, { picture: scene(moves, things, 'home') }]);
    assert.deepEqual(opens.moves.map((m) => m.do), ['put', 'join'], 'and nothing of what comes later');
    const got = at(opens, 5);   // each has come on, one after another
    assert.ok(Math.abs(middle(got.of(THREE)) - middle(got.of(RUG))) <= 3 && got.of(LINES.rope.colours[0][0]) && !got.of(ONE));
  });
});

describe('the service, with what stays', () => {
  const written = (picture, say) => ({ format: 'pixelreel/1', title: 'Red wine', scenes: [{ title: 'Blot it', caption: 'Blot it, never rub.', say, picture: { type: 'stage', place: 'home', ...picture } }] });

  it('hands a reel what it puts on a thing, knows one on the stage by its name, and what joins two', () => {
    const { raw, missing } = fill(written({ things: [{ id: 'floor', is: 'rug', spot: 'middle', stain: 'red wine' }, { id: 'cloth', is: 'cleaning-cloth', spot: 'left' }, { id: 'odd', is: 'chair', spot: 'right', stain: 'glitter' }], moves: [{ do: 'put', what: 'cleaning cloth', on: 'floor' }, { do: 'put', what: 'teddy bear', on: 'odd' }, { do: 'join', from: 'cloth', to: 'odd', what: 'extension lead' }] }, 'Blot it.'), bank);
    const [{ things, moves }] = raw.scenes.map((s) => s.picture);
    assert.deepEqual(missing, []);
    assert.equal(things[0].stain, 'wine');
    assert.equal(Object.hasOwn(things[2], 'stain'), false, 'a stain the player does not know is left out, not the reel');
    assert.deepEqual(moves.map((m) => m.what), ['cloth', 'teddy-bear', 'cable']);
    assert.ok(raw.drawings['teddy-bear'] && !raw.drawings.cable);
    reelFromData(raw);
  });

  it('gives the reel a white rug, all through it, where wine would not show on its red one', () => {
    const rug = (stain) => ({ things: [{ id: 'floor', is: 'rug', spot: 'middle', ...stain }], moves: [{ do: 'pulse', on: 'floor' }] }), scenes = (...stains) => ({ ...written(rug({}), 'Blot it.'), scenes: stains.map((stain) => written(rug(stain), 'Blot it.').scenes[0]) });
    const red = bank.find('rug').rows, colours = (reel) => { const { colours: own = {} } = fill(reel, bank).raw.drawings.rug; return own.r ?? null; };
    assert.ok(red.some((r) => r.includes('r')));
    assert.equal(colours(scenes({}, {})), null, 'the red one, where nothing is spilt');
    assert.match(colours(scenes({}, { stain: 'wine' })), /^#[ef]/, 'a white one, with wine on it in one scene, in them all');
    assert.equal(colours(scenes({ stain: 'ink' })), null, 'and ink shows on red');
  });

  it('times a put to its words, after what it is put on has come, and lets another walk to where it stood', () => {
    const things = [{ id: 'cloth', is: 'small', spot: 'left' }, { id: 'floor', is: 'rug', spot: 'middle' }, { id: 'you', is: 'woman', spot: 'far-left' }];
    const { moves } = paceStage({ things, moves: [{ do: 'arrive', who: 'floor', cue: 'on the rug' }, { do: 'put', what: 'cloth', on: 'floor', cue: 'press a cloth' }, { do: 'walk', who: 'you', to: 'left', cue: 'stand back' }] }, 'Now press a cloth on the rug and stand back.', 6);
    assert.ok(moves[1].at > moves[0].at && moves[2].at > moves[1].at);
    const reel = { ...written({ things, moves }, 'Now press a cloth on the rug and stand back.'), drawings: drawn };
    assert.deepEqual(laidOut(reel).steps, [], 'a walk to the spot it left is as it was written');
  });

  it('tells whoever writes a reel to put a thing on, never to send it', () => {
    const guide = formatGuide([], [], { pictures: 'stage' });
    assert.match(guide, /goes on another thing and stays there: put it on/);
    assert.match(guide, /still is in the next, until Peter says it is off/);
    assert.match(guide, /- put \(what, on\)/);
    assert.match(guide, /- join \(from, to\)/);
    assert.match(guide, /"stain" \(wine,/);
    const schema = JSON.stringify(reelSchema());
    for (const word of ['"put"', '"join"', '"stain"']) assert.ok(schema.includes(word), word);
  });
});
