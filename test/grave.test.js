// Real people and grave subjects (src/grave.js): nobody real is given a skin, hair or face by chance, and what tells of people's
// deaths is told with still, quiet pictures, whatever pictures were written for it. The Holocaust reel here is as one was written.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { bustOf } from '../src/busts.js';
import { reelFromData } from '../src/format.js';
import { FIGURE, QUIET, calmPicture, graveScenes, moods, mourned, namesOf, nobodyIn, offBack, quietPicture, stillKept, tidySaid, yearsIn } from '../src/grave.js';
import { ICONS } from '../src/icons.js';
import { createKit } from '../src/kit.js';
import { EYED, FACED, outfitOn, personRows, THINGS } from '../src/library.js';
import { PALETTE } from '../src/palette.js';
import { SKINS } from '../src/pictures.js';
import { createBank, STAND_IN } from '../service/bank.mjs';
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

  it('has the words alone for a map or a wreath nobody has a picture of, never an empty white card', () => {
    const aberfan = { ...reel('What happened at Aberfan?', scene('Aberfan', 'In 1966 a coal tip slid onto a school at Aberfan, and 144 people were killed.', stage([{ id: 'map', is: 'map-of-wales', spot: 'left', label: 'South Wales' }, { id: 'c', is: 'person', spot: 'right', label: '144 people' }]))), drawings: { 'map-of-wales': STAND_IN } };
    const seen = drawn(aberfan, 0), drawnMap = drawn({ ...aberfan, drawings: { 'map-of-wales': { rows: ['.kkkk.', 'kggggk', '.kggk.', '..kk..'] } } }, 0);
    assert.deepEqual(graveScenes(aberfan), [true]);
    assert.deepEqual(seen.words, ['South Wales', '144 people']);
    const nothing = drawn({ ...aberfan, scenes: [{ ...aberfan.scenes[0], picture: { ...aberfan.scenes[0].picture, things: [{ ...aberfan.scenes[0].picture.things[0], is: 'bus' }, aberfan.scenes[0].picture.things[1]] } }] }, 0);
    assert.equal(seen.all, nothing.all, 'as a bus is: its words and no more');
    assert.notEqual(drawnMap.all, nothing.all, 'a map that is drawn is shown');
  });

  it('keeps every word that is said', () => {
    reelFromData(HOLOCAUST).scenes.forEach((s, i) => { assert.equal(s.say, HOLOCAUST.scenes[i].say); assert.equal(s.caption, HOLOCAUST.scenes[i].caption); assert.equal(s.title, HOLOCAUST.scenes[i].title); });
  });

  it('is only the scene that tells of a death, where the rest of the reel is of something else', () => {
    const one = (say) => moods(reel('Why do ships float?', scene('One', 'A ship pushes water aside.'), scene('Two', 'Steel is heavy.'), scene('Three', say), scene('Four', 'So it floats.')));
    for (const say of ['He was shot dead in 1968.', 'She died in 1997, in Paris.', 'He took his own life.', 'It was a massacre.', 'Terrorists attacked the city.', 'Slaves were packed below.']) assert.deepEqual(one(say), ['calm', 'calm', 'grave', 'calm'], say);
    for (const say of ['Thousands of sailors died in storms.', 'Isaac Newton died in 1727.', 'Some were wrongly deported.']) assert.deepEqual(one(say), [null, null, 'calm', null], `${say}: calm`);
    for (const say of ['Millions were killed in the genocide.', 'Many were sent to a concentration camp.']) assert.deepEqual(one(say), ['grave', 'grave', 'grave', 'grave'], say);
  });

  it('is somebody\'s name beside a candle, where a reel about something else tells of their death', () => {
    const life = reel('Alan Turing', scene('One', 'Alan Turing helped to shape the modern computer.', stage([{ id: 't', is: 'man', spot: 'left', label: 'Alan Turing' }, { id: 'c', is: 'computer', spot: 'right' }])),
      scene('Remember him', 'He was prosecuted for being gay, and died in 1954.', stage([{ id: 'f', is: 'flowers', spot: 'left' }, { id: 't', is: 'man', spot: 'right' }])));
    const seen = drawn(life, 1);
    assert.deepEqual(moods(life), ['calm', 'grave']);
    assert.deepEqual(seen.words, ['Alan Turing'], 'his name, though that scene had none');
    assert.ok(seen.colours.has(FIGURE) && [...seen.colours].some((c) => c === '#a9762f'), 'a grey figure and a candle');
  });

  it('is never a flame that dies, a dead battery or germs that are killed', () => {
    for (const say of ['The phone died in the cold.', 'Cut off the air and the flame dies.', 'Your battery is dead by noon.', 'Soap kills most germs on your hands.', 'A dead end on the map.', 'A group of them is a murder of crows.', 'The Dead Sea is very salty.', 'It runs, or executes a program.', 'Dead skin cells fall off.', 'Killer whales are dolphins.', 'It killed the engine.', 'The noise is drowned out.', 'It costs about 100 pounds.', 'He was 168 centimetres, as measured when he died.', 'You start losing baby teeth at about six.', 'Losing baby weight takes time.', 'She lost her baby hair in a month.']) {
      assert.deepEqual(graveScenes(reel('How does it work?', scene('One', say), scene('Two', say))), [false, false], say);
    }
    for (const say of ['She lost her baby.', 'Losing a baby is nobody\'s fault.', 'Losing your mum hurts.']) assert.deepEqual(graveScenes(reel('How does it work?', scene('One', say), scene('Two', say))), [true, true], say);
  });
});

describe('what its writer says of it', () => {
  const road = (tone) => moods({ ...reel('Why are there speed limits?', scene('One', 'Hundreds of people are killed on roads each year.'), scene('Two', 'At 40 more people die than at 30.')), ...(tone ? { tone } : {}) });

  it('makes a reel grave or calm that no word in it would', () => {
    const wave = (tone) => moods({ ...reel('The Stolen Generations', scene('One', 'Children were taken from their families.'), scene('Two', 'In 2008 the prime minister said sorry.')), ...(tone ? { tone } : {}) });
    assert.deepEqual(wave(), [null, null]);
    assert.deepEqual(wave('grave'), ['grave', 'grave']);
    assert.deepEqual(wave('calm'), ['calm', 'calm']);
  });

  it('keeps one from going dark for what it only mentions, but never an atrocity', () => {
    assert.deepEqual(road(), ['grave', 'grave']);
    assert.deepEqual(road('plain'), ['calm', 'calm']);
    assert.deepEqual(moods({ ...HOLOCAUST, tone: 'plain' }), HOLOCAUST.scenes.map(() => 'grave'));
  });

  it('is calm where it says so and nobody was killed: what to do when somebody dies, why we wear poppies', () => {
    const dad = (tone) => moods({ ...reel('When your dad dies', scene('One', 'If your dad dies at home, ring his GP.'), scene('Two', 'Then his death is registered.'), scene('Three', 'There is a Bereavement Service too.')), ...(tone ? { tone } : {}) });
    assert.deepEqual(dad(), ['grave', 'grave', 'grave']);
    assert.deepEqual(dad('calm'), ['calm', 'calm', 'calm']);
    const war = (...said) => moods({ ...reel('How did the First World War start?', ...said.map((say, i) => scene(`Scene ${i + 1}`, say))), tone: 'calm' });
    assert.deepEqual(war('It began in 1914.', 'A gunman shot Franz Ferdinand in Sarajevo.', 'Millions were killed.'), ['calm', 'calm', 'calm'], 'older history is calm throughout');
    assert.deepEqual(war('Soldiers crossed open ground.', 'More than a million were killed or wounded.', 'Somebody was hanged.'), ['calm', 'calm', 'calm'], 'with no year said');
    assert.deepEqual(war('It began in 1948.', 'In 1960 police shot dead 69 people.', 'It ended in 1994.'), ['calm', 'grave', 'calm']);
    assert.deepEqual(war('In 1955 a man was hanged.', 'In 1960 police shot dead 69 people.', 'It ended in 1994.'), ['grave', 'grave', 'grave'], 'mostly dark is dark throughout');
  });

  it('names nobody where it says how it is told and no more: "Aged" and "Silenced" are no names', () => {
    const flu = (more) => namesOf({ ...reel('Why was the 1918 flu so deadly?', scene('One', 'It killed people aged 28 in 1918.'), scene('Two', 'The news was silenced.')), ...more });
    assert.deepEqual(['Aged 28', 'Harold'].map(flu({})), [false, true]);
    assert.deepEqual(['Aged 28', 'Harold', 'Harold Gillies'].map(flu({ tone: 'calm' })), [false, false, true]);
  });

  it('names who is real, and so who is not', () => {
    const say = 'Sam Carter and Ada worked on it.', named = (real) => namesOf({ ...reel('Work', scene('One', say)), ...(real ? { real } : {}) });
    assert.deepEqual(['Sam Carter', 'Ada'].map(named()), [true, false]);
    assert.deepEqual(['Sam Carter', 'Ada'].map(named([])), [false, false]);
    assert.deepEqual(['Sam Carter', 'Ada', 'Young Ada'].map(named(['Ada'])), [false, true, true]);
    assert.equal(named(['Dr King'])('Dr Khan'), false);
  });

  it('is checked in a reel.json, and a slip in it is left out rather than sent back', () => {
    const film = { ...reel('A', scene('One', 'It is.', { type: 'title', text: 'A' })) };
    for (const [key, wrong] of [['tone', 'sad'], ['real', 'Ada'], ['real', [1]]]) assert.throws(() => reelFromData({ ...film, [key]: wrong }), new RegExp(key));
    assert.ok(reelFromData({ ...film, tone: 'calm', real: ['Ada'] }));
    assert.deepEqual(tidySaid({ ...film, tone: 'sad', real: ['Ada', 1, ''] }), { ...film, real: ['Ada'] });
    // an empty list is the writer's word that everybody in it is somebody's own: a colleague born in 1951 is no history
    const bob = { ...film, title: 'Happy retirement', scenes: [{ say: 'Bob Jenkins was born in Leeds in 1951.', caption: 'Bob Jenkins, 1951' }, { say: 'He once met Churchill.', caption: 'A story' }] };
    assert.deepEqual([undefined, ['Churchill'], []].map((real) => ['Bob Jenkins', 'Churchill'].map(namesOf({ ...bob, ...(real ? { real } : {}) }))), [[true, true], [true, true], [false, true]]);
    assert.deepEqual([tidySaid({ ...film, real: [] }), tidySaid({ ...film, real: [1, ''] })], [{ ...film, real: [] }, film], 'a list with nothing right in it is no word at all');
    assert.deepEqual(tidySaid({ ...film, tone: 'plain' }), film);
  });
});

