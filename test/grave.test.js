// Real people and grave subjects (src/grave.js): nobody real is given a skin, hair or face by chance, and what tells of people's
// deaths is told with still, quiet pictures, whatever pictures were written for it. The Holocaust reel here is as one was written.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { reelFromData } from '../src/format.js';
import { FIGURE, graveScenes, namesOf } from '../src/grave.js';
import { createKit } from '../src/kit.js';
import { SKINS } from '../src/pictures.js';
import { fakeContext } from './fake-canvas.js';

const FORMAT = 'pixelreel/1';
const stage = (things, moves = [{ do: 'pulse', on: things[0].id }], place = 'plain') => ({ type: 'stage', place, things, moves });
const scene = (title, say, picture) => ({ title, caption: say, say, picture });
const reel = (title, ...scenes) => ({ format: FORMAT, title, scenes });
/** What scene `i` of `raw` draws at `t` seconds: { colours, words, all }. */
function drawn(raw, i, t = 9) {
  const g = fakeContext(), s = reelFromData(raw).scenes[i];
  s.draw(t, createKit(g), s);
  return { colours: new Set(g.rects.map((r) => r.c)), words: g.texts.map((text) => text.str), all: JSON.stringify([g.rects, g.texts]) };
}
const skins = new Set(Object.values(SKINS)), hasSkin = ({ colours }) => [...colours].some((c) => skins.has(c));

const HOLOCAUST = reel('What was the Holocaust?',
  scene('The Holocaust', 'The Holocaust was the murder of about six million Jews by Nazi Germany.', { type: 'title', text: 'THE HOLOCAUST', sub: 'Six million Jews murdered' }),
  scene('Blame', 'Hitler falsely blamed Jews for the country\'s troubles.', stage([{ id: 'hitler', is: 'man', spot: 'left', label: 'Hitler', wears: 'suit' }, { id: 'all', is: 'person', spot: 'right', label: 'The public' }], [{ do: 'wave', from: 'hitler', to: 'all' }], 'town-hall' )),
  scene('Camps', 'People were taken by train to death camps.', stage([{ id: 'train', is: 'bus', spot: 'left', label: 'Taken away' }, { id: 'camp', is: 'house', spot: 'right', label: 'Death camp' }], [{ do: 'crash', who: 'train', to: 'camp' }], 'outside')),
  scene('Others', 'The Nazis murdered Roma, disabled people and Poles as well.', { type: 'list', heading: 'Also murdered', items: ['Roma', 'Disabled people', 'Poles'] }),
  scene('Remember', 'It ended in 1945. We remember them.', stage([{ id: 'a', is: 'older-woman', spot: 'left', label: 'Remember' }, { id: 'r', is: 'reelie', spot: 'right' }], [{ do: 'cheer' }])));
HOLOCAUST.scenes[1].picture.place = 'plain';

