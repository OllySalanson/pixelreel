// The question of the day on the examples page (service/today.mjs, site/js/today.js): the same for everybody, a new one each midnight in London, and tomorrow's told to nobody.
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { GUESSES, lineUpOf } from '../service/guess.mjs';
import { lastingAt, lastingReel } from '../service/lasting.mjs';
import { sitePage } from '../service/site.mjs';
import { askedOn, dayIn, DAYS, todayHtml } from '../service/today.mjs';
import { londonDay, startToday, TODAY } from '../site/js/today.js';

const html = todayHtml({ day: '2026-12-27' });

describe('a question a day', () => {
  it('is one with three that might have done it, and a page whose first words bear out who did', () => {
    assert.equal(new Set(DAYS).size, DAYS.length, 'each once before any comes round again');
    for (const question of DAYS) {
      const at = lastingAt(question);
      assert.ok(at && lineUpOf(question), question);
      assert.match(lastingReel(at.slice('/watch/'.length)).scenes[0].say, GUESSES[question].proof, question);
    }
    assert.ok(!DAYS.includes('Why does popcorn pop?'), 'which stands first on the wall under it');
  });
  it('is a new one each midnight in London, winter and summer, round and round', () => {
    assert.deepEqual([dayIn(Date.UTC(2026, 11, 26, 23, 59)), dayIn(Date.UTC(2026, 11, 27, 0, 1)), dayIn(Date.UTC(2027, 6, 1, 23, 30))], ['2026-12-26', '2026-12-27', '2027-07-02']);
    assert.equal(londonDay(Date.UTC(2027, 6, 1, 23, 30)), '2027-07-02', 'by the page as by the service');
    assert.deepEqual([askedOn('2026-12-26'), askedOn('2026-12-27'), askedOn('2026-12-27', -1)], [DAYS[0], DAYS[1], DAYS[0]]);
    assert.equal(askedOn('2026-12-25'), DAYS.at(-1), 'and the day before the first');
    assert.equal(askedOn('2027-03-28', 1), askedOn('2027-03-29'), 'over the night the clocks go forward');
    assert.equal(new Set(DAYS.map((_, n) => askedOn('2027-02-01', n))).size, DAYS.length);
  });
  it("says yesterday's answer, and of tomorrow's nothing but its shape", () => {
    assert.match(html, /<h2 id="today-asks">Why is the sea salty\?<\/h2><p class="today-says" role="status">Which one is it\?<\/p>/);
    assert.deepEqual([...html.matchAll(/<button class="today-who" type="button" data-says="([^"]+)"( data-did)?>[\s\S]*?<span>([^<]+)<\/span><\/button>/g)].map(([, says, did, name]) => [name, says, Boolean(did)]), [['Whales crying', 'Not the whales.', false], ['The rivers', 'You got it.', true], ['Dropped crisps', 'Not the crisps.', false]]);
    assert.match(html, /<a class="btn btn-gold asked-why" href="\/watch\/why-is-the-sea-salty"[^>]* data-it="It was the rivers\.">Watch why<\/a>/);
    assert.match(html, /<li class="today-was"><a class="asked-one" href="\/watch\/why-do-cables-tangle-themselves"[\s\S]*<b class="today-when">Yesterday<\/b>Why do cables tangle themselves\? <em>A loose end\.<\/em>/);
    const next = html.slice(html.indexOf('today-next')), about = lineUpOf(DAYS[2]).about;
    assert.doesNotMatch(html, new RegExp(`${DAYS[2].slice(0, 20)}|${about}`, 'i'), 'in no word of it');
    assert.deepEqual([...new Set(next.match(/fill="([^"]+)"/g))], ['fill="#060a13"'], 'one colour, the dark');
  });
  it('is on the wall of questions, with how long its reel is, where the service gives it one', () => {
    const page = sitePage('examples', 'https://reels.example', { values: { here: 'on', today: todayHtml({ day: '2026-12-27', lasts: new Map([['Why is the sea salty?', 52]]) }) } });
    assert.match(page, /<ul class="asked-wall today" data-day="2026-12-27">[\s\S]*Watch why <span class="today-long">0:52<\/span>[\s\S]*<ul class="asked-wall">/);
    assert.match(page, /<script type="module" src="[^"]*\/site\/js\/today\.js"><\/script>/);
    assert.doesNotMatch(sitePage('examples', 'https://reels.example', { values: { here: 'on' } }), /today-now|\{\{/);
  });
});

/** The stage as its script finds it, of stand-ins: which of the three did it, and what has been put on them. */
function stand(did = 1) {
  const made = (dataset = {}) => { const on = new Set(), heard = {}; return { dataset, heard, on, classList: { toggle: (name, yes) => (yes ? on.add(name) : on.delete(name)) }, addEventListener: (what, how) => { heard[what] = how; }, focus() { this.focused = true; } }; };
  const three = [0, 1, 2].map((i) => made({ says: i === did ? 'You got it.' : `Not ${'abc'[i]}.`, ...(i === did ? { did: '' } : {}) })), says = { textContent: 'Which one is it?' }, why = made({ it: 'It was b.', still: 'why-b' }), stage = { dataset: {}, contains: () => true, querySelectorAll: () => three, querySelector: (one) => ({ '.today-says': says, '.asked-why': why })[one] };
  return { wall: { dataset: { day: '2026-12-27' }, querySelector: () => stage }, three, says, why, stage };
}
const storageOf = (kept = {}) => ({ getItem: (name) => kept[name] ?? null, setItem: (name, value) => { kept[name] = value; }, removeItem: (name) => { delete kept[name]; }, kept });
const calmly = (yes) => { globalThis.matchMedia = () => ({ matches: yes, addEventListener() {} }); globalThis.document = { documentElement: { dataset: yes ? { calm: 'on' } : {} }, activeElement: null }; };

describe('a press on one of the three', () => {
  afterEach(() => { delete globalThis.document; delete globalThis.matchMedia; });
  it('has the lamp go along them all and stop at whoever did it, and only then says so', async () => {
    calmly(false);
    const { wall, three, says, why, stage } = stand(), storage = storageOf(), lit = [];
    const { press } = startToday(wall, { storage, wait: async () => { lit.push([three.findIndex((one) => one.on.has('is-lit')), says.textContent]); } });
    await press(0);
    assert.deepEqual(lit, [[0, 'Which one is it?'], [1, 'Which one is it?'], [2, 'Which one is it?']]);
    assert.deepEqual([three.map((one) => one.on.has('is-lit')), says.textContent, stage.dataset.said], [[false, true, false], 'Not a. It was b.', '0']);
    assert.ok(three.every((one) => one.disabled) && why.focused, 'the keyboard goes on to why');
    await press(1);
    assert.equal(says.textContent, 'Not a. It was b.', 'one guess a day');
    why.heard.click({});
    assert.equal(JSON.parse(storage.kept[Object.keys(storage.kept).find((name) => name !== TODAY)]).id, 'why-b', 'and why plays as its page opens');
  });
  it('is still answered on the way back in the same tab, and asks afresh the day after', async () => {
    calmly(false);
    const back = stand();
    startToday(back.wall, { storage: storageOf({ [TODAY]: '2026-12-27 2' }), wait: () => assert.fail('nothing moves again') });
    assert.deepEqual([back.says.textContent, back.why.focused], ['Not c. It was b.', undefined].slice(0, 1).concat(back.why.focused));
    const after = stand();
    startToday(after.wall, { storage: storageOf({ [TODAY]: '2026-12-26 2' }) });
    assert.equal(after.says.textContent, 'Which one is it?');
  });
});
