// What stands round a reel about the dead while it is made and after it ends: nobody smiles beside it (Moment.waits in site/js/quiet.js, the
// sketch the page draws from, service/reels.mjs, and the end of its film). A big smiling Reelie stood beside "To death camps" and winked.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { sketchOf } from '../service/reels.mjs';
import { writtenSoFar } from '../service/try.mjs';
import { drawersOf, Easel, paintMaking, REELIE_W, SCREEN, STRIP } from '../site/js/making.js';
import { Moment, paintQuiet } from '../site/js/quiet.js';
import { SPRITES } from '../site/js/sprites.js';
import { reelFromData } from '../src/format.js';
import { FIGURE, realIn, toldAs } from '../src/grave.js';
import { createKit } from '../src/kit.js';
import { SKINS } from '../src/pictures.js';
import { fakeContext } from './fake-canvas.js';

const FORMAT = 'pixelreel/1', skins = new Set(Object.values(SKINS));
const stage = (things, moves = [{ do: 'pulse', on: things[0].id }]) => ({ type: 'stage', place: 'plain', things, moves });
const scene = (title, say, picture) => ({ title, caption: title, say, picture });
const reel = (title, ...scenes) => ({ format: FORMAT, title, scenes });
const HOLOCAUST = reel('What was the Holocaust?',
  scene('Laws', 'Laws took away their jobs and their homes.', stage([{ id: 'law', is: 'document', spot: 'left', label: 'Nazi laws' }])),
  scene('Murder', 'The Nazis murdered six million Jews.', stage([{ id: 'track', is: 'calendar', spot: 'left', label: 'To death camps' }])));
const BOUDICCA = reel('Who was Boudicca?',
  scene('The queen', 'Boudicca led a revolt against Rome in AD 60, and thousands were killed as her army burned London.', stage([{ id: 'b', is: 'woman', spot: 'left', label: 'Boudicca' }])),
  scene('The army', 'Her army was beaten, and she died soon after.', stage([{ id: 'a', is: 'woman', spot: 'left', label: 'Her army' }])));
const SKY = reel('Why is the sky blue?', scene('Light', 'Sunlight is every colour.', stage([{ id: 's', is: 'sun', spot: 'left', label: 'Sun' }])));
const drawn = (draw) => { const g = fakeContext(); draw(createKit(g)); return g; };
const colours = (g) => new Set(g.rects.map((r) => r.c));
/** Whether Reelie is in what was drawn: a yellow face in the ring of a film reel, left or middle, over the film. */
const face = Object.values(SPRITES.reelie.colours)[0];
const reelieIn = (g) => g.rects.filter((r) => r.c === face).length > 20;

