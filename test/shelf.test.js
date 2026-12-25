// The picture bank as the website shows it: service/shelf.mjs, which reads it for the page, and site/js/bank.js, the page.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { readPictures } from '../service/bank.mjs';
import { daftPictures } from '../service/daft.mjs';
import { GROUP_NAME, GROUP_TITLES, groupTitle, OWN_NOT_SHOWN, OWN_SHELVES, readShelf, SHELF_FILES, shelfFile, shelfGroup, shelfNames, shelfWords } from '../service/shelf.mjs';
import { sitePage } from '../service/site.mjs';
import { fits, found, hayOf, meantBy, NEVER_MEANT, nameWords, pictureLabel, picturePixels, searchForms, searchIn, wordsIn } from '../site/js/bank.js';
import { ICONS } from '../src/icons.js';
import { THINGS } from '../src/library.js';
import { PALETTE } from '../src/palette.js';

const root = (path) => new URL(`../${path}`, import.meta.url);
const shelf = readShelf();

describe('the picture bank as the website shows it', () => {
  it('has every picture that is drawn and listed, once, in groups named for a visitor, in the order of their names', () => {
    const listed = readPictures().filter((picture) => Array.isArray(picture.rows) && picture.says !== undefined);
    assert.equal(shelf.drawn, listed.length + shelf.own.size);
    assert.equal(shelf.groups.reduce((sum, group) => sum + group.things.length, 0), shelf.drawn);
    assert.deepEqual(shelf.groups.map((group) => group.group), Object.keys(GROUP_TITLES).filter((group) => shelf.groups.some((one) => one.group === group)), 'its shelves in the order they are listed');
    for (const group of shelf.groups) {
      const names = group.things.map(([name]) => name);
      assert.deepEqual(names, [...names].sort(), group.group);
      assert.deepEqual(Object.keys(group.pictures).sort(), names, `${group.group}: a picture for every name`);
    }
    const names = shelf.groups.flatMap((group) => group.things.map(([name]) => name));
    assert.equal(new Set(names).size, names.length, 'no name in two groups, as the page finds a picture and its words by its name alone');
    assert.equal(shelf.groups.find((group) => group.group === 'places')?.place, true, 'places are as big as a whole scene');
  });

  it('has the player\'s own drawings too, each on one shelf, with what it is and all its colours', () => {
    // a dog, the sun and a washing machine are the player's, not the bank's, so until 25 Dec 2026 none of them was on the page
    const stood = Object.values(OWN_SHELVES).flatMap((names) => names.split(' '));
    assert.deepEqual([...stood, ...OWN_NOT_SHOWN].sort(), [...new Set([...Object.keys(THINGS), ...Object.keys(ICONS)])].sort(), 'a new drawing of the player\'s needs a shelf (OWN_SHELVES in service/shelf.mjs)');
    assert.deepEqual([...shelf.own].sort(), stood.sort());
    for (const { group, pictures } of shelf.groups) {
      for (const name of (OWN_SHELVES[group] ?? '').split(' ').filter(Boolean)) {
        const { rows, colours = {}, says } = pictures[name];
        assert.match(says, /^[A-Za-z]/, `${name} needs what it is (ICON_SAYS in service/shelf.mjs)`);
        for (const letter of new Set(rows.join('').replace(/\./g, ''))) assert.ok(colours[letter] ?? PALETTE[letter], `${name}: ${letter}`);
      }
    }
    assert.deepEqual(Object.keys(OWN_SHELVES).filter((group) => !GROUP_TITLES[group]), []);
    assert.deepEqual(Object.keys(daftPictures(shelf).pictures).filter((name) => shelf.own.has(name)), [], 'and the cartoon machine is not sent what it can draw already');
  });

  it('has a title for every group of the bank, none called "names" or "words", the addresses of the names and the words', () => {
    for (const file of readdirSync(root('bank/names'))) {
      const group = file.replace(/\.jsonl$/, '');
      assert.ok(GROUP_TITLES[group], `bank/names/${file} needs a title in GROUP_TITLES (service/shelf.mjs)`);
      assert.match(group, GROUP_NAME);
      assert.equal(Object.hasOwn(SHELF_FILES, group), false, `no group may be called ${group}`);
    }
    assert.equal(groupTitle('food-made'), 'Food and drink');
    assert.equal(groupTitle('new-things'), 'New things', 'a group yet to be titled is called by its name');
  });

  it('sends the names first, the words that find them when asked, and a group\'s pictures when asked, with nothing a visitor need not see', () => {
    const names = shelfNames(shelf), sent = JSON.stringify(names);
    assert.equal(names.drawn, shelf.drawn);
    assert.deepEqual(names.groups.map(({ group, title, names: listed }) => [group, title, listed]), shelf.groups.map(({ group, title, things }) => [group, title, things.map(([name]) => name)]), 'every group, and every name in it');
    assert.equal(names.groups.find((group) => group.group === 'places')?.place, true);
    // only names: a picture's words cost the first file five times its name, and with them it outgrew what a phone should
    // wait for (416,504 letters at 5,360 pictures, 20 Dec 2026); a name costs it a dozen or so, room for 10,000 and more
    assert.ok(sent.length < 20 * shelf.drawn, `the names cost little more than a dozen letters a picture (${(sent.length / shelf.drawn).toFixed(1)})`);
    assert.ok(sent.length < 200_000, `the names are small enough to send at once (${sent.length} characters)`);

    const { words } = shelfWords(shelf);
    for (const group of shelf.groups) for (const [name, says, also] of group.things) assert.equal(hayOf([name, words[name], []]), hayOf([name, says, also]), `${name} is found by every word that finds it`);
    assert.equal(Object.keys(words).length, shelf.drawn, 'and the words of every picture, by its name');

    const [first] = shelf.groups, [[name, says]] = first.things;
    const { pictures } = shelfGroup(shelf, first.group);
    assert.equal(pictures[name].says, says, 'what it is, for the picture large');
    for (const picture of Object.values(pictures)) assert.deepEqual(Object.keys(picture).filter((key) => !['colours', 'says', 'words'].includes(key)), ['rows']);
    for (const file of [sent, JSON.stringify(words), JSON.stringify(pictures)]) {
      for (const word of ['"by"', '"seen"', '"day"', 'Claude']) assert.equal(file.includes(word), false, `no ${word} sent`);
    }
    assert.equal(JSON.stringify(words).includes('"rows"'), false, 'no picture in the words');
    assert.equal(sent.includes('"rows"'), false, 'no picture in the names');
    assert.deepEqual(shelfFile(shelf, 'names'), names);
    assert.deepEqual(shelfFile(shelf, 'words'), { called: shelfWords(shelf).called, words });
    for (const word of ['bicycle', 'television', 'aeroplane']) assert.ok(shelfWords(shelf).called.split(' ').includes(word), word);
    assert.deepEqual(shelfFile(shelf, first.group), { group: first.group, pictures });
    assert.equal(shelfFile(shelf, 'no-such-group'), null);
    assert.equal(shelfFile(shelf, 'index'), null, 'the names have a new address, as a browser keeps /bank/index.json, in its old shape, for five minutes');
  });
});

