// A frame of a film, made here as its encoder has it (scripts/film-frame.mjs): the same as ffmpeg makes of the same pixels.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { newFrame, putPixels } from '../scripts/film-frame.mjs';
import { findFfmpeg } from '../scripts/voices.mjs';

let ffmpeg = null;
try { ffmpeg = findFfmpeg(); } catch { /* none here */ }

/** `width` by `height` pixels, each fours of one colour or every pixel its own, from `next`, which gives a colour. */
function pixels(width, height, next, each) {
  const out = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += each) for (let x = 0; x < width; x += each) {
    const colour = next();
    for (let down = 0; down < each; down++) for (let across = 0; across < each; across++) out.set([...colour, 255], ((y + down) * width + x + across) * 4);
  }
  return out;
}
let seed = 7;
const chance = () => { seed = (seed * 48271) % 2147483647; return seed % 256; };

describe('a frame of a film', () => {
  it('is what ffmpeg makes of the same pixels, whichever they are, told to give each four the mean of their colours', { skip: !ffmpeg && 'needs ffmpeg' }, () => {
    for (const each of [4, 2, 1]) {
      const of = pixels(64, 32, () => [chance(), chance(), chance()], each), frame = newFrame(64, 32);
      putPixels(frame, of);
      const run = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '64x32', '-i', '-', '-vf', 'scale=flags=area:out_color_matrix=bt709:out_range=tv', '-pix_fmt', 'yuv420p', '-f', 'rawvideo', '-'], { input: Buffer.from(of.buffer) });
      assert.equal(run.status, 0, String(run.stderr));
      assert.equal(run.stdout.length, frame.data.length);
      // its own sums, which are another's on another machine, are a step out here and there
      const out = frame.data.map((one, i) => Math.abs(one - run.stdout[i]));
      assert.ok(Math.max(...out) <= 1, `${each}: ${Math.max(...out)} out`);
    }
  });

  it('is laid a part at a time, and what is not laid again is left as it was', () => {
    const cream = [248, 247, 221], blue = [20, 27, 45], whole = newFrame(16, 12), parts = newFrame(16, 12);
    const all = pixels(16, 12, () => cream, 2);
    all.set(pixels(16, 4, () => blue, 2), 16 * 4 * 4);
    putPixels(whole, all);
    putPixels(parts, pixels(16, 12, () => cream, 2));
    putPixels(parts, pixels(16, 4, () => blue, 2), 4);
    assert.deepEqual(parts.data, whole.data);
    const was = Buffer.from(pixels(16, 12, () => cream, 2)), now = Buffer.from(all);
    putPixels(parts, was);
    putPixels(parts, now, 0, was);
    assert.deepEqual(parts.data, whole.data, 'or only the rows that have changed');
    parts.data.fill(9);
    putPixels(parts, now, 0, now);
    assert.ok(parts.data.every((one) => one === 9), 'and none where none has');
    const odd = new Uint8ClampedArray(16 * 12 * 4 + 1).subarray(1);   // as a canvas may hand them over
    odd.set(all);
    putPixels(parts, odd);
    assert.deepEqual(parts.data, whole.data);
  });
});
