// Who to ring, under a reel that is being made, on a phone: Send it and the keys with it come in under it as the reel starts, and never where it stood.
// They came in over it, 192 pixels tall (412 x 783), and a thumb on its way to Who to ring opened the phone's own list of whom to send it to (24 Dec 2026).
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { watching } from './watched.js';

const id = 'whotoringstaysputhere1', key = 'k'.repeat(32), kept = { 'pixelreel-mine': JSON.stringify([{ id, title: 'Your reel', key, at: 1_000_000 }]) };
const tab = (words) => ({ 'pixelreel-said': JSON.stringify({ id, notes: [words] }) });
const answer = (path) => (path.includes('/play.json') ? { state: 'recording', title: 'Your reel', moment: 'everyday', given: '' } : {});
/** What stands in the page's foot, in its order: whether who to ring is there, and how many of the other things stand over it. */
const foot = () => { const line = globalThis.document.getElementById('watch-maybe'); return line.hidden ? null : line.parentElement.children.indexOf(line); };
const WORDS = 'how do i help my mum with her new phone';

it('stands first on a phone, where Send it is not there yet, so nothing comes in over it', () => watching({ id, kept, tab: tab(WORDS), answer, out: '.watch-foot .row' }, async ({ pass }) => {
  assert.equal(foot(), 0);
  await pass(9000);
  assert.equal(foot(), 0);
}));

it('and on a computer, where their room is kept from the start, stands under them as it did', () => watching({ id, kept, tab: tab(WORDS), answer }, async ({ pass }) => {
  assert.ok(foot() > 0, String(foot()));
  await pass(9000);
  assert.ok(foot() > 0);
}));

it('nor over Send it for a question about nobody', () => watching({ id, kept, tab: tab('how do bees make honey'), answer, out: '.watch-foot .row' }, async ({ pass }) => {
  await pass(9000);
  assert.ok(foot() > 0, String(foot()));
}));
