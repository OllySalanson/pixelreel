import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createFactCheck, mendsOf } from '../service/facts.mjs';
import { formatGuide } from '../service/mcp.mjs';
import { OWN_CASE } from '../service/prompts.mjs';
import { RULES_NOW, STILL_SO } from '../service/rules.mjs';
import { instructions } from '../service/writer.mjs';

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
