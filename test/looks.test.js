import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { sad } from '../site/js/gentle.js';
import { bustOf, drawnAs, keepYou, LOOKS, NOBODY, readYou, saysLook, YOU, youAs } from '../site/js/looks.js';
import { REEL_FORMAT, reelFromData } from '../src/format.js';
import { createKit } from '../src/kit.js';
import { WEARS } from '../src/library.js';
import { PALETTE } from '../src/palette.js';
import { samePeople } from '../src/pictures.js';
import { fakeContext } from './fake-canvas.js';

const stage = (things, moves = []) => ({ type: 'stage', place: 'street', things, moves });
const stored = (start = {}) => { const kept = { ...start }; return { kept, getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = String(v); } }; };

describe('which one is you', () => {
  test('everybody to choose from is drawn whole, in colours there are, standing, sitting or dressed', () => {
    assert.ok(Object.keys(LOOKS).length >= 24, 'enough to be one of them');
    for (const name of Object.keys(LOOKS)) {
      for (const wears of [null, ...Object.keys(WEARS)]) {
        const { rows, colours } = drawnAs(name, wears), all = { ...PALETTE, ...colours }, said = `${name} in ${wears}`;
        assert.equal(new Set(rows.map((r) => r.length)).size, 1, `${said}: rows of one length`);
        for (const letter of new Set(rows.join('').replaceAll('.', ''))) assert.ok(all[letter], `${said}: a colour for ${letter}`);
      }
      assert.ok(drawnAs(name).rows.some((r) => r.includes('k')) && drawnAs(name).rows.some((r) => r.includes('R')), `${name} has a face`);
    }
  });

  test('they are as many kinds of people as watch: a turban, a headscarf, wheelchairs, a stick, no hair, grey hair, children, every skin', () => {
    const all = Object.values(LOOKS), has = (test) => all.filter(test).length;
    for (const head of ['turban', 'hijab', 'bald', 'hoops', 'wrap', 'thin', 'afro', 'braids']) assert.ok(has((l) => l.head === head), head);
    assert.ok(has((l) => l.sits) >= 3 && has((l) => l.stick) && has((l) => l.child) >= 4 && has((l) => l.hair === 'grey') >= 3 && has((l) => l.glasses) >= 4);
    for (const skin of ['medium', 'deep']) assert.ok(has((l) => l.skin === skin) >= 6, skin);
  });

  test('a window of the board shows a head and shoulders, and a wheelchair\'s wheel beside whoever is in one', () => {
    for (const name of Object.keys(LOOKS)) {
      const { rows } = bustOf(name);
      assert.ok(rows.length === 14 && new Set(rows.map((r) => r.length)).size === 1 && rows[0].length <= 15, name);
      assert.equal(rows.at(-1).includes('keeekeeek'), Boolean(LOOKS[name].sits), name);
    }
  });

  test('each is said in words of their own, for somebody who cannot see them', () => {
    const said = Object.keys(LOOKS).map(saysLook);
    assert.equal(new Set(said).size, said.length, 'no two alike');
    assert.equal(saysLook('jay'), 'A grown-up with dark skin and short black hair, in a wheelchair');
    assert.equal(saysLook('ivy'), 'A grown-up with light skin, a little grey hair, glasses and a walking stick');
    assert.equal(saysLook('dot'), 'A grown-up with brown skin and a teal headscarf');
  });

  test('who was chosen is kept on the device, one of them or none, and nothing else is taken for one', () => {
    const storage = stored();
    assert.equal(readYou(storage), null, 'nobody has been asked');
    keepYou(storage, 'jay');
    assert.deepEqual([storage.kept, readYou(storage)], [{ [YOU]: 'jay' }, 'jay']);
    keepYou(storage, NOBODY);
    assert.deepEqual([readYou(storage), youAs(readYou(storage))], [NOBODY, null]);
    for (const wrong of ['toString', 'constructor', '', '{"head":"bald"}']) assert.equal(readYou(stored({ [YOU]: wrong })), null, wrong);
    assert.equal(readYou(null), null, 'a browser that refuses cookies');
    keepYou(null, 'jay');
    keepYou({ setItem() { throw new Error('full'); } }, 'jay');
  });
});

