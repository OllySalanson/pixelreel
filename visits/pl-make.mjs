// node try.mjs <specs.json | mine | not> [seeds] [out prefix]: how much of the name is covered, and how much of anything else
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createCanvas, drawPage, FONTS, photograph } from './pl-draw.mjs';
import { MINE, NOT } from './pl-mine.mjs';
const { GlobalFonts } = createRequire(process.cwd() + '/package.json')('@napi-rs/canvas');
const W = '/none/'; for (const [f, n] of [['arial.ttf', 'Arial'], ['arialbd.ttf', 'Arial'], ['times.ttf', 'Times New Roman'], ['timesbd.ttf', 'Times New Roman'], ['calibri.ttf', 'Calibri'], ['calibrib.ttf', 'Calibri'], ['georgia.ttf', 'Georgia'], ['verdana.ttf', 'Verdana'], ['tahoma.ttf', 'Tahoma']]) if (existsSync(W + f)) GlobalFonts.registerFromPath(W + f, n);
const FACES = { sans: ['Liberation Sans', 'Carlito', 'DejaVu Sans', 'Noto Sans'].filter((one) => GlobalFonts.families.some(({ family }) => family === one)), serif: ['Liberation Serif', 'Gelasio', 'DejaVu Serif'].filter((one) => GlobalFonts.families.some(({ family }) => family === one)) }; console.log(FACES);
// node make.mjs <specs.json | mine | not> <folder> [seeds]: the photos, kept
import { mkdirSync } from 'node:fs';
const [what, folder, seeds = '2'] = process.argv.slice(2);
const specs = what === 'mine' ? MINE : what === 'not' ? NOT : JSON.parse(readFileSync(what, 'utf8').replace(/^[^[]*/, '').replace(/[^\]]*$/, ''));
mkdirSync(folder, { recursive: true });
for (const [s, spec] of specs.entries()) for (let seed = 1; seed <= Number(seeds); seed++) {
  const faces = FACES[spec.font ?? 'sans'] ?? FACES.sans, face = faces[(s + seed) % faces.length], scan = seed % 4 === 0;
  const { photo, truth } = photograph(drawPage(spec, face), s * 100 + seed, { scan });
  const c = createCanvas(photo.width, photo.height), g = c.getContext('2d'), im = g.createImageData(photo.width, photo.height); im.data.set(photo.data); g.putImageData(im, 0, 0);
  writeFileSync(`${folder}/${s}-${seed}.jpg`, c.toBuffer('image/jpeg', 82)); writeFileSync(`${folder}/${s}-${seed}.json`, JSON.stringify({ from: spec.from, face, scan, truth }));
}
