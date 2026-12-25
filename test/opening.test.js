// A reel opens on a picture of what it is about: its title over its own first place, not the same dark hills every time
// (strangers I3, 23 Dec 2026), in the player, in its film and in the picture of a link to it.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { showOf } from '../site/js/reels.js';
import { createKit } from '../src/kit.js';
import { samePeople, stageLook, titleFoot } from '../src/pictures.js';
import { normalizeReel, openingOf } from '../src/reel.js';
import { GROUND, openingStage } from '../src/stage.js';
import { fakeContext } from './fake-canvas.js';

const scene = (picture) => ({ title: 'A scene', caption: 'A line of it.', picture });
const title = scene({ type: 'title', text: 'SPRING SERVICE', sub: 'Offer from 1 March' });
const street = { type: 'stage', place: 'street', things: [{ id: 'mum', is: 'woman', label: 'Mum', spot: 'left' }, { id: 'van', is: 'car', label: 'The van', spot: 'right' }, { id: 'sun', is: 'sun', spot: 'far-left', up: true }], moves: [{ do: 'arrive', who: 'van' }, { do: 'say', who: 'mum', text: 'Hello' }] };
const reelOf = (...pictures) => ({ title: 'Spring service', scenes: [title, ...pictures.map(scene)] });
const drawn = (raw, t = 10) => { const g = fakeContext(); normalizeReel(raw).scenes[0].draw(t, createKit(g, {})); return g; };
const words = (g) => g.texts.map((one) => one.str).filter((str) => str.trim());
/** What is painted, as one text, so two pictures can be told apart. */
const paint = (g) => JSON.stringify(g.rects);

