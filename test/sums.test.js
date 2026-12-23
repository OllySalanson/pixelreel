import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createBank, fill } from '../service/bank.mjs';
import { laidOut } from '../service/layout.mjs';
import { BOARD, SIGNS_BOARD, sumBoard, sumIn, sumsShown } from '../service/sums.mjs';
import { reelFromData } from '../src/format.js';

const bank = createBank();
const scene = (caption, things, moves = [{ do: 'pulse', on: things[0].id }]) => ({ title: 'A step', caption, say: caption, picture: { type: 'stage', place: 'classroom', things, moves } });
const board = (label, more = {}) => ({ id: 'sum', is: 'equation', spot: 'right', ...(label ? { label } : {}), ...more });
/** The tutor's reel of 23 Dec 2026: every board of it said 0+0=0, two of them ticked. */
const tutors = () => ({
  format: 'pixelreel/1', title: 'How to solve 3x + 5 = 20', scenes: [
    scene('A mystery number, times 3, plus 5, makes 20.', [{ id: 'dan', is: 'man', spot: 'left' }, board('The sum')]),
    scene('Take 5 from both sides, and 3x = 15.', [{ id: 'dan', is: 'man', spot: 'left' }, board()], [{ do: 'mark', on: 'sum', with: 'tick' }]),
    scene('Divide both sides by 3.', [{ id: 'dan', is: 'man', spot: 'left' }, board('3x = 15')], [{ do: 'change', who: 'sum', what: 'maths equation', label: 'x = 5' }]),
    scene('You can do any of them now.', [{ id: 'dan', is: 'man', spot: 'left' }, board()])
  ]
});
const made = (reel) => laidOut(fill(reel, bank).raw).raw;
const boards = (raw) => raw.scenes.map(({ picture }) => [...picture.things.filter((thing) => thing.id === 'sum').map((thing) => thing.is), ...picture.moves.map((move) => move.what).filter(Boolean)]);

