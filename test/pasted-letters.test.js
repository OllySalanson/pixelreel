// A letter from an office is known as one however it was copied (ownWords in site/js/trouble.js), and what somebody typed at either end of it is still heard. Both letters are made up.
import assert from 'node:assert/strict';
import test from 'node:test';
import { emergencyIn, ownWords, troubleIn } from '../site/js/trouble.js';

const WARRANT = `Harbour Gas and Power
Warrant of entry

Dear Kelly Marsh

You have not answered our letters about your account, and you owe £640.12. A court has given us a warrant to enter your home on Tuesday 2 February 2027 between 9am and 1pm and fit a prepayment meter.

You do not have to be there. If you are out a locksmith will open your door and leave you new keys. If you smell gas or your alarm goes off, go outside and call the gas emergency line.

If you or somebody in your home is ill, or you have a child under five, tell us before that day and we will not fit the meter. Call 01632 960777.

Collections team`;
const CARD = `Default notice under section 87 of the Consumer Credit Act 1974

Dear Ms Hargreave

You have broken the terms of your agreement, which says that you must make at least the least payment by the due date each month. To put this right you must pay £214.60 by 29 January 2027. If you do not, we may end your agreement and ask you to pay the whole of your balance.

I have decided that you cannot use the card until then. If you are not sure what to do, you should get help as soon as you can.

Fairholme Bank`;
const onOne = (letter) => letter.replace(/\s*\n+\s*/g, ' ');

test('An office\'s letter gives nobody a card, with its line breaks or without', () => {
  for (const letter of [WARRANT, CARD]) for (const as of [letter, onOne(letter)]) {
    assert.notEqual(ownWords(as), as, as.slice(0, 40));
    assert.deepEqual([emergencyIn(as), troubleIn(as)], [null, null], as.slice(0, 40));
  }
});

test('What was typed over one, under it or run into it is heard as if it stood alone', () => {
  for (const [note, kind] of [['dad is hitting mum', 'child'], ['he hits her every night\nshe is scared of him', 'home'], ['nan is 84 and her carer takes her money', 'cared'], ['my husband hits me and he will kill me if he finds this letter', 'home']]) {
    assert.equal(troubleIn(note), kind, note);
    for (const letter of [WARRANT, CARD]) for (const both of [`${note}\n\n${letter}`, `${letter}\n\n${note}`, `${note}\n${onOne(letter)}`, `${note}. ${onOne(letter)}`, `${onOne(letter)}. ${note}`]) assert.equal(troubleIn(both), kind, both.slice(0, 80));
  }
  for (const letter of [WARRANT, CARD]) assert.equal(emergencyIn(`dad collapsed when he read this he isnt breathing\n\n${letter}`), 'sign');
  for (const letter of [WARRANT, CARD]) for (const note of ['i have decided to end my life i cant face this', 'i cant go on and i want to die']) assert.equal(troubleIn(`${letter}\n\n${note}`), troubleIn(note), note);
});

test('Somebody\'s own long story is no letter, whatever number is in it', () => {
  const own = `I dont know who to tell. My husband gets angry when I spend anything and last week he pushed me over in the kitchen. You know when you can hear the key in the door and your stomach drops, that is what you feel, you just wait. I rang 01632 960111 and they said to ring back. My sister says I should leave but my kids are at school here and I have no money of my own. I am scared of what he will do if I tell anybody. I just want somebody to tell me what happens if I go.`;
  assert.equal(ownWords(own), own);
  assert.ok(troubleIn(own));
});
