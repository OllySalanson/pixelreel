import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { fakeContext } from './fake-canvas.js';
import { fakePicture, fakeRecord, fakeVideo } from './ready-fakes.js';
import { Reels } from '../service/reels.mjs';
import { DiskStore } from '../service/store.mjs';
import { BOW_LASTS, castOf, paintBow, reelieHome, STAGE } from '../site/js/bow.js';
import { REELIE_W, SKY_ROOM } from '../site/js/making.js';
import { filmOf, paintWindUp, WINDUP_S, windUpThen } from '../site/js/windup.js';
import { createKit } from '../src/kit.js';

const cast = castOf({ scenes: [{ title: 'A', caption: 'A.', picture: { type: 'stage', place: 'outside', things: [{ id: 'h', is: 'house', spot: 'left' }] } }] });
const wound = (t, more = {}) => {
  const g = fakeContext(), pictures = [];
  paintWindUp(createKit(g), { t, n: 6, home: reelieHome(cast, 'Heat rises.'), picture: (i, x, y, w, h) => pictures.push({ i, x, y, w, h }), ...more });
  return { g, pictures, words: g.texts.map(({ str }) => str) };
};
const every = (step, more) => Array.from({ length: Math.ceil(WINDUP_S / step) }, (_, k) => wound(k * step, more));

