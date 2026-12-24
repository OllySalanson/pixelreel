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
