// A photo of a letter for the tests, drawn here: nobody's real one.
import { fileURLToPath } from 'node:url';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';

GlobalFonts.registerFromPath(fileURLToPath(new URL('../site/fonts/lexend.woff2', import.meta.url)), 'Letter');

/** A photo of a page `turned` a little on a dark table, or lying on its side or upside down on it: each of `parts` is { at: [x, y], lines, size, right }, in a page 794 by 1123. Gives { photo, where(x, y) }, where a point of the page is in the photo. */
export function photographed(parts, turned = 0.03, dim = 1, { slant = 0, shadow = null, crease = null } = {}) {
  const [width, height] = Math.abs(Math.sin(turned)) > 0.7 ? [2000, 1500] : [1500, 2000], k = 1.6, sheet = createCanvas(width, height), g = sheet.getContext('2d');
  g.fillStyle = '#5a4632'; g.fillRect(0, 0, width, height);
  g.translate(width / 2, height / 2); g.rotate(turned); g.scale(k, k); g.transform(1, 0, -slant, 1, 0, 0); g.translate(-397, -561.5);
  g.fillStyle = '#fcfcfa'; g.fillRect(0, 0, 794, 1123); g.fillStyle = '#1c1c1c'; g.textBaseline = 'top';
  for (const { at: [x, y], lines, size = 14, right = false } of parts) { g.font = `${size}px Letter`; g.textAlign = right ? 'right' : 'left'; lines.forEach((line, i) => g.fillText(line, x, y + i * size * 1.35)); }
  if (crease !== null) { const fold = g.createLinearGradient(0, crease - 5, 0, crease + 5); fold.addColorStop(0, '#0000'); fold.addColorStop(0.5, '#0006'); fold.addColorStop(1, '#0000'); g.fillStyle = fold; g.fillRect(0, crease - 5, 794, 10); }
  if (shadow) { const [x, y] = shadow, hand = g.createRadialGradient(x, y, 90, x, y, 260); hand.addColorStop(0, '#0009'); hand.addColorStop(1, '#0000'); g.fillStyle = hand; g.fillRect(x - 260, y - 260, 520, 520); }
  const photo = g.getImageData(0, 0, width, height);
  if (dim !== 1) for (let i = 0; i < photo.data.length; i++) if (i % 4 < 3) photo.data[i] *= dim * (0.8 + (0.4 * ((i / 4) % width)) / width);   // a lamp to one side of it
  return { photo, where: (x, y) => { const v = (y - 561.5) * k, u = (x - 397) * k - slant * v; return [width / 2 + u * Math.cos(turned) - v * Math.sin(turned), height / 2 + u * Math.sin(turned) + v * Math.cos(turned)]; } };
}
const SAID = ['We have looked at your account and found that a payment is still owed to us for', 'last quarter. If you have paid this since we wrote, please take no notice of this', 'letter and accept our thanks. You can pay online, by phone or at any Post Office,', 'and we will need your account number, which is at the top of this page.'];
export const body = (y) => ({ at: [70, y], lines: SAID });
export const LETTER = [
  { at: [724, 60], lines: ['Harrowdene Council', 'Civic Offices', 'Market Street', 'Harrowdene', 'HD1 4QT'], size: 12, right: true },
  { at: [70, 190], lines: ['Mrs Dilys Pemberton', '14 Larkspur Close', 'Harrowdene', 'HD3 9LP'] },
  { at: [470, 200], lines: ['Date: 3 December 2026', 'Amount due: £214.60'] },
  { at: [70, 330], lines: ['Dear Mrs Pemberton,'] },
  { at: [70, 365], lines: ['Council tax reminder'], size: 20 }, body(410), body(510), body(610), body(710)
];
