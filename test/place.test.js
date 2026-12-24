// Where a visitor is (site/js/place.js): guessed at no cost from the browser, chosen from a list, and sent with every reel.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ANYWHERE, chosenPlace, countryOf, currentPlace, guessPlace, isPlace, NATIONS, placeHeaders, placeList, placeLabel, placeMatches, placeName, placesFound, shortName, showCosts } from '../site/js/place.js';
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
    assert.equal(placeLabel('GB'), 'Your country: UK, United Kingdom. Change it');
    assert.equal(placeLabel('FR'), 'Your country: France. Change it', 'a name said once');
    assert.equal(placeLabel(ANYWHERE), 'Your country: Anywhere. Change it');
    for (const place of [ANYWHERE, ...placeList().map((one) => one.place)]) assert.ok(placeLabel(place).startsWith(`Your country: ${place === ANYWHERE ? 'Anywhere' : shortName(place)}`), place);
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
    assert.deepEqual(placeHeaders(storageOf({ 'pixelreel-place': 'US' })), { 'x-reel-place': 'US', 'x-reel-zone': zone });
    assert.deepEqual(placeHeaders(storageOf({ 'pixelreel-place': 'FR' })), { 'x-reel-place': 'FR', 'x-reel-zone': zone, 'x-reel-count': 'off' }, 'where they would have to be asked before they are counted');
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

  // people hunt F2, 18 Dec 2026: "UK" showed Ukraine, United Kingdom, in that order, so a quick press on the top line chose Ukraine
  it('puts first the place whose code or short name was typed, then those whose name starts with it, then the rest', () => {
    const list = placeList(), found = (typed) => placesFound(list, typed).map((one) => one.place);
    assert.deepEqual(found('UK'), ['GB', 'UA']);
    assert.deepEqual(found('uk '), ['GB', 'UA'], 'whatever the letters and spaces');
    assert.equal(found('US')[0], 'US');
    assert.equal(found('USA')[0], 'US');
    assert.equal(found('UAE')[0], 'AE');
    assert.equal(found('DE')[0], 'DE', 'Germany, by its code, above Denmark');
    assert.deepEqual(found('GB'), ['GB', 'GB-ENG', 'GB-SCT', 'GB-WLS', 'GB-NIR'], 'the UK, then its nations, as the list has them');
    assert.equal(found('Niger')[0], 'NE', 'a whole name above a longer one it starts');
    assert.deepEqual(found('Ireland'), ['IE', 'GB-NIR']);
    const guinea = found('Guinea');
    assert.equal(guinea[0], 'GN');
    assert.ok(guinea.indexOf('GW') < guinea.indexOf('GQ'), 'a name that starts with it above one with it later');
    assert.deepEqual(found('').map((place) => place), list.map((one) => one.place), 'nothing typed: every place in the order of their names');
    assert.deepEqual(found('zzz'), []);
  });

  it('shows what was found in that order in the panel itself', () => {
    const place = readFileSync(new URL('../site/js/place.js', import.meta.url), 'utf8');
    assert.match(place, /const found = placesFound\(rows, find\.value\)/);
    assert.match(place, /if \(order\.some\(\(li, at\) => list\.children\[at\] !== li\)\) list\.append\(\.\.\.order\);/);
  });

  // odd-data hunt F5, 18 Dec 2026: "Trinidad & Tobago", "Guinea-Bissau", "Côte d’Ivoire" and 15 more were not found by the
  // very name the list shows them under, as what was typed kept its "&", "-" and "’" and the names did not
  it('finds every place by the name it is shown under, by that name with "and" for "&", and with "Saint" or "St." for "St"', () => {
    const list = placeList(), found = (typed) => list.filter((one) => placeMatches(one, typed)).map((one) => one.place);
    for (const { place, name } of list) {
      assert.ok(found(name).includes(place), name);
      assert.ok(found(name.replaceAll('&', 'and')).includes(place), name.replaceAll('&', 'and'));
      assert.ok(found(name.toUpperCase()).includes(place), name.toUpperCase());
      if (/\bSt\b/.test(name)) {
        assert.ok(found(name.replace(/\bSt\b/, 'Saint')).includes(place), name.replace(/\bSt\b/, 'Saint'));
        assert.ok(found(name.replace(/\bSt\b/, 'St.')).includes(place), name.replace(/\bSt\b/, 'St.'));
      }
    }
    const lucia = list.find((one) => one.place === 'LC').name;
    assert.deepEqual(found('Trinidad and Tobago'), ['TT']);
    assert.deepEqual(found('Bosnia and Herzegovina'), ['BA']);
    assert.deepEqual(found('Antigua and Barbuda'), ['AG']);
    assert.deepEqual(found('Guinea-Bissau'), ['GW']);
    assert.deepEqual(found('guinea bissau'), ['GW']);
    assert.deepEqual(found("Cote d'Ivoire"), ['CI'], 'with a plain apostrophe');
    assert.deepEqual(found('cote divoire'), ['CI'], 'or none');
    assert.deepEqual(found('Saint Lucia'), ['LC'], lucia);
    assert.deepEqual(found('St. Lucia'), ['LC']);
    assert.deepEqual(found('Myanmar (Burma)'), ['MM']);
    assert.ok(found('sai').includes('LC'), 'part of Saint is the start of St too');
    assert.deepEqual(found('&&&'), [], 'marks alone find nothing');
  });
});

