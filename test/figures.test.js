// How figures are said (src/figures.js), and that a line is timed by the words its figures are said in (src/said.js).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { figuresSaid } from '../src/figures.js';
import { spokenWords } from '../src/said.js';

describe('a figure in words', () => {
  it('is what a British voice says', () => {
    for (const [figures, said] of [
      ['7', 'seven'], ['40', 'forty'], ['91', 'ninety-one'], ['100', 'one hundred'], ['250', 'two hundred and fifty'],
      ['3,215', 'three thousand two hundred and fifteen'], ['1,050', 'one thousand and fifty'], ['93,000,000', 'ninety-three million'],
      ['1961', 'nineteen sixty-one'], ['1905', 'nineteen oh five'], ['1900', 'nineteen hundred'], ['2005', 'two thousand and five'], ['2027', 'twenty twenty-seven'],
      ['8.45', 'eight forty-five'], ['10:05', 'ten oh five'], ['0800', 'oh eight oh oh']
    ]) assert.equal(figuresSaid(figures), said);
  });
});

describe('how far through a line a word is said, after a figure', () => {
  const at = (say, word) => spokenWords(say).find((one) => one.word === word).at;
  it('is where it is with the figure written in words', () => {
    for (const [figures, words, after] of [
      ['You used 3,215 units, and the rest is for the postman.', 'You used three thousand two hundred and fifteen units, and the rest is for the postman.', 'postman'],
      ['In 1961, he sat at his computer.', 'In nineteen sixty-one, he sat at his computer.', 'computer'],
      ['It leaves at 8.45 sharp, from the gate.', 'It leaves at eight forty-five sharp, from the gate.', 'gate'],
      ['Pay £40 to the council.', 'Pay forty pounds to the council.', 'council'],
      ['It grew 5% in a week.', 'It grew five per cent in a week.', 'week']
    ]) {
      const off = Math.abs(at(figures, after) - at(words, after));
      assert.ok(off < 0.02, `${figures} "${after}" is ${(off * 100).toFixed(1)}% of the line out`);
    }
  });
  it('is the same as ever in a line with none', () => {
    assert.deepEqual(spokenWords('First, find it.').map(({ word, at: share }) => [word, Math.round(share * 100)]), [['first', 0], ['find', 39], ['it', 59]]);
  });
});
