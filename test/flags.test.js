import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { createBank, readNames, readPictures } from '../service/bank.mjs';
import { COUNTRIES, FIELD, FLAG_GROUP, flagEntry, flagWords, pictureOf } from '../scripts/flags.mjs';

const flagIcons = join(dirname(createRequire(import.meta.url).resolve('flag-icons/package.json')), 'flags', '4x3');

describe('the flags', () => {
  it('has every sovereign country, the four nations of the UK, the EU and the UN, each once', () => {
    assert.equal(COUNTRIES.length, 197 + 6);
    assert.equal(new Set(COUNTRIES.map((flag) => flag.code)).size, COUNTRIES.length);
    assert.equal(new Set(COUNTRIES.map((flag) => flag.name)).size, COUNTRIES.length);
    for (const flag of COUNTRIES) assert.ok(readFileSync(join(flagIcons, `${flag.code}.svg`), 'utf8').includes('<svg'), flag.code);
  });

  it('finds a flag by its country, its people and "flag of"', () => {
    assert.deepEqual(flagWords(COUNTRIES.find((flag) => flag.code === 'br')), ['brazil flag', 'flag of brazil', 'brazilian flag']);
    assert.deepEqual(flagWords(COUNTRIES.find((flag) => flag.code === 'nl')), ['netherlands flag', 'flag of the netherlands', 'dutch flag', 'holland flag']);
  });

  it('is outlined on a pole, in its own colours exactly', () => {
    const red = '#ff0000', white = '#ffffff', field = Array.from({ length: FIELD.rows }, (_, y) => Array(FIELD.cols).fill(y < 7 ? red : white));
    const picture = pictureOf('flag-test', field);
    assert.equal(picture.rows[0], 'k'.repeat(FIELD.cols + 4));
    assert.equal(picture.rows[1], `knk${'h'.repeat(FIELD.cols)}k`.replace(/h/g, Object.keys(picture.colours).find((letter) => picture.colours[letter] === red)));
    assert.equal(picture.rows.at(-1), `kkk${'.'.repeat(FIELD.cols + 1)}`);
    assert.deepEqual(Object.values(picture.colours).sort(), [red, white]);
    // a field with see-through corners (Nepal) is outlined round its own shape
    const pennant = field.map((row, y) => row.map((hex, x) => (x > 10 && y < 5 ? '' : hex)));
    assert.equal(pictureOf('flag-test', pennant).rows[1].slice(3 + 11), `k${'.'.repeat(FIELD.cols - 11)}`);
  });

  it('is in the bank as the script makes it, found the ways a reel names a flag', () => {
    const listed = new Map(readNames().filter((entry) => entry.group === FLAG_GROUP).map((entry) => [entry.name, entry]));
    const drawn = new Set(readPictures().filter((picture) => picture.group === FLAG_GROUP).map((picture) => picture.name));
    for (const flag of COUNTRIES) {
      const { group, ...entry } = listed.get(flag.name) ?? {};
      assert.deepEqual({ ...entry, group }, { ...flagEntry(flag), group: FLAG_GROUP }, flag.name);
      assert.ok(drawn.has(flag.name), flag.name);
    }
    assert.equal(listed.size, COUNTRIES.length, 'and no other flag is in its group');
    const bank = createBank(readPictures(), readNames());
    for (const asked of ["Brazil's flag", 'the Brazilian flag', 'flag of Brazil', 'Brazil flag', 'Brazilian flags']) assert.equal(bank.find(asked)?.name, 'flag-brazil', asked);
    assert.equal(bank.find('Union Jack')?.name, 'flag-united-kingdom');
    assert.equal(bank.find('the flag of the United States')?.name, 'flag-united-states');
    // the bank's other flags keep their own words
    for (const [asked, name] of [['pirate flag', 'pirate-flag'], ['jolly roger', 'pirate-flag'], ['rainbow flag', 'rainbow-flag'], ['pride flag', 'rainbow-flag'], ['chequered flag', 'chequered-flag']]) assert.equal(bank.find(asked)?.name, name, asked);
  });
});
