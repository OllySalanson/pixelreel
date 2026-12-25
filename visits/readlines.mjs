// The hard letters' own photographs, the flat one of each, small enough to bring home, and where each word that is a secret stands on it.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { launch } from './lib.mjs';
import { photograph, PHOTOS } from './hard-letters.mjs';
const out = process.argv[2], at = `${process.env.RUNNER_TEMP}/hard`, browser = await launch(), truth = await photograph(browser, at); await browser.close(); mkdirSync(out, { recursive: true });
const kept = {}, seen = new Set();
for (const { letter, name } of PHOTOS) {
  if (seen.has(letter)) continue; seen.add(letter);
  const image = await loadImage(`${at}/${name}.jpg`), k = Math.min(1, 1600 / Math.max(image.width, image.height)), c = createCanvas(Math.round(image.width * k), Math.round(image.height * k)); c.getContext('2d').drawImage(image, 0, 0, c.width, c.height);
  writeFileSync(`${out}/${name}.jpg`, c.toBuffer('image/jpeg', 70)); kept[name] = { ...truth[name], k };
}
writeFileSync(`${out}/truth.json`, JSON.stringify(kept)); console.log([...seen].join(' '));
