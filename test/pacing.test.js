import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fitPace, fitTimes, pacePicture, paceReel, paceStage, spokenAt, spokenWords, timedReel, unpacedPicture } from '../service/pacing.mjs';
import { LEAD } from '../src/said.js';

const near = (got, want, by, what) => assert.ok(Math.abs(got - want) <= by, `${what}: ${got} is not within ${by} of ${want}`);
const times = (picture, count) => picture.times ?? Array.from({ length: count }, (_, i) => picture.start + i * picture.every);

describe('timing pictures to the voice', () => {
  it('knows roughly how far through a line each word is said, pauses included', () => {
    const words = spokenWords('First, find it. Gas meters often live outside.');
    assert.deepEqual(words.map((w) => w.word), ['first', 'find', 'it', 'gas', 'meter', 'often', 'live', 'outside']);
    assert.equal(words[0].at, 0);
    assert.ok(words.every((w, i) => i === 0 || w.at > words[i - 1].at), 'each word is later than the one before');
    assert.ok(words[3].at - words[2].at > 2 * (words[2].at - words[1].at), 'the full stop after "it" takes longer than saying "find"');
    assert.ok(words.at(-1).at < 1);
    assert.deepEqual(spokenWords(''), []);
  });

  it('finds when each label is said, by its telling words, in order', () => {
    const say = 'First, find it. Gas meters often live in a box outside, in the hall, or under the stairs.';
    const [outside, stairs, shed] = spokenAt(['Outside', 'Under the stairs', 'In the shed'], say, 6);
    near(outside, 3.3, 0.5, 'outside');
    near(stairs, 5, 0.7, 'under the stairs');
    assert.equal(shed, null, 'a label nobody says has no time');
    assert.deepEqual(spokenAt(['30 days', 'Then gone'], 'After thirty days, it is gone.', 4).map((t) => t !== null), [true, true], 'a number matches its word');
    assert.deepEqual(spokenAt(['The', 'It is'], 'The cat. It is here.', 4), [null, null], 'small words tell nothing');
    const [pounds, costs, year] = spokenAt(['£142', 'Plus £75', '2026'], 'It was one hundred and forty-two pounds. That would add seventy-five pounds in costs, in twenty twenty-six.', 9);
    near(pounds, 0.7, 0.4, 'a sum of money is found by how it starts when said');
    near(costs, 4.6, 0.8, 'seventy-five');
    assert.equal(year, null, 'a number in the thousands could be said several ways, so it is not guessed');
    const [opened, price, days] = spokenAt(['1863', '£1,200', '30 days'], 'So in 1863, the first line opened. A season ticket costs £1,200 a year, or less after 30 days.', 8);
    assert.ok(opened < 1, `a number in the thousands is found where the line has the same digits: ${opened}`);
    assert.ok(price > 3 && price < 6, `with its commas too: ${price}`);
    assert.ok(days > price, `and a number the line writes in digits is found by them: ${days}`);
    assert.deepEqual(spokenWords('It costs £1,200, from the 30th.').map((w) => w.word), ['it', 'cost', '1200', 'from', 'the', 'thirty']);
  });

  it('reads words with accents as whole words, in any of the languages a reel can be in', () => {
    assert.deepEqual(spokenWords('Voilà. Le thé est prêt, ça y est.').map((w) => w.word), ['voilà', 'le', 'thé', 'est', 'prêt', 'ça', 'y', 'est']);
    assert.deepEqual(spokenWords('Öffnen Sie die Tür, bitte.').map((w) => w.word), ['öffnen', 'sie', 'die', 'tür', 'bitte']);
    const say = "D'abord, trouvez le compteur. Il est souvent dehors, dans l'entrée, ou sous l'escalier.";
    const [dehors, entree, escalier] = spokenAt(['Dehors', "Dans l'entrée", "Sous l'escalier"], say, 7);
    assert.ok(dehors > 2 && entree > dehors && escalier > entree, `each label is found where it is said: ${[dehors, entree, escalier]}`);
  });

  it('takes the labels in the order they arrive, even when the line names the second first', () => {
    // "bill" is said before "guess", but the guess card comes first: it cannot wait for the last word
    const [guess, bill] = spokenAt(['A guess', 'The right bill'], 'Why bother? Because then your bill is based on what you really used. Not on a guess.', 5.76);
    assert.equal(guess, null);
    near(bill, 2, 0.6, 'bill');
  });

  it('prefers the place where a whole label is said to a stray word of it', () => {
    const [, writes] = spokenAt(['You ask', 'Claude writes', 'You watch'], 'Do I need Claude? Yes, you do. Claude writes the scenes.', 5);
    assert.ok(writes > 2, `"Claude writes" is the second Claude, not the first: ${writes}`);
  });

  it('brings each item in as it is named', () => {
    const say = 'First, find it. Gas meters often live in a box outside, in the hall, or under the stairs.';
    const picture = pacePicture({ type: 'icons', items: [{ icon: 'house', label: 'Outside' }, { icon: 'question', label: 'Under the stairs' }] }, say, 6);
    const [first, second] = times(picture, 2);
    near(first, 3.1, 0.6, 'outside');
    near(second, 4.7, 0.6, 'under the stairs');
    assert.deepEqual(Object.keys(picture), ['type', 'items', 'start', 'every']);
  });

  it('brings each row of a table in as something in it is said', () => {
    const say = 'On Sundays the first bus leaves the High Street at five past nine. It reaches the library a few minutes later, and the station at twenty past.';
    const picture = pacePicture({ type: 'table', columns: ['Stop', 'Time'], rows: [['High Street', '9:05'], ['Library', '9:12'], ['Station', '9:20']] }, say, 9);
    const [first, second, third] = times(picture, 3);
    near(first, 2.4, 0.8, 'the High Street');
    near(second, 5.2, 0.9, 'the library');
    near(third, 7.3, 0.9, 'the station');
    assert.deepEqual(Object.keys(picture), ['type', 'columns', 'rows', 'start', 'every', 'times']);
  });

  it('keeps nothing of the recording it was timed to before', () => {
    // read again to an even beat, its rows still came in as the first recording had said them (25 Dec 2026)
    const say = 'The High Street at five past nine. The library at twelve minutes past. The station at twenty past.', items = ['High Street', 'Library', 'Station'];
    const before = pacePicture({ type: 'list', items, times: [5, 6, 20] }, 'Three stops, and nothing said of any.', 9);
    assert.equal(before.times, undefined);
    const again = pacePicture({ ...pacePicture({ type: 'list', items }, say, 9), times: [1, 2, 30] }, say, 9);
    assert.deepEqual(again.times, pacePicture({ type: 'list', items }, say, 9).times);
  });

  it('brings each in on its own word, however unevenly they are said', () => {
    // on one even beat the second row came in four seconds after it was read out, and the third two before (24 Dec 2026)
    const say = 'Parking is limited. The number twelve bus stops outside. The clinic is on the second floor, past the shop and the lifts, and somebody at the desk will tell you which chair to take. Bring your card.';
    const rows = [['Parking', 'Limited'], ['Number 12 bus', 'Outside'], ['Clinic', 'Second floor'], ['Bring', 'Your card']], seconds = 12;
    const said = spokenAt(rows.map((row) => row.join(' ')), say, seconds), at = times(pacePicture({ type: 'table', rows }, say, seconds), 4);
    for (const i of [0, 1, 2]) near(at[i], Math.max(0.3, said[i] - 0.25), 0.1, rows[i][0]);
    assert.ok(at[3] <= seconds - 0.9 && at[3] > at[2] + 3, `the last is in before the end, and not much before it is said: ${at}`);
    // the same for a list, a row of pictures and a flow
    for (const type of ['list', 'icons', 'flow']) {
      const items = ['Parking', 'Number 12 bus', 'Clinic', 'Your card'], picture = pacePicture({ type, items: type === 'list' ? items : items.map((label) => ({ icon: 'tick', label })) }, say, seconds);
      near(times(picture, 4)[1], said[1] - 0.25, 0.15, `the bus, in a ${type}`);
      near(times(picture, 4)[2], said[2] - 0.25, 0.15, `the clinic, in a ${type}`);
      assert.deepEqual(unpacedPicture(picture).times, undefined, 'and it can be timed again to another voice');
    }
  });

  it('keeps every item apart enough to be seen, in its order, whatever is said when', () => {
    const words = 'ant bee cow dog eel fox gnu hen'.split(' ');
    for (let round = 0; round < 400; round++) {
      let seed = round * 7919 + 13;
      const chance = () => (seed = (seed * 48271) % 2147483647) / 2147483647, count = 2 + Math.floor(chance() * 7), seconds = 2 + chance() * 14;
      let t = 0;
      const said = words.slice(0, count).map(() => { t += chance() * chance() * 5; return chance() < 0.3 || t > seconds ? null : t; });
      const at = times(fitTimes(said, seconds, { every: 1.4, start: 0.6 }), count), what = `${JSON.stringify(said)} over ${seconds}: ${at}`;
      assert.ok(at[0] >= 0.3 && at[0] <= 3.5, what);
      if (said.every((one) => one === null)) continue;
      const room = Math.min(0.45, (Math.max(0.3, seconds - 0.9) - 0.3) / (count - 1));
      at.forEach((one, i) => assert.ok(one <= Math.max(0.3, seconds - 0.9) + 0.16 && (i === 0 || one - at[i - 1] >= room - 0.11), what));
    }
  });

  it('tells apart labels that share a word by the words they do not share', () => {
    const say = 'If your meter has red numbers, or numbers after a decimal point, leave those out. Just the black ones.';
    const [red, black] = spokenAt(['Red numbers', 'Black numbers'], say, 6);
    near(red, 1, 0.5, 'red');
    assert.ok(black > 4.5, `"Black numbers" waits for "black", not the next "numbers": ${black}`);
  });

  it('keeps to the order on screen when the line names things in another order', () => {
    // "seven days" is said first, but the letter is drawn first: it comes in at once, and the others follow close
    const say = 'They gave you seven days from the date on the letter to pay it. That deadline was the tenth of November.';
    const picture = pacePicture({ type: 'flow', items: [{ icon: 'letter', label: 'Letter' }, { icon: 'clock', label: 'Seven days' }, { icon: 'money', label: 'Pay it' }] }, say, 5.6);
    assert.deepEqual([picture.start, picture.every], [0.3, 0.8]);
  });

  it('never leaves the last item waiting when the line ends, whatever was asked for', () => {
    // every: 3 over a nine second line would bring the fourth item in after the narrator has finished
    const say = 'Read the black numbers from left to right. Write down every digit, including any zeros at the start. Ignore anything in red, and anything after the decimal point.';
    const picture = pacePicture({ type: 'list', every: 3, items: ['Left to right', 'Keep the zeros', 'Skip the red digits', 'Stop at the dot'] }, say, 9.5);
    const at = times(picture, 4);
    assert.ok(at[3] <= 9.5 - 0.9, `the last item is in before the end: ${at}`);
    assert.ok(at[0] >= 0.3 && picture.every >= 0.45);
    near(at[0], 1.5, 1, 'left to right');
  });

  it('does not keep an empty picture waiting for a word said late', () => {
    const say = 'One small thing. To stop anyone making too many reels, it counts requests by internet address. That count is never written down, and it is gone within a day.';
    const picture = pacePicture({ type: 'icons', items: [{ icon: 'clock', label: 'Gone within a day' }] }, say, 9.76);
    assert.equal(picture.start, 3.5);
    assert.equal(pacePicture({ type: 'icons', items: [{ icon: 'tick', label: 'Free' }] }, "Does it cost anything? No. It's free.", 4.16).start, 2.3, 'on a short line, just past half way');
  });

  it('keeps the pace asked for when nothing is named, squeezed to fit the line', () => {
    const unnamed = [{ icon: 'star' }, { icon: 'heart' }, { icon: 'tick' }];
    assert.deepEqual(fitPace([null, null, null], 8, { every: 1.4, start: 0.6 }), { start: 0.6, every: 1.4 });
    assert.deepEqual(pacePicture({ type: 'icons', items: unnamed, every: 0.5, start: 1 }, 'Here are three nice things.', 6), { type: 'icons', items: unnamed, every: 0.5, start: 1 });
    const tight = pacePicture({ type: 'icons', items: unnamed }, 'Three things.', 3);
    assert.deepEqual([tight.start, tight.every], [0.6, 0.8], 'three items in a three second line');
    const tiny = fitPace([null, null, null, null, null, null, null, null], 2, { every: 1.4, start: 0.6 });
    assert.deepEqual(tiny, { start: 0.3, every: 0.5 }, 'never quicker than the eye can follow, even when there is no room');
  });

  it('gives a chat a steady beat with room for its typing dots', () => {
    const messages = [{ from: 'You', text: 'Milk?' }, { from: 'Friend', text: 'Just a splash.' }, { from: 'You', text: 'Coming up.' }];
    const long = pacePicture({ type: 'chat', messages }, 'Milk goes in last. We will not be taking questions on this. None at all, thank you.', 8);
    assert.deepEqual([long.start, long.every], [0.6, 1.8]);
    const short = pacePicture({ type: 'chat', messages }, 'Milk last.', 4);
    assert.deepEqual([short.start, short.every], [0.6, 1.3]);
    assert.ok(pacePicture({ type: 'chat', messages }, 'Milk.', 2).every >= 1, 'the dots always have time to show');
  });

  it('leaves pictures with nothing to time, and scenes with no recording, as they are', () => {
    for (const picture of [{ type: 'title', text: 'TEA' }, { type: 'big', text: '6' }, { type: 'sprite', rows: ['k'] }, { type: 'terminal', lines: ['$ ls'] }]) {
      assert.equal(pacePicture(picture, 'Tea.', 5), picture);
    }
    const list = { type: 'list', items: ['One', 'Two'] };
    assert.equal(pacePicture(list, 'One. Two.', 0), list);
    const raw = {
      format: 'pixelreel/1', title: 'T',
      scenes: [
        { title: 'A', caption: 'One, then two.', picture: list },
        { title: 'B', caption: 'Not recorded.', picture: list },
        { title: 'C', caption: 'No picture.' }
      ]
    };
    const paced = paceReel(raw, { clips: [{ text: 'One, then two.', file: 'a.mp3', seconds: 5 }, { text: 'No picture.', file: 'c.mp3', seconds: 4 }] });
    assert.deepEqual(Object.keys(paced.scenes[0].picture), ['type', 'items', 'start', 'every'], 'timed, from its caption when it has no say');
    assert.equal(paced.scenes[1].picture, list);
    assert.equal(paced.scenes[2], raw.scenes[2]);
    assert.deepEqual(raw.scenes[0].picture, { type: 'list', items: ['One', 'Two'] }, 'the reel it was given is not changed');
    assert.deepEqual(paceReel(raw, null), raw);
  });

  it("lands close to the timings set by hand on the site's own reels", () => {
    // those were set from word timings of the real recordings, so they say how good the guess is
    const usual = { list: 1.4, icons: 1.4, flow: 1.4, compare: 2, chat: 1.8 };
    let items = 0, off = 0;
    for (const name of readdirSync(new URL('../reels', import.meta.url))) {
      let reel, manifest;
      try {
        reel = JSON.parse(readFileSync(new URL(`../reels/${name}/reel.json`, import.meta.url), 'utf8'));
        manifest = JSON.parse(readFileSync(new URL(`../reels/${name}/audio/manifest.json`, import.meta.url), 'utf8'));
      } catch {
        continue;   // a reel.js reel
      }
      for (const scene of reel.scenes) {
        const { start, every, times: set, ...bare } = scene.picture ?? {};
        if (!usual[bare.type]) continue;
        const say = scene.say ?? scene.caption, clip = manifest.clips.find((c) => c.text === say);
        const paced = pacePicture(bare, say, clip.seconds);
        const count = bare.type === 'compare' ? 2 : (bare.items ?? bare.messages).length;
        for (let i = 0; i < count; i++) {
          const at = times(paced, count)[i];
          assert.ok(at <= Math.max(0.3, clip.seconds - 0.9) + 0.1, `${name}, ${scene.title}: item ${i + 1} arrives at ${at} of ${clip.seconds}`);
          off += Math.abs(at - (set?.[i] ?? (start ?? 0.6) + i * (every ?? usual[bare.type])));
          items++;
        }
      }
    }
    // plenty to compare with: 89 since the five examples left on cards became stages, whose moves are cued, not timed by hand (24 December 2026),
    // 97 since the home page's own reels went with its sections (11 December 2026), 178 before
    assert.ok(items >= 80, `${items}: there are plenty to compare with`);
    assert.ok(off / items < 0.65, `on average ${(off / items).toFixed(2)} seconds from where a person put them`);
  });
});

