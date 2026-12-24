import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isLight, isWonder, mayBow, SUBJECTS } from '../service/next.mjs';
import { Moment } from '../site/js/quiet.js';

// Who comes back on for a bow at the end of a reel somebody typed (mayBow, service/next.mjs). A child who asked about their uncle was shown him
// bowing (24 Dec 2026), so it is only where everything there is to ask says that the reel is light: any one of them alone ends it plainly.
const stage = (...things) => ({ type: 'stage', place: 'outside', things, moves: [{ do: 'pulse', on: things[0].id }] });
const POP = { format: 'pixelreel/1', title: 'Why does popcorn pop?', scenes: [
  { title: 'Water', caption: 'A drop of water is inside.', say: 'Each kernel has a drop of water inside it.', picture: stage({ id: 'k', is: 'popcorn', spot: 'left', label: 'Popcorn' }) },
  { title: 'Steam', caption: 'It turns to steam.', say: 'Hot, it turns to steam, and out it bursts.', picture: stage({ id: 's', is: 'cloud', spot: 'left', label: 'Steam' }) }
] };
const FINE = { state: 'ready', from: { what: 'question' }, topic: 'science', help: { wonders: true } };   // as the service keeps an ordinary one (official.mjs)
/** Reels as mayBow asks them: one, made from `asked`. */
const reelsOf = ({ asked = 'why does popcorn pop in the pan', moment = { asked: 'ordinary', made: 'ordinary', bow: 'yes' }, reel = POP } = {}) =>
  ({ moment: () => moment, private: new Set(), notesOf: async () => [asked], written: async () => reel });
let turn = 0;
const bows = (given = {}, status = {}) => { const id = `reel-${++turn}`, reels = reelsOf(given); if (given.hidden) reels.private.add(id); return mayBow(reels, id, { ...FINE, ...status }); };

