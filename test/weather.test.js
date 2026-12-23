// A scene stands in the weather it is about (service/weather.mjs), as the bank hands a reel its places (placesFilled).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createBank, placesFilled } from '../service/bank.mjs';
import { reelFromData } from '../src/format.js';

const bank = createBank();
const scene = (place, caption, things, moves = [], more = {}) => ({ title: 'Now', caption, say: caption, picture: { type: 'stage', place, things: things.map((th, i) => ({ id: `t${i}`, spot: ['left', 'middle', 'right'][i], ...th })), moves }, ...more });
const filled = (...scenes) => placesFilled({ format: 'pixelreel/1', title: 'Weather', scenes }, bank).raw;
const stands = (...args) => filled(scene(...args)).scenes[0].picture.place;
const you = { is: 'person', label: 'You' }, house = { is: 'house', label: 'Home' }, cloud = { is: 'cloud' }, sun = { is: 'sun', up: true };
const rain = { do: 'fall', what: 'rain' }, snow = { do: 'fall', what: 'snow' };

describe('the weather of a scene', () => {
  it('is snow where the scene is about snow, ice or the cold', () => {
    assert.equal(stands('outside', 'Happy on ice.', [{ is: 'penguin', label: 'Penguin' }]), 'snowfield');
    assert.equal(stands('outside', 'Thick fur keeps it warm.', [{ is: 'polar bear' }]), 'snowfield');
    assert.equal(stands('outside', 'Blocks were cut and dragged.', [{ is: 'horse' }, { is: 'pond', label: 'Frozen lake' }]), 'snowy-forest');
    assert.equal(stands('outside', 'Even cold air holds some heat.', [{ is: 'heat-pump' }, house]), 'snowy-forest');
    assert.equal(stands('park', 'Flakes come down.', [you], [snow]), 'snowy-forest');
    assert.equal(stands('street', 'Cold, snowy winters.', [you]), 'snowy-street');
  });

  it('is a grey sky where it rains or storms, and night where it is night', () => {
    assert.equal(stands('outside', 'Count the seconds.', [{ is: 'cloud', label: 'Storm', up: true }, you]), 'moorland');
    assert.equal(stands('outside', 'Lightning is hot, but quick.', [you]), 'moorland');
    assert.equal(stands('outside', 'Worn away.', [{ is: 'mountain' }, { ...cloud, up: true }], [{ ...rain, on: 't1' }]), 'moorland');
    assert.equal(stands('park', 'At night, the pores close.', [{ is: 'tree' }]), 'night');
    assert.equal(stands('street', 'At night, families walk about.', [you]), 'night');
  });

  it('stays fine where the sun is out, or only a word is like the weather', () => {
    for (const [caption, things, moves] of [
      ['Sun behind you, rain in front.', [you], [rain]], ['Water rises and falls again.', [sun, cloud], [{ ...rain, on: 't1' }]], ['Freckles fade in winter, and darken in summer.', [you]],
      ['A rocket thundered into the sky.', [{ is: 'rocket' }]], ['The lightning cable charges it.', [{ is: 'phone' }]], ['Why the Moon is out in the daytime, not only at night.', [you]],
      ['One lives in the snow, one in the desert.', [{ is: 'polar bear' }, { is: 'cactus' }]], ['Rice grows in the rains, wheat in winter.', [{ is: 'plant-pot' }]], ['A cold drink.', [you]]
    ]) assert.equal(stands('outside', caption, things, moves), 'outside', caption);
    assert.equal(filled({ ...scene('outside', 'They kept the food.', [house]), say: 'It fed them all through the winter.' }).scenes[0].picture.place, 'outside', 'what is only said may name it in passing');
    for (const place of ['farmyard', 'sea', 'plain', 'night']) assert.equal(stands(place, 'It snows.', [you], [snow]), place, 'a setting chosen for itself');
  });

  it('is that of the whole reel where a scene names none', () => {
    const told = (title, ...args) => placesFilled({ format: 'pixelreel/1', title, scenes: [scene(...args)] }, bank).raw.scenes[0].picture.place;
    assert.equal(told('Why phones die in the cold', 'outside', 'It switches off to protect itself.', [{ is: 'phone' }]), 'snowy-forest');
    assert.equal(told('Why thunder follows lightning', 'outside', 'A shout takes time to reach you.', [you]), 'moorland');
    assert.equal(told('Why thunder follows lightning', 'outside', 'It is a sunny day again.', [you]), 'outside', 'but its own words come first');
    assert.equal(told('Why rainbows follow rain', 'outside', 'Look up.', [you]), 'outside');
    assert.equal(told('Why phones die in the cold', 'kitchen', 'Warm it gently.', [{ is: 'phone' }]), 'kitchen');
  });

  it('takes a house out of the living room into its weather', () => {
    assert.equal(stands('home', 'Snow on the roof.', [house]), 'snowy-forest');
    assert.equal(stands('home', 'Your bill comes.', [house]), 'home', 'layout.mjs puts it outdoors');
    assert.equal(stands('home', 'Close the door on a cold day.', [you, { is: 'sofa' }]), 'home', 'a room is a room in any weather');
  });

  it('never has rain or snow fall from the ceiling of a room', () => {
    const falls = (...args) => filled(scene(...args)).scenes[0].picture.moves;
    assert.deepEqual(falls('home', 'Meltwater drips below.', [you, { is: 'fridge', label: 'Ice box' }], [rain]), [{ ...rain, on: 't1' }], 'it runs from the ice box');
    assert.deepEqual(falls('bedroom', 'It starts with a chill.', [you], [snow, { do: 'shake', who: 't0' }]), [{ do: 'shake', who: 't0' }]);
    assert.deepEqual(falls('bathroom', 'Rinse it.', [you, { is: 'tap' }], [{ ...rain, on: 't1' }]), [{ ...rain, on: 't1' }], 'from a tap is no weather');
    assert.deepEqual(falls('outside', 'It rains.', [you], [rain]), [rain]);
  });

  it('hands the reel the setting, so it plays, and changes nothing where the bank has none or the reel no room', () => {
    const given = { format: 'pixelreel/1', title: 'Cold', scenes: [scene('outside', 'Cold ground keeps the snow.', [{ is: 'tree' }], [{ do: 'pulse', on: 't0' }]), scene('outside', 'It snows.', [you], [snow]), scene('outside', 'A fine day.', [you], [{ do: 'pulse', on: 't0' }])] };
    const { raw, found, unplaced } = placesFilled(given, bank);
    assert.deepEqual([raw.scenes.map((one) => one.picture.place), found, unplaced], [['snowy-forest', 'snowy-forest', 'outside'], ['snowy-forest'], []]);
    assert.ok(reelFromData(raw));
    assert.equal(given.scenes[1].picture.place, 'outside', 'the reel given is not changed');
    assert.deepEqual([placesFilled(given, createBank([])).raw, placesFilled(given, createBank([])).unplaced], [given, []]);
    const full = { ...given, scenes: [...['farmyard', 'laboratory', 'moorland', 'bathroom'].map((place) => scene(place, 'Here.', [you])), given.scenes[1]] };
    assert.deepEqual([placesFilled(full, bank).raw.scenes.at(-1).picture.place, placesFilled(full, bank).unplaced], ['outside', []]);
  });
});