describe("timing a stage's moves to the voice", () => {
  // the Tube reel of 15 December 2026, scene 3, as its writer listed the moves: the count to 1863 last, though it is said first
  const TUBE_SAY = 'So in 1863, the first line opened, running under the ground between Paddington and Farringdon. The trains were pulled by steam engines.';
  const tube = (moves) => ({
    type: 'stage', place: 'station',
    things: [{ id: 'train', is: 'train', spot: 'left', label: 'Steam train' }, { id: 'clock', is: 'clock', spot: 'middle', up: true }, { id: 'crowd', is: 'person', spot: 'right', label: 'Passengers' }],
    moves
  });
  const TUBE_MOVES = [
    { do: 'arrive', who: 'train', cue: 'the first line opened' },
    { do: 'pulse', on: 'train', cue: 'steam engines' },
    { do: 'count', on: 'clock', to: 1863, cue: 'in 1863' }
  ];

  it('starts each move as its own cue is said, whatever order the moves are listed in', () => {
    const paced = paceStage(tube(TUBE_MOVES), TUBE_SAY, 8.08);
    const [arrive, pulse, count] = paced.moves.map((m) => m.at);
    assert.ok(count < 1, `the clock counts to 1863 as "in 1863" is said, at the start of the line, not after the steam engines at its end: ${count}`);
    near(arrive, 1.5, 0.4, 'the train comes in as "the first line opened" is said: Peter gets to it 1.9 seconds into "In 1863, the first line opened", not at 1.2');
    near(pulse, 6.5, 0.6, 'and steams as "steam engines" is said, at the end');
    assert.deepEqual(paced.moves.map(({ at: _, ...m }) => m), TUBE_MOVES, 'the moves stay as they were listed, with only their times set');
    const asSaid = paceStage(tube([TUBE_MOVES[2], TUBE_MOVES[0], TUBE_MOVES[1]]), TUBE_SAY, 8.08);
    assert.deepEqual(asSaid.moves.map((m) => m.at), [count, arrive, pulse], 'the same times as when they are listed in the order they are said');
  });

  it('takes a cue at its word: where it stands in the line as it is written, small words and all', () => {
    const said = (cues, say) => spokenAt(cues, say, 10, { inOrder: false }), at = (words, say) => 0.12 + spokenWords(say)[words].at * 9.58;
    const gas = "They'll need to turn your gas off for a short time, and to get into your property.";
    near(said(['get into your property'], gas)[0], at(13, gas), 0.01, 'at "get", not a second later at "property"');
    const tax = "You'll have to pay the rest of this year's Council Tax in one go.";
    near(said(['in one go'], tax)[0], at(11, tax), 0.01, 'made of small words alone, it was found nowhere');
    const party = 'Music must stop by eleven at night, and everybody must be out by half past.';
    near(said(['must be out'], party)[0], at(9, party), 0.01, 'the "must" of these words, not the first one');
    const help = "Go to GOV.UK and search for 'Get help from HMRC'.";
    near(said(['Go to GOV.UK'], help)[0], at(0, help), 0.01, 'an address is as many words in the cue as in the line');
    assert.deepEqual(said(['the moon'], gas), [null], 'one that is not there is still not found');
    near(said(['their property is safe'], gas)[0], at(16, gas), 0.01, 'and one not quite as it was written is found by the words that tell');
  });

  it('never leaves a stage empty for a word said late (a leaves reel, 23 Dec 2026)', () => {
    const say = 'Underneath, the leaf has yellow and orange colours that were there all summer. Now, with the green gone, you can finally see them.';
    const things = [{ id: 'tree', is: 'tree', spot: 'middle' }], moves = [{ do: 'arrive', who: 'tree', cue: 'finally see them' }, { do: 'glow', on: 'tree', cue: 'yellow and orange' }];
    const [arrive, glow] = paceStage({ type: 'stage', place: 'outside', things, moves }, say, 8).moves.map((m) => m.at);
    assert.ok(arrive < 1, `the tree comes in with the scene, not at its end: ${arrive}`);
    near(glow, 1.7, 0.7, 'and glows on its own words, not after they are gone');
    const [late] = paceStage({ type: 'stage', place: 'outside', things: [...things, { id: 'sun', is: 'sun', spot: 'left', up: true }], moves }, say, 8).moves.map((m) => m.at);
    assert.ok(late > 5, `with the sun there already, the tree waits for its word: ${late}`);
    const [soon] = paceStage({ type: 'stage', place: 'outside', things, moves: [{ do: 'arrive', who: 'tree', cue: 'the leaf has' }] }, say, 8).moves.map((m) => m.at);
    near(soon, 0.7, 0.3, 'and one named early comes on its word');
  });

  it('keeps a move listed after another it depends on waiting for it', () => {
    const say = 'A tick for the clock, then the train pulls in, and the clock strikes noon.';
    // the train must be there before anything happens to it, whatever is said first
    const [mark, arrive, count] = paceStage(tube([
      { do: 'mark', on: 'clock', with: 'tick', cue: 'A tick' },
      { do: 'arrive', who: 'train', cue: 'the train pulls in' },
      { do: 'count', on: 'clock', to: 12, cue: 'strikes noon' }
    ]), say, 6).moves.map((m) => m.at);
    assert.ok(mark < arrive && arrive < count, `${[mark, arrive, count]}`);
    const [arrives, steams] = paceStage(tube([
      { do: 'arrive', who: 'train', cue: 'the train pulls in' },
      { do: 'pulse', on: 'train', cue: 'A tick' }
    ]), say, 6).moves.map((m) => m.at);
    assert.ok(steams >= arrives + 0.2, `nothing happens to a thing before it arrives: ${[arrives, steams]}`);
    const [steamed, gone] = paceStage(tube([
      { do: 'pulse', on: 'train', cue: 'strikes noon' },
      { do: 'leave', who: 'train', cue: 'the train pulls in' }
    ]), say, 6).moves.map((m) => m.at);
    assert.ok(gone >= steamed + 0.2, `or after it has left: ${[steamed, gone]}`);
    // where things stand is worked out in the order the moves are listed: the walk to the right waits for whoever stands there to go
    const [left, walked] = paceStage(tube([
      { do: 'leave', who: 'crowd', cue: 'strikes noon' },
      { do: 'walk', who: 'train', to: 'right', cue: 'the train pulls in' }
    ]), say, 6).moves.map((m) => m.at);
    assert.ok(walked >= left + 0.2, `a walk waits for the spot it walks to: ${[left, walked]}`);
    const [first, second] = paceStage(tube([
      { do: 'say', who: 'crowd', text: 'Hooray', cue: 'strikes noon' },
      { do: 'say', who: 'crowd', text: 'At last', cue: 'A tick' }
    ]), say, 6).moves.map((m) => m.at);
    assert.ok(second >= first + 0.2, `a thing's later bubble takes the place of its earlier one, so it comes after it: ${[first, second]}`);
    const [call, answer] = paceStage(tube([
      { do: 'wave', from: 'crowd', to: 'train', cue: 'strikes noon' },
      { do: 'wave', from: 'train', to: 'crowd', cue: 'A tick' }
    ]), say, 6).moves.map((m) => m.at);
    assert.ok(answer >= call + 0.2, `a wave back runs under the one it answers, so it comes after it: ${[call, answer]}`);
    const [tick, steam] = paceStage(tube([
      { do: 'mark', on: 'clock', with: 'tick', cue: 'strikes noon' },
      { do: 'pulse', on: 'clock', cue: 'A tick' }
    ]), say, 6).moves.map((m) => m.at);
    assert.ok(steam < tick, `two moves on one thing that do not depend on each other each keep their own cue: ${[tick, steam]}`);
  });

  it('sets moves whose cues are said together a beat apart, in the order they are listed', () => {
    const [count, pulse] = paceStage(tube([
      { do: 'count', on: 'clock', to: 1863, cue: 'in 1863' },
      { do: 'pulse', on: 'train', cue: 'in 1863' }
    ]), TUBE_SAY, 8.08).moves.map((m) => m.at);
    near(pulse - count, 0.2, 0.01, 'one beat');
    // a cue said twice is the first time for the move listed first, and the second time for the next
    const [comes, again] = paceStage(tube([
      { do: 'arrive', who: 'train', cue: 'the train' },
      { do: 'pulse', on: 'clock', cue: 'the train' }
    ]), 'Here comes the train. Wait for it. Yes, here is the train.', 6).moves.map((m) => m.at);
    assert.ok(comes < 1.5 && again > 3, `${[comes, again]}`);
  });
});

