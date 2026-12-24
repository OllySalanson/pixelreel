import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { PALETTE } from '../src/palette.js';
import { createBank, readNames, readPictures } from '../service/bank.mjs';
import { COUNTRIES, FIELD, fieldOf, FLAG_GROUP, flagEntry, flagWords, pictureOf } from '../scripts/flags.mjs';

const canvas = await import('@napi-rs/canvas').catch(() => null);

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

  it('has every colour that fills a tenth of the real flag: Ukraine was blue and black', { skip: !canvas && 'needs @napi-rs/canvas (npm install)' }, async () => {
    const { createCanvas, loadImage } = canvas, drawn = new Map(readPictures().map((picture) => [picture.name, picture]));
    const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
    for (const flag of COUNTRIES) {
      const c = createCanvas(80, 60), ctx = c.getContext('2d'), count = new Map();
      ctx.drawImage(await loadImage(readFileSync(join(flagIcons, `${flag.code}.svg`))), 0, 0, 80, 60);
      const { data } = ctx.getImageData(0, 0, 80, 60);
      for (let i = 0; i < data.length; i += 4) if (data[i + 3] === 255) { const key = `${data[i]},${data[i + 1]},${data[i + 2]}`; count.set(key, (count.get(key) ?? 0) + 1); }
      const { rows, colours } = drawn.get(flag.name), all = { ...PALETTE, ...colours }, has = [...new Set(rows.slice(1, FIELD.rows + 1).flatMap((row) => [...row.slice(3, FIELD.cols + 3)]))].filter((letter) => all[letter]).map((letter) => rgb(all[letter]));
      for (const [key, n] of count) {
        if (n < 480) continue;
        const real = key.split(',').map(Number);
        assert.ok(has.some((one) => Math.hypot(...one.map((v, i) => v - real[i])) < 16), `${flag.name} has no rgb(${key})`);
      }
    }
  });

  it('knows a colour by any name a flag gives it', { skip: !canvas && 'needs @napi-rs/canvas (npm install)' }, async () => {
    const field = await fieldOf('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3"><path fill="gold" d="M0 0h4v3H0z"/><path fill="none" stroke="rebeccapurple" d="M0 1.5h4"/></svg>');
    assert.deepEqual([field[0][0], field[7][0]], ['#ffd700', '#663399']);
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
