// What is on a stage is drawn as close as all that happens in the scene lets it be (src/camera.js, and shotOf in src/stage.js):
// nothing that stands there, speaks, has a name or is counted ever leaves the picture, and nothing jumps about.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CLOSER, framed, GLIDES, ROOM, towards, WHOLE } from '../src/camera.js';
import { reelFromData } from '../src/format.js';
import { createKit, H, W } from '../src/kit.js';
import { drawStage, GROUND, SPOTS } from '../src/stage.js';
import { fakeContext, topOf } from './fake-canvas.js';

/** A context that knows where on the picture what it is given ends up, whatever it was moved and scaled by: { rects, texts }, each { x0, y0, x1, y1, k }. */
function tracked(scale = 1) {
  const g = Object.assign(fakeContext(), { boxes: [], names: [] }), was = [];
  let m = { a: scale, e: 0, f: 0 };
  const box = (x, y, w, h, more) => ({ x0: (m.e + x * m.a) / scale, y0: (m.f + y * m.a) / scale, x1: (m.e + (x + w) * m.a) / scale, y1: (m.f + (y + h) * m.a) / scale, k: m.a / scale, ...more });
  return Object.assign(g, {
    save() { was.push(m); }, restore() { m = was.pop(); },
    translate(x, y) { m = { ...m, e: m.e + x * m.a, f: m.f + y * m.a }; }, scale(k) { m = { ...m, a: m.a * k }; },
    getTransform: () => ({ a: m.a, b: 0, c: 0, d: m.a, e: m.e, f: m.f }),
    fillRect(x, y, w, h) { g.boxes.push(box(x, y, w, h, { c: g.fillStyle, spreads: g.spreads === true })); },
    fillText(str, x, y) { const w = g.measureText(str).width; g.names.push(box(g.textAlign === 'center' ? x - w / 2 : x, topOf(g, y), w, parseFloat(g.font), { str })); }
  });
}
const people = [{ id: 'mum', is: 'woman', spot: 'left', label: 'Mum' }, { id: 'bus', is: 'bus', spot: 'right', label: 'The bus' }];
const stage = (things, moves = [{ do: 'mark', on: things[0].id, with: 'tick', at: 1 }], place = 'street') => ({ type: 'stage', place, things, moves });
const reel = (pictures, transition) => reelFromData({ format: 'pixelreel/1', title: 'A reel', ...(transition ? { transition } : {}), scenes: pictures.map((picture, i) => ({ title: `S${i}`, say: 'Mum waits here for the bus to come, and then she gets on it.', caption: 'Mum waits.', picture })) });
const drawn = (scene, t, { still = false, scale } = {}) => { const g = tracked(scale); scene.draw(t, Object.assign(createKit(g, {}), { still, around(draw) { g.spreads = true; draw(); g.spreads = false; } })); return g; };
/** How many times as big the names in a scene are drawn. */
const closeness = (g) => g.names[0].k;