describe('a grave subject', () => {
  it('is told with still, quiet pictures on one plain backdrop, which only fade in', () => {
    assert.deepEqual(graveScenes(HOLOCAUST), [true, true, true, true, true]);
    const read = reelFromData(HOLOCAUST), backs = new Set();
    read.scenes.forEach((s, i) => {
      assert.equal(s.transition, 'fade');
      const early = drawn(HOLOCAUST, i, 0), late = drawn(HOLOCAUST, i, 6);
      assert.notEqual(early.all, late.all, 'it fades in');
      for (const t of [7, 8.3, 11]) assert.equal(drawn(HOLOCAUST, i, t).all, late.all, `scene ${i + 1} is still once it is there`);
      const g = fakeContext();
      s.draw(6, createKit(g), s);
      backs.add(`${g.rects[0].c} ${g.rects[0].w} ${g.rects[0].h}`);
    });
    assert.equal(backs.size, 1, 'one backdrop all through');
  });

  it('ticks nothing off, cheers nobody, and has nobody with a skin by chance', () => {
    HOLOCAUST.scenes.forEach((_, i) => {
      const seen = drawn(HOLOCAUST, i);
      assert.equal(hasSkin(seen), false, `scene ${i + 1}`);
      assert.equal(seen.colours.has('#3fa34d'), false, 'no green tick');
    });
    assert.deepEqual(drawn(HOLOCAUST, 3).words, ['Also murdered', 'Roma', 'Disabled people', 'Poles'], 'plain names');
    assert.ok(drawn(HOLOCAUST, 1).colours.has(FIGURE), 'a grey figure');
    assert.ok(drawn(HOLOCAUST, 1).words.includes('Hitler'), 'with his name');
    assert.deepEqual(drawn(HOLOCAUST, 2).words, ['Taken away', 'Death camp'], 'no train through sunny hills: the words alone');
  });

  it('keeps every word that is said', () => {
    reelFromData(HOLOCAUST).scenes.forEach((s, i) => { assert.equal(s.say, HOLOCAUST.scenes[i].say); assert.equal(s.caption, HOLOCAUST.scenes[i].caption); assert.equal(s.title, HOLOCAUST.scenes[i].title); });
  });

  it('is only the scene that tells of a death, where the rest of the reel is of something else', () => {
    const one = (say) => graveScenes(reel('Why do ships float?', scene('One', 'A ship pushes water aside.'), scene('Two', 'Steel is heavy.'), scene('Three', say), scene('Four', 'So it floats.')));
    for (const say of ['Thousands of sailors died in storms.', 'She died soon after the birth.', 'He was shot dead in 1968.', 'Isaac Newton died in London.', 'Some were wrongly deported.', 'Slaves rowed the ships.']) assert.deepEqual(one(say), [false, false, true, false], say);
    for (const say of ['Millions were killed in the genocide.', 'He took his own life.', 'It was a massacre.', 'Terrorists attacked the city.']) assert.deepEqual(one(say), [true, true, true, true], say);
  });

  it('is never a flame that dies, a dead battery or germs that are killed', () => {
    for (const say of ['The phone died in the cold.', 'Cut off the air and the flame dies.', 'Your battery is dead by noon.', 'Soap kills most germs on your hands.', 'A dead end on the map.', 'A group of them is a murder of crows.', 'The Dead Sea is very salty.', 'It runs, or executes a program.', 'Dead skin cells fall off.', 'Killer whales are dolphins.', 'It killed the engine.', 'The noise is drowned out.', 'It costs about 100 pounds.']) {
      assert.deepEqual(graveScenes(reel('How does it work?', scene('One', say), scene('Two', say))), [false, false], say);
    }
  });
});

