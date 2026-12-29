import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createFactCheck } from '../service/facts.mjs';
import { FIGURES, FIGURES_MOST, figuresDue } from '../service/uk-figures.mjs';
import { rulesFor, rulesJudged, rulesLine } from '../service/rules.mjs';
import { TRY_MORE, TRY_ONE } from '../service/site.mjs';
import { createWriter } from '../service/writer.mjs';

/** A day all of them are true on: no test here goes by today's date, as a line that runs out must stop no release. */
const THEN = Date.parse('2026-12-29T12:00:00Z');
const touched = (words, at = THEN) => rulesFor(words, 'GB', at).map(({ id }) => id);

describe('the UK figures a reel is told', () => {
  it('are told to nobody once the last day of a line has passed, by the clock in London, so what it answered is looked up again', () => {
    const asked = 'how much is my gas bill', { until } = FIGURES.find(({ id }) => id === 'energy price cap');
    assert.equal(until, '2027-03-31');
    assert.deepEqual(touched(asked, Date.parse('2027-03-31T22:30:00Z')), ['energy price cap'], 'half past eleven at night on its last day');
    const after = Date.parse('2027-03-31T23:30:00Z');   // half past midnight in London, on 1 April
    assert.deepEqual(touched(asked, after), []);
    assert.equal(rulesLine(asked, 'GB', after), '');
    assert.equal(rulesJudged(asked, 'GB', after), '');
    for (const { id, until: last, about } of FIGURES) assert.ok(!rulesFor(about.source, 'GB', Date.parse(`${last}T12:00:00Z`) + 86_400_000).some((one) => one.id === id), id);
    assert.deepEqual(rulesFor('how much can i put in an isa', 'GB', Date.parse('2040-01-01')), []);
  });

  it('are gone by the clock of whoever writes the reel and whoever checks it', async () => {
    const told = async (at) => {
      let request; const client = { beta: { messages: { stream: (sent) => { request = structuredClone(sent); throw new Error('far enough'); } } } };
      await createWriter({ client, now: () => at })({ kind: 'notes', notes: ['how much is my gas bill'], where: { place: 'GB' } }).catch(() => {});
      return JSON.stringify(request.messages).includes('energy price cap in Great Britain');
    };
    assert.deepEqual([await told(THEN), await told(Date.parse('2027-04-01T12:00:00Z'))], [true, false]);
    const judged = async (at) => {
      const asked = [], client = { messages: { create: async ({ messages }) => { asked.push(JSON.stringify(messages)); return { content: [{ type: 'text', text: '{"lines": []}' }], usage: { input_tokens: 10, output_tokens: 10 }, stop_reason: 'end_turn' }; } } };
      await createFactCheck({ client, now: () => at })({ title: 'Gas', scenes: [{ title: 'Bill', caption: 'Up.', say: 'Your gas bill went up.', picture: { type: 'big', text: 'UP' } }] }, { id: 'r1', asked: 'how much is my gas bill', place: 'GB' });
      assert.ok(asked.length);
      return asked.every((one) => one.includes('energy price cap in Great Britain'));
    };
    assert.deepEqual([await judged(THEN), await judged(Date.parse('2027-04-01T12:00:00Z'))], [true, false]);
  });

  it('are reported 14 days before the last day of each, and after it, soonest first, with the page to read', () => {
    const page = 'https://www.gov.uk/', figures = [{ id: 'later', until: '2027-04-05', page }, { id: 'first', until: '2027-03-31', page }];
    assert.deepEqual(figuresDue('2027-03-16', { figures }), []);
    assert.deepEqual(figuresDue('2027-03-17', { figures }), ['READ AGAIN first: true until 2027-03-31, https://www.gov.uk/']);
    assert.deepEqual(figuresDue('2027-04-01', { figures }), ['RAN OUT first: told to nobody since 2027-03-31, https://www.gov.uk/', 'READ AGAIN later: true until 2027-04-05, https://www.gov.uk/']);
  });

  it('are 25 at most, short, each once, from the page of whoever sets it, with a real day, and no "now"', () => {
    assert.ok(FIGURES.length <= FIGURES_MOST && FIGURES_MOST === 25);
    assert.equal(new Set(FIGURES.map(({ id }) => id)).size, FIGURES.length);
    for (const { id, so, page, shows, until } of FIGURES) {
      assert.match(new URL(page).hostname, /(^|\.)(gov\.uk|nhs\.uk)$/, id);
      assert.ok(so.length <= 420, `${id}: ${so.length} letters`);
      assert.ok(shows.length > 3, id);
      assert.equal(new Date(`${until}T00:00:00Z`).toISOString().slice(0, 10), until, id);
      assert.doesNotMatch(so, /\b(now|recently|lately|currently|this year|last year|soon)\b/i, id);
    }
  });

  it('are known in the words somebody types, asked for or only near what they ask', () => {
    for (const [words, id] of [
      ['whats the difference between a cash isa and a stocks and shares isa', 'isa'], ['how much can i put in a cash isa this year', 'isa'], ['can my 16 year old open an ISA', 'isa'],
      ['can my boss pay me less because im 19', 'minimum wage'], ['what is the minimum wage', 'minimum wage'], ['when can i retire', 'state pension'], ['do i pay tax on my state pension', 'pension tax'],
      ['how do i go self employed', 'selling and side work'], ['how do i go self employed', 'income tax'], ['how do i start selling clothes online', 'selling and side work'], ['do i have to pay tax on what i sell on vinted', 'selling and side work'],
      ['do i pay tax on my savings', 'savings and rent tax'], ['how does universal credit work', 'universal credit'], ['can i get money for caring for my mum', 'carers allowance'], ['who gets child benefit', 'child benefit'],
      ['do i get paid if im off sick', 'sick pay'], ['how long is maternity leave', 'maternity pay'], ['how much can i claim for using my own car for work', 'mileage'], ['how much is a single bus fare in england', 'bus fares'], ['is the £2 bus back', 'bus fares'],
      ['why is my gas bill so high', 'energy price cap'], ['how does stamp duty work when you buy a house', 'stamp duty'], ['how does inheritance tax work', 'inheritance tax'], ['how do student loans get paid back', 'student loans'],
      ['how does free childcare work', 'childcare'], ['can i rent out my spare room', 'rent a room'], ['how do i learn to drive', 'learning to drive'], ['do i need a tv licence for netflix', 'tv licence'],
      ['how much is a prescription', 'prescriptions'], ['how do i renew my passport', 'passport'], ['do i have to get a digital id card', 'digital id']
    ]) assert.ok(touched(words).includes(id), `${words}: ${touched(words)}`);
  });

  it('are looked for in a time that grows no faster than the text, however long it is and whatever it repeats', () => {
    // 40,000 letters take a few thousandths of a second, and one that grows with the square of the length takes a second or more: a slow machine is asked again
    const slow = [];
    for (const { id, about } of FIGURES) for (const word of new Set(about.source.match(/[a-z]{3,}/g))) {
      const text = `${word} `.repeat(40_000 / (word.length + 1));
      const took = () => { const from = performance.now(); about.test(text); return performance.now() - from; };
      if (took() > 200 && took() > 200 && took() > 200) slow.push(`${id}: a run of "${word}"`);
    }
    assert.deepEqual(slow, []);
  });

  it('are told of nothing else: of no question kept ready, and of no ordinary one', () => {
    for (const question of [...TRY_ONE, ...TRY_MORE, 'why do cats purr', 'how do heat pumps work', 'how does a kettle work', 'why is the sky blue', 'how do vaccines work', 'who was henry the eighth', 'how do i fix a dripping tap', 'why do we dream', 'how does a car engine work'])
      assert.deepEqual(touched(question), [], question);
    assert.equal(rulesLine('how much can i put in a cash isa', 'US', THEN), '', 'nor of one asked outside the UK');
  });

  it('are told to the writer with leave to write at once, and to whoever checks a reel that only mentions one', () => {
    assert.match(rulesLine('how much can i put in a cash isa', 'GB', THEN), /Where they give all that the answer needs of what changes, nothing is to be looked up: write the reel\.\n- ISAs in the UK: you must be 18 or over/);
    assert.equal(rulesLine('how much can i put in a cash isa', null, THEN), '', 'one from nobody knows where is answered for any country');
    assert.doesNotMatch(rulesLine('how long have i got to take my old boss to a tribunal', 'GB', THEN), /nothing is to be looked up/, 'and a rule told alone is told as it was');
    assert.match(rulesJudged('A cash ISA keeps savings as cash. From April 2027 you can put in only £12,000.', 'GB', THEN), /all of it may be cash: that stays so after April 2027/);
  });
});