describe('the picture bank\'s page', () => {
  const page = sitePage('bank', 'https://reels.example');

  it('asks for no email address, which comes later with accounts', () => {
    assert.doesNotMatch(page, /mailto:|@pixelreel\.pro/);
  });

  it('has the box to find a picture before the cartoon and the shelves, and gives what it finds their place', () => {
    // under the cartoon, eight fresh readers of eight looked for an otter in the wrong place first (24 Dec 2026)
    const order = ['id="bank-title"', 'id="bank-q"', 'id="bank-results"', 'id="bank-browse"', 'id="daft"', 'id="bank-album"'].map((part) => page.indexOf(part));
    assert.ok(order.every((at, i) => at > (order[i - 1] ?? 0)), order.join(' '));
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
    assert.deepEqual(searchForms('berries'), ['berries', 'berry', 'berrie']);
    assert.equal(nameWords('honey-jar'), 'Honey jar');
  });

  it('finds one of what was asked for by its whole name, and never everything that begins as it does', () => {
    // "bees" found 507 pictures, beagles and bears among them, and "bee" 40: the "be" of it was looked for at the start of every word (24 Dec 2026)
    const things = [['bee', 'a honey bee', []], ['beagle', 'a beagle', ['a dog to be walked']], ['bear', 'a bear', []], ['beehive', 'a hive', ['where bees live']], ['toe', 'a big toe', []], ['toad', 'a toad', ['good to hold']], ['bus', 'a red bus', []], ['butter', 'a pat of butter', []], ['business-card', 'a business card', []], ['knife', 'a knife', []], ['potato', 'a potato', []], ['box', 'a box', []], ['pie', 'a pie', []], ['pig', 'a pig', []], ['glass', 'a glass', []]];
    const finds = (query) => things.filter((thing) => found(hayOf(thing), searchForms(query))).map(([name]) => name);
    assert.deepEqual(Object.fromEntries(['bees', 'bee', 'be', 'toes', 'bus', 'buses', 'knives', 'potatoes', 'boxes', 'pies', 'glasses'].map((query) => [query, finds(query).join(' ')])), {
      bees: 'bee beehive', bee: 'bee beehive', be: 'bee beagle bear beehive', toes: 'toe', bus: 'bus business-card', buses: 'bus', knives: 'knife', potatoes: 'potato', boxes: 'box', pies: 'pie', glasses: 'glass'
    });
    // and in the bank itself, whatever is drawn next
    const bank = readShelf().groups.flatMap((group) => group.things).map((thing) => [thing[0], hayOf(thing)]), count = (query) => { const forms = searchForms(query); return bank.filter(([, hay]) => found(hay, forms)).length; };
    for (const [many, single] of [['bees', 'bee'], ['toes', 'toe'], ['pies', 'pie'], ['shoes', 'shoe'], ['trees', 'tree']]) assert.ok(count(many) > 0 && count(many) <= count(single), `${many}: ${count(many)}, ${single}: ${count(single)}`);
  });

  it('gives what a search is called first: a cat before a cat flap, and both before what only mentions one', () => {
    const things = [['black-cat', 'a black cat', []], ['caterpillar', 'a caterpillar', []], ['cat-flap', 'a cat flap', []], ['mouse', 'a mouse', ['what a cat chases']], ['cat', 'a cat', ['kitty']], ['dog', 'a dog', []]];
    const orderOf = (query) => { const forms = searchForms(query); return things.map((thing) => [thing[0], fits(thing[0], hayOf(thing), forms)]).filter(([, fit]) => fit !== null).sort((a, b) => a[1] - b[1]).map(([name]) => name); };
    assert.deepEqual(orderOf('cat'), ['cat', 'black-cat', 'cat-flap', 'caterpillar', 'mouse']);
    assert.deepEqual(orderOf('cats'), ['cat', 'black-cat', 'cat-flap', 'mouse']);
  });

  it('finds everyday things, two things at once, and a word spelt as it sounds', () => {
    // the bank's own words as the page has them: until 25 Dec 2026 all of the second and third kinds were told that nobody had drawn it
    const all = readShelf().groups.flatMap((group) => group.things).map((thing) => [thing[0], hayOf(thing)]), words = wordsIn(all, shelfWords(readShelf()).called.split(' '));
    const search = (query) => searchIn(query, all, () => words), first = (query) => search(query).hits[0];
    for (const name of ['dog', 'cat', 'house', 'car', 'sun', 'apple', 'phone', 'washing machine', 'piggy bank', 'games controller']) assert.equal(first(name), name.replace(' ', '-'), name);
    assert.deepEqual(search('cats and dogs').hits.slice(0, 2), ['cat', 'dog']);
    for (const [query, name] of [['happy dog', 'dog'], ['funny cat', 'cat'], ['blue car', 'car'], ['a picture of a giraffe', 'giraffe']]) assert.equal(first(query), name, query);
    assert.ok(search('red bus').hits.slice(0, 3).includes('bus'));
    assert.equal(search('cats and dogs').meant, null, 'words it knows are never read as others');
    const spelt = { elefant: 'elephant', girafe: 'giraffe', pengwin: 'penguin', dinosour: 'dinosaur', unicron: 'unicorn', octapus: 'octopus', icecream: 'ice cream', trex: 't rex', krokodile: 'crocodile', gitar: 'guitar', fone: 'phone', skool: 'school', monky: 'monkey', sossage: 'sausage', buterfly: 'butterfly', helecopter: 'helicopter', aeroplain: 'aeroplane', strawbery: 'strawberry', 'blue elefant': 'blue elephant' };
    assert.deepEqual(Object.fromEntries(Object.keys(spelt).map((query) => [query, search(query).meant])), spelt);
    for (const query of Object.keys(spelt)) assert.ok(search(query).hits.length, query);
    // and nothing is guessed at where nothing is near: another thing altogether helps nobody
    for (const query of ['suicide', 'mortgage', 'quokka', 'superman', 'laura', 'perro', 'xyz', 'asdfgh']) assert.deepEqual(search(query), { hits: [], meant: null }, query);
    assert.deepEqual(search(''), { hits: [], meant: null });
    // plurals, words run together or apart, a word before the thing, and the everyday things' other names
    for (const [query, name] of Object.entries({ dolfins: 'dolphin', dinosors: 'dinosaur', rabits: 'rabbit', monkys: 'monkey', nife: 'knife', bycicle: 'bike', televison: 'tv', aeroplain: 'plane', 'star fish': 'starfish', 'light house': 'lighthouse', 'snow man': 'snowman', 'the moon': 'moon', 'a bear': 'bear', 'my dog': 'dog', 'a boy on a bike': 'bike' })) assert.equal(first(query), name, query);
    assert.deepEqual([search('hot dog').hits, search('cup of tea').hits.length < 5], [['hot-dog'], true], 'and where a picture is called just that, not 36 more');
    assert.equal(meantBy('elefant', wordsIn([['giraffe', ' giraffe ']])), null);
  });

  it('is never unkind: no name, faith or cry is read as a thing, and nobody is answered with a bin', () => {
    // found by typing 1,100 words into it before it went in, 25 Dec 2026: "louise" was asked whether she meant louse, "allah" was given a carbonara,
    // "black girl" a black bin, and "hit me" 114 pictures, a meal first
    const shelf = readShelf(), all = shelf.groups.flatMap((group) => group.things).map((thing) => [thing[0], hayOf(thing)]), words = wordsIn(all, shelfWords(shelf).called.split(' ')), search = (query) => searchIn(query, all, () => words);
    for (const query of ['allah', 'halal', 'louise', 'louie', 'harry', 'tommy', 'nancy', 'nigel', 'adam', 'tina', 'choking', 'raped', 'slapped', 'hanged', 'scared', 'queer', 'bullying', 'miscarry', 'crying', 'sister', 'black girl', 'black man', 'brown boy', 'fat girl', 'old man', 'gay man', 'hit me', 'kill me', 'hurt me', "you're"]) assert.deepEqual(search(query), { hits: [], meant: null }, query);
    const said = [...NEVER_MEANT].filter((word) => search(`${word}q`).meant === word);
    assert.deepEqual(said, []);
  });

  it('carries its own script and style, and no other page does', () => {
    for (const file of ['js/bank.js', 'js/daft-list.js', 'css/bank.css']) {
      assert.ok(page.includes(`/site/${file}`), file);
      assert.ok(!sitePage('home', 'https://reels.example').includes(`/site/${file}`), `${file} on the home page`);
    }
  });

  it('runs its script, not only sends for it ahead of time', () => {
    // `module:` at a page's top is only what is fetched early: with that alone the page came with no pictures on it (24 Dec 2026)
    assert.match(page, /<script type="module" src="(?:\/v\/[\w-]+)?\/site\/js\/bank\.js"><\/script>/);
  });

  it('lets a note (Suggest a change) be about one picture, saying which: its name and its group', () => {
    // a point anywhere on a card is the card's, so the part chosen is the card (its words are the picture's name, and its
    // place is in its group's section, #group-<group>), never the drawing alone, which has no words (18 Dec 2026)
    const css = readFileSync(root('site/css/bank.css'), 'utf8');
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
