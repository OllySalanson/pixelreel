// Cuts one long picture into pieces, in a thread of its own that picture.mjs starts and can stop: a picture is a
// stranger's file, and opening a big one must not hold up the service. It is given the picture's bytes and how to cut it
// ({ scale, down, pieces }: cutsOf in picture.mjs, from what its first bytes say of its size), and answers
// { pieces: [JPEG in base64, ...] } or { why }, once.
import { parentPort, workerData } from 'node:worker_threads';
import { createCanvas, loadImage } from '@napi-rs/canvas';

/** How good each piece's JPEG is: writing stays sharp, and a piece stays well under what Claude takes of one picture. */
const QUALITY = 85;

async function cut({ bytes, cuts: { scale, down, pieces } }) {
  const picture = await loadImage(Buffer.from(bytes));
  const across = Math.max(1, Math.round((down ? picture.width : picture.height) * scale));
  const cutPieces = [];
  for (const { at, length } of pieces) {
    const [wide, high] = down ? [across, length] : [length, across];
    const canvas = createCanvas(wide, high), g = canvas.getContext('2d');
    g.fillStyle = '#ffffff';   // a JPEG has no see-through: what was, is white paper
    g.fillRect(0, 0, wide, high);
    // the piece's part of the picture, in the picture's own pixels, made smaller by `scale`
    const [from, size] = [at / scale, length / scale];
    if (down) g.drawImage(picture, 0, from, picture.width, size, 0, 0, wide, high);
    else g.drawImage(picture, from, 0, size, picture.height, 0, 0, wide, high);
    cutPieces.push((await canvas.encode('jpeg', QUALITY)).toString('base64'));
  }
  return { pieces: cutPieces };
}

try {
  parentPort.postMessage(await cut(workerData));
} catch {
  parentPort.postMessage({ why: 'it is broken, or not a picture that can be opened' });
}
