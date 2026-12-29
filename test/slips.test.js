// Where a letter says it: which of its sentences stands beside a scene (service/slips.mjs), that nothing of a letter is kept, and how the page keeps the
// lines and shows them (site/js/slip.js).
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { Reels } from '../service/reels.mjs';
import { pageLines } from '../service/pdf.mjs';
import { figuresIn, isLetter, quotesFor, sentencesOf, WHOLE_MOST, WORDS_MOST } from '../service/slips.mjs';
import { DiskStore } from '../service/store.mjs';
import { MINE } from '../site/js/mine.js';
import { keepSlips, keptSlips, slipParts, slipPlace, slipsOf } from '../site/js/slip.js';
import { dropOldWords, forgetWords, TAB_WORDS_AT, WORDS_KEEP_MS } from '../site/js/unsent.js';
import { watching } from './watched.js';

const LETTER = `Dear Ms Ashdown,

Our reference: PEN/4471902

We have not received your Self Assessment tax return for the year ended 5 April 2025. It was due by 31 January 2026, so we have charged you a penalty of £100.

If you do not send it by 30 April 2026 we will charge you a further £10 for each day it is late, up to 90 days.

You can pay online, in our app or by calling 0800 496 0142. Our lines are open 8am to 6pm, Monday to Friday.

If you think we are wrong you can appeal. You must do this within 30 days of the date of this letter.

Yours sincerely,
The Penalties Team`;
const scene = (caption, say = '', title = '') => ({ title, caption, say });
const saysOf = (...scenes) => quotesFor(scenes, LETTER);

describe('the letter beside its scenes', () => {
  it('knows a figure however it is written', () => {
    const is = (words) => figuresIn(words).map((one) => one.is);
    assert.deepEqual(is('£1,200.00'), is('1200 pounds'));
    assert.deepEqual(is('by 31st March 2027'), is('on 31/3/2027'));
    assert.deepEqual(is('March 31'), is('31 March'));
    assert.deepEqual(is('at 5pm'), is('at 17:00'));
    assert.deepEqual(is('ring 0800 496 0142'), is('ring 08004960142'));
    assert.deepEqual(is('within two weeks'), is('within 14 days'));
    assert.deepEqual(is('Room 101 is up the stairs and I have one cat').filter((one) => !one.startsWith('ring')), []);
  });

  it('shows the sentence that says a scene\'s sum, day or number, cut out of the letter as it stands, with the figure marked', () => {
    const [sum, day, ring] = saysOf(scene('HMRC has charged you £100.'), scene('Send it by 30 April.'), scene('Pay on 0800 496 0142.'));
    assert.deepEqual(sum, { said: 'We have not received your Self Assessment tax return for the year ended 5 April 2025. It was due by 31 January 2026, so we have charged you a penalty of £100.', marks: ['£100'] }, 'with what "it" is');
    assert.match(day.said, /^If you do not send it by 30 April 2026 we will charge you/);
    assert.deepEqual(day.marks, ['30 April 2026']);
    assert.deepEqual(ring.marks, ['0800 496 0142']);
    const plain = LETTER.replace(/\s+/g, ' ');
    for (const { said, marks } of [sum, day, ring]) {
      assert.ok(plain.includes(said), said);
      for (const mark of marks) assert.ok(said.includes(mark));
    }
  });

  it('shows nothing where the letter does not say it, and never the wrong thing for a length of time', () => {
    assert.deepEqual(saysOf(scene('This letter is from the tax office.')), [null], 'no figure, no slip');
    assert.deepEqual(saysOf(scene('You owe £250.')), [null], 'a sum that is not in the letter is not dressed up as if it were');
    assert.deepEqual(saysOf(scene('Ring Citizens Advice on 0800 144 8848.')), [null], 'nor a number that is ours');
    const [appeal] = saysOf(scene('Appeal within 30 days.', 'You can appeal within 30 days if you think they are wrong.'));
    assert.match(appeal.said, /within 30 days of the date of this letter/);
    assert.deepEqual(quotesFor([scene('Wait 30 days for a kettle.')], `${LETTER}\n\nWe keep calls for 30 days.`), [null], 'said of two things and about neither');
  });

  it('calls a letter a letter, and a message or a notice what it is', () => {
    for (const one of [LETTER, 'Dear parent,\nTrip on Friday.', 'Please pay.\n\nYours faithfully,\nThe council', 'Our ref: 12/9\nYou owe £3']) assert.equal(isLetter(one), true, one);
    assert.equal(isLetter('Please pay.\n  Kind regards , \nAnn'), true);
    for (const one of ['hi its dave from the flat, rent is £400 and its due friday, dont be late', 'POOL RULES\nNo running. £5 fine.', '1. The Tenant shall pay £900 a month.', '']) assert.equal(isLetter(one), false, one);
  });

  it('cuts a letter into its sentences and its lines', () => {
    const all = sentencesOf('Total to pay: £40\nPay by: 3 May\n\nThis is a long line of a letter that a page has broken in two just as\nit was printed. Then another. Mrs. Jones will call.');
    assert.deepEqual(all.slice(0, 3), ['Total to pay: £40', 'Pay by: 3 May', 'This is a long line of a letter that a page has broken in two just as it was printed.']);
  });
});

