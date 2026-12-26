// The pictures of the film on the home page's first screen (npm run first-film, after a change to FIRST_FILM in service/first.mjs or to its reel): the top of the
// letter; how that turns into the film, and the film's first seconds, moving, so that somebody on a slow phone sees it before any script has come
// (site/js/first.js goes on from its end); and one picture of it held still, for whoever asked for that. It needs ffmpeg.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FIRST_FILM } from '../service/first.mjs';
import { SIZE } from '../site/js/letter.js';
import { showOf } from '../site/js/reels.js';
import { BAKED_MS, filmAt, paintRoll } from '../site/js/roll.js';
import { createKit, H, W } from '../src/kit.js';

export const FPS = 12.5;
const WIDE = 640, HIGH = (WIDE * H) / W, at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url)), read = (path) => readFileSync(at(path), 'utf8');

/** What is drawn `t` ms in, on a canvas of `canvas`'s (@napi-rs/canvas): draw(t) gives the picture, and `frames` is how many there are. */
export async function firstFrames({ reel } = FIRST_FILM) {
  const { createCanvas, GlobalFonts } = await import('@napi-rs/canvas');
  GlobalFonts.registerFromPath(at('fonts/orange-kid.woff2'), 'Orange Kid');
  const show = showOf(reel, read(`reels/${reel}/reel.json`), JSON.parse(read(`reels/${reel}/audio/manifest.json`)), ''), [scene] = show.reel.scenes, long = show.line.spans[0];
  const canvas = createCanvas(WIDE, HIGH), g = canvas.getContext('2d'), px = createKit(g), small = createCanvas(SIZE, 33);
  const clear = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, WIDE, HIGH); g.setTransform(WIDE / W, 0, 0, HIGH / H, 0, 0); g.imageSmoothingEnabled = false; };
  return {
    frames: Math.round((BAKED_MS / 1000) * FPS),
    draw: (t) => { clear(); px.still = false; paintRoll(g, t, () => scene.draw(Math.min(filmAt(t), long - 1) / 1000, px, scene), small); return canvas; },
    still: () => { clear(); px.still = true; scene.draw((long - 1) / 1000, px, scene); return canvas; }
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { createCanvas, loadImage } = await import('@napi-rs/canvas'), { frames, draw, still } = await firstFrames(), folder = mkdtempSync(join(tmpdir(), 'first-film-'));
  const webp = (from, to, ...how) => {
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...from, '-compression_level', '6', ...how, at(`site/art/${to}`)]);
    console.log(`site/art/${to}: ${(readFileSync(at(`site/art/${to}`)).length / 1024).toFixed(1)} KB`);
  };
  try {
    const letter = await loadImage(at(FIRST_FILM.letter)), top = createCanvas(704, 396);
    top.getContext('2d').drawImage(letter, 0, 0, 704, 704 * (letter.height / letter.width));
    writeFileSync(join(folder, 'letter.png'), top.toBuffer('image/png'));
    writeFileSync(join(folder, 'still.png'), still().toBuffer('image/png'));
    for (let i = 0; i < frames; i++) writeFileSync(join(folder, `${String(i).padStart(4, '0')}.png`), draw((i / FPS) * 1000).toBuffer('image/png'));
    // print is few colours: in its own eight it is sharper than squeezed as a photo, and a third lighter, which the box's own scripts wait behind on a slow line
    webp(['-i', join(folder, 'letter.png')], 'first-letter.webp', '-vf', 'split[a][b];[a]palettegen=max_colors=8:reserve_transparent=0:stats_mode=full[p];[b][p]paletteuse=dither=none', '-c:v', 'libwebp', '-lossless', '1', '-pix_fmt', 'bgra');
    webp(['-i', join(folder, 'still.png')], 'first-still.webp', '-c:v', 'libwebp', '-lossless', '1');
    webp(['-framerate', String(FPS), '-i', join(folder, '%04d.png')], 'first-film.webp', '-c:v', 'libwebp_anim', '-pix_fmt', 'bgra', '-lossless', '1', '-loop', '1');
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
