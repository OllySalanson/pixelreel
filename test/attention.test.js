// One thing at a time (src/stage.js): whoever stood there a moment ago does not drop in again, what is new lands one thing
// after another, a move that goes on rests once something else happens, and what is not being spoken of steps back.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { reelFromData } from '../src/format.js';
import { createKit, H } from '../src/kit.js';
import { drawPicture, pictureProblems } from '../src/pictures.js';
import { seenFor, withNames } from '../src/said.js';
import { arrivals, carriedOn, GROUND } from '../src/stage.js';
import { fakeContext } from './fake-canvas.js';

const ONE = '#123456', TWO = '#c05612', THREE = '#56c234';
const block = (colour) => ({ rows: Array.from({ length: 12 }, () => 'z'.repeat(10)), colours: { z: colour } });
const drawn = { one: block(ONE), two: block(TWO), three: block(THREE), wheel: { rows: Array.from({ length: 12 }, (_, i) => (i < 6 ? 'zzzzzzzzzzzz' : 'yyyyyyyyyyyy')), colours: { z: ONE, y: THREE } } };
const THINGS = [{ id: 'a', is: 'one', spot: 'left', label: 'First' }, { id: 'b', is: 'two', spot: 'middle', label: 'Second' }, { id: 'c', is: 'three', spot: 'right', label: 'Third' }];
const scene = (moves, things = THINGS, place = 'plain') => ({ type: 'stage', place, things, moves });
/** Stage `p` at `t` seconds: its rects, its words, and the box of what is painted in a colour. */
function at(p, t, still = false) {
  assert.deepEqual(pictureProblems(Object.fromEntries(Object.entries(p).filter(([key]) => !['stands', 'arrives', 'named', 'was'].includes(key))), [], drawn), []);
  const g = fakeContext();
  drawPicture(p, t, Object.assign(createKit(g), { still }), drawn);
  const of = (colour) => {
    const mine = g.rects.filter((r) => r.c === colour);
    return mine.length ? { top: Math.min(...mine.map((r) => r.y)), bottom: Math.max(...mine.map((r) => r.y + r.h)) } : null;
  };
  return { of, all: JSON.stringify([g.rects, g.texts]), words: g.texts.map((tx) => tx.str) };
}
const landed = (box) => box !== null && box.bottom >= GROUND - 1;
const MARK = { do: 'mark', on: 'b', with: 'tick' };

describe('who stood there a moment ago', () => {
  const next = (first, second, ...places) => arrivals([scene(first, THINGS, places[0]), scene(second, THINGS, places[1])])[1];

  it('is there from the first in the next scene, and does not drop in again', () => {
    const p = next([{ ...MARK, at: 1 }], [{ ...MARK, at: 1 }]), got = at(p, 0);
    for (const colour of [ONE, TWO, THREE]) assert.ok(landed(got.of(colour)), colour);
    const elsewhere = at(next([{ ...MARK, at: 1 }], [{ ...MARK, at: 1 }], 'plain', 'home'), 0);
    for (const colour of [ONE, TWO, THREE]) assert.ok(!landed(elsewhere.of(colour)), `${colour} comes on in another place`);
  });

  it('is not when they left, turned into something else, or stand somewhere else now, and is where they walked to', () => {
    for (const gone of [{ do: 'leave', who: 'a', at: 2 }, { do: 'change', who: 'a', what: 'three', at: 2 }, { do: 'walk', who: 'a', to: 'far-left', at: 2 }]) {
      const got = at(next([gone], [{ ...MARK, at: 1 }]), 0);
      assert.ok(!landed(got.of(ONE)) && landed(got.of(TWO)), gone.do);
    }
    const [, there] = arrivals([scene([{ do: 'walk', who: 'a', to: 'far-left', at: 2 }]), scene([{ ...MARK, at: 1 }], [{ ...THINGS[0], spot: 'far-left' }, ...THINGS.slice(1)])]);
    assert.ok(landed(at(there, 0).of(ONE)));
  });
});

