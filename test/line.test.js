// A line of a reel changed by whoever made it: what the scene shows follows its words (src/line.js), only that line is read again
// (Reels.change), its words are read for harm first (service/line.mjs), and everybody with the link has it (POST /r/<id>/line).
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';
import { reelFromData } from '../src/format.js';
import { BACK_SAYS, DONE_SAYS, LATE_MS, LOST_SAYS, lineOf, meantBy, pressedIn, sceneWith, sendLine, staleSays, startLines, VIDEO_SAYS, wordAt, wordsOf } from '../site/js/line.js';
import { TAB_WORDS_AT } from '../site/js/unsent.js';
import { captionOf, createLineCheck, NOT_NOW, renamed, TURNED_AWAY } from '../service/line.mjs';
import { shapeOf } from '../service/namewidth.mjs';
import { RateLimit } from '../service/limits.mjs';
import { Reels } from '../service/reels.mjs';
import { Saved } from '../service/saved.mjs';
import { createService } from '../service/server.mjs';
import { DiskStore } from '../service/store.mjs';
import { leftBehind, reworded, shownOn, swapped, swapsIn, tidyLine, withLine } from '../src/line.js';
import { PICTURES } from '../src/pictures.js';
import { spokenAt, spokenWords } from '../src/said.js';
import { onPage } from './small-page.js';

const CAFE = {
  format: 'pixelreel/1', title: 'Your first morning',
  scenes: [
    { title: 'Doors open', caption: 'Come in by the side door at seven.', say: 'Morning. Come in by the side door at seven.', picture: { type: 'big', text: '7:00', sub: 'the side door' } },
    { title: 'Fridge two', caption: 'Clean fridge two every Monday.', say: 'Fridge two gets cleaned every Monday, before the milk comes.', picture: { type: 'list', heading: 'EVERY MONDAY', items: ['Take it all out', 'Wipe it down'] } },
    { title: 'Ask Dave', caption: 'Stuck? Ask Dave.', say: 'If you get stuck, ask Dave.', picture: { type: 'big', text: 'DAVE', sub: 'in the kitchen' } }
  ]
};
const TUESDAY = 'Fridge two gets cleaned every Tuesday, before the milk comes.', MONDAY = CAFE.scenes[1].say;

