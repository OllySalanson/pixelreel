import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { amountsIn, askedOf, chosenIn, onlyAsked, ordersToPay } from '../service/owed.mjs';
import { createFactCheck, withWords } from '../service/facts.mjs';

/** The kind of letter that came out as an order: the word is said once, in the middle of a sentence. */
const TRIP = `Year 4 educational visit: information, consent and voluntary contribution

In order for the visit to go ahead, we are asking for a voluntary contribution of £14.00 per child, payable through the school office no later than Monday 1 June. No child will be left out because a contribution has not been made.

Kindly complete the consent form overleaf and return it at your earliest convenience.`;
const BILL = `Your water bill is £86.40 and is due by 12 March. If it is not paid we may add a charge of £15.

You may also wish to take out our optional leak cover, at £4.50 a month.`;
const reelOf = (...scenes) => ({ title: 'A letter', scenes: scenes.map(([say, caption]) => ({ title: 'A scene', caption, say })) });
const claims = (raw, text) => ordersToPay(raw, text).map(({ scene, part }) => `${scene} ${part}`);

describe('owed, or only asked for (owed.mjs)', () => {
  it('knows an amount of money however it is written', () => {
    for (const words of ['£14', '£14.00', '14 pounds', 'fourteen pounds']) assert.deepEqual([...amountsIn(words)], [1400], words);
    assert.deepEqual([...amountsIn('One hundred and twenty pounds, four pounds fifty and £1,250.')].sort((a, b) => a - b), [450, 12000, 125000]);
    assert.deepEqual([...amountsIn('Friday 12 June, year 4, 8.20am')], []);
  });

  it('tells by its own sentence whether an amount is owed, both in one letter too', () => {
    assert.deepEqual(onlyAsked(TRIP), { asked: new Set([1400]), said: new Set([1400]), owed: new Set() });
    assert.deepEqual(onlyAsked(BILL), { asked: new Set([450]), said: new Set([450]), owed: new Set([8640, 1500]) });
    for (const owed of ['This charge of £60 is not optional.', 'You must pay £45 if you would like to go on the trip.', 'The balance of £120 is outstanding. We would be grateful for payment.', 'Pay £35 within 14 days, or £70 after that.']) assert.equal(onlyAsked(owed).asked.size, 0, owed);
  });

  it('finds each line and caption that reads as an order to pay it, by itself', () => {
    const order = reelOf(['The trip is to the zoo.', 'The zoo'], ['The school asks for a voluntary fourteen pounds.', '£14, by Monday 1 June'], ['Return the form and pay by the first of June.', 'Return the form. Pay by 1 June.']);
    assert.deepEqual(claims(order, TRIP), ['2 caption', '3 say', '3 caption']);
    assert.deepEqual(claims(order, ''), ['2 caption', '3 say', '3 caption'], 'and of a photo, by what the reel itself says');
    const choice = reelOf(['You can give fourteen pounds if you would like to.', '£14 if you want to, by 1 June'], ['Send the form back. The money is up to you.', 'Send the form. The money is optional.']);
    assert.deepEqual(claims(choice, TRIP), []);
    // a real bill still says pay it, and by when, whatever is offered beside it
    assert.deepEqual(claims(reelOf(['Pay eighty-six pounds forty by the twelfth of March.', 'Pay £86.40 by 12 March'], ['Pay on time, or they may add fifteen pounds.', 'Late: £15 more'], ['Pay the bill by 12 March.', 'Pay by 12 March']), BILL), []);
    assert.equal(claims(reelOf(['Each member is asked for £45. It needs to be paid by 28 February.', '£45, to arrive by 28 February'], ['Your subscription is not affected.', 'Your subscription stays the same']), 'The Committee resolved that each playing member be invited to contribute £45, the same to be paid to the Treasurer not later than 28 February.').length, 2, 'an invitation in a committee\'s words');
    assert.deepEqual(claims(reelOf(['It is £35 if they get it by 24 January.', '£35 by 24 January'], ['Write to them. If they say no, they will offer the £35 again.', 'Think it is wrong? Write to them.']), 'The penalty charge is £70. A discounted amount of £35.00 will be accepted if it is received by 24 January.'), []);
    assert.deepEqual(claims(reelOf(['Leak cover is four pounds fifty a month.', 'Leak cover: £4.50 a month']), BILL), ['1 say', '1 caption']);
  });

  it('puts it to whoever has the last word, and where the order still stands the reel is made to say that it is a choice', async () => {
    const raw = reelOf(['The trip is to the zoo.', 'The zoo'], ['Return the form and pay fourteen pounds by the first of June.', 'Pay £14 by 1 June']), told = [];
    const client = { messages: { stream: () => { throw new Error('not asked so'); }, create: async (request) => { told.push(request.messages[0].content.map((part) => part.text).join('')); return { stop_reason: 'end_turn', usage: { input_tokens: 10, output_tokens: 10 }, content: [{ type: 'text', text: '{"lines": []}' }] }; } } };
    const logged = [], check = createFactCheck({ client, log: (line) => logged.push(line) }), { words, refused } = await check(raw, { given: { content: TRIP, sent: true } });
    assert.match(told[1], /scene 2: "Pay £14 by 1 June"\. The checker says: read alone, this caption reads as something they have to pay/);
    assert.deepEqual([words, refused], [[{ scene: 2, say: "Return the form and pay fourteen pounds by the first of June. You don't have to pay it: it is up to you.", caption: "Pay £14 by 1 June. You don't have to pay it." }], 0]);
    assert.deepEqual([ordersToPay(withWords(raw, words), TRIP), chosenIn(withWords(raw, words), TRIP)], [[], []]);
    assert.match(logged.join(), /2 as told to pay what is only asked for, 1 scene still so once mended/);
    // where the letter only sounds so, it is asked, and never put in
    const soft = 'We would be most grateful for £20 towards the new roof by 1 May.', roof = reelOf(['Pay twenty pounds by the first of May.', 'Pay £20 by 1 May']);
    assert.deepEqual([askedOf(ordersToPay(roof, soft)).length, chosenIn(roof, soft)], [2, []]);
    told.length = 0;
    await check(reelOf(['Pay eighty-six pounds forty by 12 March.', 'Pay £86.40 by 12 March']), { given: { content: BILL, sent: true } });
    assert.match(told[1], /The checker questioned nothing/);
  });
});
