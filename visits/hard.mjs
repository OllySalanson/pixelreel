// The black pen on sixteen hard letters, each photographed badly four ways: what of the name and address is under the black, and what is that should not be. Text only, and a sheet of the worst.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { launch } from './lib.mjs';
import { photograph, PHOTOS } from './hard-letters.mjs';
import { readerOf } from '../site/js/reader.js';
import { LOOKED_AT, whoseLetter } from '../site/js/whose.js';
const out = process.argv[2], at = `${process.env.RUNNER_TEMP}/hard`, browser = await launch(), truth = await photograph(browser, at); await browser.close();
const numbers = readFileSync('site/art/reader.bin'), read = readerOf(numbers.buffer.slice(numbers.byteOffset, numbers.byteOffset + numbers.length));
const inside = ([x, y], bar) => { const sides = bar.map(([ax, ay], i) => { const [bx, by] = bar[(i + 1) % 4]; return (bx - ax) * (y - ay) - (by - ay) * (x - ax); }); return sides.every((one) => one >= 0) || sides.every((one) => one <= 0); };
const share = ({ x, y, w, h }, bars) => { let on = 0; for (let i = 0; i < 8; i++) for (const j of [0.35, 0.5, 0.65]) if (bars.some((bar) => inside([x + w * (i + 0.5) / 8, y + h * j], bar))) on++; return on / 24; };
const sheet = []; const sum = { photos: 0, none: 0, secret: 0, hid: 0, plain: 0, wrong: 0 }, byWay = {}, byLetter = {};
for (const { letter, way, name } of PHOTOS) {
  const image = await loadImage(`${at}/${name}.jpg`), scale = Math.min(1, LOOKED_AT / Math.max(image.width, image.height)), c = createCanvas(Math.round(image.width * scale), Math.round(image.height * scale)), g = c.getContext('2d');
  g.drawImage(image, 0, 0, c.width, c.height);
  const from = performance.now(), whose = await whoseLetter(g.getImageData(0, 0, c.width, c.height), read), ms = Math.round(performance.now() - from);
  const bars = (whose ? [...whose.address, ...whose.dear, ...(whose.numbers ?? [])] : []).map((bar) => bar.map(([x, y]) => [x / scale, y / scale]));
  const { secret, plain } = truth[name], seen = ({ x, y, w, h }) => x + w > 0 && y + h > 0 && x < truth[name].width && y < truth[name].height;
  const shown = secret.filter(seen).filter((one) => share(one, bars) < 0.7), hid = secret.filter(seen).length - shown.length, wrong = plain.filter(seen).filter((one) => share(one, bars) > 0.3);
  sum.photos++; if (!bars.length) sum.none++; sum.secret += secret.filter(seen).length; sum.hid += hid; sum.plain += plain.filter(seen).length; sum.wrong += wrong.length;
  const w = byWay[way] ??= { photos: 0, some: 0, hid: 0, of: 0, wrong: 0 }; w.photos++; if (bars.length) w.some++; w.hid += hid; w.of += secret.filter(seen).length; w.wrong += wrong.length;
  console.log(`${name.padEnd(42)} ${String(ms).padStart(5)} ms  hid ${hid} of ${secret.filter(seen).length}  still seen: ${shown.map((one) => one.words).join(' ').slice(0, 150)}${wrong.length ? `  WRONGLY OVER: ${wrong.map((one) => one.words).join(' ').slice(0, 120)}` : ''}`);
  const d = createCanvas(300, Math.round(300 * image.height / image.width)), k = d.getContext('2d'), s = 300 / image.width; k.drawImage(image, 0, 0, d.width, d.height); k.fillStyle = '#111';
  for (const bar of bars) { k.beginPath(); bar.forEach(([x, y], i) => (i ? k.lineTo(x * s, y * s) : k.moveTo(x * s, y * s))); k.closePath(); k.fill(); }
  sheet.push([name, d]);
}
console.log(JSON.stringify(sum)); console.table(byWay);
const cols = 8, cell = [306, 410], big = createCanvas(cols * cell[0], Math.ceil(sheet.length / cols) * cell[1]), b = big.getContext('2d'); b.fillStyle = '#ddd'; b.fillRect(0, 0, big.width, big.height); b.fillStyle = '#000'; b.font = '15px sans-serif';
sheet.forEach(([name, d], i) => { const x = (i % cols) * cell[0], y = Math.floor(i / cols) * cell[1]; b.drawImage(d, x, y); b.fillText(name, x + 4, y + cell[1] - 6); });
mkdirSync(out, { recursive: true }); writeFileSync(`${out}/hard.jpg`, big.toBuffer('image/jpeg', 72));