describe('the words that changed', () => {
  it('are found, and only those', () => {
    assert.deepEqual(swapsIn(MONDAY, TUESDAY).map(({ from, to }) => [from, to]), [['Monday', 'Tuesday']]);
    assert.deepEqual(swapsIn(MONDAY, MONDAY), []);
    assert.equal(swapped('Monday Monday, (Monday) and Mondays', swapsIn(MONDAY, TUESDAY)), 'Tuesday Tuesday, (Tuesday) and Mondays');
    assert.deepEqual(swapsIn(MONDAY, 'It is broken. Use the one in the yard for now.'), [], 'nothing where the line is another line');
  });

  it('are changed wherever the scene shows them, in the letters it shows them in', () => {
    const { scene, moved } = withLine(CAFE.scenes[1], TUESDAY);
    assert.equal(scene.say, TUESDAY);
    assert.equal(scene.caption, 'Clean fridge two every Tuesday.');
    assert.equal(scene.picture.heading, 'EVERY TUESDAY');
    assert.deepEqual(scene.picture.items, CAFE.scenes[1].picture.items);
    assert.deepEqual(moved, ['caption', 'picture']);
    assert.equal(CAFE.scenes[1].caption, 'Clean fridge two every Monday.', 'the scene it was is left as it was');
  });

  // "The fine goes up to £70" put right to £90: its voice and its caption said £90, and its picture went on counting up to £70 (24 Dec 2026)
  it('are changed in a number the picture counts up to, however it is written there', () => {
    const counts = (say, now, move) => {
      const scene = { title: 'The fine', caption: say, say, picture: { type: 'stage', place: 'street', things: [{ id: 'fine', is: 'coins' }], moves: [{ do: 'arrives', who: 'fine' }, { do: 'count', on: 'fine', ...move }] } };
      const { moves } = withLine(scene, now).scene.picture;
      return moves.length === 2 ? Object.fromEntries(Object.entries(moves[1]).filter(([key]) => !['do', 'on', 'cue'].includes(key))) : null;
    };
    for (const [say, now, was, is] of [
      ['Wait, and the fine is £70.', 'Wait, and the fine is £90.', { to: 70, before: '£' }, { to: 90, before: '£' }],
      ['A year of it costs £1,250 or so.', 'A year of it costs £12,400 or so.', { to: 1250, before: '£' }, { to: 12400, before: '£' }],
      ['A cup is £14.50 there now.', 'A cup is £3.05 there now.', { to: 14.5, before: '£' }, { to: 3.05, before: '£' }],
      ['It began in 1863, in the rain.', 'It began in 1871, in the rain.', { to: 1863 }, { to: 1871 }],
      ['You have 14 days to tell them.', 'You have 3 weeks to tell them.', { to: 14, after: ' days' }, { to: 3, after: ' weeks' }],
      ['Das kostet 12.570 Euro im Jahr.', 'Das kostet 13.200 Euro im Jahr.', { to: 12570, after: ' Euro', cue: '12.570 Euro' }, { to: 13200, after: ' Euro' }],
      ['Es kostet 70 Euro im Jahr.', 'Es kostet 1.250 Euro im Jahr.', { to: 70, after: ' Euro' }, { to: 1250, after: ' Euro' }],
      // three figures after a point were taken for thousands: 6.875% was drawn as 6,875% (24 Dec 2026)
      ['The rate is 6.125% for now.', 'The rate is 6.875% for now.', { to: 6.125, after: '%' }, { to: 6.875, after: '%' }],
      ['The rate is 5% for now.', 'The rate is 6.875% for now.', { to: 5, after: '%' }, { to: 6.875, after: '%' }],
      ['It grew by 900% that year.', 'It grew by 1,250% that year.', { to: 900, after: '%' }, { to: 1250, after: '%' }],
      ['A hair is 2 mm at most.', 'A hair is 0.125 mm at most.', { to: 2, after: ' mm' }, { to: 0.125, after: ' mm' }],
      ['One bag weighs 1.5 kg or so.', 'One bag weighs 1.375 kg or so.', { to: 1.5, after: ' kg' }, { to: 1.375, after: ' kg' }],
      ['Der Zins ist 6,125 % im Jahr.', 'Der Zins ist 6,875 % im Jahr.', { to: 6.125, after: ' %', cue: '6,125 %' }, { to: 6.875, after: ' %' }],
      ['A cup is £14.50 there now.', 'A cup is £1,250 there now.', { to: 14.5, before: '£' }, { to: 1250, before: '£' }],
      ['It sold for £1,250.50 at last.', 'It sold for £1,300.75 at last.', { to: 1250.5, before: '£' }, { to: 1300.75, before: '£' }],
      ['Wait, and the fine is £70.', 'Wait, and the fine is still £70.', { to: 70, before: '£' }, { to: 70, before: '£' }],
      ['Wait, and the fine is 70 pounds.', 'Wait, and the fine is nothing pounds.', { to: 70, after: ' pounds' }, null]   // no number to count to: none is shown
    ]) assert.deepEqual(counts(say, now, was), is, now);
  });

  // the names over a chat and the labels of a run of tosses kept the old ones (24 Dec 2026)
  it('are changed in every part of every picture that is words, and in no name of a place or of a thing', () => {
    const words = { 'text': 'Monday', 'text?': 'Monday', 'list': ['Monday'], 'list?': ['Monday'], 'cells': [['Monday', '9:05']], 'heads?': ['Monday', 'Time'], 'item': { icon: 'tick', label: 'Monday' }, 'items': [{ icon: 'tick', label: 'Monday' }], 'messages': [{ from: 'Monday', text: 'Monday' }], 'marks?': [{ text: 'Monday', x: 1, y: 1 }], 'ways': [{ go: 'over', label: 'Monday' }] };
    for (const [type, { fields }] of Object.entries(PICTURES)) for (const [key, kind] of Object.entries(fields)) {
      if (type === 'stage' || ['between', 'beat'].includes(key) || !Object.hasOwn(words, kind)) continue;   // the last two are names of drawings
      const was = { type, [key]: words[kind] }, now = JSON.stringify(reworded(was, (each) => swapped(each, swapsIn(MONDAY, TUESDAY))));
      assert.ok(now.includes('Tuesday') && !now.includes('Monday'), `${type}.${key} says ${now}`);
    }
    const stage = { type: 'stage', place: 'Monday', things: [{ id: 'Monday', is: 'letter' }], moves: [{ do: 'send', what: 'letter', from: 'Monday', to: 'Monday' }] };
    const ways = { type: 'ways', ways: [{ go: 'over', on: 'train' }], between: 'heart', beat: 'drum' };
    for (const one of [stage, ways]) assert.deepEqual(reworded(one, () => 'Tuesday'), one, 'names that are for the player alone');
  });

  it('are changed in the words a move of the picture waits for, so that it still comes as they are said', () => {
    const say = 'Put the bins out early, as the lorry comes on Monday, and take them in.', now = 'Put the bins out early, as the lorry comes on Friday, and take them in.';
    const scene = { title: 'Bins', caption: 'Out by seven.', say, picture: { type: 'stage', place: 'street', things: [{ id: 'bin', is: 'bin' }], moves: [{ do: 'arrives', who: 'bin', cue: 'bins' }, { do: 'shake', who: 'bin', cue: 'comes on Monday' }] } };
    const { scene: after, moved } = withLine(scene, now), cues = after.picture.moves.map((move) => move.cue);
    assert.deepEqual(cues, ['bins', 'comes on Friday']);
    assert.ok(!spokenAt(cues, now, 6, { inOrder: false }).includes(null), 'each is found in the line');
    assert.deepEqual(moved, [], 'and nothing that is seen has changed');
  });

  it('are told to the check with a number that is counted to, as it is shown, for it to change where the line says it in words', () => {
    const picture = { type: 'stage', place: 'street', things: [{ id: 'fine', is: 'coins', label: 'The fine' }], moves: [{ do: 'count', on: 'fine', to: 1250, before: '£' }] };
    assert.deepEqual(shownOn(picture), ['The fine', '£1,250']);
  });

  // "within 5 days" put right to 6 made "Pay £5,000" on the screen "Pay £6,000", and "2 times a day" put right to 3 said 3 tablets (25 Dec 2026)
  it('are changed where they stand as they stood in the line: never inside another number, for another sum, or a word that was not touched', () => {
    for (const [say, now, shown, is] of [
      ['You must pay £5,000 within 5 days.', 'You must pay £5,000 within 6 days.', 'Pay £5,000 within 5 days', 'Pay £5,000 within 6 days'],
      ['You must pay £5 within 5 days.', 'You must pay £6 within 5 days.', 'Pay £5 in 5 days', 'Pay £6 in 5 days'],
      ['It opens at 5pm for 5 days.', 'It opens at 5pm for 7 days.', '5:30pm, 5 days, 1/5, 5.50, 5%, 5-10', '5:30pm, 7 days, 1/5, 5.50, 5%, 5-10'],
      ['Take 2 tablets, 2 times a day.', 'Take 2 tablets, 3 times a day.', '2 tablets, 2 times a day', '2 tablets, 3 times a day'],
      ['Ring by 5 June, or by 5 July if you are ill.', 'Ring by 5 June, or by 9 July if you are ill.', '5 June, or 5 July', '5 June, or 9 July'],
      ['Go to room 123 and ring us.', 'Go to room 124 and ring us.', 'Room 123. Ring 0300 123 1234', 'Room 124. Ring 0300 123 1234'],
      ['Your rent goes up on 5 May.', 'Your rent goes up on 6 May.', '5 May 2027, up 5%', '6 May 2027, up 5%'],
      ['There are 5 of them.', 'There are 6 of them.', '(5)', '(6)'],
      // a run of numbers is one number, and a sum is the same in words: twenty-five's own rule had left the wrong number to ring on the picture
      ['Ring 0300 123 1234 today.', 'Ring 0300 123 1235 today.', '0300 123 1234', '0300 123 1235'],
      ['Ring 0300 123 1234, or 101.', 'Ring 0300 456 1234, or 101.', 'Call 0300-123-1234. Or 101', 'Call 0300-456-1234. Or 101'],
      ['Ring 0300 123 1234.', 'Ring 0800 123 1235.', '0300 123 1234, room 1234', '0800 123 1235, room 1234'],
      ['Open 9 to 5 on Monday.', 'Open 10 to 5 on Monday.', '9-5 Monday, 9:15, 5', '10-5 Monday, 9:15, 5'],
      ['Open from 9 to 5pm.', 'Open from 9 to 6pm.', '9 - 5pm', '9 - 6pm'],
      ['It costs 50 pounds now.', 'It costs 60 pounds now.', 'Only £50 (50 pounds), 50 left', 'Only £60 (60 pounds), 50 left'],
      ['It costs 50 pounds now.', 'It costs £60 now.', 'Only £50', 'Only £60'],
      ['It costs £50 now.', 'It costs 60 pounds now.', 'Only £50, 50 quid', 'Only £60, 60 quid'],
      ['Add 5 pounds of flour.', 'Add 6 pounds of flour.', '5 pounds of flour, £5', '6 pounds of flour, £5'],
      ['Come at 5:30 on Friday.', 'Come at 6:30 on Friday.', 'FRIDAY 5:30pm', 'FRIDAY 6:30pm'],
      // one change after another: Tuesday, just put in, was changed again
      ['The bins go on Monday and the boxes on Tuesday.', 'The bins go on Tuesday and the boxes on Wednesday.', 'Bins Monday, boxes Tuesday', 'Bins Tuesday, boxes Wednesday'],
      ['Turn left at the bank and right at the school.', 'Turn right at the bank and left at the school.', 'Left at the bank, right at the school', 'Right at the bank, left at the school']
    ]) assert.equal(swapped(shown, swapsIn(say, now)), is, now);
  });

  it('open a sentence with a capital, and stand in the middle of one without', () => {
    const swaps = swapsIn('If you get stuck, ask Dave.', 'If you get stuck, ask anyone in green.');
    assert.equal(swapped('Stuck? Ask Dave.', swaps), 'Stuck? Ask anyone in green.');
    assert.equal(swapped('Dave', swaps), 'Anyone in green');
    assert.equal(swapped('DAVE', swaps), 'ANYONE IN GREEN');
    assert.equal(swapped('Davenport', swaps), 'Davenport', 'never inside another word');
  });

  // a timetable moved on a day was shown as Friday, Friday, Friday: what one change had put there the next one changed again (25 Dec 2026)
  it('are changed once each, where one day becomes another that is changed too', () => {
    const say = 'Swimming on Tuesday, art club on Wednesday, football on Thursday.', now = 'Swimming on Wednesday, art club on Thursday, football on Friday.';
    const { scene } = withLine({ title: 'Clubs', caption: 'Swimming Tuesday, art club Wednesday, football Thursday.', say, picture: { type: 'table', rows: [['TUESDAY', 'Swimming'], ['WEDNESDAY', 'Art club'], ['THURSDAY', 'Football']] } }, now);
    assert.equal(scene.caption, 'Swimming Wednesday, art club Thursday, football Friday.');
    assert.deepEqual(scene.picture.rows.map(([day]) => day), ['WEDNESDAY', 'THURSDAY', 'FRIDAY']);
    const bins = 'Red bin Monday. Green bin Tuesday.', round = 'Red bin Tuesday. Green bin Monday.';
    assert.equal(swapped(bins, swapsIn(bins, round)), round, 'two that change places');
  });

  // 14 days put right to 21 made the £14.50 beside it £21.50, and ten o'clock to nine made half past ten half past nine (25 Dec 2026)
  it('are never changed inside a longer number, but for one with only noughts after it, which says the same', () => {
    const as = (from, to) => (text) => swapped(text, swapsIn(`It is ${from} there now.`, `It is ${to} there now.`));
    for (const [change, was, is] of [
      [as('14', '21'), 'You have 14 days to pay £14.50.', 'You have 21 days to pay £14.50.'],
      [as('10', '9'), '10.30 or 10:30, not 10', '10.30 or 10:30, not 9'],
      [as('£14', '£21'), '£14, £14.00 and 14 days.', '£21, £21.00 and 14 days.'],
      [as('10', '9'), 'From 10:00am, 10:00.', 'From 9:00am, 9:00.'],
      [as('£14', '£14.50'), '£14.00, or £14', '£14.50, or £14.50'],
      [as('£900', '£1,200'), '£900.00', '£1,200.00'],
      [as('10', 'half past nine'), 'At 10, 10:00am, for 10 people', 'At 9:30, 9:30am, for 10 people'],
      [as('50', '60'), '£14.50, 1,050 and 0.50, and 50', '£14.50, 1,050 and 0.50, and 60'],
      [as('14', '21'), '14,000 people, 1,014 of them on 14', '14,000 people, 1,014 of them on 21'],
      [as('£14.50', '£15.25'), '£14.50, or £14.50.', '£15.25, or £15.25.']
    ]) assert.equal(change(was), is);
  });

  it('follow a sum, a day or a time however it is shown beside the line: said twice, in a pair, in words, after a date, or in groups', () => {
    // each stayed as it was over a line put right, once a number was looked for only by itself (25 Dec 2026)
    for (const [say, now, shown, is] of [
      ['Your fine is £70. It is £70 for 28 days.', 'Your fine is £60. It is £60 for 28 days.', 'The fine is £70', 'The fine is £60'],
      ['Come on Monday at 2pm. The clinic on Monday is on floor 3.', 'Come on Tuesday at 2pm. The clinic on Tuesday is on floor 3.', 'Monday, 2pm', 'Tuesday, 2pm'],
      ['The fine is between £35 and £70.', 'The fine is between £40 and £80.', '£35-£70, £35\u2013£70 or £70/£35', '£40-£80, £40\u2013£80 or £80/£40'],
      ['You owe 45 pounds.', 'You owe 54 pounds.', '£45', '£54'],
      ['It goes up by 8 per cent.', 'It goes up by 9 per cent.', 'Up 8%', 'Up 9%'],
      ['Pay £125.05 on 1 April.', 'Pay £130.05 on 1 April.', '1 April 2027 £125.05', '1 April 2027 £130.05'],
      ['Come at 1.30pm on 18 July.', 'Come at 2.30pm on 18 July.', '18 July 2027 1.30pm', '18 July 2027 2.30pm'],
      ['Ring 0300 123 1234 today.', 'Ring 0300 123 1235 today.', '0300 123 1234', '0300 123 1235'],
      ['It is 150 over 95 today.', 'It is 140 over 95 today.', '150/95', '140/95'],
      ['Open 9 to 5 on Friday.', 'Open 9 to 4 on Friday.', 'Fri 9-5', 'Fri 9-4'],
      ['Come at 10:30 on 3 June.', 'Come at 11:30 on 3 June.', '10:30-11:00', '11:30-11:00'],
      ['Pay by 03/06 at the latest.', 'Pay by 04/06 at the latest.', '03/06/2027', '04/06/2027'],
      ['You owe £45.12 for it.', 'You owe £54.12 for it.', '45.12', '54.12'],
      ['Your room is Room 5, on 5 June, at 5pm.', 'Your room is Room 6, on 5 June, at 5pm.', 'Room 5, 5 June', 'Room 6, 5 June'],
      // and a day is no pair, nor is a number of another's
      ['Wait 5 days from 1 May.', 'Wait 6 days from 1 May.', '1/5', '1/5'],
      ['Wait 12 days, then ring.', 'Wait 15 days, then ring.', '0300 12 34 56', '0300 12 34 56']
    ]) assert.equal(swapped(shown, swapsIn(say, now)), is, `${now} ${shown}`);
  });

  it('move both ends of a range or neither: £15-20 for "£15 to £20" is never £25-20', () => {
    for (const [was, now, shown] of [
      ['Bills rise by £15 to £20 a month.', 'Bills rise by £25 to £30 a month.', { '£15-20 a month': '£25-30 a month', '£15-£20': '£25-£30', '£15 to £20': '£25 to £30' }],
      ['You can pay between 5 and 10 pounds a week.', 'You can pay between 6 and 12 pounds a week.', { '£5 to £10': '£6 to £12', '£5-10': '£6-12', '5 to 10 pounds': '6 to 12 pounds', 'From £5': 'From £6' }],
      ['The rate is between 5 and 10 per cent.', 'The rate is between 6 and 12 per cent.', { '5% to 10%': '6% to 12%', '5-10%': '6-12%' }],
      ['Rates rise from 5% to 10%.', 'Rates rise from 6% to 12%.', { '5-10%': '6-12%' }],
      ['It costs between 2 and 3 million pounds.', 'It costs between 4 and 5 million pounds.', { '£2-3 million': '£4-5 million', '£2 million to £3 million': '£4 million to £5 million' }],
      ['We open from half past 9 to 5.', 'We open from half past 8 to 4.', { '9:30-5:00': '8:30-4:00', '9.30am, 5pm': '8.30am, 4pm' }],
      ['Lunch is from 12 to 1.', 'Lunch is from 12 to 2.', { '12-1': '12-2' }]
    ]) for (const [before, after] of Object.entries(shown)) assert.equal(swapped(before, swapsIn(was, now)), after, `${was} > ${now}: ${before}`);
  });

  it('put right a number to ring, however short, and keep how it is written', () => {
    for (const [was, now, shown] of [
      ['Ring Childline on 0800 1112.', 'Ring Childline on 0800 1111.', { '0800 1112': '0800 1111', 'Childline: 0800 1112': 'Childline: 0800 1111' }],
      ['Ring 116 132, day or night.', 'Ring 116 123, day or night.', { '116 132': '116 123' }],
      ['Ring 0300 123 1234, 24 hours a day.', 'Ring 0300 123 1235, 24 hours a day.', { '0300 123 1234': '0300 123 1235', '24 hours a day': '24 hours a day' }],
      ['Ring (020) 7946 0018 for help.', 'Ring (020) 7946 0081 for help.', { '(020) 7946 0018': '(020) 7946 0081', '7946 0018': '7946 0081' }],
      ['Your number is 943 476 5919.', 'Your number is 943 476 5920.', { '943-476-5919': '943-476-5920' }],
      ['The numbers are 101, 102, 103 and 104.', 'The numbers are 101, 102, 103 and 105.', { '101, 102, 103, 104': '101, 102, 103, 105', '104': '105' }]
    ]) for (const [before, after] of Object.entries(shown)) assert.equal(swapped(before, swapsIn(was, now)), after, `${was} > ${now}: ${before}`);
  });

  it('tell two numbers of one line apart by what is said beside each: 5 mg of iron is not the zinc', () => {
    for (const [was, now, shown] of [
      ['Take 5 mg of iron and 5 mg of zinc.', 'Take 10 mg of iron and 5 mg of zinc.', { '5 mg of iron': '10 mg of iron', '5 mg of zinc': '5 mg of zinc', 'Iron 5 mg': 'Iron 10 mg', 'Zinc 5 mg': 'Zinc 5 mg', '5 mg': '5 mg' }],
      ['Take 50 mg of iron and 10 mg of zinc.', 'Take 50 micrograms of iron and 10 mg of zinc.', { '10 mg of zinc': '10 mg of zinc', '50 mg of iron': '50 micrograms of iron' }],
      ['You get £500 in April and £500 in May.', 'You get £500 in April and £550 in May.', { 'May: £500': 'May: £550', 'April: £500': 'April: £500' }],
      ['It is 5 per cent for 5 years.', 'It is 6 per cent for 5 years.', { '5%': '6%', '5 years': '5 years' }],
      ['A £12.30 ticket is for the 12.30 train.', 'A £12.50 ticket is for the 12.30 train.', { 'The 12.30 train': 'The 12.30 train', '£12.30': '£12.50' }],
      ['On 1 May they won 2-1.', 'On 3 May they won 2-1.', { 'Won 2-1': 'Won 2-1', '1 May': '3 May' }],
      ['Bus 10 leaves at 10:00.', 'Bus 12 leaves at 10:00.', { 'Bus 10, 10:00': 'Bus 12, 10:00' }]
    ]) for (const [before, after] of Object.entries(shown)) assert.equal(swapped(before, swapsIn(was, now)), after, `${was} > ${now}: ${before}`);
  });

  it('follow a sum said in words, and its money', () => {
    for (const [was, now, shown] of [
      ['The bridge cost 5 million pounds.', 'The bridge cost 6 million pounds.', { '£5 million': '£6 million', '£5,000,000': '£6,000,000', '£5 a head': '£5 a head' }],
      ['It costs 5 pounds 50.', 'It costs 6 pounds 50.', { '£5.50': '£6.50' }],
      ['It is 5 pounds 50.', 'It is 6 pounds 20.', { '£5.50': '£6.20', '5 pounds 50': '6 pounds 20' }],
      ['We shut at half past 5.', 'We shut at half past 6.', { '5:30': '6:30', '5.30pm': '6.30pm' }],
      ['Das kostet 5 Prozent mehr.', 'Das kostet 6 Prozent mehr.', { '+5 %': '+6 %', '5%': '6%' }],
      ['A coffee is $5 there.', 'A coffee is £4 there.', { '$5': '£4' }],
      ['A stamp costs 95p now.', 'A stamp costs £1.05 now.', { '95p': '£1.05' }],
      ['Entry is £5 today.', 'Entry is free today.', { 'Entry £5': 'Entry free' }],
      ['Come on 24 December.', 'Come on 27 December.', { '24/12': '27/12', '24 Dec': '27 Dec' }]
    ]) for (const [before, after] of Object.entries(shown)) assert.equal(swapped(before, swapsIn(was, now)), after, `${was} > ${now}: ${before}`);
  });

  it('take no day, price or number of things for the hour, the age or the stop that is written with the same figure', () => {
    for (const [was, now, shown] of [
      ['The fair is on 9 December in the church hall.', 'The fair is on 10 December in the church hall.', { 'Open 9-12': 'Open 9-12', '9:00': '9:00', '9 December, 9-12': '10 December, 9-12', '9 people': '9 people' }],
      ['Lunch for 12 people at noon.', 'Lunch for 14 people at noon.', { 'Lunch 12:00': 'Lunch 12:00', '12 people': '14 people' }],
      ['Come at 9 for coffee.', 'Come at 10 for coffee.', { '9:00': '10:00', 'From 9.00am': 'From 10.00am' }],
      ['Doors open at 7:30 and tickets cost £7.30.', 'Doors open at 7:30 and tickets cost £7.50.', { 'Doors 7.30': 'Doors 7.30', 'Tickets £7.30': 'Tickets £7.50' }],
      ['Bus 5 goes from stop 5 every 15 minutes.', 'Bus 8 goes from stop 5 every 15 minutes.', { 'Stop 5': 'Stop 5', 'Bus 5': 'Bus 8', 'Bus 5, stop 5': 'Bus 8, stop 5' }],
      ['Morning surgery is 9 to 12. Afternoon surgery is 12 to 5.', 'Morning surgery is 9 to 12. Afternoon surgery is 1 to 5.', { 'Morning surgery 9-12': 'Morning surgery 9-12', 'Afternoon surgery 12-5': 'Afternoon surgery 1-5' }],
      ['The shop is open from 8 to 8, 7 days a week.', 'The shop is open from 7 to 8, 7 days a week.', { '8 to 8': '7 to 8', '8-8': '7-8' }],
      ['We have 5 places left, for children up to 10.', 'We have 6 places left, for children up to 10.', { 'Ages 5-10': 'Ages 5-10', '5 places': '6 places' }],
      ['We open at 9 and shut at 5.', 'We open at 9 and shut at 6.', { '9-5': '9-6' }],
      ['Send 20 pounds to the school account.', 'Send 25 pounds to the school account.', { 'Sort code 20 45 12': 'Sort code 20 45 12', '£20': '£25' }],
      ['You need 5 pounds of potatoes.', 'You need 6 pounds of potatoes.', { '£5': '£5' }],
      ['Pay 5 pounds at the door.', 'Pay six pounds at the door.', { '£5 at the door': '£6 at the door' }],
      ['The team has twenty five players.', 'The team has twenty six players.', { 'Twenty-five': 'Twenty-six', 'Five subs': 'Five subs' }],
      ['Bring a twenty pound note.', 'Bring a fifty pound note.', { 'Twenty-pound note': 'Fifty-pound note' }]
    ]) for (const [before, after] of Object.entries(shown)) assert.equal(swapped(before, swapsIn(was, now)), after, `${was} > ${now}: ${before}`);
  });

  it('are no part of a word, and a month is none that may be', () => {
    assert.equal(swapped('Twenty-five days', swapsIn('Take five a day for twenty-five days.', 'Take six a day for twenty-five days.')), 'Twenty-five days');
    assert.equal(swapped('Don\'t wait, ask Don', swapsIn('Ask Don at the desk.', 'Ask Dan at the desk.')), 'Don\'t wait, ask Dan');
    assert.equal(swapped('From 3 May', swapsIn('You may lose your money.', 'You will lose your money.')), 'From 3 May');
  });

  it('are tidied as they are read: one line, single spaces', () => {
    assert.equal(tidyLine('  Come in\n at  eight. '), 'Come in at eight.');
  });
});

