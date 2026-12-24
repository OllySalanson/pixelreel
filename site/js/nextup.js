// What stands on the key to the next question, at the end of a reel somebody was sent (startNext, watch.js): what it is about, drawn small.
import { PALETTE } from '../../src/palette.js';
import { drawingOf } from '../../src/stage.js';

/** What `star` is, { is, rows?, colours? } as next.json has it, on a canvas of its own: one of its pixels to one of the drawing's, which the page's styles make bigger (--h). Null where nothing draws it. */
export function pictureFor(star) {
  const { rows, colours } = (star?.rows ? star : star?.is && drawingOf(star.is)) || {};
  if (!rows) return null;
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d'), all = { ...PALETTE, ...colours };
  canvas.width = Math.max(...rows.map((row) => row.length));
  canvas.height = rows.length;
  canvas.style.setProperty('--h', canvas.height);
  canvas.setAttribute('aria-hidden', 'true');
  rows.forEach((row, y) => [...row].forEach((letter, x) => { if (all[letter]) { g.fillStyle = all[letter]; g.fillRect(x, y, 1, 1); } }));
  return canvas;
}