describe('what the title is drawn over', () => {
  it('is how the scene after it opens: nobody in bed there gets up to go to bed again', () => {
    const things = [{ id: 'you', is: 'person', spot: 'left', label: 'You' }, { id: 'bed', is: 'bed', spot: 'middle' }, { id: 'clock', is: 'clock', spot: 'right' }];
    const night = { type: 'stage', place: 'bedroom', things, moves: [{ do: 'put', what: 'you', on: 'bed', at: 0.5 }, { do: 'mark', on: 'clock', with: 'star', at: 3 }] };
    const scenes = [{ type: 'title', text: 'NIGHT' }, night].map((picture, i) => ({ title: `S${i}`, say: 'You sleep.', caption: 'Sleep.', picture }));
    const { draw } = reelFromData({ format: 'pixelreel/1', title: 'Night', scenes }).scenes[1];
    // all but the foot of the floor, which goes on down as the picture comes closer than the title's was
    const seen = [0, 0.6, 1, 2.5].map((t) => { const g = fakeContext(); draw(t, createKit(g)); return JSON.stringify(g.rects.filter((r) => r.y + r.h < H)); });
    assert.equal(new Set(seen).size, 1, 'nothing moves until something new is said');
  });
});

describe('what is new to a stage', () => {
  it('lands one thing after another, and in time for the first move it is in', () => {
    const down = (p, t) => [ONE, TWO, THREE].filter((colour) => landed(at(p, t).of(colour))).length;
    const seen = Array.from({ length: 30 }, (_, i) => down(scene([{ ...MARK, at: 4 }]), i / 20));
    for (const n of [0, 1, 2, 3]) assert.ok(seen.includes(n), `${n} of them, for a moment: ${seen.join(' ')}`);
    assert.ok(landed(at(scene([{ do: 'mark', on: 'c', with: 'tick', at: 0.6 }]), 0.6).of(THREE)), 'the third is there when it is marked');
  });
});

describe('a move that goes on', () => {
  const MOVES = {
    pulse: { on: 'a' }, glow: { on: 'a' }, rise: { on: 'a' }, spin: { who: 'a' }, beat: { who: 'a' }, cheer: { who: 'a' }, wave: { from: 'a', to: 'c' }, flow: { from: 'a', to: 'c' },
    send: { what: 'three', from: 'a', to: 'c', again: true }, shake: { who: 'a', again: true }, burst: { on: 'a', what: 'three', again: true },
  };
  const things = [{ ...THINGS[0], is: 'wheel' }, ...THINGS.slice(1)];
  const moving = (p, still) => new Set([9, 9.17, 9.4, 9.71, 10.2].map((t) => at(p, t, still).all)).size > 1;
  for (const [name, what] of Object.entries(MOVES)) {
    it(`rests once something else happens, and goes on when nothing does: ${name}`, () => {
      const move = { do: name, ...what, at: 1 };
      assert.ok(moving(scene([move], things)), 'the last thing said goes on');
      assert.ok(!moving(scene([move, { ...MARK, at: 3 }], things)), 'nothing moves but what is spoken of');
    });
  }

  it('is seen for a moment first, however soon the next one is, and a wheel comes to rest the right way up', () => {
    const soon = scene([{ do: 'pulse', on: 'a', at: 1 }, { ...MARK, at: 1.2 }], things);
    assert.notEqual(at(soon, 1.6).all, at(soon, 1.9).all);
    const spun = at(scene([{ do: 'spin', who: 'a', at: 1 }, { ...MARK, at: 3 }], things), 9), never = at(scene([{ ...MARK, at: 3 }], things), 9);
    assert.deepEqual([spun.of(ONE), spun.of(THREE)], [never.of(ONE), never.of(THREE)]);
  });
});