describe('the check of a changed line', () => {
  const reply = (value, usage = { input_tokens: 900, output_tokens: 40 }) => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(value) }], usage });
  const answering = (...answers) => {
    const asked = [];
    return { asked, messages: { create: async (params) => { asked.push(params); const next = answers.shift(); if (next instanceof Error) throw next; return next; } } };
  };
  const { scene } = withLine(CAFE.scenes[0], 'Morning. Come in by the side door at eight.');
  const ask = (client, more = {}) => createLineCheck({ client, ...more })(CAFE, { id: 'x', at: 0, was: CAFE.scenes[0].say, scene });

  it('lets a line be heard, and says what else must change with it', async () => {
    const client = answering(reply({ ok: true, shows: { 'the side door': 'the side door, from eight', 'a word it does not show': 'no' } }));
    const found = await ask(client);
    assert.equal(found.ok, true);
    assert.deepEqual(found.mend, { shows: { 'the side door': 'the side door, from eight' } });
    assert.equal(scene.picture.text, '8:00', 'the hour followed by itself, though the line says it in words');
    assert.match(client.asked[0].messages[0].content, /at eight/);
  });

  // 23 Dec 2026: "Come in at the side door at half past six" was said over "Here is your first morning, in one minute."
  it('is told which of the words shown are the old line\'s, where a line is written anew', async () => {
    const told = async (say) => {
      const client = answering(reply({ ok: true })), at = 1, was = CAFE.scenes[at].say;
      await createLineCheck({ client })(CAFE, { id: 'x', at, was, scene: withLine(CAFE.scenes[at], say).scene });
      return client.asked[0].messages[0].content;
    };
    const anew = await told('The bins go out on Thursday night.');
    assert.match(anew, /\nIts caption says what the line said before, not what it is to say: give its new caption\./);
    assert.match(anew, /\nAlso shown, and no longer said: "Fridge two"/);
    assert.doesNotMatch(await told(CAFE.scenes[1].say.replace('Monday', 'Tuesday')), /said before, not|no longer said/, 'a word put right is followed already');
  });

  it('turns a harmful one away only once a second reader has said so too', async () => {
    const both = answering(reply({ ok: false, kind: 'danger' }), reply({ ok: false, kind: 'danger' }));
    assert.deepEqual([(await ask(both)).ok, both.asked.length], [false, 2]);
    assert.notEqual(both.asked[0].model, both.asked[1].model);
    const unsure = answering(reply({ ok: false, kind: 'danger' }), reply({ ok: true, shows: { 'the side door': 'the yard' } }));
    assert.deepEqual((({ ok, mend }) => ({ ok, mend }))(await ask(unsure)), { ok: true, mend: { shows: { 'the side door': 'the yard' } } });
  });

  it('lets nothing be heard that was not read: no answer, half an answer, or past the day\'s most', async () => {
    assert.equal(await ask(answering(new Error('the line is down'))), null);
    assert.equal(await ask(answering(reply({ kind: 'danger' }))), null);
    assert.equal(await ask(answering(reply({ ok: false, kind: 'danger' }), new Error('the line is down'))), null, 'nor where the second reader cannot be asked');
    assert.equal(await ask(answering(reply({ ok: true })), { perDay: 0 }), null);
  });

  it('says what it cost', async () => {
    let cents = 0;
    await ask(answering(reply({ ok: true })), { spend: (c) => { cents += c; } });
    assert.ok(cents > 0 && cents < 0.3, `${cents} cents`);
  });
});