// shown as what "Your letter says", a line was cut to the words round its figure, and lost the "do not" it began with (24 Dec 2026)
describe('a line of the letter that is cut', () => {
  const quote = (paper, caption) => quotesFor([scene(caption)], `Dear Sam,\n\n${paper}\n\nYours sincerely,`)[0]?.said ?? null;

  // cut to the words round its figures, rent still owed was shown as "you still owe £845.00 in rent ... has been paid." (found on 25 Dec 2026)
  it('is never one with a sum, a day or a word that turns it round: that is whole, however long', () => {
    for (const [paper, caption] of [
      ['You do not have to pay any of the charges that are listed on the back of this letter, including the late payment fee of £45.', 'A £45 late fee'],
      ['If you have not told us by then why you cannot pay, and have not rung us, we will go to court and £85.00 of costs will be added to what you owe.', '£85 of costs'],
      ['You must pay £120 by 14 January, and if you do we will close the case and write to you to confirm it, unless you are getting Universal Credit, in which case you owe nothing.', '£120 by 14 January'],
      ['Your rent of £640.00 for the flat at 14 Mill Lane for the month of December, which we wrote to you about on two occasions in the last few weeks, should have been paid by Friday.', 'Rent of £640'],
      ['Our records show that you still owe £845.00 in rent for the flat at 14 Mill Lane for the months of October and November, although the service charge for the same period has been paid.', 'You owe £845'],
      ['Although the service charge for the flat at 14 Mill Lane has been paid in full for the months of October and November this year, the rent for the same two months is still owed and comes to £845.00.', 'You owe £845'],
      ['The penalty charge of £130 for parking in the bay outside the library on the morning of 3 November still stands and must be paid within 28 days, but the other one we sent you has been cancelled.', 'A £130 penalty'],
      ['Your claim for Personal Independence Payment which we received on 12 March and which you asked us to look at again in your letter to our Leeds office has been refused.', 'They had it on 12 March'],
      ['Ring our Northfold office on 01273 000000 at any time in the day or night, whoever you are and wherever you live in the county, unless you have had a letter from the court.', 'Ring 01273 000000']
    ]) for (const wide of [Infinity, 72, 40]) {   // and however narrow the page it was read from
      const lines = [''];
      for (const word of paper.split(' ')) if (lines.at(-1) && `${lines.at(-1)} ${word}`.length > wide) lines.push(word); else lines.push(`${lines.pop()} ${word}`.trim());
      assert.equal(quote(lines.join('\n'), caption), paper, `${wide} wide`);
    }
    const long = 'You must pay £120 by 14 January, and if you do we will close the case and write to you to confirm it at once, unless you are getting Universal Credit or a pension of less than £240 a week, in which case you owe nothing and need not ring us on 01273 000000 before 3 March.';
    for (const { said } of figuresIn(long)) assert.equal(quote(long, `About ${said}`), long, said);
    assert.equal(quote(`You must pay £120 ${'and this and that '.repeat(WHOLE_MOST / 4)}by Friday.`, 'Pay £120'), null, 'a page read as one sentence is none');
  });

  it('is one with nothing in it but a number to ring, which ends in its dots, and nothing is ever put back after them', () => {
    const got = quote('Ring our Northfold office on 01273 000000 at any time in the day or night, whoever you are and wherever you live in the county, and one of our team will talk it over with you.', 'Ring 01273 000000');
    assert.equal(got, 'Ring our Northfold office on 01273 000000 at any time in the day or night, whoever you are and wherever ...');
    assert.equal(got.split(' ').length, WORDS_MOST + 1);
  });

  it('is whole where a dot ends no sentence, or a narrow page breaks it', () => {
    assert.equal(quote('You should not take out more than approx. £50 a week.', '£50 a week'), 'You should not take out more than approx. £50 a week.');
    assert.equal(quote('Please ring Mrs. Patel on 01273 000000.', 'Ring 01273 000000'), 'Please ring Mrs. Patel on 01273 000000.');
    assert.equal(quote('You do not have to\npay the £45 fee this\ntime.', 'The £45 fee'), 'You do not have to pay the £45 fee this time.');
    assert.equal(quote('Is it No. 7? No. You owe £45.', 'You owe £45'), 'You owe £45.');
  });

  it('stands under the lead of its list where that turns it round, and by itself where it does not', () => {
    const list = 'You do not need to:\n- pay the £45 fee\n- ring us on 01273 000000\n\nYour rent is still £620 a month.';
    assert.equal(quote(list, 'The £45 fee'), 'You do not need to: pay the £45 fee');
    assert.equal(quote(list, 'Ring 01273 000000'), 'You do not need to: ... ring us on 01273 000000');
    assert.equal(quote(list, 'Rent is £620'), 'Your rent is still £620 a month.', 'and nothing after the list does');
    assert.equal(quote('To pay, you can:\n- send £45 by post', 'Pay £45'), 'send £45 by post');
    assert.equal(quote('Unless we hear from you, we may\n\n1. add a fee of £45', 'A £45 fee'), 'Unless we hear from you, we may 1. add a fee of £45');
  });

  it('goes with what its list is called, so what is paid is never shown as if it were owed', () => {
    const list = (paid, owed) => `${paid}\nJanuary £75\nFebruary £75\n${owed}\nMarch £80\nTotal to pay £80`;
    for (const [paid, owed] of [['Already paid:', 'Still to pay:'], ['Already paid', 'Still to pay']]) {
      const lead = (called) => (called.endsWith(':') ? called : `${called} ...`);
      assert.equal(quote(list(paid, owed), 'January: £75'), `${lead(paid)} January £75`);
      assert.equal(quote(list(paid, owed), 'February: £75'), `${paid} ... February £75`, 'and of two alike, the month it says');
      assert.equal(quote(list(paid, owed), 'March: £80'), `${lead(owed)} March £80`);
      assert.equal(quote(list(paid, owed).replace('March £80\n', ''), 'Total: £80'), 'Total to pay £80', 'which says itself what it is');
    }
    assert.equal(quote('Already paid:\n- January £75\n- February £75', 'February £75'), 'Already paid: ... February £75');
    assert.equal(quote('Already paid:\nJanuary £75\n\nYour rent is £620 a month.', 'Rent is £620'), 'Your rent is £620 a month.');
    assert.equal(quote('Please note:\nYour rent is now £640 a month.', 'Rent is £640'), 'Your rent is now £640 a month.', 'a sentence says all it says by itself');
  });

  it('is never called paid because a list of what was paid stood over it', () => {
    // "This month", between them, is no sum and has no full stop: March's £80 was shown as "Already paid: ... March £80" (a tester, 25 Dec 2026)
    for (const paid of ['Already paid:', 'Already paid']) for (const between of ['This month', 'Next payments', 'New bill', 'Please pay', 'Your next bill is in', 'Coming up']) {
      const letter = `${paid}\nJanuary £75\nFebruary £75\n${between}\nMarch £80\nApril £80`;
      assert.doesNotMatch(quote(letter, 'You must pay £80 for March'), /already paid/i, `${paid} / ${between}`);
      assert.doesNotMatch(quote(letter, 'You must pay £80 for April'), /already paid/i, `${paid} / ${between}`);
      assert.match(quote(letter, 'You paid £75 in January'), /^Already paid:? (?:\.\.\. )?January £75$/, 'and what was paid still is');
    }
    for (const next of ['Next payment £400', 'Balance left £400', 'Rent for March £400']) assert.equal(quote(`Already paid:\nJanuary £75\nFebruary £75\n${next}`, 'You must pay £400'), next, 'nor a sum with a name of its own, straight after them');
    assert.equal(quote('Already paid:\nMonday 5 January £75\n£50 on 1 July', 'You paid £50 on 1 July'), 'Already paid: ... £50 on 1 July', 'a day and a sum, however it is put');
  });

  it('never loses the "not" over its list, nor has the "not" of another', () => {
    // a list in a sentence, full stop and all: its last line was shown by itself, as if the £12 had to be paid (25 Dec 2026)
    assert.equal(quote('You do not have to pay:\nthe late fee of £45,\nthe interest of £12.', 'Interest is £12'), 'You do not have to pay: ... the interest of £12.');
    for (const letter of ['Late fee £45\nInterest £12', 'The late fee\n£45\nThe interest\n£12', '- Late fee £45\n- Interest £12']) assert.match(quote(`You do not have to pay:\n${letter}`, 'Interest is £12'), /^You do not have to pay: \.\.\. (?:Interest )?£12$/);
    // and what is not of it: a February that was paid was shown as "Not paid: ... February £75" (a tester, the same day). Where that cannot be told, nothing is shown
    for (const not of ['Not paid:', 'Not yet paid:', 'You have not paid:', 'We have not received:']) {
      for (const paid of ['Paid:', 'Paid', 'Already paid:']) assert.match(quote(`${not}\nJanuary £80\n${paid}\nFebruary £75`, 'February: £75'), /^(?:Paid|Already paid)(?:: | \.\.\. )February £75$/, `${not} ${paid}`);
      for (const next of ['This month\nFebruary £75', 'This month:\n- February £75', 'Next payment £75 in February', 'Total for February £75', 'Your bill for\nFebruary £75']) assert.equal(quote(`${not}\nJanuary £80\n${next}`, 'February: £75'), null, `${not} ${next}`);
      assert.equal(quote(`${not}\nJanuary £80\nFebruary £75\nThis month\nMarch £90`, 'February: £75'), `${not} ... February £75`);
    }
    assert.equal(quote('You do not need to:\n- pay the £45 fee\n- ring us\nMarch £80', 'March: £80'), null, 'nor a line with no mark, under a list that has them');
    assert.equal(quote('You must not:\n- pay the £45 fee\n- ring us\n5. The £80 for March', 'March: £80'), null, 'nor one with another mark');
    assert.equal(quote('Failed payments\n3 May £19\nNext payment\n3 June £19', 'Your next £19 is on 3 June'), null, 'and the next best is not put in its place: that is the one of 3 May');
  });

  it('knows a list that says no in other words, or with no colon, and its numbers are no sentences', () => {
    // each was on the live site until 25 Dec 2026, and a tester found them: theft was shown as if the policy covered it
    for (const no of ['Your policy excludes:', 'Exclusions:', 'We have refused:', 'All claims other than:']) assert.equal(quote(`${no}\nTheft from a car over £200\nLoss of cash over £50`, 'Loss of cash over £50'), `${no} ... Loss of cash over £50`);
    for (const gap of ['\n', '\n\n']) assert.equal(quote(`We cannot accept:${gap}1. Payments of £20 in coins.\n2. Cheques over £50.`, 'Cheques over £50'), 'We cannot accept: ... 2. Cheques over £50.');
    const cover = 'Covered\nFire £900\nNot covered\nFlood £500';
    assert.equal(quote(cover, 'Flood: £500'), 'Not covered ... Flood £500');
    assert.equal(quote(cover, 'Fire: £900'), 'Fire £900');
    assert.equal(quote('Flood\nNot included\n£250', 'You pay £250'), null, 'and a sum with nothing beside it says nothing');
    // an insurer's sheet, with its crosses; a head that is a sentence, or has no colon; and a "Do not:" after another, whose driver was to be paid by the line that was next best
    assert.equal(quote('What is insured\n✓ Theft up to £50,000\nWhat is not insured\n✗ Wear and tear\n✗ Bicycles over £350', 'Bicycles over £350'), 'What is not insured ... ✗ Bicycles over £350');
    assert.equal(quote('We have not received these payments.\n1 June 2026 £146.00\n1 July 2026 £152.00', '1 July: £152'), 'We have not received these payments. ... 1 July 2026 £152.00');
    assert.equal(quote('We do not agree to give back\nCarpet £210.00\nPaint £80.00', 'The paint is £80'), 'We do not agree to give back ... Paint £80.00');
    assert.equal(quote('Pay £35 if you pay within 14 days.\nDo not pay if:\n1. you sold the car\nDo not:\n\uf0b7 send cash\n\uf0b7 pay the driver £35', 'Never pay the driver £35'), 'Do not: ... pay the driver £35');
    assert.equal(quote('Do not take it if you have:\n- asthma\nOr you take:\n- aspirin 75 mg, £3', 'Aspirin, £3'), null, 'and what goes on with a list is never shown without what it says');
    assert.equal(quote('Not paid: Jan £80, Feb £75\nPaid: Mar £80', 'You paid £80 in March'), 'Paid: Mar £80', 'and Mar is March');
  });

  it('runs no two things of a paper together, and is shown with what takes it back', () => {
    // each from a letter written by somebody who had not seen this (25 Dec 2026)
    const table = 'Clopidogrel 75 mg ........ last one Wednesday 6 January, then stop\nParacetamol 500 mg ....... fine, no more than 8 tablets in 24 hours';
    assert.equal(quote(table, 'Take your last clopidogrel on 6 January'), 'Clopidogrel 75 mg ........ last one Wednesday 6 January, then stop', 'and not "then stop Paracetamol"');
    const taken = 'your pastry course: £300, which is half the £600 it cost, as you are\nleaving less than 12 months after it\nkeys, £45, if they are not handed in by 30 July';
    assert.equal(quote(taken, 'Hand in your keys by 30 July'), 'keys, £45, if they are not handed in by 30 July');
    assert.equal(quote('I know I said in the summer it would go to £830 in the new year. Forget that, it stays where it is until June.', 'Your rent is not going up to £830'),
      'I know I said in the summer it would go to £830 in the new year. Forget that, it stays where it is until June.');
    assert.equal(quote('The charge of £70 that was put on your account on 3 May by one of our newer members of staff when they were working from the wrong list has been taken off again.', 'There was a £70 charge'),
      'The charge of £70 that was put on your account on 3 May by one of our newer members of staff when they were working from the wrong list has been taken off again.');
  });

  it('shows no line that says something else beside the scene, as a second reader found of eight', () => {
    const table = 'Prednisolone, once a day after breakfast\n\nFrom           Dose     5 mg tablets\n14 December    20 mg    4\n28 December    15 mg    3';
    assert.equal(quote(table, 'Go down to 15 mg on 28 December'), null, 'three tablets, not three times: only the head of the column says so');
    const choices = 'Your choices\nPay in full by 3 December 2026\nPay 30% less (£449.53) if we get it by that date\nOffer monthly payments of at least £20';
    assert.equal(quote(choices, 'Pay £449.53 by 3 December to settle for less'), 'Pay 30% less (£449.53) if we get it by that date', 'and never "Pay in full"');
    const keeps = 'We keep £115.00, which is about one month\'s winter use, so you do not fall behind. You can still have it: just say so and send a reading dated within the last 5 days.';
    assert.match(quote(keeps, 'Want the other £115.00? Send a reading.') ?? 'You can still have it', /You can still have it/);
    const cover = 'The policy renews on 1 February 2027. Here is what is in it and what is not,\nand what has changed.\n\nIN\nvet\'s fees up to £4,000 a year\ndental treatment, but only after an accident, up to £600\nkennels if you are in hospital for more than 4 days in a row\n£750 if he is lost or stolen and not back within 45 days';
    assert.equal(quote(cover, 'Teeth are covered up to £600, only after an accident'), 'dental treatment, but only after an accident, up to £600');
    const costs = '  Other costs from 1 July\n  Changing your funds: free, up to 6 times a year, then £15 each time\n  Moving your pension to another firm: free (it was £150)\n  Paper statements: free';
    assert.equal(quote(costs, 'It used to cost £150 to move your pension. Now it is free.'), 'Moving your pension to another firm: free (it was £150)');
    const parked = 'Stayed  3 hours 35 minutes\nFree stay  3 hours';
    assert.equal(quote(parked, 'You were allowed to park for 3 hours'), 'Free stay 3 hours');
    const door = 'The £35 we charged you in January for a lost door fob, which you told us had in fact been handed in at the office, should not have been put on your account and we have now cancelled it.';
    assert.match(quote(door, 'A £35 charge for a door fob') ?? '', /we have now cancelled it\.$/);
    const course = 'YOUR FINAL PAY\nRedundancy pay                        £2,436.00\nLess: training course repayment       -£175.00\n\nWe said that you would pay back £175.00. We will not take it after all.';
    assert.notEqual(quote(course, 'The £175 course cost will not be taken after all'), 'Less: training course repayment -£175.00');
    assert.equal(quote('MOVING COSTS\nYou asked for £640. We cannot pay this, as you are not moving to a smaller home.', 'The council said no to £640'), 'You asked for £640. We cannot pay this, as you are not moving to a smaller home.');
    const must = 'You must\n1 send your last 2 payslips by 12 November. Without them the 65% may drop to 40%\n2 tell us within 21 days if your wages change, or somebody moves in or out\n3 keep a note of the homes you look at';
    assert.equal(quote(must, 'Tell them within 21 days if your wages change'), '2 tell us within 21 days if your wages change, or somebody moves in or out');
    // and of twelve more letters
    const court = 'You paid in October and in November. The payments due on 8 December and 8 January, £80 altogether, have not been received.';
    assert.equal(quote(court, 'So far you have paid £80'), null);
    const test = 'Your test on 19 January is not going ahead.\n\n• Stop taking omeprazole two weeks\n  before the test. The last one to take\n  is on 19 January.';
    assert.doesNotMatch(quote(test, 'Do not go on 19 January. That one is cancelled.') ?? '', /last one to take/);
    const now = 'Medicine         Until 17 January            From 18 January\nAtorvastatin     none                        20mg every night\n\n✓ Carry on with your old tablets, just as you take them now, up to and including Sunday 17 January.';
    assert.equal(quote(now, 'Keep taking your old tablets until 17 January'), '✓ Carry on with your old tablets, just as you take them now, up to and including Sunday 17 January.', 'and not the last row of the table with it');
    assert.equal(quote(now, 'The new one starts on 18 January'), null, 'the heads of a table are no line of it');
    assert.equal(quote('                  Now        New       Change\nService charge    £9.85      £8.20     - £1.65', 'The service charge drops to £8.20 a week'), null, 'or it reads as a sum');
    assert.equal(quote('In our letter of 4 January we told you that it was going up to £104. Please take no notice of that letter: the figure should have been £89.', 'Ignore the letter that said £104'),
      'In our letter of 4 January we told you that it was going up to £104. Please take no notice of that letter: the figure should have been £89.');
    const excuse = 'You can appeal within 30 days if you had a reasonable excuse, for example\nserious illness\na bereavement close to the deadline\nfailure of our online service\nLack of money is not a reasonable excuse for filing late.';
    assert.doesNotMatch(quote(excuse, 'Appeal within 30 days if you had good reason') ?? '', /\.\.\. (?:money )?is not/);
  });

  it('shows of a table of bills the row that the scene is about and no other, and never one that says it is owed where the scene says it is paid', () => {
    // from fourteen made-up letters that list several fines or bills, some cancelled and some not (25 Dec 2026)
    const fees = 'Date | What for | Amount | Status\n4 July 2026 | Monthly plan | £18.00 | Paid\n11 July 2026 | Unpaid Direct Debit fee | £12.00 | Cancelled\n4 August 2026 | Monthly plan | £18.00 | Still to pay\n11 August 2026 | Cancelled Direct Debit fee | £12.00 | Still to pay';
    const leaving = `${fees}\n\nThat does not include the plan for September. We will take that from your bank on 18 September.\n\nIf you leave before then, you will pay £18.00 for each month that is left.`;
    assert.equal(quote(leaving, 'The £12.00 fee from 11 July is cancelled'), '11 July 2026 Unpaid Direct Debit fee £12.00 Cancelled');
    assert.equal(quote(leaving, 'You still have to pay the £12.00 fee from 11 August'), '11 August 2026 Cancelled Direct Debit fee £12.00 Still to pay');
    assert.equal(quote(leaving, 'They will take £18.00 for September on 18 September'), null, 'and not July, which is paid, nor what leaving costs');
    const rent = 'Charge   For   Amount   Status\nRent   5 October to 1 November   £486.00   Paid\nMissed visit, gas engineer   22 September   £15.00   Still to pay\n\nWe have taken the charge for the missed visit off your account.';
    assert.equal(quote(rent, 'The £486.00 rent for October is paid'), 'Rent 5 October to 1 November £486.00 Paid');
    assert.equal(quote(rent, 'Your next rent of £486.00 is due on 9 November'), null, 'the row says "Paid"');
    assert.equal(quote(rent, 'The £15.00 for the missed visit is taken off'), null, 'the row says "Still to pay"');
    assert.equal(quote('Dr Lindqvist has asked to see you again in May. That visit will cost £195.00, and your insurer will not pay for it.', 'Your insurer paid £195.00 for your first visit'), null);
    assert.equal(quote('On 3 July 2026 we put a £75.00 enforcement fee on your account, because you had not answered our letter. That letter went to your old address, so we have cancelled the fee.', 'The £75.00 fee from 3 July is cancelled'),
      'On 3 July 2026 we put a £75.00 enforcement fee on your account, because you had not answered our letter. That letter went to your old address, so we have cancelled the fee.', 'with the sentence that says so');
    // a table whose cells were broken over two lines: "Still to" and "pay" under it
    for (const row of ['Library book, £8.50 Still to\npay by Friday', '20 May 2026 Fine, no car tax £80.00 Still to pay, by\n3 July 2026']) assert.doesNotMatch(quote(row, `You still have to pay ${row.match(/£[\d.]+/)[0]}`) ?? '', /(?:Still to|by)$/);
  });

  it('shows what turns a rule round with the rule, and what "this" means with what it was', () => {
    assert.equal(quote('Our letter of 9 December told you that a late fee of £25.00 had been added. This was our mistake. The fee has been taken off and you do not have to pay it.', 'You do not have to pay the £25.00 late fee'),
      'Our letter of 9 December told you that a late fee of £25.00 had been added. This was our mistake. The fee has been taken off and you do not have to pay it.');
    assert.equal(quote('You will get £600 on 3 February unless:\n• you have moved\n• you have told us not to pay', 'You get £600 on 3 February'), null, 'and never "unless:" with nothing after it');
    assert.equal(quote('You could have paid less until 4 June 2026. That date has passed, but because you wrote to us in time we will still take £35 if it reaches us by 25 June 2026.', 'Pay £35 by 25 June 2026'),
      'You could have paid less until 4 June 2026. That date has passed, but because you wrote to us in time we will still take £35 if it reaches us by 25 June 2026.');
    assert.equal(quote('Notice   Place   Fine   Result\nMG4410402   Cooper Street   £60   Not upheld', 'The £60 fine for Cooper Street still has to be paid'), null, 'it was the complaint that was not upheld');
  });

  it('is whole at every width of the page it was broken on, whatever two of its lines end with', () => {
    // "If you do not pay £256.80 by 21 / June 2027 you will lose ..." was shown from "June 2027" on, as two lines that end in a day were taken for rows of a table (a tester, 25 Dec 2026)
    const letters = [
      'We have not received your council tax payment of £128.40 that was due on 1 June 2027. Your account is now £256.80 behind. If you do not pay £256.80 by 21 June 2027 you will lose the right to pay by instalments, and the whole £1,155.60 will be due at once.',
      'We have decided that you are not entitled to Housing Benefit from 3 May 2027 to 28 June 2027. This is because your wages went up to £412.50 a week on 3 May 2027. You have been paid £1,145.60 too much for that time, and you must pay it back. We will take £12.50 a week from your benefit from 5 July 2027 until all of it is paid.',
      'You must pay the charge of £70.00 within 28 days of 3 June 2027, or £35.00 if you pay by 17 June 2027. If you do nothing, the charge will go up to £105.00 on 2 July 2027, and we can ask a court for the money. Do not pay the £35.00 if you want to challenge the notice, as we cannot give it back.'
    ];
    let shown = 0, all = 0;
    for (const letter of letters) for (let wide = 40; wide <= 100; wide++) {
      const lines = [''], sentences = letter.split(/(?<=[a-z\d]\.) (?=[A-Z])/);
      for (const word of letter.split(' ')) if (lines.at(-1) && `${lines.at(-1)} ${word}`.length > wide) lines.push(word); else lines.push(`${lines.pop()} ${word}`.trim());
      const scenes = sentences.map((one) => scene(figuresIn(one).map(({ said }) => said).join(', '), one));
      for (const [i, got] of quotesFor(scenes, `Dear Sam,\n\n${lines.join('\n')}\n\nYours sincerely,`).entries()) {
        all++;
        if (!got) continue;
        shown++;
        assert.ok(got.said.includes(sentences[i]), `${wide} wide: ${got.said}`);
        assert.equal(sentences.reduce((left, one) => left.replace(one, ''), got.said).trim(), '', `${wide} wide: ${got.said}`);
      }
    }
    assert.ok(shown > all * 0.97, `${shown} of ${all} are shown`);
    // and the rows of a table are still a row each, straight under a paragraph too
    const table = 'You have two payments left to make this year. Please make both of\nthem by the day that stands beside it, from your own bank account.\nCouncil tax for the flat at the top of the stairs £128.40 21 June 2027\nGround rent for the flat at the top of the stairs £96.00 2 July 2027';
    assert.equal(quote(table, 'Ground rent: £96 by 2 July'), 'Ground rent for the flat at the top of the stairs £96.00 2 July 2027');
  });

  it('is a line of a list of days, and never the second thing of a list with numbers, where it begins with a day', () => {
    const list = 'Your payments\n1 April 2027 £45.00 paid\n1 May 2027 £45.00 not paid\n2 June 2027 £54.00 paid\n1 July 2027 £54.00 due';
    assert.equal(quote(list, 'You paid £54 on 2 June'), '2 June 2027 £54.00 paid');
    assert.equal(quote(list, 'Pay £54 by 1 July'), '1 July 2027 £54.00 due');
    assert.equal(quote('Already paid:\n1 May 2027 £45.00\n2 June 2027 £54.00', 'You paid £54 on 2 June'), 'Already paid: ... 2 June 2027 £54.00');
    const longer = 'Dear Ms Green,\n18 May 2027 £728.00 not paid\n2 June 2027 £329.00 not paid\n1 May 2027 £45.00 paid';
    assert.equal(quote(longer, '£728 is not paid'), '18 May 2027 £728.00 not paid');
    assert.equal(quote('You must\n1 send your last 2 payslips by 12 November\n2 tell us within 21 days if your wages change', 'Tell them within 21 days'), '2 tell us within 21 days if your wages change', 'which one with numbers still is');
  });

  it('goes on after a stop that may end no sentence, and never loses the "not" before it', () => {
    // "£245.00 for the work on 3 June." was shown of the first (a tester, 25 Dec 2026)
    for (const [paper, caption] of [
      ['You do not have to pay Barton Homes Ltd. £245.00 for the work on 3 June.', '£245 for the work'],
      ['Please do not pay the invoice from A. Khan Bros. £310.00 as it is a mistake.', 'The £310 invoice'],
      ['We cannot accept appeal no. AB123 about the £70 fine.', 'The £70 fine'],
      ['The nurse will not be there on Tues. 10 August between 9am and 11am.', '10 August, 9am to 11am'],
      ['There is no clinic on Mon. 3 June at 10am.', '3 June, 10am'],
      ['You do not need to come on Thurs. August 12 at 2pm.', '12 August, 2pm'],
      ['We will not charge you for the visit by Smith Ltd. Barton Road on 14 June.', 'The visit on 14 June'],
      ['You will not have to pay any rent, fees etc. £45.00 of which was for June.', '£45 for June'],
      ['The total is £72.00 inc. £12.00 VAT.', '£72 in all'],
      ['You do not owe claim ref. PEN/447 or the £45 fee.', 'The £45 fee'],
      ['Your scan is at 9.15 a.m. Monday 14 June 2027 in Room 5.', 'Scan: 14 June, 9.15am'],
      ['You must not eat after 9 p.m. Sunday 13 June.', 'No food after 9pm on 13 June'],
      ['We are not open until 10 a.m. Christmas Eve, when the £45 clinic begins.', 'The £45 clinic']
    ]) for (const wide of [Infinity, 60, 44, 36]) {
      const lines = [''];
      for (const word of paper.split(' ')) if (lines.at(-1) && `${lines.at(-1)} ${word}`.length > wide) lines.push(word); else lines.push(`${lines.pop()} ${word}`.trim());
      assert.equal(quote(lines.join('\n'), caption), paper, `${wide} wide`);
    }
    // what is plainly the next sentence is one still
    for (const [paper, caption, said] of [
      ['We have written to Barton Homes Ltd. You owe £45.', 'You owe £45', 'You owe £45.'],
      ['The desk is open until 5 p.m. Your scan is on 14 June.', 'Scan: 14 June', 'Your scan is on 14 June.'],
      ['You paid £80.00 on 3 May 2027. £45.00 is still owed.', 'You owe £45', '£45.00 is still owed.'],
      ['Is it paid? £45.00 is still owed.', 'You owe £45', '£45.00 is still owed.'],
      ['Your rent is £475 p.c.m.\nYours sincerely', 'Rent: £475', 'Your rent is £475 p.c.m.']
    ]) assert.equal(quote(paper, caption), said);
  });

  it('keeps the "not" over a row of its list that ends with a shortened word, and over those after it', () => {
    const owed = 'Not paid:\n£668.00 Ground rent for the year\n£396.00 Barton Homes Ltd.\n£74.00 Smith & Co. for the roof\n£911.00 Council tax';
    assert.equal(quote(owed, 'Barton Homes: £396'), 'Not paid: ... £396.00 Barton Homes Ltd.');
    assert.equal(quote(owed, 'Council tax: £911'), 'Not paid: ... £911.00 Council tax');
    assert.equal(quote('£102.00 Barton Homes Ltd.\n£711.00 Rent for the flat, paid', 'Rent: £711 paid'), '£711.00 Rent for the flat, paid', 'and is no part of the row after it');
  });

  it('is whole where the sum or the day in it is written some other way', () => {
    for (const end of ['before 03/06 or in the week of 14/06', 'on the 3rd June or on the 14th', 'at 10.30 or 14.15 on one of the days you gave us', 'before the end of June', 'by Friday at the latest', 'with 25 micrograms and not the old ones']) {
      const paper = `Ring the clinic on 0161 234 5679 to book your scan, which has to be done ${end} so that the doctor can see it in time for your next visit to the ward.`;
      assert.equal(quote(paper, 'Ring 0161 234 5679'), paper);
    }
  });

  /** `words` broken by a page no wider than `wide`. */
  const broken = (words, wide) => words.split(' ').reduce((lines, word) => (`${lines.at(-1)} ${word}`.length > wide && lines.at(-1) ? [...lines, word] : [...lines.slice(0, -1), `${lines.at(-1)} ${word}`.trim()]), ['']).join('\n');

  // "you do not have to / Page 1 of 2 / pay the £45.00 fee" was shown from "pay" on (25 Dec 2026)
  it('is whole over the foot of a page, which never stands in it', () => {
    const fee = 'If your income has gone down this year you do not have to pay the £45.00 fee when you apply for a new licence, but you must send us proof of what you earn by 3 June 2027.', held = 'Broadband is included, and so is heating. We hold your deposit of £250.00 until you leave, and we will not use it to pay your rent.'.slice(42);
    for (const foot of ['Page 1 of 2', '(Page 2 of 2)', 'Page 1/2', '1 of 2', '2', '- 2 -', 'PTO', 'P.T.O.', 'Continued', 'continued overleaf', 'Page 1 of 2\n\n(Page 2 of 2)']) for (const [before, after] of [['\n', '\n'], ['\n\n', '\n\n'], ['\n\n', '\n']]) {
      const over = `${before}${foot}${after}`, said = JSON.stringify(over);
      assert.equal(quote(`If your income has gone down this year you do not have to${over}pay the £45.00 fee when you apply for a new licence, but you must\nsend us proof of what you earn by 3 June 2027.`, 'A £45 fee'), fee, said);
      assert.equal(quote(`Broadband is included, and so is heating. We hold your deposit of £250.00${over}until you leave, and we will not use it to pay your rent.`, 'They keep your £250 deposit'), held, said);
      assert.equal(quote(`The work on your roof will start on 9${over}November 2027, and you do not have to be at home for any of it.`, 'Work starts on 9 November'), 'The work on your roof will start on 9 November 2027, and you do not have to be at home for any of it.', said);
      // what is over at the foot is over, and is still taken back by what comes next
      assert.equal(quote(`Your rent is £164.50 a week for all of the 42 weeks from September.${over}Bicycles worth more than £400.00 are not covered by our insurance.`, 'Rent is £164.50 a week'), 'Your rent is £164.50 a week for all of the 42 weeks from September.', said);
      assert.equal(quote(`I said in May that your rent would go up to £735.00 from the first of April.${over}That is not happening now, and it stays as it is.`, 'Rent and £735'), 'I said in May that your rent would go up to £735.00 from the first of April. That is not happening now, and it stays as it is.', said);
      // and a list goes on over it, under the "not" it has
      assert.equal(quote(`You do not have to:\n- clear the loft${over}- pay the £35.00 call-out charge`, 'No £35 charge'), 'You do not have to: ... pay the £35.00 call-out charge', said);
    }
    // a number with a line of a table over it and under it is that table's
    assert.equal(quote('Tablets a day\n2\nCost of them £9.90', 'Tablets: £9.90'), 'Cost of them £9.90');
  });

  it('is never the half of a sentence whose "not" or "if" stands on the other side of something: all of it, or nothing', () => {
    // the address at a page's foot, which no rule knows for one
    for (const over of ['\n\nCity Hall, 1 High Street\n\n(Page 2 of 2)\n', '\n\nCity Hall, 1 High Street\n\n', '\nCity Hall, 1 High Street\n']) {
      assert.equal(quote(`If your income has gone down this year you do not have to${over}pay the £45.00 fee when you apply for a new licence, but you must\nsend us proof of what you earn by 3 June 2027.`, 'A £45 fee'), null, JSON.stringify(over));
      assert.equal(quote(`Please keep this letter with your other papers about the flat, and${over}pay the £45.00 fee when you apply for a new licence.`, 'A £45 fee'), 'pay the £45.00 fee when you apply for a new licence.', JSON.stringify(over));
    }
    // nor from a sum or a day on, over a gap
    for (const over of ['\n\nCity Hall, 1 High Street\n\n', '\n\n']) {
      assert.equal(quote(`Please take the car back by noon. Your policy does not cover the${over}£180.00 child seat, as it was not fitted at the time.`, 'The £180 child seat'), null, JSON.stringify(over));
      assert.equal(quote(`Please pay what you owe as soon as you can. If we do not hear from you by${over}8 June 2027 we will send you a default notice.`, 'A default notice on 8 June'), null, JSON.stringify(over));
      // the first half is no more shown than the second
      assert.equal(quote(`You must pay the late fee of £45.00 that has been put on your account${over}unless you have told us why you could not pay in time.`, 'A £45 late fee'), null, JSON.stringify(over));
    }
    // a narrow page, and a name cut in two by it: shown from "Storage Co. Ltd." on (25 Dec 2026)
    const rent = 'You did not pay Dunmore Storage Co. Ltd. £38.76 p.w. after 1 Mar. 2027.', roof = 'You do not have to pay Barton Homes Ltd. £245.00 for the work on your roof this year.';
    for (let wide = 24; wide <= 90; wide++) {
      assert.equal(quote(broken(rent, wide), 'You stopped paying £38.76'), rent, wide);
      const got = quote(broken(roof, wide), 'The roof was £245');
      assert.ok(got === null || got.startsWith('You do not have to pay '), `${wide}: ${got}`);
    }
    // a head is no half of what stands under it
    assert.equal(quote('If you cannot pay\n\nRing us on 01632 960 418 before 9 May and we will help.', 'Ring before 9 May'), 'Ring us on 01632 960 418 before 9 May and we will help.');
  });

  // each ended at its first full stop where that stood at the end of a line, so what is off was shown as if it were on (25 Dec 2026)
  it('is shown with what takes it back, though the page breaks the line between them', () => {
    for (const [paper, caption, said] of [
      ['I said in my text message that your rent would go up to £735 in April. That is not happening now, and your rent stays at £700 until at least 1 October 2027.', 'Rent and £735', 'I said in my text message that your rent would go up to £735 in April. That is not happening now, and your rent stays at £700 until at least 1 October 2027.'],
      ['On 12 October 2027 we told you that your Direct Debit would go up from £94.00 to £171.00. That was wrong, because we had a wrong reading for your gas meter. Your Direct Debit will stay at £94.00.', 'Direct Debit of £171', 'On 12 October 2027 we told you that your Direct Debit would go up from £94.00 to £171.00. That was wrong, because we had a wrong reading for your gas meter.'],
      ['We wrote to you on 1 July to say that your cataract operation would be on 20 July 2027. Unfortunately that date is no longer possible. Please disregard that letter.', 'Operation on 20 July', 'We wrote to you on 1 July to say that your cataract operation would be on 20 July 2027. Unfortunately that date is no longer possible.'],
      ['I sent you a letter dated 8 February 2027 saying that you had been paid £286.50 too much and that we would take it from your February pay. Please throw that letter away. I had read the wrong rota.', 'Paid £286.50 too much', 'I sent you a letter dated 8 February 2027 saying that you had been paid £286.50 too much and that we would take it from your February pay. Please throw that letter away.'],
      ['Your visit is on 9 June at the clinic in Mill Lane. Please throw our last letter away.', 'Visit on 9 June', 'Your visit is on 9 June at the clinic in Mill Lane. Please throw our last letter away.'],
      ['The late fee of £18.00 has been added to your account. Unfortunately it is no longer possible to pay it by post.', 'A £18 late fee', 'The late fee of £18.00 has been added to your account. Unfortunately it is no longer possible to pay it by post.']
    ]) for (const wide of [40, 44, 48, 52, 56, 60, 64, 68, 70, 71, 72, 74, 76, 80, 84, 88, 90, 92, 96, 100, 400]) assert.equal(quote(broken(paper, wide), caption), said, `${wide}: ${caption}`);
    // nor is it another paragraph's, or the next thing of a list's
    assert.equal(quote('Your rent goes up to £735 in April.\n\nThat is not all of our news.', 'Rent goes up to £735'), 'Your rent goes up to £735 in April.');
    assert.equal(quote('We agreed:\n- you pay £735 in April.\n- That is no change from last year.', 'You pay £735'), 'you pay £735 in April.');
  });

  it('ends at a firm\'s "Co." or "Ltd." where the sum after it begins a sentence, and nowhere else', () => {
    // two were shown as one, "not to Kemp & Co. £11.20 p.w. is right until ..." (25 Dec 2026)
    const garage = 'From 1 October you pay £51.00 a month. It is payable to Wexcombe Parish Council, not to Kemp & Co. £11.20 p.w. is right until 30 Sept. 2027.';
    for (const paper of [garage, garage.replace('Co. £', 'Co.\n£')]) assert.equal(quote(paper, 'You pay £11.20 for now'), '£11.20 p.w. is right until 30 Sept. 2027.');
    for (const paper of ['You do not have to pay Barton Homes Ltd. £245.00 for the work.', 'You did not pay Barton Homes Ltd. £245.00 and it was due on 3 May.', 'If you paid Barton Homes Ltd. £245.00 will be sent back to you.', 'Unless you pay Kemp & Co. £245.00 is added to the bill.', 'Hallam Bros. Ltd. £245.00', 'Barton Homes Ltd. £245.00 is overdue'])
      assert.equal(quote(paper, 'It is £245'), paper);
  });

  it('goes on after a shortened word at the end of a list\'s line', () => {
    const list = 'You may not keep in the garage:\n(i) gas bottles, petrol, etc.\n(ii) more than 2 tyres, incl. the spare\n(iii) goods worth more than £1,000.00, as the bldg. ins.\ndoes not cover them\n\nYours sincerely,';
    assert.equal(quote(list, 'Nothing over £1,000'), 'You may not keep in the garage: ... (iii) goods worth more than £1,000.00, as the bldg. ins. does not cover them');
    const water = 'The water charge of £14.00 p.a. was cancelled at the mtg.\non 6 July 2027. If you have paid it we will send it back to you soon.';
    assert.equal(quote(water, 'The £14 charge is cancelled'), 'The water charge of £14.00 p.a. was cancelled at the mtg. on 6 July 2027.');
    // lines with no marks are each a thing by themselves, full stop and all
    assert.equal(quote('You do not need to:\npay the £45 fee.\nring us before 9 May.', 'No £45 fee'), 'You do not need to: pay the £45 fee.');
  });

  it('is there where a letter says in other words that a sum is not to be paid, or a day is off', () => {
    // the reader found nothing beside each of these, where the letter says it outright (25 Dec 2026)
    for (const [paper, caption, said] of [
      ['You do not have to:\na) pay the £35.00 call-out charge\nb) be at home', 'You do not pay the £35', 'You do not have to: a) pay the £35.00 call-out charge'],
      ['You do not have to:\n- be at home\n- pay the £35.00 call-out charge', 'You do not pay the £35', 'You do not have to: ... pay the £35.00 call-out charge'],
      ['Each missed appointment costs the practice about £30, though we do not charge patients for it.', 'You do not pay £30'],
      ['We have taken winter sports off your policy, as you asked, so the £18.00 for it has not been charged.', 'You do not pay the £18'],
      ['Our letter of 2 March 2027, which said that we would send an agent to your home on 16 March 2027, is withdrawn.', 'No visit on 16 March'],
      ['The hearing that was set for 16 March 2027 has been postponed.', 'No hearing on 16 March'],
      ['The hearing that was set for 16 March 2027 is called off.', 'Nobody goes on 16 March'],
      ['The clinic that we ran on 16 March 2027 has now stopped.', 'No clinic on 16 March'],
      ['You will start at 6.45am instead of 7.30am, and finish at 2.45pm.', 'Not 7.30am any more'],
      ['You have missed three visits. The last was with Nurse Pollard on 11 May 2027 at 9.20am.', 'You missed Nurse Pollard on 11 May', 'The last was with Nurse Pollard on 11 May 2027 at 9.20am.']
    ]) assert.equal(quote(paper, caption), said ?? paper, caption);
    // and still not where it says something else
    assert.equal(quote('You will start at 6.45am instead of 7.30am, and finish at 2.45pm.', 'Not 6.45am'), null);
    assert.equal(quote('The £30 fee has been charged to your card.', 'You do not pay the £30'), null);
    assert.equal(quote('We will not charge you more than £30 for the visit.', 'You do not pay the £30'), null);
    assert.equal(quote('The last one to take is on 19 January.', 'Do not go on 19 January'), null);
  });

  it('knows a sum nobody need pay however it is said, and never shows the sentence that asks for it', () => {
    const fee = 'You do not have to pay the £45.00 fee this time. If you miss your next appointment you will have to pay £45.00.';
    for (const caption of ['No need to pay £45', 'You do not have to pay £45', "You won't have to pay £45", 'You have been let off £45']) assert.equal(quote(fee, caption), 'You do not have to pay the £45.00 fee this time.', caption);
    for (const paper of ["You won't have to pay the £45.00 fee.", 'There is no need to pay the £45.00 fee.', "You don't owe us £45.00 any more.", 'You have been let off the £45.00 fine.', 'The £45.00 charge has been dropped.']) assert.equal(quote(paper, 'No need to pay £45'), paper);
    assert.equal(quote('If you do not reply you will have to pay £20.00.', 'No need to pay £20'), null);
    assert.equal(quote('You have not been let off the £45.00 fine.', 'You have been let off £45'), null);
    assert.equal(quote('Your first payment of £45.00 is due on 3 May.', 'No need to pay £45 until 3 May'), 'Your first payment of £45.00 is due on 3 May.');
    assert.equal(quote('There is no need to ring us. You must pay £45.00 by 3 May.', 'No need to pay £45'), null);
  });

  it('has the sentence that ends, shuts or moves something beside a scene that says no of that day or time', () => {
    for (const [paper, caption] of [
      ['School is closed on Friday 7 May for the election.', 'No school on 7 May'], ['The office will be shut on 31 May.', 'No calls on 31 May'], ['The trip has been moved from 11 June to 18 June.', 'The trip is not on 11 June'],
      ['Bins will be emptied on Saturday 29 May instead of Monday 31 May.', 'No bins on 31 May'], ['Stop eating at 10pm.', 'No food after 10pm'], ['Your benefit stops on 7 July.', 'No benefit after 7 July'], ['The clinic opens at 9am.', 'Do not come before 9am'],
      ['Reply by 21 June.', "Don't miss 21 June"], ['Payment is due by 14 May.', "Don't pay late: 14 May"], ['You must leave by 30 June 2027.', 'Do not stay past 30 June'],
      ['Your appointment is on 4 May at 9am.', "Don't miss 4 May at 9am"], ['Your appointment is on 4 May at 9am.', "Don't forget: 4 May"], ['We have moved your appointment from 4 May to 11 May.', 'Not 4 May any more']
    ]) assert.equal(quote(paper, caption), paper, caption);
    // and nothing where that is the day it is on
    for (const [paper, caption] of [
      ['The trip has been moved from 11 June to 18 June.', 'No trip on 18 June'], ['School starts on 10 May.', 'No school on 10 May'], ['The office opens on 1 June.', 'No calls on 1 June'], ['Rent is due by 14 May.', 'No rent on 14 May'], ['Your appointment is on 11 May at 9am.', 'Do not come on 11 May'],
      // nor where it begins then, nobody is bound, or it is a complaint that is closed (a checker, 25 Dec 2026)
      ['Bailiffs may visit after 12 June.', 'No bailiffs after 12 June if you pay'], ['You are required to leave the address below after 3 May 2027.', "You can't be made to leave after 3 May without a court"], ['From 7 July you will get Pension Credit.', 'No Income Support after 7 July'],
      ['Your new card works from 31 May.', "Don't use the old card after 31 May"], ['School starts for Year 8 on 4 May.', "Don't forget: no school for Year 7 on 4 May"], ['Your fixed term ends on 30 May.', "You don't have to leave after 30 May"], ['Your complaint was closed on 4 May.', 'No reply to your complaint by 4 May']
    ]) assert.equal(quote(paper, caption), null, caption);
  });

  it('is of the medicine whose doses it counts', () => {
    const two = 'Amoxicillin: do not give more than 3 doses in 24 hours.\n\nParacetamol: do not give more than 4 doses in 24 hours.';
    assert.equal(quote(two, 'No more than 4 doses in 24 hours'), 'Paracetamol: do not give more than 4 doses in 24 hours.');
    assert.equal(quote(two, 'No more than three doses in 24 hours'), 'Amoxicillin: do not give more than 3 doses in 24 hours.');
    assert.equal(quote('Do not give more than 3 doses in 24 hours.', 'No more than 4 doses in 24 hours'), null);
    const label = 'Take one or two tablets every 4 to 6 hours, up to a maximum of 8 in 24 hours.';
    for (const caption of ['No more than 8 tablets in 24 hours', 'Take 1 tablet every 6 hours']) assert.equal(quote(label, caption), label, caption);
    assert.equal(quote('Take one tablet three times a day for 7 days.', '3 tablets a day for 7 days'), 'Take one tablet three times a day for 7 days.');
  });

  it('is no line of a list where it begins with somebody\'s initial', () => {
    for (const [paper, caption, said] of [
      ['Your first visit is on 13 October 2027 with Miss.\nR. Amin at the clinic. Please bring shorts and your tablets.', 'First visit on 13 October', 'Your first visit is on 13 October 2027 with Miss. R. Amin at the clinic.'],
      ['Please sign the new agreement and bring it to the Clerk, Mrs.\nD. Fenn, at 5 Church Ln. by 5 p.m. on Fri. 17 Sept. 2027.', 'Bring it by 17 September', 'Please sign the new agreement and bring it to the Clerk, Mrs. D. Fenn, at 5 Church Ln. by 5 p.m. on Fri. 17 Sept. 2027.'],
      ['The price does not cover flowers. Your tasting with chef Dr.\nA. Lomax on Wed. 5 May at 6 p.m. has been cancelled.', '5 May is cancelled', 'Your tasting with chef Dr. A. Lomax on Wed. 5 May at 6 p.m. has been cancelled.']
    ]) assert.equal(quote(paper, caption), said);
    // a list may have capitals for its marks
    assert.equal(quote('You do not need to:\nA. Send us your payslips\nB. Pay the £45.00 fee', 'No £45 fee'), 'You do not need to: ... B. Pay the £45.00 fee');
    assert.equal(quote('You do not need to:\n\nA. Send us your payslips\n\nB. Pay the £45.00 fee', 'No £45 fee'), 'You do not need to: ... B. Pay the £45.00 fee');
  });

  it('is read down the letter, not across into what stands beside it', () => {
    // "Your new 9:00 to 17:00 monthly payment is £132.50 from 3 May, which Your account number we will take by ..." was shown as what a letter with a panel at its side says (24 Dec 2026)
    const at = (words, x, y, high = 11) => ({ text: words, x, y, wide: words.length * high * 0.47, high, level: true });
    const letter = ['We have changed your Council Tax band from', '1 April. You do not have to pay the late fee of', '£45 that we told you about in our last letter,', 'and we are sorry for the mistake. Your new', 'monthly payment is £132.50 from 3 May, which', 'we will take by Direct Debit.'];
    const panel = ['Contact us', 'Phone 01273 000000', 'Monday to Friday', '9:00 to 17:00', 'Your account number', '4471 2290'];
    for (const apart of [14, 11.5]) {   // its lines level with the letter's, and set closer than them
      const paper = pageLines({ width: 595, items: [...letter.map((words, i) => at(words, 50, 200 + i * 14)), ...panel.map((words, i) => at(words, 400, 200 + i * apart, 9))] });
      assert.equal(quote(paper, 'No £45 late fee'), 'You do not have to pay the late fee of £45 that we told you about in our last letter, and we are sorry for the mistake.');
      assert.equal(quote(paper, '£132.50 a month from 3 May'), 'Your new monthly payment is £132.50 from 3 May, which we will take by Direct Debit.');
      assert.equal(quote(paper, 'Ring 01273 000000'), 'Phone 01273 000000');
    }
    // a table is read across, what it is for beside what it comes to, and a long row of it does not run on into the next
    const table = 'Less 25% single person discount, 1 November 2026 to 31 March 2027        £201.05\nless payments received, thank you                                        £1,555.20\nleft to pay                                                              £187.75';
    assert.equal(quote(table, 'Left to pay £187.75'), 'left to pay £187.75');
    assert.equal(quote(table, '£1,555.20 received'), 'less payments received, thank you £1,555.20');
    const word = 'What it is for | Amount\nBand C charge, 1 April 2026 to 31 March 2027, for your home | £1,944.00\nLess payments received, thank you | £1,555.20\nLeft to pay | £187.75';
    assert.equal(quote(word, 'Left to pay £187.75'), 'Left to pay £187.75');
    assert.equal(quote(word, 'A £1,944 charge'), 'Band C charge, 1 April 2026 to 31 March 2027, for your home £1,944.00');
  });

  it('is found in a letter in euros or dollars, and in Welsh and the languages a reel may be in', () => {
    const is = (words) => figuresIn(words).map((one) => [one.is, one.said]);
    for (const [words, what, how = words] of [['€45', '€4500'], ['45,00 €', '€4500'], ['1 234,50 €', '€123450'], ['€1,234', '€123400'], ['$45.99', '$4599'], ['45 euros', '€4500'], ['30 dollars', '$3000'], ['£1,200.00,', '£120000', '£1,200.00']])
      assert.deepEqual(is(words), [[what, how]]);
    // a sum is read whole or not at all: "£45 million" was £4
    for (const words of ['£45 million', '£1.5 million', '€2bn', '£45k', '$45m']) assert.deepEqual(is(words), [], words);
    for (const [paper, caption, turned] of [
      ['Vous ne devez pas payer les frais qui figurent au dos de cette lettre, y compris les frais de retard de 45 €.', '45 € de frais', 'ne devez pas'],
      ['Sie müssen die Gebühren, die auf der Rückseite dieses Schreibens aufgeführt sind, nicht bezahlen, einschließlich der gesamten Mahngebühr von 45,00 €.', 'Mahngebühr €45', 'nicht'],
      ["Does dim rhaid i chi dalu unrhyw un o'r taliadau a restrir ar gefn y llythyr hwn, gan gynnwys y ffi hwyr o £45.", 'Ffi o £45', 'dim rhaid']
    ]) assert.ok(quote(paper, caption)?.includes(turned), `${paper}: ${quote(paper, caption)}`);
  });

  it('is found in a paper of any kind without holding up everybody else', () => {
    const most = 60_000, fill = (words) => words.repeat(Math.ceil(most / words.length)).slice(0, most);
    for (const paper of [...['£45 ', '1,', '£45 not a ', 'Mr. A ', 'to\n', 'not:\n- £45\n', 'a. A', '\n', '\n\t'].map(fill), `yours${fill(' ')}.`]) {
      const from = process.cpuUsage();   // the processor's own time: a busy computer's clock ran on while others had it
      quotesFor([scene('Pay £45')], paper);
      isLetter(paper);
      assert.ok(process.cpuUsage(from).user / 1000 < 2500, JSON.stringify(paper.slice(0, 12)));   // a fifteenth of a second here; ten, for a bank's list of payments
    }
  });
});

