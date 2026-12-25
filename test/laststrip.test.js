import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { lastFrames, paintLastStrip } from '../site/js/laststrip.js';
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

// a friend's ended on a black box, "The end." and "Make your own now", though its maker's had its film (25 Dec 2026)
describe('the end of a typed question\'s reel for whoever was sent it: the same film, and the way to ask their own', () => {
  const id = 'asentreelofaquestionxx', scene = (say) => ({ title: say, caption: say, say, picture: { type: 'big', text: 'TEA' } });
  const reelOf = (title, more = {}) => ({ state: 'ready', title, taught: 'Air bounces blue light most.', named: true, from: { what: 'question' }, reel: { format: 'pixelreel/1', title, scenes: ['One.', 'Two.', 'Three.'].map(scene) },
    clips: ['One.', 'Two.', 'Three.'].map((text, i) => ({ text, file: `https://reels.example/r/${id}/audio/${i}.mp3`, seconds: 4 })), ...more });
  const ends = async (title, more = {}) => {
    let has = null;
    await watching({ id, state: 'ready', titled: title, answer: (path) => (path.includes('/play.json') ? reelOf(title, more) : { next: [] }) }, async ({ page: player, pass }) => { await pass(300); has = { film: Boolean(player.show.after), said: player.show.end?.over ?? null }; });
    return has;
  };

  it('comes too where nobody had said so yet as they opened it, and it is said while it plays', async () => {
    let now = reelOf('Why the sky is blue', { named: undefined });
    await watching({ id, state: 'ready', titled: 'Why the sky is blue', answer: (path) => (path.includes('/play.json') ? now : { next: [] }) }, async ({ page: player, pass }) => {
      await pass(300);
      assert.equal(player.show.after ?? null, null);
      now = reelOf('Why the sky is blue');
      await pass(20_000);
      assert.ok(player.show.after);
    });
  });

  it('is there where nothing says that it is anybody\'s trouble, as its link shows already, and nowhere else', async () => {
    assert.deepEqual(await ends('Why the sky is blue'), { film: true, said: 'The end.' });
    const plain = {
      'not known, or somebody\'s trouble': ['When somebody keeps coming in', { named: undefined }], 'who to ring': ['Why the sky is blue', { moment: 'child' }], 'a photo': ['What it wants', { from: { what: 'picture' } }],
      'somebody\'s own papers': ['What it wants', { from: { what: 'writing' }, quietly: true }], 'nobody says what it was made from': ['Why the sky is blue', { from: undefined }], 'who to ring about it': ['Why the sky is blue', { help: { ring: [], page: { url: 'https://www.gov.uk/x', name: 'x' } } }],
      'where people died': ['Why the Titanic sank', {}], 'somebody\'s dog': ['Why my dog died', {}]
    };
    for (const [why, [title, more]] of Object.entries(plain)) assert.equal((await ends(title, more)).film, false, why);
  });
});
