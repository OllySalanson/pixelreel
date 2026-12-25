// Money that is owed, beside a fright (site/js/debts.js). Every line here is made up.
import assert from 'node:assert/strict';
import test from 'node:test';
import { LINES } from '../service/official.mjs';
import { owes } from '../site/js/debts.js';
import { Moment } from '../site/js/quiet.js';
import { HELPLINES, troubleWords } from '../site/js/trouble-lines.js';
import { goesUnder, troubleIn } from '../site/js/trouble.js';

const DAY = Date.parse('2027-01-13T12:00:00Z');   // a Wednesday, when it is open
const who = (words, place = 'GB', at = DAY) => { const kind = troubleIn(words); return troubleWords(kind, place, at, goesUnder(kind, words)).lines.map((line) => line.who); };

test('Whoever is frightened of a bill has National Debtline too, and everybody they had before', () => {
  for (const words of ['i cant pay this im scared', 'im terrified i owe them £900', 'im scared of the final demand that came', 'im scared i havent paid my council tax', 'im scared i cant keep up with my payments', 'im scared what do i do\n\nDear Ms Example\nYou have not paid your arrears of £412. Enforcement agents may visit.']) {
    assert.equal(troubleIn(words), 'talk', words);
    const [first, ...rest] = who('im scared');
    assert.deepEqual([first, who(words)], ['Childline', ['Childline', 'National Debtline', ...rest]], words);   // a child owes a dealer, and a grown-up a bank
  }
  assert.deepEqual([who('i cant pay this im scared', 'GB-SCT')[1], who('i cant pay this im scared', 'GB-NIR').includes('Advice NI')], ['National Debtline', true]);
  assert.deepEqual(who('i cant pay this im scared', 'US'), who('im scared', 'US'), 'and nobody is made up where none is known');
});

test('It goes under a home or food, never before either, and never in the way of danger', () => {
  for (const words of ['the bailiffs are evicting us tomorrow and im scared', 'ive got no money for food and im behind on my rent']) {
    const lines = who(words);
    assert.ok(lines.includes('National Debtline') && lines.indexOf('National Debtline') === lines.length - 1, `${words}: ${lines}`);
  }
  for (const words of ['i want to die i cant pay my debts', 'my husband hits me and we are in debt']) assert.ok(!who(words).includes('National Debtline'), words);
});

test('A fright about anything else is as it was, and so is a child\'s, whose parents owe the money', () => {
  for (const words of ['im scared', 'im scared of the dark', 'im scared of my exam', 'im scared i cant pay attention in class', 'my boss gave me a final warning im scared', 'im scared to tell them im gay', 'my mum and dad cant pay the bills and im scared', 'the bailiffs came to my mum im scared']) assert.equal(goesUnder('talk', words), null, words);
  for (const nothing of ['', null, undefined, 7]) assert.equal(owes(nothing), false);
});

test('It stays where Claude reads the letter as a worry, or a home', () => {
  const of = (also) => new Moment({ said: 'i cant pay this im scared', rule: 'talk', also });
  const moment = of('debt');
  assert.deepEqual([moment.trouble, moment.also], ['talk', 'debt']);
  moment.hear({ given: 'writing', moment: 'worry' });
  assert.deepEqual([moment.trouble, moment.also], ['low', 'debt']);
  assert.deepEqual(troubleWords('low', 'GB', DAY, 'debt').lines.map((line) => line.who), ['Samaritans', 'Childline', 'National Debtline'], 'a child who owes a dealer has theirs before it');
  const street = of('debt');
  street.hear({ given: 'writing', moment: 'street' });
  assert.deepEqual([street.trouble, street.also], ['street', 'debt']);
  assert.equal(of(null).also, null);
});

test('Its number and hours are those of the page beside a question about debt', () => {
  const { ring, open, shut, off, seen, hours } = HELPLINES.debtline;
  assert.ok(LINES.debt.says.includes(`{${ring}}`));
  assert.deepEqual({ open, shut, off, seen, hours }, { open: LINES.debt.open, shut: LINES.debt.shut, off: LINES.debt.off, seen: LINES.debt.seen, hours: LINES.debt.hours });
});

test('However long, it is read at once', () => {
  const from = process.cpuUsage();
  for (const word of ['cant pay', 'behind on my', 'missed the', 'how do i', 'overdue']) owes(`${word} `.repeat(4000).slice(0, 39000));
  const { user, system } = process.cpuUsage(from);
  assert.ok((user + system) / 1000 < 400, `${(user + system) / 1000} ms`);
});

test('Where the bailiffs are all somebody says, who helps with a debt comes first, though it is shut', () => {
  const card = (words, place = 'GB', at = DAY) => troubleWords(troubleIn(words), place, at, goesUnder(troubleIn(words), words));
  for (const words of ['the bailiffs are coming tomorrow', 'bailiffs at my door now', 'help the bailiffs are here', 'i cant sleep the bailiffs are coming tomorrow']) for (const place of ['GB', 'GB-ENG', 'GB-SCT', 'GB-WLS']) {
    for (const at of [DAY, Date.parse('2027-01-13T02:00:00Z')]) { const { first, lines } = card(words, place, at); assert.deepEqual([lines[0].who, first], ['National Debtline', ['There is free help with a debt, and with rent.']], `${words}, ${place}`); }
    assert.ok(card(words, place).lines.length > troubleWords('street', place, DAY).lines.length, 'and everybody they had before');
  }
  assert.equal(card('the bailiffs are coming tomorrow', 'GB-NIR').lines[0].who, 'Advice NI');
  assert.deepEqual(card('the bailiffs are coming tomorrow', 'US'), troubleWords('street', 'US', DAY), 'where there is no such line the card is as it was');
  for (const words of ['im being evicted tomorrow and the bailiffs are coming', 'the bailiffs are throwing us out we have nowhere to go', 'im homeless and in debt', 'the bailiffs are throwing us out tomorrow', 'the bailiffs are coming to change the locks', 'the bailiffs are coming to take my house']) assert.deepEqual(card(words).first, troubleWords('street', 'GB', DAY).first, `${words}: a roof comes first`);
  const moment = new Moment({ said: 'the bailiffs are coming tomorrow', rule: 'street', also: 'bailiffs' });
  assert.deepEqual([moment.trouble, moment.also], ['street', 'bailiffs']);
});
