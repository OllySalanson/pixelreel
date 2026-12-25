// "Due date", of a bill and of a baby (site/js/due-date.js). Every line here is made up.
import assert from 'node:assert/strict';
import test from 'node:test';
import { troubleIn } from '../site/js/trouble.js';

const lines = (words) => words.trim().split('\n').map((line) => line.trim());

test('A bill, a book or homework with a due date is not answered as a baby lost', () => {
  for (const words of lines(`
    what does due date mean on my gas bill
    my credit card bill says the due date has passed what happens now
    i missed the due date on my tax what do i do
    the due date for my rent has passed im worried
    Payment due date: 4 March 2027. Your minimum payment was not received.
    parking charge due date has gone past does it double
    You have broken the terms of your agreement, which says that you must make at least the minimum payment by the due date each month.
    speeding fine due date was 28 days ago am i going to court
    universal credit comes 2 days after every due date ive got
    when is the due date for my library books
    due date for my homework was yesterday
  `)) assert.notEqual(troubleIn(words), 'baby', words);
});

test('Nor is a plain question by somebody whose baby is coming', () => {
  for (const words of lines(`
    my due date is in march what should i pack
    how do they work out your due date
    can we fly to spain a month before my due date
    what happens if i go past my due date
    due date is the 12th when should i start my maternity leave
  `)) assert.equal(troubleIn(words), null, words);
});

test('Whoever has lost a baby is heard, however little they say, and beside whatever plain words', () => {
  for (const words of lines(`
    today was my due date and my arms are empty
    my due date is today
    its my due date on friday
    my due date has come and gone and no baby
    due date is the week after next and ill be at my desk
    had to ring work and cancel my maternity leave my due date is friday
    ive got a mat b1 with the due date on it do i give it back
    what do i do with the hospital bag my due date is friday
    its our due date tomorrow should i still take my maternity leave
    rent is due and its my due date
    my due date is the day my rent comes out and i cant face either
    the pram bill came and the due date is friday he never came home
    it would have been the due date
    paid the council tax did the washing tried not to think about the due date
    today should have been the due date and im sat here doing my council tax
    its my due date on the 14th and so is my rent i cant face either
    how do i tell work the pregnancy is over my due date is 3 june
    what do i pack to be induced at 21 weeks my due date is october
    can i get maternity pay if baby is born still before the due date
    today should have been the due date and the rent is due
    it was gone at 9 weeks the due date is friday same day as the rent
    how many babies dont get to the due date
    we have to let the baby go before the due date can i take paternity leave
  `)) assert.equal(troubleIn(words), 'baby', words);
});
