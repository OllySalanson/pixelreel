// Where a visitor is (site/js/place.js): guessed at no cost from the browser, chosen from a list, and sent with every reel.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ANYWHERE, chosenPlace, countryOf, currentPlace, guessPlace, isPlace, NATIONS, placeHeaders, placeList, placeLabel, placeMatches, placeName, shortName } from '../site/js/place.js';
import { ZONES } from '../site/js/zones.js';

/** A device's storage, as localStorage is. */
const storageOf = (kept = {}) => ({ getItem: (key) => kept[key] ?? null, setItem: (key, value) => { kept[key] = String(value); } });

describe('the time zones of every country (zones.js)', () => {
  it('is made by npm run zones, and has every country by its code, with its zones by every name a browser gives them', () => {
    assert.match(readFileSync(new URL('../site/js/zones.js', import.meta.url), 'utf8'), /^\/\/ Made by npm run zones \(scripts\/zones\.mjs\) from the time zone database \d{4}[a-z]: do not change it by hand\./);
    const countries = Object.keys(ZONES);
    assert.ok(countries.length >= 240, `${countries.length} countries`);
    for (const country of countries) {
      assert.match(country, /^[A-Z]{2}$/);
      assert.match(ZONES[country], /^[A-Za-z0-9_+\-/]+( [A-Za-z0-9_+\-/]+)*$/, country);
      assert.notEqual(placeName(country), country, `${country} has a name`);
    }
    const all = countries.flatMap((country) => ZONES[country].split(' '));
    assert.equal(new Set(all).size, all.length, 'each zone in one country');
    for (const [zone, country] of [['Europe/London', 'GB'], ['Europe/Belfast', 'GB'], ['America/New_York', 'US'], ['America/Indianapolis', 'US'], ['America/Indiana/Indianapolis', 'US'], ['Asia/Kolkata', 'IN'], ['Asia/Calcutta', 'IN'], ['Europe/Kyiv', 'UA'], ['Europe/Kiev', 'UA'], ['Asia/Ho_Chi_Minh', 'VN'], ['Asia/Saigon', 'VN'], ['America/Buenos_Aires', 'AR'], ['Australia/Sydney', 'AU'], ['Pacific/Auckland', 'NZ'], ['Europe/Dublin', 'IE'], ['Africa/Lagos', 'NG'], ['Europe/Jersey', 'JE']]) {
      assert.equal(guessPlace({ zone }), country, zone);
    }
  });

  it('knows the name of every time zone this machine knows (Intl), but those that are in no country', () => {
    const missing = Intl.supportedValuesOf('timeZone').filter((zone) => !guessPlace({ zone }) && !/^(Etc|UTC|GMT|Antarctica)|^[A-Z]{3,4}\d?([A-Z]{3})?$/.test(zone));
    assert.deepEqual(missing, []);
  });
});

