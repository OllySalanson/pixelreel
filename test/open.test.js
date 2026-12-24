// When a helpline is open, and that a page never sends anybody to one that is shut, or to one that is not theirs (site/js/open.js, service/official.mjs).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { helpAsked, helpFor, helpOf, LINES } from '../service/official.mjs';
import { HOLIDAYS, mayBeShut, nextOpen, shutSays, untilSays } from '../site/js/open.js';
import { KINDS } from '../site/js/trouble.js';
import { HELPLINES, troubleWords } from '../site/js/trouble-lines.js';

const at = (time) => Date.parse(time);
/** What the page of a reel about `words`, asked in `place` at `time`, says over its player. */
const says = (words, place = 'GB', time = '2026-11-18T11:00:00Z') => helpOf({ from: { what: 'question' }, help: helpAsked(words), made: { place } }, null, at(time))?.says ?? null;

describe('when a helpline is open', () => {
  it('says nothing while it is, and when it opens while it is shut', () => {
    const { debt } = LINES;
    for (const [time, said] of [
      ['2026-11-18T11:00:00Z', ''], ['2026-11-18T19:59:00Z', ''],
      ['2026-11-18T07:15:00Z', 'Shut now. Opens 9am today.'], ['2026-11-18T20:00:00Z', 'Shut now. Opens 9am tomorrow.'],
      ['2026-11-20T21:00:00Z', 'Shut now. Opens 9:30am tomorrow.'], ['2026-11-21T14:00:00Z', 'Shut now. Opens 9am on Monday.'],
      // it shuts for eleven days at Christmas, and somebody with a debt letter would have rung nobody
      ['2026-12-24T12:29:00Z', ''], ['2026-12-24T12:30:00Z', 'Shut now. Opens 9am on Monday 4 January.'], ['2026-12-31T11:00:00Z', 'Shut now. Opens 9am on Monday.'],
      ['2027-01-04T08:59:00Z', 'Shut now. Opens 9am today.'], ['2027-01-04T09:00:00Z', '']
    ]) assert.equal(shutSays(debt, at(time)), said, time);
  });

  it('knows the days that are not like the others, a holiday it is open on too', () => {
    const { cruse } = HELPLINES;   // 10am to 2pm on Christmas Eve, Christmas Day, and from 28 December to 1 January; its Tuesdays begin at 1pm
    for (const [time, said] of [
      ['2026-12-24T09:45:00Z', 'Shut now. Opens 10am today.'], ['2026-12-24T14:00:00Z', 'Shut now. Opens 10am tomorrow.'], ['2026-12-25T10:00:00Z', ''], ['2026-12-25T14:00:00Z', 'Shut now. Opens 10am on Monday.'],
      ['2026-12-28T11:00:00Z', ''], ['2026-12-29T11:00:00Z', ''], ['2027-01-01T13:59:00Z', ''], ['2027-01-01T14:00:00Z', 'Shut now. Opens 9:30am on Monday.'], ['2027-01-05T11:00:00Z', 'Shut now. Opens 1pm today.']
    ]) assert.equal(shutSays(cruse, at(time)), said, time);
    assert.match(shutSays(cruse, at('2027-03-26T11:00:00Z')), /^Shut now\. Opens 1pm on Tuesday/, 'and every other bank holiday as before');
  });

  it('never says a line is shut, or when it opens, on a holiday its own page says nothing of', () => {
    const { nspcc, sands } = HELPLINES;
    for (const [time, unknown, said] of [['2026-12-24T09:00:00Z', false, 'Shut now. Opens 10am today.'], ['2026-12-24T17:00:00Z', true], ['2026-12-25T11:00:00Z', true], ['2026-12-26T11:00:00Z', true], ['2026-12-28T11:00:00Z', true],
      ['2026-12-28T17:00:00Z', false, 'Shut now. Opens 10am tomorrow.'], ['2026-12-29T11:00:00Z', false, '']]) {
      assert.equal(mayBeShut(nspcc, at(time)), unknown, time);
      if (!unknown) assert.equal(shutSays(nspcc, at(time)), said, time);
    }
    assert.equal(mayBeShut(sands, at('2026-12-28T11:00:00Z')), false, 'nor of one that does say');
  });

  it('says when a line shuts today where that is sooner than its week says, and nothing else', () => {
    const { debt } = LINES;
    for (const [time, said] of [['2026-12-24T12:29:00Z', 'open until 12:30pm today'], ['2026-12-24T12:30:00Z', ''], ['2026-12-23T12:00:00Z', ''], ['2027-01-04T10:00:00Z', ''], ['2026-11-18T07:15:00Z', '']]) assert.equal(untilSays(debt, at(time)), said, time);
    assert.equal(untilSays(HELPLINES.samaritans, at('2026-12-24T12:00:00Z')), '', 'nor of one that never shuts');
    assert.equal(untilSays(HELPLINES.sands, at('2027-01-06T19:00:00Z')), '', 'nor in the second of a day\'s two spells');
  });

  it('is right over Christmas 2026, line by line, as each one\'s own page says', () => {
    const { acas, ireland } = LINES, { rapeScotland, slavery, lullaby, adviceWales } = HELPLINES;
    for (const [line, time, said] of [
      // Acas: until 4pm on the 24th and the 31st, and 5pm on the 29th and the 30th; we said 6pm on them all
      [acas, '2026-12-24T15:59:00Z', ''], [acas, '2026-12-24T16:00:00Z', 'Shut now. Opens 8am on Tuesday.'], [acas, '2026-12-29T17:00:00Z', 'Shut now. Opens 8am tomorrow.'], [acas, '2026-12-31T16:00:00Z', 'Shut now. Opens 8am on Monday.'], [acas, '2027-01-04T17:59:00Z', ''],
      // Ireland's Citizens Information is shut on the 28th and the 29th, which are no bank holidays there
      [ireland, '2026-12-24T17:00:00Z', 'Shut now. Opens 9am on Wednesday.'], [ireland, '2026-12-28T11:00:00Z', 'Shut now. Opens 9am on Wednesday.'], [ireland, '2026-12-29T11:00:00Z', 'Shut now. Opens 9am tomorrow.'], [ireland, '2026-12-30T16:59:00Z', ''], [ireland, '2026-12-31T17:00:00Z', 'Shut now. Opens 9am on Monday.'],
      // Rape Crisis Scotland stops an hour early on two nights
      [rapeScotland, '2026-12-25T22:59:00Z', ''], [rapeScotland, '2026-12-25T23:00:00Z', 'Shut now. Opens 5pm tomorrow.'], [rapeScotland, '2026-12-26T23:59:00Z', ''], [rapeScotland, '2026-12-31T23:00:00Z', 'Shut now. Opens 5pm tomorrow.'],
      // the Lullaby Trust is open every day of the year, on a public holiday as at a weekend
      [lullaby, '2026-12-24T11:00:00Z', ''], [lullaby, '2026-12-25T11:00:00Z', 'Shut now. Opens 6pm today.'], [lullaby, '2026-12-25T19:00:00Z', ''], [lullaby, '2026-12-26T19:00:00Z', ''], [lullaby, '2026-12-28T19:00:00Z', ''], [lullaby, '2026-12-29T11:00:00Z', '']
    ]) assert.equal(shutSays(line, at(time)), said, `${line.who ?? line.says} ${time}`);
    // whose page says "every day" and nothing of Christmas: nobody is told it is open, or that it is not
    for (const [time, unknown] of [['2026-12-24T13:00:00Z', false], ['2026-12-25T13:00:00Z', true], ['2026-12-26T13:00:00Z', true], ['2026-12-27T13:00:00Z', false]]) assert.equal(mayBeShut(slavery, at(time)), unknown, time);
    assert.match(shutSays(adviceWales, at('2026-12-26T10:00:00Z')), /^Shut now/, 'Boxing Day is one on a Saturday too, though the bank holiday for it is the Monday');
    assert.match(shutSays(LINES.debt, at('2027-12-25T11:00:00Z')), /^Shut now/, 'and so is Christmas Day');
  });

  it('goes back to its usual hours by itself, by date, once Christmas is over', () => {
    for (const line of [...Object.values(LINES), ...Object.values(HELPLINES)].filter(({ open }) => open)) {
      const plain = { ...line, days: {}, shut: [] }, whose = line.off ?? line.perhaps;
      for (let day = 0; day < 60; day++) for (const hour of [3, 8, 11, 16, 17, 19, 23]) {
        const now = at('2027-01-04T00:30:00Z') + (day * 24 + hour) * 3600_000;
        assert.deepEqual([nextOpen(line, now), untilSays(line, now), mayBeShut(line, now)], [nextOpen(plain, now), '', whose && line.perhaps ? mayBeShut(plain, now) : false], `${line.who ?? line.says} ${new Date(now).toISOString()}`);
      }
    }
    assert.equal(shutSays(LINES.acas, at('2027-01-05T17:59:00Z')), '', 'Acas until 6pm again');
    assert.equal(shutSays(LINES.ireland, at('2027-01-05T19:59:00Z')), '', 'Citizens Information until 8pm');
    assert.equal(shutSays(HELPLINES.rapeScotland, at('2027-01-05T23:59:00Z')), '', 'and Rape Crisis Scotland until midnight');
  });

  it('has somebody who answers, and first, for every trouble at any hour of Christmas', () => {
    for (const kind of KINDS) for (const place of ['GB', 'GB-ENG', 'GB-WLS', 'GB-SCT', 'GB-NIR', 'IE']) for (const day of ['2026-12-25', '2026-12-26', '2026-12-28', '2027-01-01']) for (const time of ['03:00', '11:00', '15:00', '19:00', '23:30']) {
      const { lines } = troubleWords(kind, place, at(`${day}T${time}:00Z`)), when = `${kind} ${place} ${day} ${time}`;
      assert.ok(lines.some(({ ring, shut }) => ring && !shut), when);
      assert.ok(!lines[0].shut, `${when}: first`);
    }
    assert.deepEqual(troubleWords('baby', 'GB-ENG', at('2026-12-25T19:00:00Z')).lines.map(({ who }) => who), ['The Lullaby Trust', 'Samaritans', 'Sands', 'Miscarriage UK'], 'for a baby who has died too, that evening');
  });

  it('goes by the clock on the wall in summer, and by bank holidays', () => {
    assert.equal(shutSays(LINES.acas, at('2027-07-07T07:00:00Z')), '', '8am in summer');
    assert.equal(shutSays(LINES.acas, at('2027-07-07T06:59:00Z')), 'Shut now. Opens 8am today.');
    assert.equal(shutSays(LINES.acas, at('2027-05-03T10:00:00Z')), 'Shut now. Opens 8am tomorrow.', 'a bank holiday Monday');
    assert.equal(shutSays(LINES.ireland, at('2027-03-17T11:00:00Z')), 'Shut now. Opens 9am tomorrow.', 'and Ireland\'s own');
    assert.equal(shutSays(LINES.acas, at('2027-03-17T11:00:00Z')), '');
    assert.equal(shutSays(HELPLINES.housingNi, at('2027-03-17T11:00:00Z')), 'Shut now. Opens 9:30am tomorrow.', 'and Northern Ireland\'s');
  });

  it('claims no hours for a line that is always open, or whose page does not say', () => {
    for (const name of ['samaritans', 'gas', 'abuse', 'abuseWales', 'scotland', 'missing']) assert.deepEqual([nextOpen(LINES[name], at('2026-12-25T03:00:00Z')), LINES[name].hours], [{ open: true }, undefined], name);
    for (const [name, line] of Object.entries(LINES)) {
      assert.equal(Boolean(line.open), Boolean(line.hours), `${name}: the words its page says its hours in, for npm run official to find`);
      assert.ok(!line.open || HOLIDAYS[line.off], `${name}: whose holidays it is shut on`);
    }
  });
});

