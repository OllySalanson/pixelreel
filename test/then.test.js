// A film of long ago shows nothing that came later (service/then.mjs), as the bank hands a reel its pictures (fill).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createBank, fill } from '../service/bank.mjs';
import { CAME_LATER, yearsOf } from '../service/then.mjs';
import { reelFromData } from '../src/format.js';
import { ICONS } from '../src/icons.js';
import { THINGS } from '../src/library.js';
import { PLACES } from '../src/stage.js';

const bank = createBank();
const scene = (say, place, ...things) => ({ title: 'Then', caption: 'By the water.', say, picture: { type: 'stage', place, things: things.map((is, i) => ({ id: `t${i}`, is, spot: ['left', 'right'][i], label: 'Then' })), moves: [{ do: 'pulse', on: 't0' }] } });
const film = (...scenes) => ({ format: 'pixelreel/1', title: 'Then', scenes });
/** What stands in each scene of a film once the bank has handed it its pictures: its place, then its things. */
const shown = (raw, options) => { const out = fill(raw, bank, options).raw; assert.ok(reelFromData(out)); return out.scenes.map(({ picture }) => [picture.place, ...picture.things.map((thing) => thing.is)]); };

describe('a film of long ago', () => {
  it('has a sailing ship for a ship, and no crane, bus or tower block', () => {
    // 24 Dec 2026: the slave ships of 1787 were our steamer, and Boudicca burned three blocks of glass towers
    assert.deepEqual(shown(film(scene('From 1787, campaigners gathered evidence about the slave ships.', 'harbour-quay', 'ship'))), [['sea', 'sailing-ship']]);
    assert.deepEqual(shown(film(scene('In 1831 he joined a ship called the Beagle.', 'open-ocean', 'ship'))), [['sea', 'sailing-ship']]);
    assert.deepEqual(shown(film(scene('They burned three Roman towns to the ground.', 'plain', 'city-skyline'))), [['plain', 'village']]);
    assert.deepEqual(shown(film(scene('In 1888 the police questioned lots of people.', 'london-street', 'lantern'))), [['market-town', 'lantern']]);
    assert.deepEqual(shown(film(scene('Then in 1838 he read a book that gave him the answer.', 'home-study', 'book'))), [['library-room', 'book']]);
    assert.deepEqual(shown(film(scene('In 48 BC Caesar sailed to Egypt.', 'harbour-quay', 'ship'))), [['sea', 'galley-ship']]);
  });

  it('goes on in the year it last said', () => {
    const plague = film(scene('In 1347 it came by sea.', 'plain', 'rat'), scene('Ports made ships wait before landing.', 'harbour-quay', 'ship'), scene('Today, a doctor can cure it.', 'harbour-quay', 'ship'), scene('In 1948 the Windrush docked.', 'harbour-quay', 'ship'));
    assert.deepEqual(yearsOf(plague), [1347, 1347, null, 1948]);
    assert.deepEqual(shown(plague).slice(1), [['sea', 'sailing-ship'], ['harbour-quay', 'ship'], ['harbour-quay', 'ship']]);
  });

  it('is so after the critic too, whatever stood there before', () => {
    const first = fill(film(scene('They burned the Roman town.', 'plain', 'village')), bank).raw;
    first.scenes[0].picture.things[0].is = 'city-skyline';
    assert.deepEqual(shown(first, { chosen: true }), [['plain', 'village']]);
  });

  it('leaves a film of now, of steam or of no year as it is', () => {
    assert.deepEqual(shown(film(scene('Lloyd\'s began in 1688, in a coffee house.', 'plain', 'coffee'), scene('Ships pay it a little each, and it pays for the one that sinks.', 'harbour-quay', 'ship')))[1], ['harbour-quay', 'ship'], 'told of now');
    for (const say of ['The Titanic sank in 1912.', 'A ship is mostly empty space.', 'In 1838 a steamship crossed in fifteen days.', 'It can carry 1500 people.', 'Today it is a port.', 'On D-Day, in 1944, they crossed the sea.']) assert.deepEqual(shown(film(scene(say, 'harbour-quay', 'ship'))), [['harbour-quay', 'ship']], say);
  });

  it('is not one of now that says how much or how many', () => {
    // a number was a year, so what is owed this month sent an office back to a library, and the Titanic became a sailing ship (24 Dec 2026)
    for (const [say, place, ...things] of [['You must pay £1200 by Friday.', 'office', 'mug'], ['Rent here is £1800 a month.', 'london-street', 'house'], ['It can carry 1500 containers.', 'harbour-quay', 'container-ship'], ['Ring 1300 555 018 if you are stuck.', 'home-study', 'mug']]) assert.deepEqual(shown(film(scene(say, place, ...things)))[0], [place, ...things], say);
    assert.deepEqual(shown(film(scene('The Titanic sank in 1912.', 'open-ocean', 'ship'), scene('About 1500 died that night.', 'open-ocean', 'ship')))[1], ['open-ocean', 'ship']);
  });

  it('leaves a picture the reel brought itself', () => {
    const own = { ...film(scene('In 1620 the Mayflower sailed.', 'plain', 'ship-of-mine')), drawings: { 'ship-of-mine': { rows: ['kkkkkkkk', 'kbbbbbbk', 'kbbbbbbk', 'kbbbbbbk', 'kbbbbbbk', 'kbbbbbbk', 'kbbbbbbk', 'kkkkkkkk'] } } };
    assert.equal(fill(own, bank).raw.scenes[0].picture.things[0].is, 'ship-of-mine');
  });

  it('has a picture of all that stood there before', () => {
    const drawn = (name) => Object.hasOwn(THINGS, name) || Object.hasOwn(ICONS, name) || bank.find(name)?.name === name, place = (name) => Object.hasOwn(PLACES, name) || bank.findPlace(name)?.name === name;
    for (const [name, { from, before, ancient }] of Object.entries(CAME_LATER.things)) { assert.ok(from > 1500 && drawn(name) && drawn(before), name); if (ancient) assert.ok(drawn(ancient), ancient); }
    for (const [name, { before }] of Object.entries(CAME_LATER.places)) assert.ok(place(name) && place(before), name);
  });
});
