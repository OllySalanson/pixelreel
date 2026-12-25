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

  // 424 changes of a line as people make them, by somebody who had not seen the rules, shown 1,371 ways: the rules before put 671 right, and these 1,278 (25 Dec 2026)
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

  it('is read in no time, whatever is typed', () => {
    const began = performance.now();
    for (const one of ['1234 ', 'a-1.', 'a', 'a-', '£5 to ', "'s", '1/', '(1) ', '+0 ']) piecesOf(one.repeat(8000 / one.length));
    for (const one of ['1 ', '1-', 'May 5 ']) { const line = one.repeat(600 / one.length); swapped(line, swapsIn(line, `${line}9`)); }
    assert.ok(performance.now() - began < 3000, `${Math.round(performance.now() - began)} ms`);
  });
});
