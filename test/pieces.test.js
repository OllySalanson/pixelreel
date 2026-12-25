import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { piecesOf } from '../src/pieces.js';
import { swapped, swapsIn, withLine } from '../src/line.js';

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
      ['We shut at 5.', 'We shut at 1.', 'Shuts 5pm', 'Shuts 1pm'],
      ['The bar shuts at 7.', 'The bar shuts at 11.', 'Shuts 7pm', 'Shuts 11pm'],
      ['The nurse is in at 2.', 'The nurse is in at 10.', 'Nurse, 2pm', 'Nurse, 10'],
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
    // what leads into the first of them is its own where nothing comes after it, and of both in "from £12 to £12"; and two that stand on the picture as in the line go by their place
    for (const [was, now, shown] of [
      ['The fine is \u00a335, or \u00a335 if you pay within 14 days.', 'The fine is \u00a340, or \u00a335 if you pay within 14 days.', { 'Fine \u00a335': 'Fine \u00a340', '\u00a335 or \u00a335': '\u00a340 or \u00a335', '\u00a335 in 14 days': '\u00a335 in 14 days' }],
      ['Your rent goes up from \u00a312 to \u00a312 a week.', 'Your rent goes up from \u00a310 to \u00a312 a week.', { 'Rent now \u00a312': 'Rent now \u00a312', '\u00a312 to \u00a312': '\u00a310 to \u00a312' }],
      ['It is \u00a33 for each of the 8 children in Year 8.', 'It is \u00a33 for each of the 4 children in Year 8.', { '8 children': '4 children', 'Year 8': 'Year 8', 'Year 8: 8 children': 'Year 8: 4 children' }],
      ['Catch bus 4 at 4 on 14 March.', 'Catch bus 4 at 10 on 14 March.', { 'Bus 4 at 4': 'Bus 4 at 10', 'Bus 4': 'Bus 4' }],
      ['Council tax goes up by 3%, and you save 3% if you live alone.', 'Council tax goes up by 5%, and you save 3% if you live alone.', { 'Up 3%': 'Up 5%', 'Save 3%': 'Save 3%', '3%': '3%' }],
      ['Sam needs 5 ml at tea and 5 ml at bedtime.', 'Sam needs 10 ml at tea and 5 ml at bedtime.', { 'Tea: 5 ml': 'Tea: 10 ml', 'Bedtime: 5 ml': 'Bedtime: 5 ml', 'Sam: 5 ml': 'Sam: 5 ml' }],
      // a comma or an "and" in what is said of the first does not hand its words to the second
      ['Warfarin: 5 mg on Monday, Wednesday and Friday and 5 mg on Sunday.', 'Warfarin: 5 mg on Monday, Wednesday and Friday and 3 mg on Sunday.', { 'Wednesday: 5 mg': 'Wednesday: 5 mg', 'Friday: 5 mg': 'Friday: 5 mg', 'Sun 5 mg': 'Sun 3 mg' }],
      ['Take 2 tablets, with food, in the morning and 2 tablets at night.', 'Take 2 tablets, with food, in the morning and 1 tablet at night.', { 'Morning: 2 tablets': 'Morning: 2 tablets', 'Night: 2 tablets': 'Night: 1 tablet' }],
      ['Rent is \u00a3650 for May, June and July and \u00a3650 for August.', 'Rent is \u00a3650 for May, June and July and \u00a3700 for August.', { 'June: \u00a3650': 'June: \u00a3650', 'August: \u00a3650': 'August: \u00a3700' }],
      // the same hour in the morning and at night, half of one, and how often
      ['Take 2 tablets at 8am and 2 tablets at 8pm.', 'Take 2 tablets at 8am and 1 tablet at 8pm.', { '8am: 2 tablets': '8am: 2 tablets', '8pm: 2 tablets': '8pm: 1 tablet' }],
      ['Take half a tablet with food in the morning and half a tablet with food at night.', 'Take half a tablet with food in the morning and one tablet with food at night.', { 'Morning: half a tablet': 'Morning: half a tablet', 'Night: half a tablet': 'Night: one tablet' }],
      ['Calpol twice a day with food, Nurofen twice a day with food.', 'Calpol twice a day with food, Nurofen once a day with food.', { 'Calpol twice a day': 'Calpol twice a day', 'Nurofen twice a day': 'Nurofen once a day' }],
      // an age is no dose, and what is over a number is not what is under it
      ['Give 5 ml to babies under one, and 5 ml to children under five.', 'Give 10 ml to babies under one, and 5 ml to children under five.', { 'Under five: 5 ml': 'Under five: 5 ml', 'Under one: 5 ml': 'Under one: 10 ml' }],
      ['From 6 months give 2.5 ml, from 2 years give 2.5 ml.', 'From 6 months give 2.5 ml, from 2 years give 5 ml.', { 'Under 2 years: 2.5 ml': 'Under 2 years: 2.5 ml' }],
      // what may be said of both, and what the line never says
      ['Give 5 ml of Calpol and 5 ml of Nurofen at bedtime.', 'Give 5 ml of Calpol and 2.5 ml of Nurofen at bedtime.', { 'Bedtime: 5 ml': 'Bedtime: 5 ml', 'Nurofen: 5 ml': 'Nurofen: 2.5 ml' }],
      ['Insulin: inject 10 units before breakfast, then inject 10 units before tea.', 'Insulin: inject 8 units before breakfast, then inject 10 units before tea.', { 'Insulin: 10 units': 'Insulin: 10 units', 'Insulin at teatime: 10 units': 'Insulin at teatime: 10 units' }],
      ['Parked for 2 hours, and the free time is 2 hours.', 'Parked for 3 hours, and the free time is 2 hours.', { 'Over the 2 hour limit': 'Over the 2 hour limit' }],
      // two with a slash, two numbers to ring that end alike, and two days of the month
      ['Blood pressure: 140 over 90 on the left arm, 140 over 90 on the right.', 'Blood pressure: 140 over 90 on the left arm, 150 over 90 on the right.', { 'Left: 140/90': 'Left: 140/90' }],
      ['Ring 01632 960124 in the day and 01632 960124 at night.', 'Ring 01632 960124 in the day and 01632 960199 at night.', { 'Day: 960124': 'Day: 960124' }],
      ['Dentist on 5 May, optician on 5 May.', 'Dentist on 5 May, optician on 12 May.', { 'Dentist 5/5': 'Dentist 5/5' }],
      // what the picture says and the line never does: a noun said once in the line is no sure sign
      ['The morning dose is 10 units and at teatime have 10 units.', 'The morning dose is 14 units and at teatime have 10 units.', { 'Evening dose: 10 units': 'Evening dose: 10 units', 'Morning dose: 10 units': 'Morning dose: 14 units' }],
      ['The left eye needs 2 drops and the other one needs 2.', 'The left eye needs 3 drops and the other one needs 2.', { 'Right eye: 2 drops': 'Right eye: 2 drops', 'Left eye: 2 drops': 'Left eye: 3 drops' }],
      ['The first child gets \u00a326 a week and the second gets \u00a326 a week.', 'The first child gets \u00a327 a week and the second gets \u00a326 a week.', { '2nd child: \u00a326': '2nd child: \u00a326', '1st child: \u00a326': '1st child: \u00a327' }],
      ['Metformin 500 mg with breakfast; metformin 500 mg with dinner.', 'Metformin 500 mg with breakfast; metformin 1000 mg with dinner.', { 'Metformin 500 mg': 'Metformin 500 mg', 'Dinner: 500 mg': 'Dinner: 1000 mg' }],
      // the label of a few words that the line has in one place only
      ['Adults take 2 tablets, and children take 2 tablets a day.', 'Adults take 2 tablets, and children take 1 tablet a day.', { 'Adults: 2 tablets a day': 'Adults: 2 tablets a day', 'Children: 2 tablets a day': 'Children: 1 tablet a day' }],
      ['Call 999 for a fire and ring 999 for a stolen bike.', 'Call 999 for a fire and ring 101 for a stolen bike.', { 'Fire? Ring 999': 'Fire? Ring 999', 'Stolen bike: ring 999': 'Stolen bike: ring 101' }],
      // a short hour is either's, and so is a day of the month
      ['Take one at 8am and one at 8pm.', 'Take one at 9am and one at 8pm.', { 'Night pill at 8': 'Night pill at 8', '8am': '9am', '8pm': '8pm' }],
      ['Your appointment is at 10am on 2 March, in room 10.', 'Your appointment is at 2.30pm on 2 March, in room 10.', { '10am': '2.30pm', 'Room 10': 'Room 10', 'At 10 in room 10': 'At 2.30pm in room 10' }],
      ['Rent is due on the 5th and your jab is on 5 June.', 'Rent is due on the 6th and your jab is on 5 June.', { 'Jab: 5 June': 'Jab: 5 June' }],
      // two on the picture in the other order, and somebody who is "she" the second time
      ['Have 10 units before breakfast and 10 units before tea.', 'Have 10 units before breakfast and 14 units before tea.', { 'Evening 10, morning 10': 'Evening 10, morning 10', 'Tea 10, breakfast 10': 'Tea 14, breakfast 10' }],
      ['Gran takes 2 pills at 8 and she takes 2 pills at noon.', 'Gran takes 3 pills at 8 and she takes 2 pills at noon.', { 'Gran at lunchtime: 2 pills': 'Gran at lunchtime: 2 pills' }],
      // the line's own words, and the whole of it
      ['Bake for 20 minutes, turn it round and bake for another 20 minutes.', 'Bake for 20 minutes, turn it round and bake for another 10 minutes.', { 'Another 20 minutes': 'Another 10 minutes' }],
      ['Two pizzas for \u00a312, or two for \u00a312 with chips.', 'Two pizzas for \u00a312, or two for \u00a315 with chips.', { 'Two pizzas for \u00a312, or two for \u00a312 with chips.': 'Two pizzas for \u00a312, or two for \u00a315 with chips.' }]
    ]) for (const [before, after] of Object.entries(shown)) assert.equal(swapped(before, swapsIn(was, now)), after, `${now} ${before}`);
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

  // a tester and a reader, 25 Dec 2026: "two tablets" put right to three made "Step 2" Step 3, and "every 4 to 6 hours" put right to "4 to 8" made the first dose 8am
  it('never touches a figure that the line does not point at', () => {
    for (const [was, now, shown] of [
      ['Take two tablets twice a day.', 'Take three tablets twice a day.', { '2 tablets': '3 tablets', '2 x a day': '2 x a day', 'Step 2': 'Step 2', 'Type 2 diabetes': 'Type 2 diabetes', 'No. 2': 'No. 2', 'Dose 2': 'Dose 2', '2 High Street': '2 High Street', '2 of 12': '2 of 12' }],
      ['Take 2 tablets.', 'Take 3 tablets.', { '2 tablets': '3 tablets', '2': '3', 'Two tablets': 'Three tablets', 'Step 2': 'Step 2', 'Room 2': 'Room 2', 'Not before 2pm': 'Not before 2pm', '2nd visit': '2nd visit', 'Max 2': 'Max 2' }],
      ['Put 2 drops in both eyes.', 'Put 3 drops in both eyes.', { '2 eyes': '2 eyes', '2 drops': '3 drops' }],
      ['Wait four hours between doses.', 'Wait six hours between doses.', { 'Max 4 a day': 'Max 4 a day', '4 hours': '6 hours', '4': '4' }],
      ['Take paracetamol every 4 to 6 hours.', 'Take paracetamol every 4 to 8 hours.', { 'First dose 6am': 'First dose 6am', '6pm': '6pm', '4-6 hours': '4-8 hours', 'Every 6 hours': 'Every 8 hours' }],
      ['The club is for ages 9 to 11.', 'The club is for ages 7 to 11.', { 'Starts 9am': 'Starts 9am', 'Ages 9-11': 'Ages 7-11' }],
      ['The party is on the 5th of May.', 'The party is on the 6th of May.', { 'Leo is 5': 'Leo is 5', '5 Elm Road': '5 Elm Road', '5 balloons': '5 balloons', '5 May': '6 May', '5th': '6th', 'Year 5': 'Year 5' }],
      ['We won 3-1.', 'We won 3-2.', { '1st half': '1st half', '1 goal by Sam': '1 goal by Sam', '3-1': '3-2' }],
      ['We open at half nine.', 'We open at half ten.', { '9 Mill Road': '9 Mill Road', '9 staff': '9 staff', 'Half nine': 'Half ten' }],
      ['We open 9 to 5 on weekdays.', 'We open 10 to 5 on weekdays.', { '9am to 5pm': '10am to 5pm', '9-5': '10-5', '9 rooms': '9 rooms' }],
      // one tablet and more of them, and how the picture writes it
      ['Take two paracetamol, four times a day.', 'Take one paracetamol, four times a day.', { '2 paracetamol': '1 paracetamol', '4 times a day': '4 times a day' }],
      ['Take 2 tablets at breakfast and 1 tablet at tea.', 'Take 3 tablets at breakfast and 2 tablets at tea.', { 'Breakfast 2, tea 1': 'Breakfast 3, tea 2' }],
      ['Yoga is on Monday and Wednesday.', 'Yoga is on Tuesday and Thursday.', { 'Mon and Wed': 'Tue and Thu', 'Every Mon and Wed': 'Every Tue and Thu' }]
    ]) for (const [words, is] of Object.entries(shown)) assert.equal(swapped(words, swapsIn(was, now)), is, `${now} ${words}`);
  });

  it('guesses at neither of two equal doses: a label that does not say which goes, and the caption says the line', () => {
    const scene = (caption, ...labels) => ({ title: 'Your insulin', caption, say: 'Take 10 units before breakfast and 10 units before tea.', picture: { type: 'stage', things: labels.map((label, i) => ({ id: `pen-${i}`, is: 'pen', label })) } });
    const now = 'Take 10 units before breakfast and 14 units before tea.', after = (...given) => { const { scene: one } = withLine(scene(...given), now); return [one.title, one.caption, ...one.picture.things.map(({ label }) => label)]; };
    assert.deepEqual(after('Twice a day', '10 units', 'Tea: 10 units', 'Breakfast: 10 units'), ['Your insulin', now, undefined, 'Tea: 14 units', 'Breakfast: 10 units']);
    assert.deepEqual(after('10 units', 'Tea: 10 units'), ['Your insulin', now, 'Tea: 14 units'], 'a caption that does not say which');
    assert.deepEqual(after('Twice a day', 'Tea: 10 units'), ['Your insulin', 'Twice a day', 'Tea: 14 units'], 'nothing in doubt, and nothing else changed');
    assert.deepEqual(after('Twice a day', 'Evening dose: 10 units', '10 minutes to rest', 'Room 10'), ['Your insulin', now, undefined, '10 minutes to rest', 'Room 10'], 'an old dose is never left there as if it were right');
    // half of it put right would be a total that is wrong
    const sum = withLine({ title: 'Insulin', caption: 'Breakfast 10, tea 10, total 20', say: '10 units at breakfast and 10 units at tea is 20 units a day.' }, '8 units at breakfast and 10 units at tea is 18 units a day.').scene;
    assert.equal(sum.caption, '8 units at breakfast and 10 units at tea is 18 units a day.');
  });

  // a third reader, of a hundred scenes: "Morning: 10" stayed without a word, over a voice that said 12
  it('shows the start of a line too long to be shown whole, and never one dose changed beside another left as it was', () => {
    const said = (say, now, caption, title = 'Your doses') => withLine({ title, caption, say }, now).scene;
    const long = (one, two) => `Give yourself ${one} units of the fast insulin into your tummy about ten minutes before you sit down to breakfast, and ${two} units of the slow insulin into your leg just before you go up to bed.`;
    const { caption } = said(long('twelve', 'eight'), long('fourteen', 'six'), 'Twelve in the morning, eight at night.');
    assert.match(caption, /^Give yourself fourteen units .*\u2026$/);
    assert.ok(caption.length <= 160 && long('fourteen', 'six').startsWith(caption.slice(0, -1)), caption);
    const bus = (many) => `Have ${many} pound coins ready in your hand for the bus, because the driver will not give you any change.`;
    assert.equal(said(bus('three'), bus('four'), 'Keep this', 'Three coins for the bus').title, 'Have four pound coins ready in your hand for the bus\u2026');
    const tablet = (many) => `Take ${many} of the small white tablets with a big glass of water every night, just before you go to sleep.`;
    assert.match(said(tablet('two'), tablet('one'), 'Keep this', 'Two at bedtime').title, /^Take one of the small white tablets/);
  });

  it('begins what is cut at its first word, where a never or an unless may be', () => {
    const say = 'Never, however bad the pain is and whatever anybody else tells you, take more than 8 tablets in a day or 6 tablets in a night.';
    assert.equal(withLine({ title: 'More than 8: stop', caption: 'Keep this', say }, say.replace('8', '6').replace('or 6', 'or 4')).scene.title, 'Never, however bad the pain is and whatever anybody else tells you\u2026');
    const nurse = (units) => `We ring you in 12 days. Take ${units} units with your breakfast every day and keep a note of it in the little blue book that the nurse gave you on the ward, and show it to us.`;
    assert.match(withLine({ title: 'Your units', caption: 'Morning: 10', say: nurse(10) }, nurse(12)).scene.caption, /Take 12 units with your breakfast .*\u2026$/);
  });

  it('is not parted by the full stop of a word written short, and knows a maximum, a bus and a time by what they are', () => {
    const after = (say, now, ...labels) => withLine({ title: 'A card', caption: 'Keep this', say, picture: { type: 'stage', things: labels.map((label, i) => ({ id: `card-${i}`, is: 'card', label })) } }, now).scene.picture.things.map(({ label }) => label);
    assert.deepEqual(after('Take 10 units a.m. with breakfast and 10 units p.m. with supper.', 'Take 10 units a.m. with breakfast and 14 units p.m. with supper.', 'Breakfast: 10 units', 'Supper: 10 units'), ['Breakfast: 10 units', 'Supper: 14 units']);
    assert.deepEqual(after('Pay \u00a350 to Mr. Khan and \u00a350 to Mrs. Lee.', 'Pay \u00a350 to Mr. Khan and \u00a375 to Mrs. Lee.', 'Mr Khan: \u00a350', 'Mrs Lee: \u00a350'), ['Mr Khan: \u00a350', 'Mrs Lee: \u00a375']);
    assert.deepEqual(after('Take two tablets every six hours, and never more than six in a day.', 'Take one tablet every six hours, and never more than four in a day.', 'No more than six a day'), ['No more than four a day']);
    assert.deepEqual(after('The 42 leaves at 9:30 from the station.', 'The 14 leaves at 9:30 from the station.', 'The 42 leaves at 9:30', 'Bus 42'), ['The 14 leaves at 9:30', 'Bus 14']);
    assert.deepEqual(after('The 7:52 bus gets you to school at 8:20, ten minutes before the bell.', 'The 7:42 bus gets you to school at 8:10, twenty minutes before the bell.', '7:52', '8:20', 'Bell 8:30'), ['7:42', undefined, 'Bell 8:30']);
    assert.deepEqual(after('Take one metformin tablet with breakfast.', 'Take two metformin tablets with breakfast.', '1 tablet'), [undefined], 'never "1 tablets"');
    assert.deepEqual(after('You have type 2 diabetes, so take one metformin tablet a day.', 'You have type 2 diabetes, so take two metformin tablets a day.', 'Type 2', '1 tablet'), ['Type 2', undefined]);
    assert.deepEqual(after('Your hearing is at 16:30 in court 2. Please be there by 16:30.', 'Your hearing is at 16:30 in court 2. Please be there by 12:40.', 'By 16:30', 'Court 2'), ['By 12:40', 'Court 2']);
    assert.deepEqual(after('Prenez 3 comprim\u00e9s le matin et 3 comprim\u00e9s le soir.', 'Prenez 2 comprim\u00e9s le matin et 3 comprim\u00e9s le soir.', 'Matin : 3', 'Soir : 3'), ['Matin : 2', 'Soir : 3']);
  });

  it('puts a table and a comparison right too, which have no label that could go', () => {
    const shown = (picture, say, now) => JSON.stringify(withLine({ title: 'A card', caption: 'Keep this', say, picture }, now).scene.picture);
    assert.match(shown({ type: 'compare', bad: { icon: 'fire', label: '200 degrees' }, good: { icon: 'thermometer', label: '160 degrees' } }, 'Do not roast it at 200 degrees. Roast it at 160.', 'Do not roast it at 200 degrees. Roast it at 150.'), /200 degrees.*150 degrees/);
    assert.match(shown({ type: 'icons', items: [{ icon: 'thermometer', label: '180 degrees' }, { icon: 'clock', label: '40 minutes' }] }, 'Bake it at 180 for forty minutes.', 'Bake it at 160 for forty minutes.'), /160 degrees.*40 minutes/);
  });

  it('knows a dose by its size, a street by its number, and two weeks from two tests', () => {
    const after = (say, now, ...labels) => withLine({ title: 'A card', caption: 'Keep this', say, picture: { type: 'stage', things: labels.map((label, i) => ({ id: `card-${i}`, is: 'card', label })) } }, now).scene.picture.things.map(({ label }) => label);
    assert.deepEqual(after('Take 10 units with breakfast.', 'Take 14 units with breakfast.', 'Dose 10', 'Dose 2'), [undefined, 'Dose 2']);
    assert.deepEqual(after("Leave the key at 12 Church Road before 12 o'clock.", "Leave the key at 15 Church Road before 12 o'clock.", '12 Church Road', 'Before 12'), ['15 Church Road', 'Before 12']);
    assert.deepEqual(after('You have two blood tests. The second one is two weeks after the first.', 'You have two blood tests. The second one is four weeks after the first.', 'Two weeks later', 'Two blood tests'), ['Four weeks later', 'Two blood tests']);
  });

  it('never leaves an old figure in silence: where nothing says what it is of, its label goes and the line is shown', () => {
    const after = (say, now, ...labels) => { const { scene } = withLine({ title: 'A card', caption: 'Keep this', say, picture: { type: 'stage', things: labels.map((label, i) => ({ id: `card-${i}`, is: 'card', label })) } }, now); return [scene.caption, ...scene.picture.things.map(({ label }) => label)]; };
    const [units, more] = ['Take 10 units before breakfast and 14 units before tea.', 'Take 12 units before breakfast and 16 units before tea.'];
    for (const label of ['Morning: 10', 'AM 10, PM 14', 'B 10, T 14', 'Dial to 10', '1st jab 10, 2nd jab 14']) assert.deepEqual(after(units, more, label, 'Room 10', '10 High Street', '10 June', '10 minutes to rest'), [more, undefined, 'Room 10', '10 High Street', '10 June', '10 minutes to rest'], label);
    const [small, less] = ['The small one is 8 milligrams, the middle one 16 and the large one 32.', 'The small one is 4 milligrams, the middle one 8 and the large one 16.'];
    assert.deepEqual(after(small, less, 'S 8, M 16, L 32'), [less, undefined]);
    assert.deepEqual(after('Take the antibiotic for 7 days.', 'Take the antibiotic for 10 days.', '7 friends', '7% off'), ['Take the antibiotic for 10 days.', undefined, '7% off']);
    assert.deepEqual(after('Use the cream twice a day.', 'Use the cream three times a day.', '2 times a day', 'Twice a day', '2 tubes'), ['Use the cream three times a day.', undefined, 'Three times a day', '2 tubes']);
    assert.deepEqual(after('His oxygen was 92 percent, and we want it above 94.', 'His oxygen was 94 percent, and we want it above 96.', '92% now, above 94% is the aim'), ['His oxygen was 94 percent, and we want it above 96.', undefined]);
  });

  // two readers of two hundred and seventy lines and a hundred and fifty scenes, 25 Dec 2026: "25th" under a bill became 35 when £25 was put right to £35, and LEEDS 4 HULL 2 half changed
  it('knows a day and a time from a sum, and follows a figure in short, by its age, its year or the word before it', () => {
    for (const [was, now, shown] of [
      ['Pay £25 by the 25th.', 'Pay £35 by the 25th.', { '25th': '25th', '25': '25', 'Pay £25': 'Pay £35' }],
      ['The fare is £2.30. Your bus is the 2.30.', 'The fare is £2.80. Your bus is the 2.30.', { '2.30': '2.30', '£2.30': '£2.80' }],
      ['Leeds got 4 goals, Hull 2.', 'Leeds got 5 goals, Hull 3.', { 'LEEDS 4 HULL 2': 'LEEDS 5 HULL 3' }],
      ['Cook it to 75 degrees.', 'Cook it to 80 degrees.', { '75\u00b0C': '80\u00b0C', '75\u00b0': '80\u00b0', 'Over 75 C': 'Over 80 C', 'Plan C': 'Plan C' }],
      ['A child of 6 has 5 ml.', 'A child of 8 has 5 ml.', { 'Age 6': 'Age 8', 'Aged 6: 5 ml': 'Aged 8: 5 ml', '6 years': '8 years', 'Room 6': 'Room 6' }],
      ['The run is 100 metres in 14 seconds.', 'The run is 200 metres in 29 seconds.', { '100m in 14s': '200m in 29s' }],
      ['The bill is for 286 cubic metres, or 3,215 kilowatt hours.', 'The bill is for 290 cubic metres, or 3,300 kilowatt hours.', { '286 m\u00b3': '290 m\u00b3', '3,215 kWh': '3,300 kWh' }],
      ['Year 4 are off to the museum.', 'Year 5 are off to the museum.', { 'Year 4 visits the Science Museum': 'Year 5 visits the Science Museum', 'Year 4 - 11 December': 'Year 5 - 11 December', '4 coaches': '4 coaches' }],
      ['The mill began in 1863.', 'The mill began in 1868.', { 'Started in 1863': 'Started in 1868', 'Room 1863': 'Room 1863' }],
      ['We won 3-1.', 'We won 3-2.', { 'FINAL SCORE 3-1': 'FINAL SCORE 3-2' }],
      ['The coach is home at 3.45.', 'The coach is home at 3.50.', { 'Back about 3.45': 'Back about 3.50', '3.45 kg': '3.45 kg' }],
      ['It is a walk of 10 minutes.', 'It is a walk of 15 minutes.', { '10 MINUTE WALK': '15 MINUTE WALK' }],
      ['Each half is 45 minutes.', 'Each half is 40 minutes.', { 'First half: 45 minutes': 'First half: 40 minutes' }],
      ['The top number was 150 and the bottom number was 90.', 'The top number was 140 and the bottom number was 80.', { 'Your reading: 150/90': 'Your reading: 140/80', '24/7': '24/7' }],
      ['Take 2 paracetamol when it hurts.', 'Take 1 paracetamol when it hurts.', { '2 tablets': '1 tablet', '2 tablets, 4 times a day': '1 tablet, 4 times a day' }],
      ['Add 200 grams of flour.', 'Add 250 grams of flour.', { '200 g': '250 g', 'Oven at 200': 'Oven at 200' }],
      ['Never take more than 8 in a day.', 'Never take more than 6 in a day.', { 'MAX 8': 'MAX 6', '8 a day at most': '6 a day at most' }],
      ['Otwarte od 9 do 17.', 'Otwarte od 8 do 18.', { '9-17': '8-18', 'OD 9 DO 17': 'OD 8 DO 18' }],
      ['We open at 10:00.', 'We open at 09:00.', { 'OPENS 10:00': 'OPENS 09:00' }],
      ['We sold a dozen eggs.', 'We sold two dozen eggs.', { 'SOLD: A DOZEN': 'SOLD: TWO DOZEN' }],
      ['Lunch ends at half past twelve.', 'Lunch ends at half past one.', { '12:30': '1:30' }],
      ['Ring 020 7946 0123.', 'Ring 020 7946 0456.', { '(020) 7946 0123': '(020) 7946 0456' }],
      ['Sam came second.', 'Sam came third.', { '30 second sprint': '30 second sprint', Second: 'Third' }],
      ['Have your last meal at 7 tonight. You go in at 7 tomorrow morning.', 'Have your last meal at 6 tonight. You go in at 7 tomorrow morning.', { '7am': '7am', '7pm': '6pm' }]
    ]) for (const [words, is] of Object.entries(shown)) assert.equal(swapped(words, swapsIn(was, now)), is, `${now} ${words}`);
  });

  it('says the line whole in a caption that is in doubt: no sentence of it ends at "8 p.m.", and none is without the question it answers', () => {
    const caption = (say, now) => withLine({ title: 'A card', caption: '5 ml', say, picture: { type: 'stage', things: [] } }, now).scene.caption;
    const card = ' Ring the ward if anybody is unsure about it, and please do keep this card somewhere you will see it, such as the fridge door, or beside the kettle.';
    assert.equal(caption(`Take 5 ml at 8 a.m. and 5 ml at 8 p.m. every day.${card}`, `Take 5 ml at 8 a.m. and 10 ml at 8 p.m. every day.${card}`), 'Take 5 ml at 8 a.m. and 10 ml at 8 p.m. every day.');
    const first = 'Please check the bottle first, because they are not all the same, and the little ones have less of it than you may well think.';
    assert.equal(caption(`${first} Is she under 5? Give 5 ml. Is she over 5? Give 5 ml, twice.`, `${first} Is she under 5? Give 2.5 ml. Is she over 5? Give 5 ml, twice.`), `${first} Is she under 5? Give 2.5 ml.`);
  });

  it('takes any line for any other, as somebody is still typing it', () => {
    assert.doesNotThrow(() => swapsIn('5 ml night.', 'ml 2'));
    const lines = ['Take 2 tablets in the morning and 2 at night.', 'Take two tablets at 8am and one at 8pm.', 'Pay £14.50 by 3 May.', 'Ring 01632 960124 at half past nine.', '5 ml night.', 'Half a tablet, 24/7'];
    for (const was of lines) for (const line of lines) for (let n = 0; n <= line.length; n++) for (const now of [line.slice(0, n), line.slice(n), `${was.slice(0, n)}${line.slice(n)}`]) assert.doesNotThrow(() => swapped('8pm: half a tablet. 2 tablets, £14.50', swapsIn(was, now)), `${was} > ${now}`);
    assert.equal(swapped('8pm: half a tablet', swapsIn('Half a tablet at 8am. Half a tablet at 8pm.', 'Half a tablet at 8am. One tablet at 8pm.')), '8pm: one tablet', 'no capital in the middle');
  });

  it('is read in no time, whatever is typed', () => {
    const began = process.cpuUsage();   // its own time, however busy the machine is
    for (const one of ['1234 ', 'a-1.', 'a', 'a-', '£5 to ', "'s", '1/', '(1) ', '+0 ']) piecesOf(one.repeat(8000 / one.length));
    for (const one of ['1 ', '1-', 'May 5 ']) { const line = one.repeat(600 / one.length); swapped(line, swapsIn(line, `${line}9`)); swapped(line, swapsIn(line, line.replace(/[15](?=\D*$)/, '9'))); }
    assert.deepEqual(swapsIn('1-'.repeat(1400), '1-'.repeat(7900)), [], 'longer than anybody says');
    // one word of 95 fives, every third put right, beside a page of them: half a minute, until so many changes were taken for a line written anew
    const fives = Array(95).fill('5'), other = fives.map((five, i) => (i % 3 ? five : '6'));
    swapped(`${fives.join('-')} `.repeat(16), swapsIn(`A ${fives.join('-')}`, `A ${other.join('-')}`));
    const { user, system } = process.cpuUsage(began), took = Math.round((user + system) / 1000);
    assert.ok(took < 3000, `${took} ms`);
  });
});
