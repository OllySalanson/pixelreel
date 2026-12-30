#!/usr/bin/env node
// Makes a reel into an MP4: npm run video my-reel [-- --out tea.mp4 --upright --fps 20 --scale 4 --no-name]
// Every frame is drawn with the player's own kit on the player's own clock (the same scene
// lengths, pauses, transitions and typewriter captions), with the caption under the picture,
// and the recordings are laid on the reel's clock and brought up to phone loudness. For
// sending a reel where a web page will not go: WhatsApp, a slide deck, a video site. Its last two
// seconds, after the reel, say what made it and where (drawName), as a video sent on has no link.
// Needs ffmpeg and @napi-rs/canvas (npm install), and no browser.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { COLOURS, downOf, drawEnding, drawName, frameLayout, NAMED_BY, PICTURE_FONT } from '../site/js/ending.js';
import { sad } from '../site/js/gentle.js';
import { filmOf, paintWindUp, WINDUP_S } from '../site/js/windup.js';
import { createKit, H, W } from '../src/kit.js';
import { clipLookup } from '../src/reel.js';
import { clockTime, GAP_MS, locate, narrationMs, timeline, typedLength } from '../src/timing.js';
import { transitionMs } from '../src/transitions.js';
import { inOurLetters, lettered, noPictures } from './letters.mjs';
import { readReel } from './reel-file.mjs';
import { FILM_COLOURS, newFrame, putPixels } from './film-frame.mjs';
import { between, drawUpright, roomOf, sizeFor, typedOf, uprightLayout } from './upright.mjs';
import { findFfmpeg, reelDir } from './voices.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CAPTION_FONT = "Lexend, Verdana, 'DejaVu Sans', sans-serif";   // the site's own letters, and for a sign they lack another's
const captionFont = (size) => `bold ${size}px ${CAPTION_FONT}`;
/** Loudness the voice is brought to: about what phones and video sites expect. */
const LOUDNESS = 'I=-16:TP=-1.5:LRA=11';

/** How long a video's end, saying what made it, is held after the reel: long enough to read a dozen words without hurry. */
export const NAME_MS = 3500;
export { frameLayout, MADE_WITH } from '../site/js/ending.js';

/** The lines of `text` that fit `maxW` with the context's current font. A word longer than a line, as an address to write to, is broken where it must be: its end was off the side of the video (24 Dec 2026). */
export function wrapLines(g, text, maxW) {
  const lines = [];
  let line = '';
  for (let word of text.split(/\s+/).filter(Boolean)) {
    if (g.measureText(word).width > maxW) {
      if (line) lines.push(line);
      line = '';
      while (g.measureText(word).width > maxW) {
        let n = word.length - 1;
        while (n > 1 && g.measureText(word.slice(0, n)).width > maxW) n--;
        n = Math.max(n, 1);
        const part = word.slice(0, n).search(/[/.@_-][^/.@_-]*$/) + 1;   // an address is broken where it has a mark, if that is not near its start
        if (part > n / 2) n = part;
        lines.push(word.slice(0, n));
        word = word.slice(n);
      }
    }
    const longer = line ? `${line} ${word}` : word;
    if (line && g.measureText(longer).width > maxW) { lines.push(line); line = word; } else line = longer;
  }
  if (line) lines.push(line);
  return lines;
}

