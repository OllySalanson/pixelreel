// Somebody plays a reel as it is made, hears a line that is not so, and it is put right a moment later: they are told, out loud, before the reel goes on (putRight, src/late.js; 25 December 2026).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { toldWrong, withPutRight } from '../service/facts.mjs';
import { putRight } from '../src/late.js';
import { watching } from './watched.js';

const id = 'abcdefghijklmnopqrstuv', BASE = 'https://reels.example';
const WRONG = ['You owe £140.', 'You have fourteen days to pay.', 'Ring them if you cannot.', 'You can pay on their website.'], RIGHT = WRONG.with(1, 'You have twenty eight days to pay.');
const file = (say) => `${BASE}/r/${id}/audio/${say.replace(/[^a-z0-9]+/gi, '-')}.mp3`;
const clips = (lines) => lines.map((text) => ({ text, file: file(text), seconds: text.startsWith('One thing') ? 7 : 4 }));
const reelOf = (lines) => ({ format: 'pixelreel/1', title: 'Your letter', scenes: lines.map((say, i) => ({ title: `S${i + 1}`, caption: `cap ${say}`, say, picture: { type: 'big', text: `S${i + 1}` } })) });
const making = (lines, read = lines) => ({ state: 'recording', title: 'Your letter', reel: reelOf(lines), clips: clips(read), playable: true, lines: lines.length, recorded: read.length, guesses: [] });
const made = (lines, more = []) => ({ state: 'ready', title: 'Your letter', reel: reelOf(lines), clips: clips([...lines, ...more]) });
/** The page of a reel being made, with `work({ page, pass, heard, tell })`: `heard()` is what was said, in order, and `tell(play)` what the service says of it from now on. */
const played = (first, work) => {
  let now = first;
  return watching({ id, answer: () => now, seconds: (src) => (src.includes('One-thing') ? 7 : 4) }, ({ page, said, pass }) => work({
    page, pass, tell: (play) => { now = play; }, heard: () => said.map(({ by }) => [...WRONG, ...RIGHT, ...[...WRONG, ...RIGHT].map(putRight)].find((say) => file(say).endsWith(by)) ?? by)
  }));
};
const TOLD = putRight(RIGHT[1]);

describe('a line put right after somebody has heard it', () => {
  it('is said again as soon as the scene that is being said is over, with its picture, and the reel goes on from there', () => played(making(WRONG), async ({ page, pass, tell, heard }) => {
    page.start();
    await pass(12_000);
    assert.equal(page.player.index, 2, 'it is two scenes on, or nearly');
    tell(made(RIGHT, [TOLD]));
    await pass(4_500);
    assert.deepEqual([heard(), page.player.index, page.rightMark.hidden, page.rightMark.textContent], [[...WRONG.slice(0, 3), TOLD], 1, false, 'Put right']);
    assert.match(page.live.textContent, /^$|^Put right, scene 2 of 4/);
    assert.equal(page.sceneTime(), 0, 'the picture waits for "One thing I told you was wrong."');
    await pass(3_500);
    assert.ok(page.sceneTime() > 0.5);
    await pass(12_000);
    assert.deepEqual([heard(), page.rightMark.hidden], [[...WRONG.slice(0, 3), TOLD, WRONG[3]], true]);
    assert.deepEqual([page.player.ended, page.player.index], [true, 3]);
    page.start();
    await pass(12_000);
    assert.deepEqual(heard().slice(5), RIGHT.slice(0, 3), 'and played again it is simply right');
  }));

  it('is said before the end, where it was the last or the one that is being said', () => played(making(WRONG), async ({ page, pass, tell, heard }) => {
    page.start();
    await pass(6_500);
    tell(making(RIGHT, [...RIGHT, TOLD]));
    await pass(6_000);
    assert.deepEqual(heard(), [WRONG[0], WRONG[1], TOLD]);
    await pass(8_000);
    assert.deepEqual(heard().at(-1), WRONG[2]);
    const last = RIGHT.with(3, 'You cannot pay on their website.');
    await pass(5_500);
    tell(made(last, [putRight(last[3])]));
    await pass(6_000);
    assert.equal(page.player.playing, true);
    await pass(9_000);
    assert.deepEqual([page.player.ended, page.player.index, heard().length], [true, 3, 6]);
  }));

  it('is said so where somebody paused in the middle of it, or goes back to it', () => played(making(WRONG), async ({ page, pass, tell, heard }) => {
    page.start();
    await pass(6_500);
    page.toggle();
    tell(made(RIGHT, [TOLD]));
    await pass(4_000);
    page.toggle();
    await pass(1_000);
    assert.deepEqual(heard(), [WRONG[0], WRONG[1], TOLD]);
    page.onward();
    await pass(1_000);
    assert.deepEqual([heard().at(-1), page.player.index, page.rightMark.hidden], [WRONG[2], 2, true], 'and Next goes on from it');
  }));

  it('is not, where nobody had heard it, where it was only waited for, or where nothing of it has been read', async () => {
    await played(making(WRONG), async ({ page, pass, tell, heard }) => {
      page.start();
      await pass(1_000);
      tell(made(RIGHT, [TOLD]));
      await pass(22_000);
      assert.deepEqual([heard(), page.rightMark], [RIGHT, undefined]);
    });
    await played(making(WRONG, WRONG.slice(0, 1)), async ({ page, pass, tell, heard }) => {
      page.start();
      await pass(8_000);
      assert.equal(page.narrator.lastSource, 'waiting');
      tell(made(RIGHT, [TOLD]));
      await pass(18_000);
      assert.deepEqual(heard(), RIGHT);
    });
    await played(making(WRONG), async ({ page, pass, tell, heard }) => {
      page.start();
      await pass(12_000);
      tell(made(RIGHT));
      await pass(12_000);
      assert.deepEqual([heard(), page.player.ended], [WRONG, true]);
    });
  });

  it('is read for whoever heard it, after the reel\'s own lines, and only where it was wrong and had been read', () => {
    const [raw, was] = [RIGHT, WRONG].map(reelOf), says = (read, language) => withPutRight(raw, was, read, language).scenes.map(({ say }) => say);
    assert.deepEqual(says(() => true), [...RIGHT, TOLD]);
    assert.deepEqual([says(() => false), says(() => true, 'french')], [RIGHT, RIGHT]);
    for (const [before, now, wrong] of [['Pay it to the council.', 'Pay it to your council.', false], ['Take two tablets.', 'Take 2 tablets.', false], ['They add more if you late.', 'They add more if you are late.', false],
      ['You have 28 days, and £140.50 to pay.', 'You have twenty eight days, and one hundred and forty pounds fifty to pay.', false], ["You can't appeal, and it's 10%.", 'You cannot appeal, and it is ten per cent.', false], ['It opened in 1961.', 'It opened in nineteen sixty one.', false],
      ['It can be seen.', 'It cannot be seen.', true], ['Call 111.', 'Call 999.', true], ['Most bees sting.', 'Many bees sting.', true]]) assert.equal(toldWrong(before, now), wrong, now);
  });
});
