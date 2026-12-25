import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { lastFrames, paintLastStrip, paintNextFrame, RUNS_ON_S } from '../site/js/laststrip.js';
import { createKit, H, W } from '../src/kit.js';
import { fakeContext } from './fake-canvas.js';
import { watching } from './watched.js';

const ended = (t, more = {}) => {
  const g = fakeContext(), pictures = [];
  paintLastStrip(createKit(g), { t, n: 6, words: 'Air bounces blue light the most.', picture: (i, x, y, w, h) => pictures.push({ i, x, y, w, h }), ...more });
  return { pictures, words: [...new Set(g.texts.map(({ str }) => str))].join(' ') };
};

// a typed question's reel ended on a black screen with two buttons (25 Dec 2026)
describe('the end of a reel nobody comes back on for: its own pictures, on their film (laststrip.js)', () => {
  it('begins as the last picture was, whole, so that nothing jumps as it ends', () => {
    const { pictures, words } = ended(0);
    assert.deepEqual(pictures, [{ i: 5, x: 0, y: 0, w: W, h: H }]);
    assert.equal(words, '', 'nor are there any words across it');
  });

  it('comes to rest with a frame for every scene, in order, and what it said over them', () => {
    const { pictures, words } = ended(2), row = [...pictures].sort((a, b) => a.i - b.i);
    assert.deepEqual(row.map(({ i }) => i), [0, 1, 2, 3, 4, 5]);
    assert.deepEqual(row.map(({ x, y, w, h }) => [x, y, w, h]), lastFrames(6));
    assert.equal(words, 'Air bounces blue light the most.');
    assert.deepEqual(ended(0, { still: true }), ended(2), 'at once, where nothing is to move');
  });

  it('keeps its frames in the picture, clear of the words over them and the buttons under them, however many scenes there are', () => {
    for (const n of [1, 2, 4, 6, 8, 12, 16]) {
      const frames = lastFrames(n);
      assert.ok(frames.every(([x, y, w, h]) => x >= 4 && x + w <= W - 4 && y - 7 >= 72 && y + h + 7 <= 128 && Math.abs(w * 9 / 16 - h) <= 0.5), `${n}`);
      assert.ok(frames.every(([x], i) => !i || x > frames[i - 1][0] + frames[i - 1][2]), `${n}: apart`);
    }
  });

  // a reader of it, 25 Dec 2026: kept off only where a film is grave, it stood over the Titanic, over "Why did my dog die?", and under "Is this happening to you?"
  const id = 'theendofatypedquestion', key = 'k'.repeat(32), scene = (say) => ({ title: say, caption: say, say, picture: { type: 'big', text: 'TEA' } });
  const reelOf = (title, more = {}) => ({ state: 'ready', title, taught: 'Air bounces blue light most.', moment: 'ordinary', given: '', reel: { format: 'pixelreel/1', title, scenes: ['One.', 'Two.', 'Three.'].map(scene) },
    clips: ['One.', 'Two.', 'Three.'].map((text, i) => ({ text, file: `https://reels.example/r/${id}/audio/${i}.mp3`, seconds: 4 })), ...more });
  /** The page of whoever typed `asked`, its reel `now()`: `work` has it with the reel there to play. */
  const page = (asked, now, work) => watching({ id, state: 'ready', titled: asked, tab: { [`pixelreel-asked:${id}`]: JSON.stringify({ words: [asked], at: 1_000_000 }) }, kept: { 'pixelreel-mine': JSON.stringify([{ id, title: asked, key, at: 1_000_000 }]) },
    answer: (path) => (path.includes('/play.json') ? now() : { next: [] }) }, async (watch) => { await watch.pass(300); await work(watch); });

  it('is only on the page of a question known to be an ordinary one, told of nothing sad', async () => {
    const ends = async (asked, more = {}) => { let has = null; await page(asked, () => reelOf(asked, more), async ({ page: player }) => { has = Boolean(player.show.after); }); return has; };
    assert.equal(await ends('Why is the sky blue?'), true);
    const plain = {
      'nobody has said yet': ['Why is the sky blue?', { moment: undefined, unsaid: true }], 'it may be their own': ['Why does my chest go tight when he comes home?', { moment: 'worry' }],
      'it is their own': ['My uncle keeps coming into my room', { moment: 'child' }], 'where people died': ['Why did the Titanic sink?', {}], 'somebody\'s dog': ['Why did my dog die?', {}],
      'a letter': ['What does this want?', { given: 'picture' }], 'a danger': ['Can I smell gas?', { moment: 'danger' }], 'who to ring about it': ['Why is the sky blue?', { help: { ring: [] , page: { url: 'https://www.gov.uk/x', name: 'x' } } }]
    };
    for (const [why, [asked, more]] of Object.entries(plain)) assert.equal(await ends(asked, more), false, why);
  });

  it('goes at once where something is heard of it after, though it has ended', async () => {
    let now = reelOf('Why is the sky blue?', { unsaid: true });
    await page('Why is the sky blue?', () => now, async ({ page: player, pass }) => {
      assert.ok(player.show.after);
      now = reelOf('Why is the sky blue?', { moment: 'danger' });
      await pass(20_000);
      assert.equal(player.show.after ?? null, null);
    });
  });
});

