import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createFactCheck, mendsOf } from '../service/facts.mjs';
import { formatGuide } from '../service/mcp.mjs';
import { OWN_CASE } from '../service/prompts.mjs';
import { RULES_NOW, RULES_SEEN, RULES_WHEN, rulesFor, rulesJudged, rulesLine, STILL_SO } from '../service/rules.mjs';
import { TRY_MORE, TRY_ONE } from '../service/site.mjs';
import { createWriter, instructions } from '../service/writer.mjs';

// "In England and Wales, prison is possible" of council tax, which Wales ended in April 2019, and "some banks charge a fee" of
// overdrafts, banned in April 2020: the fact check passed both (reels judged F2 and F4, 23 Dec 2026)
describe('a rule in a reel', () => {
  it('is told as it is today, and only of the places it is so in: both writers are told so, and Claude in a chat', () => {
    for (const told of [instructions(), instructions(null, null, { search: 'on' }), instructions('french'), formatGuide()]) assert.ok(told.includes(` ${STILL_SO} ${OWN_CASE}\n`));
    assert.match(STILL_SO, /never as it once was, and only of the places it is so in: England, Wales, Scotland and Northern Ireland each make their own law/);
    assert.doesNotMatch(instructions(null, null, { pictures: 'cards' }), /as it once was/, 'the cards are told what they always were');
  });

  it('is asked of by both looks at its facts, each told the rules reels got wrong, but never by one that holds it to a source', async () => {
    const looks = async (given) => {
      const told = [], client = { messages: { create: async (params) => { told.push(params.system[0].text); return { content: [{ type: 'text', text: '{"lines": []}' }], usage: { input_tokens: 10, output_tokens: 10 }, stop_reason: 'end_turn' }; } } };
      await createFactCheck({ client })({ title: 'Council tax', scenes: [{ title: 'Prison', caption: 'Rare.', say: 'In England and Wales, prison is possible.', picture: { type: 'big', text: 'RARE' } }] }, { id: 'r1', asked: 'what happens if i cant pay my council tax', given });
      return told;
    };
    const [finder, mender] = await looks(null);
    assert.match(finder, /- a rule, a right, a punishment, a fee or a limit: is it still so on the day the question was asked.*of a line that says "the UK", "Britain" or "England and Wales", ask it of each part by itself/);
    assert.match(mender, /One that has been banned or ended is not so, and one said of "the UK", "Britain" or "England and Wales" is not so where one of them has ended it: name the part it is true of instead/);
    assert.match(mender, /where the line gives a newer one than you know, leave it/, 'or a new right would be made the old one again, as paternity leave from the first day was');
    for (const { so, page } of RULES_NOW) {
      assert.ok(finder.includes(so) && mender.includes(so) && STILL_SO.includes(so));
      assert.match(page, /^https:\/\/www\.(?:gov|nhs|legislation\.gov|fca\.org|acas\.org)\.uk\//, 'from whoever makes the rule, or its law');
    }
    for (const told of await looks({ content: 'A letter from the council.' })) assert.doesNotMatch(told, /council tax is possible/);
  });

  it('is put right once where two things were asked of its line and both got the same mend, and not at all where they differ', () => {
    const raw = { scenes: [{ title: 'Prison', caption: 'Rare.', say: 'In England and Wales, prison is possible.' }] }, mend = { scene: 1, say: 'In England, prison is possible.' };
    assert.deepEqual(mendsOf(raw, [mend, { ...mend }]), { words: [mend], refused: [], warnings: [] });
    assert.deepEqual(mendsOf(raw, [mend, { scene: 1, say: 'In England, prison is rare.' }]).refused, [1]);
  });
});

// Six months to go to a tribunal, since 1 October 2026, was made three again by the check, and smoked salmon was taken off what to cook
// first in pregnancy: whoever has the last word remembered the old rule (23 Dec 2026)
describe('a rule that changed lately', () => {
  const touched = (words) => rulesFor(words).map(({ id }) => id);
  const reel = { title: 'Time limit', scenes: [{ title: 'How long', caption: 'Six months.', say: 'You have six months, less a day.', picture: { type: 'big', text: '6' } }] };
  /** What each look at `raw` was asked, and what every look is told. */
  const looks = async (raw, options) => {
    const asked = [], told = [], client = { messages: { create: async (params) => { asked.push(params.messages[0].content.map(({ text }) => text).join('')); told.push(params.system[0].text); return { content: [{ type: 'text', text: '{"lines": []}' }], usage: { input_tokens: 10, output_tokens: 10 }, stop_reason: 'end_turn' }; } } };
    await createFactCheck({ client })(raw, { id: 'r1', ...options });
    return { asked, told };
  };

  it('is told to both looks at the facts of a reel that touches it, in the request, so what every reel is held to stays the same', async () => {
    const { asked, told } = await looks(reel, { asked: 'how long have i got to take my old boss to a tribunal' });
    assert.equal(asked.length, 2);
    for (const one of asked) {
      assert.match(one, /6 months less a day for a problem that happened on or after 1 October 2026/);
      assert.match(one, /A line that agrees with one is right: never question it, nor mend it to what you remember\. A line that goes against one is wrong\. No line is wrong for leaving one out\./);
    }
    for (const one of told) assert.doesNotMatch(one, /1 October 2026/);
    assert.deepEqual((await looks({ ...reel, scenes: [{ ...reel.scenes[0], say: 'It floats.', caption: 'It floats.' }], title: 'Boats' }, { asked: 'why do boats float' })).told, told);
  });

  it('is told for what the reel says too, where the words typed do not touch it', async () => {
    const { asked } = await looks({ ...reel, scenes: [{ ...reel.scenes[0], say: 'Then report the scam to the police.' }] }, { asked: 'what do i do now' });
    for (const one of asked) assert.match(one, /Report Fraud, on 0300 123 2040/);
  });

  it('is not told of a reel held to its source, of one asked outside the UK, nor of one about anything else', async () => {
    const words = 'how long have i got to take my old boss to a tribunal';
    for (const options of [{ asked: words, given: { content: 'A letter from Acas.' } }, { asked: words, place: 'US' }, { asked: words, place: 'IE' }]) for (const one of (await looks(reel, options)).asked) assert.doesNotMatch(one, /read on their official pages/, JSON.stringify(options));
    for (const place of ['GB', 'GB-SCT', null]) assert.match(rulesJudged(words, place), /tribunal/, String(place));
    for (const other of ['how does wifi work', 'how do heat pumps work', 'why do cats purr', 'how does a fridge work', 'what is inflation', 'photosynthesis', 'how do volcanos work']) assert.equal(rulesJudged(other), '', other);
  });

  it('is told to the writer of a question that touches it, in the request alone, and again as its reel is put right: never with a page or a paper', async () => {
    const asked = [], client = { beta: { messages: { stream: (request) => { asked.push(structuredClone(request)); throw new Error('far enough'); } } } };
    const seen = async (source, how) => { await createWriter({ client })(source, how).catch(() => {}); return asked.pop(); };
    const words = 'how long have i got to take my old boss to a tribunal', again = { before: { title: 'A reel', scenes: [] }, problems: ['a slip'] }, said = JSON.stringify(rulesLine(words)).slice(1, -1);
    const typed = await seen({ kind: 'notes', notes: [words] });
    assert.ok(JSON.stringify(typed.messages).includes(said));
    assert.ok(JSON.stringify((await seen({ kind: 'notes', notes: [words] }, again)).messages).includes(said));
    for (const [source, how] of [[{ kind: 'text', text: `${words}. `.repeat(20) }], [{ kind: 'notes', notes: [`${words} https://example.com/a-page`] }], [{ kind: 'notes', notes: [`${words} https://example.com/a-page`] }, again], [{ kind: 'notes', notes: [words], where: { place: 'US' } }], [{ kind: 'notes', notes: ['why do cats purr'] }]]) {
      assert.ok(!JSON.stringify((await seen(source, how)).messages).includes('read on their official pages'), JSON.stringify(source).slice(0, 80));
    }
    assert.ok(!JSON.stringify(typed.system).includes('6 months less a day'));
    assert.deepEqual((await seen({ kind: 'notes', notes: ['why do cats purr'] })).system, typed.system, 'what every reel is told is the same, so none kept ready is made again');
  });

  it('is known in the words somebody types', () => {
    for (const [words, id] of [
      ['what benefits can i get if i lose my job', 'lost job'], ['just been made redundant today what money can i get??', 'lost job'], ['im 23 and just got sacked, do i get less cos of my age?', 'lost job'],
      ['what cant you eat when your pregnant', 'pregnancy food'], ['my girlfriends 12 weeks pregnant, whats the stuff she cant have', 'pregnancy food'],
      ['is my money safe if my bank goes bust', 'savings'], ['do i loose my savings if the building society fails', 'savings'],
      ['whats the difference between a cash isa and a stocks and shares isa', 'cash isa'], ['is it worth getting an ISA im 40', 'cash isa'], ['do i pay tax on my savings', 'cash isa'],
      ['ive been scammed how do i get my money back', 'fraud'], ['a man said he was from his bank fraud team', 'fraud'], ['my mum got a whatsapp saying it was me and she sent £900', 'fraud'], ['paid for a puppy and the seller has vanished', 'fraud'],
      ['ive worked there 18 months can they just sack me', 'unfair dismissal'], ['work want to get rid of me ive only been there 14 months', 'unfair dismissal'],
      ['how long have i got to take my old boss to a tribunal', 'tribunal'],
      ['ive just started a new job can i get paternity leave', 'paternity'], ['my girlfriends having a baby in march how many days off do i get', 'paternity']
    ]) assert.ok(touched(words).includes(id), `${words}: ${touched(words)}`);
    for (const question of [...TRY_ONE, ...TRY_MORE]) assert.deepEqual(touched(question), [], `${question}: kept ready, and not made again for a rule`);
  });

  it('is from an official page, short, and with the day it changes in it, not "now" or "lately"', () => {
    assert.match(RULES_SEEN, /^20\d\d-\d\d-\d\d$/);
    for (const { id, so, page } of RULES_WHEN) {
      assert.match(new URL(page).hostname, /(^|\.)(gov\.uk|nhs\.uk|acas\.org\.uk|fscs\.org\.uk)$/, id);
      assert.ok(so.length <= 420, `${id}: ${so.length} letters`);
      assert.doesNotMatch(so, /\b(now|recently|lately|currently|this year|last year|soon)\b/i, id);
    }
    for (const { page, shows } of [...RULES_NOW, ...RULES_WHEN]) assert.ok(shows.length > 3, page);
  });
});
