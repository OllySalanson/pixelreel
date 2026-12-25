import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, it } from 'node:test';
import { createBank, fill, placesFilled, readPictures, STAND_IN } from '../service/bank.mjs';
import { createCritic, freeChecks, mendedReel, PAINTED_IN } from '../service/critic.mjs';
import { isPlaceDrawing, PLACE_SIZE } from '../src/stage.js';
import { reelMakers } from '../service/makers.mjs';
import { EXAMPLE_STAGE_REEL } from '../service/mcp.mjs';
import { Reels } from '../service/reels.mjs';
import { DiskStore } from '../service/store.mjs';
import { AN_HOUR } from '../service/cached.mjs';

/** What the critic was told: one block of words, kept to hand by the API for an hour (cached.mjs). */
const toldOf = (request) => {
  assert.deepEqual(request.system.map((block) => [block.type, block.cache_control]), [['text', AN_HOUR]], 'the words are marked to be kept to hand for an hour');
  return request.system[0].text;
};

const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-critic-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

/** A stand-in for the Claude API that gives `replies` in turn, and keeps what it was asked. */
function standIn(replies) {
  const asked = [];
  return {
    asked,
    messages: {
      async create(request) {
        asked.push(request);
        const reply = replies[Math.min(asked.length - 1, replies.length - 1)];
        if (reply instanceof Error) throw reply;
        return { model: 'stand-in', usage: { input_tokens: 1000, output_tokens: 100 }, content: [{ type: 'text', text: typeof reply === 'string' ? reply : JSON.stringify(reply) }] };
      }
    }
  };
}

const reel = structuredClone(EXAMPLE_STAGE_REEL);
/** The example's pictures, with scene 2's moved spot, as a critic might mend it. */
const better = () => reel.scenes.map((s, i) => (i === 1 ? { ...s.picture, things: s.picture.things.map((th) => (th.id === 'reelie' ? { ...th, spot: 'far-left' } : th)) } : s.picture));