describe('the story wound back on to its reel', () => {
  it('begins with its last picture beside him, and the ones before it behind that', () => {
    const { pictures } = wound(0), [last, before] = pictures;
    assert.deepEqual(pictures.map(({ i }) => i), [5, 4, 3].slice(0, pictures.length));
    assert.ok(last.x >= reelieHome(cast, 'Heat rises.').x + REELIE_W && before.x > last.x + last.w);
  });

  it('runs back past every picture, the last first, and then its white end says whose it is, long enough to read', () => {
    const all = every(0.05, { home: { x: 12, foot: STAGE + 2 } });   // the pretend letters are wider than ours
    assert.deepEqual([...new Set(all.flatMap(({ pictures }) => pictures.map(({ i }) => i)))], [5, 4, 3, 2, 1, 0]);
    assert.ok(all.filter(({ words }) => words.includes('a pixel reel')).length >= 14);
    const last = wound(WINDUP_S - 1e-6, { home: { x: 12, foot: STAGE + 2 } });
    assert.equal(last.pictures.length, 0);
    assert.ok(last.g.rects.every(({ x, w }) => x + w <= 12 + REELIE_W), 'and it is all wound on by the end');
  });

  it('is never over the answer, and stands on the stage', () => {
    for (const { g, pictures } of every(0.05)) {
      for (const { y, h } of pictures) assert.ok(y >= SKY_ROOM[1] + SKY_ROOM[3] && y + h <= STAGE);
      for (const { y, h } of g.rects) assert.ok(y >= SKY_ROOM[1] + SKY_ROOM[3] && y + h <= STAGE + 4, `${y} to ${y + h}`);
    }
  });

  it('never has more than a few pictures to draw at once, however long the reel', () => {
    for (const { pictures } of every(0.05, { n: 12 })) assert.ok(pictures.length <= 5);
  });

  it('writes a title on one line or two, as large as goes in whole, and nothing of one that does not', () => {
    const sizes = [24, 20, 18, 16, 14], said = (words) => wound(1.8, { home: { x: 133, foot: 74 }, words, sizes }).g.texts;
    assert.deepEqual(said('Tea').map(({ str }) => str), ['Tea']);
    const two = said('Your pension letter in words');
    assert.equal(two.map(({ str }) => str).join(' '), 'Your pension letter in words');
    assert.equal(two.length, 2);
    assert.deepEqual(said('Everything anybody ever wanted to know about the insides of a combination boiler'), []);
  });

  it('leaves Reelie where he stands for the bow, and only the others come on', () => {
    for (const words of ['Heat rises.', '']) {
      const home = reelieHome(cast, words), drawn = (how) => { const g = fakeContext(); paintBow(createKit(g), { t: 0, cast, words, ...how }); return g; };
      const moved = drawn({ here: true }).transforms.find(([what]) => what === 'translate');
      assert.deepEqual([moved[1], moved[2]], [home.x, home.foot - 2], 'there already, on the stage');
      assert.ok(home.x >= 0 && home.x + REELIE_W <= 320);
      assert.ok(drawn({}).transforms.find(([what]) => what === 'translate')[1] >= 320, 'where nothing was wound up he comes on with the rest');
      const nobody = drawn({ empty: true });
      assert.equal(nobody.transforms.length, 0, 'and while it is, nobody is on');
      assert.deepEqual(nobody.texts.map(({ str }) => str).join(' ').includes('Heat rises.'), Boolean(words), 'but the answer is up');
    }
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
  const end = (winds, language) => {
    const drawn = [], g = fakeContext(), scene = { draw() {} };
    const bow = { get lasts() { return BOW_LASTS; }, room: 0.28, draw: (t, px, still, how) => drawn.push({ t, still, ...how }) };
    globalThis.document = { createElement: () => ({ getContext: () => Object.assign(fakeContext(), { setTransform() {} }) }) };
    const last = windUpThen(bow, { player: { g, canvas: { width: 960 } }, show: { reel: { scenes: [scene, scene] }, durations: [3000, 3000] }, home: { x: 12, foot: STAGE + 2 }, winds, language });
    return { last, drawn, px: createKit(g), g };
  };
  after(() => { delete globalThis.document; });

  it('has its answer up as it is wound, and the bow is taken straight after', () => {
    const { last, drawn, px } = end(() => true);
    last.draw(0, px, false);
    assert.deepEqual(drawn, [{ t: 0, still: false, empty: true, here: true }]);
    assert.equal(last.lasts, WINDUP_S + BOW_LASTS);
    last.draw(WINDUP_S + 1, px, false);
    assert.ok(Math.abs(drawn[1].t - 1) < 1e-9 && drawn[1].here && !drawn[1].empty);
    assert.equal(last.room, 0.28);
  });
  it('has no stray English on the end of one in another language', () => {
    for (const [language, says] of [[undefined, 'a pixel reel'], ['english', 'a pixel reel'], ['welsh', 'Pixel Reel']]) {
      const { last, px, g } = end(() => true, language);
      last.draw(0, px, false);
      last.draw(1.5, px, false);
      assert.ok(g.texts.some(({ str }) => str === says), `${language}: ${says}`);
    }
  });
  it('is the bow alone where it is no moment to play, and for whoever has pictures held still', () => {
    for (const [winds, still] of [[() => false, false], [() => true, true]]) {
      const { last, drawn, px } = end(winds);
      last.draw(0, px, still);
      assert.deepEqual(drawn, [{ t: 0, still, empty: false, here: false }]);
      assert.equal(last.lasts, BOW_LASTS);
    }
  });
  it('gives way at once to somebody pressed, or to a page that has begun to say who to ring', () => {
    let may = true;
    const { last, drawn, px } = end(() => may);
    last.draw(0, px, false);
    may = false;
    last.draw(1, px, false);
    assert.deepEqual(drawn[1], { t: 1, still: false, empty: false, here: true }, 'everybody is on as soon as they would have been');
    may = true;
    last.draw(1.1, px, false);
    assert.equal(drawn[2].t, 1.1, 'and it does not begin again');
    assert.equal(last.lasts, BOW_LASTS);
  });
});

describe('at the end of its video', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-wound-'));
  after(() => rmSync(tmp, { recursive: true, force: true }));
  const reel = { format: 'pixelreel/1', title: 'Tea', scenes: [{ title: 'Tea', caption: 'Boil it.', say: 'Boil it.', picture: { type: 'big', text: 'TEA' } }] };
  /** What the video of a reel is told to end as, where the service says so (`playful`) or says nothing. */
  async function told(name, playful, { of = reel, ...options } = {}) {
    const how = [], reels = new Reels({ store: new DiskStore(join(tmp, name)), record: fakeRecord, picture: fakePicture, video: async (dir, out, _part, said) => { how.push(said); await fakeVideo(dir, out); }, ...(playful ? { playful } : {}), ...options });
    const { id } = await reels.create(of);
    await reels.idle();
    return { id, how };
  }
  it('is wound up only where the service says the reel may be played with, as on its page', async () => {
    assert.deepEqual((await told('nobody-says')).how.map((said) => 'wound' in said), [false]);
    let asked = null;
    const { id, how } = await told('ours', async (_reels, one, status) => { asked = [one, status.title]; return true; });
    assert.deepEqual([how.map(({ wound: is }) => is), asked], [[true], [id, 'Tea']]);
    assert.deepEqual((await told('theirs', async () => false)).how.map((said) => 'wound' in said), [false]);
  });
  it('is still, and never wound up, on one about somebody\'s own trouble, whatever else is said of it', async () => {
    const { how } = await told('child', async () => true, { momentOf: async () => 'child' });
    assert.deepEqual(how.map(({ still, wound: is }) => [still, is]), [[true, undefined]]);
  });
  it('is still on one the plain rules hear somebody\'s own trouble in, though Claude has said nothing of it', async () => {
    const said = 'Your husband hits you. It is not your fault. Ring 999 if he hits you now.', words = { ...reel, title: 'If he hits you', scenes: [{ ...reel.scenes[0], caption: said, say: said }] };
    const { how } = await told('unasked', async () => true, { of: words });
    assert.deepEqual(how.map(({ still, wound: is }) => [still, is]), [[true, undefined]]);
  });
});
