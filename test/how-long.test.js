// "Within one month" is how long somebody has to ask a benefits office again, and stood beside no scene, as only "1 month" was read as a time (25 Dec 2026); and nothing a scam says stands beside its warning.
import test from 'node:test';
import assert from 'node:assert/strict';
import { figuresIn, quotesFor } from '../service/slips.mjs';

const is = (words) => figuresIn(words).map((one) => one.is).join(' ');
const beside = (paper, caption, say = '') => quotesFor([{ caption, say }], paper)[0];
const PIP = `Your Personal Independence Payment\n\nWe have decided that you are not entitled to Personal Independence Payment from 4 January 2027.\n\nIf you think this decision is wrong, you must ask us to look at it again within one month of the date of this letter.\n\nYou can still get other help.`;

test('One month to ask again stands beside the scene that says so, in the letter’s own words', () => {
  for (const [caption, say] of [['Ask again', 'If you think it is wrong, ask them to look at it again within one month.'], ['You have one month', 'You have one month to ask them to look at this decision again.'], ['One month to ask', 'Ask them to look at the decision again within a month.'], ['Ask within 1 month', '']]) {
    const slip = beside(PIP, caption, say);
    assert.equal(slip?.said, 'If you think this decision is wrong, you must ask us to look at it again within one month of the date of this letter.', caption);
    assert.deepEqual(slip.marks, ['one month']);
  }
});

test('It is a time however an office writes it', () => {
  for (const words of ['within one month', 'within a month', 'within one calendar month', 'You have one month', 'one month from the date of this letter', 'at least one month', 'one month’s notice', 'One month to appeal', 'within 1 month']) assert.equal(is(words), 'for 1 month', words);
  for (const words of ['within one week', 'within a week', 'one week from today', 'within 7 days']) assert.equal(is(words), is('7 days'), words);
  for (const words of ['28 clear days', 'twenty-eight (28) days', '28 calendar days']) assert.equal(is(words), is('28 days'), words);
});

test('A number in words is the whole of it', () => {
  for (const [words, days] of [['twenty-eight days', 28], ['Twenty eight days', 28], ['forty-two days', 42], ['thirty-one days', 31], ['ninety days', 90], ['twenty-one days', 21], ['nine days', 9], ['nineteen days', 19]]) assert.equal(is(words), `for ${days} day`, words);
  assert.equal(is('a hundred and twenty days'), '', 'and not its end, where it is more than is known');
});

test('It stands beside the scene it is about, and no other', () => {
  const gym = 'You can cancel by giving us a month’s notice at the front desk.\n\nAny refund will be made within one month.', slip = beside(gym, 'Give one month’s notice', 'Tell the front desk a month before.');
  assert.doesNotMatch(slip?.said ?? '', /refund/, 'a refund is another month');
  const again = 'You can ask us to look at it again. This is called a Mandatory Reconsideration. You must contact us within one month of the date at the top of this letter. Call 0800 121 4433.';
  assert.equal(beside(again, 'Ask again within one month', 'Ask them to look again within one month of 10 January.')?.said, 'You must contact us within one month of the date at the top of this letter.');
  assert.equal(beside('You can ask for a mandatory reconsideration. You have up to a month for this. We will pay your arrears within one month.', 'Ask again within one month'), null, 'where the paper has two of them, neither is shown by its month alone');
  assert.equal(beside('Please pay the £45 within one month.\n\nWe are here to help.', 'What to do now', 'Pay the £45 within one month.')?.said, 'Please pay the £45 within one month.');
});

test('What only happens every month, or one day, is none', () => {
  for (const words of ['twice a month', 'two tablets a day', 'open 24 hours a day', 'one day you may', 'from one month to the next', 'one of the days', 'a week’s pay', 'one year ago', 'One day a letter came', 'a month or so', 'once a week']) assert.doesNotMatch(is(words), /for (?:1 (?:day|month|year)|7 day)/, words);
});

test('Nothing that a trick says stands beside the warning about it', () => {
  const trick = 'HM Revenue and Customs\n\nTo stop your arrest you must pay £2,998.45 before 4pm today.\n\nCall 020 7946 0392 now.', both = (say) => quotesFor([{ caption: 'The letter', say }, { caption: 'Do not pay £2,998.45', say: 'Do not pay the £2,998.45.' }], trick)[1];
  for (const say of ['This is a scam.', 'This looks like a scam.', 'It is not from HMRC. It is a scam.', 'It’s a con.', 'This could well be a fake.']) assert.equal(both(say), null, say);
  const council = 'Your first payment of £42 is due on 14 January 2027.\n\nWe never ask for your bank details by text. If somebody does, it is a scam.';
  assert.match(quotesFor([{ caption: 'Pay £42 by 14 January' }, { caption: 'Watch out', say: 'If somebody asks for your bank details, it is a scam.' }], council)[0].said, /first payment/, 'an office that warns of tricks is not one');
  for (const say of ['This is not a scam.', 'This isn’t a scam.', 'If this is a scam, ring 159.', 'We think it is real.', 'This letter is about a fraud on your card.']) assert.ok(both(say), `${say}: the letter's own words stay`);
});
