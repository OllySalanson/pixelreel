// A reel made while nobody was at its page, as the phone was locked or another tab was over it: whether it starts talking by itself as somebody comes back. One about somebody's own
// trouble read itself out as soon as the phone was next unlocked, hours on, to whoever was holding it (25 Dec 2026).
import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { watching } from './watched.js';
import { BACK_MS } from '../site/js/watch.js';

const id = 'comesbackwhileitismade', key = 'k'.repeat(32), scene = (say) => ({ title: say, caption: say, say, picture: { type: 'big', text: 'TEA' } });
const READY = {
  state: 'ready', title: 'Tea', given: '', reel: { format: 'pixelreel/1', title: 'Tea', scenes: ['One.', 'Two.'].map(scene) },
  clips: ['One.', 'Two.'].map((text, i) => ({ text, file: `https://reels.example/r/${id}/audio/${i}.mp3`, seconds: 4 }))
};

/** What is said aloud after `away` ms with nobody looking, of what somebody `asked` and the service says is `more`: `left` is whether they went before it was ready, and
 * `locked` a phone's screen locked meanwhile, when its page does nothing at all: it finds the reel ready once it is unlocked, and `touches` is whoever unlocked it pressing the page then. */
async function aloud(asked, more, { away, left = true, locked = false, touches = false }) {
  let ready = false, heard = null;
  const on = {};
  await watching({
    id, titled: asked, kept: { 'pixelreel-mine': JSON.stringify([{ id, title: asked, key, at: 1_000_000 }]) },
    tab: { 'pixelreel-play': JSON.stringify({ id, at: 1_000_000 }), 'pixelreel-said': JSON.stringify({ id, notes: [asked] }) },
    browser: { addEventListener: (type, run) => { (on[type] ??= []).push(run); } },
    answer: (path) => (path.includes('/play.json') ? { ...(ready ? READY : { state: 'recording', title: 'Tea', given: '' }), ...more } : {})
  }, async ({ page, said, pass }) => {
    const look = (hidden) => { Object.assign(globalThis.document, { hidden, visibilityState: hidden ? 'hidden' : 'visible' }); globalThis.document.dispatchEvent(new Event('visibilitychange')); };
    await pass(3000);
    if (left) look(true);
    if (locked) {
      mock.timers.setTime(Date.now() + away);
      look(false);
      if (touches) for (const run of on.pointerdown) run(new Event('pointerdown'));
      ready = true;
      await pass(12_000);
      heard = said.filter(({ by }) => by.includes('/audio/')).length > 0;
      return;
    }
    ready = true;
    await pass(12_000);
    const before = said.filter(({ by }) => by.includes('/audio/')).length;
    assert.equal(before > 0, !left, 'not while nobody looks');
    await pass(away);
    look(false);
    await pass(2000);
    heard = said.filter(({ by }) => by.includes('/audio/')).length > 0;
    if (!heard) assert.ok(page.intro, 'it waits, with its Play');
  });
  return heard;
}

describe('a reel made while its page is out of sight', () => {
  it('starts by itself as whoever asked comes back to it, where it is an ordinary question', async () => {
    assert.equal(await aloud('How do bees make honey?', { moment: 'ordinary' }, { away: 60_000 }), true);
    assert.equal(await aloud('How do bees make honey?', { moment: 'ordinary' }, { away: 0, left: false }), true, 'and in front of them, as ever');
  });

  it('and waits with its Play where that is long after', async () => {
    assert.equal(await aloud('How do bees make honey?', { moment: 'ordinary' }, { away: BACK_MS }), false);
  });

  it('and the same on a phone that was locked, whose page finds it ready only once it is unlocked', async () => {
    assert.equal(await aloud('my uncle keeps coming into my room', { moment: 'child' }, { away: 30_000, locked: true }), false);
    assert.equal(await aloud('why does my chest go tight when he comes home', { moment: 'worry' }, { away: 8 * 3600_000, locked: true }), false);
    assert.equal(await aloud('How do bees make honey?', { moment: 'ordinary' }, { away: 30_000, locked: true }), true);
    assert.equal(await aloud('How do bees make honey?', { moment: 'ordinary' }, { away: 8 * 3600_000, locked: true }), false);
    assert.equal(await aloud('why does my chest go tight when he comes home', { moment: 'worry' }, { away: 30_000, locked: true, touches: true }), true, 'but not once somebody has pressed the page since: they are at it');
  });

  it('starts by itself where it is a letter in a photo, once Claude has said that it is an ordinary one', async () => {
    assert.equal(await aloud('', { given: 'picture', fine: true }, { away: 12_000 }), true);
    assert.equal(await aloud('', { given: 'picture', listed: true }, { away: 12_000 }), false, 'on their list is not enough: a hospital\'s letter is, and it is theirs');
    assert.equal(await aloud('', { given: 'picture', unsaid: true }, { away: 12_000 }), false);
    assert.equal(await aloud('', { given: 'picture', fine: true, moment: 'street' }, { away: 12_000 }), false);
  });

  it('waits, however soon, where it is about somebody\'s own trouble, or may be, or nobody has said', async () => {
    assert.equal(await aloud('my uncle keeps coming into my room', { moment: 'child' }, { away: 1000 }), false);
    assert.equal(await aloud('why does my chest go tight when he comes home', { moment: 'worry' }, { away: 1000 }), false);
    assert.equal(await aloud('how do i tell my mum', { unsaid: true }, { away: 1000 }), false);
  });
});
