// The picture beside each of the home page's things to try (service/tries.mjs, site/art/tries.png).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { sitePage, TRY_MORE, TRY_ONE, TRY_ROWS } from '../service/site.mjs';
import { fileOf, isDrawn, letterStill, pictureFor, readFilm, stillOf } from '../scripts/films.mjs';
import { filmOf, TRY_FILMS, TRY_PICTURES, TRY_SHEET, tryPixels, tryPlace } from '../service/tries.mjs';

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

  it('is, off the sheet, on the key of one that is not drawn yet, out of the way of a screen reader, and the tick takes its place once pressed', () => {
    const home = sitePage('home', 'https://reels.example', { values: { here: 'on' } });
    const keys = [...home.matchAll(/<button class="mynotes-try-one" type="button" data-try-note="[^"]+" data-x="(\d)" data-y="(\d)">/g)].map(([, x, y]) => [Number(x), Number(y)]);
    assert.deepEqual(keys, TRY_ROWS.filter((words) => !filmOf(words)).map(tryPlace));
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

describe('the still beside each thing to try that is drawn', () => {
  const home = sitePage('home', 'https://reels.example', { values: { here: 'on' } }), drawn = tries.filter(filmOf);

  it('is out of its own film, as that ends, whichever scene of it was chosen', () => {
    assert.ok(drawn.length >= 60, `${drawn.length}`);
    for (const words of drawn) {
      const film = filmOf(words), { cells, colours } = readFilm(read(`site/art/film-${film.name}.png`)), now = stillOf(pictureFor(film));
      assert.ok(cells.every((c, i) => colours[c] === now.colours[now.cells[i]].toLowerCase()), `${words}: npm run films`);
      assert.ok(film.scene > 0, `${words}: the first scene keeps its top clear for the reel's name`);
    }
    assert.deepEqual(Object.keys(TRY_FILMS).filter((name) => !drawn.some((words) => filmOf(words).name === name)), [], 'and none is chosen for a question that is not there');
    const { cells, colours } = readFilm(readFileSync(fileOf({ name: 'letter' }))), letter = letterStill();
    assert.ok(cells.every((c, i) => colours[c] === letter.colours[letter.cells[i]].toLowerCase()), 'and the letter: npm run films');
  });

  it('is on its key, and those with one come first, in the order they had', () => {
    assert.deepEqual(TRY_ROWS, [...drawn, ...tries.filter((words) => !filmOf(words))]);
    assert.deepEqual(TRY_ROWS.slice(0, TRY_ONE.length), TRY_ONE, 'the first ones are all drawn');
    const keys = [...home.matchAll(/data-try-note="([^"]+)"><span class="film"><img src="\/site\/art\/film-([a-z0-9-]+)\.png" width="107" height="61" alt="" loading="lazy"><\/span>/g)].map(([, words, name]) => [words.replaceAll('&#39;', "'"), name]);
    assert.deepEqual(keys, drawn.map((words) => [words, filmOf(words).name]));
    assert.ok(drawn.every(isDrawn));
  });

  it('is fetched only where it is seen, and its room is kept where it is not', () => {
    assert.match(css, /\n {2}\.mynotes-try-list > li:nth-child\(n \+ 5\) \.film > img \{ display: none; \}\n/, 'four on a computer');
    assert.match(css, /\n@media \(max-width: 61\.99rem\) \{\n {2}\.mynotes-try-list > li:nth-child\(n \+ 3\) \.film > img \{ display: none; \}\n/, 'and two on a phone');
    for (const from of [3, 5]) assert.ok(css.includes(`\n  .mynotes-try-list > li:nth-child(n + ${from}) > [data-x]:not([aria-pressed='true'])::before { background-image: none; }\n`), 'nor the sheet of small ones');
    assert.match(css, /\.mynotes-try-one > \.film \{ display: block;[^}]*width: 107px; min-height: 61px;/);
  });
});
