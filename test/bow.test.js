import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fakeContext } from './fake-canvas.js';
import { BOW_LASTS, castOf, LOW_STAGE, paintBow, STAGE } from '../site/js/bow.js';
import { youAs } from '../site/js/looks.js';
import { rowOf } from '../site/js/making.js';
import { createKit } from '../src/kit.js';

const scene = (things, say = 'Here it is.') => ({ title: 'One', caption: say, say, picture: { type: 'stage', place: 'outside', things } });
const thing = (is, more = {}) => ({ id: more.id ?? is, is, spot: 'left', ...more });

describe('the end of a reel', () => {
  it('brings back everybody and everything that was in it, once each, in the order they came on', () => {
    const cast = castOf({ scenes: [
      { title: 'It', caption: 'It.', picture: { type: 'title', text: 'It' } },
      scene([thing('house'), thing('reelie'), thing('person', { id: 'you', label: 'You' })]),
      scene([thing('woman', { id: 'mum', label: 'Mum' }), thing('house')]),
      scene([thing('car'), thing('woman', { id: 'mum', label: 'Mum again' })])
    ] });
    assert.equal(cast.length, 3, 'a house, Mum and a car: not Reelie, who is there anyway, nor an outline of nobody');
    assert.deepEqual(cast.map(({ scenes }) => scenes), [2, 2, 1]);
    assert.ok(cast[1].colours.S && cast[1].colours.H, 'Mum with her own skin and hair');
    assert.ok(cast.every(({ rows }) => /[^.]/.test(rows[0]) && /[^.]/.test(rows.at(-1))), 'each stands on the stage, with nothing empty under it');
  });

  it('brings back whoever is watching with the rest, once they have said which one they are', () => {
    const reel = { scenes: [scene([thing('house'), thing('person', { id: 'you', label: 'You' })]), scene([thing('person', { id: 'you', label: 'You', wears: 'chef' })])] };
    assert.equal(castOf({ scenes: reel.scenes.slice(0, 1) }, youAs('nobody')).length, 1, 'an outline of nobody does not');
    const [, you] = castOf(reel, youAs('raj'));
    assert.equal(you.scenes, 2, 'once, though they changed');
    assert.deepEqual(you.colours, youAs('raj')(null).colours);
    assert.ok(you.rows.every((row) => youAs('raj')(null).rows.some((whole) => whole.includes(row))), 'as they were first seen');
  });

  it('draws a reel\'s own drawings, and the icons of a plain card', () => {
    const rows = ['rr', 'rr'];
    const cast = castOf({ drawings: { widget: { rows, says: 'a widget', colours: { r: '#c00' } } }, scenes: [scene([thing('widget')]), { title: 'A', caption: 'A.', picture: { type: 'icons', items: [{ icon: 'clock', label: 'Time' }] } }] });
    assert.deepEqual(cast.map((one) => one.rows)[0], rows);
    assert.equal(cast.length, 2);
    assert.deepEqual(castOf({ scenes: [{ title: 'A', caption: 'A.' }] }), [], 'none in a reel with no pictures, and Reelie bows alone');
  });

  it('keeps those in the most scenes where there is not room for all', () => {
    const wide = ['house', 'car', 'tree', 'bus', 'boat', 'plane', 'sun', 'cloud', 'clock', 'book', 'phone', 'key'];
    const cast = castOf({ scenes: [...wide.map((is) => scene([thing(is)])), scene([thing('key')])] });
    assert.ok(cast.length < wide.length && rowOf(cast).row.length === cast.length, 'all of them fit');
    assert.equal(cast.at(-1).scenes, 2, 'the one seen twice is there, though it came last');
  });

  it('writes what it taught, and has them all on by the time it rests, as it is from the first held still', () => {
    const cast = castOf({ scenes: [scene([thing('house'), thing('car')])] });
    const drawn = (t, more = {}) => { const g = fakeContext(); paintBow(createKit(g), { t, cast, words: 'Heat rises.', ...more }); return g; };
    assert.ok(drawn(0).texts.some(({ str }) => str === 'Heat rises.'), 'from the first: nobody waits to read it');
    assert.ok(!drawn(0, { words: '' }).texts.length);
    assert.ok(drawn(BOW_LASTS, { words: '' }).rects.some((r) => r.y === LOW_STAGE && r.w === 320), 'with none, they stand lower, under what the page says');
    const many = castOf({ scenes: [scene(['house', 'car', 'tree', 'bus', 'boat'].map(thing))] }), low = fakeContext();
    paintBow(createKit(low), { t: BOW_LASTS, cast: many });
    assert.ok(low.rects.filter((r) => r.w === 2 && r.h === 2 && r.y > 100).every((r) => r.x >= 34 && r.x + 2 <= 286), 'and clear of the full screen key, which is down there with them');
    // what stands on the stage: pictures are drawn two picture pixels to one, and stars are not
    const on = (g) => g.rects.filter((r) => r.x >= 0 && r.x < 320 && r.w === 2 && r.h === 2 && r.y > 76 && r.y < STAGE).map(({ x, y, w, h }) => [x, y, w, h].join());
    assert.ok(on(drawn(BOW_LASTS)).length > 20);
    assert.deepEqual(on(drawn(BOW_LASTS)), on(drawn(0, { still: true })), 'the same picture');
    assert.ok(on(drawn(0.5)).length < on(drawn(BOW_LASTS)).length, 'they walk on');
  });

  it('has nobody back on at the end of any reel but one of the site\'s own questions, unchanged: there it is the reel\'s own pictures, or plain, as before there was a bow', () => {
    const watch = readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8');
    assert.match(watch, /\n {4}const theirs = !moment\.plays \|\| play\.changed \|\| root\.querySelector\('\.reel-end \.reel-by'\)/);
    assert.match(watch, /\n {4}const after = theirs \? note \?\? \(film \? lastStrip\(\{ player, show, words: play\.changed \? '' : sky \}\) : undefined\) : windUpThen\(bow, \{/, 'only a letter with what it comes to on it (letterend.js), or the reel\'s own pictures on their film (laststrip.js), and where it is neither, none (player.js)');
    assert.match(watch, /\n {4}if \(taught && \(!theirs \|\| note \|\| \(film && !play\.changed\)\)\) end\.over = /, 'and what it taught is said in words, not hidden for a picture that is not there');
    assert.equal(watch.split('paintBow(').length, 2, 'drawn nowhere else');
  });
});
