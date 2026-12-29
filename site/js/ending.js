// The end of a reel's video: "Made with Pixel Reel" and the address, or, for a member whose plan gives them an ending of their
// own (service/ending.mjs), their logo, their name and their web address in its place. Drawn here for both the video
// (scripts/video.mjs, in Node) and the account panel, where whoever gives it sees it as it will be (ownend.js), so that the two
// can never differ. No page is touched.
import { SPRITES } from './sprites.js';
import { H, rand, W } from '../../src/kit.js';

export const PICTURE_FONT = "'Orange Kid'";
export const COLOURS = { band: '#13203a', edge: '#ebeac5', title: '#ffcc4d', words: '#f8f7dd', dot: '#33506e', night: '#0b1220', star: '#fdf6e3', faint: '#7f93b8' };

/** The words over "Pixel Reel" there, in each language a reel can be in. Nobody who speaks the others has read them over. */
export const MADE_WITH = {
  english: 'Made with', french: 'Fait avec', german: 'Erstellt mit', spanish: 'Hecho con',
  italian: 'Creato con', portuguese: 'Feito com', dutch: 'Gemaakt met'
};

/**
 * What the band under them says over and under the address, in each language: why anybody would go there, and that it costs nothing to. With the
 * address alone, none of ten made-up friends who were sent a film knew that it was free, or that they could ask for one of their own, and four took
 * ".pro" for something to pay for; with a line like each of these, nine did (23 Dec 2026). Nobody who speaks the others has read them over.
 */
export const ASK_YOURS = {
  english: ['What do you want explained?', 'Free to try. No sign-up to start.'],
  french: ['Que voulez-vous comprendre ?', 'Essai gratuit, sans inscription.'],
  german: ['Was möchten Sie verstehen?', 'Kostenlos testen, ohne Anmeldung.'],
  spanish: ['¿Qué quiere entender?', 'Prueba gratis, sin registrarse.'],
  italian: ['Che cosa vuole capire?', 'Prova gratis, senza registrarsi.'],
  portuguese: ['O que quer compreender?', 'Experimente grátis, sem registo.'],
  dutch: ['Wat wilt u begrijpen?', 'Gratis proberen, zonder account.']
};

/** The most of each part of an ending of somebody's own: letters of a name and an address, and a logo's pixels, about as many as the video shows of it. */
export const ENDING_MOST = { name: 40, web: 60, width: 640, height: 320 };

/** What the account panel and the service say of an ending that will not do. */
export const ENDING_SAYS = {
  longName: `That name is too long. ${ENDING_MOST.name} letters at most.`,
  oddName: 'Use plain letters, numbers and marks in the name.',
  longWeb: `That web address is too long. ${ENDING_MOST.web} letters at most.`,
  web: 'Write the web address like yourshop.com.',
  logo: 'That logo could not be read. Try a PNG or a JPEG.',
  unfit: 'We cannot show that picture, as children watch reels too. Choose another.',
  unseen: 'We could not check that logo just now, so nothing is saved yet. Try again in a minute.',
  today: 'That is the most logos you can try in a day, so nothing is saved yet. Try this one tomorrow.',
  plan: 'Your plan does not have this.'
};

/** Thrown for what will not do, with words for whoever gave it. */
export class EndingError extends Error {}

/** The letters the site's pixel font draws, with their accents, and the marks a name may have. */
const LETTERS = /^[ -~£€©®™·‘’“”…À-ćĊ-ěĞ-ģĦ-ĳĶ-ķĹ-ňŊ-śŞ-ž]+$/;

/** A name as it is kept: one line, tidied; null for none. Throws an EndingError. */
export function nameOf(given) {
  const name = String(given ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!name) return null;
  if (name.length > ENDING_MOST.name) throw new EndingError(ENDING_SAYS.longName);
  if (!LETTERS.test(name)) throw new EndingError(ENDING_SAYS.oddName);
  return name;
}

/**
 * What an app or a page's own Share puts after an address, to count who came by it, and the page opens without: everything where the
 * address before it is somebody's page whole, and these names anywhere else. What is left is part of the address, as the number in
 * facebook.com/profile.php?id=1 is. Eventbrite's `aff` is taken off its own addresses alone (EVENT): on another shop's it can be who gets paid.
 */
