// The picture beside each of the home page's things to try (service/tries.mjs, site/art/tries.png).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { sitePage, TRY_MORE, TRY_ONE } from '../service/site.mjs';
import { TRY_PICTURES, TRY_SHEET, tryPixels, tryPlace } from '../service/tries.mjs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url));
const css = read('site/css/site.css').toString();
const tries = [...TRY_ONE, ...TRY_MORE];

describe('the picture beside each thing to try', () => {
  it('is there for every one of them, no two the same, and for nothing else', () => {
    // every one had the same arrow, which said nothing of what was in it (24 Dec 2026)
    assert.deepEqual(tries.filter((words) => !TRY_PICTURES[words]), [], 'a new thing to try needs a picture of its own in service/tries.mjs, then npm run site-art');
    assert.deepEqual(Object.keys(TRY_PICTURES).filter((words) => !tries.includes(words)), [], 'and one taken off the list has its picture taken off too');
    assert.equal(new Set(Object.values(TRY_PICTURES)).size, tries.length);
    assert.equal(tryPlace('What does my letter say?'), null, 'words that are not one of them have none');
  });

  it('is drawn on the sheet as the bank or the player draws it today, whole, in a square of its own', () => {
    const pixels = tryPixels(), across = TRY_SHEET.across * TRY_SHEET.wide, down = Math.ceil(tries.length / TRY_SHEET.across) * TRY_SHEET.high;
    for (const words of tries) {
      const [x, y] = tryPlace(words), inside = pixels.filter(([, px, py]) => Math.floor(px / TRY_SHEET.wide) === x && Math.floor(py / TRY_SHEET.high) === y);
      assert.ok(inside.length > 20, `${words} has something drawn`);
    }
    assert.ok(pixels.every(([colour, x, y]) => /^#[0-9a-f]{3,8}$/i.test(colour) && x < across && y < down), 'nothing off the sheet, nothing with no colour');
    // the picture itself is the size its pixels say: remade by npm run site-art whenever one is added
    const png = read('site/art/tries.png');
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [across, down], 'npm run site-art');
    assert.ok(png.length < 24_000, `small, as every visitor to the home page fetches it: ${png.length}`);
  });

  it('is on its key by its place on the sheet, out of the way of a screen reader, and the tick takes its place once pressed', () => {
    const home = sitePage('home', 'https://reels.example', { values: { here: 'on' } });
    const keys = [...home.matchAll(/<button class="mynotes-try-one" type="button" data-try-note="[^"]+" data-x="(\d)" data-y="(\d)">/g)].map(([, x, y]) => [Number(x), Number(y)]);
    assert.deepEqual(keys, tries.map(tryPlace));
    assert.match(css, /\.mynotes-try-one\[data-x\]:not\(\[aria-pressed='true'\]\)::before \{[^}]*--cut: none;[^}]*url\("\/site\/art\/tries\.png"\) calc\(var\(--x, 0\) \* -60px\) calc\(var\(--y, 0\) \* -52px\) \/ 600px auto no-repeat; \}/);
    for (const [name, most] of [['x', TRY_SHEET.across - 1], ['y', Math.ceil(tries.length / TRY_SHEET.across) - 1]]) {
      for (let at = 1; at <= most; at++) assert.ok(css.includes(`.mynotes-try-one[data-${name}="${at}"] { --${name}: ${at}; }`), `${name} ${at}`);
    }
    assert.equal(TRY_SHEET.wide * 2, 60); assert.equal(TRY_SHEET.high * 2, 52);
    // their outlines are dark: at night, and in high contrast, they stand on a lighter ground
    assert.match(css, /html\[data-paper="night"\] \.mynotes-try-one\[data-x\]:not\(\[aria-pressed='true'\]\)::before \{ background-color: #a9c3dd; \}/);
    assert.match(css, /@media \(forced-colors: active\) \{[\s\S]*?\n {2}\.mynotes-try \.mynotes-try-one\[data-x\]:not\(\[aria-pressed='true'\]\)::before \{ background-color: #a9c3dd; \}/);
  });
});