/** The caption band: the scene's number and title, a dot for each scene, and its caption (typed so far). */
export function drawCaption(g, layout, scenes, index, shown) {
  const { width, height, picture, band, pad } = layout, k = width / 1280;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = COLOURS.edge;
  g.fillRect(0, picture, width, Math.max(2, Math.round(6 * k)));
  g.fillStyle = COLOURS.band;
  g.fillRect(0, picture + Math.max(2, Math.round(6 * k)), width, band);
  g.textBaseline = 'top';
  g.textAlign = 'left';
  const dot = Math.round(22 * k), gap = Math.round(8 * k), titleY = picture + Math.round(24 * k);
  // a long title is smaller, and then on more lines, so that it is never under the dots, nor off the side
  const title = `${index + 1}. ${scenes[index].title}`, room = width - 2 * pad - scenes.length * (dot + gap);
  let titleSize = Math.round(64 * k), heading;
  for (; ; titleSize -= 2) {
    g.font = `${titleSize}px ${PICTURE_FONT}`;
    heading = wrapLines(g, title, room);
    if (heading.length === 1 || titleSize <= 44 * k) break;
  }
  g.fillStyle = COLOURS.title;
  heading.forEach((line, i) => g.fillText(line, pad, titleY + i * titleSize));
  scenes.forEach((_, i) => {
    const x = width - pad - (scenes.length - i) * (dot + gap) + gap;
    g.fillStyle = COLOURS.edge;
    g.fillRect(x, titleY + Math.round(14 * k), dot, dot);
    g.fillStyle = i === index ? COLOURS.title : COLOURS.dot;
    g.fillRect(x + Math.round(3 * k), titleY + Math.round(17 * k), dot - Math.round(6 * k), dot - Math.round(6 * k));
  });
  // the caption in full decides the size and the line breaks, so typing never reflows it
  const caption = scenes[index].caption, top = titleY + heading.length * titleSize + Math.round(16 * k);
  const { size, lines } = sizeFor(g, wrapLines, caption, captionFont, { most: Math.round(44 * k), least: 16 * k, room: width - 2 * pad, high: height - pad / 2 - top, lead: 1.4 });
  g.fillStyle = COLOURS.words;
  typedOf(lines, caption, shown).forEach((part, i) => {
    if (part) g.fillText(part, pad, top + Math.round(i * size * 1.4));
  });
}

