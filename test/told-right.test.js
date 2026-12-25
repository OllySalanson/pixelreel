// Somebody plays a reel as it is made, hears a line that is not so, and it is put right a moment later: they are told, out loud, before the reel goes on (putRight, src/late.js; 25 December 2026).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { toldAgain, toldWrong, withPutRight } from '../service/facts.mjs';
import { leftOut, putRight } from '../src/late.js';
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

  it('is said to its end, though it is longer than its scene: after a call, or the sound switched off and on', () => played(making(WRONG), async ({ page, pass, tell, heard }) => {
    page.start();
    await pass(6_500);
    tell(made(RIGHT, [TOLD]));
    for (let i = 0; i < 40 && heard().at(-1) !== TOLD; i++) await pass(250);
    await pass(5_500);
    assert.deepEqual([heard().at(-1), page.player.elapsedMs > 5_000], [TOLD, true], 'past the length of the scene itself');
    page.player.pause(5_500);   // a call: where the phone stopped the sound
    await pass(500);
    page.start();
    await pass(500);
    assert.deepEqual([page.player.index, page.rightMark.hidden], [1, false]);
    page.toggleSound();
    page.toggleSound();
    await pass(300);
    assert.equal(page.player.index, 1);
    await pass(5_000);
    assert.equal(page.player.index, 2);
  }));

  it('is told once: gone back before it was, it is said as its scene comes, and never again after', () => played(making(WRONG), async ({ page, pass, tell, heard }) => {
    page.start();
    await pass(12_000);
    tell(made(RIGHT, [TOLD]));
    await pass(2_200);
    const before = heard().length;
    page.player.goTo(0);
    await pass(24_000);
    assert.deepEqual(heard().slice(before), [RIGHT[0], TOLD, RIGHT[2], RIGHT[3]]);
    assert.equal(page.player.ended, true);
  }));

  it('is told of once that has been read, where its right line was heard first', () => played(making(WRONG), async ({ page, pass, tell, heard }) => {
    page.start();
    await pass(6_500);
    page.toggle();
    tell(making(RIGHT));
    await pass(4_000);
    page.toggle();
    await pass(1_000);
    tell(made(RIGHT, [TOLD]));
    await pass(5_000);
    assert.deepEqual(heard(), [WRONG[0], WRONG[1], RIGHT[1], TOLD]);
  }));

  it('is in words under the picture for whoever is at the end already, and nothing starts to talk', () => played(making(WRONG), async ({ page, pass, tell, heard }) => {
    page.start();
    await pass(6_500);
    for (let i = 0; i < 3; i++) { page.onward(); await pass(200); }
    assert.equal(page.player.ended, true);
    const before = heard().length;
    tell(made(RIGHT, [TOLD]));
    await pass(4_000);
    assert.deepEqual([page.lines.find((line) => line.classList.contains('on'))?.textContent, page.live.textContent, heard().length, page.player.ended], [TOLD, TOLD, before, true]);
    page.start();
    assert.notEqual(page.show.end?.taught, TOLD, 'and its own end is there again');
    await pass(6_500);
    assert.deepEqual(heard().slice(before), RIGHT.slice(0, 2), 'and played again it is simply right');
  }));

  it('is in words for each of two that come one after the other', () => played(making([...WRONG.slice(0, 2), 'Ring them.', WRONG[3]]), async ({ page, pass, tell }) => {
    const right = [...RIGHT.slice(0, 2), 'Do not ring them.', RIGHT[3]], other = putRight('Do not ring them.'), shows = () => page.lines.find((line) => line.classList.contains('on'))?.textContent;
    page.start();
    await pass(6_500);
    for (let i = 0; i < 3; i++) { page.onward(); await pass(200); }
    assert.equal(page.player.ended, true);
    tell(making(right, [...right, TOLD]));
    await pass(4_000);
    assert.equal(shows(), TOLD);
    tell(made(right, [TOLD, other]));
    await pass(4_000);
    assert.equal(shows(), `${TOLD} ${other}`);
  }));

  it('does not hold anybody who presses Next as the last scene is put right', () => played(making([...RIGHT.slice(0, 3), 'Pay them now.']), async ({ page, pass, tell }) => {
    page.start();
    await pass(500);
    for (let i = 0; i < 3; i++) { page.onward(); await pass(300); }
    assert.equal(page.player.index, 3);
    const right = [...RIGHT.slice(0, 3), 'Do not pay them now.'], told = putRight(right[3]);
    tell(made(right, [told]));
    for (let i = 0; i < 60 && page.righting !== 3; i++) await pass(250);
    assert.equal(page.righting, 3);
    page.onward();
    await pass(400);
    assert.equal(page.player.ended, true);
  }));

  it('is marked while it is said and at no other time, and a screen reader is told why its scene is back', () => played(making(WRONG), async ({ page, pass, tell }) => {
    page.start();
    page.toggleSound();
    await pass(17_000);
    assert.equal(page.player.index, 3);
    tell(made(RIGHT, [TOLD]));
    await pass(6_000);
    assert.deepEqual([page.player.index, page.rightMark.hidden], [1, false]);
    assert.match(page.live.textContent, /^Put right, scene 2 of 4: S2\. cap You have twenty eight days/);
    page.toggle();
    page.onward();
    await pass(100);
    assert.equal(page.rightMark.hidden, true, 'not over another scene');
    page.toggle();
    await pass(14_000);
    assert.deepEqual([page.player.ended, page.rightMark.hidden], [true, true], 'nor over the end');
  }));

  it('is told to whoever heard it and went back to its top, or to another heard before it, while the reel stood', async () => {
    for (const back of [(page) => page.player.goTo(1), (page) => { page.player.goTo(0); page.player.goTo(1); }]) {
      await played(making(WRONG), async ({ page, pass, tell, heard }) => {
        page.start();
        await pass(12_000);
        page.toggle();
        back(page);
        tell(made(RIGHT, [TOLD]));
        await pass(4_000);
        page.start();
        await pass(12_000);
        assert.ok(heard().includes(TOLD), heard().join(' | '));
        assert.equal(heard().filter((line) => line === TOLD).length, 1);
      });
    }
    await played(making(WRONG), async ({ page, pass, tell, heard }) => {
      page.start();
      await pass(6_500);
      page.toggle();
      page.player.goTo(1);
      tell(made(RIGHT, [TOLD]));
      await pass(4_000);
      page.start();
      await pass(1_000);
      assert.equal(heard().at(-1), TOLD, 'half of it heard, and back to its own top');
    });
  });

  it('is not said again by the end of the reel as it was, where its page has the right end by then', () => played(making(WRONG), async ({ page, pass, tell }) => {
    page.start();
    await pass(6_500);
    page.takeEnd({ end: { taught: WRONG[1] } });
    for (let i = 0; i < 3; i++) { page.onward(); await pass(200); }
    assert.equal(page.player.ended, true);
    tell(making(RIGHT, [...RIGHT, TOLD]));
    await pass(4_000);
    assert.equal(page.show.end.taught, TOLD);
    page.player.goTo(2);
    page.takeEnd({ end: { taught: RIGHT[1] } });   // as watch.js does, once the reel is made
    page.start();
    assert.equal(page.show.end.taught, RIGHT[1]);
  }));

  it('is nothing to do with a line its maker changes, or puts back', () => played(made(WRONG, [TOLD]), async ({ page, pass, heard }) => {
    page.start();
    await pass(6_500);
    page.takeScenes(reelOf(RIGHT).scenes, clips(RIGHT));
    await pass(12_000);
    assert.ok(!heard().includes(TOLD), heard().join(' | '));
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
    const [raw, was] = [RIGHT, WRONG].map(reelOf), says = (read, how) => withPutRight(raw, was, read, how).scenes.map(({ say }) => say);
    assert.deepEqual(says(() => true), [...RIGHT, TOLD]);
    assert.deepEqual([says(() => false), says(() => true, { language: 'french' })], [RIGHT, RIGHT]);
    for (const [before, now, wrong] of [['Pay it to the council.', 'Pay it to your council.', false], ['Take two tablets.', 'Take 2 tablets.', false], ['They add more if you late.', 'They add more if you are late.', false],
      ['You have 28 days, and £140.50 to pay.', 'You have twenty eight days, and one hundred and forty pounds fifty to pay.', false], ["You can't appeal, and it's 10%.", 'You cannot appeal, and it is ten per cent.', false], ['It opened in 1961.', 'It opened in nineteen sixty one.', false],
      ['It can be seen.', 'It cannot be seen.', true], ['Call 111.', 'Call 999.', true], ['Most bees sting.', 'Many bees sting.', true],
      ['Take 2 tablets every 4 hours.', 'Take 4 tablets every 2 hours.', true], ['The first is £50 and the second £20.', 'The first is £20 and the second £50.', true], ['You pay the council.', 'The council pays you.', true], ['Pay by Friday.', 'Pay from Friday.', true],
      ['The price fell by 5%.', 'The price fell to 5%.', true], ['Take 0.5 ml.', 'Take 5 ml.', true], ['You owe £140.', 'You owe £1.40.', true], ["You don't have to let them in.", 'You do not have to let them in.', false], ['Ring 0300 123 1234.', 'Ring 03001231234.', false],
      ['Tell us if you want to leave.', 'Tell them if you want to leave.', false], ['Ring them on 0300 123 1234.', 'Ring them on the number on the screen.', false], ['Ring them on 0300 123 1234.', 'Ring the council on the number on the screen.', true]]) assert.equal(toldWrong(before, now), wrong, now);
    // who owes whom, who takes whom to court, a figure and what comes before it: never a small matter
    for (const [before, now, kinds = ['false']] of [['You owe them £40.', 'They owe you £40.'], ['You can take them to court.', 'They can take you to court.'], ['Your rent goes up £650.', 'Your rent goes up to £650.'],
      ['Take it before food, and drink plenty water.', 'Take it after food, and drink plenty of water.', ['broken']], ['You owe £14.', 'You owe £140.', []]]) assert.equal(toldAgain(before, now, kinds), putRight(now), now);
    // the check says what was the matter with a line: one that was only broken English told nobody anything wrong, and one with something left out was right as far as it went
    const owe = ['You owe £58.73.', 'You owe £58.73, and it has to arrive by 8 June.'], tired = ['A tired dog sleeps more a rested one.', 'A tired dog sleeps more than a rested one.'];
    assert.deepEqual([toldAgain(...owe, ['missing']), toldAgain(...owe), toldAgain(...owe, ['false'])], [leftOut(owe[1]), leftOut(owe[1]), putRight(owe[1])]);
    assert.deepEqual([toldAgain(...tired, ['broken']), toldAgain(...tired, ['broken', 'false']), toldAgain('Take 2 a day.', 'Take 4 a day.', ['broken'])], [null, putRight(tired[1]), putRight('Take 4 a day.')]);
  });
});
