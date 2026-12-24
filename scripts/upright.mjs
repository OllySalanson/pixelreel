// A reel's video for a phone held upright: the picture as wide as the phone, its title over it and its words under it. The wide one
// (video.mjs) is a strip there, with black over and under it and its words 13 pixels high: of twelve made-up readers sent both, all
// twelve put it last (24 Dec 2026). What an app lays over the foot of a video has nothing under it.
import { H, W } from '../src/kit.js';
import { COLOURS, PICTURE_FONT } from '../site/js/ending.js';

const INK = '#141b2d', CREAM = '#f8f7dd', NIGHT = '#0b1220';
/** How much the words must stand out from what is behind them, and the title, which is bigger (as the web's own rules count it). */
const CLEAR = { words: 7, title: 4.5 };
/** How big the words may be, in 1280ths of the frame's width: as big as they go in, between the two. */
const WORDS = { most: 124, least: 48 }, TITLE = { most: 150, least: 64 };
/** The steps from a scene's own colour to that of the room over and under it: how many, and how deep each is, in 960ths of the width: three of the picture's own pixels. */
const STEPS = 3, STEP = 9;

/**
 * Where everything goes in it, the picture `scale` times its size: { width, height, top, picture, pad, foot, end }, `top` where the picture begins, `foot` where the words must
 * have ended, and `end` the frame as the end of a reel is laid out on (ending.js), the night taller and the band under it with it.
 */
export function uprightLayout(scale) {
  const width = W * scale, height = 2 * Math.round((width * 16) / 18), top = Math.round(height * 0.24), pad = Math.round(width / 16), night = Math.round(height * 0.62);
  return { width, height, top, picture: H * scale, pad, foot: Math.round(height * 0.88), end: { width, height, picture: night, band: height - night, pad } };
}

const partsOf = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
const hexOf = (parts) => `#${parts.map((part) => Math.round(part).toString(16).padStart(2, '0')).join('')}`;
export const mixed = (a, b, part) => { const to = partsOf(b); return hexOf(partsOf(a).map((one, i) => one + (to[i] - one) * part)); };
const light = (hex) => partsOf(hex).map((part) => part / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
/** How far apart two colours are, from 1 to 21. */
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

/** `colour` as something can be written on it, and what to write in: { on, words }. Moved no further to the dark, or the light, than it must be. */
export function writtenOn(colour, clear = CLEAR.words) {
  const dark = contrast(colour, CREAM) >= contrast(colour, INK), words = dark ? CREAM : INK;
  for (let part = 0; ; part += 0.05) {
    const on = mixed(colour, dark ? NIGHT : '#ffffff', Math.min(1, part));
    if (contrast(on, words) >= clear || part >= 1) return { on, words };
  }
}

/** The colour most of row `y` of what is drawn on `g` is. */
function mostOf(g, y, width) {
  const { data } = g.getImageData(0, y, width, 1), seen = new Map();
  for (let i = 0; i < data.length; i += 4) { const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2]; seen.set(key, (seen.get(key) ?? 0) + 1); }
  const [key] = [...seen].sort((a, b) => b[1] - a[1])[0];
  return `#${key.toString(16).padStart(6, '0')}`;
}

/** What goes over and under a scene drawn on `g`: its own sky, or wall, going on up, and its own ground going on down, each with the colour to write in. */
export function roomOf(g, { width, picture }) {
  const sky = mostOf(g, 0, width), ground = mostOf(g, picture - 1, width), over = writtenOn(sky, CLEAR.title), under = writtenOn(ground);
  return { sky, over: over.on, title: over.words === CREAM ? COLOURS.title : INK, ground, under: under.on, words: under.words };
}
/** The room between scene and scene, `part` of the way from `a` to `b`: the writing is the new scene's from the start, as its words are. */
export const between = (a, b, part) => (a && part < 1 ? { ...b, ...Object.fromEntries(['sky', 'over', 'under', 'ground'].map((where) => [where, mixed(a[where], b[where], part)])) } : b);

/** The largest size, `most` at most and `least` at least, at which `text` goes in `room` by `high`, and its lines there. */
function fits(g, wrap, text, font, { most, least }, k, room, high, lead) {
  for (let size = Math.round(most * k); ; size -= 2) {
    g.font = font(size);
    const lines = wrap(g, text, room);
    if (lines.length * size * lead <= high || size <= least * k) return { size, lines };
  }
}

/**
 * One frame of it on `g`: `drawn` is the canvas the scene is on, `wrap` what parts words into lines, `font(size)` the words' own letters and `room` what
 * is over and under the scene (roomOf). The first `shown` letters of the words are there; the lines are the whole of them's from the first, so typing never moves them.
 * Gives { words, bottom }: how big the words are, and where they end.
 */
export function drawUpright(g, drawn, layout, { scenes, index, shown, room, wrap, font }) {
  const { width, height, top, picture, pad, foot } = layout, k = width / 1280, across = width - 2 * pad;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = room.over;
  g.fillRect(0, 0, width, top);
  g.fillStyle = room.under;
  g.fillRect(0, top + picture, width, height - top - picture);
  // from the scene's own colour to the one that can be written on in a few flat steps, as its skies are, so that no line is seen where it ends
  for (let step = STEPS; step > 0; step--) {
    const deep = Math.round((STEP * step * width) / 960), part = step / (STEPS + 1);
    g.fillStyle = mixed(room.sky, room.over, part);
    g.fillRect(0, top - deep, width, deep);
    g.fillStyle = mixed(room.ground, room.under, part);
    g.fillRect(0, top + picture, width, deep);
  }
  g.drawImage(drawn, 0, 0, width, picture, 0, top, width, picture);
  // how far through it is, a bar for each scene
  const gap = Math.round(14 * k), bar = (across - (scenes.length - 1) * gap) / scenes.length;
  g.fillStyle = room.title;
  scenes.forEach((_, i) => {
    g.globalAlpha = i <= index ? 1 : 0.35;
    g.fillRect(Math.round(pad + i * (bar + gap)), Math.round(height * 0.09), Math.round(bar), Math.round(14 * k));
  });
  g.globalAlpha = 1;
  g.textBaseline = 'top';
  g.textAlign = 'left';
  // the title stands on the picture, and the words hang from it
  const title = fits(g, wrap, scenes[index].title, (size) => `${size}px ${PICTURE_FONT}`, TITLE, k, across, 160 * k, 1);
  title.lines.forEach((text, i) => g.fillText(text, pad, top - Math.round(34 * k) - (title.lines.length - i) * title.size));
  const from = top + picture + Math.round(64 * k), words = fits(g, wrap, scenes[index].caption, font, WORDS, k, across, foot - from, 1.3);
  g.fillStyle = room.words;
  let left = shown;
  words.lines.forEach((text, i) => {
    const part = text.slice(0, Math.max(0, left));
    left -= text.length + 1;
    if (part) g.fillText(part, pad, from + Math.round(i * words.size * 1.3));
  });
  return { words: words.size, bottom: from + words.lines.length * words.size * 1.3 };
}