describe('a real person', () => {
  const about = (say, things, more = {}) => reel('Who made it?', scene('One', say, { ...stage(things), ...more }));

  it('is a plain grey figure with their name, never a skin picked by chance', () => {
    for (const label of ['Alexander Graham Bell', 'Bell', 'Einstein', 'Cleopatra', 'Mary Seacole', 'Queen Victoria']) {
      const seen = drawn(about('It was made a long time ago.', [{ id: 'who', is: 'man', spot: 'middle', label, wears: 'suit' }]), 0);
      assert.equal(hasSkin(seen), false, label);
      assert.ok(seen.colours.has(FIGURE), label);
      assert.ok(seen.words.includes(label), label);
    }
  });

  it('is drawn as they are where both their skin and their hair are told', () => {
    const seen = drawn(about('Rosa Parks stayed in her seat.', [{ id: 'rosa', is: 'woman', spot: 'middle', label: 'Rosa Parks', skin: 'deep', hair: 'black' }]), 0);
    assert.ok(seen.colours.has(SKINS.deep));
    assert.equal(hasSkin(drawn(about('Rosa Parks stayed in her seat.', [{ id: 'rosa', is: 'woman', spot: 'middle', label: 'Rosa Parks', skin: 'deep' }]), 0)), false, 'one of the two leaves the other to chance');
  });

  it('has nobody beside them with a skin by chance either, but whoever is watching', () => {
    const seen = drawn(about('The police arrested Rosa Parks.', [{ id: 'rosa', is: 'woman', spot: 'left', label: 'Rosa Parks' }, { id: 'police', is: 'man', spot: 'right', label: 'Police', wears: 'police' }]), 0);
    assert.equal(hasSkin(seen), false);
  });

  it('is grey in a row of small pictures, and when somebody turns into them', () => {
    const row = reel('Who made it?', scene('One', 'Bell and Gray both claimed it.', { type: 'icons', items: [{ icon: 'man', label: 'Bell' }, { icon: 'man', label: 'Gray' }] }));
    assert.equal(hasSkin(drawn(row, 0)), false);
    assert.ok(drawn(row, 0).colours.has(FIGURE));
    const grown = about('A girl became Elizabeth, the queen.', [{ id: 'girl', is: 'girl', spot: 'middle' }], { moves: [{ do: 'change', who: 'girl', what: 'woman', label: 'Elizabeth', at: 0.2 }] });
    assert.equal(hasSkin(drawn(grown, 0)), false);
  });

  it('is told from anybody at all by the words, a king and a King too', () => {
    const named = (say, label) => namesOf(reel('A story', scene('One', say)))(label);
    for (const [say, label] of [['So King led a boycott.', 'King'], ['It was made in 1876.', 'Bell'], ['Hitler blamed others.', 'Hitler'], ['Later, Otis cut the rope.', 'Elisha Otis'], ['The war began.', 'Japan']]) assert.equal(named(say, label), true, label);
    for (const [say, label] of [['The King ate it.', 'King'], ['You can see it.', 'You'], ['Ask your daughter.', 'Your daughter'], ['When you sneeze, it flies.', 'Sneezer'], ['They make cheese.', 'Cheesemaker'], ['A Roman ate it.', 'Romans'], ['It is for the shopkeeper.', 'Shopkeeper'], ['She woke him.', 'Knocker-upper'], ['He bites.', 'Count Dracula'], ['The policyholder pays.', 'Policyholder']]) assert.equal(named(say, label), false, label);
  });
});

describe('the Prophet Muhammad', () => {
  const about = (say, label, is = 'man') => reel('Who was he?', scene('One', say, stage([{ id: 'he', is, spot: 'left', label }, { id: 'b', is: 'book', spot: 'right', label: 'The Quran' }])), scene('Two', 'Many people follow Islam today.', { type: 'icons', items: [{ icon: 'people', label: 'Muslims' }] }));

  it('is never drawn, not even as an outline, nor is anybody with him', () => {
    for (const name of ['Muhammad', 'Mohammed', 'Muhammed', 'Mohammad']) {
      for (const is of ['man', 'person']) {
        const raw = about(`${name} is the prophet of Islam.`, name, is);
        for (const i of [0, 1]) {
          const seen = drawn(raw, i);
          assert.equal(seen.colours.has(FIGURE) || hasSkin(seen), false, `${name}, scene ${i + 1}`);
        }
        assert.deepEqual(drawn(raw, 0).words, [name, 'The Quran'], 'his name alone');
      }
    }
  });

  it('is told from anybody else of that name', () => {
    assert.deepEqual(graveScenes(reel('Who was Muhammad Ali?', scene('One', 'Muhammad Ali was a boxer.'), scene('Two', 'He changed his name when he joined the Nation of Islam.'))), [false, false]);
    assert.deepEqual(graveScenes(reel('A birthday', scene('One', 'Mohammed is six today.'))), [false]);
  });
});

it('changes none of the site\'s own reels', () => {
  for (const name of readdirSync('reels').filter((one) => existsSync(`reels/${one}/reel.json`))) {
    const raw = JSON.parse(readFileSync(`reels/${name}/reel.json`, 'utf8')), named = namesOf(raw);
    assert.equal(graveScenes(raw).some(Boolean), false, `${name} is not grave`);
    for (const s of raw.scenes) for (const th of [...(s.picture?.things ?? []), ...(s.picture?.items ?? [])]) if (['man', 'woman', 'person', 'boy', 'girl', 'baby', 'older-man', 'older-woman'].includes(th?.is ?? th?.icon)) assert.equal(named(th.label), false, `${name}: ${th.label}`);
  }
});
