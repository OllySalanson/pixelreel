// The one line beside a number or an address of somebody's own letter: look it up yourself first (service/look-up.mjs).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { withWords } from '../service/facts.mjs';
import { LIMITS } from '../service/limits.mjs';
import { givesOut, mendsWithLookUp, withLookUp, withoutLookUp } from '../service/look-up.mjs';

const film = (...captions) => ({ title: 'Your gas bill', scenes: captions.map((caption, i) => ({ title: `Scene ${i + 1}`, caption, say: `Line ${i + 1}.` })) });
const LINE = /a tip from pixel reel/gi, times = (raw) => raw.scenes.map(({ say }) => (say.match(LINE) ?? []).length), shown = (raw) => raw.scenes.map(({ caption }) => (caption.match(/our tip for any letter/gi) ?? []).length);

describe('what a caption gives out', () => {
  for (const [caption, is] of [
    ['To pay or challenge it: example.co.uk/pcn or 01632 960123', 'number'], ['Ring 0300 200 3300', 'number'], ['Ring +44 20 7946 0000 by Friday', 'number'], ['Call (555) 010-1234', 'number'], ['Ring 0800 1111 222.', 'number'],
    ['Pay at brightwater-energy.co.uk/pay', 'address'], ['Write to help@brightwater.example.com', 'address'], ['Pay at gov.uk.pay-now.com', 'address'], ['Pay at www.hmrc-gov.uk.', 'address'],
    ['Pay at gov.uk/pay-dartford-crossing-charge', null], ['Go to www.riverside.gov.uk/counciltax', null], ['Write to parking@riverside.gov.uk', null], ['Book at www.nhs.uk', null],
    ['Pay £84.10 by 14 January.', null], ['In danger? Ring 999. Unwell? 111.', null], ['Your reference: 0123 456 7890', null], ['Account 01234567890', null], ['Between 9 a.m. and 5.30 p.m.', null], ['2026-2027: £1,840.00', null], ['Sort code 01-02-03, account 01234567', null]
  ]) it(caption, () => assert.equal(givesOut(caption), is));
});

describe('the line', () => {
  it('stands once, in the first scene that shows a number or an address of the letter\'s, both said and shown', () => {
    const so = withLookUp(film('Your bill is £84.10.', 'Pay on 01632 960123', 'Help: 01632 960456'));
    assert.deepEqual([times(so), shown(so)], [[0, 1, 0], [0, 1, 0]]);
    assert.equal(so.scenes[1].say, 'Line 2. A tip from Pixel Reel, for any letter: search for their own website yourself first, and see that the number matches the one on your letter.');
    assert.equal(so.scenes[1].caption, 'Pay on 01632 960123. Our tip for any letter: search for their own website first, and see that it matches.');
    assert.deepEqual(withLookUp(so), so, 'and never twice');
    assert.deepEqual(withoutLookUp(so).scenes[0], so.scenes[0]);
  });
  it('is not there where nothing is given to use, or only an official address', () => {
    for (const raw of [film('Your bill is £84.10.', 'Pay by 14 January.'), film('Go to www.riverside.gov.uk/pay')]) assert.deepEqual(withLookUp(raw), raw);
  });
  it('comes between nobody ill, or in danger, and the number', () => {
    const ill = film('If it gets worse, ring 01632 960123', 'To change the day: 01632 960456');
    assert.deepEqual(times(withLookUp(ill)), [0, 1]);
    assert.deepEqual(times(withLookUp(film('Bleeding? Ring the ward: 01632 960123'))), [0]);
    assert.deepEqual(times(withLookUp(film('Smell gas? Ring 0800 111 999'))), [0]);
  });
  it('is not there where the film says the letter is a trick: then nobody is to ring at all', () => {
    const raw = film('This is a scam. Do not ring 01632 960123.');
    assert.deepEqual(withLookUp(raw), raw);
  });
  it('never makes a caption too long: shorter words, or the next scene with room', () => {
    const long = `${'The council says so and so. '.repeat(3)}Ring 01632 960123`;
    const so = withLookUp(film(long));
    assert.deepEqual([shown(so), times(so)], [[1], [1]]);
    assert.match(so.scenes[0].caption, /123\. Our tip for any letter: look it up first\.$/);
    assert.match(withLookUp(film(`${'Parkwell says so and so. '.repeat(2)}So please ring 01632 960123`)).scenes[0].caption, /123\. Our tip for any letter: look it up first, and see that it matches\.$/);
    assert.deepEqual(shown(withLookUp(film(long, 'Ring 01632 960456'))), [1, 0], 'by the first number, not the next with room for more');
    const next = withLookUp(film(`${'The council says so and so. '.repeat(5)}01632 960123`, 'Ring 01632 960456'));
    assert.deepEqual(shown(next), [0, 1]);
    for (const { caption } of [...so.scenes, ...next.scenes]) assert.ok(caption.length <= LIMITS.captionChars);
  });
  it('names GOV.UK for whoever is found there, in the UK alone, and is in English alone', () => {
    const of = (first, place) => JSON.stringify(withLookUp(film(first, 'Pay on 01632 960123'), { place }));
    for (const first of ['A council tax reminder.', 'HMRC says you owe £80.', 'Your yearly pension statement.', 'A county court claim.']) { assert.match(of(first, 'GB-ENG'), /on GOV\.UK/, first); assert.match(of(first, null), /on GOV\.UK/); assert.doesNotMatch(of(first, 'IE'), /GOV\.UK/); }
    for (const first of ['Your gas bill.', 'A parking charge from Parkwell, a private firm.', 'St Aidan\'s Hospital has booked you in.', 'A debt collector has written.']) assert.match(of(first, 'GB'), /search for their own website/, first);
    const raw = film('Pay on 01632 960123');
    assert.deepEqual(withLookUp(raw, { language: 'french' }), raw);
  });
});

describe('what the fact check mends', () => {
  const whole = withLookUp(film('Pay £80 on 01632 960123', 'Help is there.'));
  it('keeps the line where its scene was mended, and says nothing of it where none was', () => {
    assert.deepEqual(mendsWithLookUp(whole, [], withWords), []);
    const [one, ...rest] = mendsWithLookUp(whole, [{ scene: 1, say: 'Line one.', caption: 'Pay £84 on 01632 960123' }], withWords);
    assert.deepEqual(rest, []);
    assert.match(one.say, /^Line one\. A tip from Pixel Reel/); assert.match(one.caption, /^Pay £84 on 01632 960123\. Our tip/);
  });
  it('has it follow the number to where the check put it', () => {
    const so = withWords(whole, mendsWithLookUp(whole, [{ scene: 1, caption: 'Pay £80.' }, { scene: 2, caption: 'Help: 01632 960456' }], withWords));
    assert.deepEqual([times(so), shown(so)], [[0, 1], [0, 1]]);
    assert.equal(so.scenes[0].say, 'Line 1.');
  });
});