describe('a reel about a sum', () => {
  it('shows that sum on its board, step by step, and never another', () => {
    const raw = made(tutors());
    assert.deepEqual(boards(raw), [['sum-3x-plus-5-is-20'], ['sum-3x-is-15'], ['sum-3x-is-15', 'sum-x-is-5'], [BOARD]], 'its title\'s, its scene\'s, its label\'s, and signs alone where none is written');
    assert.deepEqual(Object.keys(raw.drawings).filter((name) => /sum|equation/.test(name)).sort(), [BOARD, 'sum-3x-is-15', 'sum-3x-plus-5-is-20', 'sum-x-is-5'], 'each once, and no drawing nothing shows');
    assert.deepEqual(raw.drawings['sum-3x-is-15'].rows, sumBoard('3x=15').rows);
    assert.equal(reelFromData(raw).scenes.length, 4, 'and it plays');
    assert.deepEqual(raw.scenes[2].picture.things.find((thing) => thing.id === 'sum').label, '3x = 15', 'its words are left as they were, for the fact check to read');
  });

  it('has its board put right with its words, as the fact check changes them after', () => {
    const raw = made(tutors());
    raw.scenes[2].picture.things.find((thing) => thing.id === 'sum').label = '3x = 12';
    const again = laidOut(raw).raw;
    assert.equal(boards(again)[2][0], 'sum-3x-is-12');
    assert.equal(laidOut(again).raw, again, 'and is itself where nothing has changed');
  });

  it('made while the board said 0+0=0 is right the next time it is watched', () => {
    const wrong = ['kkkkkkkkkkkkkkkkkkkkkkkk', 'knnnnnnnnnnnnnnnnnnnnnnk', 'knDDDDDDDDDDDDDDDDDDDDnk', 'knDwwwDDDDDwwwDDDDwwwDnk', 'knDwDwDDwDDwDwDwwDwDwDnk', 'knDwDwDwwwDwDwDDDDwDwDnk', 'knDwDwDDwDDwDwDwwDwDwDnk', 'knDwwwDDDDDwwwDDDDwwwDnk', 'knDDDDDDDDDDDDDDDDDDDDnk', 'kNNNNNNNNNNNNNNNNNNNNNNk', 'kkkkkkkkkkkkkkkkkkkkkkkk'];
    const old = fill(tutors(), bank).raw;
    old.drawings[BOARD] = { rows: wrong, colours: { D: '#2f4a3a' } };
    const raw = laidOut(old).raw;
    assert.deepEqual(boards(raw), boards(made(tutors())));
    assert.ok(!JSON.stringify(raw).includes(wrong[4]), 'nowhere in it');
  });

  it('keeps a board its own maker drew, and one that says nothing of a sum has signs and no numbers', () => {
    const own = { ...tutors(), drawings: { equation: { rows: ['wwww', 'kkkk', 'wwww', 'kkkk'] } } };
    assert.deepEqual(boards(laidOut(fill(own, bank).raw).raw)[1], ['equation']);
    const school = { format: 'pixelreel/1', title: 'School report', scenes: [scene('Maths is the lowest mark, 54 out of 80.', [board('Maths')])] };
    assert.deepEqual(boards(made(school)), [[BOARD]]);
    assert.deepEqual(bank.find('equation').rows, SIGNS_BOARD.rows, 'and the bank\'s own is that one');
    assert.deepEqual(bank.find('equation').colours, SIGNS_BOARD.colours);
  });

  it('gives two boards in a scene each its own, and has signs where a sum would crowd its scene out of playing', () => {
    const two = { format: 'pixelreel/1', title: 'Two sums', scenes: [scene('2 + 2 = 4 is easy.', [{ ...board('2 + 2 = 4'), id: 'sum', spot: 'left' }, { ...board('Harder'), id: 'sum', spot: 'right' }])] };
    assert.deepEqual(boards(made(two))[0], ['sum-2-plus-2-is-4', BOARD], 'the second does not say the first\'s again');
    const plain = sumsShown(fill(tutors(), bank).raw, { plain: true });
    assert.deepEqual(new Set(boards(plain).flat()), new Set([BOARD]));
  });

  it('reads a sum as it is written, and nothing that only looks like one', () => {
    for (const [text, sum] of [['3x + 5 = 20', '3x+5=20'], ['7 x 8', '7×8'], ['3x5=15', '3×5=15'], ['3/4', '3/4'], ['a² + b² = c²', 'a²+b²=c²'], ['2(x + 3) = 14', '2(x+3)=14'], ['100 − 37 = 63', '100-37=63'], ['The sum', null], ['54', null], ['50% of 20', null], ['x =', null]]) assert.equal(sumIn(text, { whole: true }), sum, text);
    for (const [text, sum] of [['Now 3x + 5 = 20.', '3x+5=20'], ['Step 2 x = 5', null], ['Children of 5-9 like it', null], ['So 3x = 15, and x = 5.', null], ['A number, times 3, plus 5, makes 20.', null], ['', null], [undefined, null]]) assert.equal(sumIn(text), sum, String(text));
  });

  it('is written as big as it will go, on a board a reel may carry', () => {
    const letters = ({ rows }) => rows.slice(2, -2).filter((row) => row.includes('w')).length;
    assert.deepEqual([letters(sumBoard('3x+5=20')), letters(sumBoard('x=5')), letters(sumBoard('12+34=46'))], [14, 7, 10], 'two lines of big letters, one, and two of small');
    assert.equal(sumBoard('1234567+1234567=2469134'), null, 'too long for one');
    for (const letter of '0123456789abcdefghijklmnopqrstuvwxyz') assert.ok(sumBoard(`${letter}=1`).rows.every((row, _, rows) => row.length === rows[0].length), letter);
    for (const sum of ['2×3=6', '8÷2=4', '£5-£3=£2', '10%=0.1', '1,000+1=1,001', '?+5=20', '2³=8', '(1+2)/3=1']) for (const row of sumBoard(sum).rows) assert.match(row, /^[knNDw]+$/, sum);
  });
});
