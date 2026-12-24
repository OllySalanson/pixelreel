import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fakeContext } from './fake-canvas.js';
import { BOW_LASTS, castOf, paintBow, reelieHome, STAGE } from '../site/js/bow.js';
import { REELIE_W } from '../site/js/making.js';
import { filmOf, paintWindUp, WINDUP_S, windUpThen } from '../site/js/windup.js';
import { createKit } from '../src/kit.js';

const wound = (t, more = {}) => {
  const g = fakeContext(), pictures = [];
  paintWindUp(createKit(g), { t, n: 6, title: 'Why honey lasts', picture: (i, x, y, w, h) => pictures.push({ i, x, y, w, h }), ...more });
  return { g, pictures, words: g.texts.map(({ str }) => str) };
};
const every = (step, more) => Array.from({ length: Math.ceil(WINDUP_S / step) }, (_, k) => wound(k * step, more));

describe('the story wound back on to its reel', () => {
  it('begins as the last picture, filling the whole of this one', () => {
    const { g, pictures } = wound(0), [last] = pictures, scale = g.transforms.find(([what]) => what === 'scale')[1], [, dx, dy] = g.transforms.find(([what]) => what === 'translate');
    assert.equal(last.i, 5);
    assert.ok(Math.abs(last.w * scale - 320) < 0.01 && Math.abs(last.h * scale - 180) < 0.01, 'as big as it was');
    assert.ok(Math.abs(last.x * scale + dx) < 0.01 && Math.abs(last.y * scale + dy) < 0.01, 'and where it was');
  });

  it('runs back past every picture, the last first, and then its white end says whose it is and what', () => {
    const all = every(0.05), came = [...new Set(all.flatMap(({ pictures }) => pictures.map(({ i }) => i)))];
    assert.deepEqual(came, [5, 4, 3, 2, 1, 0]);
    const named = all.filter(({ words }) => words.includes('PIXEL REEL') && words.includes('Why honey lasts'));
    assert.ok(named.length >= 16, `long enough to read: ${named.length * 0.05} seconds`);
    assert.ok(all.every(({ g, words }) => !words.length || g.texts.every(({ x }) => Number.isFinite(x))));
    assert.deepEqual(all.at(-1).words, [], 'and it is all wound on by the end');
    assert.equal(all.at(-1).pictures.length, 0);
  });

  it('never has more than a few pictures to draw at once, however long the reel', () => {
    for (const { pictures } of every(0.05, { n: 12 })) assert.ok(pictures.length <= 4);
  });

  it('leaves out a title there is no room for, never our name', () => {
    const long = 'Everything anybody ever wanted to know about the insides of a combination boiler', all = every(0.1, { title: long });
    assert.ok(all.some(({ words }) => words.includes('PIXEL REEL')) && !all.some(({ words }) => words.includes(long)));
  });

  it('leaves Reelie where he stands for the bow, and only the others come on', () => {
    const cast = castOf({ scenes: [{ title: 'A', caption: 'A.', picture: { type: 'stage', place: 'outside', things: [{ id: 'h', is: 'house', spot: 'left' }] } }] });
    for (const words of ['Heat rises.', '']) {
      const home = reelieHome(cast, words), drawn = (how) => { const g = fakeContext(); paintBow(createKit(g), { t: 0, cast, words, ...how }); return g; };
      const moved = drawn({ here: true }).transforms.find(([what]) => what === 'translate');
      assert.deepEqual([moved[1], moved[2]], [home.x, home.foot - 2], 'there already, on the stage');
      assert.ok(home.x >= 0 && home.x + REELIE_W <= 320);
      assert.ok(drawn({}).transforms.find(([what]) => what === 'translate')[1] >= 320, 'where nothing was wound up he comes on with the rest');
    }
    assert.equal(reelieHome(cast, 'Heat rises.').foot, STAGE + 2);
  });

  it('draws each picture the once, as its scene ended, the last as sharp as what it is drawn on', () => {
    const made = [], drew = [], g = fakeContext(), scene = (i) => ({ draw: (t, px) => drew.push([i, t, px.still]) });
    const blank = (w, h) => { const to = fakeContext(); to.setTransform = () => {}; made.push([w, h]); return { getContext: () => to }; };
    const picture = filmOf(g, { reel: { scenes: [scene(0), scene(1)] }, durations: [3000, 4500], blank, sharp: () => 5 });
    for (let k = 0; k < 3; k++) { picture(1, 0, 0, 104, 58); picture(0, 110, 0, 104, 58); }
    assert.deepEqual(drew, [[1, 4.5, false], [0, 3, true]]);
    assert.deepEqual(made, [[1600, 900], [640, 360]]);
    assert.equal(g.imageSmoothingEnabled, false, 'as the kit has it for everything else');
  });
});

describe('at the end of its page', () => {
  const end = (winds) => {
    const drawn = [], g = fakeContext(), scene = { draw() {} };
    const bow = { get lasts() { return BOW_LASTS; }, room: 0.28, draw: (t, px, still, here) => drawn.push({ t, still, here }) };
    globalThis.document = { createElement: () => ({ getContext: () => Object.assign(fakeContext(), { setTransform() {} }) }) };
    const after = windUpThen(bow, { player: { g, canvas: { width: 960 } }, show: { reel: { scenes: [scene, scene] }, durations: [3000, 3000] }, title: 'Tea', home: { x: 40, foot: STAGE + 2 }, winds });
    return { after, drawn, px: createKit(g), g };
  };
  it('is wound up and then the bow is taken, as long after', () => {
    const { after, drawn, px } = end(() => true);
    after.draw(0, px, false);
    assert.equal(drawn.length, 0);
    assert.equal(after.lasts, WINDUP_S + BOW_LASTS);
    after.draw(WINDUP_S + 1, px, false);
    assert.ok(Math.abs(drawn[0].t - 1) < 1e-9 && drawn[0].here);
    assert.equal(after.room, 0.28);
  });
  it('is the bow alone where it is no moment to play, and for whoever has pictures held still', () => {
    const sad = end(() => false);
    sad.after.draw(0, sad.px, false);
    assert.deepEqual(sad.drawn, [{ t: 0, still: false, here: false }]);
    assert.equal(sad.after.lasts, BOW_LASTS);
    const calm = end(() => true);
    calm.after.draw(0, calm.px, true);
    assert.deepEqual(calm.drawn, [{ t: 0, still: true, here: false }]);
  });
  it('gives way at once to somebody pressed, or to a page that has begun to say who to ring', () => {
    let may = true;
    const { after, drawn, px } = end(() => may);
    after.draw(0, px, false);
    may = false;
    after.draw(1, px, false);
    assert.equal(drawn.length, 1);
  });
});
