import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { piecesOf } from '../src/pieces.js';
import { swapped, swapsIn } from '../src/line.js';

const kinds = (text) => piecesOf(text).map((piece) => `${piece.kind} ${piece.text}`);

describe('a line read in pieces', () => {
  it('has each figure in it as what it is', () => {
    assert.deepEqual(kinds('Pay £5,000 or 50 pounds in 5 days, by 5:30pm on 5th May.'), ['word Pay', 'sum £5,000', 'word or', 'sum 50 pounds', 'word in', 'number 5', 'word days', 'word by', 'time 5:30pm', 'word on', 'number 5th', 'word May']);
    assert.deepEqual(kinds('Ring 0300 123 1234, (020) 7946 0123, +44 20 7946 0123 or 116 123.'), ['word Ring', 'digits 0300 123 1234', 'digits (020) 7946 0123', 'digits +44 20 7946 0123', 'word or', 'digits 116 123']);
    assert.deepEqual(kinds('Sort code 12-34-56, 5%, 1/5, 9-5, flat 5a, M1 4BT'), ['word Sort', 'word code', 'digits 12-34-56', 'percent 5%', 'raw 1/5', 'number 9', 'word -', 'number 5', 'word flat', 'word 5a', 'word M1', 'word 4BT']);
    assert.deepEqual(kinds("Mrs Green's side-door, gov.uk/pay, 5kg"), ['word Mrs', 'word Green', "word 's", 'word side', 'word door', 'word gov.uk/pay', 'number 5', 'word kg']);
  });

  // 424 changes of a line as people make them, by somebody who had not seen the rules, shown 1,371 ways: the rules before put 671 right, and these 1,279 (25 Dec 2026)
  it('changes a figure where it is shown, as it is written there, and no other', () => {
    for (const [was, now, shown, is] of [
      // a number to ring, however it is spaced
      ['Ring 0300 123 1234 today.', 'Ring 0300 123 1235 today.', '03001231234', '03001231235'],
      ['Ring 0800 800 800 today.', 'Ring 0800 800 801 today.', 'Call 0800-800-800', 'Call 0800-800-801'],
      ['Ring 01632 960123 today.', 'Ring 0300 123 1234 today.', 'Tel: 01632 960123', 'Tel: 0300 123 1234'],
      ['Ring +44 20 7946 0123.', 'Ring +44 20 7946 0124.', '+442079460123', '+442079460124'],
      ['Go to room 123.', 'Go to room 124.', 'Room 123, 0300 123 1234', 'Room 124, 0300 123 1234'],
      // a time, and the half of the day it is in
      ['Come at 5:30.', 'Come at 5:30pm.', '5:30pm', '5:30pm'],
      ['Come at 5:30.', 'Come at 17:30.', '5:30pm', '17:30'],
      ['Come at 11:30.', 'Come at 2:30.', '11:30am', '2:30pm'],
      ['Come at 8:30 am.', 'Come at 9:30 am.', '8:30am, 8:30pm', '9:30am, 8:30pm'],
      ['Come at 8:30 in the morning.', 'Come at 9:30 in the morning.', '8:30pm', '8:30pm'],
      ['Come at 5pm.', 'Come at noon.', '5pm', 'noon'],
      ['Be here at 5.', 'Be here at 6.', '5pm, 5 people', '6pm, 5 people'],
      ['We open 9am to 5pm on Monday, and 9 to 1 on Saturday.', 'We open 10am to 5pm on Monday, and 9 to 1 on Saturday.', 'Mon 9-5, Sat 9-1', 'Mon 10-5, Sat 9-1'],
      ['We open 8 until 6.', 'We open 8 until 7.', '8 to 6', '8 to 7'],
      // a sum, and never a number of anything else
      ['Pay 14 pounds within 14 days.', 'Pay 14 pounds within 28 days.', '14 pounds, 14 days', '14 pounds, 28 days'],
      ['It costs 50 pounds.', 'It costs nothing.', 'You pay £50', 'You pay nothing'],
      ['It costs 50 pounds.', 'It costs 50 pence.', '£50', '50p'],
      ['Es kostet 50 Euro.', 'Es kostet 60 Euro.', '50 €', '60 €'],
      ['You owe £1,250.', 'You owe £1,350.', '£1250, £1,250', '£1350, £1,350'],
      ['For children 5 to 10.', 'For children 5 to 11.', '£5-£10, 5-10%, 5-10', '£5-£10, 5-10%, 5-11'],
      ['It costs £50 to £60.', 'It costs £50 to £70.', '£50-60, 50-60 days', '£50-70, 50-60 days'],
      ['Your baby weighs 7 pounds now.', 'Your baby weighs 8 pounds now.', '7 lb, £7', '8 lb, £7'],
      // a day and a month, long or short
      ['Come on Monday 5 June.', 'Come on Tuesday 6 June.', 'Mon 5 Jun', 'Tue 6 Jun'],
      ['It opens on Sunday.', 'It opens on Monday.', 'Sun cream on Sunday', 'Sun cream on Monday'],
      ['Send it by 5th May.', 'Send it by 6th May.', '5 May, 5th May', '6 May, 6th May'],
      ['Send it by 5 May.', 'Send it by 6 May.', '5 days, 5 June, May 5', '5 days, 5 June, May 6'],
      // an address
      ['We live at 5a Elm Road.', 'We live at 5b Elm Road.', '5a Elm Road, 5 beds', '5b Elm Road, 5 beds'],
      ['Come to SW1A 1AA.', 'Come to SW1A 2AA.', 'SW1A 1AA, flat 1', 'SW1A 2AA, flat 1'],
      ['Come to 12 High Street.', 'Come to 14 High Street.', '12 High Street, 12 March', '14 High Street, 12 March'],
      ["Monday's bins are blue.", "Tuesday's bins are blue.", "Monday's bins", "Tuesday's bins"]
    ]) assert.equal(swapped(shown, swapsIn(was, now)), is, `${was} ${now}`);
  });

  // a second somebody, who had not seen the rules either: main had each of these right, and the first of the rules in pieces had not (25 Dec 2026)
  it('changes a word where it is shown whole, and never half of one', () => {
    for (const [was, now, shown, is] of [
      ['Go to Burger King at one.', "Go to McDonald's at one.", 'Burger King', "McDonald's"],
      ["Use Mum's phone.", 'Use Aunt Jo phone.', "Mum's phone", 'Aunt Jo phone'],
      ['Bring a T-shirt today.', 'Bring a warm coat today.', 'T-shirt', 'Warm coat'],
      ['He works part-time in the shop.', 'He works full-time in the shop.', 'Part of the team. Part-time, part time', 'Part of the team. Full-time, full time'],
      ['We have a one-bedroom flat for you.', 'We have a two-bedroom flat for you.', 'One-bedroom flat, one key', 'Two-bedroom flat, one key'],
      ['Check-in is at the front desk.', 'Check-out is at the front desk.', 'Check-in. Come in', 'Check-out. Come in'],
      ['Ring Anne about it.', 'Ring Anne-Marie about it.', 'Ring Anne', 'Ring Anne-Marie'],
      ["Come to Anna's party.", "Come to Anna and Ben's party.", "Anna's party", "Anna and Ben's party"],
      ["Tom is here, and Tom's mum is on her way.", "Ben is here, and Ben's mum is on her way.", "Tom. Tom's mum", "Ben. Ben's mum"],
      ["It's safe to swim here.", "It isn't safe to swim here.", "It's safe. It's sunny", "It isn't safe. It's sunny"],
      ["What's in the bag?", "Who's in the bag?", "What to do. What's in the bag", "What to do. Who's in the bag"],
      ["James's book is late.", "Peter's book is late.", "James' book", "Peter's book"],
      ['Go to M&S for the cake.', 'Go to Boots for the cake.', 'M&S', 'Boots'],
      ['Mum & Dad must sign.', 'Gran & Grandad must sign.', 'Mum and Dad, Mum & Dad', 'Gran and Grandad, Gran & Grandad'],
      ['Mum and/or Dad must sign.', 'Mum or Dad must sign.', 'Mum and/or Dad', 'Mum or Dad'],
      ["Your 'S' size is in.", "Your 'M' size is in.", "'S' size", "'M' size"],
      ['Put it in the red box now.', 'Put it on the red box now.', 'In the red box. In time', 'On the red box. In time'],
      ['Sam pays 50 pounds.', 'Ann pays 60 pounds.', 'Sam: £50', 'Ann: £60'],
      // a unit, however it is written, and a day or a month that is one
      ['It takes 30 minutes.', 'It takes 40 minutes.', '30 min, 30mins, 30 minutes', '40 min, 40mins, 40 minutes'],
      ['It is 5 kilometres, or 2 hours.', 'It is 6 kilometres, or 3 hours.', '5 km, 2 hrs, 5 kg', '6 km, 3 hrs, 5 kg'],
      ['Take 2 tablets a day.', 'Take 3 tablets a day.', '2 pills', '3 pills'],
      ['Take 1\u00bd tablets a day.', 'Take 2 tablets a day.', '1\u00bd tablets', '2 tablets'],
      ['It opens on Sunday.', 'It opens on Saturday.', 'Sun', 'Sun'],
      ['Year 6 sits its tests on Saturday.', 'Year 6 sits its tests on Monday.', 'SATs', 'SATs'],
      ["Mary's party is on 5 March.", "Anna's party is on 5 March.", 'Mary, 5 March', 'Anna, 5 March']
    ]) assert.equal(swapped(shown, swapsIn(was, now)), is, `${was} ${now}`);
  });

  // and 186 more changes by somebody else, who had not seen the rules either: 106 of 661 were wrong, and now 84, all but four of them left as they were (25 Dec 2026)
  it('changes the one that was meant, of two that are the same', () => {
    for (const [was, now, shown, is] of [
      ['Iron is 5 mg and zinc is 5 mg.', 'Iron is 8 mg and zinc is 5 mg.', 'Iron 5 mg, Zinc 5 mg', 'Iron 8 mg, Zinc 5 mg'],
      ['The rent is £600 and the deposit is £600 to start with.', 'The rent is £650 and the deposit is £600 to start with.', 'Deposit £600', 'Deposit £600'],
      ['We take £50 on 1 May and £50 on 1 June.', 'We take £50 on 1 May and £60 on 1 June.', '1 May: £50', '1 May: £50'],
      ['We take £50 on 1 May and £50 on 1 June.', 'We take £50 on 1 May and £60 on 1 June.', '£50 on 1 June', '£60 on 1 June'],
      // a day and its month with a slash between them, and no dose, no score and no 24/7
      ['Take half a tablet from 1 February.', 'Take half a tablet from 3 February.', '1/2 tablet', '1/2 tablet'],
      ['The helpline is open 24/7 until 24 July.', 'The helpline is open 24/7 until 25 July.', 'OPEN 24/7', 'OPEN 24/7'],
      ['Your score of 7 out of 10 came on 7 October.', 'Your score of 7 out of 10 came on 8 October.', '7/10', '7/10'],
      ['The deadline is 5 April 2026.', 'The deadline is 6 May 2027.', '05/04/2026, 5/4/26', '06/05/2027, 6/5/27'],
      ['The deadline is 5 April 2026.', 'The deadline is 5 April 2027.', '05/04/2026', '05/04/2027'],
      // a time and a year, said in words
      ['Your appointment is at two fifteen.', 'Your appointment is at two thirty.', '2:15. Come 15 minutes early', '2:30. Come 15 minutes early'],
      ['It opened in nineteen eighty-four.', 'It opened in nineteen ninety-four.', '1984: 84 pupils', '1994: 84 pupils'],
      // the month is no "may", nor Bill a bill
      ['The exam is in May.', 'The exam is in June.', 'You may bring a pen. May', 'You may bring a pen. June'],
      ['Ring Bill about it.', 'Ring Ann about it.', 'Your bill. Bill', 'Your bill. Ann'],
      // which one it is, and how many there are
      ['Your payment comes on the 28th.', 'Your payment comes on the 25th.', 'Within 28 days', 'Within 28 days'],
      ['Take the number 30 bus.', 'Take the number 35 bus.', 'Every 30 mins', 'Every 30 mins'],
      ['Go to Ward 12.', 'Go to Ward 14.', 'Ward 12, 12 weeks', 'Ward 14, 12 weeks'],
      ['Come at 10.', 'Come at 11.', '10 children', '10 children'],
      ['It takes two or three weeks.', 'It takes five or six weeks.', '2-3 weeks', '5-6 weeks'],
      ['Ages 5 and 6 go first.', 'Ages 7 and 8 go first.', 'Ages 5-6', 'Ages 7-8'],
      // as it was written
      ['It costs 2 pounds 50 plus a tip.', 'It costs 3 pounds 50 plus a tip.', '£2.50', '£3.50'],
      ['It takes 2 million pounds.', 'It takes 3 million pounds.', '2 million', '3 million'],
      ['Six people have the key.', 'Seven people have the key.', 'Only six people', 'Only seven people'],
      ['We sold ten thousand cakes.', 'We sold twenty thousand cakes.', '10,000 cakes', '20,000 cakes'],
      ['Your scan is at 9.15am.', 'Your scan is at 10am.', '9:15', '10:00']
    ]) assert.equal(swapped(shown, swapsIn(was, now)), is, `${was} ${now}`);
  });

  it('is read in no time, whatever is typed', () => {
    const began = performance.now();
    for (const one of ['1234 ', 'a-1.', 'a', 'a-', '£5 to ', "'s", '1/', '(1) ', '+0 ']) piecesOf(one.repeat(8000 / one.length));
    for (const one of ['1 ', '1-', 'May 5 ']) { const line = one.repeat(600 / one.length); swapped(line, swapsIn(line, `${line}9`)); }
    // one word of 95 fives, every third put right, beside a page of them: half a minute, until so many changes were taken for a line written anew
    const fives = Array(95).fill('5'), other = fives.map((five, i) => (i % 3 ? five : '6'));
    swapped(`${fives.join('-')} `.repeat(16), swapsIn(`A ${fives.join('-')}`, `A ${other.join('-')}`));
    assert.ok(performance.now() - began < 3000, `${Math.round(performance.now() - began)} ms`);
  });
});
