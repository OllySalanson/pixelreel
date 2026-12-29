import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { reelFromData, reelSchema } from '../src/format.js';
import { ICONS } from '../src/icons.js';
import { createKit } from '../src/kit.js';
import { LEGS, THINGS } from '../src/library.js';
import { pictureProblems } from '../src/pictures.js';
import { normalizeReel } from '../src/reel.js';
import { AIR, clockAt, countSays, dayNamed, DRAWN_MAX, drawingsProblems, drawStage, GROUND, isPlaceDrawing, isPlaceName, isThingName, MOVES, moveTimes, nearestThing, PLACE_SIZE, PLACES, SKY, SPOTS, STAGE_MAX, stageProblems, timeNamed, weatherOf } from '../src/stage.js';
import { readPictures, STAND_IN } from '../service/bank.mjs';
import { paceStage, pacePicture } from '../service/pacing.mjs';
import { fakeContext } from './fake-canvas.js';

/** The bank's pictures, by name. */
const bank = new Map(readPictures().map((d) => [d.name, d]));

const realCanvas = await import('@napi-rs/canvas').catch(() => null);

const stage = (more = {}) => ({
  type: 'stage',
  place: 'street',
  things: [{ id: 'home', is: 'house', spot: 'left', label: 'Your home' }, { id: 'bank', is: 'bank', spot: 'right', label: 'The bank' }, { id: 'you', is: 'woman', spot: 'middle', hair: 'ginger' }],
  moves: [{ do: 'send', what: 'letter', from: 'bank', to: 'home', cue: 'sends a letter' }, { do: 'pile', on: 'bank', count: 4, cue: 'what you owe' }],
  ...more
});
const reel = (picture) => ({ format: 'pixelreel/1', title: 'Bill', scenes: [{ title: 'Bill', caption: 'A bill.', say: 'The bank sends a letter, saying what you owe.', picture }] });