it('names nobody beside a candle but whoever died', () => {
  const life = (say, ...labels) => { const raw = reel('Winston', scene('One', 'Winston Churchill led the country.', stage([{ id: 'w', is: 'man', spot: 'left', label: 'Winston' }])), scene('Two', say, stage((labels.length ? labels : ['']).map((label, i) => ({ id: `p${i}`, is: 'man', spot: ['left', 'right'][i], ...(label ? { label } : {}) }))))); return mourned(raw, raw.scenes[1]); };
  for (const say of ['He died in 1965.', 'He grew old, and died in 1965.', 'Winston died in 1965.', 'He went on, but was shot dead in 1968.', 'He took his own life.']) assert.equal(life(say), 'Winston', say);
  for (const say of ['His brother was killed in 1940.', 'He heard that his son had died.', 'He knew many people died in 1940.', 'Police shot dead sixty-nine people in 1960.',
    // he is alive, and stood grey beside a candle (25 Dec 2026)
    'He was 15 when Diana died in Paris.', 'He was 38 when John Lennon was shot.', 'He heard that Diana died.', 'He and Diana died.']) assert.equal(life(say), null, say);
  assert.equal(life('He died in 1965.', 'Winston', 'Clementine'), null, 'nobody can tell which');
});

it('shows a year large, and never part of a number to ring or of a sum', () => {
  const large = (say) => quietPicture({ title: 'Who to ring', caption: say, say, picture: null }).big;
  // "Ring Childline free on 0800 1111" was a large 1111 (25 Dec 2026)
  for (const say of ['Ring Childline free on 0800 1111.', 'Ring 0808 2000 247, day or night.', 'You can get \u00a31500 for it.']) assert.equal(large(say), 'Who to ring', say);
  for (const [say, year] of [['It happened in 1944.', '1944'], ['In 1987 193 people died.', '1987'], ['It went on from 1914-18.', '1914']]) assert.equal(large(say), year, say);
});

it('says a number as the stage says it, and which is which in a table', () => {
  const counted = (more) => quietPicture({ title: 'A', caption: 'A', say: 'A', picture: { type: 'stage', things: [{ id: 'a', is: 'person', label: 'Them' }], moves: [{ do: 'count', on: 'a', ...more }] } }).row[0].count;
  assert.deepEqual([counted({ to: 1987 }), counted({ to: 1250.5, before: '\u00a3' }), counted({ to: 12500 })], ['1987', '\u00a31,250.50', '12,500']);
  const lines = (columns, row) => quietPicture({ title: 'A', caption: 'A', say: 'A', picture: { type: 'table', ...(columns ? { columns } : {}), rows: [row] } }).lines;
  assert.deepEqual(lines(['Benefit', 'Before', 'After'], ['Pension', '\u00a3200', '\u00a3140']), ['Pension  -  Before: \u00a3200  -  After: \u00a3140']);
  assert.deepEqual([lines(['Who', 'When'], ['Ada', '1852']), lines(null, ['Ada', '1815', '1852'])], [['Ada  -  1852'], ['Ada  -  1815  -  1852']]);
});

describe('a number in a dark scene', () => {
  /** Who and what is shown, each with the number over it. */
  const shown = (say, things, moves = []) => quietPicture({ title: 'A', caption: 'How it was', say, picture: stage(things, moves) }).row?.map((one) => [one.count, one.label].filter(Boolean).join(' '));
  const JEWS = { id: 'j', is: 'woman', spot: 'far-left', label: 'Jews' }, LAND = { id: 'm', is: 'map', spot: 'middle', label: '1948' }, THEY = { id: 'p', is: 'woman', spot: 'right', label: 'Palestinians' };

  it('stands over the people it counts, and nobody is left out to make room for it', () => {
    assert.deepEqual(shown('About 700,000 Palestinians had fled.', [JEWS, LAND, THEY], [{ do: 'count', on: 'p', to: 700000 }]), ['Jews', '1948', '700,000 Palestinians']);
  });

  it('is there for each side, where each is counted, and marked as the words mark it', () => {
    const both = [{ do: 'count', on: 'j', to: 1200 }, { do: 'count', on: 'p', to: 70000, after: '+' }];
    assert.deepEqual(shown('It killed about 1,200, and then more than 70,000.', [JEWS, THEY], both), ['1,200 Jews', '70,000+ Palestinians']);
  });

  it('is as large for one side as for the other, however long it is', () => {
    const g = fakeContext(), s = reelFromData(reel('Gaza', scene('A', 'It killed about 1,200 people, and then many more than 70,000.', stage([{ ...JEWS, spot: 'left' }, THEY, { id: 'l', is: 'letter', spot: 'middle', label: 'War' }], [{ do: 'count', on: 'j', to: 1200 }, { do: 'count', on: 'p', to: 70000, before: 'over ', after: ' people' }])))).scenes[0];
    s.draw(9, createKit(g), s);
    const [few, many] = ['1,200', 'over 70,000 people'].map((words) => g.texts.find((text) => text.str === words));
    assert.ok(few && many);
    assert.equal(few.font, many.font);
  });

  it('is drawn above their head, everybody the same size', () => {
    const g = fakeContext(), s = reelFromData(reel('Gaza', scene('A', 'Many died in the war. It killed about 1,200 people.', stage([{ ...JEWS, spot: 'left' }, THEY], [{ do: 'count', on: 'p', to: 1200 }])))).scenes[0], px = createKit(g);
    s.draw(9, px, s);
    const [number] = g.texts.filter((text) => text.str === '1,200'), theirs = g.texts.find((text) => text.str === 'Palestinians'), grey = g.rects.filter((r) => r.c === FIGURE);
    assert.ok(number && theirs, g.texts.map((text) => text.str).join(', '));
    const side = (on) => grey.filter((r) => (r.x > px.W / 2) === on), top = (all) => Math.min(...all.map((r) => r.y));
    assert.ok(number.x > px.W / 2 && number.y < top(side(true)), 'over whoever stands on the right');
    assert.equal(top(side(true)), top(side(false)), 'both as tall');
  });

  it('shows a name once, and nobody without one beside those who have theirs', () => {
    const man = { ...JEWS, id: 'k', is: 'man', spot: 'left' };
    assert.deepEqual(shown('Two peoples lived there.', [JEWS, man, THEY]), ['Jews', 'Palestinians']);
    assert.deepEqual(shown('Many marched.', [{ ...JEWS, label: 'Marchers' }, { id: 'x', is: 'person', spot: 'middle' }, { id: 'y', is: 'person', spot: 'right' }]), ['Marchers']);
  });

  it('keeps a fourth name, before a thing that has none', () => {
    const four = [JEWS, LAND, THEY, { id: 'i', is: 'person', spot: 'far-right', label: 'Israel' }];
    assert.deepEqual(shown('They all had a part.', four), ['Jews', '1948', 'Palestinians', 'Israel']);
  });

  it('shows the children where only their school is named, both of two who died, and a person before their grave', () => {
    const children = { id: 'c', is: 'children', spot: 'right' }, school = { id: 's', is: 'school', spot: 'left', label: 'The school' }, pilot = { id: 'a', is: 'man', spot: 'left', label: 'Pilot' };
    assert.deepEqual(shown('144 people died there.', [school, children]).length, 2);
    assert.deepEqual(shown('Both pilots died.', [pilot, { ...pilot, id: 'b', spot: 'right' }]), ['Pilot', 'Pilot']);
    assert.deepEqual(shown('He was murdered.', [{ id: 'g', is: 'gravestone', spot: 'left', label: 'Emmett Till' }, { id: 'e', is: 'boy', spot: 'right', label: 'Emmett Till' }]).length, 2);
  });

  it('is left to the voice where what it counts is neither named nor drawn, and never runs into a name', () => {
    const bus = { id: 'b', is: 'bus', spot: 'left' }, tower = { ...bus, label: 'World Trade Center' }, count = [{ do: 'count', on: 'b', to: 2977 }];
    assert.deepEqual(shown('Many were taken away.', [bus, JEWS], count), ['Jews']);
    const g = fakeContext(), s = reelFromData(reel('The attack', scene('A', 'Nearly 3,000 people were killed.', stage([tower, { ...LAND, is: 'letter', spot: 'middle' }, THEY], count)))).scenes[0];
    s.draw(9, createKit(g), s);
    const number = g.texts.find((text) => text.str === '2977'), name = g.texts.filter((text) => /World|Trade|Center/.test(text.str));
    assert.ok(name.length > 1, 'its name is over more than one line');
    assert.ok(Math.min(...name.map((text) => text.y)) > number.y + 30, 'and under the number');
  });

  it('says a year once, and what happened under it', () => {
    const q = quietPicture({ title: '1967', caption: 'Israel occupied more land.', say: 'In 1967 there was a war.', picture: { type: 'none' } });
    assert.deepEqual([q.big, q.sub], ['1967', 'Israel occupied more land.']);
  });
});