const WHOLE = /^(?:[a-z0-9-]+\.)*(?:(?:instagram|tiktok|threads|twitter|x|etsy|linkedin|depop)\.[a-z.]+\/|linktr\.ee\/|gofundme\.com\/f\/|ebay\.[a-z.]+\/(?:str|usr|itm)\/)/i, COUNTS = /^(?:utm_\w+|fbclid|gclid|igshid?|mibextid|eav|paipv|srsltid|g_st|si|ref|hl)(?:=|$)/i;
const EVENT = /^(?:[a-z0-9-]+\.)*eventbrite\.[a-z.]+\//i, EVENT_COUNTS = /^(?:aff|keep_tld)(?:=|$)/i;

/**
 * A web address as it is shown, without its https://, the slash or the full stop at its end, what a Share added (WHOLE, COUNTS) and the place on the
 * page it was copied at; null for none. Throws an EndingError.
 */
export function webOf(given) {
  const [before, ...after] = String(given ?? '').trim().replace(/^https?:\/\//i, '').replace(/#[\w-]*$/, '').replace(/[.,]+$/, '').split('?');
  const asked = WHOLE.test(before) ? [] : after.join('?').split('&').filter((one) => one && !COUNTS.test(one) && !(EVENT.test(before) && EVENT_COUNTS.test(one)));
  const web = asked.length ? `${before}?${asked.join('&')}` : before.replace(/\/$/, '');
  if (!web) return null;
  if (web.length > ENDING_MOST.web) throw new EndingError(ENDING_SAYS.longWeb);
  if (!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?:\/[a-z0-9._~/@-]*)?(?:\?[a-z0-9._~/@=&%+-]+)?$/i.test(web)) throw new EndingError(ENDING_SAYS.web);
  return web;
}

/** Whether a logo's pixels (`data`, as a canvas gives them) are mostly white with nothing behind them, so made for the dark; null if there is nothing to see. */
export function lightOf(data) {
  let seen = 0, bright = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    seen++;
    if (0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2] > 200) bright++;
  }
  return seen ? seen < (0.9 * data.length) / 4 && bright > 0.6 * seen : null;
}

/** Where everything goes in a video's frame `scale` times the picture's size: the picture on top, the caption under it. */
export function frameLayout(scale) {
  const width = W * scale, picture = H * scale, band = Math.round(picture / 2);
  return { width, height: picture + band, picture, band, pad: Math.round(width / 32) };
}

/** The biggest size, `most` at most, at which `text` is no wider than `room` in `font`. */
function fitted(g, text, font, most, room) {
  g.font = `${most}px ${font}`;
  return Math.min(most, Math.floor((most * room) / Math.max(1, g.measureText(text).width)));
}