describe('the country at the foot, with the site open in two tabs', () => {
  // tabs hunt F6, 18 Dec 2026: the United States chosen in one tab left the other's bar saying UK, while its reels were
  // made for the United States and read by an American voice
  it('shows a country chosen in another tab, which is the one its reels are made for', async () => {
    const { startPlace } = await import('../site/js/place.js');
    const heard = {}, kept = { 'pixelreel-place': 'GB' };
    const node = (more = {}) => ({
      dataset: {}, hidden: false, children: [], textContent: '', className: '', attrs: {},
      setAttribute(name, value) { this.attrs[name] = value; }, append(...nodes) { this.children.push(...nodes); }, replaceChildren(...nodes) { this.children = nodes; },
      addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], closest: () => null, ...more
    });
    const list = node({ querySelectorAll: () => list.children.map((li) => li.children[0]) });
    const dialog = node({ querySelector: (what) => ({ '.place-list': list, 'input[type="search"]': node({ value: '' }), '.place-none': node() })[what] });
    const name = node(), opener = node({ querySelector: () => name });
    const told = [], was = ['document', 'localStorage', 'addEventListener', 'dispatchEvent'].map((one) => [one, Object.getOwnPropertyDescriptor(globalThis, one)]);
    const set = (one, value) => Object.defineProperty(globalThis, one, { value, configurable: true, writable: true });
    set('localStorage', storageOf(kept));
    set('document', {
      getElementById: (id) => (id === 'place' ? dialog : null), createElement: (tag) => Object.assign(node(), { tag }),
      querySelectorAll: (what) => (what === '[data-open="place"]' ? [opener] : []), documentElement: { dataset: {} }
    });
    set('addEventListener', (type, fn) => { (heard[type] ??= []).push(fn); });
    set('dispatchEvent', (event) => { told.push([event.type, name.textContent]); });
    try {
      startPlace();
      const pressed = () => list.children.map((li) => li.children[0]).filter((button) => button.attrs['aria-pressed'] === 'true').map((button) => button.dataset.pick);
      assert.equal(name.textContent, ': UK', 'after the words Your country');
      kept['pixelreel-place'] = 'US';   // chosen in the other tab
      for (const fn of heard.storage ?? []) fn({ key: 'pixelreel-place', newValue: 'US' });
      assert.equal(name.textContent, ': US', 'the key says the country its reels are made for');
      assert.equal(globalThis.document.documentElement.dataset.place, 'US');
      assert.match(opener.attrs['aria-label'], /United States/);
      assert.deepEqual(pressed(), ['US'], 'and the list has it chosen');
      kept['pixelreel-place'] = 'FR';
      for (const fn of heard.storage ?? []) fn({ key: 'pixelreel-voice', newValue: 'x' });
      assert.equal(name.textContent, ': US', 'nothing else changes it');
      for (const fn of heard.pageshow ?? []) fn({ persisted: true });
      assert.equal(name.textContent, ': France', 'and one chosen while this tab was away, as Back brings it again');
      assert.deepEqual(told, [['place', ': US'], ['place', ': France']], 'and the page is told, as what is sold there is another thing (till.js)');
    } finally {
      for (const [one, had] of was) { if (had) Object.defineProperty(globalThis, one, had); else delete globalThis[one]; }
    }
  });
});

describe('what more reels cost, where the page says it', () => {
  const line = () => {
    const price = { textContent: '£3' };
    return { dataset: { costs: JSON.stringify({ GB: '£3', US: '$5' }) }, hidden: false, price, querySelector: (what) => (what === '[data-cost]' ? price : null) };
  };
  const says = (place) => { const one = line(); showCosts(place, [one]); return one.hidden ? null : one.price.textContent; };

  it('is in the money of whoever reads it, in any nation of the UK too, and unsaid where no plan is sold', () => {
    assert.deepEqual(['GB', 'GB-SCT', 'US', 'FR', ANYWHERE].map(says), ['£3', '£3', '$5', null, null]);
  });

  it('comes back when somebody chooses a country it is sold in', () => {
    const one = line();
    showCosts('FR', [one]);
    showCosts('US', [one]);
    assert.deepEqual([one.hidden, one.price.textContent], [false, '$5']);
  });
});
