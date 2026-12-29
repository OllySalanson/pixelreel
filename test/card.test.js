import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { createBank, STAND_IN } from '../service/bank.mjs';
import { besideOf, CARD, drawCard, evened, lasting, phrases, setWords, subjectOf } from '../service/card.mjs';
import { inOurLetters, lettered, noPictures } from '../scripts/letters.mjs';
import { drawingOf } from '../src/stage.js';

const canvas = await import('@napi-rs/canvas').then(() => true, () => false);
const skip = !canvas && 'needs @napi-rs/canvas (npm install)';

const reel = (name) => JSON.parse(readFileSync(new URL(`../reels/${name}/reel.json`, import.meta.url), 'utf8'));
/** A PNG's width and height, from its first chunk. */
const sizeOf = (png) => ({ width: png.readUInt32BE(16), height: png.readUInt32BE(20) });

describe('the words on it', () => {
  const widthOf = (text, size) => text.length * size * 0.5;   // near enough to its letters

  it('are as big as they go, a few to a line, and no word is ever broken', () => {
    assert.deepEqual(setWords('Tea', 500, 400, widthOf), { size: 128, lines: ['Tea'] });
    const { size, lines } = setWords('How supermarkets sell more', 500, 400, widthOf);
    assert.deepEqual(lines.join(' '), 'How supermarkets sell more');
    assert.ok(size > 70 && lines.every((line) => widthOf(line, size) <= 500), `${size}: ${lines}`);
  });

  it('end in three dots where even the smallest letters are too many, and one very long word is cut where it must be', () => {
    const long = setWords('Everything the council tax letter says about bands, discounts and when it is due, and what to do about all of it if you cannot pay by then, or at all', 300, 200, widthOf);
    assert.equal(long.size, 40);
    assert.ok(long.lines.at(-1).endsWith('...') && long.lines.every((line) => widthOf(line, long.size) <= 300), long.lines.join('|'));
    const { size, lines } = setWords('A'.repeat(200), 500, 400, widthOf);
    assert.ok(lines.length === 1 && lines[0].endsWith('...') && widthOf(lines[0], size) <= 500 && lines[0].length > 20);
  });

  it('are broken where the lines come nearest one length, in no more of them, so no little word is left alone', () => {
    const set = (words, room, deep = 400) => evened(setWords(words, room, deep, widthOf, { most: 100 }), widthOf);
    assert.deepEqual(set('Toddler with a temperature', 600).lines, ['Toddler', 'with a', 'temperature']);
    assert.deepEqual([set('Tea', 600).lines, set('How bees make honey', 600).lines], [['Tea'], ['How bees', 'make honey']]);
    for (const { scenes: [{ title }], ...raw } of [reel('gas-meter'), reel('electric-wire'), reel('starters')]) for (const words of [raw.title, title, `${raw.title} ${title}`]) {
      const was = setWords(words, 500, 400, widthOf), now = evened(was, widthOf), widest = ({ size, lines }) => Math.max(...lines.map((line) => widthOf(line, size)));
      assert.deepEqual([now.size, now.lines.length, now.lines.join(' ')], [was.size, was.lines.length, was.lines.join(' ')]);
      assert.ok(widest(now) <= widest(was));
    }
    const cut = setWords('word '.repeat(90).trim(), 500, 400, widthOf);
    assert.deepEqual(evened(cut, widthOf), cut, 'one too long for its room stays cut where it was');
  });

  it('say how long it lasts as the player does', () => {
    assert.deepEqual([lasting(42), lasting(60), lasting(125)], ['0:42', '1:00', '2:05']);
  });
});