describe('what to do, in a quiet reel (25 Dec 2026)', () => {
  const choice = { type: 'compare', heading: 'Somebody has collapsed', bad: { icon: 'cross', label: 'Leave them alone' }, good: { icon: 'phone', label: 'Call 999 now' } };
  const stage = { type: 'stage', things: [{ id: 'a', is: 'sofa', label: 'Leave them alone' }, { id: 'b', is: 'phone', label: 'Call 999 now' }], moves: [{ do: 'mark', on: 'a', with: 'cross' }, { do: 'mark', on: 'b', with: 'tick' }] };
  const quietly = (picture) => quietPicture({ title: 'What to do', caption: 'Quickly.', say: 'Do this quickly.', picture });

  it('says which is right, where it is about getting help', () => {
    // "Leave them alone" and "Call 999 now" stood side by side, both alike
    assert.equal(calmPicture(choice).calm, undefined);
    assert.equal(calmPicture(stage).moves.length, 2, 'its tick and its cross');
    assert.deepEqual([quietly(choice).big, quietly(choice).sub], ['Call 999 now', 'Somebody has collapsed']);
    assert.deepEqual(quietly(stage).row.map((one) => one.label), ['Call 999 now']);
    // and whatever else somebody is told to do: "Let them sleep it off" and "Stay with them" had lost their marks with the rest
    for (const [bad, good] of [['Let them sleep it off', 'Stay with them'], ['Delete the messages', 'Save the messages'], ['Keep quiet', 'Ring 0808 2000 247'], ['Wait', 'Start CPR'], ['Use their bank card', 'Tell the bank']]) {
      const pair = { type: 'compare', bad: { icon: 'cross', label: bad }, good: { icon: 'phone', label: good } };
      assert.equal(calmPicture(pair).calm, undefined, good);
      assert.equal(quietly(pair).big, good);
    }
    const five = ['Sofa', 'Door', 'Kettle', 'Lamp', 'Call 999'].map((label, i) => ({ id: `t${i}`, is: 'house', label }));
    assert.ok(quietly({ type: 'stage', things: five, moves: [] }).row.some((one) => one.label === 'Call 999'), 'the number to ring is never the one left out');
    const pills = { type: 'stage', things: [{ id: 'a', is: 'kettle', label: 'No aspirin' }, { id: 'b', is: 'phone', label: 'Call 999' }], moves: [{ do: 'mark', on: 'a', with: 'cross' }] };
    assert.deepEqual(quietly(pills).row.map((one) => one.label), ['No aspirin', 'Call 999']);
    const popes = { type: 'compare', bad: { icon: 'crown', label: 'The Pope' }, good: { icon: 'crown', label: 'Henry' } };
    assert.equal(calmPicture(popes).calm, true, 'and judges nothing else');
  });

  it('puts no candle for the dead under a number to ring', () => {
    assert.equal(quietly({ type: 'title', text: 'Ring 116 123' }).candle, false);
    for (const text of ['Call or text 988', 'Dial 9-1-1', 'Childline 08001111', 'Text SHOUT to 85258', 'Call 000 now', 'Samaritans are there']) assert.equal(quietly({ type: 'title', text }).candle, false, text);
    assert.equal(quietly({ type: 'title', text: 'Cruse', sub: '0808 808 1677' }).candle, false);
    for (const text of ['Anne Frank', '111 miners', 'Nobody could get out']) assert.equal(quietly({ type: 'title', text }).candle, true, text);
  });

  it('keeps the numbers of its steps', () => {
    assert.deepEqual(quietly({ type: 'list', numbered: true, items: ['Ring the GP', '2. Get the certificate'] }).lines, ['1. Ring the GP', '2. Get the certificate']);
    assert.deepEqual(quietly({ type: 'list', items: ['Ring the GP'] }).lines, ['Ring the GP']);
  });
});

describe('a quiet reel that keeps what it says (25 Dec 2026)', () => {
  const pair = (heading, bad, good) => ({ type: 'compare', heading, bad: { icon: 'cross', label: bad }, good: { icon: 'phone', label: good } });
  const told = (picture, say = 'One.') => quietPicture({ title: 'Now', caption: 'Now.', say, picture });

  it('never puts the right answer under a heading that asks for the wrong one, and keeps one that says when', () => {
    // "Stay with them" stood over "What not to do" about a friend who might kill themselves
    for (const heading of ['What not to do', 'The usual mistake', 'Never do this', 'Was man nicht tun soll', 'À ne pas faire']) assert.deepEqual([told(pair(heading, 'Leave them alone', 'Stay with them')).big, told(pair(heading, 'Leave them alone', 'Stay with them')).sub], ['Stay with them', undefined], heading);
    for (const heading of ['If they are not breathing', 'Somebody has collapsed', 'In the first hour']) assert.equal(told(pair(heading, 'Wait and see', 'Start CPR')).sub, heading);
  });

  it('shows both where it is somebody\'s own to choose, with neither of them wrong', () => {
    const choice = pair('It is up to you', 'Wait a while', 'Tell the police now');
    assert.deepEqual(told(choice).row.map((one) => one.label), ['Wait a while', 'Tell the police now']);
    assert.equal(calmPicture(choice).calm, true);
  });

  it('says which dose is right, and which paper to send, but nothing of a king, a people or whoever has a name', () => {
    for (const [bad, good] of [['10 tablets', '8 tablets'], ['A photocopy', 'The original'], ['Kitchen spoon', 'The syringe'], ['Fingers in the mouth', 'Five back blows'], ['Shake the baby', 'Five chest thrusts']]) assert.equal(calmPicture(pair('', bad, good)).calm, undefined, bad);
    for (const [bad, good] of [['The Pope', 'Henry'], ['The king', 'The people'], ['A slave', 'A free man'], ['60 lives', '9 lives'], ['The French', 'The English']]) assert.equal(calmPicture(pair('', bad, good)).calm, true, bad);
  });

  it('keeps a smile that is one of two answers, and no other', () => {
    const faces = { type: 'stage', things: [{ id: 'a', is: 'sad-face', label: 'Bottle it up' }, { id: 'b', is: 'happy-face', label: 'Say it out loud' }], moves: [{ do: 'mark', on: 'a', with: 'cross' }, { do: 'mark', on: 'b', with: 'tick' }] };
    assert.deepEqual(calmPicture(faces), faces);
    assert.deepEqual(calmPicture({ type: 'stage', things: [{ id: 'a', is: 'person', label: 'You' }, { id: 'b', is: 'happy-face', label: 'Smile' }], moves: [] }).things.map((th) => th.id), ['a']);
  });

  it('is dark for somebody\'s own who was killed, whatever its writer says, and for the many who died however they are counted', () => {
    const one = (title, says, more = {}) => moods({ title, scenes: says.map((say) => ({ title: 'Now', caption: 'Now.', say, picture: { type: 'stage', things: [{ id: 'a', is: 'person' }], moves: [] } })), ...more });
    assert.equal(one('What happens now', ['Your son was killed by a drunk driver.', 'The police will ring you.'], { tone: 'calm' })[0], 'grave');
    assert.equal(one('Henry VIII', ['He had two of his wives beheaded in 1536.', 'He built ships.'], { tone: 'calm' })[0], 'calm');
    for (const say of ['About 50% of those who catch it die.', '97 fans, many of them teenagers, died.']) assert.equal(one('What it was', [say, 'More than 400 people died.'])[0], 'grave', say);
  });

  it('is no tragedy where it is a tale, a game or a joke', () => {
    const one = (title, ...says) => moods({ title, scenes: says.map((say) => ({ title: 'Now', caption: 'Now.', say, picture: { type: 'stage', things: [{ id: 'a', is: 'person' }], moves: [] } })) });
    assert.deepEqual(one('Snow White', 'The dwarfs think she is dead.', 'The prince wakes her.'), [null, null]);
    assert.deepEqual(one('How to beat Bowser', 'Hit him three times and he is dead.', 'Then grab the key.'), [null, null]);
    assert.notDeepEqual(one('My grandad', 'He is dead.', 'I miss him.'), [null, null]);
  });

  it('draws nobody\'s face for them because a year stands by their name', () => {
    const named = namesOf({ title: 'Rosa Parks', scenes: [{ title: 'The bus', caption: 'She sat down.', say: 'In 1955 Rosa Parks sat down on a bus.', picture: { type: 'stage', things: [{ id: 'a', is: 'woman', label: 'Rosa Parks, 1955' }] } }] });
    for (const label of ['Rosa Parks, 1955', 'Rosa Parks (1955)', 'Rosa Parks 1913-2005', 'Rosa Parks']) assert.equal(named(label), true, label);
  });
});

