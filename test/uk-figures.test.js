import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FIGURES, FIGURES_MOST } from '../service/uk-figures.mjs';
import { rulesFor, rulesJudged, rulesLine } from '../service/rules.mjs';
import { TRY_MORE, TRY_ONE } from '../service/site.mjs';

const DAY = 86_400_000, WEEK = 7 * DAY;
/** The lines that stop being true within a week of `now`, or have, each with what to do about it. */
const ranOut = (figures, now) => figures.filter(({ until }) => Date.parse(`${until}T23:59:59Z`) - now < WEEK)
  .map(({ id, until, page }) => `"${id}" in service/uk-figures.mjs is true until ${until}: read the new figure on ${page}, write it in with the day it is true until, and run npm run rules`);

describe('the UK figures a reel is told', () => {
  it('are none of them within a week of running out: where this is red, read the page it names and write the new figure in', () => {
    assert.deepEqual(ranOut(FIGURES, Date.now()), []);
  });

  it('goes red a week before the first of them runs out, and not sooner', () => {
    const one = [{ id: 'bus fares', until: '2027-12-31', page: 'https://www.gov.uk/' }];
    assert.equal(ranOut(one, Date.parse('2027-12-24T12:00:00Z')).length, 0);
    assert.match(ranOut(one, Date.parse('2027-12-25T12:00:00Z'))[0], /^"bus fares" in service\/uk-figures\.mjs is true until 2027-12-31: read the new figure on https/);
    assert.equal(ranOut(one, Date.parse('2028-06-01T12:00:00Z')).length, 1);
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
    const touched = (words) => rulesFor(words, 'GB').map(({ id }) => id);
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
    for (const { id } of FIGURES) assert.ok(typeof id === 'string');
  });

  it('are told of nothing else: of no question kept ready, and of no ordinary one', () => {
    for (const question of [...TRY_ONE, ...TRY_MORE, 'why do cats purr', 'how do heat pumps work', 'how does a kettle work', 'why is the sky blue', 'how do vaccines work', 'who was henry the eighth', 'how do i fix a dripping tap', 'why do we dream', 'how does a car engine work'])
      assert.deepEqual(rulesFor(question, 'GB').map(({ id }) => id), [], question);
    assert.equal(rulesLine('how much can i put in a cash isa', 'US'), '', 'nor of one asked outside the UK');
  });

  it('are told to the writer with leave to write at once, and to whoever checks a reel that only mentions one', () => {
    assert.match(rulesLine('how much can i put in a cash isa', 'GB'), /Where they give all that the answer needs of what changes, nothing is to be looked up: write the reel\.\n- ISAs in the UK: you must be 18 or over/);
    assert.match(rulesJudged('A cash ISA keeps savings as cash. From April 2027 you can put in only £12,000.', 'GB'), /all of it may be cash: that stays so after April 2027/);
  });
});