describe('how close a scene is seen', () => {
  const box = (x0, y0, x1, y1) => ({ x0, y0, x1, y1 }), at = (near, all = near, ground = GROUND) => framed({ near, all, ground });
  const seen = ({ k, x, y }, b) => box(b.x0 * k + x, b.y0 * k + y, b.x1 * k + x, b.y1 * k + y);

  it('is as close as what is in it lets it be, by steps of a whole half pixel, with its feet on the ground and room round it', () => {
    const small = at(box(150, 110, 170, 163)), wide = at(box(20, 100, 300, 163));
    assert.equal(small.k, CLOSER[0], 'twice as big, and no more');
    assert.equal(wide, WHOLE, 'one right across the picture is as it was');
    for (const near of [box(150, 110, 170, 163), box(30, 90, 190, 163), box(200, 70, 290, 175), box(60, 100, 250, 163)]) {
      const shot = at(near), b = seen(shot, near);
      assert.ok(Number.isInteger(Math.round(shot.k * 6 * 1000) / 1000) && shot.k > 1, `${shot.k}`);
      assert.equal(Math.round(GROUND * shot.k + shot.y + shot.lift), GROUND, 'its feet on the floor of its place');
      assert.ok(b.x0 >= ROOM.side && b.x1 <= W - ROOM.side && b.y0 >= ROOM.over && b.y1 <= H - ROOM.under, JSON.stringify(b));
    }
  });

  it('leaves room for what spreads out, and for what is up in the air by itself', () => {
    const near = box(150, 110, 170, 163), rings = box(80, 60, 240, 163), shot = at(near, rings), b = seen(shot, rings);
    assert.ok(shot.k < CLOSER[0] && b.x0 >= ROOM.spread && b.x1 <= W - ROOM.spread && b.y0 >= ROOM.spread, JSON.stringify(b));
    const up = box(140, 40, 180, 95), air = seen(at(up, up, null), up);
    assert.ok(air.y0 >= ROOM.over && air.y1 <= H - ROOM.under && at(up, up, null).k === CLOSER[0]);
  });

  it('keeps names out of the corner where the player has its key to fill the screen', () => {
    const near = box(40, 90, 262, 163), shot = framed({ near, all: near, low: 262, ground: GROUND });
    assert.ok(shot.k > 1 && 262 * shot.k + shot.x <= W - 30 && 40 * shot.k + shot.x >= ROOM.side, JSON.stringify(shot));
    const g = drawn(reel([stage([{ id: 'a', is: 'woman', spot: 'middle', label: 'You' }, { id: 'b', is: 'woman', spot: 'right', label: 'Cardiology' }])]).scenes[0], 5), last = g.names.at(-1);
    assert.ok(last.k > 1 && last.x1 <= W - 30, `${last.str} ends at ${last.x1}`);
  });

  it('is as the scene before it was, where that is near enough, and what is seen from both is seen all the way from one to the other', () => {
    const one = at(box(60, 90, 230, 163)), next = { near: box(70, 95, 225, 163), all: box(70, 95, 225, 163), ground: GROUND };
    assert.equal(framed(next, one), one);
    const small = { near: box(150, 110, 170, 163), all: box(150, 110, 170, 163), ground: GROUND };
    assert.deepEqual([framed(small).k, framed(small, WHOLE).k, framed(small, framed(small, WHOLE)).k], [2, 1.5, 2], 'and nobody doubles in size from one to the next');
    const far = at(box(200, 80, 290, 163)), both = box(210, 100, 280, 160);
    for (const t of [0, 0.1, 0.35, 0.6, GLIDES]) { const b = seen(towards(WHOLE, far, t), both); assert.ok(b.x0 >= 0 && b.x1 <= W && b.y0 >= 0 && b.y1 <= H, `${t}`); }
    assert.deepEqual([towards(WHOLE, far, 0), towards(WHOLE, far, GLIDES)], [WHOLE, far]);
  });
});