describe('who a reel is told quietly for, and what is no tragedy (25 Dec 2026)', () => {
  const mood = (say, more) => moods({ title: 'How it works', scenes: [{ title: 'First', caption: 'First.', say: 'Here is how it goes.' }, { title: 'Next', caption: 'Next.', say }], ...more })[1];

  it('is calm with somebody whose trouble it is: no tick, no confetti, no Reelie', () => {
    for (const say of ['When someone dies, tell the council.', 'You register the death within five days.', 'We lost the baby at ten weeks.', 'You may be thinking of ending your life.', 'I took an overdose.', 'My partner hits me.', 'Domestic abuse is never your fault.', 'Our cat was put down.']) assert.equal(mood(say), 'calm', say);
    for (const say of ['Your mum is dead.', 'My nan is dying.', 'He was found dead at home.']) assert.ok(mood(say), say);
  });

  it('is as any other where the words only sound so', () => {
    for (const say of ['This mistake could cost you hundreds.', 'A leaking roof can cost thousands.', 'Universal Credit is claimed by millions of people.', 'Your 12-volt battery is dead.', 'Your code will be executed line by line.', 'The video was shot on a phone.', 'Farmers grow oilseed rape.', 'A fair die lands on six.',
      'We lost the baby monitor.', 'Think twice before ending your life insurance.', 'Your sister is dying her hair pink.']) assert.equal(mood(say), null, say);
    for (const say of ['For a new puppy, put down some newspaper.', 'My dad beats me at chess.', 'If somebody dies in the game, start again.', 'My mum is dying to know who won.', 'My Toyota died on the way.', 'You claimed thousands in tax.', 'We end it all with cake.', 'The first scenes of the film were shot in Leeds.']) assert.equal(mood(say), null, say);
    // and never so widely that somebody's death is told with a tick and confetti
    for (const say of ['My Nanna died last week.', 'Your Mummy died on Tuesday.', 'All four people in the car died.', 'Prisoners in the cells died of fever.', 'Passengers in the first two cars died.', 'He will be executed at dawn.', 'The plan failed and they were executed.', 'Covid claimed millions.', 'The flu claimed 50 million.', 'The Somme claimed a million men.', 'The student in the video was shot by police.',
      '72 of those inside the tower died.', "He's dead.", 'The scan found no heartbeat.', 'He hits me when he is angry.', 'If your husband dies, ring the bank.', 'You are thinking about killing yourself.', 'Self-harm is a way some people cope.', 'Our dog had to be put down.']) assert.ok(mood(say), say);
    for (const say of ['The flood cost 300 lives.', 'About 1500 people died that night.', 'He was shot on his doorstep.']) assert.ok(mood(say), say);
  });

  it('does not take the German or the Dutch for "the" for a death', () => {
    assert.equal(mood('Um 10 Uhr kommt die Post.', { language: 'german' }), null);
    assert.equal(mood('Voor 15 euro krijg je die kaart.', { language: 'dutch' }), null);
    assert.ok(mood('In Germany 180 people died.'));
    assert.ok(mood('Anne van der Berg saw that 60 people die there each year.'), 'and one small word of it is a name');
  });
});

describe('older history', () => {
  const HENRY = reel('Why Henry VIII had six wives',
    scene('A son', 'Henry kept marrying to get a son.', stage([{ id: 'h', is: 'man', spot: 'left', label: 'Henry' }, { id: 'a', is: 'woman', spot: 'right', label: 'Catherine' }], [{ do: 'cheer', who: 'h' }], 'outside')),
    scene('Anne Boleyn', 'Henry had her beheaded.', stage([{ id: 'a', is: 'woman', spot: 'left', label: 'Anne Boleyn' }, { id: 'r', is: 'reelie', spot: 'right' }], [{ do: 'mark', on: 'a', with: 'cross' }, { do: 'say', who: 'r', text: 'Oh no' }, { do: 'leave', who: 'a' }], 'outside')),
    scene('Jane Seymour', 'Sadly, she died soon after the birth.', { type: 'list', heading: 'His wives', items: ['Catherine', 'Anne', 'Jane'] }),
    scene('Which way', 'He broke away from Rome.', { type: 'compare', bad: { icon: 'clock', label: 'The Pope' }, good: { icon: 'person', label: 'Henry' } }));

  it('is calm: its own scenery and drawings, with nobody real given a look', () => {
    assert.deepEqual(moods(HENRY), ['calm', 'calm', 'calm', 'calm']);
    const seen = drawn(HENRY, 0);
    assert.ok(seen.colours.size > 8, 'the place is there');
    assert.ok(seen.colours.has(FIGURE));
    assert.equal(hasSkin(seen), false);
  });

  it('has nothing ticked, crossed, cheered, joked about or bursting, but a volcano that erupts', () => {
    const shown = (raw, i) => calmPicture(raw.scenes[i].picture);
    assert.deepEqual(shown(HENRY, 0).moves, []);
    assert.deepEqual(shown(HENRY, 1).moves.map((m) => m.do), ['leave']);
    assert.deepEqual(shown(HENRY, 1).things.map((th) => th.is), ['woman']);
    for (const i of [2, 3]) for (const colour of ['#3fa34d', '#d63a3a']) assert.equal(drawn(HENRY, i).colours.has(colour), false, `scene ${i + 1}`);
    // police turning fire hoses on marchers: nobody has a watering can tipped over them; a plant still has
    const poured = (is) => calmPicture(stage([{ id: 'a', is: 'man', spot: 'left' }, { id: 'b', is, spot: 'right' }], [{ do: 'pour', from: 'a', to: 'b' }])).moves.length;
    assert.deepEqual([poured('woman'), poured('person'), poured('plant')], [0, 0, 1]);
    const bursts = (is) => calmPicture(stage([{ id: 'v', is, spot: 'middle' }], [{ do: 'burst', on: 'v' }])).moves.length;
    assert.deepEqual([bursts('volcano'), bursts('house')], [1, 0]);
    // what to do when somebody dies has the phone in it, and no smiling face; and a dog being put to sleep never said "zzz"
    const kept = calmPicture(stage([{ id: 'f', is: 'happy-face', spot: 'left' }, { id: 'p', is: 'phone', spot: 'right' }], [{ do: 'pulse', on: 'f' }, { do: 'pulse', on: 'p' }]));
    assert.deepEqual([kept.things.map((th) => th.is), kept.moves.map((m) => m.on)], [['phone'], ['p']]);
    const says = (text) => calmPicture(stage([{ id: 'd', is: 'dog', spot: 'middle' }], [{ do: 'say', who: 'd', text }])).moves.length;
    assert.deepEqual(['zzz', 'Zzzz...', 'Ha ha!', 'ho ho ho', 'He is here', 'Hello', 'What else helps?'].map(says), [0, 0, 0, 0, 1, 1, 1]);
  });

  it('goes quiet for the dead of our own time, and says how many', () => {
    const raw = reel('Why Mandela was in prison', scene('Unfair', 'Nelson Mandela fought apartheid.'), scene('Protest crushed', 'In 1960 police shot dead sixty-nine of them.', stage([{ id: 'a', is: 'people', spot: 'left', label: 'Protesters' }, { id: 'b', is: 'man', spot: 'right', label: 'Police' }], [{ do: 'count', on: 'a', to: 69 }])), scene('Free', 'He was let out in 1990.'));
    assert.deepEqual(moods(raw), ['calm', 'grave', 'calm']);
    assert.deepEqual(drawn(raw, 1).words, ['69', 'Protesters', 'Police']);
  });

  it('is told by when it was, and by the names of what is taught in school', () => {
    const told = (title, ...says) => new Set(moods(reel(title, ...says.map((say, i) => scene(`Part ${i + 1}`, say)))));
    for (const [title, ...says] of [
      ['What was the Black Death?', 'The Black Death was a plague that killed a huge part of Europe.', 'Plague still turns up today.'],
      ['Why so many died on the Titanic', 'There weren\'t enough lifeboats.', 'One night in 1912 it struck an iceberg.', 'It was found in 1985.'],
      ['Why Mandela was in prison', 'Nelson Mandela went to prison for fighting apartheid.', 'He was let out in 1990.'],
      ['Why was Guy Fawkes caught?', 'In 1605 he hid under Parliament.', 'He was tortured, and died in 1606.', 'The others were executed.'],
      ['Who built the pyramids?', 'Paid workers did, not slaves.', 'Many workers died young, and were buried beside the pyramids of Egypt.'],
      ['What was the Blitz like?', 'German planes bombed British cities in the Blitz.', 'People slept in Underground stations.']
    ]) assert.deepEqual([...told(title, ...says)], ['calm'], title);
    for (const [title, ...says] of [
      ['What happened at Aberfan?', 'In 1966 a coal tip slid onto a school, and 116 children died.', 'It was found to be the Coal Board\'s fault.'],
      ['What was the slave trade?', 'Ships took millions of enslaved Africans across the Atlantic from the 1500s.', 'Britain ended it in 1807.'],
      ['What was the Irish famine?', 'From 1845 the potatoes rotted, and a million people died.', 'A million more left.'],
      ['How many died at the Somme?', 'The battle was in the First World War, in 1916.', 'More than a million men were killed or hurt.', 'About 19,000 British soldiers died on the first day.'],
      ['Who shot JFK', 'Lee Harvey Oswald shot President John F. Kennedy.', 'In 1964, an inquiry decided he had acted alone.'],
      ['Who was Stephen Lawrence?', 'Stephen Lawrence was a teenager stabbed by racists in London in 1993.', 'It changed the law.'],
      ['How did Princess Diana die?', 'She was killed in a car crash in Paris in 1997.', 'Her driver was drunk.']
    ]) assert.deepEqual([...told(title, ...says)], ['grave'], title);
  });
});