describe('the stage', () => {
  it('is a picture a reel.json can hold', () => {
    assert.deepEqual(pictureProblems(stage()), []);
    assert.equal(reelFromData(reel(stage())).scenes.length, 1);
  });

  it('under a title has what stands as high as its words behind them, and whoever only reaches the dark in front of it', () => {
    // 24 Dec 2026: "machines and wrapping" was white on the white foil put on a capsule, and 10 of 62 reels had something in their title's words
    const shade = 80, opened = (tall) => {
      const g = fakeContext(), tower = { rows: Array(tall).fill('R'.repeat(12)), colours: { R: '#123456' } };
      drawStage(9, createKit(g), { place: 'meadow', things: [{ id: 'a', is: 'tower', spot: 'middle' }], moves: [], shade }, () => null, { tower });
      const dark = g.rects.findIndex(({ c }) => c === 'rgba(11, 18, 32, 0.8)'), its = g.rects.flatMap(({ c, y }, i) => (c === '#123456' ? [{ y, i }] : []));
      return { top: Math.min(...its.map(({ y }) => y)), behind: its.some(({ i }) => i < dark), over: its.some(({ i }) => i > dark), clips: g.clips };
    };
    assert.deepEqual(opened(24), { top: 74, behind: false, over: true, clips: [] }, 'the words end at 73');
    assert.deepEqual(opened(26), { top: 68, behind: true, over: true, clips: [[[0, 0, 320, shade]], [[0, shade + 1, 320, 180 - shade - 1]]] }, 'and what is in them is dark down to the line');
  });

  it('says how many things and moves a stage needs, not only that they are a list, when a list is empty', () => {
    assert.deepEqual(pictureProblems(stage({ moves: [] })), [`picture.moves must be a list of 1 to ${STAGE_MAX.moves} moves, so the picture shows something happening`]);
    assert.match(pictureProblems(stage({ things: [] }))[0], /^picture\.things must be a list of 1 to \d+ things/);
    assert.deepEqual(pictureProblems(stage({ moves: 'pulse' })), ['picture.moves must be a list']);
  });

  it('names the thing a misspelt or plural name was meant to be, and nothing for a thing it does not have', () => {
    assert.deepEqual(['kettel', 'Kettles', 'piggy bank', 'Gas Meter', 'buses', 'recipt', 'laptp'].map(nearestThing), ['kettle', 'kettle', 'piggy-bank', 'gas-meter', 'bus', 'receipt', 'laptop']);
    assert.deepEqual(['unicorn', 'teacher', 'xyz', 'cow', undefined].map(nearestThing), [null, null, null, null, null]);
    const [problem] = stageProblems(stage({ things: [{ id: 'k', is: 'kettel', spot: 'middle' }], moves: [{ do: 'pulse', on: 'k' }] }));
    assert.match(problem, /^picture\.things\[0\]: "kettel" is not something the stage can draw \(did you mean "kettle"\?\); it can draw /);
  });

  it('says what is wrong with a stage, every fault at once', () => {
    const wrong = stageProblems({
      place: 'moon',
      things: [{ id: 'a', is: 'house', spot: 'left' }, { id: 'a', is: 'spaceship', spot: 'left', label: 'one two three four' }, { id: 'c', is: 'car', spot: 'nowhere' }],
      moves: [{ do: 'fly' }, { do: 'send', from: 'a', to: 'zz', what: 'letter' }, { do: 'say', who: 'a', text: 'far too many words to say here' }, { do: 'walk', who: 'a', to: 'b' }]
    });
    for (const bit of ['place must be one of', 'an id of its own', '"spaceship" is not something', 'label must be 3 words', 'stands where "a" does', 'spot must be one of',
      '.do must be one of', '.to must be the id', '.text must be 4 words', '.to must be a spot']) {
      assert.ok(wrong.some((p) => p.includes(bit)), `says ${bit}: ${wrong.join(' | ')}`);
    }
  });

  it('tells a thing with no id from one whose id another thing has already', () => {
    const [first, second] = [stage({ things: [{ is: 'house', spot: 'left' }] }), stage({ things: [{ id: 'a', is: 'house', spot: 'left' }, { id: 'a', is: 'bank', spot: 'right' }] })]
      .map((p) => stageProblems({ ...p, moves: [{ do: 'pulse', on: 'a' }] }));
    assert.ok(first.includes('picture.things[0] needs an id of its own, a short name the moves can use'), first.join(' | '));
    assert.ok(second.includes('picture.things[1]: "a" is the id of another thing too; give each thing an id of its own, for the moves to name it by'), second.join(' | '));
  });

  it('keeps a big thing clear of its neighbours, and the air apart from the ground', () => {
    const things = [{ id: 'a', is: 'house', spot: 'left' }, { id: 'b', is: 'car', spot: 'middle' }];
    assert.ok(stageProblems(stage({ things, moves: [{ do: 'pulse', on: 'a' }] })).some((p) => p.includes('too wide to stand side by side')));
    const apart = [{ id: 'a', is: 'house', spot: 'left' }, { id: 'b', is: 'woman', spot: 'middle' }, { id: 'c', is: 'car', spot: 'far-right' }];
    assert.deepEqual(stageProblems(stage({ things: apart, moves: [{ do: 'pulse', on: 'a' }] })), [], 'a house beside a person is fine');
    const air = [{ id: 'a', is: 'house', spot: 'left' }, { id: 'b', is: 'cloud', spot: 'left', up: true }];
    assert.deepEqual(stageProblems(stage({ things: air, moves: [{ do: 'pulse', on: 'a' }] })), []);
  });

  it('gives only people a skin and hair', () => {
    const things = [{ id: 'a', is: 'house', spot: 'left', skin: 'deep' }, { id: 'b', is: 'man', spot: 'right', hair: 'purple' }];
    const wrong = pictureProblems(stage({ things, moves: [{ do: 'pulse', on: 'a' }] }));
    assert.ok(wrong.some((p) => p.includes('things[0].skin: only a woman')), wrong.join(' | '));
    assert.ok(wrong.some((p) => p.includes('things[1].hair must be one of')), wrong.join(' | '));
  });

  it('sends back a walk that ends where another thing stands, unless it has left', () => {
    const things = [{ id: 'boy', is: 'boy', spot: 'left', label: 'You' }, { id: 'sea', is: 'water', spot: 'middle', label: 'The sea' }, { id: 'shade', is: 'umbrella', spot: 'far-right', label: 'Beach' }];
    // as a real reel had it (5 Dec 2026): the sea walked onto the umbrella, and their labels ran together
    assert.deepEqual(pictureProblems(stage({ place: 'sea', things, moves: [{ do: 'walk', who: 'sea', to: 'far-right' }] })),
      ['picture.moves[0]: "sea" walks to far-right, where "shade" stands; walk it to a free spot, or have "shade" leave first']);
    assert.deepEqual(pictureProblems(stage({ place: 'sea', things, moves: [{ do: 'leave', who: 'shade' }, { do: 'walk', who: 'sea', to: 'far-right' }] })), [], 'a spot is free once its thing has left');
    assert.deepEqual(pictureProblems(stage({ place: 'sea', things, moves: [{ do: 'walk', who: 'sea', to: 'right' }, { do: 'walk', who: 'boy', to: 'middle' }] })), [], 'or once its thing has walked on');
    assert.equal(pictureProblems(stage({ place: 'sea', things, moves: [{ do: 'walk', who: 'sea', to: 'right' }, { do: 'walk', who: 'boy', to: 'right' }] })).length, 1, 'and taken again by a walk');
    assert.deepEqual(pictureProblems(stage({ place: 'sea', things: [...things, { id: 'gull', is: 'cloud', spot: 'left', up: true }], moves: [{ do: 'walk', who: 'gull', to: 'far-right' }] })), [], 'a thing in the air is above the ground, not on it');
  });

  it('draws every place and every move at every moment, inside the picture', () => {
    const all = Object.keys(MOVES);
    for (const place of Object.keys(PLACES)) {
      const p = stage({
        place,
        things: [{ id: 'r', is: 'reelie', spot: 'far-left' }, { id: 'a', is: 'woman', spot: 'left', label: 'Ana' }, { id: 'b', is: 'bank', spot: 'right', label: 'Bank' }, { id: 'c', is: 'cloud', spot: 'middle', up: true }],
        moves: [{ do: 'arrive', who: 'c' }, { do: 'send', what: 'money', from: 'a', to: 'b', again: true }, { do: 'block', from: 'a', to: 'b' }, { do: 'count', on: 'b', to: 81.15, before: '£' }, { do: 'say', who: 'r', text: 'Look!' }, { do: 'walk', who: 'r', to: 'middle' }]
      });
      assert.deepEqual(pictureProblems(p), [], place);
      const g = fakeContext(), px = createKit(g);
      for (const t of [0, 0.3, 1, 2.5, 4, 7, 20]) px.picture(p, t);
      assert.equal(g.depth, 0);
      // a label is never cut off at the edge (the clouds may drift off it)
      for (const tx of g.texts) {
        const w = tx.str.length * (parseFloat(tx.font) / 2), left = tx.x - (g.textAlign === 'center' ? w / 2 : 0);
        assert.ok(tx.x >= 0 && tx.x <= 320 && tx.y >= 0 && tx.y < 180 && left > -w, `${place}: "${tx.str}" is inside the picture`);
      }
    }
    // the rest of the moves, one stage each
    for (const move of all) {
      const m = { do: move, ...{ arrive: { who: 'a' }, send: { what: 'letter', from: 'a', to: 'b' }, flow: { from: 'a', to: 'b' }, wave: { from: 'a', to: 'b' }, block: { from: 'a', to: 'b' }, pile: { on: 'a', count: 10 }, meter: { on: 'a', to: 0.5 }, count: { on: 'a', to: 3, after: ' days' }, mark: { on: 'a', with: 'tick' }, pulse: { on: 'a' }, say: { who: 'a', text: 'Hello' }, walk: { who: 'a', to: 'far-right' }, leave: { who: 'a' },
        fall: { what: 'letter' }, rise: { on: 'a' }, grow: { who: 'a' }, shrink: { who: 'a' }, burst: { on: 'a', again: true }, launch: { who: 'a' }, burn: { on: 'a' }, break: { who: 'a' }, shake: { who: 'a', again: true }, crash: { who: 'a', to: 'b' }, glow: { on: 'a' }, spin: { who: 'a' }, beat: { who: 'a' }, cheer: {},
        fight: { who: 'a', to: 'b' }, change: { who: 'a', what: 'star' }, eat: { who: 'a', what: 'apple' }, pour: { from: 'a', to: 'b' }, orbit: { who: 'a', to: 'b' }, put: { what: 'a', on: 'b' }, join: { from: 'a', to: 'b' }, push: { from: 'a', to: 'b', again: true } }[move] };
      assert.ok(Object.keys(m).length > 1 || move === 'cheer', `${move} is tried`);
      for (const things of [[{ id: 'a', is: 'phone', spot: 'left' }, { id: 'b', is: 'computer', spot: 'right' }, { id: 'c', is: 'reelie', spot: 'far-left' }], [{ id: 'a', is: 'cloud', spot: 'far-left', up: true }, { id: 'b', is: 'woman', spot: 'right', flip: true, label: 'Ana' }]]) {
        const p = stage({ things, moves: [m] });
        assert.deepEqual(pictureProblems(p), [], move);
        const g = fakeContext(), px = createKit(g);
        for (const t of [0, 0.7, 1, 1.3, 2, 3, 9]) px.picture(p, t);
        assert.equal(g.depth, 0, `${move} leaves the canvas as it found it`);
      }
    }
  });

  it('keeps a long label at either end of the stage wholly inside the picture', () => {
    const p = stage({
      place: 'outside',
      things: [{ id: 'van', is: 'van', spot: 'far-left', label: 'Collection' }, { id: 'you', is: 'person', spot: 'middle', label: 'Sorting' }, { id: 'fire', is: 'fire', spot: 'far-right', label: 'Processing plant' }],
      moves: [{ do: 'pulse', on: 'you' }]
    });
    assert.deepEqual(pictureProblems(p), []);
    const g = fakeContext(), px = createKit(g);
    px.picture(p, 7);
    const labels = g.texts.filter((tx) => ['Collection', 'Processing plant'].includes(tx.str));
    assert.ok(labels.length >= 2, 'both labels are drawn');
    for (const tx of labels) {
      const w = tx.str.length * (parseFloat(tx.font) / 2);
      assert.ok(tx.x - w / 2 >= 0 && tx.x + w / 2 <= 320, `"${tx.str}" (${tx.x - w / 2} to ${tx.x + w / 2}) is inside the picture, not cut off at its edge`);
    }
  });

  it('writes the name of what nobody has drawn on its plain card, and nothing under it', () => {
    const raw = { ...reel(stage({ things: [{ id: 'a', is: 'air-raid-siren', spot: 'left', label: 'Siren' }, { id: 'b', is: 'house', spot: 'right', label: 'Home' }, { id: 'c', is: 'poppy-wreath', spot: 'middle' }], moves: [{ do: 'pulse', on: 'b' }] })), drawings: { 'air-raid-siren': STAND_IN, 'poppy-wreath': STAND_IN } };
    const [scene] = reelFromData(raw).scenes, at = (t) => { const g = fakeContext(); scene.draw(t, createKit(g), scene); return g; };
    const g = at(3), said = g.texts.filter((one) => one.str === 'Siren');
    assert.equal(new Set(said.map((one) => one.y)).size, 1, 'said once');
    assert.ok(g.texts.some((one) => one.str.startsWith('Poppy')), 'by its own name, where it has no label');
    const card = g.rects.filter((r) => r.c === '#fdf6e3' && r.x < said[0].x && r.x + r.w > said[0].x && r.y < said[0].y && r.y + r.h > said[0].y);
    assert.ok(card.length, 'on the card');
  });

  it('writes it on the card that is sent from one to another too, which flew over blank', () => {
    const things = [{ id: 'a', is: 'house', spot: 'left', label: 'You' }, { id: 'b', is: 'bank', spot: 'right', label: 'Clinic' }];
    const raw = { ...reel(stage({ things, moves: [{ do: 'send', what: 'swab-result', from: 'a', to: 'b', at: 1 }] })), drawings: { 'swab-result': STAND_IN } };
    const [scene] = reelFromData(raw).scenes, said = (t) => { const g = fakeContext(); scene.draw(t, createKit(g), scene); return g.texts.map((one) => one.str).filter((one) => /Swab|result/.test(one)); };
    assert.match(said(1.7).join(' '), /Swab result/);
    assert.deepEqual([said(0.5), said(6)], [[], []], 'only while it goes across');
    // between two things in the sky, whose tops are as high as there is room for
    const sky = { ...raw, scenes: [{ ...raw.scenes[0], picture: stage({ things: [{ ...things[0], is: 'cloud', up: true }, { ...things[1], is: 'cloud', up: true }], moves: [{ do: 'send', what: 'council-tax-bill', from: 'a', to: 'b', at: 1 }] }) }], drawings: { 'council-tax-bill': STAND_IN } };
    const [high] = reelFromData(sky).scenes, g = fakeContext();
    for (let t = 1.1; t < 2.4; t += 0.1) high.draw(t, createKit(g), high);
    const tops = g.texts.filter((one) => /Council|tax|bill/.test(one.str)).map((one) => one.y);
    assert.ok(tops.length && Math.min(...tops) >= 6, `none of its name is cut off: ${Math.min(...tops)}`);
  });

  it('keeps it on the card as it is put on something else, whose own name is no smaller for it', () => {
    // "the gun on the truck is just a blank white square" (26 Dec 2026)
    const raw = (moves) => ({ ...reel(stage({ things: [{ id: 'gun', is: 'machine-gun', spot: 'far-left', label: 'Machine gun' }, { id: 'truck', is: 'van', spot: 'left', label: 'Army truck' }, { id: 'bird', is: 'tree', spot: 'right' }], moves })), drawings: { 'machine-gun': STAND_IN } });
    const said = (moves, t) => { const [scene] = reelFromData(raw(moves)).scenes, g = fakeContext(); scene.draw(t, createKit(g), scene); return [...new Set(g.texts.filter((one) => /Machine|gun|Army|truck/.test(one.str)).map((one) => `${one.str} ${one.font}`))]; };
    const put = { do: 'put', what: 'gun', on: 'truck', at: 1 };
    for (const t of [1.4, 3, 8]) {
      const names = said([put], t);
      assert.ok(names.some((one) => /^Machine/.test(one)) && names.some((one) => /gun/.test(one)), `${t} s: ${names.join(' / ')}`);
      assert.ok(names.some((one) => one.startsWith('Army truck 14px')), `${t} s, as big as it was: ${names.join(' / ')}`);
    }
    // and is gone with what it is on
    assert.deepEqual(said([put, { do: 'leave', who: 'truck', at: 4 }], 8), []);
    assert.deepEqual(said([put, { do: 'shrink', who: 'truck', at: 4 }], 8), []);
  });

  it('walks somebody past another without their labels running together, and names them again once they are clear', () => {
    // as a real reel had it (24 Dec 2026): a girl walked behind a giraffe, and the two were named "Year Zoo 4"
    const p = stage({
      place: 'park',
      things: [{ id: 'kid', is: 'girl', spot: 'left', label: 'Year 4' }, { id: 'zoo', is: 'tree', spot: 'middle', label: 'Zoo' }],
      moves: [{ do: 'walk', who: 'kid', to: 'right', at: 2 }]
    });
    assert.deepEqual(pictureProblems(p), []);
    const said = (t) => { const g = fakeContext(); createKit(g).picture(p, t); return g.texts.filter((one) => one.c !== '#1a1a1a').map((one) => `${one.str} ${one.font}`); };
    const before = said(1.9), zoo = before.find((one) => one.startsWith('Zoo'));
    assert.ok(zoo && before.some((one) => one.startsWith('Year 4')), 'both are named before anybody moves');
    for (let t = 2; t < 3.6; t += 0.1) {
      const names = said(t);
      assert.ok(names.every((one) => /^(Year 4|Zoo) /.test(one)), `at ${t.toFixed(1)} s no name is broken: ${names.join(' / ')}`);
      assert.ok(names.includes(zoo), `at ${t.toFixed(1)} s the one it passes is named as it was, no smaller`);
    }
    assert.ok(!said(2.8).some((one) => one.startsWith('Year 4')), 'on the way past, they go without theirs');
    assert.deepEqual(said(4).sort(), before.sort(), 'and past it, they have it again');
  });

  it('names somebody for as long as they are there, though they leave before the end', () => {
    // "Old tenant" stood there with no name from the first moment, as he was to leave (25 Dec 2026)
    const p = stage({ place: 'home', things: [{ id: 'old', is: 'man', spot: 'left', label: 'Old tenant' }, { id: 'you', is: 'woman', spot: 'right', label: 'You' }], moves: [{ do: 'leave', who: 'old', at: 5 }] });
    const said = (t) => { const g = fakeContext(); createKit(g).picture(p, t); return g.texts.map((one) => one.str); };
    assert.deepEqual([said(1), said(4.9), said(5.1)].map((all) => all.includes('Old tenant')), [true, true, false]);
    assert.ok([1, 4.9, 7].every((t) => said(t).includes('You')));
  });

  it('puts a label too long for its neighbours onto more lines, so two labels never print over each other', () => {
    const p = stage({
      place: 'home',
      things: [{ id: 'a', is: 'toolbox', spot: 'far-left', label: 'Electricity Collection Service' }, { id: 'b', is: 'backpack', spot: 'left', label: 'Recycling Collection Point' }],
      moves: [{ do: 'pulse', on: 'a' }]
    });
    assert.deepEqual(pictureProblems(p), []);
    const g = fakeContext(), px = createKit(g);
    px.picture(p, 7);
    const words = ['Electricity Collection Service', 'Recycling Collection Point'].join(' ').split(' ');
    const lines = g.texts.filter((tx) => tx.c !== '#171717' && tx.str.split(' ').every((w) => words.includes(w)));
    const boxes = lines.filter((a) => !lines.some((b) => b !== a && b.str === a.str && b.x === a.x - 1 && b.y === a.y - 1))
      .map((tx) => { const w = tx.str.length * (parseFloat(tx.font) / 2); return { str: tx.str, l: tx.x - w / 2, r: tx.x + w / 2, top: tx.y, bottom: tx.y + parseFloat(tx.font) }; });
    assert.ok(boxes.length >= 4, `each label is on more than one line: ${boxes.map((b) => b.str).join(' / ')}`);
    for (const a of boxes) {
      assert.ok(a.l >= 0 && a.r <= 320 && a.bottom <= 180, `"${a.str}" is inside the picture`);
      for (const b of boxes) if (a !== b) assert.ok(!(a.l < b.r && b.l < a.r && a.top < b.bottom && b.top < a.bottom), `"${a.str}" and "${b.str}" do not overlap`);
    }
  });

  it('leaves a sky\'s own moon or sun out when the reel brings one, whichever of the bank\'s it is, so there are never two', () => {
    // what the sky draws of its own: the night's moon, the bedroom window's and the day's sun, by a pixel of it and one of the sky beside it
    const SEEN = { night: [[278, 26], [300, 26]], bedroom: [[71, 28], [90, 28]], outside: [[284, 30], [305, 30]] };
    const own = (place, things, moves = [{ do: 'glow', on: 'h', at: 0.5 }]) => {
      const drawings = Object.fromEntries(things.filter((th) => bank.has(th.is)).map((th) => [th.is, bank.get(th.is)]));
      const { w, cells, colours } = createKit(fakeContext()).cells((px) => px.picture(stage({ place, things: [{ id: 'h', is: 'house', spot: 'middle' }, ...things.map((th) => ({ ...th, label: undefined }))], moves }), 1, drawings));
      const [it, sky] = SEEN[place].map(([x, y]) => [1, 3, 5].map((i) => parseInt(colours[cells[y * w + x]].slice(i, i + 2), 16)));
      return Math.hypot(...it.map((v, i) => v - sky[i])) > 20 ? 1 : 0;
    };
    const up = (is, spot = 'left') => [{ id: 'm', is, spot, up: true, label: is }];
    for (const [place, body] of [['night', 'moon'], ['bedroom', 'moon'], ['outside', 'sun']]) {
      assert.equal(own(place, []), 1, `${place} has a ${body} of its own`);
      for (const is of [...SKY[body].is, ...SKY[body].shows]) assert.equal(own(place, up(is, place === 'bedroom' ? 'right' : 'left')), 0, `${place} lets the reel's ${is} be the only ${body}`);
    }
    // one that turns up part of the way through takes the sky's place from the start, so nothing jumps
    assert.equal(own('night', up('cloud'), [{ do: 'change', who: 'm', what: 'moon', at: 3 }]), 0);
    // a sun at night leaves the moon where it is, and so does what is only named after the moon
    for (const is of ['sun', 'moon-buggy']) assert.equal(own('night', up(is)), 1, is);
  });

  it('knows every moon and sun the bank has', () => {
    const known = Object.values(SKY).flatMap(({ is, shows }) => [...is, ...shows]);
    for (const name of known) assert.ok(isThingName(name) || bank.has(name), `${name} is in the library or the bank`);
    // a new phase of the moon, or a new kind of eclipse, is a moon or a sun too, or the sky would draw a second
    for (const name of bank.keys()) if (/-moon$|^moon-(behind|phase)|-eclipse$/.test(name)) assert.ok(known.includes(name), `${name} is in SKY (src/stage.js)`);
  });

  it('stands things on the ground in their spots', () => {
    assert.deepEqual(Object.values(SPOTS), [36, 98, 160, 222, 284]);
    assert.ok(GROUND > 120 && GROUND < 160);
  });

  it('starts moves one after another when nobody has said when, and at their own time when they have', () => {
    assert.deepEqual(moveTimes([{}, {}, {}]), [0.8, 2.4, 4]);
    assert.deepEqual(moveTimes([{ at: 1 }, {}, { at: 5 }]), [1, 2.6, 5]);
  });

  it('times each move to the words the narrator says, in order, before the line ends', () => {
    const say = 'The bank sends a letter. Weeks later, you see what you owe, and you pay it.';
    const p = paceStage(stage({ moves: [{ do: 'send', what: 'letter', from: 'bank', to: 'home', cue: 'sends a letter' }, { do: 'pulse', on: 'home' }, { do: 'pile', on: 'bank', count: 4, cue: 'what you owe' }, { do: 'mark', on: 'home', with: 'tick', cue: 'pay it' }] }), say, 6);
    const at = p.moves.map((m) => m.at);
    assert.ok(at[0] < 1.6, `the letter goes as it is said: ${at}`);
    assert.ok(at[2] > 2.5 && at[2] < 4.8, `the coins as "what you owe" is said: ${at}`);
    assert.ok(at[1] > at[0] && at[1] < at[2], 'a move with no cue falls in step between');
    assert.ok(at[3] > at[2] && at[3] <= 5.1, 'the last is in before the line ends');
    assert.deepEqual(pacePicture(stage(), say, 6).moves.length, 2);
  });

  it('shows the day on a calendar with a date under it, where every date had the same small squares (24 Dec 2026)', () => {
    for (const [label, day] of [['10 January', 10], ['By 5 Jan 2027', 5], ['1st March', 1], ['Dec 25', 25], ['January 5 2027', 5], ['28 days', null], ['After 14 days', null], ['April 2027', null], ['2023-24', null], ['3 to 9 May', null],
      ['3 May, 9 May', null], ['32 May', null], ['10 marchers', null], ['10 may come', null], ['Notice', null], [undefined, null]]) assert.equal(dayNamed(label), day, label);
    const drawn = (th) => { const g = fakeContext(); drawStage(6, createKit(g), stage({ things: [{ id: 'day', is: 'calendar', spot: 'left', ...th }], moves: [{ do: 'pulse', on: 'day', cue: 'the bank' }] })); return JSON.stringify(g.rects); };
    assert.equal(new Set(['1 January', '10 January', '11 January', '21 January', '28 days'].map((label) => drawn({ label }))).size, 5, 'each day its own');
    assert.equal(drawn({ label: '10 January' }), drawn({ label: '10 March' }), 'the month is said under it');
    assert.equal(drawn({ label: '28 days' }), drawn({ label: 'Notice' }), 'no day, and it is as it was');
    assert.equal(drawn({ label: '10 January', flip: true }), drawn({ label: 'Notice', flip: true }), 'and never a number the wrong way round');
  });

  // a reel that says "the nurse comes at seven" had a clock at three over the words "At seven" (25 Dec 2026)
  it('shows the time on a clock with a time under it, where every clock said three', () => {
    for (const [label, time] of [['7am', '7:00'], ['At seven', '7:00'], ['Quarter to nine', '8:45'], ['19:30', '7:30'], ['Half past 6', '6:30'], ['10.15am', '10:15'], ['7 o\u2019clock', '7:00'], ['Noon', '12:00'], ['By 8', '8:00'], ['Ten past one', '1:10'], ['12:05 am', '12:05'],
      ['7 in the morning', '7:00'], ['At seven tonight', '7:00'], ['12 noon', '12:00'], ['10 past 8', '8:10'], ['Seven thirty', '7:30'], ['At 7.30', '7:30'], ['8am every day', '8:00'],
      ['Wake up at 7', '7:00'], ['Get up by six', '6:00'], ['Last bus 23:10', '11:10'], ['Take at 8am', '8:00'], ['Take one at eight', '8:00'], ['Second dose at 8pm', '8:00'], ['Happy hour at 5', '5:00'], ['Shuts down at 10pm', '10:00'], ['Results day, 8am', '8:00'],
      ['One at night', null], ['Two in the morning', null], ['At two in the morning', '2:00'], ['Tickets from 3.50', null], ['Open from 9.30', '9:30'], ['Rest for 1:30', null], ['2:30 left', null], ['Twenty to one shot', null], ['Late by ten', null], ['Down from ten', null], ['Two days at seven', null],
      ['Five to ten minutes', null], ['Ten to twelve weeks', null], ['1:30 minutes', null], ['Lasts 2:30', null], ['Ratio 1:10', null], ['Nine till five', null], ['Midnight to six', null], ['Drive at 17', null], ['An hour before eight', null], ['7.30', null],
      ['4 hours', null], ['Up to a day', null], ['9am to 5pm', null], ['Every 6 hours', null], ['At 5 people', null], ['\u00a37.30', null], ['25:10', null], ['Gate 7', null], ['Room 4 at 5', null], ['One to one', null], ['14 days to change your mind', null], ['', null], [undefined, null]]) {
      const at = timeNamed(label);
      assert.equal(at === null ? null : `${Math.floor(at / 60) || 12}:${String(at % 60).padStart(2, '0')}`, time, label);
    }
    const drawn = (th) => { const g = fakeContext(); drawStage(6, createKit(g), stage({ things: [{ id: 'day', is: 'clock', spot: 'left', ...th }], moves: [{ do: 'pulse', on: 'day', cue: 'the bank' }] })); return JSON.stringify(g.rects); };
    assert.equal(new Set(['7am', '8am', '8:30', '9:15', 'Noon', '4 hours'].map((label) => drawn({ label }))).size, 6, 'each time its own');
    assert.equal(drawn({ label: '7am' }), drawn({ label: 'At 7pm' }), 'a face is the same morning and evening');
    assert.equal(drawn({ label: '4 hours' }), drawn({ label: 'Waiting' }), 'no time, and it is as it was');
    // the hands stay on the face, whatever the time, and each time has its own
    for (const { rows } of [THINGS.clock, { rows: ICONS.clock }]) {
      const faces = Array.from({ length: 48 }, (_, i) => clockAt({ rows }, i * 15).rows);
      for (const face of faces) assert.deepEqual(face.map((row) => row.replace(/[kw]/g, 'x')), rows.map((row) => row.replace(/[kw]/g, 'x')));
      assert.equal(new Set(Array.from({ length: 12 }, (_, h) => clockAt({ rows }, h * 60).rows.join())).size, 12);
    }
  });

  it('is in the format\'s schema', () => {
    const pictures = reelSchema().$defs.picture.oneOf.map((p) => p.title);
    assert.ok(pictures.includes('stage'));
  });
});

