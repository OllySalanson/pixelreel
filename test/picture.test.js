// A long picture a visitor gives, cut into pieces a writer can read (service/picture.mjs): a phone's scroll capture of a
// bill was refused by Claude for a side over 8,000 pixels, or shrunk to 180 pixels wide, its numbers misread (18 Dec 2026).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { ACROSS_LEAST, cutsOf, OVERLAP, PIECE_LONG, PIECE_PIXELS, PIECES_MOST, readablePicture, readableSource, SIDE_MOST, sizeOf } from '../service/picture.mjs';
import { TryError } from '../service/try.mjs';
import { BIG_PICTURE_SAYS, LONG_PICTURE_SAYS } from '../site/js/given.js';

/** A picture `wide` by `high`, white with a line of writing at its top and another at its bottom, as `type`. */
function pictureOf(wide, high, type = 'image/jpeg') {
  const canvas = createCanvas(wide, high), g = canvas.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, wide, high);
  g.fillStyle = '#000';
  g.font = '40px sans-serif';
  g.fillText('Amount to pay 183.01', 40, 60);
  g.fillRect(0, high - 30, wide, 30);   // a black band at its very end, which the last piece must have
  return canvas.toBuffer(type);
}

/** Every piece of a cut, as `[from, to]` along the picture made smaller. */
const spans = (cuts) => cuts.pieces.map(({ at, length }) => [at, at + length]);

describe('a picture\'s size, from its first bytes', () => {
  it('is read from a JPEG, a PNG, a GIF and a WebP without opening it', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp']) assert.deepEqual(sizeOf(pictureOf(1080, 9000, type)), { width: 1080, height: 9000 }, type);
    const gif = Buffer.from('474946383961' + '3804' + '2823' + '000000', 'hex');   // GIF89a, 1080 by 9000
    assert.deepEqual(sizeOf(gif), { width: 1080, height: 9000 });
    assert.equal(sizeOf(Buffer.from('not a picture')), null);
    assert.equal(sizeOf(Buffer.from([0xff, 0xd8, 0xff])), null, 'a JPEG cut short says nothing');
  });
});

describe('how a picture is cut', () => {
  it('leaves a picture of an everyday shape as it is, however big, while Claude takes it', () => {
    for (const [wide, high] of [[1080, 2400], [4032, 3024], [3024, 4032], [2576, 2576], [6000, 4000]]) assert.equal(cutsOf({ width: wide, height: high }), null, `${wide} by ${high}`);
  });

  it('cuts a phone\'s long screenshot into pieces Claude reads whole, as wide as it was, each a little over the one before', () => {
    for (const [wide, high] of [[1080, 9000], [1080, 12000], [1080, 2700], [1440, 8000], [9000, 1080]]) {
      const cuts = cutsOf({ width: wide, height: high }), across = Math.round(Math.min(wide, high) * cuts.scale);
      const length = Math.round(Math.max(wide, high) * cuts.scale);
      assert.equal(cuts.down, high > wide);
      assert.ok(across >= 1000, `${wide} by ${high}: ${across} across, enough to read its words`);
      assert.ok(cuts.pieces.length <= PIECES_MOST);
      for (const [from, to] of spans(cuts)) {
        assert.ok(to - from <= PIECE_LONG && (to - from) * across <= PIECE_PIXELS, `${wide} by ${high}: a piece Claude does not make smaller`);
        assert.ok(from >= 0 && to <= length);
      }
      assert.equal(spans(cuts)[0][0], 0);
      assert.equal(spans(cuts).at(-1)[1], length, 'the last piece reaches its end');
      for (const [i, [from]] of spans(cuts).entries()) if (i) assert.ok(spans(cuts)[i - 1][1] - from >= OVERLAP, 'no line is lost in a cut');
    }
    assert.equal(cutsOf({ width: 1080, height: 12000 }).pieces.length, 5);
  });

  it('makes a very long one narrower to fit, but never too narrow to read, and says plainly when it is', () => {
    const cuts = cutsOf({ width: 1080, height: 20000 });
    assert.equal(cuts.pieces.length, PIECES_MOST);
    assert.ok(1080 * cuts.scale >= ACROSS_LEAST);
    const long = (err) => err instanceof TryError && err.free && err.final && err.message === LONG_PICTURE_SAYS;
    assert.throws(() => cutsOf({ width: 1080, height: 30000 }), long);
    assert.throws(() => cutsOf({ width: 1000, height: 41000 }), long, 'too many pixels to open, and long');
    assert.throws(() => cutsOf({ width: 8000, height: 8000 }), (err) => err instanceof TryError && err.message === BIG_PICTURE_SAYS);
    assert.doesNotMatch(LONG_PICTURE_SAYS, /try again/i);
  });

  it('makes one of an everyday shape smaller where a side is longer than Claude takes', () => {
    const cuts = cutsOf({ width: SIDE_MOST + 200, height: 4500 });
    assert.equal(cuts.pieces.length, 1);
    assert.equal(Math.round((SIDE_MOST + 200) * cuts.scale), PIECE_LONG);
  });
});