describe('a stage in a reel', () => {
  it('fills its picture with what is on it, which was a third of it, and leaves its place whole and where it is', () => {
    const scene = reel([stage(people)]).scenes[0], close = drawn(scene, 5);
    assert.ok(closeness(close) >= 1.5, `${closeness(close)} times as big`);
    const place = (g) => g.boxes.filter((b) => b.k === 1).map((b) => [b.x0, b.x1]), whole = tracked();
    drawStage(5, createKit(whole, {}), stage(people));
    const [now, was] = [place(close), whole.boxes.map((b) => [b.x0, b.x1])];
    assert.deepEqual(now, was.slice(0, now.length), 'the street behind it, at its own size');
    assert.equal(closeness(whole), 1, 'and one that is not in a reel is as it is drawn');
  });

  it('never lets anything on it out of the picture, whatever happens to it and whoever is there', () => {
    const [a, b] = people.map((th) => th.id), ways = [
      [{ do: 'say', who: a, text: 'Here it comes', at: 1 }], [{ do: 'send', what: 'letter', from: a, to: b, at: 1 }], [{ do: 'count', on: a, to: 250000, at: 1 }],
      [{ do: 'glow', on: b, at: 1 }, { do: 'pulse', on: a, at: 2 }], [{ do: 'grow', who: a, at: 1 }, { do: 'cheer', who: a, at: 2 }], [{ do: 'rise', on: b, at: 1 }], [{ do: 'burst', on: b, at: 1 }],
      [{ do: 'meter', on: a, to: 0.8, at: 1 }, { do: 'mark', on: b, with: 'cross', at: 2 }], [{ do: 'walk', who: a, to: 'far-left', at: 1 }], [{ do: 'wave', from: a, to: b, at: 1 }, { do: 'shake', who: b, at: 2 }]
    ];
    let looked = 0;
    for (const moves of ways) for (const things of [people, people.map((th, i) => ({ ...th, spot: Object.keys(SPOTS)[i * 2] }))]) {
      const scene = reel([stage(things, moves)]).scenes[0];
      for (let t = 2.2; t < 7; t += 0.15) {   // once they have come down into it
        const g = drawn(scene, t), close = g.boxes.filter((one) => one.k > 1), what = `${moves.map((m) => m.do)} at ${t.toFixed(2)}`;
        looked += close.length;
        for (const one of g.names) assert.ok(one.x0 >= 0 && one.x1 <= W && one.y0 >= 0 && one.y1 <= H, `${what}: "${one.str}" ${JSON.stringify(one)}`);
        // light may go over the edge, as a glow's does where its thing stands beside it
        for (const one of close) assert.ok(one.spreads || (one.x0 >= 0 && one.x1 <= W && one.y0 >= 0 && one.y1 <= H), `${what}: ${JSON.stringify(one)}`);
      }
    }
    assert.ok(looked > 10000, `${looked} boxes looked at`);
  });

  it('goes slowly from one scene to the next in the same place where it is cut to, and does not move again; held still it never does', () => {
    const near = stage(people), alone = stage([people[0]]), scenes = reel([near, alone, near]).scenes;
    const [was, from, on, there, later] = [drawn(scenes[0], 6), ...[0, 0.3, GLIDES, 6].map((t) => drawn(scenes[1], t))].map((g) => { const mum = g.names.find((one) => one.str === 'Mum'); return { k: mum.k, x: (mum.x0 + mum.x1) / 2 }; });
    assert.ok(there.k >= was.k && there.x > was.x + 40, `the one left there comes closer, to the middle: ${JSON.stringify([was, there])}`);
    assert.ok(Math.abs(from.k - was.k) < 0.01 && Math.abs(from.x - was.x) < 1.5, `it starts as it was: ${JSON.stringify([was, from])}`);
    assert.ok(on.x > from.x + 10 && on.x < there.x - 10, `half way: ${JSON.stringify(on)}`);
    assert.deepEqual(later, there);
    assert.equal(closeness(drawn(scenes[1], 0, { still: true })), there.k);
    const faded = reel([near, alone], 'fade').scenes[1];
    assert.equal(closeness(drawn(faded, 0)), there.k, 'gone to through the dark, it is there at once');
  });

  it('is how it is at once, where something new would be over an edge on the way there', () => {
    const three = [{ id: 'mum', is: 'woman', spot: 'left', label: 'Mum' }, { id: 'boy', is: 'man', spot: 'middle', label: 'Child' }, { id: 'phone', is: 'phone', spot: 'right', label: 'Phone' }];
    const cut = reel([stage(three), stage([...three, { id: 'cal', is: 'calendar', spot: 'far-right' }])]).scenes, there = closeness(drawn(cut[1], 6));
    assert.ok(closeness(drawn(cut[0], 6)) > there, 'the one before it is closer');
    for (let t = 0; t < GLIDES + 0.2; t += 0.05) {
      const g = drawn(cut[1], t);
      assert.equal(closeness(g), there, `at ${t.toFixed(2)}`);
      for (const one of g.boxes) assert.ok(one.k === 1 || one.y1 <= 0 || (one.x0 >= 0 && one.x1 <= W), JSON.stringify(one));
    }
  });

  it('puts every edge on a whole pixel of the canvas, so nothing has a seam in it', () => {
    for (const scale of [2, 3, 4]) {
      const g = drawn(reel([stage(people)]).scenes[0], 5, { scale });
      const off = g.boxes.flatMap((one) => [one.x0, one.x1, one.y0, one.y1].map((v) => v * scale)).filter((v) => Math.abs(v - Math.round(v)) > 0.001);
      assert.deepEqual(off, [], `${scale} canvas pixels to one of the picture's`);
    }
  });
});