describe('timing a reel made on somebody\'s own computer', () => {
  const things = [{ id: 'you', is: 'person' }, { id: 'pot', is: 'cup' }], say = 'First you walk over there, and much later on the pot begins to glow.';
  const reel = (moves, more = {}) => ({ title: 'T', scenes: [{ title: 'A', caption: 'A.', say, picture: { type: 'stage', place: 'plain', things, moves }, ...more }] });
  const manifest = { clips: [{ text: say, file: 'a.mp3', seconds: 8, said: [0.1, 0.4, 0.6, 1, 1.3, 1.6, 1.8, 2, 4, 4.4, 4.6, 5, 5.4, 6] }] };
  const walk = { do: 'walk', who: 'you', to: 'right', cue: 'walk over there' }, glow = { do: 'glow', on: 'pot', cue: 'begins to glow' };

  it('starts each move on its own word, as its narrator said it', () => {
    const { moves } = timedReel(reel([walk, glow]), manifest).scenes[0].picture;
    assert.deepEqual(moves.map(({ at }) => at), [0.4, 4.8]);
  });

  it('leaves every time that was set by hand, and moves nobody gave a cue', () => {
    const { moves } = timedReel(reel([{ ...walk, at: 3 }, glow]), manifest).scenes[0].picture;
    assert.deepEqual(moves.map(({ at }) => at), [3, 4.8]);
    for (const own of [reel([{ do: 'glow', on: 'pot' }]), reel([{ do: 'glow', on: 'pot', at: 2 }]), reel([], { picture: { type: 'list', items: ['Walk', 'Pot'], start: 1 } })]) assert.deepEqual(timedReel(own, manifest), own);
    const list = timedReel(reel([], { picture: { type: 'list', items: ['Walk', 'Pot'] } }), manifest).scenes[0].picture;
    assert.ok(Number.isFinite(list.start) || list.times, 'and a list with none is timed to its words');
  });

  it('changes nothing in a reel the service has timed, nor one with no voice', () => {
    const timed = paceReel(reel([walk, glow]), manifest);
    assert.deepEqual(timedReel(timed, manifest), timed);
    assert.deepEqual(timedReel(reel([walk, glow]), null), reel([walk, glow]));
  });

  // the player times nothing itself: two of these had no times at all, and their moves came up to 4.6 seconds from their words (30 Dec 2026)
  it("has every cue in the site's own recorded reels timed, close to its word", () => {
    let cued = 0;
    for (const name of readdirSync(new URL('../reels', import.meta.url))) {
      let raw, clips;
      try { [raw, { clips }] = ['reel.json', 'audio/manifest.json'].map((file) => JSON.parse(readFileSync(new URL(`../reels/${name}/${file}`, import.meta.url), 'utf8'))); } catch { continue; }
      for (const scene of raw.scenes) {
        const moves = scene.picture?.moves ?? [], line = scene.say ?? scene.caption, clip = clips.find(({ text }) => text === line);
        const words = spokenAt(moves.map((m) => m.cue ?? ''), line, clip?.seconds ?? 0, { inOrder: false, said: clip?.said });
        moves.forEach((m, i) => {
          if (!m.cue || !clip) return;
          cued++;
          assert.ok(Number.isFinite(m.at), `${name}, ${scene.title}: "${m.cue}" has no time (timedReel gives it)`);
          if (words[i] !== null) assert.ok(Math.abs(m.at - (words[i] - LEAD)) < 1.2, `${name}, ${scene.title}: "${m.cue}" comes at ${m.at}, and is said at ${words[i]}`);
        });
      }
    }
    assert.ok(cued >= 100, `${cued} cues`);
  });
});