describe('what is not being spoken of', () => {
  const p = scene([{ ...MARK, at: 2 }]);
  const whole = (got) => [ONE, TWO, THREE].map((colour) => (got.of(colour) ? 1 : 0)).join('');

  it('steps back while something else is, still there and still named, and then comes forward again', () => {
    assert.equal(whole(at(p, 1.9)), '111', 'all of them, before anything is said of one');
    assert.equal(whole(at(p, 3)), '010');
    assert.deepEqual(new Set(at(p, 3).words), new Set(['First', 'Second', 'Third']));
    assert.equal(whole(at(p, 8)), '111');
    // so slowly that it is no new thing to look at: no colour goes far in a tenth of a second
    const reds = (t) => { const g = fakeContext(); drawPicture(p, t, createKit(g), drawn); return g.rects.map((r) => (/^#[0-9a-f]{6}$/i.test(r.c) ? parseInt(r.c.slice(1, 3), 16) : 0)); };
    for (let t = 5; t < 8; t += 0.1) { const next = reds(t + 0.1); assert.ok(reds(t).every((red, i) => Math.abs(red - next[i]) <= 12), `at ${t.toFixed(1)}`); }
  });

  it('is only ever quieter, never gone or seen through: as much is painted, in colours between its own and the place\'s', () => {
    const count = (t) => { const g = fakeContext(); drawPicture(p, t, createKit(g), drawn); return { n: g.rects.length, alpha: g.globalAlpha }; };
    const before = count(8), after = count(4);
    assert.deepEqual(after, before);
  });

  it('is nobody when a move is about both, or about nobody, or when every picture is held still', () => {
    assert.equal(whole(at(scene([{ do: 'send', what: 'one', from: 'a', to: 'c', at: 2 }]), 3.2)), '101');
    assert.equal(whole(at(scene([{ ...MARK, at: 2 }, { do: 'mark', on: 'a', with: 'cross', at: 2.6 }]), 3.6)), '110', 'and two said in one breath are spoken of together');
    assert.equal(whole(at(scene([{ do: 'fall', what: 'rain', at: 2 }]), 3)), '111');
    assert.equal(whole(at(p, 3, true)), '111');
  });

  it('is not what is on it, or what it is on', () => {
    const put = { do: 'put', what: 'a', on: 'c', at: 0.5 };
    assert.equal(whole(at(scene([put, { do: 'mark', on: 'c', with: 'tick', at: 3 }]), 4)), '101');
  });

  it('is not what the voice names: that comes forward as its name is said, and nothing else does', () => {
    const say = 'Now look at the second one here, which is quite near to the first and never touches it.', moves = [{ ...MARK, cue: 'second one', at: 1 }];
    const heard = withNames(scene(moves), say), first = heard.named.find((n) => n.id === 'a').at;
    assert.ok(first > 2.4 && first < 4.5, `the first is named two thirds of the way through: ${first}`);
    assert.equal(whole(at(heard, first - 0.1)), '010');
    assert.equal(whole(at(heard, first + 0.5)), '110');
    assert.equal(whole(at(heard, first + 1)), '110');
    assert.equal(whole(at(scene(moves), first + 0.5)), '010', 'and only for being named');
    assert.equal(whole(at(heard, first + 0.5, true)), '111', 'and every picture held still has all of them');
    // read twice as slowly, by when its moves come, it is named twice as late
    const slow = withNames(scene([{ ...moves[0], at: 2.13 }]), say).named.find((n) => n.id === 'a').at;
    assert.ok(Math.abs((slow + 0.13) / (first + 0.13) - 2) < 0.01, `${slow} against ${first}`);
  });

  it('is not what was named a moment before the move, which stays where it is', () => {
    const p = { ...scene([{ ...MARK, at: 2 }]), named: [{ id: 'a', at: 1.4 }] };
    for (const t of [1.9, 2, 2.2, 2.5, 4]) assert.equal(whole(at(p, t))[0], '1', `at ${t}`);
    assert.equal(whole(at(p, 4)), '110');
    assert.equal(whole(at({ ...p, named: [{ id: 'a', at: 0.5 }] }, 3)), '010', 'long before is not a moment before');
  });

  it('is named by its label, by what it is or by what it turns into, and not by a word that two of them share', () => {
    const named = (things, say, moves = []) => (withNames({ type: 'stage', place: 'plain', things, moves }, say).named ?? []).map((n) => n.id).join(' ');
    const panes = [{ id: 'o', is: 'window', label: 'Outer pane' }, { id: 'i', is: 'window', label: 'Inner pane' }];
    assert.equal(named(panes, 'Each window has a pane outside. The inner pane is thin, and the outer one strong.'), 'i o');
    assert.equal(named([{ id: 'l', is: 'street-lamp' }, { id: 'h', is: 'house' }], 'Houses go by, and lamps.'), 'h l');
    assert.equal(named([{ id: 'f', is: 'firefly' }, { id: 'b', is: 'bus' }], 'Take care of fireflies in a busy place.'), 'f', 'one or many, and no other word like it');
    assert.equal(named([{ id: 'p', is: 'person', label: 'Baker' }], 'A person buys bread from the baker.'), 'p', 'somebody by their label alone');
    assert.equal(named([{ id: 'c', is: 'caterpillar' }], 'It wakes as a butterfly.', [{ do: 'change', who: 'c', what: 'butterfly', at: 1 }]), 'c');
    assert.equal(named(THINGS, ''), '');
  });

  it('is so in a whole reel: a scene knows what is said while it is seen', () => {
    const stage = { ...scene([{ ...MARK, at: 1, cue: 'second one' }]), place: 'plain' }, say = 'Now look at the second one here, which is quite near to the first and never touches it.';
    const reel = reelFromData({ format: 'pixelreel/1', title: 'Three', drawings: drawn, scenes: [{ title: 'Three', caption: 'Three.', say, picture: stage }] }), g = fakeContext();
    reel.scenes[0].draw(4.9, createKit(g), reel.scenes[0]);
    assert.ok(g.rects.some((r) => r.c === ONE), 'the first has come forward');
    assert.ok(!g.rects.some((r) => r.c === THREE), 'and the third has not');
  });
});

describe('one scene giving way to the next', () => {
  const first = scene([{ ...MARK, at: 2 }]), pair = (moves, ends = 5) => carriedOn(arrivals([first, scene(moves)]), [ends, 5], drawn)[1];
  const reds = (p, t) => { const g = fakeContext(); drawPicture(p, t, createKit(g), drawn); return g.rects.map((r) => (/^#[0-9a-f]{6}$/i.test(r.c) ? parseInt(r.c.slice(1, 3), 16) : 0)); };
  const whole = (p, t) => [ONE, TWO, THREE].map((colour) => (at(p, t).of(colour) ? 1 : 0)).join('');

  it('leaves what had stepped back as it was, and lets it come forward slowly', () => {
    const next = pair([{ ...MARK, at: 4.5 }]);
    assert.deepEqual(next.was, { a: 1, c: 1 });
    assert.equal(whole(first, 5), '010');
    assert.equal(whole(next, 0), '010', 'as the first scene closed');
    assert.equal(whole(next, 3), '111');
    for (let t = 0; t < 3; t += 0.1) { const now = reds(next, t), then = reds(next, t + 0.1); assert.ok(now.every((red, i) => Math.abs(red - then[i]) <= 12), `at ${t.toFixed(1)}`); }
  });

  it('is brought forward at once by a move about it, or by its name, and never flashes before a move about something else', () => {
    assert.equal(whole(pair([{ do: 'mark', on: 'a', with: 'tick', at: 0.5 }]), 1)[0], '1');
    assert.equal(whole({ ...pair([{ ...MARK, at: 4.5 }]), named: [{ id: 'c', at: 0.2 }] }, 0.7), '011');
    const other = pair([{ ...MARK, at: 1 }]);
    for (let t = 0; t < 3; t += 0.1) assert.equal(whole(other, t), '010', `at ${t.toFixed(1)}`);
  });

  it('has nothing to carry where all had come forward, in another place, or with nobody there', () => {
    assert.equal(pair([MARK], 9).was, undefined);
    assert.equal(carriedOn(arrivals([first, scene([MARK], THINGS, 'street')]), [5, 5], drawn)[1].was, undefined);
    assert.equal(carriedOn(arrivals([first, scene([MARK], [THINGS[1]])]), [5, 5], drawn)[1].was, undefined);
    assert.deepEqual(carriedOn([undefined, first], [4, 5], drawn), [undefined, first]);
  });

  it('is so in a whole reel, by about how long each scene is seen: its line, and the pause after it', () => {
    const say = 'Look at the other one.', reel = (n) => reelFromData({ format: 'pixelreel/1', title: 'Three', drawings: drawn, scenes: Array.from({ length: n }, () => ({ title: 'Three', caption: 'Three.', say, picture: first })) }), g = fakeContext();
    const two = reel(2);
    two.scenes[1].draw(0, createKit(g), two.scenes[1]);
    assert.ok(!g.rects.some((r) => r.c === THREE), 'the third is still quiet');
    assert.equal(seenFor(undefined, 'Short.'), 5.2, 'no scene is seen for less');
    assert.ok(Math.abs(seenFor(undefined, 'x'.repeat(100)) - 7.82) < 0.01);
    assert.ok(Math.abs(seenFor(scene([{ ...MARK, at: 5, cue: 'half' }]), 'x'.repeat(49) + ' half ' + 'x'.repeat(45)) - 11.8) < 0.4, 'and as slowly as its moves come');
  });
});