describe('what a reel is about', () => {
  const bank = createBank();
  const stage = (...things) => ({ type: 'stage', place: 'room', things: things.map(([is, label], i) => ({ id: `t${i}`, is, label })), moves: [] });
  const about = (title, ...pictures) => subjectOf({ format: 'pixelreel/1', title, scenes: pictures.map((picture, i) => ({ caption: `Scene ${i}.`, say: `Scene ${i}.`, picture })) }, bank);

  it('reads a name for what it may be about, longest first, and passes over the words no picture could show', () => {
    assert.deepEqual(phrases('What moves in an electric wire?'), ['moves in an electric', 'electric wire', 'moves', 'electric', 'wire']);
    assert.deepEqual(phrases('What is it?'), []);
    assert.equal(phrases('How to read your gas meter')[0], 'gas meter');
  });

  it('is what its name names, and not what it is compared to', () => {
    const wire = subjectOf(reel('electric-wire'), bank);
    assert.deepEqual(wire.rows, bank.find('electric wire').rows, 'a wire, and not the snail in its first scene');
    assert.deepEqual(about('Why keys fit', stage(['cat']), stage(['key'])).rows, drawingOf('key').rows);
    assert.equal(about('Why keys fit', stage(['cat']), stage(['key'])).i, 1, 'and stands where its own scene is set');
  });

  it('is a thing before somebody only labelled with it', () => {
    assert.deepEqual(subjectOf(reel('pension-letter'), bank).rows, drawingOf('letter').rows, 'the letter, and not the man labelled "Your pension"');
  });

  it('never guesses from one word where the reel has things of its own: jams of cars are no jar of jam', () => {
    const cars = about('Jams from nowhere', stage(['car']), stage(['car']));
    assert.deepEqual(cars.rows, drawingOf('car').rows);
  });

  it('has beside it the other thing its reel begins with: what is alive first, and nothing there is no word for, nor anybody', () => {
    const wire = reel('electric-wire');
    assert.deepEqual(besideOf(wire, subjectOf(wire, bank), bank).rows, wire.drawings?.snail?.rows ?? drawingOf('snail').rows, 'the snail, before the switch and the lamp');
    const beside = (...things) => { const raw = { format: 'pixelreel/1', title: 'Why keys fit', scenes: [{ caption: 'A.', say: 'A.', picture: stage(['key', 'Key'], ...things) }] }; return besideOf(raw, subjectOf(raw, bank), bank); };
    assert.equal(beside(['tree'], ['woman', 'You'], ['reelie']), null, 'a tree with no name, somebody, and Reelie');
    assert.deepEqual(beside(['tree'], ['padlock', 'Lock'])?.rows, drawingOf('padlock')?.rows ?? undefined);
  });

  it('is never the empty card of a thing nobody has drawn, big or small (25 December 2026)', () => {
    const note = { format: 'pixelreel/1', title: "Mum's note for Biscuit", drawings: { biscuit: STAND_IN }, scenes: [{ title: 'One', caption: 'Feed her.', say: 'Feed Biscuit twice a day.',
      picture: { type: 'stage', place: 'plain', things: [{ id: 'a', is: 'biscuit', label: 'Biscuit' }, { id: 'b', is: 'house', label: 'Home' }] } }] };
    assert.equal(subjectOf(note, bank).is, 'house');
    assert.equal(besideOf(note, subjectOf(note, bank), bank), null);
    note.scenes[0].picture.things.pop();
    assert.equal(subjectOf(note, bank), null, 'and with nothing else, only what to press');
  });

  it('is found in a reel with somebody real in it, who is a marble bust with no name of its own', () => {
    const february = { format: 'pixelreel/1', title: 'Why February is short', real: ['Julius Caesar'], scenes: [{ title: 'One', caption: 'Romans changed it.', say: 'Julius Caesar changed the calendar.',
      picture: { type: 'stage', place: 'plain', things: [{ id: 'a', is: 'calendar', label: 'Calendar' }, { id: 'b', is: 'man', label: 'Julius Caesar' }] } }] };
    const about = subjectOf(february, bank);
    assert.equal(about.is, 'calendar');
    assert.ok(besideOf(february, about, bank).rows.length > 8, 'and may stand beside it');
  });

  it('is nothing at all where somebody has died, or nobody is to be drawn', () => {
    assert.equal(about('How Grandad died', stage(['house'])), null);
    assert.equal(about('Who was the Prophet Muhammad?', stage(['book'])), null);
  });
});