describe('what a reel opens on', () => {
  it('is its title over its own first place, just as that scene opens', () => {
    const over = openingStage(reelOf({ type: 'big', text: '£45' }, street).scenes);
    assert.equal(over.place, 'street', 'the first scene that is set somewhere');
    assert.deepEqual(over.things.map((th) => th.id), ['mum'], 'not the van, which comes in later, nor the sun, up where the words are');
    assert.equal(over.things[0].label, 'Mum', 'who she is goes by her label, so she looks the same in the scene itself');
    assert.deepEqual(over.moves, []);
  });

  it('has everybody on it as they are in the reel, with a face, whatever they are dressed for', () => {
    // 24 Dec 2026: a cheesemaker opened his reel as an outline all one colour, his head the green of his shirt, and had a face in the next scene
    const maker = { id: 'maker', is: 'person', wears: 'overalls', label: 'Cheesemaker', spot: 'left' };
    for (const line of ['He stirs the milk.', 'She stirs the milk.']) {
      const raw = reelOf({ ...street, things: [maker], moves: [] });
      raw.scenes[1].say = line;
      const [th] = openingOf(raw).over.things, [seen] = samePeople(raw.scenes.map((s) => s.picture), raw.scenes.map((s) => s.say ?? s.caption))[1].things;
      assert.equal(th.is, line[0] === 'H' ? 'man' : 'woman');
      assert.deepEqual(stageLook(th), stageLook(seen), 'and the same somebody');
    }
    assert.equal(openingOf(reelOf({ ...street, things: [{ ...maker, wears: undefined, label: 'You' }], moves: [] })).over.things[0].is, 'person', 'an outline of nobody in particular stays one');
  });

  it('is the hills for a reel set nowhere, and nothing at all for one that opens on something else', () => {
    const later = { ...street, place: 'park' }, chosen = (scene) => openingStage([{ picture: { type: 'title', text: 'A', scene } }, { picture: street }, { picture: later }]).place;
    assert.deepEqual([chosen(3), chosen(undefined), chosen(1), chosen(9)], ['park', street.place, street.place, street.place]);
    assert.equal(openingStage(reelOf({ ...street, place: 'plain' }, { type: 'big', text: '£45' }).scenes), null);
    assert.equal(openingOf(reelOf({ type: 'big', text: '£45' })).over, undefined);
    assert.equal(openingOf({ title: 'A', scenes: [scene(street), title] }), null);
    assert.notEqual(paint(drawn(reelOf(street))), paint(drawn(reelOf({ type: 'big', text: '£45' }))));
  });

  it('shows a day on its calendar only where the title names it too: "Ends 17 January" stood over a 1 (24 Dec 2026)', () => {
    const pays = { ...street, things: [{ id: 'day', is: 'calendar', label: '1 January', spot: 'left' }], moves: [] };
    const label = (sub) => openingStage([{ picture: { type: 'title', text: 'PULSE GYM', sub } }, { picture: pays }]).things[0].label;
    assert.deepEqual([label('Ends 17 January 2027'), label(undefined), label('Pay by 1 January')], [undefined, undefined, '1 January']);
  });

  it('has only the title\'s words on it, high up, clear of who stands there', () => {
    const raw = { format: 'pixelreel/1', ...reelOf(street) }, g = drawn(reelOf(street));
    assert.ok(!words(g).some((str) => /Mum|van|Hello/.test(str)), `no label or bubble under the words: ${words(g).join(' | ')}`);
    assert.ok(words(g).some((str) => str.includes('SPRING')));
    const foot = titleFoot(createKit(fakeContext(), {}), openingOf(raw));
    assert.ok(foot < GROUND - 47, `a person's head is 47 rows up, and the words end at row ${foot}`);
    assert.equal(showOf('spring', raw, null).opening.over.place, 'street', 'and the player stands Play under where they end');
  });

  it('is seen from further off where something is so tall that the words would lie across it', () => {
    // "A country?" was printed over the map of the country, and could hardly be read (25 Dec 2026)
    const map = { rows: Array(26).fill('t'.repeat(17)) }, long = 'Built after 1967';
    const at = (spot, { is = 'map-here', sub = long, more = [] } = {}) => {
      const raw = { ...reelOf({ ...street, things: [{ id: 'it', is, spot, ...(is === 'woman' ? {} : { size: 'big' }) }, ...more], moves: [{ do: 'pulse', on: 'it' }] }), drawings: { 'map-here': map } };
      raw.scenes[0] = scene({ type: 'title', text: 'TOWNS', sub });
      const g = drawn(raw), px = createKit(fakeContext(), {}), sizes = g.transforms.filter(([what, k]) => what === 'scale' && k < 1).map(([, k]) => k);
      return { size: sizes[0] ?? 1, foot: titleFoot(px, openingOf(raw)) };
    };
    const { size, foot } = at('middle'), top = GROUND - 26 * 4 * size;
    assert.ok(size < 1 && top >= foot - 4, `the words end at row ${foot}, and the map begins at row ${top}`);
    assert.ok(size > 0.6, 'and is no smaller than it need be');
    assert.equal(at('middle', { more: [{ id: 'mum', is: 'woman', spot: 'left' }] }).size, size, 'whoever stands by it is as big beside it as ever');
    assert.equal(at('far-left').size, 1, 'the words are nowhere near it there');
    for (const spot of ['left', 'middle', 'right']) assert.equal(at(spot, { is: 'woman' }).size, 1, 'nobody is made smaller: a head is clear of the words');
  });

  it('never stands still for long while its line is said, and holds still for whoever asks for less motion', () => {
    // a mum on a phone took it for stuck: 4 to 6 seconds of nothing in ten reels of twelve (23 Dec 2026)
    const alone = reelOf({ ...street, place: 'home', things: [{ id: 'cup', is: 'mug', spot: 'middle' }], moves: [{ do: 'pulse', on: 'cup' }] });
    const crowd = reelOf({ ...street, place: 'home', things: [{ id: 'mum', is: 'woman', spot: 'left' }, { id: 'cup', is: 'mug', spot: 'middle' }, { id: 'lad', is: 'boy', spot: 'right' }], moves: [{ do: 'pulse', on: 'cup' }] });
    for (const raw of [alone, crowd]) {
      const all = (t) => { const g = drawn(raw, t); return JSON.stringify([g.rects, g.texts, g.transforms]); };
      let since = 0, longest = 0;
      for (let t = 0.1; t < 8; t += 0.1) { if (all(t) !== all(t - 0.1)) since = t; longest = Math.max(longest, t - since); }
      assert.ok(longest < 2, `nothing moves for ${longest.toFixed(1)} seconds`);
      const held = (t) => { const g = fakeContext(); normalizeReel(raw).scenes[0].draw(t, Object.assign(createKit(g, {}), { still: true })); return paint(g); };
      assert.equal(held(4), held(6.3), 'and with less motion asked for, it does stand still');
    }
  });

  it('brings its people and things on one after another, and all of them are there when it is held still', () => {
    const raw = reelOf({ ...street, place: 'home', things: ['far-left', 'left', 'right'].map((spot, i) => ({ id: `t${i}`, is: ['woman', 'mug', 'boy'][i], spot })), moves: [{ do: 'pulse', on: 't1' }] });
    const at = (t, still) => { const g = fakeContext(); normalizeReel(raw).scenes[0].draw(t, Object.assign(createKit(g, {}), { still })); return new Set([36, 98, 222].filter((x) => g.rects.some((r) => r.c === 'rgba(0,0,0,0.25)' && r.h === 2 && Math.abs(r.x + r.w / 2 - x) < 3))); };
    assert.deepEqual([...at(0.8)], [36], 'the first at once');
    assert.deepEqual([...at(1.7)], [36, 98], 'then the next');
    assert.deepEqual([...at(3)], [36, 98, 222], 'and all of them well inside its line');
    assert.equal(at(4, true).size, 3);
  });

  it('goes slowly by, the place behind less than who stands in front, who stay inside the picture', () => {
    const things = [{ id: 'mum', is: 'woman', spot: 'far-left' }, { id: 'lad', is: 'boy', spot: 'right' }], raw = reelOf({ ...street, things, moves: [{ do: 'pulse', on: 'lad' }] });
    const moved = (t) => drawn(raw, t).transforms.filter(([what, , y]) => what === 'translate' && y === 0).map(([, x]) => x);
    const [place, people] = moved(9.9);
    assert.ok(people > place && place > 5, `the people ${people} along, the place ${place}: they are nearer`);
    const boy = 222 + 25 + people;
    assert.ok(boy < 320, `the boy on the right is still in the picture (${boy})`);
    for (let t = 1; t < 10; t += 1) assert.ok(moved(t).at(-1) - moved(t - 1).at(-1) <= 5, 'slowly, with no jump');
    const second = (t) => { const g = fakeContext(); normalizeReel(raw).scenes[1].draw(t, createKit(g, {})); return g.transforms; };
    assert.deepEqual(second(9.9), second(4), 'and only in the picture it opens on');
  });

  it('leaves every other title as it was, and cannot be asked for by a reel', () => {
    const later = { title: 'A', scenes: [scene({ type: 'big', text: '£45' }), title, scene(street)] };
    const g = fakeContext(); normalizeReel(later).scenes[1].draw(10, createKit(g, {}));
    assert.equal(paint(g), paint(drawn(reelOf({ type: 'big', text: '£45' }))));
    assert.throws(() => normalizeReel({ title: 'A', scenes: [scene({ type: 'title', text: 'A', over: street })] }), /not over/);
  });
});
