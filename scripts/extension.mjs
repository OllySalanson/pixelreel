#!/usr/bin/env node
// The Pixel Reel button for Chrome and Brave (extension/, docs/extension.md): npm run extension
// Draws its icons and pictures from the site's own Reelie, copies in its letters, and packs it
// as .extension/pixel-reel-<version>.zip, ready to upload to the Chrome Web Store.
//   --site <address>  also makes a copy that asks another Pixel Reel service (one on this
//                     computer, say) in .extension/dev/, to load unpacked for trying it out
// Drawing needs @napi-rs/canvas (npm install).
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPRITES } from '../site/js/sprites.js';
import { createKit } from '../src/kit.js';
import { zip } from './zip.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const EXTENSION = join(ROOT, 'extension');
const OUT = join(ROOT, '.extension');
const NIGHT = '#0b1220', DUSK = '#24476b', GOLD = '#ffcc4d', CREAM = '#f8f7dd';

/** The letters the button's window uses, copied from the site's own: where each comes from, by where it goes. */
export const FONTS = { 'fonts/orange-kid.woff2': 'fonts/orange-kid.woff2', 'fonts/lexend.woff2': 'site/fonts/lexend.woff2' };

/** The licence that goes with the letters: Orange Kid's, then the site's (Lexend's is in it). */
export const fontLicence = () => `${readFileSync(join(ROOT, 'fonts', 'LICENSE.txt'), 'utf8').trimEnd()}\n\n${'='.repeat(72)}\n\n${readFileSync(join(ROOT, 'site', 'fonts', 'LICENSE.txt'), 'utf8')}`;

/** Every file under `dir`, by its path from there, in order. */
const filesUnder = (dir) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
  .map((e) => relative(dir, join(e.parentPath, e.name)).split('\\').join('/')).sort();

/** What goes in the packed button: everything in extension/ but its listing for the store. */
export const packedFiles = () => filesUnder(EXTENSION).filter((name) => !name.startsWith('store/'))
  .map((name) => ({ name, data: readFileSync(join(EXTENSION, name)) }));

async function draw() {
  const { createCanvas, GlobalFonts } = await import('@napi-rs/canvas');
  GlobalFonts.registerFromPath(join(ROOT, 'fonts', 'orange-kid.woff2'), 'Orange Kid');
  const { rows, colours } = SPRITES.reelie, wide = rows[0].length, tall = rows.length;
  const save = (name, data) => { mkdirSync(dirname(join(EXTENSION, name)), { recursive: true }); writeFileSync(join(EXTENSION, name), data); console.log(`  extension/${name}`); };
  /** Reelie drawn `scale` real pixels to one, on a clear w x h board, in the middle unless told where. */
  const reelie = (w, h, scale, { x = Math.round((w - wide * scale) / 2), y = Math.round((h - tall * scale) / 2), back = null } = {}) => {
    const canvas = createCanvas(w, h), g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    if (back) back(g, w, h);
    createKit(g).sprite(rows, x, y, scale, false, colours);
    return { canvas, g };
  };
  /** A board drawn larger, made smaller smoothly: for the icons too small for Reelie at one pixel to one. */
  const shrunk = (size, from, scale) => {
    const big = reelie(from, from, scale), canvas = createCanvas(size, size), g = canvas.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(big.canvas, 0, 0, size, size);
    return canvas;
  };
  const sky = (g, w, h) => {
    const fade = g.createLinearGradient(0, 0, 0, h);
    fade.addColorStop(0, NIGHT);
    fade.addColorStop(1, DUSK);
    g.fillStyle = fade;
    g.fillRect(0, 0, w, h);
  };

  console.log('Drawing the Pixel Reel button:');
  // The toolbar shows the 16 (or the 32 on a sharp screen); Reelie is 27 pixels wide, so the 16 is the 32 made smaller, and the 48 the 64
  save('icons/icon-16.png', shrunk(16, 32, 1).toBuffer('image/png'));
  save('icons/icon-32.png', reelie(32, 32, 1).canvas.toBuffer('image/png'));
  save('icons/icon-48.png', shrunk(48, 64, 2).toBuffer('image/png'));
  // the store's icon: 96 pixels of picture in a clear 128 square, as the Chrome Web Store asks
  save('icons/icon-128.png', reelie(128, 128, 3).canvas.toBuffer('image/png'));
  save('reelie.png', reelie(wide * 3, tall * 3, 3, { x: 0, y: 0 }).canvas.toBuffer('image/png'));
  // the store's small picture for the listing, 440 x 280: Reelie and the name, under the night sky
  const tile = reelie(440, 280, 6, { x: 40, y: Math.round((280 - tall * 6) / 2), back: sky });
  tile.g.fillStyle = GOLD;
  tile.g.font = '72px "Orange Kid"';
  tile.g.textBaseline = 'middle';
  tile.g.fillText('Pixel', 228, 112);
  tile.g.fillText('Reel', 228, 172);
  save('store/promo-small.png', tile.canvas.toBuffer('image/png'));
  const marquee = reelie(1400, 560, 12, { x: 180, y: Math.round((560 - tall * 12) / 2), back: sky });
  marquee.g.textBaseline = 'middle';
  marquee.g.fillStyle = GOLD;
  marquee.g.font = '150px "Orange Kid"';
  marquee.g.fillText('Pixel Reel', 620, 230);
  marquee.g.fillStyle = CREAM;
  marquee.g.font = '64px "Orange Kid"';
  marquee.g.fillText('A cartoon about any page', 624, 350);
  save('store/promo-marquee.png', marquee.canvas.toBuffer('image/png'));

  for (const [to, from] of Object.entries(FONTS)) { copyFileSync(join(ROOT, from), join(EXTENSION, to)); console.log(`  extension/${to}`); }
  save('fonts/LICENSE.txt', fontLicence());
}

async function main() {
  const args = process.argv.slice(2), at = args.indexOf('--site'), site = at >= 0 ? args[at + 1] : null;
  if (at >= 0 && !/^https?:\/\/[^/\s]+$/.test(site ?? '')) throw new Error('--site takes an address with no path, such as http://localhost:8787');
  await draw();
  const { version } = JSON.parse(readFileSync(join(EXTENSION, 'manifest.json'), 'utf8'));
  mkdirSync(OUT, { recursive: true });
  const packed = join(OUT, `pixel-reel-${version}.zip`), files = packedFiles();
  writeFileSync(packed, zip(files));
  console.log(`Packed ${relative(ROOT, packed)} (${files.length} files), to upload to the Chrome Web Store (docs/extension.md)`);
  if (site) {
    const dev = join(OUT, 'dev');
    rmSync(dev, { recursive: true, force: true });
    for (const { name, data } of files) {
      mkdirSync(dirname(join(dev, name)), { recursive: true });
      writeFileSync(join(dev, name), name === 'site.js' ? `export const SITE = ${JSON.stringify(site)};\n` : data);
    }
    console.log(`Made ${relative(ROOT, dev)}, asking ${site}: load it unpacked, and give the service its ID in PIXELREEL_EXTENSIONS`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main().catch((err) => { console.error(err.message); process.exitCode = 1; });
