// node rd-read.mjs <reader.bin> <folder of photos>...: checks the reader's sums here against its maker's, then reads every line of the top half of each photo
import { readFileSync, readdirSync } from 'node:fs'; import { createRequire } from 'node:module';
import { readerOf } from './rd-reader.mjs'; import { greyOf, inkOf, linesIn, marksIn, stripOf } from './rd-whose.mjs';
const { createCanvas, loadImage } = createRequire(process.cwd() + '/package.json')('@napi-rs/canvas');
const [bin, ...folders] = process.argv.slice(2), b = readFileSync(bin), read = readerOf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
for (const { text, width, cells, got } of JSON.parse(readFileSync(`${bin}.check.json`))) console.log('same as its maker', JSON.stringify([text, got, read({ width, cells }).text]));
let ms = 0, n = 0;
for (const folder of folders) for (const file of readdirSync(folder).filter((one) => one.endsWith('.jpg')).sort()) {
  const image = await loadImage(`${folder}/${file}`), g = createCanvas(image.width, image.height).getContext('2d'); g.drawImage(image, 0, 0);
  const { width, height } = image, grey = greyOf(g.getImageData(0, 0, width, height)), { lines, turned } = linesIn(marksIn(inkOf(grey, width, height), width, height)), foot = Math.max(...lines.map((one) => one.bottom));
  const said = lines.filter((one) => one.bottom < foot * 0.6 && one.right - one.left < one.em * 26).map((one) => { const at = performance.now(), { text } = read(stripOf(one, grey, width, height, turned)); ms += performance.now() - at; n++; return text; });
  console.log(`${folder.split('/').at(-1)}/${file}: ${said.join(' | ')}`);
}
console.log(`${n} lines, ${(ms / Math.max(1, n)).toFixed(1)} ms each`);
