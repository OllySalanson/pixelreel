// node scripts/reader/lines.mjs <which> <seconds> <folder>: pages of made-up lines, photographed, and each line found on them again cut out as the reader will be given it
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { photograph } from './photo.mjs';
import { greyOf, inkOf, linesIn, marksIn, ROWS, stripOf } from '../../site/js/whose.js';
import { lineOf, rng } from './words.mjs';
const { createCanvas, GlobalFonts } = createRequire(process.cwd() + '/package.json')('@napi-rs/canvas');
const [which, seconds, folder] = process.argv.slice(2), K = 2;
const GOOD = new Set(['Liberation Sans', 'Liberation Sans Narrow', 'Liberation Serif', 'Liberation Mono', 'Carlito', 'Caladea', 'DejaVu Sans', 'DejaVu Serif', 'Noto Sans', 'Noto Serif', 'Roboto', 'Roboto Condensed', 'Open Sans', 'Lato', 'FreeSans', 'FreeSerif', 'Nimbus Sans', 'Nimbus Sans Narrow', 'Nimbus Roman', 'P052', 'C059', 'URW Bookman', 'URW Gothic', 'Nimbus Mono PS', 'Inter', 'Cabin', 'Ubuntu', 'Ubuntu Sans']);
const FONTS = GlobalFonts.families.map(({ family }) => family).filter((one) => GOOD.has(one));
if (which === '1' && !Number(process.env.FROM)) console.log(FONTS.length, FONTS.join(', '));
mkdirSync(folder, { recursive: true });
let cells = [], said = [], files = 0; let pages = 0, found = 0, of = 0;
const keep = () => { writeFileSync(`${folder}/${which}-${process.env.FROM ?? 0}-${files}.bin`, Buffer.concat(cells.map((one) => Buffer.from(one)))); writeFileSync(`${folder}/${which}-${process.env.FROM ?? 0}-${files++}.json`, JSON.stringify({ rows: ROWS, lines: said })); cells = []; said = []; };
const end = Date.now() + Number(seconds) * 1000;
for (let seed = Number(which) * 1_000_000 + Number(process.env.FROM ?? 0); Date.now() < end; seed++) {
  const r = rng(seed), page = createCanvas(794 * K, 1123 * K), g = page.getContext('2d'), truth = [];
  g.fillStyle = r() < 0.8 ? '#fdfdfb' : ['#f3efe2', '#eaf2f8', '#fdf6e8', '#f0f0f0'][Math.floor(r() * 4)]; g.fillRect(0, 0, page.width, page.height); g.scale(K, K); g.textBaseline = 'top';
  for (const x of [38, 415]) for (let y = 36; y < 1070;) {
    // a few lines alike, as a block of a letter is
    const size = 10.5 + r() * (r() < 0.2 ? 12 : 5.5), font = FONTS[Math.floor(r() * FONTS.length)], bold = r() < 0.2, gap = 1.2 + r() * 0.35, colour = r() < 0.85 ? '#1a1a1a' : ['#22344f', '#444444', '#5a5a5a', '#7a1f1f'][Math.floor(r() * 4)];
    for (let n = 2 + Math.floor(r() * 5); n > 0 && y < 1070; n--) {
      g.font = `${bold ? 'bold ' : ''}${size}px "${font}"`; g.fillStyle = colour;
      let line = lineOf(r).replace(/\s+/g, ' ').trim();
      while (g.measureText(line).width > 345) line = line.slice(0, -1).trim();
      if (line.length > 1) { g.fillText(line, x, y); truth.push({ line, x, y, w: g.measureText(line).width, h: size }); }
      y += size * gap;
    }
    y += size * r() * 1.2;
  }
  const big = 0.62 + r() * 0.6, { photo, truth: placed } = photograph({ page, truth }, seed, { scan: r() < 0.15, width: Math.round(1500 * Math.min(1, big)), height: Math.round(2000 * Math.min(1, big)) });
  const { width, height } = photo, grey = greyOf(photo), { lines, turned } = linesIn(marksIn(inkOf(grey, width, height), width, height)), cos = Math.cos(turned), sin = Math.sin(turned);
  const put = ([x, y]) => [x * cos + y * sin, -x * sin + y * cos], where = placed.map(({ line, quad }) => { const at = quad.map(put); return { line, left: (at[0][0] + at[3][0]) / 2, right: (at[1][0] + at[2][0]) / 2, y: at.reduce((sum, one) => sum + one[1], 0) / 4, h: at[3][1] - at[0][1] }; });
  globalThis.gc?.();
  pages++; of += where.length; if (pages % 40 === 0) { keep(); if (which === '1') console.log(`${pages} pages in ${Math.round((Date.now() - end) / 1000 + Number(seconds))} s, ${found} of ${of} lines`); }
  for (const line of lines) {
    const mid = (line.top + line.bottom) / 2, its = where.find((one) => Math.abs(one.y - mid) < one.h * 0.4 && Math.abs(one.left - line.left) < one.h * 0.55 && Math.abs(one.right - line.right) < one.h * 0.6);
    if (!its) continue;
    const { width: across, cells: its_ } = stripOf(line, grey, width, height, turned);
    found++; cells.push(its_); said.push([across, its.line]);
  }
}
keep();
console.log(`${which}: ${pages} pages, ${found} of ${of} lines found whole`);