describe('the free checks', () => {
  it('find what a rule can tell: a missing cue, a cue Peter never says, a long label, the cast moving', () => {
    const raw = structuredClone(reel);
    raw.scenes[1].picture.moves[0] = { do: 'flow', from: 'gas', to: 'home' };
    raw.scenes[1].picture.moves[1].cue = 'the post arrives';
    raw.scenes[2].picture.things[0].spot = 'far-left';
    const found = freeChecks(raw);
    for (const bit of ['scene 2: move 1 (flow) has no cue', 'scene 2: the cue "the post arrives"', 'scene 3: "Your home" stood left in scene 2 and stands far-left']) {
      assert.ok(found.some((f) => f.startsWith(bit)), `${bit}: ${found.join(' | ')}`);
    }
    raw.scenes[2].picture.things[1] = { id: 'x', is: 'car', spot: 'left', label: 'A very long label' };
    assert.ok(freeChecks(raw).some((f) => f.includes('too long to sit under')));
    // told of it, the critic mended 12 of 12; asked only to look, 0 of 6 (programmers F9, 23 Dec 2026)
    raw.scenes[1].picture = { type: 'compare', bad: { icon: 'document', label: 'Two folders' }, good: { icon: 'document', label: 'One folder' } };
    assert.ok(freeChecks(raw).some((f) => f.startsWith('scene 2: both cards of the compare show the same picture (document)')));
  });

  it('find the faults that puzzled people in two live reels (bench/runs/puzzled): a sun on the grass, and an alarm\'s rings through its label', async () => {
    const puzzled = (name) => JSON.parse(readFileSync(new URL(`../bench/runs/puzzled/${name}.json`, import.meta.url), 'utf8')).reel;
    const leap = freeChecks(puzzled('leap-years')), landlord = freeChecks(puzzled('landlord-safety'));
    assert.ok(leap.some((f) => f.startsWith('scene 2: "sun" is a sun stood on the grass')), leap.join(' | '));
    for (const id of ['alarm', 'co']) assert.ok(landlord.some((f) => f.startsWith(`scene 6: the rings of the pulse on "${id}" run through its label`)), landlord.join(' | '));
    // on the ground, a thing's rings stop above its label, and a sun stands anywhere there is no grass
    const grounded = structuredClone(puzzled('landlord-safety'));
    for (const th of grounded.scenes[5].picture.things) delete th.up;
    assert.ok(!freeChecks(grounded).some((f) => f.includes('rings')));
    // and the critic is shown what they found, beside the frames
    const client = standIn([{ faults: [], pictures: [] }]);
    await createCritic({ client })(puzzled('leap-years'));
    assert.match(client.asked[0].messages[0].content.at(-1).text, /The free checks found:\n- scene 2: "sun" is a sun stood on the grass/);
    const plain = structuredClone(puzzled('leap-years'));
    plain.scenes[1].picture = { ...plain.scenes[1].picture, place: 'plain' };
    assert.ok(!freeChecks(plain).some((f) => f.includes('stood on the grass')));
  });

  it('find a second Earth, moon or sun beside the one a place from the bank has painted in it', () => {
    const at = (place, ...is) => freeChecks({ scenes: [{ say: 'The Moon goes round.', picture: { type: 'stage', place, things: is.map((one, i) => ({ id: `t${i}`, is: one, spot: ['left', 'right'][i], up: true })), moves: [] } }] });
    assert.deepEqual(at('outer-space', 'earth', 'moon').map((f) => f.slice(0, f.indexOf(';'))), [
      'scene 1: the place "outer-space" has the Earth in it already, so "t0" makes two', 'scene 1: the place "outer-space" has a moon in it already, so "t1" makes two']);
    assert.match(at('desert-dunes', 'sun')[0], /has a sun in it already, so "t0" makes two; choose a place without one \(plain\)/);
    assert.match(at('rooftop', 'full-moon')[0], /has a moon in it already/);
    // where the sky gives way, or has none, one of the reel's own is the only one
    for (const place of ['outside', 'night', 'bedroom', 'plain', 'farmyard']) assert.deepEqual(at(place, 'sun', 'full-moon'), [], place);
    const places = new Set(readPictures().filter((d) => isPlaceDrawing(d)).map((d) => d.name));
    for (const place of Object.values(PAINTED_IN).flat()) assert.ok(places.has(place), `${place} is a place in the bank`);
  });

  it('find a label that says how a thing is when nothing shows it: the "Wet stone" read as a whetstone (bench/runs/puzzled)', async () => {
    const wrinkly = JSON.parse(readFileSync(new URL('../bench/runs/puzzled/wrinkly-fingers.json', import.meta.url), 'utf8')).reel;
    const found = freeChecks(wrinkly).filter((f) => f.includes('is labelled'));
    assert.deepEqual(found.map((f) => f.slice(0, f.indexOf(':'))), ['scene 4', 'scene 7'], found.join(' | '));
    assert.match(found[0], /"stone" is labelled "Wet stone", but its picture \(rock\) does not look wet/);
    assert.match(found[0], /\{"do":"fall","what":"rain","on":"stone"\}/);
    // the critic is shown it beside the frames, and told it is a fault and how to mend it
    const client = standIn([{ faults: [], pictures: [] }]);
    await createCritic({ client })(wrinkly);
    assert.match(client.asked[0].messages[0].content.at(-1).text, /scene 4: "stone" is labelled "Wet stone"/);
    assert.match(toldOf(client.asked[0]), /a plain grey rock labelled "Wet stone", for the wet things wrinkly fingers grip, is read as a whetstone/);
    // water dripping from it, or rain over the whole stage, shows it; so does a picture whose name says it, or that is that
    // way already (rain from a "Damp air" cloud would say it rains), and a glow shows a thing hot; a person is left alone
    const shown = structuredClone(wrinkly), scene = (n) => shown.scenes[n - 1].picture;
    scene(4).moves.push({ do: 'fall', what: 'rain', on: 'stone', cue: 'grip wet things' });
    scene(7).moves = [{ do: 'fall', what: 'rain', cue: 'a wet, slippery world' }];
    assert.deepEqual(freeChecks(shown).filter((f) => f.includes('is labelled')), []);
    const others = structuredClone(wrinkly), stage = others.scenes[3].picture;
    stage.things = [{ id: 'you', is: 'woman', spot: 'left', label: 'Wet hands' }, { id: 'stone', is: 'wet-rock', spot: 'middle', label: 'Wet stone' },
      { id: 'pan', is: 'pan', spot: 'right', label: 'Hot pan' }, { id: 'flats', is: 'flats', spot: 'far-right', label: 'Collapsed flats' },
      { id: 'air', is: 'cloud', spot: 'far-left', label: 'Damp air' }];
    stage.moves = [{ do: 'rise', on: 'pan', cue: 'grip wet things' }];
    assert.deepEqual(freeChecks(others).filter((f) => f.startsWith('scene 4') && f.includes('is labelled')).map((f) => f.split('"')[1]), ['flats']);
    stage.things[2] = { id: 'bulb', is: 'lightbulb', spot: 'right', label: 'Hot bulb' };
    stage.moves = [{ do: 'glow', on: 'bulb', cue: 'grip wet things' }, { do: 'break', who: 'flats', cue: 'grip wet things' }];
    assert.deepEqual(freeChecks(others).filter((f) => f.startsWith('scene 4') && f.includes('is labelled')), []);
    // a label that says it of something else than the thing itself is no fault: breaking the Earth for its cracked
    // shell would teach that it fell to pieces, and a factory "Burning fuel" is not on fire
    stage.things = [{ id: 'earth', is: 'world', spot: 'left', label: 'Cracked shell' }, { id: 'plant', is: 'factory', spot: 'right', label: 'Burning fuel' },
      { id: 'palm', is: 'palm-tree', spot: 'middle', label: 'Warm and wet' }];
    stage.moves = [{ do: 'spin', who: 'earth', cue: 'grip wet things' }];
    assert.deepEqual(freeChecks(others).filter((f) => f.startsWith('scene 4') && f.includes('is labelled')).map((f) => f.split('"')[1]), ['palm']);
  });

  it('find a thing standing in for another the bank has, by its label: a cow labelled "Ox" in a reel on the alphabet', async () => {
    // 21 Dec 2026: today's writer drew the ox of the first letter as a cow labelled "Ox", and the ship of a reel on plates
    // as a "Sea floor", where the bank has an ox and the seabed; the critic may use only what it is told is there
    const bank = createBank();
    const at = (things) => ({ format: 'pixelreel/1', title: 'How the alphabet began', scenes: [{ title: 'Ox', caption: 'A is an ox.', say: 'The first letter was a picture of an ox.', picture: { type: 'stage', place: 'plain', things, moves: [{ do: 'pulse', on: things[0].id, cue: 'an ox' }] } }] });
    const hinted = (things) => freeChecks(at(things), { bank }).filter((f) => f.includes('the picture bank has')).map((f) => f.split('"')[1]);
    const cow = { id: 'ox', is: 'cow', spot: 'left', label: 'Ox' };
    assert.deepEqual(hinted([cow]), ['ox']);
    assert.match(freeChecks(at([cow]), { bank })[0], /^scene 1: "ox", drawn as cow, is labelled "Ox", and the picture bank has an ox by that name \("ox"\)\. If what Peter says here means that, swap its name for "ox"/);
    // and of one that is always in the middle of something (STUCK) it is told what: a capsule in orbit was swapped for one coming down in the sea
    const craft = freeChecks(at([{ id: 'c', is: 'spacecraft', spot: 'left', label: 'Capsule' }]), { bank }).find((f) => f.includes('the picture bank has'));
    assert.match(craft, /\("space-capsule", always coming down into the sea under open parachutes\)\. If what Peter says here means that, and it is so in this scene, swap its name/);
    // never a person, the thing itself, one of its kinds or what it is a kind of, a label that is no picture, or without the bank
    assert.deepEqual(hinted([{ id: 'w', is: 'woman', spot: 'left', label: 'Ox' }, { id: 'o', is: 'ox', spot: 'middle', label: 'Ox' },
      { id: 't', is: 'pine-tree', spot: 'right', label: 'Tree' }, { id: 'y', is: 'cow', spot: 'far-left', label: 'Your cow' }]), []);
    assert.deepEqual(freeChecks(at([cow])).filter((f) => f.includes('the picture bank has')), []);
    // the critic is shown it, told it is a fault, and that it may swap for the picture the check names, but never for another
    // meaning of the word, nor where the label says what the thing holds or makes
    const client = standIn([{ faults: [], pictures: [] }]);
    await createCritic({ client, bank })(fill(at([cow]), bank).raw);
    assert.match(client.asked[0].messages[0].content.at(-1).text, /scene 1: "ox", drawn as cow, is labelled "Ox"/);
    assert.match(toldOf(client.asked[0]), /a cow labelled "Ox", a jelly bean labelled "Joey"/);
    assert.match(toldOf(client.asked[0]), /tectonic plates are no dinner plates/);
  });

  it('find nothing wrong with the guide\'s own example', () => {
    assert.deepEqual(freeChecks(reel), []);
  });

  // 23 Dec 2026: the service hands the critic the bank it keeps drawings in, whose find is a promise. From 21 Dec every reel with a labelled
  // thing on its stage, 124 of 126 looked at, failed in the free checks, before Claude was asked, and nothing said so
  it('reach Claude with the bank the service really makes, and never stop a look by failing', async () => {
    const oxen = fill({ format: 'pixelreel/1', title: 'How the alphabet began', scenes: [{ title: 'Ox', caption: 'A is an ox.', say: 'The first letter was a picture of an ox.', picture: { type: 'stage', place: 'plain', things: [{ id: 'ox', is: 'cow', spot: 'left', label: 'Ox' }], moves: [{ do: 'pulse', on: 'ox', cue: 'an ox' }] } }] }, createBank()).raw;
    const client = standIn([{ faults: [], pictures: [] }, { faults: [], pictures: [] }]);
    const { critic } = await reelMakers({}, { store: new DiskStore(join(tmp, 'made')), client: () => client });
    await critic(oxen);
    assert.equal(client.asked.length, 1, 'Claude is shown its pictures');
    assert.match(client.asked[0].messages[0].content.at(-1).text, /"ox", drawn as cow, is labelled "Ox", and the picture bank has an ox by that name/);
    const lines = [], promised = { find: async () => null };
    await createCritic({ client, bank: promised, log: (line) => lines.push(line) })(oxen);
    assert.equal(client.asked.length, 2, 'and is still shown them where the free checks fail');
    assert.match(lines[0], /the free checks failed, so it is looked at without them/);
  });
});