describe('a real person', () => {
  const about = (say, things, more = {}) => reel('Who made it?', scene('One', say, { ...stage(things), ...more }));

  it('is a plain grey figure with their name, never a skin picked by chance', () => {
    for (const label of ['Alexander Graham Bell', 'Bell', 'Einstein', 'Cleopatra', 'Mary Seacole', 'Queen Victoria']) {
      const seen = drawn(about('It was made in 1876.', [{ id: 'who', is: 'man', spot: 'middle', label, wears: 'suit' }]), 0);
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

  it('leaves whoever is beside them dressed as they are told to be, with eyes, and a plain head of no skin', () => {
    // a film about the Romans that named one emperor had seven scenes of blank grey people, its soldiers and villagers too (26 Dec 2026)
    const things = [{ id: 'who', is: 'man', spot: 'left', label: 'Constantine', wears: 'roman-soldier' }, { id: 'men', is: 'man', spot: 'right', label: 'Soldiers', wears: 'roman-soldier' }];
    const told = (more) => ({ ...about('Constantine took his soldiers abroad.', things), real: ['Constantine'], ...more }), alone = drawn({ ...about('Constantine went abroad.', [things[0]]), real: ['Constantine'] }, 0);
    const both = drawn(told({}), 0), { C, A, Z } = outfitOn('person', 'roman-soldier'), clothes = [C, A, Z];
    assert.ok(clothes.every((c) => both.colours.has(c)), 'the soldiers are soldiers');
    assert.ok(clothes.every((c) => !alone.colours.has(c)) && alone.colours.has(FIGURE), 'and he, whom nobody can draw, is a plain grey figure still');
    assert.ok(both.colours.has(FIGURE));
    assert.equal(hasSkin(both), false);
    // what is told calmly, of a war or of somebody who has died, is as it was: everybody in it is a plain grey figure
    assert.ok(clothes.every((c) => !drawn(told({ tone: 'calm' }), 0).colours.has(c)));
    // whoever comes to attack has that plain head whoever else is there, as a skin by chance made all the invaders of one film black; and nobody beside them has
    for (const label of ['Invaders', 'Raiders', 'The enemy', 'Goth warrior', 'Vandal soldier']) {
      const came = (more) => drawn(about('They came by sea.', [{ id: 'a', is: 'man', spot: 'left', label, wears: 'roman-soldier' }, ...more]), 0);
      assert.equal(hasSkin(came([])), false, label);
      assert.ok(clothes.every((c) => came([]).colours.has(c)), label);
      assert.ok(hasSkin(came([{ id: 'b', is: 'woman', spot: 'right', label: 'Farmer' }])), 'and the farmer is somebody');
    }
    // and a helmet or a hood shows that plain head, never a hole (29 Dec 2026)
    for (const wears of ['roman-soldier', 'hijab', 'spacesuit', 'firefighter']) for (const bare of [EYED, FACED]) {
      const rows = personRows('person', wears, bare), eyes = rows.findIndex((row) => /Fk+Fk+F/.test(row));
      assert.ok(eyes >= 0 && rows.slice(eyes, 9).some((row) => row.includes('R')) === (bare === FACED), `${wears}: ${rows.slice(0, 9).join(' ')}`);
    }
    // but one line of many dead makes its own scene quiet, and undresses nobody
    const once = { ...reel('The emu war', scene('One', 'In 1932, the major took on the birds.', stage(things)), scene('Two', 'He said 2,500 more died, which is likely too high.', stage(things)), scene('Three', 'Long fences kept them out.', stage(things))), real: ['Constantine'] };
    assert.deepEqual(moods(once), [null, 'calm', null]);
    for (const i of [0, 1, 2]) assert.ok(clothes.every((c) => drawn(once, i).colours.has(c)), `scene ${i + 1}`);
    // and somebody beside them who becomes somebody else is dressed as that, but as the real person they are a plain grey figure
    const turns = (label) => drawn({ ...about('The boy became a soldier for Constantine.', [things[0], { id: 'boy', is: 'man', spot: 'right', label: 'Farmer', wears: 'farmer' }], { moves: [{ do: 'change', who: 'boy', what: 'man', wears: 'roman-soldier', label, at: 0.2 }] }), real: ['Constantine', 'Elagabalus'] }, 0);
    assert.ok(clothes.every((c) => turns('Soldier').colours.has(c)));
    assert.ok(clothes.every((c) => !turns('Elagabalus').colours.has(c)));
    assert.equal(hasSkin(turns('Soldier')) || hasSkin(turns('Elagabalus')), false);
  });

  it('has nobody\'s face where they may be somebody real, and nobody can say (26 Dec 2026)', () => {
    // Goths, Huns and painters are anybody, but Alaric the Goth, Attila the Hun and William Painter are not
    for (const [say, label] of [['In 410 Alaric the Goth led his army into Rome.', 'Alaric'], ['In 410 Alaric the Goth led his army into Rome.', 'Alaric the Goth'], ['Attila the Hun ruled from 434.', 'Attila'], ['In 52 BC Vercingetorix the Gaul fought back.', 'Vercingetorix'], ['It was painted in 1850.', 'William Painter']]) {
      const { colours } = drawn(about(say, [{ id: 'a', is: 'man', spot: 'left', label, wears: 'roman-soldier' }]), 0), { C } = outfitOn('person', 'roman-soldier');
      assert.ok(colours.has(FIGURE) && !colours.has(C), label);
    }
    // somebody's children and men are dressed, over the plain head of anybody beside them
    for (const [label, more] of [["Henry VIII's children", {}], ["Kennedy's children", { real: ['John Kennedy'] }], ["Shackleton's men", { real: ['Ernest Shackleton'] }], ['Painter', {}]]) {
      const { colours } = drawn({ ...about('In 1915 they all lived.', [{ id: 'a', is: 'man', spot: 'left', label, wears: 'roman-soldier' }]), ...more }, 0), { C } = outfitOn('man', 'roman-soldier');
      assert.ok(colours.has(C) && !hasSkin({ colours }), label);
      // and whoever is with them, known by what he is alone, is the one they are of: the King with Henry VIII's children
      assert.equal(hasSkin(drawn({ ...about('In 1915 they all lived.', [{ id: 'a', is: 'girl', spot: 'left', label }, { id: 'b', is: 'man', spot: 'right', label: 'The King', wears: 'royal-robe' }]), ...more }, 0)), false, `the King with ${label}`);
    }
    // one of a people who came to attack, known by its name alone, and nobody of today who likes black, or who writes on a bus stop (29 Dec 2026)
    const alone = (say, label) => hasSkin(drawn(about(say, [{ id: 'a', is: 'woman', spot: 'left', label }]), 0));
    for (const [say, label] of [['In 410 they reached the city.', 'Goth'], ['In 455 the Vandals came.', 'Vandal'], ['The Huns rode west.', 'A Hun'], ['Rome paid them to go.', 'Young Goth'], ['They took it in three days.', 'Visigoth'], ['They came to Rome.', 'Goth bandit']]) assert.equal(alone(say, label), false, `${say} ${label}`);
    for (const [say, label] of [['Some teenagers wear black.', 'Goth girl'], ['Goths wear black.', 'Goth'], ['Why do goths wear black?', 'Goth woman'], ['He was made to clean the bus stop.', 'Vandal'], ['She says it to everybody.', 'Hi hun'], ['The word is from the Goths who came to Rome.', 'Goth girl']]) assert.equal(alone(say, label), true, `${say} ${label}`);
  });

  it('leaves a film told calmly from end to end as it was, with no red mouth in it (26 Dec 2026)', () => {
    const calm = (label, more) => drawn({ ...about('It takes time.', [{ id: 'a', is: 'person', spot: 'left', label, ...more }]), tone: 'calm' }, 0);
    for (const label of ['You', 'Friend', 'Family']) assert.equal(calm(label).colours.has(PALETTE.R), false, label);
    assert.ok(hasSkin(calm('Invaders', { is: 'man', wears: 'viking' })), 'and whoever was dressed in one is dressed');
  });

  it('is grey in a row of small pictures, and when somebody turns into them', () => {
    const row = reel('Who made it?', scene('One', 'Bell and Gray both claimed it in 1876.', { type: 'icons', items: [{ icon: 'man', label: 'Bell' }, { icon: 'man', label: 'Gray' }] }));
    assert.equal(hasSkin(drawn(row, 0)), false);
    assert.ok(drawn(row, 0).colours.has(FIGURE));
    const grown = about('A girl became Elizabeth, the queen, in 1952.', [{ id: 'girl', is: 'girl', spot: 'middle' }], { moves: [{ do: 'change', who: 'girl', what: 'woman', label: 'Elizabeth', at: 0.2 }] });
    assert.equal(hasSkin(drawn(grown, 0)), false);
  });

  it('keeps their own look, where it is told, as they take a new name', () => {
    const ali = (look) => about('In 1964 Cassius Clay became Muhammad Ali.', [{ id: 'ali', is: 'man', spot: 'middle', label: 'Cassius Clay', ...look }], { moves: [{ do: 'change', who: 'ali', what: 'man', label: 'Muhammad Ali', at: 0.2 }] });
    const told = drawn(ali({ skin: 'deep', hair: 'black' }), 0);
    assert.ok(told.colours.has(SKINS.deep));
    assert.equal(told.colours.has(FIGURE), false);
    assert.equal(hasSkin(drawn(ali({}), 0)), false);
  });

  it('is told from anybody at all by the words, a king and a King too', () => {
    const named = (say, label) => namesOf(reel('A story', scene('One', say)))(label);
    for (const [say, label] of [['So King led a boycott in 1955.', 'King'], ['It was made in 1876.', 'Bell'], ['Hitler blamed others.', 'Hitler'], ['Later, Otis cut the rope.', 'Elisha Otis'], ['The war began in 1939.', 'Japan'], ['Martin Luther King led a boycott.', 'King'], ['Queen Boadicea fought them.', 'Boadicea'], ['She sang it.', 'Beyonc\u00e9']]) assert.equal(named(say, label), true, label);
    // the offices and firms in a letter are nobody: one of them greyed everybody in the film but You (26 Dec 2026)
    for (const [say, label] of [['Citizens Advice can help.', 'Citizens Advice'], ['Ask the Energy Ombudsman.', 'Energy Ombudsman'], ['It came from Parkwell Solutions.', 'Parkwell'], ['Ask Fernhill. The Fernhill Support Fund may help.', 'Fernhill'], ['In 410 the invaders came.', 'Invaders'], ['In 410 Rome wrote to the Britons.', 'Britons'], ['In 1932 the gun jammed.', 'Gunner'], ['In 1932 the gun jammed.', 'Army'], ['In 410 Rome was raided.', 'Rome\u2019s army'], ["Hitler's soldiers came in 1940.", "Hitler's soldiers"]]) assert.equal(named(say, label), false, label);
    assert.equal(named('Then Henry married in 1509.', "Henry's wife"), true, 'but one person of his is somebody');
    assert.equal(named('Your bill went up. Rachel Reeves set the budget.', 'Rachel Reeves'), true, 'but somebody named beside a bill is somebody');
    for (const [say, label] of [['The King ate it.', 'King'], ['You can see it.', 'You'], ['Ask your daughter.', 'Your daughter'], ['When you sneeze, it flies.', 'Sneezer'], ['They make cheese.', 'Cheesemaker'], ['A Roman ate it.', 'Romans'], ['It is for the shopkeeper.', 'Shopkeeper'], ['She woke him.', 'Knocker-upper'], ['He bites.', 'Count Dracula'], ['The policyholder pays.', 'Policyholder'], ['They were cold.', 'Chilly crew'], ['Ring them.', 'School office']]) assert.equal(named(say, label), false, label);
  });
});

describe('somebody real we have drawn by hand', () => {
  const caesar = (label, is = 'person') => reel('Why is February short?', scene('One', `${label} fixed the year at three hundred and sixty-five days.`, stage([{ id: 'he', is, wears: 'toga', spot: 'left', label }])));

  it('is shown as they were made long ago, whatever they were put down as', () => {
    for (const label of ['Julius Caesar', 'Caesar']) {
      for (const is of ['person', 'man']) {
        const seen = drawn(caesar(label, is), 0);
        assert.equal(seen.colours.has(FIGURE) || hasSkin(seen), false, label);
        assert.ok(seen.colours.has('#f1ede2') && seen.colours.has('#ffcc4d'), `${label}: marble, and a wreath of gold leaves`);
        assert.deepEqual([...new Set(seen.words)], [label]);
      }
    }
  });

  it('is nobody else of that name', () => {
    for (const label of ['Augustus Caesar', 'Julius Nyerere']) assert.equal(bustOf(label), null, label);
    assert.ok(drawn(caesar('Augustus Caesar'), 0).colours.has(FIGURE));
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
        assert.deepEqual([...new Set(drawn(raw, 0).words)], ['The Quran'], 'what else is there stays');
      }
    }
  });

  it('is shown by nothing at all: not a statue, a crowd, a drawing of the reel\'s own, or what somebody does', () => {
    const things = [{ id: 'cave', is: 'mountain', spot: 'left', label: 'The cave' }, { id: 'he', is: 'man', spot: 'middle', label: 'The Prophet' }, { id: 'own', rows: ['kk', 'kk'], spot: 'right', label: 'In the cave' }];
    const picture = stage(things, [{ do: 'walk', who: 'he', to: 'cave' }, { do: 'say', who: 'he', text: 'Read' }, { do: 'glow', on: 'cave' }]), left = nobodyIn(picture);
    assert.deepEqual([left.things.map((th) => th.id), left.moves], [['cave'], [{ do: 'glow', on: 'cave' }]]);
    assert.equal(nobodyIn(stage([{ id: 'he', is: 'statue', spot: 'left', label: 'Him' }])), null);
    assert.equal(nobodyIn(stage([{ id: 'he', is: 'mountain', spot: 'left', label: 'Muhammad' }])), null);
    assert.equal(nobodyIn({ type: 'sprite', rows: ['kk'], colours: {} }), null);
    const words = reel('Who was Muhammad?', scene('One', 'Muhammad is the prophet of Islam.', stage([{ id: 'he', is: 'man', spot: 'left', label: 'Muhammad' }])));
    assert.deepEqual(moods(words), ['grave'], 'his name alone, where nothing else was drawn');
  });

  it('is told from anybody else of that name', () => {
    assert.deepEqual(graveScenes(reel('Who was Muhammad Ali?', scene('One', 'Muhammad Ali was a boxer.'), scene('Two', 'He changed his name when he joined the Nation of Islam.'))), [false, false]);
    assert.deepEqual(graveScenes(reel('A birthday', scene('One', 'Mohammed is six today.'))), [false]);
  });
});

describe('the still things of a dark scene', () => {
  it('can all be seen on the dark, in colours of their own', () => {
    // 24 Dec 2026: the Star of David was slate on near black, 2.7 to 1, and two readers thought it defaced
    const bank = createBank();
    for (const name of QUIET) {
      if (name === 'candle') continue;   // lit, and drawn for the dark
      const found = bank.find(name), drawings = found && !Object.hasOwn(THINGS, name) ? { [name]: { rows: found.rows, ...(found.colours ? { colours: found.colours } : {}) } } : {};
      const [{ rows, colours }] = quietPicture({ title: 'A', caption: 'A', picture: { type: 'stage', things: [{ id: 'a', is: name, label: 'A' }] } }, drawings).row;
      const times = {};
      for (const ch of rows.join('').replace(/[. ]/g, '')) times[ch] = (times[ch] ?? 0) + 1;
      for (const ch of Object.keys(times)) assert.ok(offBack(colours[ch]) >= 2, `${name}: ${ch} is lost in the dark`);
      const [main] = Object.keys(times).filter((ch) => offBack(colours[ch]) >= 3).sort((a, b) => times[b] - times[a]);
      assert.ok(offBack(colours[main]) >= 3 && Object.keys(times).some((ch) => offBack(colours[ch]) >= 4.5), `${name} can be seen`);
      if (name === 'star-of-david') { const [red, , blue] = [1, 3, 5].map((i) => parseInt(colours[main].slice(i, i + 2), 16)); assert.ok(blue - red >= 24, 'the star is blue'); }
    }
  });

  it('have a place in them for every faith, and only things there is a picture of', () => {
    for (const each of [['star-of-david', 'synagogue', 'torah-scroll'], ['crucifix', 'church', 'bible'], ['crescent-and-star', 'mosque', 'quran'], ['hindu-temple'], ['gurdwara'], ['pagoda']]) for (const name of each) assert.ok(QUIET.has(name), name);
    const bank = createBank();
    for (const name of QUIET) assert.ok(name === 'candle' || Object.hasOwn(THINGS, name) || Object.hasOwn(ICONS, name) || bank.find(name)?.name === name, `${name} is drawn`);
  });

  it('are given back where a later look at the pictures lost one', () => {
    const said = 'Thousands of people were murdered in the war.', drawing = { rows: ['kkkkkk', 'kwwwwk', 'kwwwwk', 'kwwwwk', 'kwwwwk', 'kkkkkk'] };
    const before = { ...reel('The massacre', scene('One', said, stage([{ id: 'a', is: 'gate', label: 'No way back' }, { id: 'b', is: 'person', label: 'Refugee' }])), scene('Two', said, stage([{ id: 'c', is: 'candle', label: 'Remembered' }]))), drawings: { gate: drawing } };
    const changed = (...things) => { const after = structuredClone(before); after.scenes[0].picture.things = things; delete after.drawings; return after; }, person = before.scenes[0].picture.things[1];
    const back = stillKept(before, changed({ id: 'a', is: 'bus', label: 'No way back' }, person));
    assert.deepEqual([back.scenes[0].picture, back.drawings], [before.scenes[0].picture, before.drawings], 'with its drawing');
    assert.deepEqual(stillKept(before, changed(before.scenes[0].picture.things[0], person, { id: 'x', is: 'bus', label: 'Bus' })).scenes[0].picture, before.scenes[0].picture, 'nor are bare words added');
    const house = changed({ id: 'a', is: 'house', label: 'Home' }, person);
    assert.equal(stillKept(before, house), house, 'another still thing is as good');
    assert.equal(stillKept(before, before), before);
    // what was sent there is given back as well: named and not drawn, it was a reel that could not be recorded at all
    const sent = { ...before, drawings: { 'ration-book': drawing }, scenes: [scene('One', said, { ...stage([{ id: 'a', is: 'gate', label: 'No way back' }, { id: 'b', is: 'person', label: 'Refugee' }]), moves: [{ do: 'send', what: 'ration-book', from: 'a', to: 'b', at: 1 }] })] };
    const other = structuredClone(sent);
    Object.assign(other.scenes[0].picture.things[0], { is: 'bus' });
    other.scenes[0].picture.moves[0].what = 'letter';
    delete other.drawings;
    assert.deepEqual(stillKept(sent, other), sent);
    const bright = { ...before, title: 'A gate', scenes: [scene('One', 'Here is a gate.', stage([{ id: 'a', is: 'gate' }]))] }, bus = structuredClone(bright);
    bus.scenes[0].picture.things[0].is = 'bus';
    assert.equal(stillKept(bright, bus), bus, 'and any other reel is no business of this');
  });
});

describe('a number that is no year', () => {
  const said = (title, ...lines) => moods(reel(title, ...lines.map((say, i) => scene(`Scene ${i + 1}`, say, { type: 'title', text: 'A' }))));

  it('is how many died, and not when: a disaster of this week is no old history', () => {
    // "It killed 1500" was the year 1500, and nobody's death: the film ticked and cheered, where "It killed 1,500 people" was grave (24 Dec 2026)
    for (const many of ['It killed 1500.', 'It killed 1,500 people.', 'It killed more than 1500 in one night.', 'It killed 43 and hurt 1200.']) {
      assert.deepEqual(said('The earthquake', 'It struck the city on Tuesday night.', many, 'Tents went up in the park.'), ['grave', 'grave', 'grave'], many);
    }
    assert.deepEqual(said('The Titanic', 'The Titanic sank in 1912.', 'About 1500 died that night.'), ['calm', 'calm'], 'and what is old history still is');
  });

  it('is nobody\'s death where it is germs, a goal or money', () => {
    for (const say of ['It kills 99.9% of germs.', 'It kills 99 in every hundred.', 'You claimed 1200 in tax.', 'My best move won 3 pieces.']) assert.deepEqual(said('Something light', say, 'And that is that.'), [null, null], say);
  });

  it('is not counted as one: money, a helpline, pi, a time, how far or how many', () => {
    for (const say of ['Rent is £1800 a month.', 'Pay £1200 by Friday.', 'Ring 1300 555 018.', 'Or 1800-555-0190.', 'Pi is about 3.1416.', 'The meeting is at 1400.', 'It is 1200 metres deep.', 'In 1500 metres, turn left.', 'It can carry 1500 containers.', 'It lasted 1100 years.', 'It uses 1500 watts.', 'She walked 1900 miles.']) assert.deepEqual(yearsIn(say), [], say);
  });

  it('is one where it says when', () => {
    for (const [say, ...years] of [['On 4 July 1776 it was signed.', 1776], ['It lasted from 1914 to 1918.', 1914, 1918], ['The 1919 treaty ended it.', 1919], ['The 1500s were cold.', 1500], ['1759: he died.', 1759], ['About 1850 it was built.', 1850], ['In 1918 more people died of flu.', 1918], ['In 1864 children worked here.', 1864], ['By 1912 it had sunk.', 1912], ['It opens in 2027.', 2027]]) assert.deepEqual(yearsIn(say), years, say);
  });
});

describe('a word that only sounds like a death', () => {
  const said = (title, ...lines) => moods(reel(title, ...lines.map((say, i) => scene(`Scene ${i + 1}`, say, { type: 'title', text: 'A' }))));

  it('darkens nothing: a murder of crows, a photograph shot at sunrise, a comic who died on stage', () => {
    assert.deepEqual(said('What is a group of crows called?', 'A group of crows is called a murder.', 'Nobody knows quite why.'), [null, null]);
    assert.deepEqual(said('How do you take a good portrait?', 'Maya was shot at sunrise.', 'The camera stood low.'), [null, null]);
    assert.deepEqual(said('How do comics start?', 'She died on stage at her first gig.', 'The next one went well.'), [null, null]);
  });

  it('is known in slang, games and sport', () => {
    for (const say of ['It can feel like murder, but it soon fades.', 'We absolutely murdered that chorus at rehearsal.', 'That is why it is called the suicide squeeze.', 'Mine died halfway through my homework.', 'It is murder on your fingers.', 'He feared losing his brother\'s support.', 'Whole villages never recovered.', 'Trilobites died out long before us.', 'Two of my fish died in the heat.', 'He did not come home until midnight.', 'The vet put your dog to sleep for the operation.']) {
      assert.deepEqual(said('Something light', say, 'And that is that.'), [null, null], say);
    }
    assert.deepEqual(said('How do you play wink murder?', 'One player is the murderer.', 'The victim has to die as dramatically as they like.'), [null, null]);
  });

  it('is told from a real one, however gently that is said', () => {
    for (const say of ['She slipped away peacefully in February.', 'We lost Grandad in the autumn.', 'His heart stopped suddenly.', 'Forty-eight of them did not come home.', 'Nearly three thousand people never went home again.', 'Two hundred and sixty-six lives were lost.', 'All seven crew members were lost.', '193 passengers and crew never got home.', '173 were crushed, 62 of them children.', 'She did not come home.', 'She did not live to see her boys grow up.', 'He was never seen alive again.', 'Your dog was put to sleep this morning.']) {
      assert.deepEqual(said('What happened that night?', say), ['grave'], say);
    }
  });

  it('is one scene of a long story, and not the whole of it', () => {
    const war = 'They backed opposite sides in wars like Vietnam, where millions died.';
    assert.deepEqual(said('What was the Cold War?', 'It was a long, tense rivalry.', war, 'The Berlin Wall fell in 1989.'), [null, 'calm', null]);
    assert.deepEqual(said('What happened in the 1960s?', 'The Beatles sang.', 'President Kennedy was shot dead in 1963.', 'Men walked on the Moon.'), ['calm', 'grave', 'calm']);
    assert.deepEqual(said('What was the Stardust fire?', 'Young people were dancing.', 'Forty-eight of them did not come home.'), ['grave', 'grave']);
  });

  it('is told from somebody shot, a crew lost and a letter about a gran', () => {
    assert.deepEqual(said('A photographer\'s story', 'He was shot dead at sunrise.', 'His camera was found beside him.'), ['grave', 'calm']);
    assert.deepEqual(said('What happened to Challenger?', 'Challenger broke apart in 1986, and all seven on board died.', 'A cold seal had failed.'), ['grave', 'grave']);
    assert.deepEqual(said('Your letter', 'Your gran died on Tuesday.', 'You have five days to register it.'), ['grave', 'calm']);
  });

  it('makes its own scene quiet where it is the only one, and the whole reel where two are or its name tells of it', () => {
    assert.deepEqual(said('How do trains stop?', 'Brakes grip the wheels.', 'In 1999 her brother died in a crash.', 'So a train now stops itself.'), ['calm', 'grave', 'calm']);
    assert.deepEqual(said('How do trains stop?', 'In 1999 her brother died in a crash.', 'His friend was killed too.', 'So a train now stops itself.'), ['grave', 'grave', 'grave']);
    assert.deepEqual(said('How did Princess Diana die?', 'It was a car crash in Paris.', 'The driver had been drinking.'), ['grave', 'grave']);
  });
});

describe('somebody\'s own first name', () => {
  const GALA = reel('Maya\'s swimming gala', scene('Good news', 'Maya has been picked for the swimming gala.', stage([{ id: 'maya', is: 'girl', spot: 'left', label: 'Maya' }, { id: 'mum', is: 'woman', spot: 'right', label: 'Mum' }])),
    scene('What to bring', 'On Friday Maya needs a towel and a packed lunch. Please tell Miss Patel if she cannot come.', stage([{ id: 'maya', is: 'girl', spot: 'left', label: 'Maya' }, { id: 'miss', is: 'woman', spot: 'right', label: 'Miss Patel' }])));

  it('is nobody real to the film: Maya is drawn as any girl is', () => {
    for (const i of [0, 1]) {
      const seen = drawn(GALA, i);
      assert.equal(seen.colours.has(FIGURE), false, `scene ${i + 1}`);
      assert.ok(hasSkin(seen), `scene ${i + 1}`);
    }
  });

  it('is so for everybody in somebody\'s own letter, whatever they are called', () => {
    const named = namesOf(reel('Your letter from school', scene('One', 'Your letter says Adele has been picked for the gala.'), scene('Two', 'Mr Patel and Dr Sarah Khan will be there.')));
    for (const label of ['Adele', 'Mr Patel', 'Sarah Khan', 'Dr Khan', 'Mrs Newton']) assert.equal(named(label), false, label);
    const bill = namesOf(reel('A bill', scene('One', 'It came from British Gas, and Miss Jones can help.')));
    for (const label of ['British Gas', 'Miss Jones', 'HMRC', 'Work and Pensions', 'PIP office']) assert.equal(bill(label), false, label);
  });

  it('is so in a film about somebody\'s own family, whatever year it says', () => {
    const named = namesOf(reel('Nan', scene('One', 'Your nan Rose was born in 1941, by the sea.'), scene('Two', 'Dear Arthur met her there.')));
    for (const label of ['Rose', 'Arthur', 'Young Rose', 'Nan Rose', 'Uncle Arthur']) assert.equal(named(label), false, label);
  });

  /** Who is somebody real in a film named `title` that says `says`, and has `people` drawn in it. */
  const inFilm = (title, people, ...says) => namesOf(reel(title, ...says.map((say, i) => scene(`${i}`, say, i ? undefined : stage(people.map((label, n) => ({ id: `p${n}`, is: 'woman', spot: 'left', label })))))));

  it('is so in a film made as a present, however long ago it tells of: Nan Rose was a grey figure at her own birthday party', () => {
    const rose = inFilm('Happy birthday, Nan Rose', ['Rose', 'Elsie'], 'Nan Rose, this little film is all about you, so sit back and get comfy.', 'Your story starts in Hull, because that\'s where you were born, back in 1938.', 'Later on you worked in the fish docks, and your sister Elsie worked there with you.', 'Happy birthday, Rose!');
    for (const label of ['Rose', 'Nan Rose', 'Elsie', 'Baby Rose', 'Nan']) assert.equal(rose(label), false, label);
    const dave = inFilm('Dave is sixty', ['Dave', 'Karen'], 'Dave was born in Leeds in 1966, the year England won the World Cup.', 'He met Karen at a disco in 1989.', 'Happy 60th birthday, Dave!');
    for (const label of ['Dave', 'Karen']) assert.equal(dave(label), false, label);
    const linda = inFilm('Linda', ['Linda'], 'Your mum Linda Hughes began at the bakery in 1987.', 'Happy retirement, Linda Hughes!');
    for (const label of ['Linda', 'Linda Hughes']) assert.equal(linda(label), false, label);
    const jean = inFilm('Merry Christmas, Auntie Jean', ['Jean', 'Winston'], 'Auntie Jean, you came here from Jamaica in 1961.', 'You met Winston on the boat.', 'Merry Christmas from all of us!');
    for (const label of ['Jean', 'Auntie Jean', 'Winston']) assert.equal(jean(label), false, label);
  });

  it('is never so of anybody the world knows, who may be greeted too', () => {
    const CASES = [
      [['Marilyn', 'Monroe', 'JFK'], 'Marilyn and the President', 'In 1962 Marilyn Monroe sang Happy Birthday, Mr President, in a dress she was sewn into.', 'JFK said he could now retire from politics.'],
      [['Bevan'], 'Happy birthday, NHS', 'The NHS was born on 5 July 1948.', 'It was the work of Bevan, a miner from Wales.', 'Happy birthday, NHS!'],
      [['Jefferson'], 'America is 250', 'America declared itself free in 1776.', 'It was Jefferson who held the pen.', 'Happy birthday, America!'],
      [['Attlee', 'Roosevelt', 'Uncle Joe'], 'The Big Three', 'Churchill and Roosevelt called Stalin Uncle Joe.', 'In 1945 it was Attlee who came home as leader.'],
      [['Flagg', 'Uncle Sam'], 'The poster', 'Uncle Sam pointed at you from a poster in 1917.', 'It was drawn by Flagg, who used his own face.'],
      [['Grandma Moses', 'Caldor'], 'Grandma Moses', 'Grandma Moses took up painting at 78, in 1938.', 'A man called Caldor bought them all.'],
      [['Rosa Parks', 'Parks', 'Blake', 'Rosa Parks, 1955'], 'Rosa', 'Happy birthday, Rosa Parks. In 1955 she kept her seat.', 'It was Blake who drove the bus.', 'Happy birthday, Rosa!'],
      [['Sir David', 'Attenborough', 'Richard'], 'Sir David', 'Happy 100th birthday, Sir David Attenborough, born in 1926.', 'His brother Richard Attenborough made films.'],
      [['Marie Curie', 'Curie', 'Becquerel'], 'Marie', 'Happy birthday, Marie Curie, born in 1867.', 'She worked with Becquerel.'],
      [['Mildred Hill', 'Patty Hill', 'Mildred'], 'Who wrote Happy Birthday?', 'Two sisters, Patty and Mildred Hill, wrote the tune in 1893.', 'It became Happy Birthday to You, the best known song there is.'],
      [['Theo', 'Van Gogh', 'Mother Teresa'], 'Vincent van Gogh', 'His brother Theo van Gogh sent him money in 1888.', 'Mother Teresa never met them.']
    ];
    for (const [people, title, ...says] of CASES) {
      const named = inFilm(title, people, ...says);
      for (const label of people) assert.equal(named(label), true, `${title}: ${label}`);
    }
  });
});

it('changes none of the site\'s own reels', () => {
  for (const name of readdirSync('reels').filter((one) => existsSync(`reels/${one}/reel.json`))) {
    const raw = JSON.parse(readFileSync(`reels/${name}/reel.json`, 'utf8')), named = namesOf(raw);
    assert.equal(moods(raw).some(Boolean), false, `${name} is neither grave nor calm`);
    for (const s of raw.scenes) for (const th of [...(s.picture?.things ?? []), ...(s.picture?.items ?? [])]) if (['man', 'woman', 'person', 'boy', 'girl', 'baby', 'older-man', 'older-woman'].includes(th?.is ?? th?.icon)) assert.equal(named(th.label), false, `${name}: ${th.label}`);
  }
});

it('holds nobody up over one very long word, or a very long number', () => {
  const spent = () => { const { user, system } = process.cpuUsage(); return (user + system) / 1000; };
  for (const say of ['A'.repeat(19_000), '\u5b57'.repeat(19_000), 'a-'.repeat(9_500), '1,'.repeat(9_500)]) {
    const raw = { title: 'A letter', scenes: [{ title: 'One', caption: 'x', say, picture: { type: 'icons', items: [{ icon: 'woman', label: 'Ann' }] } }] }, before = spent();
    namesOf(raw)('Ann');
    moods(raw);
    const took = Math.round(spent() - before);
    assert.ok(took < 700, `${say.slice(0, 6)}... took ${took} ms`);   // 160 at most, and 1,300 to 11,000 before (25 Dec 2026)
  }
});