describe('the letters there are to draw a name in', () => {
  it('are left as they are where all of it can be written', () => {
    for (const name of ['Why is the sky blue?', 'Dlaczego niebo jest niebieskie? \u017b\u00f3\u0142\u0107', '\u0427\u043e\u043c\u0443 \u043d\u0435\u0431\u043e?', '\u0644\u0645\u0627\u0630\u0627', 'Caf\u00e9 \u00a32.50 \u00a9 20\u00b0C', 'V\u00ec sao tr\u1eddi xanh?', '\u05dc\u05de\u05d4 \u05d4\u05e9\u05de\u05d9\u05dd \u05db\u05d7\u05d5\u05dc\u05d9\u05dd?', '\u10e0\u10d0\u10e2\u10dd\u10db?', '\u053b\u0576\u0579\u0578\u0582']) assert.equal(inOurLetters(name), name);
  });

  it('are written on any picture without a box, and what cannot be is seen to be missing', () => {
    const wrote = [], g = Object.fromEntries(['fillText', 'strokeText', 'measureText'].map((name) => [name, (...said) => { wrote.push([name, ...said]); return { width: 1 }; }])), put = lettered(() => ({ getContext: () => g }))(1, 1).getContext('2d');
    for (const [said, seen] of [['Nan \u{1F382}', 'Nan'], ['\u0926\u093e\u0926\u0940 \u0915\u093e \u0918\u0930 is hers.', '... is hers.'], ['Take 2 \u85e5\uff0c\u6bcf\u5929', 'Take 2 ...'], ['Caf\u00e9 \u00a32.50, \u017c\u00f3\u0142w', 'Caf\u00e9 \u00a32.50, \u017c\u00f3\u0142w'], ['The counci ', 'The counci '], ['', ''],
      ['\u2803 is B', '\u2803 is B'], ['\u{1F600} \u26a1 240V', '\u{1F600} \u26a1 240V'], ['  \u26a0\ufe0f 1 warning', '  \u26a0 1 warning'], ['NAME      SIZE  \u{1F382}  DAY', 'NAME      SIZE   DAY'], ['\u{1F382} Nan', 'Nan'], ['Nan \ud83c', 'Nan'],
      ['\u0918\u0930 \u0939\u0948\u0964', '...'], ['\u30b3\u30fc\u30d2\u30fc now', '... now'], ['\u{1F468}\u200d\u{1F469}\u200d\u{1F467} us', 'us'], ['\u0647\u200d.\u0642', '\u0647\u200d.\u0642'], ['1\ufe0f\u20e3 of 3', '1 of 3'], ['Take 2 \u{1F48A}3 times a day', 'Take 2 3 times a day'], ['2\u{1F48A}3', '2 3'], ['2\u{1F48A}.5 ml', '2 .5 ml'], ['2\ufe0f\u20e3500mg', '2 500mg'], ['1\ufe0f\u20e30\ufe0f\u20e3 pence', '10 pence'], ['\u27965\u00b0C', '-5\u00b0C'], ['Take \u{1F51F} mg', 'Take 10 mg'], ['\u{1F51F}5 ml', '10 5 ml'], ['2\u{1F51F}', '2 10'], ['\u{1F6B1} Tap water', '\u2717 Tap water'], ['\u{1F4C9} 5%', '\u25bc 5%'], ['\u{1F6AB} Ibuprofen', '\u2717 Ibuprofen'], ['\u2705 Paracetamol', '\u2713 Paracetamol'], ['Hi \u{1F382}Nan', 'Hi Nan'], ['Hi \u{1F382}!', 'Hi!'], ['Runner \u{1F3C3}\u200d\u2640\ufe0f', 'Runner'], ['\u30c8\u30e0\u30fb\u30cf\u30f3', '...'], ['\u00bd \u2192 \u2713 \u20ac5 \u2264 7\u00b0', '\u00bd \u2192 \u2713 \u20ac5 \u2264 7\u00b0']]) {
      put.fillText(said, 5, 6);
      assert.deepEqual(wrote.pop(), ['fillText', seen, 5, 6]);
      assert.equal(put.measureText(said).width, 1);
      assert.deepEqual(wrote.pop(), ['measureText', seen]);
    }
  });

  it('lose a little picture and the gap it leaves, a flag or a family whole', () => {
    assert.equal(noPictures('Happy \u{1F382} birthday, Nan \u{1F389}!'), 'Happy birthday, Nan!');
    assert.equal(noPictures('Hello \u{1F1EC}\u{1F1E7} from us \u{1F468}\u200d\u{1F469}\u200d\u{1F467}'), 'Hello from us');
    assert.equal(noPictures('Step 1\ufe0f\u20e3 of 3'), 'Step 1 of 3');
    assert.equal(noPictures('Take 2\u{1F48A}3 times a day'), 'Take 2 3 times a day');
    assert.equal(noPictures('\u{1F48A} Take 2 .5 ml, \u{1F6AB} ibuprofen'), 'Take 2 .5 ml, \u2717 ibuprofen');
    assert.equal(noPictures('2\ufe0f\u20e3500mg'), '2 500mg');
    assert.equal(noPictures('\u0647\u200d.\u0642'), '\u0647.\u0642');
    assert.equal(noPictures(null), '');
  });
});