describe('the critic', () => {
  it('says what it wishes for only where it looked, which is how the log knows that it did (sayChecks in service/reels.mjs)', async () => {
    const looks = standIn([{ faults: [], pictures: [] }]), refused = standIn([new Error('401 no such key')]);
    assert.deepEqual((await createCritic({ client: looks })(reel)).wishes, []);
    assert.equal((await createCritic({ client: refused })(reel)).wishes, undefined);
    assert.equal((await createCritic({ client: looks, perDay: 0 })(reel)).wishes, undefined, 'none left today');
    assert.deepEqual([looks.asked.length, refused.asked.length], [1, 1]);
  });

  it('mends pictures, never words', async () => {
    const client = standIn([{ faults: ['scene 2: Reelie should not stand by the gas company'], pictures: better() }]);
    const look = createCritic({ client });
    const { raw, faults } = await look(reel);
    assert.equal(faults.length, 1);
    assert.equal(raw.scenes[1].picture.things.find((th) => th.id === 'reelie').spot, 'far-left');
    assert.deepEqual(raw.scenes.map((s) => [s.title, s.caption, s.say]), reel.scenes.map((s) => [s.title, s.caption, s.say]));
    const shown = client.asked[0].messages[0].content;
    assert.equal(shown.filter((c) => c.type === 'image').length, reel.scenes.length, 'one frame a scene, near its end');
    assert.deepEqual([client.asked[0].model, client.asked[0].output_config], ['claude-haiku-5-5', { effort: 'low' }]);
    assert.match(toldOf(client.asked[0]), /drawn once, near the end of its line/);
    assert.match(toldOf(client.asked[0]), /Change pictures only: never a scene's title, caption or say/);
    assert.match(toldOf(client.asked[0]), /a second of something the place shows already/);
    assert.match(toldOf(client.asked[0]), /a speech bubble, or a thing, for something nobody in the reel has or does/);
    // it mends only what a viewer would notice, with the least change, and hands back every other scene as it was:
    // told to leave a blank for those, it lost count and put a mend on the wrong scene 3 times in 30 (prompt lab, 15 Dec 2026)
    assert.match(toldOf(client.asked[0]), /what a viewer would notice/);
    assert.match(toldOf(client.asked[0]), /Mend, never replace/);
    assert.match(toldOf(client.asked[0]), /If you are not sure something is wrong, it is not/);
    assert.match(toldOf(client.asked[0]), /for every other scene, its own picture copied exactly as it is/);
  });

  it('keeps the words even when the reply changes them', () => {
    const reply = { faults: ['x'], pictures: better() };
    const { mended } = mendedReel(reel, { ...reply });
    assert.equal(mended.scenes[1].say, reel.scenes[1].say);
    assert.deepEqual(mendedReel(reel, { pictures: better().slice(1) }).problems, ['"pictures" must have one picture for each of the 6 scenes, in order']);
  });

  // told to leave out those it did not mend it lost count, 3 times in 30; one lost among those it copies puts every one after it over the wrong words
  it('never puts one scene\'s picture over another\'s words, nor a card for a stage, and asks for them once more', () => {
    const right = better(), late = [right[0], right[0], ...right.slice(1, -1)], early = [...right.slice(1), right.at(-1)];
    for (const pictures of [late, early]) {
      assert.match(mendedReel(reel, { pictures }).problems.join(' '), /picture 2 is not scene 2's own/);
      assert.deepEqual(mendedReel(reel, { pictures }, { partly: true }).mended?.scenes.map((scene) => scene.picture) ?? reel.scenes.map((scene) => scene.picture), reel.scenes.map((scene) => scene.picture));
    }
    assert.deepEqual(mendedReel(reel, { pictures: right }).mended.scenes[1].picture, right[1], 'and its own is taken');
    const card = right.map((picture, i) => (i === 1 ? { type: 'icon', icon: 'coins' } : picture));
    assert.match(mendedReel(reel, { pictures: card }).problems.join(' '), /picture 2 is not/);
    // two scenes nearly alike: one that is made as the other already is stays its own
    const twins = { ...reel, scenes: [reel.scenes[1], { ...reel.scenes[1], picture: { ...reel.scenes[1].picture, moves: reel.scenes[1].picture.moves.slice(0, 1) } }] };
    assert.deepEqual(mendedReel(twins, { pictures: [twins.scenes[0].picture, twins.scenes[0].picture] }).mended.scenes[1].picture, twins.scenes[0].picture);
  });

  it('takes a scene made nearly all afresh, where it waits for that scene\'s words, and asks again where its things are no list', () => {
    const of = (things, cues) => ({ type: 'stage', place: 'plain', things: things.map(([id, is, spot]) => ({ id, is, spot })), moves: cues.map(([on, cue]) => ({ do: 'pulse', on, cue })) });
    const scene = (say, picture) => ({ title: 'It', caption: 'It is.', say, picture });
    const two = { format: 'pixelreel/1', title: 'A router', scenes: [scene('Pull the plug out, and count to ten.', of([['a', 'letter', 'left'], ['b', 'bee', 'right']], [['a', 'the plug']])), scene('Then push it in, and wait for the lights.', of([['c', 'clock', 'left'], ['d', 'house', 'right']], [['c', 'the lights']]))] };
    const afresh = of([['p', 'tree', 'middle']], [['p', 'the plug'], ['p', 'count to ten']]);
    assert.deepEqual(mendedReel(two, { pictures: [afresh, two.scenes[1].picture] }).mended.scenes[0].picture, afresh);
    for (const bad of [{ things: {} }, { things: 'x' }, { moves: {} }]) assert.ok(mendedReel(two, { pictures: [{ ...two.scenes[0].picture, ...bad }, two.scenes[1].picture] }).problems.length);
  });

  it('keeps what was good in the first answer, where the second never comes', async () => {
    // one picture of six was a card, all six were asked for again, and with no answer to that the reel lost five that were right (25 Dec 2026)
    const pictures = better().map((picture, i) => (i === 3 ? { type: 'icon', icon: 'coins' } : picture)), client = standIn([{ faults: ['scene 2: it stands wrong'], pictures }]);
    const { raw } = await createCritic({ client: { messages: { create: async (params) => { if (client.asked.length) throw new Error('the line is down'); return client.messages.create(params); } } } })(reel);
    assert.deepEqual([client.asked.length, raw.scenes[1].picture, raw.scenes[3].picture], [1, better()[1], reel.scenes[3].picture]);
  });

  it('may move a stage to a place from the picture bank, which the reel is handed', async () => {
    const LAB = Array.from({ length: PLACE_SIZE.rows }, (_, i) => (i < 49 ? 'e' : i === 49 ? 'k' : 'c').repeat(PLACE_SIZE.cols));
    const bank = createBank([{ name: 'laboratory', group: 'places', says: 'a laboratory', words: ['science lab'], rows: LAB }]);
    const moved = better().map((p, i) => (i === 1 ? { ...p, place: 'science lab' } : p));
    const client = standIn([{ faults: ['scene 2 happens in a laboratory'], pictures: moved }]);
    const { raw } = await createCritic({ client, filled: (reel) => placesFilled(reel, bank).raw })(reel);
    assert.equal(raw.scenes[1].picture.place, 'laboratory');
    assert.deepEqual(raw.drawings, { laboratory: { rows: LAB } });
    assert.deepEqual(raw.scenes.map((s) => s.say), reel.scenes.map((s) => s.say));
    // with no bank to hand it, a place the player lacks will not play, and the picture is put right or left as it was
    assert.match(mendedReel(reel, { pictures: moved }).problems[0], /picture\.place must be one of/);
  });

  it('swaps a thing with the right word but the wrong kind of picture for the bank\'s right one, or a plain card', async () => {
    // a sunlight scene the writer gave the bank's siren for "blue light"
    const SIREN = ['.kbbk.', 'kbbbbk', 'kbbbbk', 'kbbbbk', 'keeeek', 'kkkkkk'], BEAM = ['yyyyyy', 'y....y', 'yyyyyy', 'y....y', 'yyyyyy', 'y....y'];
    const bank = createBank([{ name: 'light-beam', says: 'a beam of light', words: ['light ray'], rows: BEAM }]);
    const sunny = structuredClone(reel), at = sunny.scenes[1].picture.things.findIndex((th) => th.id !== 'reelie');
    const thing = sunny.scenes[1].picture.things[at];
    sunny.drawings = { ...(sunny.drawings ?? {}), 'emergency-blue-light': { rows: SIREN } };
    sunny.scenes[1].picture.things[at] = { ...thing, is: 'emergency-blue-light', label: 'Blue light' };
    const swapped = (is, label) => sunny.scenes.map((s, i) => (i === 1 ? { ...s.picture, things: s.picture.things.map((th, n) => (n === at ? { ...th, is, label } : th)) } : s.picture));
    const filled = async (raw) => fill(raw, bank).raw;
    // the bank has a picture of what the scene means: it is handed to the reel
    const ray = await createCritic({ client: standIn([{ faults: ['scene 2: a siren for the blue light of the sky'], pictures: swapped('light ray', 'Blue light') }]), filled })(sunny);
    assert.equal(ray.raw.scenes[1].picture.things[at].is, 'light-beam');
    assert.deepEqual(ray.raw.drawings['light-beam'], { rows: BEAM });
    // it has none: a plain card, with its label
    const card = await createCritic({ client: standIn([{ faults: ['scene 2: a siren for the blue light of the sky'], pictures: swapped('blue light ray', 'Blue light'), wishes: ['blue light ray'] }]), filled })(sunny);
    assert.equal(card.raw.scenes[1].picture.things[at].is, 'blue-light-ray');
    assert.deepEqual(card.raw.drawings['blue-light-ray'], STAND_IN);
    assert.equal(card.raw.scenes[1].picture.things[at].label, 'Blue light');
    assert.deepEqual(card.wishes, ['blue light ray']);
    assert.deepEqual(card.raw.scenes.map((s) => s.say), sunny.scenes.map((s) => s.say));
    // and it is told to judge a picture by what it shows, not by its name
    const asked = standIn([{ faults: [], pictures: [] }]);
    await createCritic({ client: asked })(reel);
    const told = toldOf(asked.asked[0]);
    assert.match(told, /the right word but the wrong kind of thing for the scene/);
    assert.match(told, /a siren's flashing blue light in a scene about why the sky is blue/);
    assert.match(told, /never stays, whether it stands on the stage \(its "is"\) or a move sends it \(its "what"\): swap its name for a library thing, an icon or a picture this reel has that shows what the scene means/);
    // a bank that fails hands nothing, and the reply is judged as it came
    const failing = await createCritic({ client: standIn([{ faults: ['x'], pictures: better() }]), filled: async () => { throw new Error('the store is down'); } })(reel);
    assert.equal(failing.raw.scenes[1].picture.things.find((th) => th.id === 'reelie').spot, 'far-left');
  });

  it('gives its pictures one chance to be put right, and otherwise leaves the reel as it was', async () => {
    const broken = better().map((p, i) => (i === 1 ? { ...p, place: 'moon' } : p));
    const fixed = standIn([{ faults: ['a'], pictures: broken }, { faults: ['a'], pictures: better() }]);
    assert.equal((await createCritic({ client: fixed })(reel)).raw.scenes[1].picture.things.at(-1).spot, 'far-left');
    assert.match(fixed.asked[1].messages.at(-1).content, /picture.place must be one of/);
    // still broken the second time: the pictures that play are kept, and scene 2 keeps its own
    const lines = [];
    const moved = better().map((p, i) => (i === 4 ? { ...p, things: p.things.map((th) => (th.id === 'you' ? { ...th, label: 'Sam' } : th)) } : i === 1 ? { ...p, place: 'moon' } : p));
    const stuck = standIn([{ faults: ['a'], pictures: moved }]);
    const { raw } = await createCritic({ client: stuck, log: (l) => lines.push(l) })(reel);
    assert.equal(raw.scenes[1].picture, reel.scenes[1].picture);
    assert.equal(raw.scenes[4].picture.things.find((th) => th.id === 'you').label, 'Sam');
    assert.match(lines[0], /all but one picture that would not do \(scene 2: picture.place must be one of/);
    const hopeless = standIn([{ faults: ['a'], pictures: reel.scenes.map((s) => ({ ...s.picture, place: 'moon' })) }]);
    assert.equal((await createCritic({ client: hopeless })(reel)).raw, reel, 'and with none that play, the reel stays as it was');
  });

  it('has what it is told kept to hand for an hour, the same for every reel and every round, and logs what that saved', async () => {
    const broken = better().map((p, i) => (i === 1 ? { ...p, place: 'moon' } : p));
    const client = standIn([{ faults: ['a'], pictures: broken }, { faults: ['a'], pictures: better() }, { faults: [], pictures: [] }]);
    const usages = [
      { input_tokens: 9000, output_tokens: 900, cache_read_input_tokens: 0, cache_creation_input_tokens: 6000, cache_creation: { ephemeral_1h_input_tokens: 6000 } },
      { input_tokens: 9500, output_tokens: 800, cache_read_input_tokens: 6000, cache_creation_input_tokens: 0 },
      { input_tokens: 8000, output_tokens: 20, cache_read_input_tokens: 6000, cache_creation_input_tokens: 0 }
    ];
    const create = client.messages.create;
    client.messages.create = async (request) => ({ ...await create(request), usage: usages[client.asked.length - 1] });
    const lines = [];
    const look = createCritic({ client, log: (line) => lines.push(line) });
    await look(reel, { id: 'one' });
    await look(structuredClone(EXAMPLE_STAGE_REEL), { id: 'two' });
    assert.equal(client.asked.length, 3, 'two rounds for the first reel, one for the next');
    assert.ok(client.asked.every((request) => toldOf(request) === toldOf(client.asked[0])), 'the words kept are the same to the byte every time');
    assert.ok(client.asked.every((request) => !JSON.stringify(request.system).includes(JSON.stringify(reel.scenes[0].title))), 'and nothing of any one reel is in them');
    assert.equal(lines[0], 'critic: one 30500 tokens in, 1700 out (stand-in), 6000 of them read back and 6000 newly kept to hand for an hour; 1 faults');
    assert.equal(lines[1], 'critic: two 14000 tokens in, 20 out (stand-in), 6000 of them read back and 0 newly kept to hand; 0 faults');
  });

  it('mends a slip in where its things stand itself, rather than send its pictures back to be put right', async () => {
    // scene 2 of the guide's example, with Reelie sent walking to the gas company, where it stands, as a writer often does
    const slipped = better().map((p, i) => (i === 1 ? { ...p, moves: [...p.moves, { do: 'walk', who: 'reelie', to: 'right', cue: 'sends you a bill' }] } : p));
    const client = standIn([{ faults: ['a'], pictures: slipped }, { faults: ['a'], pictures: better() }]);
    const { raw } = await createCritic({ client })(reel);
    assert.equal(client.asked.length, 1, 'one look, not two');
    assert.deepEqual(raw.scenes[1].picture.moves.at(-1), { do: 'walk', who: 'reelie', to: 'far-right', cue: 'sends you a bill' }, 'Reelie walks to the free spot beside the gas company instead');
    assert.equal(raw.scenes[1].say, reel.scenes[1].say);
  });

  it('leaves the reel as it was when Claude cannot be reached, or the day\'s looks are spent', async () => {
    assert.equal((await createCritic({ client: standIn([new Error('down')]) })(reel)).raw, reel);
    const client = standIn([{ faults: [], pictures: [] }]);
    const look = createCritic({ client, perDay: 1 });
    await look(reel);
    await look(reel);
    assert.equal(client.asked.length, 1);
  });

  /** A recorder that reads every line at once, six seconds each. */
  const record = async (dir) => {
    const r = JSON.parse(readFileSync(join(dir, 'reel.json'), 'utf8'));
    mkdirSync(join(dir, 'audio'), { recursive: true });
    const clips = r.scenes.map((s, i) => ({ text: s.say ?? s.caption, file: `c${i}.mp3`, seconds: 6 }));
    clips.forEach((c) => writeFileSync(join(dir, 'audio', c.file), 'ID3'));
    writeFileSync(join(dir, 'audio', 'manifest.json'), JSON.stringify({ engine: 'pocket', voice: 'peter_yearsley', clips }));
  };

  // 21 to 23 Dec 2026: a look that crashed was let go without a word, so nobody knew for two days that no reel was looked at
  it('a look that crashes is always written in the log, and its reel plays as it was written', async () => {
    const lines = [], critic = async () => { throw new TypeError("Cannot read properties of undefined (reading 'split')"); };
    const reels = new Reels({ store: new DiskStore(join(tmp, 'crashed')), record, critic, log: (line) => lines.push(line), video: async () => {}, picture: async () => Buffer.from('') });
    const made = await reels.create(reel);
    await reels.idle();
    assert.equal((await reels.status(made.id)).state, 'ready');
    assert.deepEqual(lines.filter((line) => line.includes('could not be looked at')), [`${made.id}: its pictures could not be looked at: Cannot read properties of undefined (reading 'split')`]);
  });

  it('looks while Peter records, and the reel that plays has its mended pictures, timed to the voice', async () => {
    const looked = [];
    const critic = async (raw) => { looked.push(raw.title); return { raw: { ...raw, scenes: raw.scenes.map((s, i) => ({ ...s, picture: better()[i] })) }, faults: ['one'] }; };
    const reels = new Reels({ store: new DiskStore(join(tmp, 'a')), record, critic, video: async () => {}, picture: async () => Buffer.from('') });
    const made = await reels.create(reel);
    await reels.idle();
    const kept = await reels.reel(made.id);
    assert.equal(kept.scenes[1].picture.things.at(-1).spot, 'far-left');
    assert.ok(kept.scenes[1].picture.moves.every((m) => typeof m.at === 'number'));
    assert.equal((await reels.status(made.id)).state, 'ready');
    const cards = new Reels({ store: new DiskStore(join(tmp, 'b')), record, critic, pictures: 'cards', video: async () => {}, picture: async () => Buffer.from('') });
    const { format, ...plain } = reel;
    await cards.create({ format, ...plain, scenes: [plain.scenes[0], plain.scenes[3]] });
    await cards.idle();
    assert.deepEqual(looked, [reel.title], 'with the cards, nobody looks');
  });
});
