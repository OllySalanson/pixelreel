import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { createCanvas, drawPage, FONTS, photograph } from '../scripts/reader/photo.mjs';
import { readerOf } from '../site/js/reader.js';
import { whoseLetter } from '../site/js/whose.js';
const b = readFileSync('site/art/reader.bin'), buf = () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ways = { now: readerOf(buf()) };
if (process.argv[2] && existsSync(process.argv[2]) && readFileSync(process.argv[2], 'utf8').length) ways.was = (await import(pathToFileURL(process.argv[2]))).readerOf(buf());
const photos = JSON.parse(readFileSync('test/fixtures/letters.json', 'utf8')).map((spec, i) => photograph(drawPage(spec, FONTS[spec.font][0]), i + 1).photo);
for (let turn = 0; turn < 2; turn++) for (const [name, read] of Object.entries(ways)) {
  let spent = 0, lines = 0; const all = performance.now(), sures = [];
  for (const photo of photos) await whoseLetter(photo, (strip) => { const t = performance.now(), got = read(strip); spent += performance.now() - t; lines++; if (got.text.length > 2) sures.push(got.sure); return got; });
  sures.sort((x, y) => x - y);
  console.log(name, `${Math.round((performance.now() - all) / photos.length)} ms a page, ${(spent / lines).toFixed(1)} ms a line, ${Math.round(lines / photos.length)} lines a page, sure ${[0.05, 0.25, 0.5].map((q) => sures[Math.floor(sures.length * q)].toFixed(1))}`);
}
// upside down: how sure is it of a guess?
for (const photo of photos.slice(0, 3)) {
  const c = createCanvas(photo.width, photo.height), g = c.getContext('2d'), image = g.createImageData(photo.width, photo.height); image.data.set(photo.data); g.putImageData(image, 0, 0);
  const d = createCanvas(photo.width, photo.height), h = d.getContext('2d'); h.translate(photo.width, photo.height); h.rotate(Math.PI); h.drawImage(c, 0, 0);
  const all = [], found = await whoseLetter(h.getImageData(0, 0, photo.width, photo.height), (strip) => { const got = ways.now(strip); if (got.text.length > 2) all.push(got.sure); return got; });
  console.log('upside down:', found ? `${found.address.length} lines, ${found.dear.length} after Dear` : 'nobody', 'sure of the first 20', all.slice(0, 20).map((one) => one.toFixed(1)).join(' '));
}