/** Runs ffmpeg with `args`, failing with what it said. Returns its stderr. */
function ffmpegSync(ffmpeg, args) {
  const run = spawnSync(ffmpeg, ['-hide_banner', ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (run.status !== 0) throw new Error(`ffmpeg failed: ${run.stderr.trim().split('\n').slice(-3).join(' ')}`);
  return run.stderr;
}

/**
 * The soundtrack: each scene's clip from the moment its scene starts, as a WAV `totalMs` long,
 * brought to phone loudness in two passes so it is one steady gain. Null if nothing is recorded.
 */
function soundtrack(ffmpeg, clips, starts, totalMs, tmp) {
  const placed = clips.map((clip, i) => clip && { file: clip.url, at: starts[i] }).filter(Boolean);
  if (!placed.length) return null;
  const mix = join(tmp, 'mix.wav'), out = join(tmp, 'voice.wav');
  const inputs = placed.flatMap((p) => ['-i', p.file]);
  const delays = placed.map((p, i) => `[${i}:a]aresample=48000,aformat=channel_layouts=mono,adelay=${p.at}|${p.at}[a${i}]`).join(';');
  const mixed = `${placed.map((_, i) => `[a${i}]`).join('')}amix=inputs=${placed.length}:normalize=0:duration=longest,apad[m]`;
  ffmpegSync(ffmpeg, ['-loglevel', 'error', '-y', ...inputs, '-filter_complex', `${delays};${mixed}`, '-map', '[m]', '-t', String(totalMs / 1000), mix]);
  const said = ffmpegSync(ffmpeg, ['-i', mix, '-af', `loudnorm=${LOUDNESS}:print_format=json`, '-f', 'null', '-']);
  const m = JSON.parse(said.slice(said.lastIndexOf('{'), said.lastIndexOf('}') + 1));
  const level = `loudnorm=${LOUDNESS}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
  // the mono at the end: older ffmpeg (Debian's 5.1) leaves linear loudnorm's layout unset, and fails
  ffmpegSync(ffmpeg, ['-loglevel', 'error', '-y', '-i', mix, '-af', `${level},aresample=48000,aformat=channel_layouts=mono`, '-t', String(totalMs / 1000), out]);
  return out;
}

/**
 * Renders the reel in folder `dir` to the MP4 `out`. Returns { frames, seconds, silent }:
 * how many frames, how long in all, and which scenes (numbered from 1) had no recording.
 * `named` false leaves off the end that says what made it (drawName); `language` is the one that
 * end is in, where the reel does not name its own. `end` is an ending of its maker's own in its place (drawEnding), its logo
 * `end.png` in the folder: one with nothing in it leaves the video to end as the reel does.
 * `still` leaves Reelie out of the end that says what made it (drawName), as it is after any reel told quietly (toldAs, src/grave.js).
 * `wound`, for a reel that may be played with (isPlayful in service/next.mjs), has its story wound back on to its reel before our name.
 * `upright` makes it for a phone held upright (upright.mjs), at 3 times the picture's size.
 * `progress` is told how much of it is drawn (0 to 1) after every two seconds of the reel.
 */
export async function renderVideo(dir, out, { upright = false, fps = 20, scale = upright ? 3 : 4, named = true, still = false, language = null, end = null, wound = false, log = () => {}, progress = () => {} } = {}) {
  const theirs = end && { ...end, name: noPictures(end.name) || null };
  const canvasLib = await import('@napi-rs/canvas').catch(() => null);
  if (!canvasLib) throw new Error('npm run video needs @napi-rs/canvas: run npm install first.');
  const { GlobalFonts, loadImage } = canvasLib, createCanvas = lettered(canvasLib.createCanvas);
  GlobalFonts.registerFromPath(join(ROOT, 'fonts', 'orange-kid.woff2'), 'Orange Kid');
  GlobalFonts.registerFromPath(join(ROOT, 'site', 'fonts', 'lexend.woff2'), 'Lexend');
  const ffmpeg = findFfmpeg();

  const manifestFile = join(dir, 'audio', 'manifest.json');
  const manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')) : null;
  const reel = await readReel(dir, { manifest });
  log(`Drawing ${basename(dir)} at ${fps} frames a second...`);   // only once it can be drawn
  const clipFor = clipLookup(manifest, join(dir, 'audio') + '/');
  const clips = reel.scenes.map((s) => {
    const clip = clipFor(s);
    return clip && existsSync(clip.url) ? clip : null;
  });
  const durations = reel.scenes.map((s, i) => narrationMs(s, clips[i]));
  const line = timeline(durations, GAP_MS);
  for (const scene of reel.scenes) { scene.title = noPictures(scene.title); scene.caption = noPictures(scene.caption); }   // once timed: a cake in either was drawn as an empty box (letters.mjs)
  const ends = theirs ? Boolean(theirs.name || theirs.web || theirs.logo) : named;
  // before ours, the story is wound back on to its reel, as at the end of its page (site/js/windup.js), unless it is no moment to play
  const winds = wound && named && !theirs && !reel.told && !sad(reel.title) ? Math.round(WINDUP_S * 1000) : 0;
  const total = line.total + winds + (ends ? NAME_MS : 0);
  const silent = clips.map((c, i) => (c ? null : i + 1)).filter(Boolean);

  const images = {};
  for (const [name, src] of Object.entries(reel.images)) {
    images[name] = await loadImage(/^[a-z][a-z0-9+.-]*:/i.test(src) ? src : resolve(dir, src));
  }

  const logo = theirs?.logo ? await loadImage(join(dir, 'end.png')) : null;

  const layout = frameLayout(scale), tall = upright ? uprightLayout(scale) : null;
  // each scene on a canvas of its own size, and round it, on the frame's, its words, or the end
  const canvas = createCanvas(layout.width, layout.picture), g = canvas.getContext('2d'), px = createKit(g, images);
  const { width, height } = tall ?? layout, around = createCanvas(width, height), over = around.getContext('2d'), pen = createKit(over, images), ending = tall?.end ?? layout;
  const frame = newFrame(width, height);
  const paint = (i, t) => {
    try {
      reel.scenes[i].draw(t, px, reel.scenes[i]);
    } catch (err) {
      throw new Error(`scene ${i + 1} could not draw: ${err.message}`, { cause: err });
    }
  };

  /** Scene `i` as it stands when its line ends, held still, as its picture for a link is (service/card.mjs). */
  const held = (i) => { px.still = true; try { paint(i, Math.max(2, durations[i] / 1000 - 0.2)); } finally { px.still = false; } };
  const rooms = [];   // what is over and under each scene, upright (roomOf)

  const tmp = mkdtempSync(join(tmpdir(), 'pixelreel-video-'));
  try {
    const voice = soundtrack(ffmpeg, clips, line.starts, total, tmp);
    const frames = Math.ceil((total / 1000) * fps);
    const encoder = spawn(ffmpeg, [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-f', 'rawvideo', '-pix_fmt', 'yuv420p', '-s', `${width}x${height}`, '-r', String(fps), ...FILM_COLOURS, '-i', '-',
      ...(voice ? ['-i', voice, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '128k', '-ac', '2'] : []),
      // veryfast: half the work of slow and a slightly smaller file, for a difference nobody can see in flat pixel art. And half of that again: these pixels
      // move whole or not at all, so nothing is looked for between them, nor in the frame after, and their edges are not to be smoothed
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-bf', '0', '-x264-params', 'subme=0:me=dia:no-deblock=1',
      ...FILM_COLOURS, '-profile:v', 'high', '-movflags', '+faststart', '-shortest', out
    ], { stdio: ['pipe', 'ignore', 'pipe'] });
    let said = '';
    encoder.stderr.on('data', (d) => { said += d; });
    const finished = new Promise((ok, fail) => {
      encoder.on('error', fail);
      encoder.on('close', (code) => (code === 0 ? ok() : fail(new Error(`ffmpeg could not make the video: ${said.trim()}`))));
    });
    const write = (buf) => new Promise((ok, fail) => encoder.stdin.write(buf, (err) => (err ? fail(err) : ok())));

    let before = null;   // the scene as it was in the last frame
    let there = null;   // what is round the scene, or the end, as it was last drawn: it is drawn again only as it changes
    const top = tall?.top ?? 0, lay = (from, to) => putPixels(frame, over.getImageData(0, from, width, to - from).data, from);
    // its own title on the end of the film, as our name is under it
    const film = { n: reel.scenes.length, picture: filmOf(over, { reel, durations, blank: createCanvas, sharp: () => scale, images }), home: NAMED_BY, words: inOurLetters(reel.title), sizes: [24, 20, 18, 16, 14] };

    const drawEnd = () => { if (theirs) drawEnding(over, pen, ending, scale, theirs, logo); else drawName(over, pen, ending, scale, reel.language ?? language, { still: still || Boolean(reel.told) }); };
    let strip = null;   // the scene, or the moment between two, whose strip over the picture was last drawn

    for (let n = 0; n < frames; n++) {
      if (n % (fps * 10) === 0) log(`  ${Math.round((100 * n) / frames)}%`);
      if (n % (fps * 2) === 0) progress(n / frames);
      const at = (n * 1000) / fps;
      if (winds && at >= line.total && at < line.total + winds) {
        drawName(over, pen, ending, scale, reel.language ?? language, { reelie: false });
        over.setTransform(scale, 0, 0, scale, 0, downOf(ending, scale));
        over.save();
        over.beginPath();
        over.rect(0, 0, W, H);   // never over the name or the address under it
        over.clip();
        paintWindUp(pen, { t: (at - line.total) / 1000, ...film });
        over.restore();
        putPixels(frame, around.data());
        await write(frame.data);
        continue;
      }
      if (ends && at >= line.total) {
        if (there !== 'the end') {
          there = 'the end';
          drawEnd();
          putPixels(frame, around.data());
        }
        await write(frame.data);
        continue;
      }
      if (n === 0 && still) {
        // a chat shows the first frame to whoever looks at the phone, before anybody presses Play: of somebody's own trouble it says only who made it, as its link and its file's name do (25 Dec 2026)
        drawEnd();
        putPixels(frame, around.data());
        await write(frame.data);
        continue;
      }
      const { index, offset } = locate(line, at), scene = reel.scenes[index];
      const t = offset / 1000, kind = scene.transition, ms = transitionMs(kind), turning = index > 0 && ms && offset < ms;
      g.setTransform(scale, 0, 0, scale, 0, 0);
      g.imageSmoothingEnabled = false;
      if (tall && !rooms[index]) {   // what is over and under it, from the scene as it ends
        held(index);
        rooms[index] = roomOf(g, tall);
        g.setTransform(scale, 0, 0, scale, 0, 0);
      }
      g.clearRect(0, 0, W, H);
      if (n === 0) {
        held(0);   // the first frame is the picture a chat shows of it before it plays: the first scene as it ends, not the empty sky it begins with
      } else if (turning) {
        const oldT = (line.spans[index - 1] + offset) / 1000;
        px.transition(kind, offset / ms, () => paint(index - 1, oldT), () => paint(index, t));
      } else {
        paint(index, t);
      }
      const shown = n && scene.captions === 'typewriter' ? typedLength(scene.caption, offset, durations[index]) : scene.caption.length;
      const room = `${index}${tall && turning ? ` ${n}` : ''}`, words = `${room} ${shown}`;   // what is round a scene held upright goes from its colours to the next's as they change
      if (there !== words) {
        if (tall) drawUpright(over, tall, { scenes: reel.scenes, index, shown, room: turning ? between(rooms[index - 1], rooms[index], offset / ms) : rooms[index], wrap: wrapLines, font: captionFont }); else drawCaption(over, layout, reel.scenes, index, shown);
        if (top && strip !== room) lay(0, top);   // its title, over it, stays as the words are typed
        strip = room;
        lay(top + layout.picture, height);
        there = words;
      }
      const now = canvas.data();
      putPixels(frame, now, top, before);   // two frames in three are the one before, and of the rest most rows are
      before = now;
      await write(frame.data);   // the same bytes every time: the one before is in ffmpeg's hands by then
    }
    encoder.stdin.end();
    await finished;
    return { frames, seconds: total / 1000, silent };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { out: { type: 'string' }, fps: { type: 'string', default: '20' }, scale: { type: 'string' }, upright: { type: 'boolean', default: false }, 'no-name': { type: 'boolean', default: false } }
  });
  const dir = reelDir(positionals[0], 'video');
  const fps = Number(values.fps), scale = Number(values.scale ?? (values.upright ? 3 : 4));
  if (!(fps >= 1 && fps <= 60)) throw new Error('--fps must be a number from 1 to 60');
  if (!Number.isInteger(scale) || scale < 1 || scale > 8) throw new Error('--scale must be a whole number from 1 to 8 (4 makes 1280 x 1080, and 3 with --upright 960 x 1706)');
  const out = resolve(values.out ?? `${basename(dir)}.mp4`);
  const { frames, seconds, silent } = await renderVideo(dir, out, { fps, scale, upright: values.upright, named: !values['no-name'], log: console.log });
  console.log(`Wrote ${out}: ${frames} frames, ${clockTime(seconds * 1000)}.`);
  if (silent.length) console.log(`Scenes with no up-to-date recording are silent: ${silent.join(', ')}. Record them with: npm run voices ${basename(dir)}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => { console.error(err.problems ? `This reel has problems:\n- ${err.problems.join('\n- ')}` : err.message); process.exitCode = 1; });
}