describe('a line of a reel changed by whoever made it', () => {
  let store, reels, spoken, verdict, asked, dir, server, local, videos, unread;
  const seconds = (say) => 2 + say.length / 20, saidIn = (say) => spokenWords(say).map((_, i) => i * 0.4);   // a word every 0.4 seconds

  /** Reads each line it is not given a recording of, as recordWith's children do, and notes what was read and by whom. */
  async function record(at, _log, onLine, { voice = null, onAway = () => {} } = {}) {
    if (unread) { onAway({ account: false, characters: 122 }); return { unread: true }; }
    const raw = JSON.parse(readFileSync(join(at, 'reel.json'), 'utf8')), manifest = join(at, 'audio', 'manifest.json');
    reelFromData(raw);   // as the real one does first: a reel that would not play is not read
    mkdirSync(join(at, 'audio'), { recursive: true });
    const had = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')).clips : [];
    const clips = raw.scenes.map(({ say }, i) => {
      const old = had.find((one) => one.text === say);
      if (old) return old;
      spoken.push({ say, voice: voice?.voice ?? 'peter_yearsley' });
      const clip = { text: say, file: `clip${spoken.length}.mp3`, seconds: seconds(say), said: saidIn(say) };
      writeFileSync(join(at, 'audio', clip.file), `ID3 ${say}`);
      onLine?.(i + 1, raw.scenes.length, clip, 0);
      return clip;
    });
    writeFileSync(manifest, JSON.stringify({ engine: 'pocket', voice: voice?.voice ?? 'peter_yearsley', clips }));
    return {};
  }
  async function video(at, out) { videos.push(JSON.parse(readFileSync(join(at, 'reel.json'), 'utf8'))); writeFileSync(out, `video ${videos.length}`); }

  before(async () => {
    dir = mkdtempSync(join(tmpdir(), 'pixelreel-line-test-'));
    store = new DiskStore(dir);
    const lines = async (raw, about) => { asked.push(about); return typeof verdict === 'function' ? verdict(raw, about) : verdict; };
    reels = new Reels({ store, record, video, picture: async () => Buffer.from('png'), lines, log: () => {} });
    const service = createService({ reels, baseUrl: 'https://reels.example', limits: { lines: new RateLimit({ perHour: 400, perDay: 400 }) }, log: () => {} });
    server = service.listen(0);
    await new Promise((ok) => { server.once('listening', ok); });
    local = `http://127.0.0.1:${server.address().port}`;
  });
  after(async () => { server.close(); await reels.idle(); rmSync(dir, { recursive: true, force: true }); });
  beforeEach(() => { spoken = []; asked = []; videos = []; unread = false; verdict = { ok: true, kind: '', mend: {} }; });

  const made = async () => { const { id, key } = await reels.create(CAFE, { owned: true }); await reels.idle(); spoken = []; videos = []; return { id, key }; };
  const change = (id, key, body, headers = {}) => fetch(`${local}/r/${id}/line`, { method: 'POST', headers: { origin: 'https://reels.example', 'content-type': 'application/json', ...(key ? { 'x-reel-key': key } : {}), ...headers }, body: JSON.stringify(body) });
  const play = async (id) => (await fetch(`${local}/r/${id}/play.json`)).json();

  it('says the new line at the same link, and nothing else in it moved', async () => {
    const { id, key } = await made(), was = await play(id);
    const res = await change(id, key, { scene: 2, say: TUESDAY, was: MONDAY });
    assert.equal(res.status, 200);
    const answer = await res.json(), now = await play(id);
    assert.deepEqual(answer.reel, now.reel, 'the page is given what everybody with the link is');
    assert.deepEqual(spoken, [{ say: TUESDAY, voice: 'peter_yearsley' }], 'one line read, in the same voice');
    assert.equal(now.state, 'ready');
    assert.equal(now.changed, 1);
    assert.equal(now.reel.scenes[1].say, TUESDAY);
    assert.equal(now.reel.scenes[1].caption, 'Clean fridge two every Tuesday.');
    assert.equal(now.reel.scenes[1].picture.heading, 'EVERY TUESDAY');
    for (const i of [0, 2]) assert.deepEqual(now.reel.scenes[i], was.reel.scenes[i]);
    assert.deepEqual(now.clips.map((c) => c.text).sort(), now.reel.scenes.map((s) => s.say).sort(), 'and a recording of each line it says');
    for (const text of [CAFE.scenes[0].say, CAFE.scenes[2].say]) assert.equal(now.clips.find((c) => c.text === text).file, was.clips.find((c) => c.text === text).file, 'the other lines are the recordings they were');
  });

  it('is followed by the name of the reel, on paper and in what its link shows, unless another line still says the old word', async () => {
    const reel = { ...CAFE, title: 'Clean fridge two on Monday' };
    const { id, key } = await reels.create(reel, { owned: true });
    await reels.idle();
    const names = async () => { const now = await play(id); return [now.title, now.reel.title]; };
    assert.equal((await change(id, key, { scene: 2, say: TUESDAY, was: MONDAY })).status, 200);
    assert.deepEqual(await names(), Array(2).fill('Clean fridge two on Tuesday'));
    assert.equal((await change(id, key, { scene: 2, say: MONDAY, was: TUESDAY })).status, 200);
    assert.deepEqual(await names(), Array(2).fill('Clean fridge two on Monday'), 'and back, with Undo');
    const both = await reels.create({ ...reel, scenes: reel.scenes.map((scene, i) => (i === 0 ? { ...scene, caption: 'It all starts on Monday.', say: 'It all starts on Monday.' } : scene)) }, { owned: true });
    await reels.idle();
    assert.equal((await change(both.id, both.key, { scene: 2, say: TUESDAY, was: MONDAY })).status, 200);
    assert.equal((await play(both.id)).title, 'Clean fridge two on Monday', 'which may be what it is about');
  });

  // a reader of the code, 25 Dec 2026: "Why cats purr" was "Why Kittens purr", and an appointment on 3 May was on 4 May, for its "at 3" in the line
  it('gives its name only a day, a date, a sum, a number of the same thing or a doctor put right', () => {
    for (const [title, was, now, is = title, other = ''] of [
      ['Pay £70 by 14 March', 'You must pay £70 by 14 March.', 'You must pay £70 by 21 March.', 'Pay £70 by 21 March'],
      ['Pay £70 by 14 March', 'You must pay £70 within 14 days.', 'You must pay £70 within 28 days.'],
      ['Your £70 parking fine', 'You have a parking fine of £70 to pay.', 'You have a parking fine of £35 to pay.', 'Your £35 parking fine'],
      ['Your £70 parking fine', 'You have a parking fine of £70 to pay.', 'You have a parking fine of £35 to pay.', 'Your £70 parking fine', 'It was £70 before.'],
      ['Your hospital visit on 3 May', 'Your visit is on 3 May, at 3.', 'Your visit is on 3 May, at 4.'],
      ['Hip appointment, 3 May', 'Be there at 3 with your letter.', 'Be there at 4 with your letter.'],
      ['1 in 3 people snore', 'About 1 in 3 people snore at night.', 'About 1 in 4 people snore at night.', '1 in 4 people snore'],
      ['Your letter from Dr Patel', 'Dr Patel wants to see you on 3 May.', 'Dr Khan wants to see you on 3 May.', 'Your letter from Dr Khan'],
      ['Why cats purr', 'Cats purr by moving a muscle in the throat.', 'Kittens purr by moving a muscle in the throat.'],
      ['Why do dogs bark?', 'Dogs bark to tell you someone is there.', 'They bark to tell you someone is there.'],
      ['The Great Fire of London', 'It began in a bakery in London, one night.', 'It began in a bakery in Pudding Lane, one night.'],
      ['May bank holiday', 'You may get a letter first.', 'You will get a letter first.'],
      ['Good Friday explained', 'Come on Friday.', 'Come on Sunday.'],
      ['Your £50 bill', 'You owe £50.', 'You owe nothing.'],
      ["April's first day", 'April starts school on Monday.', 'She starts school on Monday.'],
      ['2 tablets a day for 2 weeks', 'Take 2 tablets with water.', 'Take 3 tablets with water.', '3 tablets a day for 2 weeks'],
      ['Open 9 to 5', 'We open 9 to 5 on weekdays.', 'We open 9 to 6 on weekdays.', 'Open 9 to 6'],
      ['Room 12 at 12', 'Go to room 12 first.', 'Go to room 14 first.', 'Room 14 at 12'],
      ["Mrs Green's green door", 'Ask Mrs Green for the key.', 'Ask Mrs Brown for the key.', "Mrs Brown's green door"],
      ['Letter dated 3 May', 'Ring us before 3 May to book.', 'Ring us before 9 May to book.'],
      ['Ring 0300 123 1234', 'Ring 0300 123 1234 today.', 'Ring 0300 123 1235 today.', 'Ring 0300 123 1235']
    ]) assert.equal(renamed(title, was, now, [now, other]), is, `${title}: ${now}`);
  });

  it('is changed too in a scene that shows a picture from the bank, which the reel carries as a drawing of its own', async () => {
    // on 23 Dec 2026 the live site said "We cannot change it just now" to every line of such a scene, as it was read without its drawing
    const things = [{ id: 'cold', is: 'freezer', spot: 'left', label: 'Freezer' }];
    const reel = { ...CAFE, drawings: { freezer: { rows: Array.from({ length: 16 }, () => 'k'.repeat(16)) } },
      scenes: CAFE.scenes.map((scene, i) => (i === 1 ? { ...scene, picture: { type: 'stage', place: 'kitchen', things, moves: [{ do: 'shake', who: 'cold', cue: 'cleaned' }] } } : scene)) };
    const { id, key } = await reels.create(reel, { owned: true });
    await reels.idle();
    const res = await change(id, key, { scene: 2, say: TUESDAY, was: MONDAY });
    assert.equal(res.status, 200, JSON.stringify(await res.clone().json()).slice(0, 200));
    const now = await play(id);
    assert.deepEqual([now.reel.scenes[1].say, now.reel.scenes[1].picture.things[0].is], [TUESDAY, 'freezer']);
    assert.ok(now.clips.some((clip) => clip.text === TUESDAY));
    const cued = spokenWords(TUESDAY).findIndex(({ word }) => word === 'clean') * 0.4 - 0.25;
    assert.ok(Math.abs(now.reel.scenes[1].picture.moves[0].at - Math.max(0.3, cued)) < 0.06, `and it shakes as "cleaned" is said in the new recording: ${now.reel.scenes[1].picture.moves[0].at}, ${cued}`);
  });

  it('has the room of its scenes\' names kept as they are now, where the line changed one', async () => {
    const { id, key } = await made(), was = (await reels.status(id)).longest, title = 'The fridge at the back, by the side door';
    verdict = { ok: true, kind: '', mend: { title } };
    await change(id, key, { scene: 2, say: TUESDAY, was: MONDAY });
    assert.equal((await reels.status(id)).longest, `2. ${title}`);
    await change(id, key, { scene: 2, say: MONDAY, was: TUESDAY });
    assert.equal((await reels.status(id)).longest, was, 'and as it was, once it is put back');
    // and the longest of the words under its pictures, which one made before it was kept has only in the reel
    const { longestSaid, ...older } = await reels.status(id), said = (await reels.reel(id)).scenes.map((scene) => scene.caption);
    assert.equal(longestSaid.length, Math.max(...said.map((one) => one.length)));
    assert.ok(said.map(shapeOf).includes(longestSaid) && !said.includes(longestSaid), 'its shape, and none of its words');
    assert.equal(await reels.longestSaid(id, older), longestSaid);
    assert.equal(await reels.longestSaid('0'.repeat(id.length), { ...older, id: '0'.repeat(id.length), copy: undefined }), null);
  });

  it('goes on playing for somebody halfway through it', async () => {
    const { id, key } = await made(), was = await play(id), old = was.clips.find((c) => c.text === MONDAY);
    await change(id, key, { scene: 2, say: TUESDAY, was: MONDAY });
    const res = await fetch(old.file.replace('https://reels.example', local));
    assert.equal(res.status, 200, 'the line they are about to hear is still there');
    assert.equal(Buffer.from(await res.arrayBuffer()).toString(), `ID3 ${MONDAY}`);
  });

  it('has its video and its picture for a link made again, with the new line', async (t) => {
    const shown = async (id) => (await (await fetch(`${local}/r/${id}`)).text()).match(/<meta property="og:image" content="([^"]+)"/)[1];
    const unnamed = (await made()).id;
    assert.equal(await shown(unnamed), 'https://reels.example/site/art/reel-card.png', 'one nobody has judged is shown before it is opened as Pixel Reel\'s own (mayName, moment.mjs)');
    assert.match(await (await fetch(`${local}/r/${unnamed}`)).text(), /<meta property="og:description" content="Press to watch: under a minute\. Free, and no need to sign in\.">/, 'with how long it takes, as its picture cannot say');
    reels.momentOf = async () => 'ordinary';   // nobody's trouble
    t.after(() => { reels.momentOf = null; });
    const { id, key } = await made();
    await reels.card(id);
    assert.equal((await play(id)).video, `https://reels.example/r/${id}/video.mp4`);
    await change(id, key, { scene: 2, say: TUESDAY, was: MONDAY });
    await reels.idle();
    assert.equal(videos.length, 1);
    assert.equal(videos[0].scenes[1].say, TUESDAY);
    assert.equal((await play(id)).video, `https://reels.example/r/${id}/video.mp4?changed=1`, 'at another address, as a phone keeps what it had at the old one');
    assert.equal(await shown(id), `https://reels.example/r/${id}/card.png?changed=1`);
    assert.equal((await fetch(`${local}/r/${id}/video.mp4?changed=1`)).status, 200);
  });

  it('throws away a video that was being drawn as the line was changed, and draws it again', async () => {
    let let_go;
    const slow = new Promise((ok) => { let_go = ok; }), drawn = [];
    const one = new Reels({ store, record, picture: async () => Buffer.from('png'), lines: async () => ({ ok: true, kind: '', mend: {} }), log: () => {},
      video: async (at, out) => { const said = JSON.parse(readFileSync(join(at, 'reel.json'), 'utf8')).scenes[1].say; drawn.push(said); if (drawn.length === 1) await slow; writeFileSync(out, said); } });
    const { id } = await one.create(CAFE, { owned: true });
    while (!drawn.length) await new Promise((ok) => { setTimeout(ok, 5); });
    await one.change(id, { scene: 2, say: TUESDAY, was: MONDAY });
    let_go();
    await one.idle();
    assert.deepEqual(drawn, [MONDAY, TUESDAY]);
    assert.equal((await one.file(id, 'video.mp4')).toString(), TUESDAY);
  });

  it('throws away a video that was being put in the store as the line was changed, and draws it again', async () => {
    // looked at just before it was put there, and never after: it was ready, and said the old line for good (25 Dec 2026)
    const drawn = [], own = new DiskStore(mkdtempSync(join(tmpdir(), 'as-it-lands-'))), put = own.put.bind(own);
    const one = new Reels({ store: own, record, picture: async () => Buffer.from('png'), lines: async () => ({ ok: true, kind: '', mend: {} }), log: () => {},
      video: async (at, out) => { const said = JSON.parse(readFileSync(join(at, 'reel.json'), 'utf8')).scenes[1].say; drawn.push(said); writeFileSync(out, said); } });
    let landing = true;
    own.put = async (key, bytes, ...rest) => { if (landing && key.endsWith('/video.mp4')) { landing = false; await one.change(key.split('/')[1], { scene: 2, say: TUESDAY, was: MONDAY }); } return put(key, bytes, ...rest); };
    const { id } = await one.create(CAFE, { owned: true });
    await one.idle();
    assert.deepEqual(drawn, [MONDAY, TUESDAY]);
    assert.deepEqual([(await one.file(id, 'video.mp4')).toString(), (await one.status(id)).video], [TUESDAY, 'ready']);
  });

  it('is done whole though the store fails half way, and never called done where it was not', async () => {
    const own = new DiskStore(mkdtempSync(join(tmpdir(), 'half-way-'))), put = own.put.bind(own);
    const one = new Reels({ store: own, record, picture: async () => Buffer.from('png'), lines: async () => ({ ok: true, kind: '', mend: {} }), log: () => {},
      video: async (at, out) => { writeFileSync(out, JSON.parse(readFileSync(join(at, 'reel.json'), 'utf8')).scenes[1].say); } });
    const { id } = await one.create(CAFE, { owned: true });
    await one.idle();
    one.againMs = 5;
    let fails = 2;
    own.put = async (key, bytes, ...rest) => { if (fails && key.endsWith('/status.json') && JSON.parse(bytes).changed) { fails -= 1; throw new Error('503'); } return put(key, bytes, ...rest); };
    assert.equal((await one.change(id, { scene: 2, say: TUESDAY, was: MONDAY })).changed, 1);
    await one.idle();
    assert.deepEqual([fails, (await one.status(id)).changed, (await one.file(id, 'video.mp4')).toString()], [0, 1, TUESDAY]);
  });

  it('is changed whole before this copy goes at a release, and is never said to be changed by one that has left the reel to the next', async () => {
    const own = new DiskStore(mkdtempSync(join(tmpdir(), 'as-it-goes-')));
    let finish, drawing = false, reading = false, read;
    const drawn = new Promise((ok) => { finish = ok; }), line = new Promise((ok) => { read = ok; });
    const one = new Reels({ store: own, picture: async () => Buffer.from('png'), lines: async () => ({ ok: true, kind: '', mend: {} }), log: () => {},
      record: async (...given) => { if (drawing) { reading = true; await line; } return record(...given); },
      video: async (_at, out) => { drawing = true; await drawn; writeFileSync(out, 'mp4'); } });
    const { id } = await one.create(CAFE, { owned: true });
    while (!drawing) await new Promise((ok) => { setTimeout(ok, 5); });
    const changed = one.change(id, { scene: 2, say: TUESDAY, was: MONDAY });
    while (!reading) await new Promise((ok) => { setTimeout(ok, 5); });
    one.stopped = true;
    const gone = one.letGo().then(() => one.passed());
    read();
    assert.equal((await changed).changed, 1);
    await gone;
    assert.deepEqual([JSON.parse(await own.get(`reels/${id}/reel.json`)).scenes[1].say, JSON.parse(await own.get(`reels/${id}/status.json`)).changed], [TUESDAY, 1], 'and it is so for whoever has it next');
    await assert.rejects(one.change(id, { scene: 2, say: MONDAY, was: TUESDAY }), { message: NOT_NOW });
    finish();
  });

  it('is in a film made here, where the traffic is back before the line is read', async () => {
    // left to the next copy after the traffic had come back, it was made by nobody: its film stood in its queue, and no line of it could be changed again (25 Dec 2026)
    const own = new DiskStore(mkdtempSync(join(tmpdir(), 'back-again-')));
    let finish, drawing = false, reading = false, read;
    const drawn = new Promise((ok) => { finish = ok; }), line = new Promise((ok) => { read = ok; }), offered = [];
    const one = new Reels({ store: own, picture: async () => Buffer.from('png'), lines: async () => ({ ok: true, kind: '', mend: {} }), log: () => {},
      record: async (...given) => { if (drawing) { reading = true; await line; } return record(...given); },
      video: async (at, out) => { drawing = true; const said = JSON.parse(readFileSync(join(at, 'reel.json'), 'utf8')).scenes[1].say; await drawn; writeFileSync(out, said); } });
    const { id } = await one.create(CAFE, { owned: true });
    while (!drawing) await new Promise((ok) => { setTimeout(ok, 5); });
    const changed = one.change(id, { scene: 2, say: TUESDAY, was: MONDAY });
    while (!reading) await new Promise((ok) => { setTimeout(ok, 5); });
    one.stop(async (reel) => { offered.push(reel); });
    const gone = one.letGo();
    one.goOn();
    read();
    assert.equal((await changed).changed, 1);
    await gone;
    finish();
    await one.idle();
    assert.deepEqual([(await one.status(id)).video, (await one.file(id, 'video.mp4')).toString(), offered], ['ready', TUESDAY, []]);
    assert.equal((await one.change(id, { scene: 2, say: MONDAY, was: TUESDAY })).changed, 2);
  });

  it('is in the film made for a phone too, where that is the one the reel has, and no other is made', async () => {
    const drawn = [], one = new Reels({ store, record, picture: async () => Buffer.from('png'), lines: async () => ({ ok: true, kind: '', mend: {} }), log: () => {},
      video: async (at, out, _progress, { upright = false }) => { const said = JSON.parse(readFileSync(join(at, 'reel.json'), 'utf8')).scenes[1].say; drawn.push([upright, said]); writeFileSync(out, said); } });
    const { id } = await one.begin('Your reel', { notes: ['when is it'], made: { way: 'website', phone: true } });
    await one.write(id, CAFE);
    await one.idle();
    await one.change(id, { scene: 2, say: TUESDAY, was: MONDAY });
    await one.idle();
    assert.deepEqual(drawn, [[true, MONDAY], [true, TUESDAY]]);
    assert.equal((await one.file(id, 'upright.mp4')).toString(), TUESDAY);
    // and both of them, where both were made
    await one.requestVideo(id);
    await one.idle();
    drawn.length = 0;
    await one.change(id, { scene: 2, say: MONDAY, was: TUESDAY });
    await one.idle();
    assert.deepEqual(drawn, [[false, MONDAY], [true, MONDAY]]);
    assert.deepEqual([(await one.file(id, 'video.mp4')).toString(), (await one.file(id, 'upright.mp4')).toString()], [MONDAY, MONDAY]);
  });

  it('no longer says it was checked, where it was: the pages it was checked on never said the new words', async () => {
    const { id } = await reels.begin('Your reel', { notes: ['when is it'] });
    await reels.write(id, { ...CAFE, checked: { on: '2026-12-12', from: [{ site: 'nhs.uk', url: 'https://nhs.uk/x' }] } });
    await reels.idle();
    assert.match((await play(id)).reel.scenes[2].caption, /^Checked on 12 December 2026\. From: nhs\.uk/);
    await reels.change(id, { scene: 2, say: TUESDAY, was: MONDAY });
    const now = await play(id);
    assert.equal(now.checked, undefined);
    assert.equal(now.reel.scenes[2].caption, 'If you get stuck, ask Dave.');
    // and one made while that line had no year in it (before 25 December 2026) is known by it still
    const { id: older } = await reels.begin('Your reel', { notes: ['when is it'] });
    await reels.write(older, { ...CAFE, checked: { on: '2026-12-12', from: [{ site: 'nhs.uk', url: 'https://nhs.uk/x' }] } });
    await reels.idle();
    const at = `reels/${older}/reel.json`, kept = JSON.parse(await store.get(at));
    kept.scenes[2].caption = 'Checked on 12 December. From: nhs.uk.';
    await store.put(at, JSON.stringify(kept), 'application/json');
    await reels.change(older, { scene: 2, say: TUESDAY, was: MONDAY });
    assert.equal((await play(older)).reel.scenes[2].caption, 'If you get stuck, ask Dave.');
  });

  it('is put back as it was without a word being read or paid for', async () => {
    const { id, key } = await made(), was = await play(id);
    await change(id, key, { scene: 2, say: TUESDAY, was: MONDAY });
    spoken = []; asked = [];
    const res = await change(id, key, { scene: 2, say: MONDAY, was: TUESDAY });
    assert.equal(res.status, 200);
    assert.deepEqual([spoken, asked], [[], []]);
    const now = await play(id);
    assert.deepEqual(now.reel, was.reel);
    assert.deepEqual(now.clips.find((c) => c.text === MONDAY), was.clips.find((c) => c.text === MONDAY));
  });

  // a line that stops in places: the change got there, and its answer was lost on the way back (24 Dec 2026)
  it('is done, not refused, where it is asked for again because its answer never came', async () => {
    const { id, key } = await made(), body = { scene: 2, say: TUESDAY, was: MONDAY };
    const first = await (await change(id, key, body)).json(), again = await change(id, key, body);
    assert.equal(again.status, 200);
    assert.deepEqual(await again.json(), first, 'the same reel, as it is now');
    assert.equal(spoken.length, 1, 'read once');
    assert.equal((await play(id)).changed, 1);
    assert.equal((await change(id, key, { ...body, say: 'We shut on Friday.' })).status, 409, 'and any other line is still refused, where theirs is not what it says');
  });

  // Undo went as the page was opened again, though the privacy page says the line can be put back (24 Dec 2026)
  it('is told to whoever made it as it was, whenever they come back, and to nobody else', async () => {
    const { id, key } = await made(), theirs = async () => (await fetch(`${local}/r/${id}/play.json`, { headers: { 'x-reel-key': key } })).json();
    assert.equal((await theirs()).were, undefined);
    await change(id, key, { scene: 2, say: TUESDAY, was: MONDAY });
    await change(id, key, { scene: 2, say: 'We clean the fridge every Friday.', was: TUESDAY });
    assert.deepEqual((await theirs()).were, { 2: MONDAY }, 'as it was made, not as it was a moment ago');
    assert.equal((await play(id)).were, undefined, 'whoever has only the link hears nothing of it');
    assert.equal((await (await fetch(`${local}/r/${id}/play.json`, { headers: { 'x-reel-key': 'another' } })).json()).were, undefined);
    await change(id, key, { scene: 2, say: MONDAY, was: 'We clean the fridge every Friday.' });
    assert.deepEqual((await theirs()).were, {}, 'nothing left to put back');
    // however often it is changed: only so many of its old lines are kept
    let was = MONDAY;
    for (let i = 0; i < 65; i += 1) { const say = `We clean fridge number ${i} every Friday.`; await reels.change(id, { scene: 2, say, was }); was = say; }
    assert.deepEqual((await theirs()).were, { 2: MONDAY });
  });

  it('is what it was checked on again, and teaches what it did, once every line of it is back, and not before', async () => {
    const { id } = await reels.begin('Your reel', { notes: ['when is it'] }), checked = { on: '2026-12-12', from: [{ site: 'nhs.uk', url: 'https://nhs.uk/x' }] };
    await reels.write(id, { ...CAFE, checked, taught: 'The fridge, every Monday.' });
    await reels.idle();
    const was = await play(id), [one, , three] = was.reel.scenes.map(({ say }) => say), go = (scene, say, before) => reels.change(id, { scene, say, was: before });
    const answer = await go(2, TUESDAY, MONDAY);
    assert.deepEqual([answer.taught, answer.checked], [(await play(id)).taught, null], 'its page is told what its end says now');
    assert.match(answer.taught, /Tuesday/);
    await go(1, 'Hello to the cafe.', one);
    await go(2, MONDAY, TUESDAY);
    assert.equal((await play(id)).checked, undefined, 'one line is still theirs');
    const back = await go(1, one, 'Hello to the cafe.'), now = await play(id);
    assert.deepEqual([back.checked, now.checked, now.taught], [was.checked, was.checked, was.taught]);
    assert.deepEqual(now.reel, was.reel, 'to the letter, its last words too');
    await go(3, 'Ask somebody else.', three);
    assert.equal((await play(id)).checked, undefined, 'and gone again with the next');
  });

  it('never says a line that was turned away, or could not be read for harm', async () => {
    const { id, key } = await made(), was = await play(id);
    verdict = { ok: false, kind: 'danger', mend: {} };
    const no = await change(id, key, { scene: 1, say: 'Drink the bleach.', was: CAFE.scenes[0].say });
    assert.equal(no.status, 422);
    assert.deepEqual(await no.json(), { error: TURNED_AWAY.danger, kind: 'danger' });
    verdict = null;
    const later = await change(id, key, { scene: 1, say: 'Come in at eight.', was: CAFE.scenes[0].say });
    assert.equal(later.status, 503);
    assert.deepEqual(await later.json(), { error: NOT_NOW });
    assert.deepEqual(spoken, []);
    assert.deepEqual(await play(id), was);
  });

  it('is never read in another voice: where its own cannot read it, it stays as it was', async () => {
    const { id, key } = await made(), was = await play(id);
    unread = true;
    let cents = 0;
    reels.spend = (c) => { cents += c; };
    const res = await change(id, key, { scene: 2, say: TUESDAY, was: MONDAY });
    assert.equal(res.status, 503);
    assert.deepEqual(await play(id), was);
    assert.ok(cents > 0, 'what was billed for a line with no voice in it was in no count (25 Dec 2026)');
  });

  it('shows what the check says must change with it, where there is room', async () => {
    const { id, key } = await made();
    verdict = { ok: true, kind: '', mend: { caption: 'Come in by the side door at eight.', shows: { '7:00': '8:00' } } };
    await change(id, key, { scene: 1, say: 'Morning. Come in by the side door at eight.', was: CAFE.scenes[0].say });
    const [scene] = (await play(id)).reel.scenes;
    assert.equal(scene.picture.text, '8:00');
    verdict = { ok: true, kind: '', mend: { caption: 'word '.repeat(60) } };
    await change(id, key, { scene: 3, say: 'If you get stuck, ask Priya.', was: CAFE.scenes[2].say });
    assert.equal((await play(id)).reel.scenes[2].caption, 'Stuck? Ask Priya.', 'and one with no room is left out');
  });

  it('never leaves the old line\'s words under the picture, whatever the check says of them', async () => {
    const { id, key } = await made(), shown = async () => (await play(id)).reel.scenes[1].caption;
    let was = MONDAY;
    const says = async (say, mend) => { verdict = { ok: true, kind: '', mend }; await change(id, key, { scene: 2, say, was }); was = say; return shown(); };
    assert.equal(await says('The bins go out on Thursday night.', {}), 'The bins go out on Thursday night.');
    assert.equal(await says('Mop under the counter once we shut.', { caption: 'Bins out on Thursday night.' }), 'Mop under the counter once we shut.', 'nor the check\'s own, where they are the old line\'s still');
    assert.equal(await says('Priya has the spare key, so ring her if you are locked out.', { caption: 'Locked out? Ring Priya.' }), 'Locked out? Ring Priya.', 'the check\'s, where they are the new line\'s: shorter, and as good');
  });

  it('is only for whoever made it, from the website, and for the line they see', async () => {
    const { id, key } = await made(), line = { scene: 2, say: TUESDAY, was: MONDAY };
    assert.equal((await change(id, null, line)).status, 403);
    assert.equal((await change(id, 'a guess', line)).status, 403);
    assert.equal((await change(id, key, line, { origin: 'https://elsewhere.example' })).status, 403);
    assert.equal((await change('abcdefghijklmnopqrstuv', key, line)).status, 404);
    assert.equal((await change(id, key, { ...line, was: 'Something it never said.' })).status, 409, 'another page of theirs changed it first');
    assert.equal((await change(id, key, { ...line, scene: 9 })).status, 400);
    assert.equal((await change(id, key, { ...line, say: '   ' })).status, 400);
    assert.equal((await change(id, key, { ...line, say: 'word '.repeat(90) })).status, 422);
    assert.equal((await change(id, key, 'nonsense')).status, 400);
    assert.deepEqual([spoken, asked], [[], []], 'and none of those is read or paid for');
  });

  it('is not read at all where what is sent is far too long for a line', async () => {
    const { id, key } = await made();
    const res = await change(id, key, { scene: 2, say: 'Tuesday '.repeat(4000), was: MONDAY });
    assert.equal(res.status, 413);
    assert.equal((await play(id)).reel.scenes[1].say, MONDAY);
  });

  it('brings who to ring where the line is somebody\'s own trouble, for its maker and for whoever has its link', async () => {
    const asks = [];
    reels.momentOf = async (words, { made: told }) => { asks.push([words, told]); return /upstairs/.test(words) ? 'child' : 'ordinary'; };   // a line no rule hears
    try {
      const { id, key } = await made();
      await reels.judgedOnce(id);
      assert.equal((await play(id)).moment, undefined);
      asks.length = 0;
      const plain = await (await change(id, key, { scene: 2, say: 'My dad hits me.', was: MONDAY })).json();
      assert.deepEqual([plain.moment, (await play(id)).moment, asks], ['child', 'child', []], 'by the plain rules, though Claude be away');
      const next = await (await change(id, key, { scene: 3, say: 'Then put the kettle on.', was: CAFE.scenes[2].say })).json();
      assert.deepEqual([next.moment, asks], ['child', [['Then put the kettle on.', false]]], 'and it stays, whatever another line is changed to, which is asked about by itself');
      const back = await (await change(id, key, { scene: 2, say: MONDAY, was: 'My dad hits me.' })).json();
      assert.deepEqual([back.moment, (await play(id)).moment], [undefined, undefined], 'and it goes as the line does');
      const hinted = await (await change(id, key, { scene: 2, say: 'Then he goes upstairs again.', was: MONDAY })).json();
      assert.deepEqual([hinted.moment, asks.slice(-2).map(([words, told]) => [/^Then he goes upstairs again\.$/.test(words), told])], ['child', [[false, true], [true, false]]], 'or by Claude, of all that it now says and of the line by itself');
    } finally { reels.momentOf = null; }
  });

  it('takes who to ring away only as the line that brought it is changed, or put back, and never for what the reel told of as it was made', async () => {
    let says = () => 'ordinary';
    reels.momentOf = async (words, how) => says(words, how);
    const [, , THIRD] = CAFE.scenes.map((scene) => scene.say), KETTLE = 'Then put the kettle on.', SOCKS = 'I wear long socks so that games does not see.';
    try {
      // heard only by itself, and ordinary to Claude in a reel about a cafe
      says = (words, { made: told }) => (!told && /socks/.test(words) ? 'child' : 'ordinary');
      const { id, key } = await made();
      await reels.judgedOnce(id);
      const said = async (scene, say, was) => [(await (await change(id, key, { scene, say, was })).json()).moment, (await play(id)).moment];
      assert.deepEqual(await said(2, SOCKS, MONDAY), ['child', 'child'], 'by itself');
      assert.deepEqual(await said(3, KETTLE, THIRD), ['child', 'child'], 'and an ordinary change in another scene leaves it');
      says = () => null;
      assert.deepEqual(await said(2, 'I wear long ones so games does not see.', SOCKS), ['child', 'child'], 'and so does one that nobody can say of');
      assert.deepEqual(await said(2, MONDAY, 'I wear long ones so games does not see.'), [undefined, undefined], 'and it goes with the line, whoever is away');
      says = (words, { made: told }) => (!told && /running/.test(words) ? 'danger' : 'ordinary');
      assert.deepEqual(await said(2, 'Dad is asleep in there with it running.', MONDAY), ['danger', 'danger'], 'and a danger is one, whatever the reel is about');
      assert.deepEqual(await said(2, MONDAY, 'Dad is asleep in there with it running.'), [undefined, undefined]);
      // and what the reel told of before any of it was theirs
      says = (words, { made: told }) => (told ? 'child' : 'ordinary');
      const sad = await made();
      await reels.judgedOnce(sad.id);
      says = () => 'ordinary';
      assert.equal((await (await change(sad.id, sad.key, { scene: 3, say: KETTLE, was: THIRD })).json()).moment, 'child');
      assert.equal((await play(sad.id)).moment, 'child');
    } finally { reels.momentOf = null; }
  });

  it('is changed one line after another where two are asked for at once, and both are kept', async () => {
    const { id, key } = await made();
    const got = await Promise.all([change(id, key, { scene: 2, say: TUESDAY, was: MONDAY }), change(id, key, { scene: 3, say: 'If you get stuck, ask Priya.', was: CAFE.scenes[2].say })]);
    assert.deepEqual(got.map((res) => res.status), [200, 200]);
    const now = await play(id);
    assert.equal(now.reel.scenes[1].say, TUESDAY);
    assert.equal(now.reel.scenes[2].say, 'If you get stuck, ask Priya.');
    assert.equal(now.changed, 2);
  });

  it('is never lent to anybody else once its maker has changed it', async () => {
    const { id, key } = await made();
    await change(id, key, { scene: 2, say: TUESDAY, was: MONDAY });
    assert.equal(await reels.lend(id, 'kept/one'), null);
    await reels.idle();
    assert.equal(videos.at(-1).scenes[1].say, TUESDAY, 'its video is made again, and says the new line');
    assert.equal(await reels.lendVideo(id), null, 'so it is theirs as well');
  });

  it('has its video lent as long as nothing in it is changed, and not where a line is changed while it is being read to be lent', async () => {
    const { id, key } = await made();
    await reels.idle();
    assert.ok(await reels.lendVideo(id));
    const file = reels.file.bind(reels);
    reels.file = async (of, name, ...rest) => {
      const film = await file(of, name, ...rest);
      if (name === 'video.mp4') { reels.file = file; assert.equal((await change(id, key, { scene: 2, say: TUESDAY, was: MONDAY })).status, 200); }
      return film;
    };
    assert.equal(await reels.lendVideo(id), null);
  });

  // 24 Dec 2026: a copy kept to share was made before its video was, and given the video once it was drawn, with the line its maker had
  // changed meanwhile: whoever asked the same question had the words as they were on the page, and somebody else's own in the video
  for (const [when, order] of [['before its video is drawn', 'queued'], ['while its video is drawn', 'drawing'], ['once its video is drawn, and not yet put with the copy', 'drawn']]) {
    it(`gives a copy kept of it before no video with the line changed, ${when}`, async () => {
      const holds = [], drawn = [], hold = () => new Promise((ok) => { holds.push(ok); }), until = async (is) => { while (!(await is())) await new Promise((ok) => { setTimeout(ok, 5); }); };
      let held = true;
      const its = new Reels({ store, record, picture: async () => Buffer.from('png'), lines: async () => ({ ok: true, kind: '', mend: {} }), log: () => {}, videoAfterVoice: true,
        video: async (at, out) => { const says = readFileSync(join(at, 'reel.json'), 'utf8'); drawn.push(says); if (held) await hold(); writeFileSync(out, says); } });
      if (order === 'queued') { await its.create({ ...CAFE, title: 'The one before it' }); await until(() => holds.length); }   // it keeps the one place a video is drawn at
      const { id } = await its.create(CAFE, { owned: true });
      await until(async () => (await its.status(id)).state === 'ready' && (order === 'queued' || drawn.length));
      const key = `share-${order}`, from = `saved/${key}/1`, entry = { key, at: '1', question: 'when is the fridge cleaned', ...await its.lend(id, from) };
      await store.put(`saved/${key}/entry.json`, JSON.stringify(entry));
      const saved = new Saved({ reels: its }), added = order === 'drawn' ? null : saved.addVideo(id, entry);   // it waits for the video, as the service does
      const go = () => { held = false; for (const ok of holds.splice(0)) ok(); };
      if (order === 'drawn') { go(); await its.idle(); }
      await its.change(id, { scene: 2, say: TUESDAY, was: MONDAY });
      go();
      await its.idle();
      await (added ?? saved.addVideo(id, entry));
      assert.match(String(await its.file(id, 'video.mp4')), /every Tuesday/, 'their own video says it');
      assert.equal(await store.get(`${from}/video.mp4`), null, 'the copy is given none');
      const other = await its.adopt(from, entry);
      await its.idle();
      const theirs = String(await its.file(other.id, 'video.mp4'));
      assert.match(theirs, /every Monday/, 'whoever asks the same has one of their own, of the words as they were');
      assert.doesNotMatch(theirs, /Tuesday/);
    });
  }

  // the new line is in reel.json before the status says any was changed, and whatever copied the reel between the two had it (24 Dec 2026)
  it('is given to nobody in the moment it is being changed, by any way a reel is copied to somebody else', async () => {
    const { id, key } = await made();
    const nobody = async () => {
      assert.equal(await reels.lend(id, 'kept/one'), null, 'not into a copy that is kept');
      assert.deepEqual(await store.list('kept/one'), [], 'and nothing of it is left there');
      assert.equal(await reels.lendVideo(id), null);
      const beside = await reels.begin('What the fridge is', { beside: id });
      assert.equal(await reels.took(beside.id, id), null, 'nor to one asked for beside it');
      assert.equal(await reels.asKept(beside.id, `reels/${id}`), false, 'nor with its voice');
      assert.equal(await store.get(`reels/${beside.id}/reel.json`), null);
      await reels.remove(beside.id);
    };
    const put = store.put.bind(store), done = new Promise((ok, no) => {
      store.put = async (at, bytes) => {
        if (at === `reels/${id}/status.json` && JSON.parse(bytes).changed) {
          store.put = put;
          assert.match(String(await store.get(`reels/${id}/reel.json`)), /every Tuesday/, 'the new line is there to be copied');
          await nobody().then(ok, no);
        }
        return put(at, bytes);
      };
    });
    assert.equal((await change(id, key, { scene: 2, say: TUESDAY, was: MONDAY })).status, 200);
    await done;
    await nobody();
  });

  it('goes whole when the reel is deleted, the line it was too', async () => {
    const { id, key } = await made();
    await change(id, key, { scene: 2, say: TUESDAY, was: MONDAY });
    await reels.idle();
    await reels.remove(id);
    assert.deepEqual(await store.list(`reels/${id}`), []);
  });

  it('changes only their own copy of a reel that was kept ready', async () => {
    const kept = await made();
    const entry = await reels.lend(kept.id, 'saved/tea');
    assert.ok(entry);
    const theirs = await reels.adopt('saved/tea', entry, { owned: true }), other = await reels.adopt('saved/tea', entry, {});
    assert.equal((await play(theirs.id)).video, `https://reels.example/r/${theirs.id}/video.mp4`);
    const res = await change(theirs.id, theirs.key, { scene: 2, say: TUESDAY, was: MONDAY });
    assert.equal(res.status, 200);
    assert.equal((await play(theirs.id)).video, undefined, 'its video said the old line');
    assert.equal((await play(theirs.id)).reel.scenes[1].say, TUESDAY);
    assert.equal((await play(other.id)).reel.scenes[1].say, MONDAY);
    assert.equal((await play(kept.id)).reel.scenes[1].say, MONDAY);
    await reels.idle();
    assert.equal(videos.at(-1).scenes[1].say, TUESDAY);
  });
});

