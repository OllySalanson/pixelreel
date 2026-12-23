// A reel opens on a picture of what it is about: its title over its own first place, not the same dark hills every time
// (strangers I3, 23 Dec 2026), in the player, in its film and in the picture of a link to it.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { showOf } from '../site/js/reels.js';
import { createKit } from '../src/kit.js';
import { titleFoot } from '../src/pictures.js';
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

  it('is the hills for a reel set nowhere, and nothing at all for one that opens on something else', () => {
    assert.equal(openingStage(reelOf({ ...street, place: 'plain' }, { type: 'big', text: '£45' }).scenes), null);
    assert.equal(openingOf(reelOf({ type: 'big', text: '£45' })).over, undefined);
    assert.equal(openingOf({ title: 'A', scenes: [scene(street), title] }), null);
    assert.notEqual(paint(drawn(reelOf(street))), paint(drawn(reelOf({ type: 'big', text: '£45' }))));
  });

  it('has only the title\'s words on it, high up, clear of who stands there', () => {
    const raw = { format: 'pixelreel/1', ...reelOf(street) }, g = drawn(reelOf(street));
    assert.ok(!words(g).some((str) => /Mum|van|Hello/.test(str)), `no label or bubble under the words: ${words(g).join(' | ')}`);
    assert.ok(words(g).some((str) => str.includes('SPRING')));
    const foot = titleFoot(createKit(fakeContext(), {}), openingOf(raw));
    assert.ok(foot < GROUND - 47, `a person's head is 47 rows up, and the words end at row ${foot}`);
    assert.equal(showOf('spring', raw, null).opening.over.place, 'street', 'and the player stands Play under where they end');
  });

  it('leaves every other title as it was, and cannot be asked for by a reel', () => {
    const later = { title: 'A', scenes: [scene({ type: 'big', text: '£45' }), title, scene(street)] };
    const g = fakeContext(); normalizeReel(later).scenes[1].draw(10, createKit(g, {}));
    assert.equal(paint(g), paint(drawn(reelOf({ type: 'big', text: '£45' }))));
    assert.throws(() => normalizeReel({ title: 'A', scenes: [scene({ type: 'title', text: 'A', over: street })] }), /not over/);
  });
});