describe('where a visitor is', () => {
  it('is a country by its code, or one of the UK\'s four nations', () => {
    for (const place of ['GB', 'US', 'FR', 'GB-ENG', 'GB-SCT', 'GB-WLS', 'GB-NIR']) assert.equal(isPlace(place), true, place);
    for (const not of ['UK', 'gb', 'GB-XYZ', 'US-CA', 'XX', '', null, undefined, 12, ANYWHERE]) assert.equal(isPlace(not), false, String(not));
    assert.deepEqual(Object.values(NATIONS), ['England', 'Scotland', 'Wales', 'Northern Ireland']);
    assert.equal(countryOf('GB-SCT'), 'GB');
    assert.equal(countryOf('FR'), 'FR');
  });

  it('is guessed from the browser\'s time zone, then its languages, and never as a nation', () => {
    assert.equal(guessPlace({ zone: 'Europe/London', languages: ['en-US'] }), 'GB', 'the time zone before the languages');
    assert.equal(guessPlace({ zone: 'UTC', languages: ['fr', 'de-AT', 'en-GB'] }), 'AT', 'the first language to name a country');
    assert.equal(guessPlace({ zone: null, languages: ['en-GB'] }), 'GB');
    assert.equal(guessPlace({ zone: 'Not/AZone', languages: ['en', 'not a tag', 'pt-ZZ'] }), null, 'nothing it knows: no guess');
    assert.equal(guessPlace(), null);
  });

  it('has a name, and a short one for the bar', () => {
    assert.equal(placeName('GB'), 'United Kingdom');
    assert.equal(placeName('GB-SCT'), 'Scotland');
    assert.equal(placeName('CI'), 'Côte d’Ivoire');
    assert.deepEqual(['GB', 'US', 'FR', 'GB-ENG', 'GB-NIR', 'NL'].map(shortName), ['UK', 'US', 'France', 'England', 'N. Ireland', 'Netherlands']);
    for (const country of Object.keys(ZONES)) assert.ok(shortName(country).length <= 12, `${country}: ${shortName(country)}`);
  });

  // access hunt F7, 18 Dec 2026: the bar showed UK and was named "Your country: United Kingdom. Change it", so "Click UK" did nothing
  it('names the buttons that open the list starting with the words they show, the whole name after', () => {
    assert.equal(placeLabel('GB'), 'UK: your country, United Kingdom. Change it');
    assert.equal(placeLabel('FR'), 'France: your country. Change it', 'a name said once');
    assert.equal(placeLabel(ANYWHERE), 'Anywhere: your country. Change it');
    assert.equal(placeLabel('GB-NIR', { inMenu: true }), 'Your country: N. Ireland, Northern Ireland. Change it', 'the menu shows Your country over it');
    for (const place of [ANYWHERE, ...placeList().map((one) => one.place)]) {
      const short = place === ANYWHERE ? 'Anywhere' : shortName(place);
      assert.ok(placeLabel(place).startsWith(`${short}:`), place);
      assert.ok(placeLabel(place, { inMenu: true }).startsWith(`Your country: ${short}`), place);
    }
  });

  it('is what was chosen on this device, else the guess, else Anywhere, and goes with every reel asked for', () => {
    assert.equal(chosenPlace(storageOf({ 'pixelreel-place': 'GB-WLS' })), 'GB-WLS');
    assert.equal(chosenPlace(storageOf({ 'pixelreel-place': 'anywhere' })), ANYWHERE);
    assert.equal(chosenPlace(storageOf({ 'pixelreel-place': '<b>' })), null, 'nothing it does not know');
    assert.equal(chosenPlace(storageOf()), null);
    assert.equal(chosenPlace({ getItem: () => { throw new Error('private browsing'); } }), null);
    assert.equal(currentPlace(storageOf({ 'pixelreel-place': 'GB-NIR' })), 'GB-NIR');
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    assert.equal(currentPlace(storageOf()), guessPlace({ zone, languages: globalThis.navigator?.languages ?? [] }) ?? ANYWHERE);
    assert.deepEqual(placeHeaders(storageOf({ 'pixelreel-place': 'FR' })), { 'x-reel-place': 'FR', 'x-reel-zone': zone });
  });

  it('is chosen from every country in the order of their names, the UK\'s nations under it, found by a word of its name, its code or another name for it', () => {
    const list = placeList();
    assert.equal(list.length, Object.keys(ZONES).length + 4);
    const uk = list.findIndex((one) => one.place === 'GB');
    assert.deepEqual(list.slice(uk, uk + 5).map((one) => one.name), ['United Kingdom', 'England', 'Scotland', 'Wales', 'Northern Ireland']);
    assert.ok(list.slice(uk + 1, uk + 5).every((one) => one.nation));
    assert.equal(list[0].name, 'Afghanistan');
    const found = (typed) => list.filter((one) => placeMatches(one, typed)).map((one) => one.place);
    assert.deepEqual(found('scot'), ['GB-SCT']);
    assert.ok(found('uk').includes('GB'));
    assert.ok(found('Britain').includes('GB'));
    assert.ok(found('usa').includes('US'));
    assert.ok(found('states').includes('US'), 'a later word of its name');
    assert.deepEqual(found('cote'), ['CI'], 'without its accents');
    assert.deepEqual(found('united k'), ['GB'], 'words typed together');
    assert.deepEqual(found('zzz'), []);
    assert.equal(found('').length, list.length);
  });
});
