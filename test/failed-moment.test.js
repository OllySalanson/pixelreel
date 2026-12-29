// The page of a reel that came to nothing, for whoever asked for it: who to ring still comes to it. What was typed is read by Claude about a second
// after it was sent, and a reel can have failed before that: its page was told so, asked no more, and never said who to ring (24 Dec 2026).
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { watching } from './watched.js';

const id = 'failedbeforeitwasread1', key = 'k'.repeat(32);
/** What this device keeps of a reel it asked for, and what its tab keeps of the words. */
const kept = { 'pixelreel-mine': JSON.stringify([{ id, title: 'Your reel', key, at: 1_000_000 }]) };
const tab = (words) => ({ 'pixelreel-said': JSON.stringify({ id, notes: [words] }) });
const over = () => { const line = globalThis.document.getElementById('watch-urgent'); return line.hidden ? null : line.dataset.kind ?? line.textContent; };
/** The page of a reel that has failed by its first asking, where what kind of moment it is (`then`) is known only `after` so many askings. */
const failing = (words, { after = 1, then = 'child', more = {} } = {}, work) => {
  let asks = 0;
  return watching({ id, state: 'failed', kept, tab: { ...tab(words), ...more }, answer: (path) => (path.includes('/play.json') ? { state: 'failed', title: 'Your reel', error: 'It did not work.', ...(asks++ >= after ? { moment: then } : {}) } : {}) }, (watch) => work({ ...watch, asks: () => asks }));
};
const WORDS = 'what happens to a boy whose stepdad comes in at night';

it('says who to ring once Claude has read what was typed, though the reel had already failed', () => failing(WORDS, {}, async ({ pass }) => {
  assert.equal(over(), null, 'no plain rule hears these words, so nothing is known at first');
  await pass(1500);
  assert.equal(over(), 'own-child');
}));

it('asks no more once it is known, and of an ordinary question says nothing', () => failing('how do bees make honey', { then: 'everyday' }, async ({ pass, asks }) => {
  await pass(4000);
  assert.equal(over(), null);
  const was = asks();
  await pass(120_000);
  assert.equal(asks(), was);
}));

it('goes on asking while Claude is away, and not for ever', () => failing(WORDS, { after: 4 }, async ({ pass, asks }) => {
  await pass(8000);
  assert.notEqual(over(), 'own-child');
  await pass(60_000);
  assert.equal(over(), 'own-child');
  const was = asks();
  await pass(600_000);
  assert.equal(asks(), was);
}));

it('is not said to be being made any longer, and leads back to the box its words wait in', () => {
  const beside = 'thereelitwasaskedbeside', asked = { [`pixelreel-asked:${id}`]: JSON.stringify({ words: ['And in winter?'], at: 1_000_000 }), [`pixelreel-asked:${id}:beside`]: JSON.stringify({ words: [beside], at: 1_000_000 }) };
  let now = { state: 'writing', title: 'Your reel' };
  return watching({ id, state: 'writing', titled: 'Your reel', kept, tab: { ...tab('And in winter?'), ...asked }, answer: (path) => (path.includes('/play.json') ? now : {}) }, async ({ page, pass }) => {
    const name = () => page.root.querySelector('.reel-title').textContent;
    assert.equal(name(), 'Making your reel');
    now = { state: 'failed', title: 'Your reel', error: 'It did not work.' };
    await pass(20_000);
    assert.equal(name(), 'Your reel');
    const back = globalThis.document.getElementById('watch-retry');
    assert.deepEqual([back.hidden, back.textContent, back.href], [false, 'Back to my words', `/r/${beside}#mynotes`]);
  });
});

it('leads back to the words asked with where it says to try again, and to something else where asking again would do no better', async () => {
  for (const [error, says] of [['Claude is busy just now. Try again in a minute.', 'Back to my words'], ['Claude did not finish that reel. Try again, or give it less.', 'Back to my words'], ['Claude would not write a reel about that.', 'Try something else']]) {
    const asked = { [`pixelreel-asked:${id}`]: JSON.stringify({ words: ['And in winter?'], at: 1_000_000 }) };
    await watching({ id, state: 'failed', kept, tab: { ...tab('And in winter?'), ...asked }, answer: (path) => (path.includes('/play.json') ? { state: 'failed', title: 'Your reel', error, givenBack: true } : {}) }, async () => {
      const back = globalThis.document.getElementById('watch-retry');
      assert.deepEqual([back.hidden, back.textContent, back.getAttribute('href')], [false, says, '/#make'], error);
    });
  }
});
