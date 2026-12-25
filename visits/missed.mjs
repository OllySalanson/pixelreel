// The hard photographs the pen misses, small enough to come home, and where every word of them is
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { launch } from './lib.mjs';
import { photograph, PHOTOS } from './hard-letters.mjs';
const out = process.argv[2], at = `${process.env.RUNNER_TEMP}/hard`, browser = await launch(), want = PHOTOS.filter(({ letter, way }) => letter !== 'school-no-address' && (['hand-shadow', 'leaning', 'folded'].includes(way) || (letter === 'address-at-the-foot' && way === 'flat') || (letter === 'american' && way === 'other-side')));
await photograph(browser, at, want); await browser.close(); mkdirSync(out, { recursive: true });
for (const { name } of want) { const image = await loadImage(readFileSync(`${at}/${name}.jpg`)), c = createCanvas(image.width, image.height); c.getContext('2d').drawImage(image, 0, 0); writeFileSync(`${out}/${name}.jpg`, c.toBuffer('image/jpeg', 72)); }
writeFileSync(`${out}/truth.json`, readFileSync(`${at}/truth.json`)); console.log(want.length, 'photos');
