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

  // the same number twice in a line with nothing between: the dose had changed with how often it is taken (25 Dec 2026)
  it('changes how often, how long or how many, and never the dose beside it', () => {
    for (const [was, now, shown] of [
      ['Take 2 tablets 2 times a day.', 'Take 2 tablets 3 times a day.', { '2 tablets': '2 tablets', '2 times a day': '3 times a day', '2 tablets, 2 times a day': '2 tablets, 3 times a day' }],
      ['Give 10 ml 10 minutes before food.', 'Give 10 ml 30 minutes before food.', { '10 ml': '10 ml', '10ml': '10ml', '10 minutes before': '30 minutes before' }],
      ['Give 5ml 4 times a day for 5 days.', 'Give 5ml 4 times a day for 7 days.', { '5 ml': '5 ml', '5ml': '5ml', '5 days': '7 days', 'For 5 days': 'For 7 days' }],
      ['Take 10mg for 10 days.', 'Take 10mg for 14 days.', { '10 mg': '10 mg', '10mg': '10mg', '10 days': '14 days' }],
      ['Take 1 puff 2 times a day, 2 puffs if you wheeze.', 'Take 1 puff 3 times a day, 2 puffs if you wheeze.', { '1 puff': '1 puff', '2 puffs': '2 puffs', '2 times a day': '3 times a day' }],
      ['Take 2 capsules 2 hours before bed.', 'Take 2 capsules 1 hour before bed.', { '2 capsules': '2 capsules', '2 hours before': '1 hour before' }],
      ['You pay 5% and we pay 5%.', 'You pay 5% and we pay 8%.', { 'You: 5%': 'You: 5%', 'You pay 5%': 'You pay 5%', 'We pay 5%': 'We pay 8%' }],
      ['VAT is 20% and the discount is 20%.', 'VAT is 20% and the discount is 25%.', { 'VAT 20%': 'VAT 20%' }],
      ['We take \u00a350 on 1 May and \u00a350 on 1 June.', 'We take \u00a350 on 1 May and \u00a360 on 1 June.', { '1 May: \u00a350': '1 May: \u00a350', '1 June: \u00a350': '1 June: \u00a360', '\u00a350 on 1 June': '\u00a360 on 1 June' }]
    ]) for (const [before, after] of Object.entries(shown)) assert.equal(swapped(before, swapsIn(was, now)), after, `${now} ${before}`);
  });

  // of two alike only the one that the picture's words are said of is changed, and where they do not say which, neither: the wrong one of two doses is worse than an old one (25 Dec 2026)
  it('changes the one of two equal figures that is meant, and neither where that is not plain', () => {
    const pairs = [   // the line, with # where the figure stands; what it is and what it is put right to; what is shown of the first, and of the second
      ['Insulin: # before breakfast, # before tea.', '10 units', '14 units', ['10 units before breakfast', 'Breakfast: 10 units', 'Breakfast 10 units'], ['10 units before tea', 'Tea: 10 units', 'Before tea 10 units']],
      ['Before breakfast #, before tea #.', '2 puffs', '1 puff', ['Before breakfast 2 puffs', '2 puffs before breakfast'], ['2 puffs before tea', 'Before tea: 2 puffs']],
      ['Take # in the morning and # at night.', '2 tablets', '3 tablets', ['Morning: 2 tablets'], ['2 tablets at night']],
      ['It is # with food, # without food.', '5 ml', '10 ml', [], ['5 ml without food']],
      ['Iron #, zinc #.', '5 mg', '8 mg', ['Iron 5 mg', '5 mg of iron'], ['5 mg zinc', 'Zinc: 5 mg']],
      ['Gas is # a month and electric is # a month.', '\u00a380', '\u00a395', ['Gas \u00a380', 'Gas: \u00a380 a month'], ['Electric \u00a380', 'Electric: \u00a380 a month']],
      ['We take # on 1 May and # on 1 June.', '\u00a350', '\u00a360', ['1 May: \u00a350', '\u00a350 on 1 May'], ['1 June: \u00a350', '\u00a350 on 1 June']],
      ['You pay # and we pay #.', '5%', '8%', ['You: 5%'], ['We pay 5%']],
      ['Bus # goes from stop #.', '5', '8', ['Bus 5'], ['Stop 5']],
      ['The shop is open from # to #, every day.', '8', '7', [], []]
    ];
    for (const [line, is, now, first, second] of pairs) {
      const [head, middle, tail] = line.split('#'), said = (one, two) => `${head}${one}${middle}${two}${tail}`, was = said(is, is);
      for (const [n, right] of [said(now, is), said(is, now)].entries()) {
        for (const [of, shown] of [first, second].entries()) for (const text of shown) assert.equal(swapped(text, swapsIn(was, right)), of === n ? text.replace(is, now) : text, `${right} ${text}`);
        for (const text of [is, `Now ${is}`]) assert.equal(swapped(text, swapsIn(was, right)), text, `${right} ${text}: which?`);
        assert.equal(swapped(was, swapsIn(was, right)), right);
      }
    }
    assert.equal(swapped('8 to 8', swapsIn('We are open from 8 to 8, 7 days a week.', 'We are open from 7 to 8, 7 days a week.')), '7 to 8');
    assert.equal(swapped('You owe \u00a330', swapsIn('You owe \u00a330, and \u00a330 more if you are late.', 'You owe \u00a330, and \u00a350 more if you are late.')), 'You owe \u00a330');
    assert.equal(swapped('4 times a day', swapsIn('Take 4 tablets 4 times a day for 4 days.', 'Take 4 tablets 3 times a day for 4 days.')), '3 times a day');
    assert.equal(swapped('Opens at 7', swapsIn('Room 7 opens at 7.', 'Room 9 opens at 7.')), 'Opens at 7');
  });

  it('is read in no time, whatever is typed', () => {
    const began = performance.now();
    for (const one of ['1234 ', 'a-1.', 'a', 'a-', '£5 to ', "'s", '1/', '(1) ', '+0 ']) piecesOf(one.repeat(8000 / one.length));
    for (const one of ['1 ', '1-', 'May 5 ']) { const line = one.repeat(600 / one.length); swapped(line, swapsIn(line, `${line}9`)); swapped(line, swapsIn(line, line.replace(/[15](?=\D*$)/, '9'))); }
    assert.ok(performance.now() - began < 3000, `${Math.round(performance.now() - began)} ms`);
  });
});
