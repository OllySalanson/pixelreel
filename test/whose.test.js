// Whose letter it is, found on a photo of it (site/js/whose.js): the lines its name and address stand on, and the name after "Dear", for the black pen to go over by itself.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { whoseLetter } from '../site/js/whose.js';

GlobalFonts.registerFromPath(fileURLToPath(new URL('../site/fonts/lexend.woff2', import.meta.url)), 'Letter');

/** A photo of a page `turned` a little on a dark table: each of `parts` is { at: [x, y], lines, size, right }, in a page 794 by 1123. Gives { photo, where(x, y) }, where a point of the page is in the photo. */
function photographed(parts, turned = 0.03, dim = 1) {
  const width = 1500, height = 2000, k = 1.6, sheet = createCanvas(width, height), g = sheet.getContext('2d');
  g.fillStyle = '#5a4632'; g.fillRect(0, 0, width, height);
  g.translate(width / 2, height / 2); g.rotate(turned); g.scale(k, k); g.translate(-397, -561.5);
  g.fillStyle = '#fcfcfa'; g.fillRect(0, 0, 794, 1123); g.fillStyle = '#1c1c1c'; g.textBaseline = 'top';
  for (const { at: [x, y], lines, size = 14, right = false } of parts) { g.font = `${size}px Letter`; g.textAlign = right ? 'right' : 'left'; lines.forEach((line, i) => g.fillText(line, x, y + i * size * 1.35)); }
  const photo = g.getImageData(0, 0, width, height);
  if (dim !== 1) for (let i = 0; i < photo.data.length; i++) if (i % 4 < 3) photo.data[i] *= dim * (0.8 + (0.4 * ((i / 4) % width)) / width);   // a lamp to one side of it
  return { photo, where: (x, y) => { const u = (x - 397) * k, v = (y - 561.5) * k; return [width / 2 + u * Math.cos(turned) - v * Math.sin(turned), height / 2 + u * Math.sin(turned) + v * Math.cos(turned)]; } };
}
const inside = ([x, y], bar) => bar.every(([ax, ay], i) => { const [bx, by] = bar[(i + 1) % 4]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0; });
const SAID = ['We have looked at your account and found that a payment is still owed to us for', 'last quarter. If you have paid this since we wrote, please take no notice of this', 'letter and accept our thanks. You can pay online, by phone or at any Post Office,', 'and we will need your account number, which is at the top of this page.'];
const body = (y) => ({ at: [70, y], lines: SAID });
const LETTER = [
  { at: [724, 60], lines: ['Harrowdene Council', 'Civic Offices', 'Market Street', 'Harrowdene', 'HD1 4QT'], size: 12, right: true },
  { at: [70, 190], lines: ['Mrs Dilys Pemberton', '14 Larkspur Close', 'Harrowdene', 'HD3 9LP'] },
  { at: [470, 200], lines: ['Date: 3 December 2026', 'Amount due: £214.60'] },
  { at: [70, 330], lines: ['Dear Mrs Pemberton,'] },
  { at: [70, 365], lines: ['Council tax reminder'], size: 20 }, body(410), body(510), body(610), body(710)
];

describe('whose letter it is', () => {
  it('finds the name and address, and the name after Dear, on a photo a little turned and in poor light, and covers nothing else', () => {
    for (const [turned, dim] of [[0, 1], [0.04, 1], [-0.05, 0.7]]) {
      const { photo, where } = photographed(LETTER, turned, dim), found = whoseLetter(photo), bars = [...found.address, ...found.dear], covered = (x, y) => bars.some((bar) => inside(where(x, y), bar));
      assert.equal(found.address.length, 4, `turned ${turned}`);
      assert.equal(found.dear.length, 1);
      for (const [x, y] of [[74, 197], [190, 197], [74, 216], [160, 216], [100, 235], [74, 254], [115, 254], [130, 337], [200, 337]]) assert.ok(covered(x, y), `${x}, ${y} is the name or the address (turned ${turned})`);
      for (const [x, y] of [[640, 65], [700, 125], [500, 207], [560, 226], [85, 337], [100, 375], [100, 417], [400, 520]]) assert.ok(!covered(x, y), `${x}, ${y} is neither (turned ${turned})`);
    }
  });

  it('is of nobody on a page that is no letter to somebody: a recipe, or a photo with no print on it', () => {
    assert.equal(whoseLetter(photographed([{ at: [70, 60], lines: ['Lentil soup'], size: 34 }, { at: [70, 130], lines: ['200g red lentils', '1 onion', '2 carrots', '1 litre stock'] }, { at: [70, 260], lines: ['Method'], size: 18 }, body(300), body(400), body(500)]).photo), null);
    assert.equal(whoseLetter(photographed([]).photo), null);
    const cat = createCanvas(600, 400), g = cat.getContext('2d');
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgb(${(i * 37) % 255}, ${(i * 91) % 255}, ${(i * 13) % 255})`; g.fillRect((i * 53) % 600, (i * 29) % 400, 40, 30); }
    assert.equal(whoseLetter(g.getImageData(0, 0, 600, 400)), null);
  });

  it('reads nothing and sends nothing: it knows the shapes of a letter, on the device', () => {
    assert.doesNotMatch(readFileSync(new URL('../site/js/whose.js', import.meta.url), 'utf8'), /import |fetch\(|XMLHttpRequest/);
  });
});