describe("a reel's own picture", { skip }, () => {
  it('is a PNG the size link previews ask for', async () => {
    const png = await drawCard(reel('gas-meter'));
    assert.deepEqual([...png.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    assert.deepEqual(sizeOf(png), CARD);
    assert.deepEqual(CARD, { width: 1200, height: 630 });
    assert.ok(png.length < 200_000, 'small enough to load in a message at once');
  });

  it('is the same every time, and different for each reel', async () => {
    const [once, again, other] = [await drawCard(reel('gas-meter')), await drawCard(reel('gas-meter')), await drawCard(reel('volcano'))];
    assert.ok(once.equals(again));
    assert.ok(!once.equals(other));
  });

  it('draws whatever a reel starts on and however long its name', async () => {
    const tea = {
      format: 'pixelreel/1', title: 'Everything the council tax letter says about bands, discounts and when it is due',
      scenes: [{ title: 'Kettle', caption: 'Boil it.', picture: { type: 'icons', items: [{ icon: 'cup', label: 'Tea' }] } }]
    };
    assert.deepEqual(sizeOf(await drawCard(tea)), CARD);
  });

  it('shows the whole of a big picture nothing stands alone in, and never its name over the top of it (25 December 2026)', async () => {
    for (const name of ['butterfly-tornado', 'how-chatgpt-talks', 'dark-matter', 'what-bitcoin-is']) {
      const raw = reel(name);
      assert.equal(subjectOf(raw, createBank()), null);
      assert.ok((await drawCard(raw, { seconds: 80 })).equals(await drawCard(raw, { seconds: 80, still: 0 })), name);
    }
  });

  it('says how long it lasts only once that is known, and draws a whole scene where the scene is the joke', async () => {
    const wire = reel('electric-wire'), [bare, timed, whole] = [await drawCard(wire), await drawCard(wire, { seconds: 42 }), await drawCard(wire, { whole: true })];
    assert.ok(!bare.equals(timed) && !bare.equals(whole));
  });

  it('has no pale lines between the pixels of a whole scene, nor of a drawn one', async () => {
    // at 3.75 to a pixel every cartoon sent from the picture bank had a grid over it, and so had four of the site's own (25 Dec 2026)
    const { createCanvas, loadImage } = await import('@napi-rs/canvas');
    for (const [name, how, from] of [['dark-matter', {}, 260], ['gas-meter', { whole: true }, 0]]) {
      const card = await loadImage(await drawCard(reel(name), how)), g = createCanvas(CARD.width, 200).getContext('2d'), seen = new Set();
      g.drawImage(card, 0, -from);
      const { data } = g.getImageData(0, 0, CARD.width, 200);
      for (let at = 0; at < data.length; at += 4) seen.add((data[at] << 16) | (data[at + 1] << 8) | data[at + 2]);
      assert.ok(seen.size < 100, `${name}: ${seen.size} colours`);
    }
  });

  it('is Reelie where a reel is about Pixel Reel, and what somebody chose for one with nothing in it to say what it is', async () => {
    assert.deepEqual(subjectOf(reel('pixel-reel'), createBank()).is, 'reelie', 'it was a grid of coloured dots: "pixel" in the bank');
    const offside = reel('offside-rule');
    assert.ok(!(await drawCard(offside, { things: ['football'] })).equals(await drawCard(offside)));
    await assert.doesNotReject(drawCard(reel('time-slows-down'), { things: ['stopwatch', 'twin-ship'] }));
  });

  it('leaves out of its name what there are no letters for, which was drawn as empty boxes', async () => {
    const named = (title) => drawCard({ format: 'pixelreel/1', title, scenes: [{ title: 'One', caption: 'One.' }] });
    assert.ok((await named('Happy birthday Nan \u{1F382}')).equals(await named('Happy birthday Nan')), 'a cake');
    const plain = await named('A pixel reel');
    for (const name of ['\u4e3a\u4ec0\u4e48\u5929\u7a7a\u662f\u84dd\u8272\u7684\uff1f', '\u0906\u0938\u092e\u093e\u0928 \u0928\u0940\u0932\u093e', '\u{1F382}\u{1F389}']) assert.ok((await named(name)).equals(plain), name);
    assert.ok(!(await named('Dlaczego niebo jest niebieskie?')).equals(plain));
  });

  it('is drawn for a reel with nothing in it to show, as one that tells of a death', async () => {
    const quiet = { format: 'pixelreel/1', title: 'How Grandad died', scenes: [{ title: 'Grandad', caption: 'Grandad died in March.' }] };
    assert.deepEqual(sizeOf(await drawCard(quiet, { seconds: 30 })), CARD);
  });
});
