// The everyday "we" (service/everyday.mjs): people in general, whose reel is saved for others, and never the asker's own.
// One private question let through is the fault that matters, so most of those here are worded to look general.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { spotOf } from '../service/reach.mjs';
import { impersonal, shareable } from '../service/saved.mjs';

const lines = (text) => text.trim().split('\n').map((line) => line.trim());

const GENERAL = lines(`
  Why do we yawn?
  why do we yawn when other people yawn
  Why do we have leap years?
  When do we have leap years?
  How do our eyes work?
  How does our brain work?
  Why do we have seasons?
  Why do we sleep?
  Why do we need sleep?
  Why do we dream?
  Why do we forget our dreams?
  Why can't we remember being babies?
  Why can’t we tickle ourselves?
  Why cant we breathe underwater?
  Why don't we feel the Earth spinning?
  Why do we get goosebumps?
  Why do we get goosebumps when we're scared?
  Why do we blush when we are embarrassed?
  Why do we have eyebrows?
  Why do we have an appendix?
  Why do we have time zones?
  Why do we have fingerprints?
  Why do we shake hands?
  Why do we say bless you when someone sneezes?
  Why do we celebrate Halloween?
  Why do we carve pumpkins at Halloween?
  Why do we change the clocks?
  Why do we drive on the left?
  How do we see colour?
  How do we digest food?
  How do we know the Earth is round?
  How do we know how old the universe is?
  How do we know what dinosaurs looked like?
  How do we make glass?
  How do we measure earthquakes?
  How can we stop climate change?
  How did we evolve from apes?
  When did we first land on the Moon?
  Why did we stop going to the Moon?
  Are we alone in the universe?
  What are we made of?
  How many bones do we have?
  How much sleep do we need?
  How long can we survive without water?
  What happens when we sneeze?
  What happens to our bodies when we sleep?
  What would happen if we had no Moon?
  What do our kidneys do?
  Why do our ears pop on planes?
  Why do our fingers wrinkle in water?
  Why does our hair turn grey?
  Why is our blood red?
  How old is our solar system?
  How many planets are in our solar system?
  Why do onions make us cry?
  Why does the Moon follow us?
  Why does spinning make us dizzy?
  How do vaccines protect us?
  Why does music give us goosebumps?`);

const PRIVATE = lines(`
  Why did we argue?
  Why do we argue?
  Why do we keep arguing about money?
  Our boiler keeps stopping
  Should we move house?
  Why do we sleep in separate beds?
  Why do we sleep so badly?
  Why can't we sleep?
  Why don't we sleep?
  Why don't we sleep together?
  Why do we wake up at night?
  How do we fall asleep?
  Why do we cry every night?
  Why do we yawn all day at work?
  Why do we dream about the same person?
  Why do we sneeze in this house?
  Why do we get headaches?
  Why do we get headaches at home?
  Why do we feel sick?
  Why do we feel dizzy?
  Why are we always tired?
  Why are we so tired?
  Why do we have mice?
  Why do we have damp?
  Why do we have no money?
  Why do we have no hot water?
  Why do we have meetings?
  Why do we have different blood types?
  Why do we have different surnames?
  Why can't we have children?
  Why can't we agree?
  Why can't we fly with the baby?
  Can we fly?
  Why don't we fly?
  Why do we live apart?
  Why do we need a lawyer?
  Why do we need water in the cellar?
  Why do we need to talk?
  Why do we get older customers?
  Why do we celebrate Christmas apart?
  Why do we pay so much tax?
  Why do we change the clocks in the shop?
  Why did we stop kissing?
  Why did we stop talking?
  When did we start talking?
  When did we last kiss?
  Why did we lose the house?
  Why did we fall out?
  How did we meet?
  How do we make a will?
  How do we make friends?
  How do we make more money?
  How do we know he is lying?
  How do we know if it is cancer?
  How do we stop the dog barking?
  How do we measure our windows?
  How do we tell the children?
  How long can we go without water?
  How long can we live with Mum?
  How much sleep do we need with a newborn?
  How many rooms do we have?
  What are we going to do?
  What happens when we split up?
  What happens if we can't pay?
  What happens when we die without a will?
  What happens to our house when we die?
  What happens to our dog when we go to space camp?
  Are we alone?
  Are we related?
  Why does our hair fall out?
  Why do our eyes hurt?
  Why do our eyes itch at home?
  Why do our ears hurt?
  Why does our skin itch?
  Why is our blood pressure high?
  Why is our water brown?
  Why is our baby yellow?
  How does our heating work?
  How does our pension work?
  How do our bins get emptied?
  How old is our house?
  How old is our tree?
  How big is our garden?
  Why does the dog follow us?
  Why does the neighbour hate us?
  Why do the onions make us ill?
  Why do the children make us cry?
  Why does work make us ill?
  Why do the bees in the wall sting us?
  What does the letter tell us?
  Let's talk about divorce
  Is it us or the landlord?
  Who owns ours?
  Why do we yawn? Dad does it all day
  Why do we yawn and why does Sam not`);

const typed = (question) => ({ kind: 'notes', notes: [question] });

describe('the everyday "we"', () => {
  it('is people in general, and no reason to write a question\'s reel afresh', () => {
    assert.deepEqual(GENERAL.filter((question) => !shareable(typed(question))), []);
  });

  it('is never the asker\'s own people, home, work or life, however general it looks', () => {
    assert.ok(PRIVATE.length >= GENERAL.length);
    assert.deepEqual(PRIVATE.filter(impersonal), []);
  });

  it('is only ever the whole of a question: a word more, and it may be somebody\'s own', () => {
    const more = ['so much', 'at home', 'in our house', 'since the move', 'every night', 'lately', 'at work', 'and Sam', 'too', 'with my sister'];
    for (const question of GENERAL) for (const end of more) assert.equal(impersonal(`${question.replace(/\?$/, '')} ${end}?`), false, `${question} ${end}`);
    for (const question of GENERAL) assert.equal(impersonal(`Sam asked ${question}`), false, question);
  });

  it('still goes no further than its answer holds', () => {
    const reel = { title: 'The clocks', scenes: [{ title: 'One', caption: 'Light.', say: 'It moves an hour of light.' }] };
    const spot = (question) => spotOf({ said: 'world', question, reel, place: 'GB' }).place;
    assert.equal(spot('Why do we yawn?'), 'everywhere');
    assert.equal(spot('Why do we change the clocks?'), 'GB');
    assert.equal(spot('Why do we drive on the left?'), 'GB');
  });
});
