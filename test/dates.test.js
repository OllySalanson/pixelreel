// Dates named with no year (service/dates.mjs): which year they mean, and a reel that says one has gone that has not.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { datesIn, goneTooSoon, NO_YEAR, stillToCome } from '../service/dates.mjs';
import { createWriter, writeChecked } from '../service/writer.mjs';
import { workOf } from './work-of.js';

const DECEMBER = Date.parse('2026-12-23T10:00:00Z'), JANUARY = Date.parse('2027-01-08T10:00:00Z');
const reelOf = (...lines) => ({ title: 'T', scenes: lines.map((say, i) => ({ title: `S${i}`, caption: `Scene ${i + 1}.`, say, picture: { type: 'card', heading: 'x' } })) });
const day = (at) => (at === null ? null : new Date(at).toISOString().slice(0, 10));
const next = (text, at) => datesIn(text).map((date) => day(stillToCome(date, at)));

const SCHOOL = 'World Book Day is Thursday 4th March. Swimming moves to Wednesdays from 24th Feb. The cake sale is on March 5th.';
const TOLD = ['World Book Day is Thursday the fourth of March, so come as a character.', 'Swimming moves to Wednesdays from 24th February.'];

describe('a date with no year', () => {
  it('is read as people write it and as it is said aloud', () => {
    for (const text of ['Thursday 4th March', 'Thurs 4 March', 'thursday, march 4', 'Thursday, March 4th', 'Thursday the fourth of March']) assert.deepEqual(datesIn(text), text === 'thursday, march 4' ? [] : [{ day: 4, month: 2, weekday: 4 }], text);
    assert.deepEqual(datesIn('from 24th Feb. to the twenty-sixth of February'), [{ day: 24, month: 1, weekday: null }, { day: 26, month: 1, weekday: null }]);
    assert.deepEqual(datesIn('You may 2 at a time, or 45 March.'), []);
  });

  it('is the next one to come around New Year, or has only just gone', () => {
    assert.deepEqual(next(SCHOOL, DECEMBER), ['2027-03-04', '2027-02-24', '2027-03-05'], 'a school\'s note in December');
    assert.deepEqual(next('We will come on 12 January. Ring by 5 January.', DECEMBER), ['2027-01-12', '2027-01-05'], 'a December letter naming January');
    assert.deepEqual(next('We called on 14 December. We will call again on 20 January.', JANUARY), [null, '2027-01-20'], 'a January letter naming last December');
    assert.deepEqual(next('Payment was due by 3 December.', DECEMBER), [null], 'an overdue bill');
    assert.deepEqual(next('It is on 23 December.', DECEMBER), ['2026-12-23'], 'today has not gone');
    assert.deepEqual(next('Camp is on 26 July.', DECEMBER), [null], 'last July is nearer than the next: it could be either, so nothing is said of it');
    assert.deepEqual(next('Camp is on Monday 26 July.', DECEMBER), ['2027-07-26'], 'and a weekday settles it');
    assert.deepEqual(next('29 February', DECEMBER), [null], 'none near');
  });

  it('is questioned where the reel says it has gone and it has not, from a paper\'s words, a photo or a question alike', () => {
    const wrong = reelOf(...TOLD, 'Grab Miss Pell at the gate. But remember, those March and February dates have already passed.');
    for (const given of [SCHOOL, '', 'do i need a costume for world book day on 4 march']) {
      const [problem, ...more] = goneTooSoon(wrong, { given, at: DECEMBER });
      assert.match(problem, /^Scene 3 says that a day has gone which is still to come: "But remember, those March and February dates have already passed\." Today is 23 December 2026, .*24 February 2027, 4 March 2027/);
      assert.deepEqual(more, []);
    }
    for (const line of ['That\'s now over.', 'The 24th of February has gone, so ask at the gate.', 'Those dates have gone.', 'It\'s too late.', 'Both days are already over, sadly.']) assert.equal(goneTooSoon(reelOf(...TOLD, line), { at: DECEMBER }).length, 1, line);
  });

  it('is left alone where it has gone, where the paper has a year of its own, and where the line says something else', () => {
    const fine = (lines, how) => assert.deepEqual(goneTooSoon(reelOf(...lines), { at: DECEMBER, ...how }), [], lines.at(-1));
    fine(['The bill was due by the third of December.', 'That date has now passed, and a fee of ten pounds is added.']);
    fine(['They called on 14 December.', 'They will come again on 20 January.', 'The first of those days has gone.'], { at: JANUARY });
    fine(['The car park shuts from 9 February to 13 February.', 'Those dates have already passed.'], { given: '10 January 2026. The car park shuts from 9 February to 13 February.' });
    fine(['The letter is dated 10 January 2026.', 'It shuts on 9 February.', 'That day has gone.']);
    for (const line of ['If that date has passed, ring them.', 'Once those days have gone, a fee is added.', 'Swimming has gone to Wednesdays.', 'The price has gone up.', 'It\'s over fifty pounds.', 'Don\'t leave it too late.', 'Has that day gone?']) fine([...TOLD, line]);
    fine(['The sky is blue.', 'That time has gone.'], { given: 'why is the sky blue' });
    assert.deepEqual(goneTooSoon({ title: 'T' }), []);
  });

  it('goes back to its writer once, told the days, and the one put right is taken', async () => {
    const wrong = reelOf(...TOLD, 'Grab Miss Pell at the gate. Those March and February dates have already passed.'), right = reelOf(...TOLD, 'Grab Miss Pell at the gate.');
    const { padded, made, thin } = createWriter({ client: {}, now: () => DECEMBER }), source = { kind: 'text', text: `${SCHOOL} ${'Please send a named bag. '.repeat(20)}` };
    const run = async (...answers) => {
      const asked = [];
      const { reel } = await writeChecked(Object.assign(async (_source, how) => answers[asked.push(how) - 1], { padded, made, thin }), source, { check: async (one) => ({ reel: one }) });
      return { reel, asked };
    };
    const mended = await run(wrong, right);
    assert.deepEqual([mended.reel, mended.asked.length, mended.asked[1].before], [right, 2, wrong]);
    assert.match(mended.asked[1].problems[0], /Take out that it has gone, and add nothing in its place, unless what you were given shows that it has\.$/);
    assert.equal((await run(right)).asked.length, 1, 'a reel with nothing wrong is asked for once');
    assert.equal((await run(wrong, wrong)).asked.length, 2, 'and never more than twice');
  });

  it('is told to whoever writes: with a paper, a photo of one, and a question that names one, and with no other question', async () => {
    const asked = [];
    const stream = (request) => { asked.push(JSON.stringify(request.messages[0].content)); throw new Error('enough'); }, client = { messages: { stream }, beta: { messages: { stream } } };
    const write = createWriter({ client, now: () => DECEMBER });
    const notes = (...said) => ({ kind: 'notes', notes: said });
    for (const source of [{ kind: 'text', text: SCHOOL }, { kind: 'picture', type: 'image/png', data: 'iVBORw0KGgo=' }, notes('my car tax runs out 14 february, what do i do'), notes('why is the sky blue')]) await write(source).catch(() => {});
    assert.deepEqual(asked.map((words) => words.includes(JSON.stringify(NO_YEAR).slice(1, -1))), [true, true, true, false]);
  });

  it('takes no time over writing made to be slow to read', () => {
    const long = 8_000;
    const took = workOf(() => {
      for (const text of [' '.repeat(long), `1${' '.repeat(long)}`, '1 '.repeat(long / 2), 'mon '.repeat(long / 4), `mon${' '.repeat(long)}`, 'may the '.repeat(long / 8), 'that '.repeat(long / 5), 'it is now '.repeat(long / 10)]) goneTooSoon(reelOf(text), { given: text, at: DECEMBER });
    });
    assert.ok(took < 1_000, `${Math.round(took)} ms`);
  });
});