describe('a reel\'s own drawings', () => {
  // a small bee: black outline, yellow and black stripes, pale wings in a colour of its own
  const bee = { rows: ['..ww....', '.wwwkk..', 'kykykyk.', 'kykykykk', '.kkkkk..', '..k.k...'], colours: { w: '#dff3ff' } };
  const hive = (more = {}) => ({
    type: 'stage',
    place: 'park',
    things: [{ id: 'bee', is: 'bee', spot: 'left', up: true, label: 'Bee' }, { id: 'flower', is: 'flowers', spot: 'right', label: 'Flower' }],
    moves: [{ do: 'pulse', on: 'bee' }],
    ...more
  });
  const told = (picture, drawings) => ({ format: 'pixelreel/1', title: 'Bees', ...(drawings ? { drawings } : {}), scenes: [{ title: 'A bee', caption: 'A bee.', say: 'A bee visits a flower.', picture }] });
  const problemsOf = (raw) => { try { reelFromData(raw); return []; } catch (err) { return err.problems; } };

  it('lets a stage name a drawing the reel brings, which the library does not have', () => {
    assert.match(pictureProblems(hive())[0], /"bee" is not something the stage can draw/, 'the library has no bee');
    assert.deepEqual(pictureProblems(hive(), [], { bee }), []);
    assert.equal(reelFromData(told(hive(), { bee })).scenes.length, 1);
    assert.match(problemsOf(told(hive()))[0], /scene 1: picture\.things\[0\]: "bee" is not something the stage can draw/, 'a reel without the drawing is told so');
  });

  it('draws it from the reel\'s rows, in the reel\'s colours, wherever a scene names it', () => {
    const g = fakeContext(), px = createKit(g);
    reelFromData(told(hive(), { bee })).scenes[0].draw(6, px);
    assert.ok(g.rects.some((r) => r.c === '#dff3ff'), 'the wings are in the colour the drawing gives them');
    const plain = fakeContext();
    reelFromData(told(hive({ things: [{ id: 'bee', is: 'flowers', spot: 'left' }, { id: 'flower', is: 'flowers', spot: 'right' }] }))).scenes[0].draw(6, createKit(plain));
    assert.ok(!plain.rects.some((r) => r.c === '#dff3ff'), 'and nothing else is');
    const direct = fakeContext();
    createKit(direct).picture(hive(), 6, { bee });
    assert.ok(direct.rects.some((r) => r.c === '#dff3ff'), 'the kit draws it too, handed the drawings');
  });

  it('can be sent from one thing to another', () => {
    const p = hive({ moves: [{ do: 'send', what: 'bee', from: 'bee', to: 'flower', cue: 'visits' }] });
    assert.deepEqual(pictureProblems(p, [], { bee }), []);
    const g = fakeContext();
    reelFromData(told(p, { bee })).scenes[0].draw(1.4, createKit(g));
    assert.ok(g.rects.filter((r) => r.c === '#dff3ff').length > 3, 'the bee on its way is drawn as well as the bee at home');
    assert.match(pictureProblems(hive({ moves: [{ do: 'send', what: 'wasp', from: 'bee', to: 'flower' }] }), [], { bee })[0], /what must be a thing in the library or an icon, such as letter or money, or one of this reel's own drawings \(bee\)/);
  });

  it('names the reel\'s own drawings when a name is not one, and offers the nearest', () => {
    const [problem] = pictureProblems(hive({ things: [{ id: 'bee', is: 'bees', spot: 'left' }] }), [], { bee });
    assert.match(problem, /"bees" is not something the stage can draw \(did you mean "bee"\?\)/);
    assert.match(problem, /and this reel's own drawings \(bee\)$/);
    assert.equal(nearestThing('bees'), null, 'the library alone has nothing near');
  });

  it('is the reel\'s own where the library has a thing of the same name, as a reel that brings a drawing means it', () => {
    const g = fakeContext();
    createKit(g).picture(hive({ things: [{ id: 'bee', is: 'flowers', spot: 'left' }] }), 6, { flowers: bee });
    assert.ok(g.rects.some((r) => r.c === '#dff3ff'));
  });

  it('keeps a thing made from one clear of its neighbours by its own width', () => {
    const wide = { rows: Array(8).fill('k'.repeat(DRAWN_MAX.cols)) };
    const crowded = hive({ things: [{ id: 'a', is: 'wide', spot: 'left', size: 'large' }, { id: 'b', is: 'wide', spot: 'middle', size: 'large' }] , moves: [{ do: 'pulse', on: 'a' }] });
    assert.notDeepEqual(pictureProblems(crowded, [], { wide }), [], 'two wide drawings side by side are told they overlap');
  });

  it('says what is wrong with a drawing: its name, its size, its rows and its letters', () => {
    assert.deepEqual(drawingsProblems({ bee }), []);
    assert.deepEqual(drawingsProblems({ 'honey-jar': { rows: ['kk', 'kk'] }, cog2: { rows: ['k'] } }), []);
    assert.match(drawingsProblems([bee])[0], /^drawings must be drawings by name/);
    assert.match(drawingsProblems({ Bee: bee })[0], /"Bee" cannot be a drawing's name/);
    assert.match(drawingsProblems({ 'a bee': bee })[0], /cannot be a drawing's name/);
    assert.match(drawingsProblems({ woman: bee })[0], /woman is one of the cast or the people/);
    assert.match(drawingsProblems({ reelie: bee })[0], /reelie is one of the cast or the people/);
    assert.match(drawingsProblems({ bee: ['kk'] })[0], /drawings\.bee must be \{ "rows"/);
    assert.match(drawingsProblems({ bee: { ...bee, size: 'large' } })[0], /a drawing takes rows and colours, not size/);
    assert.match(drawingsProblems({ bee: { rows: [] } })[0], new RegExp(`drawings\\.bee\\.rows must be 1 to ${DRAWN_MAX.rows} rows of 1 to ${DRAWN_MAX.cols} letters`));
    assert.match(drawingsProblems({ bee: { rows: ['k'.repeat(DRAWN_MAX.cols + 1)] } })[0], /rows must be 1 to/);
    assert.deepEqual(drawingsProblems({ bee: { rows: Array(DRAWN_MAX.rows).fill('k'.repeat(DRAWN_MAX.cols)) } }), [], 'as big as the library draws');
    assert.match(drawingsProblems({ bee: { rows: ['kk', 'k'] } })[0], /rows must all be the same length/);
    assert.match(drawingsProblems({ bee: { rows: ['kQ'] } })[0], /uses "Q", which is not a palette letter/);
    assert.match(drawingsProblems({ bee: { rows: ['kw'], colours: { w: 'white' } } })[0], /colours must be letters and the colours they stand for/);
    const many = Object.fromEntries(Array.from({ length: DRAWN_MAX.count + 1 }, (_, i) => [`thing${i}`, { rows: ['k'] }]));
    assert.match(drawingsProblems(many)[0], new RegExp(`a reel carries ${DRAWN_MAX.count} drawings at most`));
  });

  it('is checked with the reel, every fault said at once and by name', () => {
    const problems = problemsOf(told(hive(), { bee: { rows: ['kk', 'k'] }, Hive: { rows: ['k'] } }));
    assert.ok(problems.some((p) => /drawings\.bee\.rows must all be the same length/.test(p)), problems.join('\n'));
    assert.ok(problems.some((p) => /"Hive" cannot be a drawing's name/.test(p)), problems.join('\n'));
  });

  // a place the reel brings: as big as the whole picture, a pale sky over dark grass, every pixel a colour
  const meadow = (sky = 'a', ground = 'g') => ({ rows: Array.from({ length: PLACE_SIZE.rows }, (_, i) => (i < 49 ? sky : i === 49 ? 'k' : ground).repeat(PLACE_SIZE.cols)), colours: { a: '#cfe6f2' } });

  it('may be a place for a stage to be in, as big as the whole picture, drawn behind its things', () => {
    assert.ok(isPlaceDrawing(meadow()) && !isPlaceDrawing(bee));
    assert.ok(isPlaceName('meadow', { meadow: meadow() }) && isPlaceName('park') && !isPlaceName('bee', { bee }));
    assert.ok(!isThingName('meadow', { meadow: meadow() }), 'a place is no thing to stand on a stage');
    assert.equal(nearestThing('meadows', { meadow: meadow(), bee }), null, 'nor offered as one');
    const raw = told(hive({ place: 'meadow' }), { bee, meadow: meadow() });
    assert.deepEqual(problemsOf(raw), []);
    const g = fakeContext();
    reelFromData(raw).scenes[0].draw(6, createKit(g));
    const sky = { x: PLACE_SIZE.x, y: PLACE_SIZE.y, w: PLACE_SIZE.cols * PLACE_SIZE.scale, h: 49 * PLACE_SIZE.scale };
    const first = g.rects.findIndex((r) => r.w === sky.w), wings = g.rects.findIndex((r) => r.c === '#dff3ff');
    assert.deepEqual({ ...g.rects[first], c: null }, { ...sky, c: null }, 'each plain stretch of it is one rectangle, from just off the top left corner');
    assert.ok(first < wings, 'behind the bee');
    assert.ok(!g.rects.some((r) => r.c === '#d8c49a'), 'and in place of the park, whose path is not drawn');
  });

  it('says what is wrong with a place: its size, a see-through pixel, too many, or standing it on a stage', () => {
    assert.deepEqual(drawingsProblems({ meadow: meadow() }), []);
    const hole = meadow(); hole.rows[3] = `.${hole.rows[3].slice(1)}`;
    assert.deepEqual(drawingsProblems({ meadow: hole }), ['drawings.meadow: a place is behind everything, so none of it is see-through: give every "." a colour']);
    const narrow = { rows: meadow().rows.map((row) => row.slice(1)), colours: { a: '#cfe6f2' } };
    assert.match(drawingsProblems({ meadow: narrow })[0], new RegExp(`rows must be 1 to ${DRAWN_MAX.rows} rows of 1 to ${DRAWN_MAX.cols} letters \\(or, for a place, exactly ${PLACE_SIZE.rows} rows of ${PLACE_SIZE.cols}\\)`));
    const five = Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map((n) => [`meadow-${n}`, meadow()]));
    assert.deepEqual(drawingsProblems(five), [`drawings: a reel carries ${DRAWN_MAX.places} places at most, and this has 5 (${Object.keys(five).join(', ')})`]);
    assert.match(problemsOf(told(hive({ place: 'bee' }), { bee, meadow: meadow() }))[0], /picture\.place must be one of: home, .*plain, or one of this reel's own places \(meadow\)/);
    assert.match(problemsOf(told(hive({ place: 'meadow' }), { bee }))[0], /picture\.place must be one of: home, .*plain$/);
    const standing = told(hive({ things: [{ id: 'bee', is: 'meadow', spot: 'left' }, { id: 'flower', is: 'flowers', spot: 'right' }] }), { meadow: meadow() });
    assert.match(problemsOf(standing)[0], /picture\.things\[0\]: "meadow" is a place, not a thing to stand on a stage: make it the stage's place/);
    assert.deepEqual(stageProblems(hive({ place: 'meadow' }), () => [], { bee, meadow: meadow() }), []);
  });

  it('is in the format\'s schema, where a thing may be one by name', () => {
    const schema = reelSchema(), stageOf = schema.$defs.picture.oneOf.find((p) => p.title === 'stage');
    assert.equal(schema.properties.drawings.type, 'object');
    assert.equal(schema.properties.drawings.maxProperties, DRAWN_MAX.count);
    const is = stageOf.properties.things.items.properties.is, what = stageOf.properties.moves.items.properties.what;
    assert.ok(is.anyOf[0].enum.includes('house') && what.anyOf[0].enum.includes('letter'), 'what the player has built in is still named');
    for (const field of [is, what]) assert.ok(new RegExp(field.anyOf[1].pattern).test('honey-jar') && !new RegExp(field.anyOf[1].pattern).test('Honey jar'));
    const place = stageOf.properties.place;
    assert.deepEqual(place.anyOf[0].enum, Object.keys(PLACES), 'and a place may be the player\'s or one the reel brings');
    assert.ok(new RegExp(place.anyOf[1].pattern).test('sports-stadium'));
    const rows = schema.properties.drawings.additionalProperties.properties.rows;
    assert.deepEqual(rows.anyOf.map((shape) => [shape.minItems, shape.maxItems, shape.items.maxLength]), [[1, DRAWN_MAX.rows, DRAWN_MAX.cols], [PLACE_SIZE.rows, PLACE_SIZE.rows, PLACE_SIZE.cols]]);
  });
});

describe('a thing that leaves', () => {
  it('thins out where it stands, with nothing painted over the place behind it (a dark box over a bunch of flowers, 23 Dec 2026)', { skip: !realCanvas && 'needs @napi-rs/canvas (npm install)' }, () => {
    const shot = (things, moves, t) => {
      const g = realCanvas.createCanvas(320, 180).getContext('2d');
      drawStage(t, createKit(g), { place: 'kitchen', things, moves });
      return g.getImageData(0, 0, 320, 180).data;
    };
    // a ring: its middle and its corners are see-through, so the kitchen shows there all along
    const rows = ['..RRRR..', '.R....R.', 'R......R', 'R......R', 'R......R', 'R......R', '.R....R.', '..RRRR..'];
    const things = [{ id: 'ring', rows, spot: 'middle', size: 'big' }], moves = [{ do: 'leave', who: 'ring', at: 2 }];
    const kitchen = shot([], [], 2), changed = (t) => {
      const now = shot(things, moves, t), colours = new Map();
      for (let i = 0; i < 4 * 320 * (GROUND - 2); i += 4) if ([0, 1, 2].some((k) => now[i + k] !== kitchen[i + k])) { const c = now.slice(i, i + 3).join(); colours.set(c, (colours.get(c) ?? 0) + 1); }
      return colours;
    };
    const stood = changed(1.9), going = changed(2.3);
    assert.equal(stood.size, 1, 'the ring is one colour, stood on the kitchen');
    assert.deepEqual([...going.keys()], [...stood.keys()], 'and going, there is still only the ring and the kitchen');
    const [all] = stood.values(), [some] = going.values();
    assert.ok(some > all * 0.3 && some < all * 0.7, `half way through, about half the ring is left: ${some} of ${all}`);
    assert.equal(changed(2.7).size, 0, 'and then only the kitchen');
  });
});

describe('the people on a stage', () => {
  it('have legs that are seen in every built-in place, as they have no outline (a skirt the colour of the living room wall, 23 Dec 2026)', { skip: !realCanvas && 'needs @napi-rs/canvas (npm install)' }, () => {
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    for (const place of Object.keys(PLACES)) {
      const g = realCanvas.createCanvas(320, 180).getContext('2d');
      drawStage(1, createKit(g), { place, things: [], moves: [] });
      const behind = g.getImageData(0, GROUND - 24, 320, 23).data;   // where legs are, right across
      for (const legs of LEGS) {
        const c = hex(legs);
        let near = 0;
        for (let i = 0; i < behind.length; i += 4) if (Math.hypot(...c.map((v, k) => v - behind[i + k])) < 40) near++;
        assert.ok(near < behind.length / 4 / 3, `${legs} trousers stand out in the ${place}`);
      }
    }
  });
});

describe('a stage label on its place', () => {
  // How light a colour is, and how far apart two are, as WCAG measures them.
  const lum = ([r, g, b]) => [r, g, b].map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const apart = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

  it('is in ink where the place is pale behind it, and cream where it is dark, where ink stands out at least twice as well', { skip: !realCanvas && 'needs @napi-rs/canvas (npm install)' }, () => {
    const ink = lum(hex('#1a1a1a')), inks = [];
    for (const place of Object.keys(PLACES)) {
      const c = realCanvas.createCanvas(320, 180), g = c.getContext('2d'), said = fakeContext(), things = [{ id: 'a', is: 'phone', spot: 'far-left', label: 'Low' }, { id: 'b', is: 'cloud', spot: 'far-right', up: true, label: 'High' }];
      createKit(g).picture({ type: 'stage', place, things: [], moves: [] }, 5);
      createKit(said).picture({ type: 'stage', place, things, moves: [] }, 5);
      for (const [where, label, top, light] of [['on the ground', 'Low', GROUND + 4, '#ebeac5'], ['in the air', 'High', AIR + 3, '#fdf6e3']]) {
        const behind = [];   // the middle lightness of the rows a label is written on, right across
        for (let x = 0; x < 320; x += 2) for (let y = top; y < top + 10; y += 2) behind.push(lum(g.getImageData(x, y, 1, 1).data));
        behind.sort((a, b) => a - b);
        const mid = behind[behind.length >> 1], inInk = apart(mid, ink) >= 2 * apart(mid, lum(hex(light)));
        assert.equal(said.texts.filter((t) => t.str === label).at(-1).c, inInk ? '#1a1a1a' : light, `a label ${where} in the ${place} reads ${inInk ? 'better in ink' : 'as well in cream'}`);
        inks.push(inInk);
      }
    }
    assert.ok(inks.includes(true) && inks.includes(false), 'some are pale and some are dark');
  });

  it('is in ink or cream on a place the reel brings by the same measure, read from its own pixels', () => {
    // pale sky over dark grass, and the other way about
    const place = (sky, ground) => ({ rows: Array.from({ length: PLACE_SIZE.rows }, (_, i) => (i < 49 ? 'a' : i === 49 ? 'k' : 'f').repeat(PLACE_SIZE.cols)), colours: { a: sky, f: ground } });
    const things = [{ id: 'g', is: 'phone', spot: 'left', label: 'On the ground' }, { id: 'u', is: 'cloud', spot: 'right', up: true, label: 'In the air' }];
    const inks = (drawing) => {
      const g = fakeContext();
      createKit(g).picture({ type: 'stage', place: 'here', things, moves: [{ do: 'pulse', on: 'g' }] }, 5, { here: drawing });
      return things.map((th) => g.texts.filter((t) => t.str === th.label).at(-1).c);
    };
    assert.deepEqual(inks(place('#e8f1f6', '#1f3d22')), ['#ebeac5', '#1a1a1a'], 'cream on dark grass, ink on a pale sky');
    assert.deepEqual(inks(place('#14213d', '#d9c9a0')), ['#1a1a1a', '#fdf6e3'], 'ink on a sandy floor, light on a night sky');
  });
});

describe('what happens on a stage: the events', () => {
  // a drawing of the reel's own, in a colour nothing else on the stage is, so what is drawn of it can be found
  const TALL = { rows: Array.from({ length: 10 }, () => 'zzzzzz'), colours: { z: '#123456' } };
  const WIDE = { rows: Array.from({ length: 4 }, () => 'zzzzzzzzzzzz'), colours: { z: '#123456' } };
  // one that faces left, as all the bank's do: its front is higher than its back
  const BIRD = { rows: ['zz......', 'zz......', 'zzzzzzzz', 'zzzzzzz.', 'zzzzzz..', '..z.z...', '..z.z...'], colours: { z: '#123456' } };
  const drawn = { tall: TALL, wide: WIDE, rocket: TALL, 'jet-plane': WIDE, duck: BIRD };
  const scene = (moves, things = [{ id: 'a', is: 'tall', spot: 'middle', label: 'Rocket' }, { id: 'b', is: 'woman', spot: 'right' }]) => ({ type: 'stage', place: 'outside', things, moves });
  /** What is drawn of the thing in its own colour at time t: { n } rects, and the box round them, or null where none is. */
  const drawnAt = (p, t) => {
    const g = fakeContext();
    createKit(g).picture(p, t, drawn);
    const mine = g.rects.filter((r) => r.c === '#123456');
    if (!mine.length) return { n: 0, box: null, texts: g.texts, g };
    const box = { left: Math.min(...mine.map((r) => r.x)), right: Math.max(...mine.map((r) => r.x + r.w)), top: Math.min(...mine.map((r) => r.y)), bottom: Math.max(...mine.map((r) => r.y + r.h)) };
    return { n: mine.reduce((sum, r) => sum + r.w * r.h, 0), box, texts: g.texts, g };
  };
  const labelled = (got) => got.texts.some((tx) => tx.str === 'Rocket');
  const still = drawnAt(scene([{ do: 'pulse', on: 'b', at: 9 }]), 3);

  it('every event is a move a writer is told of, and needs only what it says it does', () => {
    for (const move of ['fall', 'rise', 'grow', 'shrink', 'burst', 'launch', 'burn', 'break', 'shake', 'crash', 'glow', 'spin', 'beat', 'cheer']) assert.ok(MOVES[move]?.says, move);
    assert.deepEqual(pictureProblems(scene([{ do: 'crash', who: 'a', to: 'a' }]), [], drawn), ['picture.moves[0]: a crash is one thing running into another, not into itself']);
    assert.deepEqual(pictureProblems(scene([{ do: 'cheer' }], [{ id: 'a', is: 'tall', spot: 'middle' }]), [], drawn),
      ['picture.moves[0]: a cheer with no "who" is everyone on the stage cheering, and nobody is on it: name the thing that cheers, or put people on the stage']);
    assert.deepEqual(pictureProblems(scene([{ do: 'cheer' }, { do: 'cheer', who: 'a' }]), [], drawn), []);
  });

  it('lets rain, snow and confetti fall however they are written, and nothing else that is not a picture', () => {
    for (const what of ['rain', 'Rain drops', 'raindrop', 'snowflakes', 'snow', 'confetti', 'water-drop', 'letter', 'tall']) assert.deepEqual(pictureProblems(scene([{ do: 'fall', what }]), [], drawn), [], what);
    assert.equal(weatherOf('Rain drops'), 'rain');
    assert.equal(weatherOf('leaf'), null);
    assert.match(pictureProblems(scene([{ do: 'fall', what: 'hailstorm of frogs' }]), [], drawn)[0], /what must be a thing in the library/);
    assert.match(pictureProblems(scene([{ do: 'send', what: 'confetti', from: 'a', to: 'b' }]), [], drawn)[0], /what must be a thing in the library/, 'only for a fall');
  });

  it('draws the rain falling from the top of the picture down to the ground, and from a cloud only under it', () => {
    const rain = (moves, things) => {
      const g = fakeContext();
      createKit(g).picture(scene(moves, things), 3, drawn);
      return g.rects.filter((r) => r.c === '#2f6fa8');
    };
    const all = rain([{ do: 'fall', what: 'rain', at: 0.5 }]);
    assert.ok(all.length > 20, `rain all over: ${all.length} drops`);
    assert.ok(all.every((r) => r.y >= -12 && r.y + r.h <= GROUND + 2), 'between the sky and the ground');
    assert.ok(Math.min(...all.map((r) => r.x)) < 60 && Math.max(...all.map((r) => r.x)) > 260, 'across the whole picture');
    const cloud = rain([{ do: 'fall', what: 'rain', on: 'c', at: 0.5 }], [{ id: 'c', is: 'cloud', spot: 'left', up: true }, { id: 'b', is: 'woman', spot: 'right' }]);
    assert.ok(cloud.length > 4 && cloud.every((r) => r.x > SPOTS.left - 40 && r.x < SPOTS.left + 50), 'only under the cloud');
    assert.equal(rain([{ do: 'fall', what: 'rain', at: 5 }]).length, 0, 'and none before its cue');
  });

  it('draws a picture that falls as many of it, small, at the one pixel size in twos', () => {
    const got = drawnAt(scene([{ do: 'fall', what: 'wide', at: 0.5 }], [{ id: 'b', is: 'woman', spot: 'right' }]), 4);
    const mine = got.g.rects.filter((r) => r.c === '#123456');
    assert.ok(mine.length > 10 && mine.every((r) => r.w === 2 && r.h === 2), `${mine.length} pieces of it, two pixels to its one`);
  });

  it('grows a thing from nothing at its cue, and only labels it once it has grown', () => {
    const moves = [{ do: 'grow', who: 'a', at: 1 }];
    assert.equal(drawnAt(scene(moves), 0.9).n, 0, 'not there before');
    assert.ok(!labelled(drawnAt(scene(moves), 0.9)));
    const half = drawnAt(scene(moves), 1.4);
    assert.ok(half.n > 0 && half.n < still.n, `smaller on its way: ${half.n} of ${still.n}`);
    assert.equal(half.box.bottom, still.box.bottom, 'growing up from where it stands');
    const grown = drawnAt(scene(moves), 4);
    assert.deepEqual([grown.n, grown.box], [still.n, still.box], 'and in the end just as it would be');
    assert.ok(labelled(grown));
  });

  it('shrinks a thing away to nothing, and its label goes with it', () => {
    const moves = [{ do: 'shrink', who: 'a', at: 1 }];
    const going = drawnAt(scene(moves), 1.8);
    assert.ok(going.n > 0 && going.n < still.n);
    assert.equal(drawnAt(scene(moves), 3).n, 0);
    assert.ok(!labelled(drawnAt(scene(moves), 3)));
  });

  it('leaves the last thing on the stage there, small, with its label, never an empty place', () => {
    const a = { id: 'a', is: 'tall', spot: 'middle', label: 'Rocket' }, shrunk = drawnAt(scene([{ do: 'shrink', who: 'a', at: 1 }], [a]), 6);
    assert.equal(shrunk.n, 6 * 10 * 2 * 2, 'whole letters, each two pixels where it was three');
    assert.equal(shrunk.box.bottom, still.box.bottom, 'standing where it stood');
    assert.ok(labelled(shrunk));
    const both = (first, last) => drawnAt(scene([{ do: first, who: 'b', at: 1 }, { do: last, who: 'a', at: 2 }]), 8).n;
    assert.ok(both('leave', 'shrink') > 0, 'the last of two that go stays');
    assert.equal(both('shrink', 'leave'), 0, 'but one that walks off is gone, as its words say');
  });

  it('launches a rocket straight up on its fire, and a wide thing away like a plane, front first, until it is gone', () => {
    const up = [{ do: 'launch', who: 'a', at: 1 }], rocket = [{ id: 'a', is: 'rocket', spot: 'middle', label: 'Rocket' }];
    const climbing = drawnAt(scene(up, rocket), 2.3);
    assert.ok(climbing.box.top < still.box.top - 10 && Math.abs(climbing.box.left - still.box.left) <= 1, 'straight up');
    assert.ok(climbing.g.rects.some((r) => r.c === '#d63a3a' && r.y >= climbing.box.bottom - 3), 'on its fire');
    assert.ok(!labelled(climbing), 'its label stays behind no more');
    assert.equal(drawnAt(scene(up, rocket), 4).n, 0, 'and gone out of the top');
    const plane = drawnAt(scene(up, [{ id: 'a', is: 'wide', spot: 'left' }]), 2.2), parked = drawnAt(scene([{ do: 'pulse', on: 'a', at: 9 }], [{ id: 'a', is: 'wide', spot: 'left' }]), 3);
    assert.ok(plane.box.right < parked.box.right - 20 && plane.box.top < parked.box.top, 'forward, which is left for a picture the reel brings, and up');
    const turned = drawnAt(scene(up, [{ id: 'a', is: 'wide', spot: 'left', flip: true }]), 2.2);
    assert.ok(turned.box.left > parked.box.left + 20, 'and right for one turned round');
    const billow = (things, t = 1.4) => drawnAt(scene(up, things), t).g.rects.filter((r) => String(r.c).startsWith('rgba(236,240,244')).length;
    assert.ok(billow(rocket) > 0, 'smoke billows along the ground as it starts');
    assert.equal(billow([{ ...rocket[0], up: true }]), 0, 'but not in the air, where one up in the sky starts');
    assert.ok(billow([{ id: 'a', is: 'jet-plane', spot: 'middle' }], 1.8) > 0, 'and a little behind what has an engine');
  });

  it('puts no fire or smoke under what does not go on them: a duck, a cat, a balloon (23 Dec 2026)', () => {
    const up = [{ do: 'launch', who: 'a', at: 1 }];
    for (const [is, forward] of [['duck', true], ['tall', false], ['wide', true]]) {
      const before = drawnAt(scene([{ do: 'pulse', on: 'a', at: 9 }], [{ id: 'a', is, spot: 'middle' }]), 3), going = drawnAt(scene(up, [{ id: 'a', is, spot: 'middle' }]), 2);
      assert.equal(going.g.rects.filter((r) => r.c === '#d63a3a' || String(r.c).startsWith('rgba(236,240,244')).length, 0, `${is}: no fire, no smoke`);
      assert.ok(going.box.top < before.box.top, `${is}: up it goes`);
      assert.equal(going.box.left < before.box.left - 10, forward, `${is}: ${forward ? 'and forward, the way it faces' : 'straight up, as it is the same on both sides'}`);
      assert.equal(drawnAt(scene(up, [{ id: 'a', is, spot: 'middle' }]), 4).n, 0, `${is}: and is gone`);
    }
  });

  it('cracks a thing and breaks it into pieces that lie on the ground, keeping every bit of it', () => {
    const moves = [{ do: 'break', who: 'a', at: 1, cue: 'smash' }];
    const cracked = drawnAt(scene(moves), 1.4);
    assert.ok(cracked.g.rects.some((r) => r.c === '#1a1a1a' && r.x >= still.box.left && r.x < still.box.right && r.y >= still.box.top && r.y < still.box.bottom), 'a crack across it');
    const broken = drawnAt(scene(moves), 4);
    assert.ok(Math.abs(broken.n - still.n) <= still.n * 0.25, `its pieces are all of it: ${broken.n} of ${still.n}`);
    assert.ok(broken.box.bottom <= GROUND + 3 && broken.box.top > still.box.top + 6, 'lying low, on the ground');
    assert.ok(broken.box.right - broken.box.left > still.box.right - still.box.left, 'spread wider than it stood');
    assert.ok(labelled(broken), 'and its label stays with them');
    const high = (t) => drawnAt(scene(moves, [{ id: 'a', is: 'tall', spot: 'middle', up: true, label: 'Rocket' }]), t);
    assert.ok(labelled(high(1.2)) && !labelled(high(4)), 'but one up in the sky falls from its label, which goes');
  });

  it('shakes a thing for a moment, or again and again, with lines either side', () => {
    const at = (moves, t) => drawnAt(scene(moves), t).box.left;
    const shook = [1.05, 1.1, 1.2, 1.3, 1.4].map((t) => at([{ do: 'shake', who: 'a', at: 1 }], t));
    assert.ok(new Set(shook).size > 1, `it moves: ${shook}`);
    assert.equal(at([{ do: 'shake', who: 'a', at: 1 }], 3), still.box.left, 'and is still once it has shaken');
    const again = [3.05, 3.1, 3.2, 3.3].map((t) => at([{ do: 'shake', who: 'a', at: 1, again: true }], t));
    assert.ok(new Set(again).size > 1, 'again and again');
  });

  it('runs one thing into another with a bang, shakes them both, and takes it back to its spot', () => {
    const moves = [{ do: 'crash', who: 'a', to: 'b', at: 1 }];
    const hit = drawnAt(scene(moves, [{ id: 'a', is: 'tall', spot: 'left' }, { id: 'b', is: 'woman', spot: 'right' }]), 1.5);
    const before = drawnAt(scene(moves, [{ id: 'a', is: 'tall', spot: 'left' }, { id: 'b', is: 'woman', spot: 'right' }]), 0.9);
    assert.ok(hit.box.right > before.box.right + 80, 'across to the other');
    assert.ok(hit.g.rects.some((r) => r.c === '#ffcc4d'), 'with a bang');
    const back = drawnAt(scene(moves, [{ id: 'a', is: 'tall', spot: 'left' }, { id: 'b', is: 'woman', spot: 'right' }]), 4);
    assert.deepEqual(back.box, before.box, 'and back where it stood');
  });

  it('turns a thing round, makes it beat, and keeps it doing so until the scene ends', () => {
    const quarter = drawnAt(scene([{ do: 'spin', who: 'a', at: 1 }]), 1 + 1.4 / 4);
    const w = (got) => got.box.right - got.box.left, h = (got) => got.box.bottom - got.box.top;
    assert.ok(w(quarter) > h(quarter), `a quarter turn lays a tall thing on its side: ${w(quarter)} by ${h(quarter)}`);
    const beats = [1.5, 1.06, 9.5, 9.16].map((t) => drawnAt(scene([{ do: 'beat', who: 'a', at: 1 }]), t).n);
    assert.ok(beats[0] === still.n && beats[1] > beats[0] && beats[3] > beats[2], `bigger on each beat, and as it is between: ${beats}`);
  });

  it('bursts a thing in the air into a firework and nothing, and one on the ground with its smoke, leaving it there', () => {
    const air = [{ id: 'a', is: 'tall', spot: 'middle', up: true, label: 'Rocket' }];
    assert.ok(drawnAt(scene([{ do: 'burst', on: 'a', at: 1 }], air), 0.9).n > 0);
    assert.equal(drawnAt(scene([{ do: 'burst', on: 'a', at: 1 }], air), 1.6).n, 0, 'a firework is gone with its bang');
    assert.ok(drawnAt(scene([{ do: 'burst', on: 'a', at: 1, again: true }], air), 1.6).n > 0, 'unless it bursts again and again');
    assert.equal(drawnAt(scene([{ do: 'burst', on: 'a', at: 1 }]), 1.6).n, still.n, 'a volcano stays');
    const smoke = (what) => drawnAt(scene([{ do: 'burst', on: 'a', at: 1, ...(what ? { what } : {}) }]), 1.8).g.rects.filter((r) => String(r.c).startsWith('rgba(40,40,46')).length;
    assert.ok(smoke(null) > 0 && smoke('fire') > 0, 'lava, or fire, comes with dark smoke');
    assert.equal(smoke('wide'), 0, 'a bottle\'s spray does not');
  });

  it('sends a thing between two up in the sky on a lower arc, so it stays in the picture', () => {
    const things = [{ id: 'a', is: 'high', spot: 'left', up: true }, { id: 'b', is: 'high', spot: 'right', up: true }];
    const sent = (rows) => {
      const g = fakeContext();
      createKit(g).picture({ type: 'stage', place: 'outside', things, moves: [{ do: 'send', what: 'tall', from: 'a', to: 'b', at: 0.5 }] }, 1.2, { ...drawn, high: { rows: Array.from({ length: rows }, () => 'yyyyyy'), colours: { y: '#654321' } } });
      return g.rects.filter((r) => r.c === '#123456');
    };
    assert.ok(sent(18).length && sent(18).every((r) => r.y >= 0), `inside the picture: from ${Math.min(...sent(18).map((r) => r.y))}`);
    assert.ok(Math.min(...sent(8).map((r) => r.y)) < 62 - 24 - 10, 'and over them still where there is room');
  });

  it('shows a mark only while its thing is there, and inside the picture', () => {
    // what a mark adds to the picture: the rects drawn with it that are not drawn without it
    const added = (moves, things, t) => {
      const draw = (with_) => { const g = fakeContext(); createKit(g).picture(scene(with_, things), t, drawn); return g.rects.map((r) => `${r.c} ${r.x} ${r.y} ${r.w} ${r.h}`); };
      const plain = new Set(draw(moves.filter((m) => m.do !== 'mark')));
      return draw(moves).filter((r) => !plain.has(r)).map((r) => { const [c, x, y, w, h] = r.split(' '); return { c, x: +x, y: +y, w: +w, h: +h }; });
    };
    const marked = [{ do: 'mark', on: 'a', with: 'warning', at: 0.5 }];
    assert.ok(added(marked, undefined, 2).length > 0, 'on a thing that is there');
    assert.equal(added([...marked, { do: 'leave', who: 'a', at: 1 }], undefined, 2).length, 0, 'not once it has gone');
    assert.equal(added([...marked, { do: 'launch', who: 'a', at: 1 }], undefined, 5).length, 0, 'or flown away');
    const edge = added(marked, [{ id: 'a', is: 'wide', spot: 'far-right' }], 2);
    assert.ok(edge.length && edge.every((r) => r.x >= 0 && r.x + r.w <= 320), 'and never past the edge of the picture');
  });

  it('shows a number whole from the first moment, never one on the way to it', () => {
    // reels-judged F6, 23 Dec 2026: Peter read out £214.36 from somebody's energy letter while the screen said £197.49, as the number
    // rolled up for 1.4 seconds; "8 tablets" went by way of 3. And programmers F7: £100 going to £110 ran through £0, £37 and £102
    const bill = { id: 'bill', is: 'letter', label: 'Your bill', spot: 'middle' };
    const reel = (...moves) => normalizeReel({ title: 'R', scenes: [{ title: 'T', caption: 'C', say: 'You owe this much.', picture: { type: 'stage', place: 'plain', things: [bill], moves } }] });
    const count = (to, at, rest = {}) => ({ do: 'count', on: 'bill', to, at, ...rest });
    const seen = (r, from, to) => Array.from({ length: Math.round((to - from) * 20) }, (_, k) => {
      const g = fakeContext(); r.scenes[0].draw(from + k / 20, createKit(g));
      return [...new Set(g.texts.map((tx) => tx.str).filter((s) => /\d/.test(s)))];
    });
    const only = (r, from, to) => [...new Set(seen(r, from, to).flat())];

    for (const [move, said] of [[count(214.36, 1, { before: '£' }), '£214.36'], [count(14.5, 1, { before: '£' }), '£14.50'], [count(28, 1, { after: ' days' }), '28 days'],
      [count(1863, 1), '1863'], [count(8, 1, { after: ' tablets' }), '8 tablets'], [count(38.5, 1, { after: ' C' }), '38.5 C'], [count(0, 1, { before: '£' }), '£0']]) {
      assert.deepEqual(only(reel(move), 0, 1), [], `${said} is not there before its time`);
      assert.deepEqual(only(reel(move), 1, 4), [said]);
      assert.ok(seen(reel(move), 1, 4).every((now) => now.length), `${said} is there as soon as it is said`);
    }

  });

  it('marks the thousands as the words beside it do, but not in a year (£12570, 23 Dec 2026)', () => {
    const says = (to, before, after, cue) => countSays({ to, ...(before ? { before } : {}), ...(after ? { after } : {}), ...(cue ? { cue } : {}) });
    for (const [got, want] of [[says(12570, '£'), '£12,570'], [says(1200, '£'), '£1,200'], [says(3253.9, 'Rs '), 'Rs 3,253.90'], [says(1000000, '', ' copies'), '1,000,000 copies'], [says(1912, '', ' kWh'), '1,912 kWh'],
      [says(18452), '18,452'], [says(-12000, '£'), '£-12,000'], [says(999, '£'), '£999'], [says(1863), '1863'], [says(1066, '', ' AD'), '1066 AD'], [says(1948, 'in '), 'in 1948'], [says(38.5, '', ' C'), '38.5 C'],
      [says(12570, '', ' Euro', 'bei 12.570 Euro'), '12.570 Euro'], [says(12570, '', ' €', 'à 12 570 euros'), '12 570 €'], [says(1500, '', '', '1,500 people'), '1,500'], [says(1863, '', '', 'in 1863'), '1863'],
      [says(24, '', '', '1,024 of the 24'), '24']]) assert.equal(got, want);
  });

  it('goes straight from the number a thing showed to its next, up or down, in the same scene or a later one', () => {
    // programmers F7, 23 Dec 2026: a balance of £100 going to £110 ran through £0, £37 and £102, "like the bug" the reel was about
    const balance = { id: 'balance', is: 'bank', label: 'Balance', spot: 'middle' };
    const scene = (things, moves) => ({ title: 'T', caption: 'C', say: 'It moves.', picture: { type: 'stage', place: 'plain', things, moves } });
    const to = (n, at, rest = {}) => ({ do: 'count', on: 'balance', to: n, before: '£', at, ...rest });
    const shown = (reel, i, t) => { const g = fakeContext(); reel.scenes[i].draw(t, createKit(g)); return [...new Set(g.texts.map((tx) => tx.str).filter((s) => /\d/.test(s)))]; };
    // every number shown in scene `i`, from one moment to another, in order, with how many were there at once at most
    const run = (reel, i, from, until) => {
      const all = Array.from({ length: Math.round((until - from) * 20) }, (_, k) => shown(reel, i, from + k / 20));
      return [all.flat().filter((said, k, list) => said !== list[k - 1]), Math.max(...all.map((said) => said.length)), Math.min(...all.map((said) => said.length))];
    };

    const one = normalizeReel({ title: 'R', scenes: [scene([balance], [to(100, 1), to(110, 3), to(60, 5)])] });
    assert.deepEqual(run(one, 0, 1, 8), [['£100', '£110', '£60'], 1, 1], 'one at a time, never the old one under the new, and never none');

    const over = normalizeReel({ title: 'R', scenes: [scene([balance], [to(100, 1)]), scene([balance], [{ do: 'pulse', on: 'balance' }]), scene([balance], [to(110, 1), to(60, 3)])] });
    for (const i of [2, 0, 2]) assert.deepEqual(run(over, i, 0, 6)[0], i ? ['£110', '£60'] : ['£100'], 'however the scenes are gone through');

    const others = normalizeReel({ title: 'R', scenes: [scene([balance], [to(100, 1), to(30, 3, { before: '', after: ' days' })]), scene([{ ...balance, label: 'Rent' }], [to(110, 1)])] });
    assert.deepEqual([run(others, 0, 0, 6)[0], run(others, 1, 0, 4)[0]], [['£100', '30 days'], ['£110']], 'as does a number of something else');
  });

  it('has a bar that falls where its words say it does, and go on from where it was', () => {
    // 25 Dec 2026: 5 of the 131 bars there are fall, and "its temperature falls" was one filling up
    const full = (moves, t) => {
      const g = fakeContext();
      drawStage(t, createKit(g), { place: 'plain', things: [{ id: 'a', is: 'house', spot: 'middle' }], moves: moves.map((m) => ({ do: 'meter', on: 'a', ...m })) }, () => null, {});
      const bar = g.rects.filter((r) => r.h === 7 && r.w >= 44 && r.c === '#fdf6e3').at(-1), fill = g.rects.slice(g.rects.lastIndexOf(bar) + 1).find((r) => r.h === 7 && r.x === bar.x && r.y === bar.y);
      return bar && fill ? Math.round((10 * fill.w) / bar.w) / 10 : 0;
    };
    const bars = (moves, times) => times.map((t) => full(moves, t));
    assert.deepEqual(bars([{ to: 0.8, cue: 'half of it is done', at: 1 }], [1.05, 2, 4]), [0, 0.4, 0.8]);
    assert.deepEqual(bars([{ to: 0.2, cue: 'its temperature falls', at: 1 }], [1.05, 2, 4]), [1, 0.6, 0.2]);
    assert.deepEqual(bars([{ to: 1, cue: 'you slow down', at: 1 }], [1.05, 4]), [0, 1], 'one that ends full has filled');
    for (const cue of ['break the sugars down', 'writes it all down', 'you calm down', 'down to the last page', 'drops of water', 'the rain falls and the barrel fills', 'it does not go down']) assert.equal(full([{ to: 0.5, cue, at: 1 }], 1.05), 0, cue);
    for (const cue of ['as bills drop, savings grow', 'sales go up as prices come down', 'eighty per cent is used up', 'reduces the risk of a stroke', 'in a cool, dark place']) assert.equal(full([{ to: 0.8, cue, at: 1 }], 1.05), 0, cue);
    for (const [cue, to] of [['its temperature falls', 0.7], ['the price goes down', 0.8], ['cut by half', 0.5]]) assert.ok(full([{ to, cue, at: 1 }], 1.05) > to, cue);
    for (const cue of ['turning the heating down', 'your pressure comes down', 'the battery runs low', 'cut by half', 'the fever cools']) assert.equal(full([{ to: 0.5, cue, at: 1 }], 1.05), 1, cue);
    assert.equal(full([{ to: 0, cue: 'if there was no food', at: 1 }], 1.05), 1, 'one that ends with nothing had something');
    assert.deepEqual(bars([{ to: 1, cue: 'the sea rises', at: 1 }, { to: 0.2, cue: 'and falls', at: 4 }], [3.5, 4.05, 5, 7]), [1, 1, 0.6, 0.2]);
    assert.deepEqual(bars([{ to: 0.3, cue: 'a third', at: 1 }, { to: 0.9, cue: 'nearly done', at: 4 }], [3.5, 4.05, 7]), [0.3, 0.3, 0.9], 'it goes on from a third');
  });

  it('puts a count or a meter beside a thing up in the sky with no room above it, never over it', () => {
    const HIGH = { rows: Array.from({ length: 18 }, () => 'zzzzzz'), colours: { z: '#123456' } };
    const drawnOf = (moves, spot, others = []) => {
      const g = fakeContext();
      createKit(g).picture({ type: 'stage', place: 'outside', things: [{ id: 'a', is: 'high', spot, up: true }, ...others], moves }, 3, { high: HIGH, other: { rows: Array.from({ length: 18 }, () => 'zzzzzzzzzzzz'), colours: { z: '#654321' } } });
      const mine = g.rects.filter((r) => r.c === '#123456');
      return { g, left: Math.min(...mine.map((r) => r.x)), right: Math.max(...mine.map((r) => r.x + r.w)) };
    };
    const counted = drawnOf([{ do: 'count', on: 'a', to: 4, after: ' days', at: 0.5 }], 'far-right'), plate = counted.g.texts.find((tx) => tx.str === '4 days');
    assert.ok(plate.x < counted.left, `a count left of a thing at the right: ${plate.x} to ${counted.left}`);
    const metered = drawnOf([{ do: 'meter', on: 'a', to: 0.5, at: 0.5 }], 'far-left'), bar = metered.g.rects.find((r) => r.c === '#fdf6e3' && r.h === 7 && r.w >= 44);
    assert.ok(bar.x >= metered.right && bar.y >= 0, `a meter right of a thing at the left: ${bar.x} from ${metered.right}`);
    const beside = drawnOf([{ do: 'meter', on: 'a', to: 0.5, at: 0.5 }], 'middle', [{ id: 'f', is: 'other', spot: 'left', up: true }]), free = beside.g.rects.find((r) => r.c === '#fdf6e3' && r.h === 7 && r.w >= 44);
    assert.ok(free.x >= beside.right - 6, `on the side with nothing else up there: ${free.x} from ${beside.right}`);
  });

  it('turns round on the way left only what has a front, and never a digit, a sign or money', () => {
    // reels-judged F7, 23 Dec 2026: "bring down the last digit", and a 2 from the bank slid across back to front, then flipped
    const pictures = Object.fromEntries(['number-two', 'sheep', 'letter-e'].map((name) => [name, { rows: bank.get(name).rows, ...(bank.get(name).colours ? { colours: bank.get(name).colours } : {}) }]));
    // what is drawn of the thing itself at time t, wherever it is by then
    const shape = (thing, moves, t) => {
      const drawnBy = (things) => { const g = fakeContext(); createKit(g).picture({ type: 'stage', place: 'plain', things, moves: things.length ? moves : [] }, t, pictures); return g.rects.map((r) => ({ x: r.x, y: r.y, w: r.w, h: r.h, c: r.c })); };
      const without = new Set(drawnBy([]).map((r) => JSON.stringify(r))), its = drawnBy([thing]).filter((r) => !without.has(JSON.stringify(r)));
      const x = Math.min(...its.map((r) => r.x)), y = Math.min(...its.map((r) => r.y));
      return JSON.stringify(its.map((r) => ({ ...r, x: r.x - x, y: r.y - y })));
    };
    // part of the way there, at a moment when its step has it on the ground
    const facing = (is, spot, to, more = {}) => {
      const at = (rest, moves = []) => shape({ id: 'a', is, spot, ...rest }, moves, (6 * Math.PI) / 14), mid = at(more, [{ do: 'walk', who: 'a', to, at: 0.8 }]);
      assert.notEqual(at({}), at({ flip: true }), `${is} is not the same both ways round`);
      return mid === at({}) ? 'as drawn' : mid === at({ flip: true }) ? 'turned' : 'neither';
    };
    for (const is of ['number-two', 'letter-e', 'money', 'question']) for (const [spot, to] of [['far-right', 'middle'], ['left', 'right']]) assert.equal(facing(is, spot, to), 'as drawn', `${is} to the ${to}`);
    assert.deepEqual([facing('car', 'far-right', 'middle'), facing('car', 'left', 'right')], ['turned', 'as drawn'], 'the player\'s own car faces right');
    for (const is of ['cat', 'dog']) assert.deepEqual([facing(is, 'far-right', 'middle'), facing(is, 'left', 'right')], ['turned', 'as drawn'], `and so does its own ${is}, which is no longer only a face`);
    assert.deepEqual([facing('sheep', 'far-right', 'middle'), facing('sheep', 'left', 'right', { flip: true })], ['as drawn', 'turned'], 'and the bank\'s sheep left, turned round by whoever hands it over to walk right (service/bank.mjs)');
    assert.equal(facing('sheep', 'far-right', 'middle', { flip: true }), 'as drawn', 'even one that had come from the left');
  });

  it('shows the whole of a thing in the air, however tall: the top star of a Southern Cross was past the top', () => {
    const box = (rows) => {
      const g = fakeContext();
      createKit(g).picture({ type: 'stage', place: 'night', things: [{ id: 'a', is: 'tall-flag', spot: 'middle', up: true, label: 'Flag' }], moves: [{ do: 'pulse', on: 'a', at: 9 }] }, 3, { 'tall-flag': { rows, colours: { z: '#123456' } } });
      const own = g.rects.filter((r) => r.c === '#123456');
      return [Math.min(...own.map((r) => r.y)), Math.max(...own.map((r) => r.y + r.h))];
    };
    const row = 'z'.repeat(12), none = '.'.repeat(12);
    for (const n of [21, 24, 26]) { const [top, foot] = box(Array(n).fill(row)); assert.ok(top >= 0 && foot - top === n * 3, `${n} rows, from ${top} to ${foot}`); }
    for (const n of [8, 16, 20]) assert.equal(box(Array(n).fill(row))[1], AIR, 'and one that fits is where it was');
    assert.equal(box([...Array(8).fill(none), ...Array(16).fill(row)])[1], AIR, 'as is one whose top rows are empty');
  });

  it('cheers everyone on the stage, each jumping in turn, when a cheer names nobody', () => {
    const p = { type: 'stage', place: 'outside', things: [{ id: 'a', is: 'woman', spot: 'left' }, { id: 'b', is: 'man', spot: 'right' }, { id: 'c', is: 'tall', spot: 'middle' }], moves: [{ do: 'cheer', at: 1 }] };
    const feet = (t, colour) => { const g = fakeContext(); createKit(g).picture(p, t, drawn); return Math.max(...g.rects.filter((r) => r.c === colour).map((r) => r.y + r.h)); };
    const thing = [1.1, 1.2, 1.3].map((t) => feet(t, '#123456'));
    assert.deepEqual(new Set(thing).size, 1, 'a thing that is not someone does not cheer');
    const g = fakeContext();
    createKit(g).picture(p, 1.2, drawn);
    assert.ok(g.rects.length > drawnAt({ ...p, moves: [{ do: 'pulse', on: 'c', at: 9 }] }, 1.2).g.rects.length, 'stars and confetti over them');
  });

  it('times a growing thing before what happens to it, and one that lifts off or shrinks away after', () => {
    const say = 'It grows, it shakes, and then it lifts off and is gone.';
    const [grow, shake] = paceStage(scene([{ do: 'grow', who: 'a', cue: 'it shakes' }, { do: 'shake', who: 'a', cue: 'It grows' }]), say, 5).moves.map((m) => m.at);
    assert.ok(shake >= grow + 0.2, `nothing happens to a thing before it grows: ${[grow, shake]}`);
    const [shook, gone] = paceStage(scene([{ do: 'shake', who: 'a', cue: 'lifts off' }, { do: 'launch', who: 'a', cue: 'It grows' }]), say, 5).moves.map((m) => m.at);
    assert.ok(gone >= shook + 0.2, `or after it has lifted off: ${[shook, gone]}`);
  });

  it('frees a spot when what stood there shrinks away or lifts off, for another to walk to', () => {
    const things = [{ id: 'a', is: 'tall', spot: 'middle' }, { id: 'b', is: 'woman', spot: 'right' }];
    assert.equal(pictureProblems(scene([{ do: 'walk', who: 'b', to: 'middle' }], things), [], drawn).length, 1);
    for (const go of ['launch', 'shrink', 'leave']) assert.deepEqual(pictureProblems(scene([{ do: go, who: 'a' }, { do: 'walk', who: 'b', to: 'middle' }], things), [], drawn), [], go);
  });
});

// Three things in a row (24 Dec 2026): the brain stood over the end of the bath, and a wave and a pulse were drawn behind them,
// so that all there was to see of either was a gold line or two poking out.
describe('things in a row', () => {
  const GOLD = '#ffcc4d', block = (cols, rows, z) => ({ rows: Array.from({ length: rows }, () => 'z'.repeat(cols)), colours: { z } });
  const drawn = { bath: block(24, 16, '#111111'), brain: block(20, 16, '#222222'), tap: block(4, 10, '#333333'), post: block(8, 20, '#444444') };
  const row = [{ id: 'you', is: 'post', spot: 'left' }, { id: 'bath', is: 'bath', spot: 'middle' }, { id: 'brain', is: 'brain', spot: 'right' }];
  const at = (things, moves, t) => { const g = fakeContext(); createKit(g).picture({ type: 'stage', place: 'inside', things, moves }, t, drawn); return g.rects; };
  const box = (rects) => ({ left: Math.min(...rects.map((r) => r.x)), right: Math.max(...rects.map((r) => r.x + r.w)), top: Math.min(...rects.map((r) => r.y)), bottom: Math.max(...rects.map((r) => r.y + r.h)) });
  const of = (rects, c) => box(rects.filter((r) => r.c === c)), waits = [{ do: 'glow', on: 'you', at: 9 }];

  it('stands them clear of each other, in the order they stood', () => {
    const rects = at(row, waits, 1), [you, bath, brain] = ['#444444', '#111111', '#222222'].map((c) => of(rects, c));
    assert.ok(brain.left - bath.right >= 2, `the brain is off the end of the bath: ${bath.right} to ${brain.left}`);
    assert.ok(bath.left - you.right >= 2, 'and the bath is not pushed onto who stands beside it');
    assert.ok(Math.abs((brain.left + brain.right) / 2 - SPOTS.right) <= 7, 'as little as will do');
  });

  it('keeps one at the edge inside the picture, and leaves alone what has room, or is eating', () => {
    const edge = at([{ id: 'a', is: 'bath', spot: 'far-right' }, { id: 'b', is: 'brain', spot: 'right' }, { id: 'you', is: 'post', spot: 'left' }], waits, 1);
    assert.ok(of(edge, '#111111').right <= 320, 'inside it');
    assert.ok(of(edge, '#111111').left - of(edge, '#222222').right >= 2, 'and clear');
    const room = of(at([{ id: 'you', is: 'post', spot: 'left' }, { id: 'tap', is: 'tap', spot: 'middle' }], waits, 1), '#333333');
    assert.equal((room.left + room.right) / 2, SPOTS.middle);
    const meal = of(at(row.slice(1), [{ do: 'eat', who: 'brain', what: 'bath', at: 9 }], 1), '#222222');
    assert.equal((meal.left + meal.right) / 2, SPOTS.right, 'its nose is in its food');
  });

  it('takes a wave, or a stream, over what hides it, and straight on past what does not', () => {
    for (const [move, colour] of [['wave', GOLD], ['flow', '#55d6be']]) {
      const seen = at(row, [{ do: move, from: 'you', to: 'brain', at: 0 }], 2.5).filter((r) => r.c === colour), bath = of(at(row, waits, 1), '#111111');
      const over = seen.filter((r) => r.x >= bath.left && r.x + r.w <= bath.right);
      assert.ok(over.length >= 2, `a ${move} is seen going over the bath`);
      assert.ok(over.every((r) => r.y + r.h <= bath.top), `all of the ${move} is clear of the top of it`);
    }
    const thin = [row[0], { id: 'tap', is: 'tap', spot: 'middle' }, row[2]], past = of(at(thin, [{ do: 'wave', from: 'you', to: 'brain', at: 0 }], 2.5), GOLD);
    assert.ok(past.top > 146 - 60, 'past a tap it can be seen on both sides, so it goes straight there');
  });

  it('puts a pulse round the thing, not behind it, and none of it under the ground', () => {
    const rects = at(row, [{ do: 'pulse', on: 'brain', at: 0 }], 2), rings = of(rects, GOLD), brain = of(rects, '#222222');
    assert.ok(rings.left < brain.left && rings.right > brain.right && rings.top < brain.top, 'it goes all round it');
    assert.ok(rings.bottom <= GROUND, 'and stops at the floor');
  });
});