describe('a letter is read once', () => {
  it('for all the scenes of its reel, however many times they are asked for, and says the same of each', () => {
    const rows = Array.from({ length: 400 }, (_, i) => `${1 + (i % 28)} Nov 2026   CARD PAYMENT TO SHOP ${i}   £${i}.10`), paper = `${LETTER}\n\n${rows.join('\n')}`;
    const scenes = Array.from({ length: 8 }, (_, i) => scene(`Shop ${i} had £${i + 40}.10 of yours.`)), reels = new Reels({ store: null });
    const spent = (work) => { const from = process.cpuUsage(), got = work(); return [process.cpuUsage(from).user, got]; };
    quotesFor(scenes, paper);
    reels.letter('a'.repeat(22), paper);
    const [first] = spent(() => reels.slipsOf('a'.repeat(22), scenes.slice(0, 1))), [rest, last] = spent(() => { let got = null; for (let n = 2; n <= scenes.length; n++) got = reels.slipsOf('a'.repeat(22), scenes.slice(0, n)); return got; });
    assert.ok(rest < 4 * first, `seven more askings took ${rest / 1000} ms, and the first ${first / 1000}`);
    assert.ok(last.every((slip, i) => slip?.said.includes(`SHOP ${i + 40}`)), JSON.stringify(last.map((slip) => slip?.said ?? null)));
    assert.deepEqual(last, quotesFor(scenes, paper).map((slip) => ({ ...slip, letter: true })));
  });

  it('and one of more lines than any letter has is not, as everybody else would wait', () => {
    const list = (n) => Array.from({ length: n }, () => 'Pay £45 by 3 June.').join('\n');
    assert.deepEqual([quotesFor([scene('Pay £45')], list(2999))[0]?.marks, quotesFor([scene('Pay £45')], list(3002))], [['£45'], [null]]);
    const from = process.cpuUsage();
    quotesFor([scene('Pay £45')], 'a\n'.repeat(30_000));
    assert.ok(process.cpuUsage(from).user / 1000 < 100);
  });
});

