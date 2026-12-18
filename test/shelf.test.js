// The picture bank as the website shows it: service/shelf.mjs, which reads it for the page, and site/js/bank.js, the page.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { readPictures } from '../service/bank.mjs';
import { GROUP_NAME, GROUP_TITLES, groupTitle, readShelf, shelfGroup, shelfIndex } from '../service/shelf.mjs';
import { sitePage } from '../service/site.mjs';
import { found, hayOf, nameWords, pictureLabel, picturePixels, searchForms } from '../site/js/bank.js';

const root = (path) => new URL(`../${path}`, import.meta.url);
const shelf = readShelf();

describe('the picture bank as the website shows it', () => {
  it('has every picture that is drawn and listed, once, in groups named for a visitor, in the order of their names', () => {
    const listed = readPictures().filter((picture) => Array.isArray(picture.rows) && picture.says !== undefined);
    assert.equal(shelf.drawn, listed.length);
    assert.equal(shelf.groups.reduce((sum, group) => sum + group.things.length, 0), shelf.drawn);
    const titles = shelf.groups.map((group) => group.title);
    assert.deepEqual(titles, [...titles].sort((a, b) => a.localeCompare(b, 'en-GB')));
    for (const group of shelf.groups) {
      const names = group.things.map(([name]) => name);
      assert.deepEqual(names, [...names].sort(), group.group);
      assert.deepEqual(Object.keys(group.pictures).sort(), names, `${group.group}: a picture for every name`);
    }
    assert.equal(shelf.groups.find((group) => group.group === 'places')?.place, true, 'places are as big as a whole scene');
  });

  it('has a title for every group of the bank, none called "index", which is the address of the names', () => {
    for (const file of readdirSync(root('bank/names'))) {
      const group = file.replace(/\.jsonl$/, '');
      assert.ok(GROUP_TITLES[group], `bank/names/${file} needs a title in GROUP_TITLES (service/shelf.mjs)`);
      assert.match(group, GROUP_NAME);
      assert.notEqual(group, 'index');
    }
    assert.equal(groupTitle('food-made'), 'Food and drink');
    assert.equal(groupTitle('new-things'), 'New things', 'a group yet to be titled is called by its name');
  });

  it('sends the names first, with nothing a visitor need not see, and a group\'s pictures when asked', () => {
    const index = shelfIndex(shelf), sent = JSON.stringify(index);
    assert.equal(index.drawn, shelf.drawn);
    for (const word of ['"rows"', '"by"', '"seen"', '"day"', 'Claude']) assert.equal(sent.includes(word), false, `no ${word} in the index`);
    const [first] = shelf.groups, [[name]] = first.things;
    assert.deepEqual(Object.keys(shelfGroup(shelf, first.group).pictures[name]).filter((key) => key !== 'colours'), ['rows']);
    assert.equal(shelfGroup(shelf, 'no-such-group'), null);
    assert.ok(sent.length < 400_000, `the index is small enough to send at once (${sent.length} characters)`);
  });
});

describe('the picture bank\'s page', () => {
  const page = sitePage('bank', 'https://reels.example');

  it('says how many pictures are drawn so far, and asks for no email address, which comes later with accounts', () => {
    assert.match(page, new RegExp(`<span class="whole">${shelf.drawn.toLocaleString('en-GB')} drawn so far,</span>`));
    assert.doesNotMatch(page, /mailto:|@pixelreel\.pro/);
  });

  it('is at the foot of every page', () => {
    assert.match(page, /<nav class="foot-nav"[^>]*>[\s\S]*?<a href="\/bank" aria-current="page">Picture bank<\/a>/);
    assert.match(sitePage('home', 'https://reels.example'), /<nav class="foot-nav"[^>]*>[\s\S]*?<a href="\/bank">Picture bank<\/a>/);
  });

  it('finds a picture by any word that finds it, as one or several', () => {
    const hay = hayOf(['honey-jar', 'a jar of honey', ['honey pot']]);
    for (const query of ['honey', 'Honey jars', 'pot', 'jar of', 'HONEY-POTS']) assert.ok(found(hay, searchForms(query)), query);
    for (const query of ['oney', 'bee']) assert.equal(found(hay, searchForms(query)), false, query);
    assert.equal(found(hay, searchForms('  ')), true, 'nothing typed finds everything');
    assert.deepEqual(searchForms('berries'), ['berries', 'berry', 'berri', 'berrie']);
    assert.equal(nameWords('honey-jar'), 'Honey jar');
  });

  it('lets a note (Suggest a change) be about one picture, saying which: its name and its group', () => {
    // a point anywhere on a card is the card's, so the part chosen is the card (its words are the picture's name, and its
    // place is in its group's section, #group-<group>), never the drawing alone, which has no words (18 Dec 2026)
    const css = readFileSync(root('site/css/site.css'), 'utf8');
    assert.match(css, /^\.bank-tile > \* \{ pointer-events: none; \}$/m);
    assert.match(readFileSync(root('site/js/bank.js'), 'utf8'), /section\.id = `group-\$\{group\}`;/);
    // and the large picture says both, as a screen reader and a note read it
    assert.equal(pictureLabel('arctic-fox', 'Animals'), 'Arctic fox, in Animals');
  });

  it('draws a picture one pixel a letter, in its own colours and then the palette\'s', () => {
    const { width, height, data } = picturePixels({ rows: ['k.', 'hk'], colours: { h: '#102030' } });
    assert.deepEqual([width, height], [2, 2]);
    assert.deepEqual([...data.slice(0, 8)], [0x1a, 0x1a, 0x1a, 255, 0, 0, 0, 0]);
    assert.deepEqual([...data.slice(8, 12)], [0x10, 0x20, 0x30, 255]);
  });
});