// a friend's ended on a black box, "The end." and "Make your own now", though the maker's had its film (25 Dec 2026)
describe('the end of a typed question\'s reel for whoever was sent it: its film runs on, to an empty frame for theirs', () => {
  const next = (t, more = {}) => {
    const g = fakeContext(), pictures = [];
    paintNextFrame(createKit(g), { t, n: 6, words: 'Air bounces blue light the most.', picture: (i, x, y, w, h) => pictures.push({ i, x, y, w, h }), ...more });
    const gold = g.rects.filter(({ c, w }) => c === '#ffcc4d' && w > 40), { middle = [], rest = [] } = Object.groupBy(g.texts, ({ str }) => (str === '?' ? 'middle' : 'rest'));
    return { pictures, gold, asks: middle.length > 0, words: [...new Set(rest.map(({ str }) => str))].join(' ') };
  };

  it('begins as the last picture was, whole, and goes on to an empty frame, lit, in the middle, right over the key', () => {
    assert.deepEqual(next(0).pictures.filter(({ w }) => w === W), [{ i: 5, x: 0, y: 0, w: W, h: H }]);
    assert.equal(next(0).gold.length, 0);
    const { gold: [frame], asks, words, pictures } = next(RUNS_ON_S);
    assert.ok(asks && Math.abs(frame.x + frame.w / 2 - W / 2) <= 1, JSON.stringify(frame));
    assert.equal(words, 'Air bounces blue light the most.');
    const last = pictures.find(({ i }) => i === 5);
    assert.ok(last.x >= 0 && last.x + last.w < frame.x, 'the last picture is beside it, whole');
  });

  it('comes to rest lit, however late the last of it is drawn, and is so at once where nothing is to move', () => {
    for (const early of [0.001, 0.017, 0.05, 0.1]) assert.equal(next(RUNS_ON_S - early).gold.length, 1, `${early} s before it is over`);   // it stayed dark: the last thing drawn was a frame unlit
    assert.deepEqual(next(0, { still: true }), next(RUNS_ON_S));
  });

  it('is in the picture, clear of the words over it and the key under it, however few scenes there are', () => {
    for (const n of [1, 2, 6, 12]) {
      const { gold: [frame], pictures } = next(RUNS_ON_S, { n });
      assert.ok(frame.y - 7 >= 72 && frame.y + frame.h + 7 <= 128, `${n}`);
      assert.deepEqual([...new Set(pictures.map(({ i }) => i))].sort((a, b) => a - b), [n - 2, n - 1].filter((i) => i >= 0), `${n}`);
    }
  });

  const id = 'asentreelofaquestionxx', scene = (say) => ({ title: say, caption: say, say, picture: { type: 'big', text: 'TEA' } });
  const reelOf = (title, more = {}) => ({ state: 'ready', title, taught: 'Air bounces blue light most.', named: true, from: { what: 'question' }, reel: { format: 'pixelreel/1', title, scenes: ['One.', 'Two.', 'Three.'].map(scene) },
    clips: ['One.', 'Two.', 'Three.'].map((text, i) => ({ text, file: `https://reels.example/r/${id}/audio/${i}.mp3`, seconds: 4 })), ...more });
  const ends = async (title, more = {}) => {
    let has = null;
    await watching({ id, state: 'ready', titled: title, answer: (path) => (path.includes('/play.json') ? reelOf(title, more) : { next: [] }) }, async ({ page: player, pass }) => { await pass(300); has = player.show.after?.lasts ?? null; });
    return has;
  };

  it('is there where nothing says that it is anybody\'s trouble, as its link shows already, and nowhere else', async () => {
    assert.equal(await ends('Why the sky is blue'), RUNS_ON_S);
    const plain = {
      'not known, or somebody\'s trouble': ['When somebody keeps coming in', { named: undefined }], 'who to ring': ['Why the sky is blue', { moment: 'child' }], 'a letter': ['What it wants', { from: { what: 'picture' } }],
      'made from writing': ['What it wants', { from: { what: 'writing' }, quietly: true }], 'where people died': ['Why the Titanic sank', {}], 'somebody\'s dog': ['Why my dog died', {}]
    };
    for (const [why, [title, more]] of Object.entries(plain)) assert.equal(await ends(title, more), null, why);
  });
});