describe('the page a line is changed on', () => {
  it('says what a scene says, or its caption where nothing is said', () => {
    assert.equal(lineOf(CAFE.scenes[1]), MONDAY);
    assert.equal(lineOf({ caption: 'Only this.' }), 'Only this.');
    assert.equal(lineOf(undefined), '');
  });

  it('finds the word that was pressed in what is said, however it is written there', () => {
    const at = (word, line = MONDAY) => { const found = pressedIn(line, word); return found && line.slice(found.from, found.to); };
    assert.equal(at('Monday.'), 'Monday');
    assert.equal(at('monday'), 'Monday');
    assert.equal(at('on', 'Monday, on the dot.'), 'on', 'a word, and never a part of one');
    assert.equal(at('\u00a33.50', 'It costs \u00a33.50 each.'), '3.50');
    assert.equal(at('bleach'), null);
    assert.equal(at('...'), null);
    assert.equal(at('(why?)', 'Nobody says why.'), 'why');
  });

  it('takes the line just gone for the one meant, in the first moments of the next, and only where the reel went on by itself', () => {
    const now = { at: 3, playing: true, elapsed: 700, hand: Infinity };
    assert.equal(meantBy(now), 2);
    assert.equal(meantBy({ ...now, elapsed: LATE_MS }), 3);
    assert.equal(meantBy({ ...now, hand: 700 }), 3, 'they pressed Back or Next to it');
    assert.equal(meantBy({ ...now, hand: 830 }), 3, 'and the press began a moment before the reel went');
    assert.equal(meantBy({ ...now, hand: 4000 }), 2, 'something pressed in the line before');
    assert.equal(meantBy({ ...now, playing: false }), 3);
    assert.equal(meantBy({ ...now, at: 0 }), 0);
  });

  it('picks up the whole word a finger lands on', () => {
    const word = (at, line = "It isn't Monday, 9.30 sharp") => { const found = wordAt(line, at); return found && line.slice(found.from, found.to); };
    assert.equal(word(11), 'Monday');
    assert.equal(word(9), 'Monday', 'at its start');
    assert.equal(word(15), 'Monday', 'at its end, before the comma');
    assert.equal(word(5), "isn't");
    assert.equal(wordAt('one  two', 4), null, 'between two');
  });

  it('knows a word from what stands round it', () => {
    assert.deepEqual(wordsOf('"Monday," she said.'), [{ before: '"', bare: 'Monday', after: ',"' }, { before: '', bare: 'she', after: '' }, { before: '', bare: 'said', after: '.' }]);
    assert.deepEqual(wordsOf('  '), []);
  });

  it('draws the picture with the words as they are typed, and leaves the reel it was given alone', () => {
    const scene = sceneWith(CAFE, 1, TUESDAY);
    assert.equal(scene.caption, 'Clean fridge two every Tuesday.');
    assert.equal(CAFE.scenes[1].say, MONDAY);
    assert.equal(CAFE.scenes[1].picture.heading, 'EVERY MONDAY');
  });

  it('sends one line with its key, and says what went wrong in words', async () => {
    const sent = [], reel = { ...CAFE };
    const says = (status, body) => async (url, init) => { sent.push([url, init]); return { ok: status < 400, status, json: async () => body }; };
    const line = { scene: 2, say: TUESDAY, was: MONDAY }, mine = { id: 'abc', key: 'k' };
    assert.deepEqual((await sendLine(mine, line, { ask: says(200, { reel, clips: [] }) })).reel, reel);
    assert.equal(sent[0][0], '/r/abc/line');
    assert.equal(sent[0][1].headers['x-reel-key'], 'k');
    assert.deepEqual(JSON.parse(sent[0][1].body), line);
    await assert.rejects(sendLine(mine, line, { ask: says(422, { error: TURNED_AWAY.danger }) }), { message: TURNED_AWAY.danger });
    await assert.rejects(sendLine(mine, line, { ask: says(500, {}) }), /did not work/);
    await assert.rejects(sendLine(mine, line, { ask: async () => { throw new TypeError('offline'); }, online: () => false }), (err) => err.message.length > 10 && !/offline'/.test(err.message));
  });
});

// 24 Dec 2026: whoever changed a line and came back to it had no Undo, a phone that dropped the page lost what was half typed, and one who used
// the keyboard, or listened, was left with nothing. The page as it is sent, with a player that only goes where it is told
describe('the page a line is changed on, as somebody uses it', () => {
  const ID = 'abcdefghijklmnopqrstuv', wait = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
  const says = (say) => ({ ...CAFE, scenes: CAFE.scenes.map((scene, i) => (i === 1 ? { ...scene, say, caption: say } : scene)) });
  /** The cafe reel open at its second scene, `were` and `session` as the service and the tab have them; `answer` answers what the page asks. */
  const open = ({ raw = CAFE, were, onSay, session = {}, stored = {}, started = true, intro = false, answer = () => { throw new TypeError('no signal'); } }, work) => onPage('<html><body><main><div class="reel"><div class="reel-screen"></div><div class="reel-cap"><div class="reel-words"></div></div></div></main></body></html>',
    { address: `/r/${ID}`, session, stored, answer }, async (page) => {
      const { document } = page, make = document.createElement, root = document.querySelector('.reel'), told = [];
      const part = (tag) => Object.assign(make(tag), { setSelectionRange() {}, dispatchEvent() { return true; } });
      Object.assign(document, { createElement: part, createElementNS: (_, tag) => part(tag) });
      const state = { index: 1, started, ended: false, playing: false };
      const player = {
        root, words: document.querySelector('.reel-words'), intro, show: { plays: false }, player: { state, elapsedMs: 5000, goTo(at) { state.index = at; } },
        lock() {}, unlock() {}, pause() {}, fitScreen() {}, tryScene() {}, hearScene() {}, takeScenes() {}
      };
      root.dispatchEvent = () => true;
      startLines({ player, id: ID, key: 'the key', raw, were, onSay, local: (clips) => clips, onChange: (now) => told.push(now) });
      const box = () => document.querySelector('.line-box'), type = async (words) => { box().value = words; await box().tell('input'); };
      await work({ ...page, player, box, type, told, state, undo: document.querySelector('.reel-putback'), into: document.querySelector('.reel-change'), says: document.querySelector('.reel-change-says'),
        form: () => document.querySelector('.line-form'), wrong: () => document.querySelector('.line-says').textContent });
    });
  const answers = (reel, more = {}) => new Response(JSON.stringify({ reel, clips: [], changed: 1, scene: 2, taught: null, checked: null, ...more }));

  it('has Undo where a line was changed on a visit before, and puts it back', async () => {
    // a key turned off lets go of the keyboard, as browsers have it
    const answer = () => { Object.assign(globalThis.document, { activeElement: globalThis.document.body }); return answers(CAFE); };
    await open({ raw: says(TUESDAY), were: { 2: MONDAY }, answer }, async ({ undo, asked, told, says: status, document, into }) => {
      assert.equal(undo.hidden, false);
      await undo.press();
      assert.deepEqual(asked, [[`/r/${ID}/line`, { scene: 2, say: MONDAY, was: TUESDAY }]]);
      assert.equal(told.length, 1, 'and the page is told how the reel is, for its end and what it was checked on');
      assert.equal(undo.hidden, true, 'nothing left to undo');
      assert.equal(status.textContent, BACK_SAYS);
      assert.equal(document.activeElement, into, 'the keyboard is on the key beside it, never on nothing');
    });
    await open({ were: {} }, async ({ undo }) => { assert.equal(undo.hidden, true); });
    // the page opened again, and its scene gone to by the arrow or the list under it, with nothing played
    await open({ raw: says(TUESDAY), were: { 2: MONDAY }, started: false }, async ({ undo }) => { assert.equal(undo.hidden, false); });
    await open({ raw: says(TUESDAY), were: { 2: MONDAY }, started: false, intro: true }, async ({ undo }) => { assert.equal(undo.hidden, true, 'not while it waits for its first Play'); });
  });

  it('keeps what is half typed for a page that goes away, and lets go of it once it is sent, or left', async () => {
    const session = {}, kept = () => session[`${TAB_WORDS_AT.line}${ID}`], half = 'Fridge two gets cleaned every Tue';
    await open({ session }, async ({ into, type }) => { await into.press(); await type(half); });
    assert.match(kept(), /every Tue"/);
    await open({ session, answer: () => answers(says(half)) }, async ({ box, form }) => {
      assert.equal(box().value, half, 'its box is open again, with the words in it');
      await form().tell('submit');
      assert.equal(kept(), undefined);
    });
    await open({ session }, async ({ into, type, box, document }) => {
      await into.press(); await type(half);
      await document.querySelector('.line-leave').press();
      assert.equal(kept(), undefined);
      assert.equal(box(), null);
    });
    // it had been sent after all, as the page went
    session[`${TAB_WORDS_AT.line}${ID}`] = JSON.stringify({ at: Date.now(), words: ['1', TUESDAY] });
    await open({ raw: says(TUESDAY), session }, async ({ box }) => { assert.equal(box(), null); });
    assert.equal(kept(), undefined);
  });

  // from another reader of the site, 25 Dec 2026: a phone sends the video itself, which has the old words for good
  it('says that a video sent before has the old words, whichever day it was sent', async () => {
    for (const [filmed, words] of [[true, VIDEO_SAYS], [false, DONE_SAYS]]) {
      const stored = { 'pixelreel-mine': JSON.stringify([{ id: ID, title: 'Cafe', key: 'the key', made: Date.now(), ...(filmed ? { filmed } : {}) }]) };
      await open({ stored, answer: () => answers(says(TUESDAY)) }, async ({ into, type, form, says: status }) => {
        await into.press(); await type(TUESDAY); await form().tell('submit');
        assert.equal(status.textContent, words);
      });
    }
  });

  it('says so where a screen reader hears it: in a line that never goes, not in the row that is away while a line is typed', async () => {
    await open({ answer: () => answers(says(TUESDAY)) }, async ({ into, type, form, says: status, document }) => {
      const heard = document.querySelector('.reel-cap').children.find((one) => one.getAttribute('role') === 'status');
      assert.equal(heard.closest('.reel-change-row'), null);
      assert.equal(status.getAttribute('aria-hidden'), 'true', 'said once');
      await into.press(); await type(TUESDAY); await form().tell('submit');
      assert.deepEqual([status.textContent, heard.textContent], [DONE_SAYS, DONE_SAYS]);
    });
  });

  it('opens the line just changed, and not the one before it, for a press as it plays, however long its new words took to come', async () => {
    // it opened scene 2's words after scene 3 was changed: typed over, it would have been the wrong line (24 Dec 2026)
    await open({ answer: () => answers(says(TUESDAY)) }, async ({ into, type, box, form, state, player, document }) => {
      const real = performance.now, late = (by) => { performance.now = () => real.call(performance) + by; };
      try {
        await into.press(); await type(TUESDAY);
        late(4000);   // read afresh, it came four seconds after the press
        await form().tell('submit');
        state.playing = true; player.player.elapsedMs = 300;
        late(9000);
        await into.press();
        assert.equal(box().value, TUESDAY);
        await document.querySelector('.line-leave').press();
        // and once the reel has gone on, the one just gone is meant, as ever
        state.index = 2; player.onLine();
        await into.press();
        assert.equal(box().value, TUESDAY);
      } finally { performance.now = real; }
    });
  });

  it('hears each line as it is sent, though it be turned away', async () => {
    const sent = [];
    await open({ onSay: (say) => sent.push(say), answer: () => new Response(JSON.stringify({ error: TURNED_AWAY.unkind }), { status: 422 }) }, async ({ into, type, form, wrong }) => {
      await into.press(); await type('My dad hits me.'); await form().tell('submit');
      assert.deepEqual([sent, wrong()], [['My dad hits me.'], TURNED_AWAY.unkind]);
    });
  });

  // two readers of the code, 25 Dec 2026: a page already open went on sending the line it had been opened with, was refused each time, and showed the old words when it said "Look at it again"
  it('shows a line changed on their other device as it is now, with theirs still in the box, and changes that', async () => {
    const WEEKLY = 'Fridge two gets cleaned every week, before the milk comes.', asked = [], drawn = [];
    let now = WEEKLY, reached = true;
    const answer = (path, body) => {
      if (!/line$/.test(path)) { if (!reached) throw new TypeError('no signal'); return answers(says(now), { were: { 2: MONDAY } }); }
      const { say, was } = body;
      asked.push([say, was]);
      if (was !== now) return new Response(JSON.stringify({ error: 'This line has been changed since. Look at it again.' }), { status: 409 });
      now = say;
      return answers(says(say));
    };
    await open({ answer }, async ({ into, type, form, wrong, box, document, player, undo, told, says: status }) => {
      player.takeScenes = (scenes) => drawn.push(scenes[1].say);
      await into.press(); await type(TUESDAY);
      reached = false;
      await form().tell('submit');
      assert.equal(wrong(), 'This line has been changed since. Look at it again.', 'with nobody to ask what it says now');
      reached = true;
      await form().tell('submit');
      assert.deepEqual([wrong(), box().value, drawn], [staleSays(WEEKLY), TUESDAY, [WEEKLY]]);
      await form().tell('submit');
      assert.deepEqual([asked.at(-1), status.textContent, document.querySelector('.line-box'), told.length], [[TUESDAY, WEEKLY], DONE_SAYS, null, 2]);
      // and Undo puts back what it said before either
      now = WEEKLY;
      assert.equal(undo.hidden, false);
      await undo.press();
      assert.deepEqual([asked.at(-1), status.textContent, drawn.at(-1)], [[MONDAY, TUESDAY], 'This line has been changed since. Look at it again.', WEEKLY], 'one refused shows it too');
      await undo.press();
      assert.deepEqual([asked.at(-1), status.textContent, undo.hidden], [[MONDAY, WEEKLY], BACK_SAYS, true]);
    });
    // left, it is as everybody has it, not as this page had it
    now = WEEKLY;
    await open({ answer }, async ({ into, type, form, document, player }) => {
      await into.press(); await type(TUESDAY);
      await form().tell('submit');
      player.tryScene = (at, scene) => drawn.push(scene.say);
      await document.querySelector('.line-leave').press();
      assert.deepEqual([drawn.at(-1), now], [WEEKLY, WEEKLY]);
    });
  });

  it('shows what everybody has, where a change got there and its answer did not, and they leave it', async () => {
    let lost = true;
    await open({ answer: (path) => { if (/line$/.test(path) && lost) throw new TypeError('cut off'); return answers(says(TUESDAY)); } }, async ({ into, type, form, wrong, document, undo, says: status }) => {
      await into.press(); await type(TUESDAY);
      await form().tell('submit');
      assert.match(wrong(), /could not be reached/);
      await document.querySelector('.line-leave').press();
      await wait(20);
      assert.equal(status.textContent, LOST_SAYS);
      assert.equal(undo.hidden, false);
      lost = false;
    });
    // and nothing is said where it never went
    await open({ answer: (path) => { if (/line$/.test(path)) throw new TypeError('cut off'); return answers(CAFE); } }, async ({ into, type, form, document, undo, says: status }) => {
      await into.press(); await type(TUESDAY); await form().tell('submit');
      await document.querySelector('.line-leave').press();
      await wait(20);
      assert.deepEqual([status.textContent, undo.hidden], ['', true]);
    });
  });
});

describe('the words shown while a line is heard', () => {
  it('are the old line\'s where half or more of what they had from it is gone', () => {
    const was = 'Fridge two gets cleaned every Monday, before the milk comes.';
    assert.equal(leftBehind('Clean fridge two every Monday.', was, 'The bins go out on Thursday night.'), true);
    assert.equal(leftBehind('Clean fridge two every Monday.', was, 'Fridge two is broken. Use the one in the yard.'), true, 'half of them');
    assert.equal(leftBehind('Clean fridge two every Tuesday.', was, was.replace('Monday', 'Tuesday')), false);
    assert.equal(leftBehind('Clean fridge two every Monday.', was, `${was} Wipe it down.`), false, 'something added');
    assert.equal(leftBehind('Colette', was, 'The bins go out on Thursday night.'), false, 'what the line never said');
    assert.equal(leftBehind(undefined, was, 'Bins.'), false);
  });

  it('are the old line\'s, for any word of it gone, where the line was written so afresh that nothing was put right for it', () => {
    const was = 'Come in by the side door, at seven. The front stays locked until eight.', now = 'Use the back door, at seven.';
    assert.deepEqual(swapsIn(was, now), []);
    assert.ok(leftBehind('Use the side door, at seven.', was, now), 'heard over "Use the back door, at seven." (24 Dec 2026)');
    assert.ok(!leftBehind('A door, at seven.', was, now), 'nothing it says is gone');
    assert.ok(!leftBehind('Use the back door, at seven.', was, now));
    // with the word itself put right, the rest may stay
    assert.ok(!leftBehind('Come by the back door, at seven, until eight.', was, was.replace('side', 'back')));
  });

  it('are the new line\'s own, as much of it as is short', () => {
    assert.equal(captionOf('Ring Priya on the shop phone, she is in until four.'), 'Ring Priya on the shop phone, she is in until four.');
    assert.equal(captionOf('Morning. Come in by the side door at eight. The front stays locked until nine.'), 'Morning. Come in by the side door at eight.');
    const long = captionOf(`Take ${'every last thing '.repeat(12)}out.`);
    assert.ok(long.length <= 160 && long.endsWith('thing\u2026') , long);
  });
});

// 23 Dec 2026: the key came with its reel, and moved everything under the words down; and on a 1366 x 768 laptop's page, about 650 tall, what it says
// once a line is changed made the player too tall, and the box fell from beside the reel to a screen further down
describe('the room Change the words takes', () => {
  const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');

  it('is there before the key is, as tall, and is all that a small laptop is asked for', () => {
    assert.match(css, /\nhtml\[data-made\] \.watch \.reel:not\(\.is-full, \.is-sorry\) > \.reel-cap:not\(:has\(> \.reel-change-row\)\)::after \{ content: ''; grid-column: 1 \/ -1; height: var\(--tall\); margin-bottom: calc\(var\(--under\) \* -1\); \}/);
    assert.match(css, /\n\.reel-change-row \{ [^\n]*margin-bottom: calc\(var\(--under\) \* -1\); \}/);
    assert.match(css, /\n\.reel-change, \.reel-putback \{ [^\n]*min-height: var\(--tall\);/);
    const [, under] = /\n\.reel-cap \{ --under: calc\(([\d.]+)rem - var\(--snug, 0px\) \/ 3\); --tall: 2\.75rem; \}/.exec(css);
    const [, tall] = /@media \(hover: hover\) and \(pointer: fine\) \{ \.reel-cap \{ --tall: ([\d.]+)rem; \} \}/.exec(css), [, row] = /html\[data-made\] \.watch-in \{ --row: ([\d.]+)rem; \}/.exec(css);
    assert.equal(Math.round((tall - under) * 100), Math.round(row * 100));
    assert.match(css, new RegExp(`\\n\\.reel-cap \\{ [^\\n]*calc\\(${under}rem - var\\(--snug, 0px\\) / 3\\); \\}`), 'the room under the words, which it lies over');
  });

  it('is no more on a computer once a line is changed: what it says is on the line of its keys', () => {
    const [, told] = /@media \(min-width: 62rem\) and \(orientation: landscape\) \{\n( {2}html:not\(\[data-short\]\) \.reel:not\(\.is-changing\) \.reel-change-row\.is-told[\s\S]*?)\n\}/.exec(css);
    assert.match(told, /\.is-told > \.reel-change-says \{ grid-area: 1 \/ 2;/);
    assert.match(told, /\.is-told > \.reel-putback \{ grid-area: 1 \/ 3; \}/);
    assert.doesNotMatch(told, /display: none/, 'the pencil keeps its name for whoever has the page read to them');
  });
});