describe('who to ring', () => {
  it('says when a line that is shut opens, or who to ring instead', () => {
    assert.equal(says('a letter says they will send bailiffs'), 'Ask National Debtline, free. {0808 808 4000}');
    assert.equal(says('a letter says they will send bailiffs', 'GB', '2026-12-25T03:00:00Z'), 'Ask National Debtline, free. {0808 808 4000} Shut now. Opens 9am on Monday 4 January.');
    const forced = 'my parents are forcing me to marry someone';
    assert.match(says(forced), /\{020 7008 0151\|/);
    assert.match(says(forced, 'GB', '2026-12-25T03:00:00Z'), /\{020 7008 5000\|/, 'the Forced Marriage Unit has another number out of hours');
    assert.equal(says('I have chest pain', 'GB', '2026-12-25T03:00:00Z'), 'Happening now? {999}');
  });

  it('is the line for the nation somebody is in, never one that cannot help them', () => {
    for (const [words, place, number] of [
      ['my husband hits me', 'GB-SCT', '0800 027 1234'], ['my husband hits me', 'GB-WLS', '0808 80 10 800'], ['my husband hits me', 'GB-NIR', '0808 802 1414'], ['my husband hits me', 'GB', '0808 2000 247'],
      ['I can smell gas', 'GB-NIR', '0800 002 001'], ['I can smell gas', 'IE', '1800 20 50 50'], ['I can smell gas', 'GB', '0800 111 999'],
      ['I am in debt', 'GB-NIR', '0800 915 4604'], ['I got a court summons', 'GB-NIR', '0800 915 4604'], ['I want a refund', 'GB-SCT', '0808 164 6000']
    ]) assert.match(says(words, place) ?? '', new RegExp(`\\{${number}[|}]`), `${words}, ${place}`);
    assert.equal(says('I want a refund', 'GB-NIR'), null);
  });

  it('sends somebody who has lost a deposit to Citizens Advice, and keeps Shelter\'s line for those losing their home', () => {
    assert.match(says('my landlord wont give my deposit back'), /Citizens Advice/);
    assert.match(says('I got a section 21 notice'), /Shelter/);
  });

  it('is the police for somebody missing, and nobody has to wait', () => {
    for (const words of ['I have lost my little boy in the shopping centre', 'I cant find my daughter she is 6', 'my son hasn\'t come home from school', 'my teenager has gone missing', 'lost child at the beach what to do', 'my mum with dementia has wandered off', 'haven\'t seen my brother for two days', 'my 4 year old has disappeared', 'my dad went out and he has not come back', 'he has run away from home',
      'I can\'t find my little boy, he has a red coat and his teddy', 'my daughter is lost in town', 'I can\'t find my son a 4 year old', 'I can\'t find my son his phone is off']) {
      assert.equal(helpFor(words), 'missing', words);
      assert.equal(says(words), 'Ring the police now. Don’t wait. {999|in danger} {101|if not}');
    }
    assert.match(says('my son has gone missing', 'IE'), /\{112\}/);
    for (const words of ['I lost my dad in March', 'my daughter lost a tooth', 'I lost my son last year', 'my cat has gone missing', 'what happened to the lost boys in Peter Pan', 'the missing person in the film', 'my son lost his school book', 'my child is missing school work', 'why did Agatha Christie disappear', 'lost property on trains', 'my daughter has got lost in her homework', 'missing you',
      'I can\'t find my little boy\'s shoes', 'I can\'t find my son a birthday present', 'I can\'t find my daughter a school', 'my daughter is lost in maths'])
      assert.notEqual(helpFor(words), 'missing', words);
    assert.deepEqual([helpFor('my son has gone off sprouts'), helpFor('can I eat chicken that has gone off')], [null, 'chilling'], 'nor is food gone off a child who has gone off it');
  });
});