/** One line across the middle, as big as it goes. */
function line(g, text, { x, y, most, room, colour }) {
  g.font = `${fitted(g, text, PICTURE_FONT, most, room)}px ${PICTURE_FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = colour;
  g.fillText(text, x, y);
}

/**
 * The night the end is drawn on: the picture's, with the caption's empty band under it, or `whole`, with nothing to say there,
 * the frame's from top to foot. No star is among the words, where it looks like dirt: `clear(x, y)` says where they are, in the
 * picture's own pixels.
 */
function night(g, px, { width, height, picture, band }, scale, clear, whole = false) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = COLOURS.night;
  g.fillRect(0, 0, width, height);
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.imageSmoothingEnabled = false;
  const down = (whole ? height : picture) / scale, many = Math.round((60 * down) / H);
  for (let i = 0; i < many; i++) {
    const x = Math.floor(rand(i * 1.37 + 3) * W), y = Math.floor(rand(i * 2.71 + 8) * down);
    if (!clear(x, y)) px.rect(i % 4 ? COLOURS.star : COLOURS.faint, x, y, 1, 1);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (whole) return;
  const edge = edgeOf(width);
  g.fillStyle = COLOURS.edge;
  g.fillRect(0, picture, width, edge);
  g.fillStyle = COLOURS.band;
  g.fillRect(0, picture + edge, width, band);
}

/** How far down the end is drawn, so that it is in the middle of a picture's place that is taller than a picture, as on a phone held upright (scripts/upright.mjs). */
export const downOf = ({ picture }, scale) => Math.round((picture - H * scale) / 2);

/** The line between the picture and the band under it, and the middle of that band, down from the top. */
const edgeOf = (width) => Math.max(2, Math.round((6 * width) / 1280));
const bandMiddle = ({ width, picture, band }) => picture + edgeOf(width) + (band - edgeOf(width)) / 2;

/** Where Reelie is on it, in the picture's own pixels: his left side and his feet. The reel is wound up there first (windup.js). */
export const NAMED_BY = { x: (W - SPRITES.reelie.rows[0].length * 2) / 2, foot: 14 + SPRITES.reelie.rows.length * 2 };

/**
 * The video's end: Reelie and "Made with Pixel Reel" where the picture was, and where the caption was the address, with what to
 * go there for over it and that it is free under it (ASK_YOURS). It stands still, so it adds next to nothing to the file. `still`
 * leaves out Reelie, who smiles, and those two lines, and has the address alone, as big as it goes: for a reel about somebody's own trouble (docs/service.md). `reelie` false leaves only him out, as while he is drawn with the film
 * wound on to him (scripts/video.mjs).
 */
export function drawName(g, px, layout, scale, language, { still = false, reelie = !still } = {}) {
  night(g, px, layout, scale, (x) => x >= 52 && x <= 268);
  g.setTransform(scale, 0, 0, scale, 0, downOf(layout, scale));
  const { rows, colours } = SPRITES.reelie, size = 2;
  if (reelie) px.sprite(rows, NAMED_BY.x, NAMED_BY.foot - rows.length * size, size, false, colours);
  const down = still ? 30 : 0;   // in the middle, where nobody stands over them
  px.text(MADE_WITH[language] ?? MADE_WITH.english, W / 2, 78 - down, 32, COLOURS.star, 'center');
  px.text('Pixel Reel', W / 2, 106 - down, 64, COLOURS.title, 'center');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  /** `text` on a line of its own, `size` high on a film 1280 wide and smaller where its words are too long for it, `down` from the middle of the band. */
  const line = (text, size, down, colour) => {
    const by = layout.width / 1280, most = layout.width * 0.92;
    g.font = `${Math.round(size * by)}px ${PICTURE_FONT}`;
    const wide = g.measureText(text).width;
    if (wide > most) g.font = `${Math.floor((size * by * most) / wide)}px ${PICTURE_FONT}`;
    g.fillStyle = colour;
    g.fillText(text, layout.width / 2, bandMiddle(layout) + down * by);
  };
  if (still) { line('pixelreel.pro', 264, 0, COLOURS.words); return; }
  const [ask, free] = ASK_YOURS[language] ?? ASK_YOURS.english;
  if (layout.band < layout.width / 2) {
    line(ask, 104, -118, COLOURS.title);
    line('pixelreel.pro', 176, -6, COLOURS.words);
    line(free, 84, 116, COLOURS.words);
  } else {   // held upright, where the band is twice as tall: bigger and wider apart, and over its middle, as an app's own bar is on the last eighth (upright.mjs)
    line(ask, 122, -230, COLOURS.title);
    line('pixelreel.pro', 220, -78, COLOURS.words);
    line(free, 104, 76, COLOURS.words);
  }
}

/**
 * The end of a member's own (`end`: { name, web, light, ours }, any of them missing), with their `logo` (an image, or null).
 * The logo is shown as it is, not made into pixels, as a badge's small writing is lost at a picture's size: on a white card,
 * for one drawn for paper, but where it is `light` (mostly white, with nothing behind it) on the night itself. The web address,
 * or else the name, is where the caption was; with only one thing to show, it is in the middle of the whole frame. `ours` puts
 * "Made with Pixel Reel" small at its foot.
 */
export function drawEnding(g, px, layout, scale, end, logo = null) {
  const { width, height, picture } = layout, k = width / 1280, x = width / 2, room = width - 96 * k;
  const below = end.web ?? (logo ? end.name : null) ?? null, named = Boolean(end.name) && end.name !== below, whole = !below && !end.ours;
  const middle = (whole ? height : picture) / 2, down = downOf(layout, scale), name = logo ? 560 * k + down : middle, most = (logo ? 160 : 264) * k;
  night(g, px, layout, scale, (_x, y) => named && Math.abs(y * scale - name) < most / 2, whole);
  if (logo) {
    const size = Math.min((640 * k) / logo.width, ((named ? 320 : 400) * k) / logo.height);
    const w = logo.width * size, h = logo.height * size, y = named ? 250 * k + down : middle, rim = 28 * k;
    if (!end.light) { g.fillStyle = '#ffffff'; g.fillRect(x - w / 2 - rim, y - h / 2 - rim, w + 2 * rim, h + 2 * rim); }
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(logo, x - w / 2, y - h / 2, w, h);
    g.imageSmoothingEnabled = false;
  }
  if (named) line(g, end.name, { x, y: name, most, room, colour: COLOURS.title });
  if (below) line(g, below, { x, y: bandMiddle(layout) - (end.ours ? 24 * k : 0), most: 200 * k, room, colour: COLOURS.words });
  if (end.ours) line(g, 'Made with Pixel Reel', { x, y: height - 44 * k, most: 56 * k, room, colour: COLOURS.faint });
}
