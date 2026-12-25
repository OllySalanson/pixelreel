import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createBank } from '../service/bank.mjs';
import { asPictured } from '../service/words-went.mjs';

const bank = createBank();
const stage = (things, moves = []) => ({ type: 'stage', place: 'plain', things, moves: [{ do: 'pulse', on: things[0].id, at: 1 }, ...moves] });
const nurse = { id: 'n', is: 'woman', spot: 'left' };
/** Whether a picture made in place of one of the nurse alone is given back, as `say` is put right to `now`. */
const back = (say, now, things, moves = [], was = [nurse]) => {
  const reel = (picture) => ({ format: 'pixelreel/1', title: 'It', drawings: {}, scenes: [{ title: 'So', caption: 'It is so.', say, picture }] }), before = reel(stage(was)), raw = reel(stage(things, moves));
  for (const one of [before, raw]) for (const name of ['syringe', 'butter']) if (bank.find(name)) one.drawings[name] = { rows: bank.find(name).rows };
  return JSON.stringify(asPictured(raw, before, [{ scene: 1, say: now }], bank).scenes[0].picture) === JSON.stringify(before.scenes[0].picture);
};

describe('a picture put right for words that are going', () => {
  const beside = (is, label) => [nurse, { id: 'it', is, spot: 'right', ...(label ? { label } : {}) }], comes = (cue) => [{ do: 'arrive', who: 'it', cue }];

  it('goes with them, by its name, its label, another word for it, or the words it comes on at', () => {
    const said = 'The nurse gives it to you with a tiny needle, and it is over in a second.';
    assert.ok(back(said, said.replace('a tiny needle', 'a nasal spray'), beside('syringe', 'Jab'), comes('a tiny needle')));
    assert.ok(back('Lie on the couch for a day.', 'Lie on the floor for a day.', beside('sofa')));
    assert.ok(back('Put a letter in the post.', 'Put an email in the post.', beside('letter')));
    assert.ok(back('It costs £60 to join.', 'It costs £80 to join.', beside('letter', 'Pay £60')));
    assert.ok(back('It lasts nine years.', 'It lasts eight years.', beside('letter', '9 years')), 'a figure for the word of it');
    assert.ok(back('Watch the TV at noon.', 'Watch the radio at noon.', beside('letter', 'TV')), 'a word of two letters');
    assert.ok(back('Το γράμμα είναι εδώ.', 'Το βιβλίο είναι εδώ.', beside('letter', 'γράμμα')), 'in any letters');
  });

  it('goes with them however they are said: several of a thing, what somebody wears, what a thing is like, either side of two', () => {
    for (const [say, now, is] of [['Viruses cause it.', 'Bacteria cause it.', 'Virus'], ['Mosquitoes carry it.', 'Fleas carry it.', 'Mosquito'], ['Peel the potatoes.', 'Peel the carrots.', 'Potato']]) assert.ok(back(say, now, beside('letter', is)), say);
    assert.ok(back('Pour boiling water on it.', 'Pour cold water on it.', [nurse], [{ do: 'rise', on: 'n', what: 'steam', cue: 'boiling water' }]), 'steam');
    assert.ok(back('Ask the nurse for it.', 'Ask the pharmacist for it.', [{ ...nurse, wears: 'nurse' }]), 'an outfit');
  });

  it('stays where what went says nothing of it', () => {
    const said = 'The nurse gives it to you with a tiny needle, and it is over in a second.';
    assert.ok(!back(said, said.replace('a second', 'two seconds'), beside('syringe', 'Jab'), comes('a tiny needle')));
    assert.ok(!back(said, said.replace('a tiny needle', 'a thin needle'), beside('syringe', 'Jab'), comes('a tiny needle')), 'a needle still');
    assert.ok(!back('There were 20 lifeboats.', 'There were only 16 lifeboats.', beside('letter', 'Lifeboats'), comes('20 lifeboats')), 'lifeboats still');
    assert.ok(!back('Ring the council on Monday.', 'Ring your council on Monday.', beside('letter', 'The council')), 'a word that names nothing');
    assert.ok(!back('Clean the tooth each night.', 'Clean your teeth each night.', beside('letter', 'Tooth')), 'one of a thing for several');
    assert.ok(!back('Take 1 tablet with food.', 'Take 2 tablets with food.', beside('letter', 'Day 1')), 'a figure that counts something else');
    assert.ok(!back('He won it for nine years.', 'He won it for eight years.', beside('letter', 'Belt')));
  });
});