describe('nothing of a letter is kept', () => {
  const reel = [scene('HMRC has charged you £100.'), scene('It is about your tax return.')];
  const at = mkdtempSync(join(tmpdir(), 'pixelreel-slips-'));
  const made = () => new Reels({ store: new DiskStore(at), record: async () => {}, video: async () => {}, picture: async () => null });

  it('holds it while its reel is made and for a minute after it is handed over, and never in the store', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const reels = made();
    reels.letter('one', LETTER);
    assert.match(reels.slipsOf('one', reel)[0].said, /penalty of £100/);
    assert.equal(reels.slipsOf('one', reel)[0].letter, true);
    assert.equal(reels.slipsOf('one', reel)[1], null);
    assert.equal(reels.slipsOf('another', reel), null);
    assert.deepEqual(existsSync(at) ? readdirSync(at) : [], [], 'nothing is written down');
    reels.letter('one', null, { handed: true });
    t.mock.timers.tick(30_000);
    reels.letter('one', null, { handed: true });   // asked again, it is not held any longer for it
    assert.ok(reels.slipsOf('one', reel));
    t.mock.timers.tick(30_000);
    assert.equal(reels.slipsOf('one', reel), null);
    reels.letter('two', LETTER);
    t.mock.timers.tick(30 * 60_000);
    assert.equal(reels.letters.size, 0, 'nor longer than half an hour where nobody comes back for it');
  });

  it('says nothing beside somebody\'s own trouble, nor where nothing was given, nor of a scene that says something else by now', () => {
    const reels = made();
    reels.letter('none', '');
    assert.equal(reels.letters.size, 0);
    reels.letter('one', LETTER);
    assert.deepEqual(reels.slipsOf('one', [scene('It is about your tax return.')]), [null], 'it says so, and a page that had one takes it away');
    assert.ok(reels.slipsOf('one', reel));
    reels.private.add('one');
    assert.equal(reels.slipsOf('one', reel), null);
  });
});

