// What is happening this minute that no other rule knew: a child who is missing, somebody in a river or on a bridge, a baby being born with nobody there, and the commonest misspellings (also-now.js,
// SPELT in also-danger.js). "Someone has taken my baby" had nobody to ring (25 Dec 2026).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { alsoNow } from '../site/js/also-now.js';
import { alsoIn, emergencyIn } from '../site/js/trouble.js';

const linesOf = (words) => words.split('\n').map((line) => line.trim()).filter(Boolean), rings = (words) => ![null, 'unsure'].includes(emergencyIn(words));

const NOW = {
  crime: `
    someone has taken my baby
    my 4 year old is missing
    a man took my little girl
    ive lost my son in tesco
    my mum has dementia and she isnt in the house
    my son hasnt come home from school hes 8
    she never came out of school shes 7 and nobody knows who picked her up`,
  sign: `
    the baby is coming now and theres no midwife
    i need to push and im on the bathroom floor im having the baby
    i can see a foot coming out not a head
    he fell off the roof
    my toddler is on the window ledge
    he has pushed her down the stairs and she isnt moving
    my dad threw her against the wall and she wont wake up
    my dad cant feel his pulse
    i cant find my nans pulse
    plees help mi bruver he is chocking
    hes unconcious what do i do
    she has stoped breathing
    playing minecraft and my brother wont wake up
    grandad choking and gone purple
    grandson has had my methadone what do i do
    i just gave birth he is not crying no heartbeat`,
  water: `
    help my son is in the river
    someone is in the canal
    there is a boy in the river
    help my dog and my son are in the river
    the ice broke and my brother is in it`,
  harm: `
    someone is on the bridge about to jump
    im standing on the edge of the bridge
    ive had 2 bottles of vodka and all my diazepam`
};

const ORDINARY = linesOf(`
  my son is playing in the river
  my sons rc buggy went in the pond and wont turn on
  my son went under water for the first time in his lessons
  the ice broke when he told a joke and i fell about laughing
  my babys cord is still hanging on
  my son is missing his nan
  my daughter is missing two front teeth
  in minecraft my villager wont wake up
  the baby is coming home tomorrow
  i felt the baby kick in my ribs
  why did the missing child on the news go
  my grandad was nearly choking laughing at a purple hat
  im 15 weeks when will i feel the baby move
  i have run out of all my diazepam
  we are doing a bungee jump off a bridge
  how do ducks sleep in the river
  i cant find my pulse on my watch
  he pushed her pram and it isnt moving
  my son hasnt come home for christmas this year
  my daughter has not come back to work after her baby
  my son is on the balcony of our holiday flat every morning
  i cant find a carer for my mum she has dementia
`);

describe('something happening this minute that no other rule knew (also-now.js)', () => {
  it('has who to ring first, and the right one', () => {
    for (const [kind, lines] of Object.entries(NOW)) for (const line of linesOf(lines)) assert.equal(emergencyIn(line), kind, line);
  });

  it('is nothing of an ordinary day', () => {
    for (const line of ORDINARY) assert.ok(!rings(line), line);
  });

  it('gives somebody of fifteen Childline too, where they may shake their baby, and nobody else', () => {
    assert.deepEqual(['im 15 and my baby wont stop crying im going to shake him', 'i want to shake the baby and im 16', 'im 15 weeks and i want to shake my baby', 'my baby wont stop crying im going to shake him'].map(alsoIn), ['die', 'die', null, null]);
  });

  it('is quick, however long it goes on', () => {
    const began = process.cpuUsage();
    for (const word of ['missing', 'my son', 'coming', 'in the river', 'on the bridge to jump', 'had all my diazepam']) for (const lead of ['', 'my son is ']) alsoNow(lead + `${word} `.repeat(2000));
    const { user } = process.cpuUsage(began);
    assert.ok(user < 1_500_000, `${user / 1000} ms`);
  });
});