describe('the wait of a reel', () => {
  const waits = (said, ...hears) => { const moment = new Moment({ said }); return [moment.waits, ...hears.map((play) => { moment.hear(play); return moment.waits; })]; };
  const ordinary = { moment: 'ordinary' }, seen = (raw) => ({ moment: 'ordinary', pictures: sketchOf(raw) });

  it('has nobody in it over the dead, from the first moment where the words say so', () => {
    assert.deepEqual(waits('What was the Holocaust?', ordinary, seen(HOLOCAUST)), ['grave', 'grave', 'grave']);
    const g = drawn((px) => paintQuiet(px, 'What was the Holocaust?'));
    assert.equal(g.texts.map((t) => t.str).join(' '), 'What was the Holocaust?', 'what was asked, and nothing else');
    assert.equal(drawn((px) => paintQuiet(px)).texts.length, 0, 'of somebody\'s own trouble, not even that');
  });

  it('is plain until it is known, so Reelie is never there and then taken away', () => {
    assert.deepEqual(waits('what happened at dunblane', ordinary, seen(HOLOCAUST)), ['alone', 'alone', 'grave']);
    assert.deepEqual(waits('Who was Boudicca?', ordinary, seen(BOUDICCA)), ['alone', 'alone', 'alone']);
    assert.deepEqual(waits('Why is the sky blue?', ordinary, seen(SKY)), ['alone', 'reelie', 'reelie']);
    assert.deepEqual(waits('Who invented the zip? Whitcomb Judson?', ordinary, seen(SKY)), ['alone', 'alone', 'reelie'], 'a name waits for the first scene');
    assert.deepEqual(waits('', {}, seen(SKY)), ['alone', 'alone', 'reelie'], 'and so does a letter');
    assert.equal(new Moment({ said: 'Why do cats purr?', playful: true }).waits, 'reelie', 'one of our own is known at once');
  });

  it('is quiet as soon as its writer says so, before there is a scene of it', () => {
    const start = '{"format": "pixelreel/1", "title": "Dunblane", "tone": "grave", "real": ["Andy Murray"], "scenes": [{"title": "13 March 1996"';
    assert.deepEqual(writtenSoFar(start), { title: 'Dunblane', scenes: 0, done: [], tone: 'grave', real: ['Andy Murray'] });
    assert.deepEqual(writtenSoFar('{"title": "Tea", "real": ["Half a na'), { title: 'Tea', scenes: 0, done: [] });
    assert.deepEqual(writtenSoFar('{"title": "Tea", "scenes": [{"say": "It says \\"tone\\": \\"grave\\" here.", "tone": "grave"'), { title: 'Tea', scenes: 0, done: [] }, 'only what the reel says of itself');
    assert.deepEqual(waits('what happened at dunblane', { ...ordinary, tone: 'grave' }, seen(HOLOCAUST), { ...ordinary, tone: 'calm', pictures: { mark: 'x' } }), ['alone', 'grave', 'grave', 'grave'], 'and its scenes have the last word');
    assert.deepEqual(waits('Who was Boudicca?', { ...ordinary, tone: 'calm' }, seen(BOUDICCA)), ['alone', 'alone', 'alone']);
  });

  it('only ever adds to the quiet of somebody\'s own trouble', () => {
    assert.equal(new Moment({ said: 'my uncle hits me', rule: 'talk' }).waits, 'nobody');
    const rung = new Moment({ said: 'Why do cats purr?', playful: true });
    rung.rung = true;
    assert.equal(rung.waits, 'nobody');
    assert.equal(new Moment({ said: 'I smell gas', urgent: true }).waits, 'alone');
  });

  it('draws its pictures as the reel will tell them, nobody real with a face by chance', () => {
    assert.equal(toldAs(HOLOCAUST), 'grave');
    assert.equal(toldAs(BOUDICCA), 'calm');
    assert.equal(toldAs(SKY), null);
    assert.deepEqual(realIn(BOUDICCA), ['Boudicca']);
    const { scenes, real, mark } = sketchOf(BOUDICCA);
    assert.deepEqual([scenes.map((s) => s.tone), real, 'say' in scenes[0]], [['calm', 'calm'], ['Boudicca'], false], 'told how, and never the words');
    assert.ok(mark);
    for (const draw of drawersOf(sketchOf(BOUDICCA))) {
      const on = colours(drawn((px) => draw(2, px)));
      assert.ok(on.has(FIGURE));
      assert.equal([...on].some((c) => skins.has(c)), false, 'nor whoever stands beside her');
    }
    assert.deepEqual(Object.keys(sketchOf(SKY).scenes[0]), ['title', 'caption', 'picture'], 'nothing more is said of any other');
  });

  it('never shows the Prophet Muhammad, though the page is not told whose places they are', () => {
    const raw = reel('Who was Muhammad?', scene('A trader', 'Muhammad, peace be upon him, was a trader in Mecca.', stage([{ id: 'm', is: 'man', spot: 'left', label: 'Trader' }, { id: 'c', is: 'tree', spot: 'right', label: 'Mecca' }])), scene('The cave', 'He was alone there.', stage([{ id: 'm', is: 'man', spot: 'left' }])));
    const { scenes } = sketchOf(raw);
    assert.equal(JSON.stringify(scenes).includes('"man"'), false);
    for (const draw of drawersOf(sketchOf(raw))) assert.equal([...colours(drawn((px) => draw(2, px)))].some((c) => skins.has(c) || c === FIGURE), false);
  });

  it('leaves out Reelie and stands its screen in the middle, or has Reelie come up from behind the film', () => {
    const draws = drawersOf(sketchOf(SKY)), at = (easel, t, alone) => drawn((px) => paintMaking(px, { t, step: 1, words: 'Why?', draws, written: 1, easel, alone }));
    const nobody = new Easel();
    at(nobody, 0, true);
    const without = at(nobody, 1, true), box = without.rects.find((r) => r.w === SCREEN[2] && r.h === SCREEN[3]);
    assert.equal(box.x * 2 + box.w, 320, 'in the middle');
    assert.equal(reelieIn(without), false);
    const there = new Easel();
    at(there, 0, false);
    const beside = at(there, 1, false);
    assert.equal(reelieIn(beside), true);
    // known only later: up from behind the film, whose top is never drawn over
    at(nobody, 1.5, false);
    const coming = at(nobody, 1.6, false), come = at(nobody, 2.2, false), top = (g) => Math.min(...g.rects.filter((r) => r.c === face && r.x < REELIE_W).map((r) => r.y));
    assert.ok(top(coming) > top(come), 'on the way up');
    assert.ok(Math.abs(top(come) - top(beside)) <= 2, 'and then where Reelie always stands, breathing');
    assert.ok(coming.clips.some((c) => JSON.stringify(c).includes(String(STRIP.y))));
  });
});

describe('the end of its film', () => {
  it('has no Reelie on it, nor the story wound back on to its reel, after one told quietly', () => {
    assert.equal(reelFromData(HOLOCAUST).told, 'grave');
    assert.equal(reelFromData(BOUDICCA).told, 'calm');
    assert.equal('told' in reelFromData(SKY), false);
    const video = readFileSync(new URL('../scripts/video.mjs', import.meta.url), 'utf8');
    assert.match(video, /drawName\([^\n]*\{ still: still \|\| Boolean\(reel\.told\) \}\)/);
    assert.match(video, /const winds = [^\n]*!reel\.told/);
  });

  it('nor does its page call it "your pixel reel"', () => {
    const moment = (raw) => { const m = new Moment({ said: 'x' }); m.hear({ moment: 'ordinary', reel: raw }); return m.named; };
    assert.deepEqual([moment(HOLOCAUST), moment(SKY)], [false, true]);
  });
});