describe('the slip on the page', () => {
  const slip = { said: 'It was due by 31 January 2026, so we have charged you a penalty of £100.', marks: ['£100', '31 January 2026', 'not there'] };
  const tabOf = () => { const kept = new Map(); return { get length() { return kept.size; }, key: (i) => [...kept.keys()][i] ?? null, getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, String(value)), removeItem: (key) => kept.delete(key) }; };

  it('marks each figure where it stands, and leaves every other letter as it was', () => {
    const parts = slipParts(slip);
    assert.equal(parts.map((one) => one.text).join(''), slip.said);
    assert.deepEqual(parts.filter((one) => one.marked).map((one) => one.text), ['31 January 2026', '£100']);
    assert.deepEqual(slipParts({ said: 'As it is.' }), [{ text: 'As it is.', marked: false }]);
  });

  it('marks a whole figure and never a part of another, and of two alike the one the scene is about', () => {
    // "Your rent is [£45]0 a month and you still owe £45" (a tester, 25 Dec 2026)
    const marked = (paper, caption) => slipParts(slipsOf(quotesFor([{ title: '', caption, say: '' }], paper))[0]).map(({ text, marked: is }) => (is ? `[${text}]` : text)).join('');
    for (const [paper, caption] of [
      ['Your rent is £450 a month and you still owe [£45].', 'You still owe £45'],
      ['The clinic is open from 12pm to [2pm] on 3 June.', 'Open until 2pm'],
      ['Your visit has moved from 13 June to [3 June].', 'Now 3 June'],
      ['Interest is 18% on cash and [8%] on the rest.', '8% on the rest'],
      ['You had 114 days and now you have [14 days] left.', '14 days left'],
      ['Each text is 15p and each call is [5p].', 'A call is 5p'],
      ['The fee was £45.50 and is now [£45].', 'The fee is £45'],
      ['Gas costs [24.50p] a unit, and each text is 50p.', 'Gas: 24.5p a unit'],
      ['Gas costs 24.50p a unit, and each text is [50p].', 'A text is 50p'],
      ['A loan of £45 million, a fee of [£45].', 'A £45 fee'],
      ['Ring 0111 496 0111 for the clinic, or [111] at night.', 'Ring 111 at night'],
      ['We took £50.00 on 3 May and [£50.00] on [13 May].', '£50 on 13 May'],
      ['Your deposit is £450 and your first rent is [£450].', 'First rent: £450'],
      ['You paid £45 for April and you still owe [£45] for May.', 'You owe £45 for May'],
      ['You pay [£45] now and £45 later.', '£45']
    ]) assert.equal(marked(paper.replace(/[[\]]/g, ''), caption), paper);
    // and of a slip kept in a tab from before, which says no places
    assert.deepEqual(slipParts({ said: 'It was £450, and £45.50, and is £45.', marks: ['£45'] }).filter((one) => one.marked), [{ text: '£45', marked: true }]);
    assert.equal(slipParts({ said: 'It was £450, and £45.50, and is £45.', marks: ['£45'] })[0].text, 'It was £450, and £45.50, and is ');
    assert.deepEqual(slipParts({ said: 'It is £450.', marks: ['£45'] }), [{ text: 'It is £450.', marked: false }], 'a part of a sum is never marked');
    assert.deepEqual(slipsOf([{ said: 'It is £45.', marks: ['£45'], at: ['x'] }]), [{ said: 'It is £45.', marks: ['£45'] }]);
  });

  it('takes only what is a slip, and keeps it in this tab alone, until its words are let go of', () => {
    for (const none of [undefined, null, [], [null, null], 'x', [{ said: 3 }]]) assert.equal(slipsOf(none), null);
    assert.deepEqual(slipsOf([null, { said: 'One.', marks: ['One', 4, ''] }, { said: ' ' }]), [null, { said: 'One.', marks: ['One'] }, null]);
    const tab = tabOf(), device = tabOf();
    keepSlips(tab, 'one', [null, slip]);
    assert.deepEqual(keptSlips(tab, 'one'), [null, slip]);
    assert.equal(keptSlips(tab, 'two'), null);
    assert.ok(tab.key(0).startsWith(TAB_WORDS_AT.slip));
    dropOldWords(tab, Date.now(), device);
    assert.ok(keptSlips(tab, 'one'));
    dropOldWords(tab, Date.now() + WORDS_KEEP_MS, device);
    assert.equal(tab.length, 0, 'gone in a day, as the privacy page says');
    keepSlips(tab, 'one', [slip]);
    forgetWords(device, { tab });
    assert.equal(keptSlips(tab, 'one'), null);
    assert.equal([...Array(device.length)].some((nothing, i) => device.getItem(device.key(i)).includes('penalty')), false);
  });

  it('stands beside the words: in the box where it is beside the player, else under them', () => {
    assert.equal(slipPlace({ wide: true, short: false, box: true }), 'box');
    for (const at of [{ wide: false, short: false, box: true }, { wide: true, short: true, box: true }, { wide: true, short: false, box: false }, { wide: true, short: false, box: true, room: false }]) assert.equal(slipPlace(at), 'words');
  });

  it('is woken for whoever made the reel alone, and is plain words in the scenes under it', () => {
    const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
    assert.match(read('site/js/watch.js'), /const slips = own\?\.key \? startSlips\(\{ player, id \}\) : null;/);
    assert.match(read('site/js/sheet.js'), /slipElement\(slip, 'sheet-slip'\)/);
    assert.match(read('site/css/site.css'), /\n@media print \{(?:(?!\n\}).|\n(?!\}))*\n {2}\.sheet-slip \{ display: none; \}/, 'and is not on the paper, which others see');
    assert.match(read('site/js/slip.js'), /holder\.setAttribute\('aria-hidden', 'true'\);/);
  });

  // the page of somebody's own reel, its real script and its real player (watched.js)
  const id = 'abcdefghijklmnopqrstuv', FIRST = [scene('You owe £100.', 'They want a hundred pounds.', 'The penalty'), scene('It was late.', 'Your tax return was late.', 'Why')].map((one) => ({ ...one, picture: { type: 'big', text: 'HI' } }));
  const play = (state, more) => ({ state, title: 'Tax', reel: { format: 'pixelreel/1', title: 'Tax', scenes: FIRST }, clips: [], ...(state === 'recording' ? { playable: true, lines: 2, recorded: 2, guesses: [] } : {}), ...more });
  const shown = (page) => page.root.querySelectorAll('.slip.on').map((one) => one.textContent);
  const mine = { kept: { [MINE]: JSON.stringify([{ id, key: 'k'.repeat(32), title: 'Tax', made: 1 }]) } };

  it('is beside its scene as that is said, and not beside one that has none; and goes when the line is put another way', async () => {
    let now = play('recording', { slips: [{ ...slip, letter: true }, null] });
    await watching({ id, answer: () => now, ...mine }, async ({ page, pass }) => {
      page.start();
      await pass(500);
      assert.deepEqual(shown(page), [`Your letter says ${slip.said}`]);
      page.player.goTo(1);
      await pass(100);
      assert.deepEqual(shown(page), []);
      page.player.goTo(0);
      now = play('ready', { slips: [{ said: 'Pay £100 now.', marks: ['£100'] }, null] });
      await pass(6000);
      page.player.goTo(0);
      await pass(100);
      assert.deepEqual(shown(page), ['What it says Pay £100 now.'], 'put right as its facts were checked');
      page.root.dispatchEvent(new CustomEvent('reelline', { detail: { at: 0 } }));
      assert.deepEqual(shown(page), []);
    });
  });

  it('goes down with its own line as that grows by a row, though a longer line of the reel keeps the room as it was', () => {
    const all = [];
    class Sized { constructor(work) { Object.assign(this, { work, on: new Set() }); all.push(this); } observe(part) { this.on.add(part); } disconnect() { this.on.clear(); } }
    return watching({ id, answer: () => play('ready', { slips: [slip, { ...slip }] }), ...mine, browser: { ResizeObserver: Sized } }, async ({ page, pass }) => {
      page.start();
      await pass(500);
      const [before, first, second] = page.lines, holder = page.root.querySelector('.slips');
      assert.equal(page.words.children[0], before);
      Object.assign(before, { offsetHeight: 30 });   // what the box says before Play, which is no scene's
      Object.assign(first, { offsetHeight: 60 });
      Object.assign(second, { offsetHeight: 90 });
      for (const one of all) if (one.on.has(first)) one.work();
      assert.deepEqual([...holder.children].slice(0, 2).map((one) => one.style['--said']), ['60px', '90px']);
    });
  });

  it('goes with its line at every size of picture the player tries, and not a moment after, or the page goes up and down without end', () => {
    // 29 Dec 2026, a long sentence of a letter, in bigger letters at 1280 x 720: it fitted with the last size's lines under it, then did not with its own, over and over
    return watching({ id, answer: () => play('ready', { slips: [slip, { ...slip }] }), ...mine }, async ({ page, pass }) => {
      page.start();
      await pass(500);
      const [, first, second] = page.lines, holder = page.root.querySelector('.slips');
      for (const [one, two] of [[60, 90], [30, 60]]) {
        Object.assign(first, { offsetHeight: one });
        Object.assign(second, { offsetHeight: two });
        page.onFit();
        assert.deepEqual([...holder.children].slice(0, 2).map((slip) => slip.style['--said']), [`${one}px`, `${two}px`]);
      }
    });
  });

  it('is whole on a laptop too: where the longest has no room in the box, whose foot it was under, it stands under the words', () => {
    const all = [];
    class Sized { constructor(work) { Object.assign(this, { work, on: new Set() }); all.push(this); } observe(part) { this.on.add(part); } disconnect() { this.on.clear(); } }
    const wide = (query) => ({ matches: query === '(min-width: 62rem)', addEventListener() {} });
    const told = [], Told = class { constructor(work) { this.work = work; } observe(part) { told.push([part, this.work]); } disconnect() {} };
    return watching({ id, answer: () => play('ready', { slips: [slip, { ...slip }] }), ...mine, browser: { ResizeObserver: Sized, MutationObserver: Told, matchMedia: wide, innerWidth: 1280, innerHeight: 720 } }, async ({ page, pass }) => {
      page.start();
      await pass(500);
      const box = globalThis.document.getElementById('mynotes');
      box.hidden = false;
      for (const [part, work] of told) if (part === box) work([]);
      const holder = box.querySelector('.slips');
      assert.equal(holder.dataset.at, 'box');
      const measured = () => { for (const one of all) if (one.on.has(holder)) one.work(); };
      Object.assign(box, { clientHeight: 400 });
      Object.assign(holder, { offsetTop: 170 });
      [...holder.children].forEach((one, i) => Object.assign(one, { offsetHeight: [120, 225][i] }));
      measured();
      assert.equal(holder.dataset.at, 'box', 'the longest has just room');
      Object.assign(holder.children[1], { offsetHeight: 323 });
      const { activeElement } = globalThis.document;
      globalThis.document.activeElement = box;
      measured();
      assert.equal(holder.dataset.at, 'box', 'never while somebody writes in the box');
      globalThis.document.activeElement = activeElement;
      measured();
      assert.deepEqual([holder.dataset.at, page.root.classList.contains('has-slips'), page.root.contains(holder)], ['words', true, true]);
      measured();
      assert.equal(holder.dataset.at, 'words', 'and it stays there');
    });
  });

  it('is never laid over the words it stands under: the two share a row that lines its parts up by their first line of text, and neither may', () => {
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    assert.match(css, /\n\.reel-cap \{[^}]*align-items: baseline;/);
    assert.match(css, /\n\.has-slips > \.reel-cap > \.reel-words \{ grid-row: 2; align-self: start; \}/);
    assert.match(css, /\n\.slips\[data-at="words"\] \{ grid-area: 2 \/ 1 \/ 3 \/ -1; align-self: start;/);
  });

  it('leaves the keys in sight on a phone, whatever room its tallest scene takes', () => {
    // on an iPhone Pause and Turn sound off were under the foot of the first screen, beneath an empty stretch (24 Dec 2026)
    const css = readFileSync(new URL('../site/css/site.css', import.meta.url), 'utf8');
    const rule = /\n@media \(max-width: 61\.99rem\) and \(min-height: 37\.5rem\) \{\n([^\n]*) \.watch:has\(\.has-slips\.keys-clear\) \{\n([\s\S]*?)\n {2}\}/.exec(css);
    assert.match(rule?.[1] ?? '', /:not\(\[data-size="2"\], \[data-size="3"\]/, 'not in letters so big that two rows of keys would lie over the paper');
    assert.match(rule[2], /& \.has-slips\.keys-clear:not\(\.is-full, \.is-changing, \.is-sorry\) > \.reel-keys \{ position: sticky; bottom: 0; background: var\(--navy\); \}/);
    assert.match(rule[2], /overflow: clip;/, 'or they stay in sight of .watch, which hides what is past its edge, and not of the screen');
  });

  it('and never over a scene\'s words or its paper, whatever stands over the reel and however long the letter\'s line is', () => {
    const all = [], long = { ...slip, said: Array.from({ length: WHOLE_MOST }, (_, i) => `word${i}`).join(' ') };
    class Sized { constructor(work) { Object.assign(this, { work, on: new Set() }); all.push(this); } observe(part) { this.on.add(part); } disconnect() { this.on.clear(); } }
    return watching({ id, answer: () => play('ready', { slips: [slip, long] }), ...mine, browser: { ResizeObserver: Sized, innerWidth: 390, innerHeight: 664, scrollY: 0 } }, async ({ page, pass }) => {
      page.start();
      await pass(500);
      const papers = [...page.root.querySelector('.slips').children], keys = page.root.querySelector('.reel-keys'), whole = page.root.closest('.watch-in');
      assert.ok(all.some((one) => one.on.has(whole)), 'told as a line comes over the picture, which moves all of it down');
      Object.assign(keys, { offsetHeight: 64 });
      let over = 0, up = 0;   // what stands over the picture, and how far down the page somebody is
      const at = (bottom) => () => ({ top: 0, height: bottom ? 40 : 0, bottom: bottom ? bottom + over - up : 0 });
      page.lines.forEach((line) => { line.getBoundingClientRect = at(460); });
      const clear = (screen, papersEnd) => {
        Object.assign(globalThis, { innerWidth: screen[0], innerHeight: screen[1], scrollY: up });
        papers.forEach((paper, i) => { paper.getBoundingClientRect = at(papersEnd[i]); });
        for (const one of all) if (one.on.has(whole)) one.work();
        return page.root.classList.contains('keys-clear');
      };
      assert.equal(clear([390, 664], [500, 560]), true);
      over = 60;   // the official page's line
      assert.equal(clear([390, 664], [500, 560]), false, 'the longest of them, whichever is up now');
      assert.equal(clear([390, 664], [500, 520]), true);
      [over, up] = [0, 300];
      assert.equal(clear([390, 664], [500, 560]), true, 'the same from further down the page');
      assert.equal(clear([390, 664], [500, 595]), false);
      up = 0;
      assert.equal(clear([390, 745], [500, 600]), false, 'nor as a phone puts its own bars away: they come back');
      assert.equal(clear([412, 745], [500, 600]), true, 'a phone turned, or another');
      for (const screen of [[360, 640], [375, 667], [390, 664], [393, 659]]) assert.equal(clear(screen, [500, screen[1] - 40]), false);
      assert.equal(clear([390, 664], [0, 0]), true, 'and by its words where it has no paper');
      page.lines.forEach((line) => { line.getBoundingClientRect = at(0); });
      assert.equal(clear([390, 664], [0, 0]), false, 'where nothing is drawn nothing is known');
    });
  });

  it('leaves the page of a reel with none as it was', () => watching({ id, answer: () => play('ready'), ...mine }, async ({ page, pass }) => {
    page.start();
    await pass(500);
    assert.equal(page.root.querySelectorAll('.slips').length, 0);
    assert.equal(page.player.index, 0);
  }));
});