describe('a picture made readable', () => {
  it('is cut into JPEG pieces, top to bottom, the last with the picture\'s very end', async () => {
    const said = [];
    const made = await readablePicture({ kind: 'picture', type: 'image/jpeg', data: pictureOf(1080, 9000).toString('base64') }, { log: (line) => said.push(line) });
    assert.equal(made.type, 'image/jpeg');
    assert.equal(made.down, true);
    assert.equal(made.data, undefined, 'the whole picture is not sent as well');
    assert.equal(made.pieces.length, 4);
    const shown = await Promise.all(made.pieces.map((data) => loadImage(Buffer.from(data, 'base64'))));
    for (const piece of shown) assert.ok(piece.width === 1080 && piece.height <= PIECE_LONG, `${piece.width} by ${piece.height}`);
    const last = shown.at(-1), g = createCanvas(last.width, last.height).getContext('2d');
    g.drawImage(last, 0, 0);
    assert.ok(g.getImageData(540, last.height - 10, 1, 1).data[0] < 60, 'the black band at its end is there');
    assert.deepEqual(said, ['try: a picture 1080 by 9000 was cut into 4 pieces to be read']);
  });

  it('leaves an everyday picture, and anything that is not a picture to cut, as it was', async () => {
    const photo = { kind: 'picture', type: 'image/png', data: pictureOf(800, 600, 'image/png').toString('base64') };
    assert.equal(await readablePicture(photo), photo);
    const notes = { kind: 'notes', notes: ['what is this?'], file: photo };
    assert.equal(await readableSource(notes), notes);
    const words = { kind: 'words', about: 'tea' };
    assert.equal(await readableSource(words), words);
  });

  it('cuts one clipped to notes, and one given by itself keeps all else it came with', async () => {
    const tall = { kind: 'picture', type: 'image/jpeg', data: pictureOf(1080, 9000).toString('base64') };
    const clipped = await readableSource({ kind: 'notes', notes: ['when do I pay?'], file: tall });
    assert.equal(clipped.file.pieces.length, 4);
    assert.deepEqual(clipped.notes, ['when do I pay?']);
    const alone = await readableSource({ ...tall, language: 'french', narrator: 'anna' });
    assert.deepEqual([alone.kind, alone.language, alone.narrator, alone.pieces.length, 'data' in alone], ['picture', 'french', 'anna', 4, false]);
  });

  it('goes as it is where it cannot be opened, for the writer to say so', async () => {
    const broken = Buffer.concat([pictureOf(1080, 9000, 'image/png').subarray(0, 33), Buffer.alloc(64, 7)]);   // says it is long, then nothing a picture is made of
    const said = [], given = { kind: 'picture', type: 'image/png', data: broken.toString('base64') };
    assert.equal(await readablePicture(given, { log: (line) => said.push(line) }), given);
    assert.match(said[0], /^try: a picture 1080 by 9000 could not be cut: /);
  });
});