describe('a bow at the end of what somebody typed', () => {
  it('is for a thing anybody might wonder, asked alone, that everything says is light', async () => {
    assert.equal(await bows(), true);
  });

  it('is for no other: any one thing against it is enough', async () => {
    for (const [why, given, status] of [
      ['nobody has said what was asked', { moment: { made: 'ordinary', bow: 'yes' } }], ['nor what the reel says', { moment: { asked: 'ordinary', bow: 'yes' } }],
      ['one in a hundred who asked it might be in trouble', { moment: { asked: 'ordinary', made: 'ordinary', bow: 'no' } }], ['nor has anybody said of the bow', { moment: { asked: 'ordinary', made: 'ordinary' } }],
      ['it is somebody\'s own day', { moment: { asked: 'everyday', made: 'ordinary', bow: 'yes' } }], ['Claude is unsure of the reel', { moment: { asked: 'ordinary', made: 'unsure', bow: 'yes' } }],
      ['it is on no list', { hidden: true }], ['two notes', { asked: 'why does popcorn pop\nand say it for a child' }],
      ['it is not ready', {}, { state: 'recording' }], ['a letter or a photo', {}, { from: { what: 'writing' } }], ['nobody knows from what', {}, { from: null }], ['a line of it was changed', {}, { changed: 1 }], ['more about another reel', {}, { follows: 'y' }],
      ['a careful paper\'s', {}, { careful: true }], ['it says who to ring', {}, { help: { about: 'health' } }], ['or its words do', {}, { reads: { about: 'debt' } }], ['it asked for what cannot be done', {}, { cannot: 'photo' }], ['the news', {}, { checked: { on: '2026-12-24', from: [] } }],
      ['health', {}, { topic: 'health' }], ['nobody said what it is about', {}, { topic: null }], ['in French', {}, { language: 'french' }],
      ['its writer says that it is calm', { reel: { ...POP, tone: 'calm' } }], ['somebody real is in it', { reel: { ...POP, real: ['Percy Spencer'] } }], ['nothing is written', { reel: null }]
    ]) assert.equal(await bows(given, status), false, why);
  });

  it('is never where the words are of somebody they know, of something they want to do, or of what is asked in the dark', () => {
    for (const asked of ['why does popcorn pop', 'what makes the sea salty', 'How do magnets work?', 'who invented the crisp sandwich', 'why is mars red', 'what are clouds made of', 'why do puffins have orange beaks']) assert.equal(isWonder(asked), true, asked);
    for (const asked of [
      'why does my uncle keep coming into my room', 'why do i feel sick every morning', 'what does it mean when he goes quiet', 'how do you make a bed for a baby', 'how to stop a tap dripping',
      'how high is the humber bridge', 'how long do trains take to stop when they brake in the dark, and can the driver see who is there from that far away at night', 'what is the most poisonous plant', 'how deep is loch ness if you fell in', 'why do people cry', 'can anybody trace a phone', 'what happens after a funeral',
      'is it normal to sleep all day', 'what do judges look at first', 'are belts illegal in some countries', 'does it hurt', 'popcorn',
      'what is a hospice', 'how does chemo work', 'what is a section 21', 'what is a night shelter', 'who invented the zip'
    ]) assert.equal(isWonder(asked), false, asked);
  });

  it('is never in a reel that tells of a death, of trouble or of somebody real, whatever was asked', () => {
    const with_ = (say, more = {}) => ({ ...POP, ...more, scenes: [...POP.scenes, { title: 'Then', caption: say, say, picture: POP.scenes[0].picture }] });
    assert.equal(isLight(POP), true);
    for (const reel of [with_('Three people died that night.'), with_('If somebody hurts you, ring Childline on 0800 1111.'), with_('It was in 1941, in the war.', { title: 'Why did the war start?' }), { ...POP, title: 'Why do people grieve?' }]) assert.equal(isLight(reel), false, reel.title);
    const curie = { ...POP, title: 'What did Marie Curie find?', scenes: [{ title: 'Radium', caption: 'Marie Curie found radium.', say: 'Marie Curie found radium in 1898.', picture: stage({ id: 'm', is: 'woman', spot: 'left', label: 'Marie Curie' }) }] };
    assert.equal(isLight(curie), false, 'nobody real takes a bow');
  });

  it('still leaves a fifth of what the site offers to ask as things to wonder', () => {
    const all = Object.values(SUBJECTS).flatMap(({ questions }) => questions), yes = all.filter(isWonder);
    assert.ok(yes.length > all.length / 5, `${yes.length} of ${all.length}`);
  });
});

describe('a reel\'s page', () => {
  const told = (given, ...hears) => { const moment = new Moment(given); for (const play of hears) moment.hear(play); return moment; };
  const light = { moment: 'ordinary', bows: true };

  it('has everybody back on for a bow where the service says so, and plays nothing else', () => {
    const typed = told({ said: 'why does popcorn pop in the pan' }, light);
    assert.deepEqual([typed.bows, typed.plays, typed.asksWho], [true, false, false]);
    assert.equal(told({}, { bows: true }).bows, true, 'and for whoever was sent it, who is told nothing else of what was asked');
    assert.equal(told({ said: 'Why does popcorn pop?', playful: true }).bows, true, 'as one of our own has');
  });

  it('has none once anything has been said against it', () => {
    assert.equal(told({ said: 'why does popcorn pop' }, { moment: 'ordinary' }).bows, false, 'the service did not say so');
    assert.equal(told({ said: 'my uncle hits me', rule: 'talk' }, light).bows, false);
    assert.equal(told({ said: 'I smell gas', urgent: true }, light).bows, false);
    assert.equal(told({}, light, { moment: 'child' }).bows, false);
    assert.equal(told({}, light, { moment: 'worry', bows: true }).bows, false);
    assert.equal(told({}, light, { moment: 'ordinary' }).bows, false, 'a line changed since took it back');
    assert.equal(told({ said: 'Who was Henry VIII?' }, { ...light, reel: { ...POP, tone: 'calm' } }).bows, false, 'nobody cheers in it');
    const rung = told({}, light);
    rung.rung = true;
    assert.equal(rung.bows, false, 'the page has said who to ring');
  });
});
