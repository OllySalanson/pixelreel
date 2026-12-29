import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createKit } from '../src/kit.js';
import { DRESS_LOOKS, FACED, LEGS, outfitOn, PEOPLE, personRows, THING_GROUPS, THINGS, TOPS, WEARS } from '../src/library.js';
import { PALETTE } from '../src/palette.js';
import { HAIRS, pictureProblems, samePeople, SKINS, stageLook } from '../src/pictures.js';
import { normalizeReel } from '../src/reel.js';
import { SPOTS } from '../src/stage.js';
import { fakeContext } from './fake-canvas.js';

// skin, hair, top, trousers, shoes, and an outline's head
const PERSON_LETTERS = ['S', 'H', 'C', 'T', 'U', 'F'];

describe('the library', () => {
  it('draws every thing from rows of one length, in colours it knows', () => {
    for (const [name, thing] of [...Object.entries(PEOPLE), ...Object.entries(THINGS)]) {
      assert.equal(new Set(thing.rows.map((r) => r.length)).size, 1, `${name}: every row the same length`);
      const known = new Set([...Object.keys(PALETTE), ...Object.keys(thing.colours ?? {}), ...(PEOPLE[name] ? PERSON_LETTERS : []), '.']);
      for (const row of thing.rows) for (const ch of row) assert.ok(known.has(ch), `${name}: "${ch}" is a colour it knows`);
      // drawn three picture pixels to one of its own, it fits three spots at most, and stands below the top of the picture
      assert.ok(thing.rows[0].length * 3 <= 186, `${name} fits three spots`);
      assert.ok(thing.rows.length * 3 <= 84, `${name} is not too tall`);
    }
  });

  it('says what every thing is, and groups them', () => {
    for (const [name, thing] of Object.entries(THINGS)) assert.ok(thing.says && thing.group, name);
    assert.deepEqual(Object.values(THING_GROUPS).flat().sort(), Object.keys(THINGS).sort());
    assert.ok(Object.keys(THINGS).length >= 80, 'a library of eighty things and more');
  });

  it('draws people as who they are, in any skin and hair, and the same person the same every time', () => {
    for (const name of ['woman', 'man', 'girl', 'boy', 'baby', 'older-woman', 'older-man']) {
      for (const skin of Object.keys(SKINS)) {
        for (const hair of Object.keys(HAIRS)) {
          const look = stageLook({ id: 'a', is: name, skin, hair });
          assert.equal(look.S, SKINS[skin]);
          assert.equal(look.H, HAIRS[hair]);
        }
      }
      assert.deepEqual(stageLook({ id: 'x', is: name, label: 'Laura' }), stageLook({ id: 'y', is: name, label: 'Laura' }), 'a look of their own, kept by their label');
    }
    const skins = new Set(['Ana', 'Ben', 'Cy', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal', 'Ida'].map((label) => stageLook({ id: 'p', is: 'woman', label }).S));
    assert.ok(skins.size > 1, 'nobody is one skin by default');
    assert.equal(stageLook({ id: 'g', is: 'older-man', label: 'Grandad' }).H, HAIRS.grey, 'an older person has grey hair unless told');
    assert.equal(stageLook({ id: 'p', is: 'person' }).S, undefined, 'a person is an outline: anyone at all');
  });

  it('gives anybody at all eyes and a mouth, and nobody else the colour You are', () => {
    // of 42 strangers shown one film with and without, all 30 who saw a difference chose the faces (26 Dec 2026)
    const seen = (raw) => { const g = fakeContext(), s = normalizeReel({ title: 'R', scenes: [{ title: 'S', caption: 'c', say: 'c', picture: { type: 'stage', place: 'plain', things: [{ id: 'a', is: 'person', spot: 'middle', ...raw }], moves: [{ do: 'pulse', on: 'a', at: 9 }] } }] }).scenes[0]; s.draw(5, createKit(g), s); return g.rects.map((r) => r.c); };
    assert.ok(seen({ label: 'You' }).includes(PALETTE.R), 'a mouth');
    const eyes = (rows) => rows.filter((r) => r.includes('kFkFkFk')).length;
    assert.equal(eyes(PEOPLE.person.rows), 0);
    assert.equal(eyes(FACED), 1);
    assert.deepEqual(FACED.map((r) => r.length), PEOPLE.person.rows.map((r) => r.length), 'and stands where the outline stood');
    const you = stageLook({ id: 'y', is: 'person', label: 'You' }).C;
    for (const label of ['Citizens Advice', 'Your nose', 'Neighbour', 'Ana', 'Ben', 'Cy', 'Dee', 'Eli', 'Fay', 'Gus', 'Hal', 'Ida']) assert.notEqual(stageLook({ id: 'p', is: 'person', label }).C, you, label);
  });

  it('gives somebody in their own people\'s dress a look that goes with it, in every scene, and draws anybody described as they are described', () => {
    const labels = ['Survivors', 'Herder', 'Hana', 'Ade', 'Farmer', 'Mina', 'Asha', 'Scholar', 'Dancer', 'Mother', 'Guest', 'Elder'];
    for (const [wears, { skins, hairs }] of Object.entries(DRESS_LOOKS)) {
      assert.ok(WEARS[wears], `${wears} is an outfit`);
      for (const label of labels) {
        const look = stageLook({ id: 'p', is: 'woman', label, wears });
        assert.ok(skins.some((skin) => look.S === SKINS[skin]) && hairs.some((hair) => look.H === HAIRS[hair]), `${label} in a ${wears}`);
        const said = stageLook({ id: 'p', is: 'woman', label, wears, skin: 'light', hair: 'ginger' });
        assert.deepEqual([said.S, said.H], [SKINS.light, HAIRS.ginger], 'as told');
      }
    }
    const lookOf = (label, is = 'woman') => { const look = stageLook({ id: 'p', is, label }); return [Object.keys(SKINS).find((skin) => look.S === SKINS[skin]), Object.keys(HAIRS).find((hair) => look.H === HAIRS[hair])]; };
    for (const label of ['African farmers', 'Kenyan runner', 'Zulu army', 'Windrush arrival', 'West Indian nurse']) assert.deepEqual(lookOf(label), ['deep', 'black'], label);
    for (const label of ['Egyptian baker', 'Indian soldiers', 'Bengal villagers', 'Aztecs', 'M\u0101ori']) assert.ok(['medium', 'deep'].includes(lookOf(label)[0]) && lookOf(label)[1] === 'black', label);
    for (const label of ['Japanese family', 'Chinese workers']) assert.ok(['light', 'medium'].includes(lookOf(label)[0]) && lookOf(label)[1] === 'black', label);
    assert.deepEqual(lookOf('Windrush elder', 'older-man'), ['deep', 'grey'], 'grey hair, being older');
    const many = (people) => new Set(['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'].map((n) => lookOf(`${n} ${people}`)[0])).size;
    for (const people of ['South Africans', 'Romans', 'British soldiers', 'Israelis', 'Palestinians', 'Maya']) assert.ok(many(people) > 1, `${people} are of every look`);
    const [dressed, not] = samePeople([{ wears: 'sari' }, {}].map((more) => ({ type: 'stage', things: [{ id: 'a', is: 'woman', label: 'Survivors', ...more }] }))).map((p) => stageLook(p.things[0]));
    assert.deepEqual([dressed.S, dressed.H], [not.S, not.H], 'the same person, dressed so or not');
    assert.ok(TOPS.includes(stageLook({ id: 'p', is: 'person' }).C), 'in a colour of their own');
    assert.equal(stageLook({ id: 'h', is: 'house' }), null);
  });

  describe('one person all through a reel (a son with another face when he "Feels better", 23 Dec 2026)', () => {
    /** The looks, and who they are drawn as, of the people in these scenes, each a list of things. */
    const cast = (...scenes) => samePeople(scenes.map((things) => ({ type: 'stage', place: 'home', things, moves: [] }))).map((p) => p.things.map((th) => ({ is: th.is, look: stageLook(th) })));
    const son = (label, more) => ({ id: 'son', is: 'boy', spot: 'left', ...(label ? { label } : {}), ...more });

    it('keeps their look when their label changes, and when they have none', () => {
      const [[a], [b], [c]] = cast([son('Your son')], [son('Feels better')], [son()]);
      assert.notDeepEqual(stageLook(son('Your son')), stageLook(son('Feels better')), 'by their labels alone they would differ');
      assert.deepEqual([b.look, c.look], [a.look, a.look]);
      const [[d], , [e]] = cast([son('Your son')], [son('You')], [{ ...son('You'), id: 'x' }]);
      assert.deepEqual(e.look, d.look, 'nor when a scene calls them something else and gives them another id');
    });

    it('gives whoever is dressed for a job a face, all through the reel, and leaves a plain outline as it is', () => {
      // 24 Dec 2026: a nurse was an outline all one colour, uniform and head alike, so blue in the face with no eyes
      const nurse = (more) => ({ id: 'nurse', is: 'person', spot: 'left', label: 'Nurse', ...more });
      const [[on], [off, you]] = cast([nurse({ wears: 'nurse' })], [nurse(), { id: 'you', is: 'person', spot: 'right', label: 'You' }]);
      assert.ok(['woman', 'man'].includes(on.is) && Object.values(SKINS).includes(on.look.S), 'somebody, with skin and hair');
      assert.deepEqual([off.is, off.look.S, off.look.H], [on.is, on.look.S, on.look.H], 'and the same one out of uniform');
      assert.equal(you.is, 'person');
      const says = (line) => samePeople([{ type: 'stage', place: 'home', things: [nurse({ wears: 'nurse' })], moves: [] }], [line])[0].things[0].is;
      assert.deepEqual([says('She cleans your arm.'), says('Then he puts on a plaster.')], ['woman', 'man'], 'as the line calls them');
      // "You" was a man in a gown for a smear test, and "Your dad" a woman where the nurse was a she (25 Dec 2026)
      const gown = (label, line) => samePeople([{ type: 'stage', place: 'home', things: [{ id: 'p', is: 'person', spot: 'left', label, wears: 'hospital-gown' }], moves: [] }], [line])[0].things[0].is;
      for (const [label, line, is] of [
        ['You', 'Your cervical screening is due.', 'woman'], ['Patient', 'A smear test takes five minutes.', 'woman'], ['You', 'Your prostate check is on Monday.', 'man'],
        ['Your dad', 'The nurse will ring you when she has the results.', 'man'], ['Your mum', 'The consultant says he will see her on Monday.', 'woman'], ['Mrs Smith', 'Come in.', 'woman'], ['Mr Smith', 'Come in.', 'man'],
        ["Your son's teacher", 'She is new here.', 'woman']
      ]) assert.equal(gown(label, line), is, `${label}: ${line}`);
      // and "Your child", in a school uniform or a gown, was a grown-up in one (25 Dec 2026)
      const worn = (label, wears, line = 'It starts on Monday.') => samePeople([{ type: 'stage', place: 'home', things: [{ id: 'p', is: 'person', spot: 'left', label, wears }], moves: [] }], [line])[0].things[0].is;
      for (const [label, wears, line, is] of [['Your child', 'hospital-gown', 'He can go home at four.', 'boy'], ['Pupil', 'school-uniform', 'She has a new teacher.', 'girl'], ['Your son', 'school-uniform', '', 'boy'], ['Your daughter', 'school-uniform', '', 'girl'], ['Sam, aged 7', 'pyjamas', 'He is asleep.', 'boy'],
        ["Your child's nurse", 'nurse', 'She is new here.', 'woman'], ['Child benefit officer', 'suit', 'He rings back.', 'man'], ['Your son', 'suit', '', 'man']]) assert.equal(worn(label, wears, line), is, `${label}, ${wears}`);
      assert.ok(['girl', 'boy'].includes(worn('Your child', 'winter-coat')));
      const [gowned, home] = samePeople([{ wears: 'pyjamas' }, {}].map((more) => ({ type: 'stage', place: 'home', things: [{ id: 'p', is: 'person', spot: 'left', label: 'Your child', ...more }], moves: [] })), ['She is poorly.', 'And well again.']).map((p) => p.things[0].is);
      assert.deepEqual([gowned, home], ['girl', 'girl'], 'the same child all through');
      assert.equal(gown('You', 'The nurse will ring you when she can.'), gown('You', 'The nurse will ring you when he can.'), 'what is said of the nurse is not said of you');
      assert.equal(gown('You', 'Your wife is pregnant, and you can come too.'), gown('You', 'You can come too.'), 'nor what is said of somebody of yours');
      const seen = Object.keys(WEARS).filter((name) => WEARS[name]).map((wears) => cast([{ id: wears, is: 'person', spot: 'left', wears }])[0][0]);
      assert.ok(seen.every(({ is }) => is !== 'person'), 'whatever they wear');
      const women = seen.filter(({ is }) => is === 'woman').length / seen.length;
      assert.ok(women > 0.4 && women < 0.6, `as often a woman as a man: ${women}`);
    });

    it('keeps the skin and hair any scene says, and lets each scene say its own clothes', () => {
      const [[a], [b]] = cast([son('Your son')], [son('Feels better', { skin: 'deep', hair: 'blonde', wears: 'pyjamas' })]);
      assert.deepEqual([a.look.S, a.look.H], [SKINS.deep, HAIRS.blonde], 'also in the scenes before it');
      assert.deepEqual([b.look.S, b.look.H], [SKINS.deep, HAIRS.blonde]);
      assert.ok(SKINS.deep && HAIRS.blonde && b.look.C !== a.look.C, 'with pyjamas on in one');
      const [[boy], [old]] = cast([son('Sam', { hair: 'ginger' })], [son('Sam, at 80', { is: 'older-man' })]);
      assert.equal(old.look.H, HAIRS.grey, 'grown old, they are grey');
      assert.equal(old.look.S, boy.look.S);
    });

    it('is not a faceless outline in one scene and a woman in another', () => {
      const you = (is, label = 'You') => ({ id: 'you', is, spot: 'left', label });
      assert.deepEqual(cast([you('person')], [you('woman')], [you('person', 'Tired')]).map(([x]) => x.is), ['woman', 'woman', 'woman']);
      assert.deepEqual(cast([you('person')], [you('person', 'Tired')]).map(([x]) => x.is), ['person', 'person'], 'an outline all through stays one');
      assert.deepEqual(cast([you('person')], [you('woman')], [you('man')]).map(([x]) => x.is), ['person', 'woman', 'man'], 'nor is it guessed who');
      assert.deepEqual(cast([you('person')], [you('boy')]).map(([x]) => x.is), ['person', 'boy'], 'and a grown-up does not turn into a child');
    });

    it('knows "Your daughter" and "Daughter" for one girl, whatever their ids, as a crowded scene shortens a label', () => {
      const girl = (id, label, more) => ({ id, is: 'girl', spot: 'left', label, ...more }), looks = (...scenes) => cast(...scenes).map((all) => all.map((x) => x.look));
      const [[a], [b], [c]] = looks([girl('a', 'Your daughter')], [girl('b', 'Daughter')], [girl('c', 'the daughter')]);
      assert.notDeepEqual(stageLook(girl('a', 'Your daughter')), stageLook(girl('b', 'Daughter')), 'by their labels alone they would differ');
      assert.deepEqual([b, c], [a, a]);
      const [[d], [e]] = looks([girl('a', 'Daughter')], [girl('b', 'Your daughter')]);
      assert.deepEqual(e, d, 'whichever comes first');
      const own = (label) => stageLook(girl('z', label));
      assert.deepEqual(looks([girl('a', 'Your mum')], [girl('b', 'His mum')]).flat(), [own('Your mum'), own('His mum')], 'two mums are two');
      assert.deepEqual(looks([girl('a', 'Your mum')], [girl('b', 'His mum')], [girl('c', 'Mum')]).flat()[2], own('Mum'), 'and which of them "Mum" is, is not guessed');
      const [[f, g]] = looks([girl('a', 'Your friend'), girl('b', 'Friend', { spot: 'right' })]);
      assert.notDeepEqual(f, g, 'stood in one scene they are two');
    });

    it('leaves two people two people', () => {
      const looks = (id, is, first, second) => cast([{ id, is, spot: 'left', label: first }], [{ id, is, spot: 'left', label: second }]).map(([x]) => x.look);
      const own = (is, ...labels) => labels.map((label) => stageLook({ id: 'z', is, label }));
      assert.deepEqual(looks('anne', 'woman', 'Anne Boleyn', 'Anne of Cleves'), own('woman', 'Anne Boleyn', 'Anne of Cleves'), 'who share a name');
      for (const id of ['a', 'p1', 'woman', 'crowd']) assert.deepEqual(looks(id, 'woman', 'Voters', 'Critics'), own('woman', 'Voters', 'Critics'), `an id that does not say who: ${id}`);
      const [, [one, two]] = cast([son('You')], [son('Pupil'), { id: 'you', is: 'boy', spot: 'right', label: 'You' }]);
      assert.notDeepEqual(one.look, two.look, 'stood in one scene');
    });

    it('is so when a reel is played', () => {
      const scene = (label) => ({ title: 'T', caption: 'C', picture: { type: 'stage', place: 'home', things: [son(label)], moves: [{ do: 'cheer', who: 'son', at: 1 }] } });
      const colours = (raw) => normalizeReel({ title: 'R', scenes: raw }).scenes.map((s) => { const g = fakeContext(), used = new Set(), fill = g.fillRect; g.fillRect = (...box) => { used.add(g.fillStyle); return fill?.apply(g, box); }; s.draw(3, createKit(g)); return [...used].sort(); });
      const [a, b] = colours([scene('Your son'), scene('Feels better')]);
      assert.deepEqual(b, a, 'both scenes are drawn in the same colours');
    });
  });

  it('dresses people for what they do, and in everyday clothes otherwise', () => {
    for (const wears of Object.keys(WEARS)) {
      const look = stageLook({ id: 'a', is: 'man', wears }), colours = outfitOn('man', wears);
      assert.equal(look.C, colours?.C ?? look.C, wears);
      if (!colours?.C) assert.ok(TOPS.includes(look.C), `${wears}: an everyday top`);
      if (!colours?.T) assert.ok(LEGS.includes(look.T), `${wears}: everyday trousers`);
      for (const name of ['woman', 'man', 'girl', 'boy', 'older-woman', 'older-man']) {
        const rows = personRows(name, wears === 'everyday' ? null : wears);
        assert.equal(new Set(rows.map((r) => r.length)).size, 1, `${name} in ${wears}: rows of one length`);
        assert.ok(rows.length * 3 <= 84, `${name} in ${wears} is not too tall`);
        if (outfitOn(name, wears)?.A) assert.ok(rows.join('').includes('A') || outfitOn(name, wears).hat, `${name} in ${wears} shows its accent`);
      }
    }
    assert.ok(pictureProblems({ type: 'stage', place: 'home', things: [{ id: 'h', is: 'house', spot: 'left', wears: 'suit' }], moves: [{ do: 'pulse', on: 'h' }] })
      .some((p) => p.includes('only a person wears')));
  });

  it('draws every outfit on every person in colours their look gives, each colour it names showing, and narrow enough for a spot', () => {
    for (const [wears, outfit] of Object.entries(WEARS)) {
      if (!outfit) continue;
      assert.ok(outfit.says && outfit.who?.length, `${wears} says whom it is for, and the words for them`);
      for (const name of Object.keys(PEOPLE)) {
        const rows = personRows(name, wears), look = stageLook({ id: 'a', is: name, wears });
        for (const ch of new Set(rows.join(''))) assert.ok(ch === '.' || look[ch] || PALETTE[ch], `${name} in ${wears}: "${ch}" has a colour`);
        assert.ok(rows[0].length <= 17, `${name} in ${wears} is ${rows[0].length} across, and fits a spot`);
      }
      const shown = new Set(['woman', 'man'].flatMap((name) => [...personRows(name, wears).join('')]));
      for (const slot of ['A', 'Z', 'U']) if (outfit[slot]) assert.ok(shown.has(slot), `${wears}: its ${slot} is drawn somewhere`);
    }
  });

  it('dresses men and boys, and a baby, in their own clothes where an outfit is not the same on everybody', () => {
    for (const name of ['man', 'boy', 'older-man']) {
      assert.deepEqual(personRows(name, 'qipao'), personRows(name, 'tang-suit'), `a ${name} has a tang suit, never the qipao, which is a woman's dress`);
      assert.ok(personRows(name, 'native-american-dress').join('').includes('T'), `a ${name} has a shirt and leggings, never the dress`);
    }
    for (const name of ['woman', 'girl', 'older-woman', 'person']) assert.ok(!personRows(name, 'native-american-dress').join('').includes('T'), `a ${name} has the dress`);
    assert.deepEqual([...new Set(personRows('baby', 'native-american-dress').slice(5).join(''))].sort(), ['.', 'C', 'Z'], 'a baby has only a wrap');
    assert.equal(stageLook({ id: 'a', is: 'man', wears: 'qipao' }).T, WEARS['tang-suit'].T, 'in their own colours too');
    assert.equal(outfitOn('man', 'police'), WEARS.police, 'and an outfit that is the same on everybody is left as it is');
    assert.equal(outfitOn('man', undefined), null);
    for (const name of ['man', 'boy', 'older-man']) {
      assert.deepEqual(personRows(name, 'gele'), personRows(name, 'agbada'), `a ${name} has the agbada, never the gele, which is a woman's`);
      for (const [wears, hat] of [['folk-dress', 'flower-ribbons'], ['catrina', 'catrina-hat'], ['xhosa-dress', 'xhosa-wrap']]) assert.notEqual(outfitOn(name, wears).hat, hat, `a ${name} in ${wears} has no ${hat}`);
    }
    assert.equal(outfitOn('baby', 'folk-dress').hat, null, 'nor has a baby a crown of flowers');
    for (const name of ['woman', 'girl', 'older-woman']) {
      assert.deepEqual(personRows(name, 'agbada'), personRows(name, 'gele'), `a ${name} has the gele, never the agbada, which is a man's`);
      assert.equal(outfitOn(name, 'galabeya').hat, null, `a ${name} has no turban`);
    }
    for (const [wears, outfit] of Object.entries(WEARS)) for (const whose of ['men', 'women', ...Object.keys(PEOPLE)]) {
      for (const slot of Object.keys(outfit?.[whose] ?? {})) assert.notDeepEqual(outfit[whose][slot], outfit[slot], `${wears}: what it says of ${whose} is different`);
    }
  });

  it('keeps who people are in what they wear: their skin and eyes show, under any helmet or hood', () => {
    for (const [wears, outfit] of Object.entries(WEARS)) {
      if (!outfit) continue;
      for (const name of Object.keys(PEOPLE).filter((n) => !PEOPLE[n].outline)) {
        // the face is in the top of them, above their hands
        const rows = personRows(name, wears), top = rows.slice(0, Math.floor(rows.length * 0.55));
        assert.ok(top.join('').includes('S'), `${name} in ${wears}: their skin shows`);
        const eyes = top.some((r, i) => [...r].some((ch, j) => 'kw'.includes(ch) && [r[j - 1], r[j + 1], top[i - 1]?.[j], top[i + 1]?.[j]].includes('S')));
        assert.ok(eyes, `${name} in ${wears}: their eyes show`);
      }
    }
  });

  it('dresses an outline on its body, one colour all over unless what it wears says otherwise', () => {
    const plain = stageLook({ id: 'p', is: 'person' });
    assert.equal(plain.F, plain.C, 'its head the colour of its top');
    assert.equal(plain.T, plain.C, 'and its legs');
    for (const wears of ['hi-vis', 'suit', 'apron']) {
      const rows = personRows('person', wears), body = rows.findIndex((r) => r.includes('C'));
      assert.ok(!rows.slice(0, body).join('').match(/[AT]/), `${wears}: nothing of it on the outline's head`);
      assert.ok(stageLook({ id: 'p', is: 'person', wears }).A, `${wears}: its accent has a colour`);
    }
    const gown = personRows('person', 'ball-gown');
    assert.ok(gown.at(-2).includes('kC'), 'a long garment on an outline is outlined too');
    for (const wears of Object.keys(WEARS).filter((name) => WEARS[name])) assert.ok(!personRows('person', wears).join('').includes('S'), `${wears}: an outline is anyone, so no skin shows in it`);
  });

  it('dresses a person over their own rows: what is not long or a helmet leaves their shape as it was', () => {
    assert.deepEqual(personRows('man', 'police'), ['...kkkkkkk...', '..kBBBBBBBk..', '..kwkwkwkwk..', '..kkkkkkkkk..', '...HSSSSSH...', '...SSkSkSS...', '...SSSSSSS...',
      '...SSSRSSS...', '....SSSSS....', '.....SSS.....', '...CCAAACC...', '..CCCCCCCCC..', '.CCCCCCCCCCC.', '.CCCCCCCCCCC.', '.SCCCCCCCCCS.', '.S.CCCCCCC.S.', '...CCCCCCC...',
      '...TTTTTTT...', '...TTTTTTT...', '...TTT.TTT...', '...TTT.TTT...', '...TTT.TTT...', '...TTT.TTT...', '..UUUU.UUUU..']);
    assert.deepEqual(personRows('woman', 'builder'), ['....kkkkk....', '...kyyyyyk...', '..kyyyyyyyk..', '..kkkkkkkkk..', '..HHHHHHHHH..', '..HHSSSSSHH..', '..HSSkSkSSH..',
      '..HSSSSSSSH..', '..HHSSRSSHH..', '..HHHSSSHHH..', '..HHH.S.HHH..', '...HCCCCCH...', '..CCCCCCCCC..', '.SCCCCCCCCCS.', '.SAAAAAAAAAS.', '.S.AAAAAAA.S.', '.S.CCCCCCC.S.',
      '...TTTTTTT...', '..TTTTTTTTT..', '..TTTTTTTTT..', '.TTTTTTTTTTT.', '....SS.SS....', '....SS.SS....', '....SS.SS....', '...UUU.UUU...']);
    const legs = (name, wears) => personRows(name, wears).slice(-4, -1).join('');
    assert.ok(!legs('woman', 'spacesuit').includes('S'), 'a spacesuit covers her legs');
    assert.ok(legs('woman', 'toga').includes('S'), 'a toga shows them');
    assert.ok(legs('man', 'sports-kit').includes('S'), 'and so do shorts');
    assert.ok(!legs('girl', 'ball-gown').includes('U'), 'a gown reaches the floor');
  });

  it('can put every thing and every person on a stage', () => {
    const names = [...Object.keys(PEOPLE), ...Object.keys(THINGS)], spots = Object.keys(SPOTS);
    for (let i = 0; i < names.length; i += 3) {
      const things = names.slice(i, i + 3).map((is, n) => ({ id: `t${n}`, is, spot: spots[n * 2], label: is }));
      const p = { type: 'stage', place: 'street', things, moves: [{ do: 'send', what: 'parcel', from: 't0', to: things.at(-1).id === 't0' ? 't0' : things.at(-1).id }] };
      if (things.length === 1) p.moves = [{ do: 'pulse', on: 't0' }];
      assert.deepEqual(pictureProblems(p), [], names.slice(i, i + 3).join(', '));
      const g = fakeContext(), px = createKit(g);
      for (const t of [0, 1, 3]) px.picture(p, t);
    }
  });
});