describe('when not to play', () => {
  test('nobody is asked which one they are over a death, an illness, a body, a court or a war', () => {
    for (const said of ['What does chemo do?', "Why did my dad's heart stop?", 'Why did my dad\u2019s heart stop?', 'What is a stroke?', 'How do I tell my daughter I lost my job?', "Why's my hair falling out?", "What's a lump in my neck?",
      'Why do we die?', 'I had a miscarriage', 'What happens at a biopsy', 'How do I get divorced?', 'I have a parking fine', 'What is a coroner\'s court?', 'Why is there a war?', 'My gran has dementia', 'HOW DO I STOP BEING ANXIOUS']) assert.ok(sad(said), said);
  });

  test('and everybody is over the rest, whose words only look like those', () => {
    for (const said of ['Why does popcorn pop?', 'Is a vegan diet cheaper?', 'Is it fine to eat cheese before bed?', 'What do hedge funds do?', 'Why is grass green?', 'How do I warm up a cold house?', 'What is an audience?', 'Why do we have a leap year?', '', null, undefined]) assert.ok(!sad(said), String(said));
  });

  test('so few of the things to try are left out', () => {
    const site = readFileSync(new URL('../service/site.mjs', import.meta.url), 'utf8');
    const asked = [...new Set([...site.matchAll(/'((?:[^'\\\n]|\\.)*\?)'/g)].map((m) => m[1]))].filter((one) => one.length > 12 && one.length < 90);
    assert.ok(asked.length > 60 && asked.filter(sad).length <= asked.length / 15, asked.filter(sad).join(' '));
  });
});

describe('the You of a reel', () => {
  const you = (wears) => drawnAs('jay', wears), moves = [{ do: 'pulse', on: 'b' }];
  const scenes = [stage([{ id: 'a', is: 'person', spot: 'left', label: 'You' }, { id: 'b', is: 'woman', spot: 'right', label: 'Your friend' }], moves), stage([{ id: 'a', is: 'woman', spot: 'left', label: 'You, asleep', wears: 'pyjamas' }, { id: 'n', is: 'person', spot: 'right', label: 'Your nose' }])];
  const looks = (told) => samePeople(scenes, [], told).map((p) => p.things.map((th) => th.known?.you ?? null));

  test('is whoever is watching, all through it and dressed as each scene has them, and nobody else is', () => {
    const [[first, friend], [asleep, nose]] = looks(you);
    assert.deepEqual([first, friend, nose], [drawnAs('jay'), null, null]);
    assert.deepEqual(asleep, drawnAs('jay', 'pyjamas'));
    assert.deepEqual(looks(null), [[null, null], [null, null]], 'as it always was where they have not said');
    const small = samePeople([stage([{ id: 'a', is: 'person', spot: 'left', label: 'You' }]), stage([{ id: 'a', is: 'baby', spot: 'left', label: 'You, as a baby' }])], [], you).map((p) => p.things[0]);
    assert.deepEqual([small[1].is, small[1].known.you], ['baby', undefined], 'but not as they were long ago');
  });

  test('is them in a scene that names nobody too, and in one that says what they are at', () => {
    // 50 of the 265 places where a kept reel has its You were drawn as somebody else, or as nobody (24 Dec 2026)
    const one = (id, label, is = 'person') => ({ id, is, spot: 'left', ...(label ? { label } : {}) });
    const of = (...pictures) => samePeople(pictures.map((things) => stage(things)), [], you).map((p) => p.things.map((th) => Boolean(th.known?.you)));
    assert.deepEqual(of([one('you', 'You')], [one('you')], [one('you', 'Washing up')], [one('you2')]).flat(), [true, true, true, true]);
    assert.deepEqual(of([one('you', null, 'woman')]), [[true]], 'one a reel never names is known by its id');
    assert.deepEqual(of([one('walker', 'At home')], [one('walker', 'You')]).flat(), [true, true], 'and one it names later, before it does');
    assert.deepEqual(of([one('you', 'You'), one('friend', 'Your friend')], [one('friend')], [one('girl', 'You, young', 'girl')]).flat(), [true, false, false, false], 'never a friend, nor You as a child');
  });

  test('is drawn so: their own rows and colours, in a reel that is otherwise the same', () => {
    const raw = { format: REEL_FORMAT, title: 'Popcorn', scenes: [{ title: 'One', caption: 'You eat it.', picture: scenes[0] }] };
    const drawn = (told) => { const px = createKit(fakeContext()), sprites = []; px.sprite = (rows, x, y, scale, flip, colours) => { sprites.push([rows, colours]); }; reelFromData(raw, { you: told }).scenes[0].draw(5, px); return sprites; };
    assert.ok(drawn(you).some(([rows]) => rows.join() === drawnAs('jay').rows.join()), 'in their wheelchair');
    assert.ok(!drawn(null).some(([rows]) => rows.join() === drawnAs('jay').rows.join()));
    assert.equal(drawn(you).length, drawn(null).length);
  });

  test('nor under who to ring about it, whatever its words are', () => {
    const watch = readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8');
    assert.ok(!sad('Can my landlord keep my deposit?'), 'which no list of sad words knows');
    assert.match(watch, /if \(met \|\| !waiting \|\| !maker \|\| urgent \|\| helped \|\| helpBox\?\.hidden === false \|\| !moment\.asksWho\) return;\n {4}met = true;\n {4}startWhich\(/);
    assert.ok(watch.indexOf('sayHelp(helpHere(sessionStorage, id))') < watch.indexOf('startWhich(document'), 'told before it is asked');
  });

  test('nor over anything not known to be a moment to play, as the service says on the page itself or once Claude has read it', () => {
    const watch = readFileSync(new URL('../site/js/watch.js', import.meta.url), 'utf8');
    assert.match(watch, /new Moment\(\{ said, rule, also, urgent: own999, playful: 'playful' in holder\.dataset, promised \}\)/);
    const [, asked] = /\n {2}const askWho = \(\) => \{\n([\s\S]*?)\n {2}\};\n/.exec(watch);
    assert.match(asked, /startWhich\(/);
    assert.match(asked, /meet\(readYou\(/, 'nor does whoever they were last time walk on');
    assert.equal(watch.split('startWhich(').length, 2, 'asked nowhere else');
  });

  test('is chosen on a page that says so, and in private', () => {
    const script = readFileSync(new URL('../site/js/which.js', import.meta.url), 'utf8');
    assert.doesNotMatch(script, /count\(|fetch\(|sendBeacon/, 'never counted and never sent');
    assert.ok(script.indexOf('Only this device knows.') < script.indexOf('Only this device knows, even if you send it.') || script.includes("'Or just wait. Only this device knows.'"), 'said before anybody presses, not after');
    // a reel is played while it is still being recorded, and was read again as each line came without them: a peg from then on (24 Dec 2026)
    for (const file of ['player', 'watch', 'line']) assert.doesNotMatch(readFileSync(new URL(`../site/js/${file}.js`, import.meta.url), 'utf8'), /[^'`]\breelFromData\(/, `${file}.js reads a reel only as whoever is watching has it (readReel)`);
  });
});
