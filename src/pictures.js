// Ready-made pictures: a scene can say picture: { type: 'list', items: [...] } instead of
// writing draw(t, px). Each one animates in time with the scene. Data only, so a script or
// an AI agent can write a whole reel without a line of drawing code.
import { bustOf } from './busts.js';
import { FIGURE } from './grave.js';
import { ICON_SIZE, ICONS } from './icons.js';
import { PALETTE } from './palette.js';
import { outfitOn, PEOPLE, THINGS, TOPS, LEGS, usualLook, WEARS } from './library.js';
import { clockAt, drawingOf, drawStage, SHADE_UNDER, stageProblems, timeNamed } from './stage.js';
import { drawn as drawnAnswer, drawnProblems, DRAWN } from './drawn.js';
import { GOES, leaves, squeeze, tosses, TOSSES_MAX, tossesShape, waves, WAVES_MAX, ways } from './demos.js';

const SLATE = '#3d4a66', INK = '#1a1a1a', NIGHT = '#0b1220', NAVY = '#13203a', CREAM = '#ebeac5', LIGHT = '#fdf6e3', GOLD = '#ffcc4d';
const TEAL = '#55d6be', BLUE = '#24476b', GREY = '#9fb3c8', PINK = '#ff7eb6', MUTED = '#6f87a3';

/** Shrinks `size` (in steps of 2) until `str` fits in `maxW`. */
function fit(px, str, size, maxW, min = 10) {
  while (size > min && px.textW(str, size) > maxW) size -= 2;
  return size;
}

/** `str` on one line at `size` where that fits `maxW`, or on as many as it takes: at the smallest words are drawn, a long label ran on over the one beside it (24 Dec 2026). */
const inLines = (px, str, size, maxW) => (px.textW(str, size) > maxW ? px.wrap(str, maxW, size) : [str]);

/**
 * A line of a terminal, or of code, as the rows it is shown on, none wider than `maxW` at `size`: broken after a space where it
 * can be, and anywhere where it cannot, as a long address. Its spaces are kept, and the spaces at its front are at the front of
 * every row. Past the edge of the picture, the end of an error, which says what went wrong, was never seen (24 Dec 2026).
 */
function inRows(px, line, size, maxW) {
  const rows = [], front = /^\s*/.exec(line)[0], lead = px.textW(front, size) < maxW / 2 ? front : '';
  let left = line;
  while (px.textW(left, size) > maxW) {
    let n = left.length - 1;
    while (n > lead.length + 1 && px.textW(left.slice(0, n), size) > maxW) n--;
    const space = left.slice(0, n).trimEnd().lastIndexOf(' ') + 1;
    if (space > lead.length) n = space;
    rows.push(left.slice(0, n));
    left = lead + left.slice(n);
  }
  return [...rows, left];
}

/** A panel with its corners knocked off, the way pixel art rounds things. */
function roundBox(px, x, y, w, h, fill, edge = INK) {
  px.rect(edge, x + 1, y, w - 2, h);
  px.rect(edge, x, y + 1, w, h - 2);
  px.rect(fill, x + 1, y + 1, w - 2, h - 2);
}

/** The three coloured dots on a window's title bar. */
function dots(px, x, y) {
  ['#d63a3a', GOLD, '#3fa34d'].forEach((c, i) => px.rect(c, x + i * 6, y, 4, 4));
}

/** A window with a title bar; returns the inside: { x, y, w, h }. */
function frame(px, x, y, w, h, title, body) {
  px.window(x, y, w, h, body);
  px.rect(BLUE, x + 1, y + 1, w - 2, 12);
  dots(px, x + 5, y + 5);
  if (title) px.text(title, x + w / 2, y + 1, 12, CREAM, 'center');
  return { x: x + 1, y: y + 13, w: w - 2, h: h - 14 };
}

/** Wrapped text, centred on cx, typed out line by line from `start`. */
function typedBlock(px, str, cx, y, t, start, size, col, maxW, cps = 28) {
  let budget = Math.floor((t - start) * cps);
  px.wrap(str, maxW, size).forEach((line, i) => {
    const shown = line.slice(0, Math.max(0, budget));
    budget -= line.length;
    if (shown) px.text(shown, Math.round(cx - px.textW(line, size) / 2), y + i * (size + 3), size, col);
  });
}

const memos = new WeakMap();

/** Works something out once per picture (layouts need the font, so they wait for the first frame). */
function memo(p, key, fn) {
  if (!memos.has(p)) memos.set(p, {});
  const m = memos.get(p);
  if (!(key in m)) m[key] = fn();
  return m[key];
}

/** The biggest of `sizes` at which every line fits `maxW` and `rowsFor(size)` rows fit. */
function fitLines(px, lines, sizes, maxW, rowsFor, rowsNeeded) {
  return sizes.find((s) => rowsFor(s) >= rowsNeeded && lines.every((l) => px.textW(l, s) <= maxW)) ?? sizes.at(-1);
}

/** Where a title picture's words come to rest: its title's top (high up over a place, clear of who stands there), its size, and its second line's rows. */
const titleAt = (px, p) => ({ y: p.over ? 14 : p.sub ? 44 : 64, size: fit(px, p.text, 36, px.W - 36), subRows: p.sub ? px.wrap(p.sub, px.W - 60, 14).length : 0 });

/**
 * How far down a title picture its words end, at rest, in picture pixels: the foot of its last
 * line's letters (as tall as its size, so the foot of a y, not of an a). The site's player
 * stands its big Play under them (site/js/player.js, site.css), as where they end depends on
 * the title's length and its second line's.
 */
export function titleFoot(px, p) {
  const { y, size, subRows } = titleAt(px, p);
  return subRows ? y + size + 8 + (subRows - 1) * 17 + 14 : y + 2 + size;
}

/** Where a title picture's words are, at rest: how far down its title comes and then its second line, and how far across each goes. */
function wordsOver(px, p) {
  const { y, size, subRows } = titleAt(px, p), box = (foot, wide) => ({ foot, x0: (px.W - wide) / 2, x1: (px.W + wide) / 2 });
  return [box(y + size, px.textW(p.text, size)), ...(subRows ? [box(titleFoot(px, p), Math.max(...px.wrap(p.sub, px.W - 60, 14).map((line) => px.textW(line, 14))))] : [])];
}

/**
 * A title. The one a reel opens on is drawn `over` its own first place (openingOf, reel.js), so
 * the reel, and its link's picture, show what it is about: 1,857 of 1,966 opened on these same dark hills, a bike shop's
 * offer among them (strangers I3, 23 Dec 2026). Any other title, and a reel set nowhere, has the hills.
 */
function title(t, px, p, drawn = {}) {
  const { W } = px;
  if (p.over) {
    stage(t, px, { ...p.over, shade: titleFoot(px, p) + SHADE_UNDER, words: wordsOver(px, p) }, drawn);
  } else {
    px.sky(NIGHT, '#2f5d8a');
    px.stars(t);
    px.moon(278, 28);
    px.hills('#1f3b5e', 152, 26, t * 3, 2);
    px.hills('#142a45', 170, 14, t * 8, 5);
  }
  const { y, size } = titleAt(px, p);
  nameOver(t, px, p.text, { y, size });
  if (p.sub) typedBlock(px, p.sub, W / 2, y + size + 8, t, 1.3, 14, LIGHT, W - 60);
}

/**
 * A reel's name in big gold letters, dropping in to `y`, where it is `size` big (titleAt). Over a picture with nothing dark put behind
 * them (`bare`) they have a dark line all round, not on one side only: a pale sky is as light as gold.
 */
function nameOver(t, px, name, { y: rest, size }, bare = false) {
  const { W } = px, y = Math.round(px.tween(t, 0.15, 1, -50, rest, 'bounce'));
  px.text(name, W / 2, y + 2, size, INK, 'center');
  if (bare) px.ringed(name, W / 2, y, size, GOLD, 'center', INK);
  else px.text(name, W / 2, y, size, GOLD, 'center', '#7a4a24');
}

const TICK = ['.........g', '........gg', 'g......gg.', 'gg....gg..', '.gg..gg...', '..gggg....', '...gg.....'];

/** A navy backdrop with a faint grid of dots, for pictures that set things out on it. */
function dotted(px) {
  const { W, H } = px;
  px.rect(NAVY, 0, 0, W, H);
  for (let y = 4; y < H; y += 8) for (let x = 4; x < W; x += 8) px.rect('#1a2b47', x, y, 1, 1);
}

/**
 * An item of a list that reports a thing was not done ("Tests not run", "Nothing sent", "Not live yet"): it has a plain dash in
 * its box, not a tick, which says the opposite. Two such were ticked green in a reel an agent made of its own work, and five of
 * eight fresh readers stopped at it (23 Dec 2026). Never advice, which is most of what lists hold and is ticked as anything
 * else to do is ("Never share your PIN", "Do not change medicines", "No nuts", "Copies, not originals"): so it goes by a few words
 * for work done, after a "not" that has something before it, and not by the "not" alone.
 */
const DONE = 'run|done|tested|tried|checked|built|finished|started|made|written|sent|signed|merged|fixed|released|deployed|reviewed|measured|confirmed|proven|answered|paid|found';
const NOT = `\\s(?:not|never)(?: yet)? (?:been )?(?:${DONE})[.]?$`;   // no look-behind here: an older iPhone cannot read a file with one (test/hygiene.test.js)
/** What went wrong, said with no "not": "Your claim was refused" had a green tick (25 Dec 2026). */
const BAD = '^(?:your|the|this|an?) (?:[a-z]+ ){1,3}(?:was|were|is|are|has been|have been) (?:refused|rejected|declined|denied|suspended|cut off)[.]?$|^(?:[a-z]+ )?(?:claim|card|payment|application|appeal|loan|visa) (?:refused|rejected|declined|denied|suspended)[.]?$|^(?:[a-z]+ ){0,2}(?:claim|benefits?|pension|wages|universal credit) (?:(?:was|were|has been|have been) )?stopped[.]?$';
/** And what is a trouble in its name alone, in a list of such ("We can help with: unpaid bills, debt letters"): a tick on one and a dash on the next says the one is good, so none has a tick. */
const TROUBLE = /^(?:missed|overdue|unpaid|late|failed|bounced) (?:payments?|fees?|bills?|rent|deadlines?|appointments?|deliver(?:y|ies)|charges?|instalments?|tax|direct debits?)[.]?$/i;
const NOT_DONE = new RegExp(`${BAD}|^(?!(?:do|does|please|must|should)${NOT}).*${NOT}|^nothing (?:${DONE})(?: yet)?[.]?$|\\bnot\\b.* yet[.]?$`, 'i');

/**
 * When each of picture `p`'s `n` items arrives, in seconds into the scene: at its own of `times`, as the narrator names it
 * (service/pacing.mjs), or one `every` so often. And which of them is the newest at `t`, lit until the next, or for a second and a beat.
 */
function arrivals(p, n, t, usual) {
  const every = p.every ?? usual, start = p.start ?? 0.6, at = p.times ?? Array.from({ length: n }, (_, i) => start + i * every);
  const latest = at.findLastIndex((from) => t >= from);
  return { at, lit: latest >= 0 && t < at[latest] + every + 1 ? latest : -1 };
}

function list(t, px, p) {
  const { W, H } = px;
  dotted(px);
  const top = p.heading ? 36 : 10, room = H - top - 8;
  if (p.heading) px.sign(p.heading, W / 2, 9, fit(px, p.heading, 16, W - 40), GOLD);
  const n = p.items.length, rowH = Math.min(30, Math.floor(room / n));
  const size = Math.max(10, Math.min(20, rowH - 8) & ~1);
  const first = top + Math.floor((room - rowH * n) / 2);   // the list sits in the middle of the space left
  const { at: times, lit } = arrivals(p, n, t, 1.4), dots = p.calm || p.items.some((item) => TROUBLE.test(String(item).trim()));
  p.items.forEach((item, i) => {
    const at = times[i];
    if (t < at) return;
    const x = 26 + Math.round(px.tween(t, at, 0.35, -70, 0, 'out'));
    const y = first + i * rowH + Math.floor((rowH - 13) / 2);
    if (p.numbered) {
      px.circle(GOLD, x + 6, y + 6, 7);
      px.text(String(i + 1), x + 6, y, 12, INK, 'center');
    } else if (dots) {   // nothing to tick off in what is told quietly (calmPicture, grave.js), nor in a list of troubles
      px.circle(GOLD, x + 6, y + 6, 2);
    } else {
      px.window(x, y, 13, 13, LIGHT);
      if (t >= at + 0.3) { if (NOT_DONE.test(item)) px.rect(INK, x + 3, y + 6, 7, 2); else px.sprite(TICK, x + 2, y + 3); }
    }
    const s = fit(px, item, size, W - 56), lines = inLines(px, item, s, W - 56), most = Math.max(1, Math.floor(rowH / s));
    if (lines.length > most) lines.splice(most - 1, Infinity, lines.slice(most - 1).join(' '));   // never into the row under it
    lines.forEach((line, n) => px.text(line, x + 20, y + 7 - Math.round(s * 0.55 + ((lines.length - 1) * s) / 2) + n * s, s, i === lit ? GOLD : CREAM, 'left', INK));
  });
}

const CMD_CPS = 16;

/** When each terminal line starts and finishes: commands (lines starting "$ ") type, output appears. */
function terminalPlan(lines) {
  let at = 0.6;
  return lines.map((line) => {
    const cmd = line.startsWith('$ ');
    const text = cmd ? line.slice(2) : line;
    const start = at, end = cmd ? start + text.length / CMD_CPS : start;
    at = cmd ? end + 0.45 : start + 0.18;
    return { text, cmd, start, end };
  });
}

function terminal(t, px, p) {
  const { W, H } = px;
  px.rect(NIGHT, 0, 0, W, H);
  const box = frame(px, 14, 10, W - 28, H - 20, p.title ?? 'terminal', '#0d1117');
  const size = memo(p, 'size', () => fitLines(px, p.lines.map((l) => '  ' + l), [16, 14, 12], box.w - 16, (s) => Math.floor((box.h - 8) / (s + 1)), p.lines.length + 1));
  const plan = memo(p, 'plan', () => terminalPlan(p.lines).flatMap((l) => {
    const rows = inRows(px, l.text, size, box.w - 15 - px.textW('  ', size));   // a pixel more than was asked of its size, as each width is rounded up
    // a command on two rows is typed along the first and then the second
    let at = l.start;
    return rows.map((text, i) => { const start = at, end = l.cmd ? start + text.length / CMD_CPS : l.end; at = end; return { ...l, text, start, end, more: i > 0 }; });
  }));
  const rowH = size + 1, rows = Math.floor((box.h - 8) / rowH), indent = Math.round(size * 0.75), caret = Math.round(size * 0.75);
  const done = plan.length && t >= plan.at(-1).end + 0.4;
  const shown = plan.filter((l) => t >= l.start);
  const visible = shown.slice(-(done ? rows - 1 : rows));
  visible.forEach((l, i) => {
    const y = box.y + 5 + i * rowH;
    if (!l.cmd) { px.text(l.text, box.x + 6, y, size, GREY); return; }
    if (!l.more) px.text('$', box.x + 6, y, size, TEAL);
    const typing = t < l.end;
    const text = typing ? px.typed(l.text, t, l.start, CMD_CPS) : l.text;
    px.text(text, box.x + 6 + indent, y, size, LIGHT);
    if (typing) px.rect(LIGHT, box.x + 7 + indent + px.textW(text, size), y + 2, Math.round(size / 3), caret);
  });
  if (done) {
    const y = box.y + 5 + visible.length * rowH;
    px.text('$', box.x + 6, y, size, TEAL);
    if (px.blink(t, 1)) px.rect(LIGHT, box.x + 7 + indent, y + 2, Math.round(size / 3), caret);
  }
}

const KEYWORDS = new Set(['export', 'default', 'import', 'from', 'const', 'let', 'var', 'function', 'return', 'if', 'else',
  'for', 'while', 'new', 'true', 'false', 'null', 'undefined', 'async', 'await', 'class', 'this', 'of', 'in']);

/** Splits a line of code into [text, colour] pieces, for simple highlighting. */
export function highlight(line) {
  const out = [];
  const re = /(\/\/.*$|#.*$)|('(?:[^'\\]|\\.)*'?|"(?:[^"\\]|\\.)*"?|`(?:[^`\\]|\\.)*`?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|(\s+)|([\s\S])/g;
  let m;
  while ((m = re.exec(line))) {
    let c = CREAM;
    if (m[1]) c = MUTED;
    else if (m[2]) c = GOLD;
    else if (m[3]) c = TEAL;
    else if (m[4]) c = KEYWORDS.has(m[4]) ? PINK : /^\s*:/.test(line.slice(re.lastIndex)) ? '#8fd3ff' : CREAM;
    else if (m[6]) c = GREY;
    out.push([m[0], c]);
  }
  return out;
}

const CODE_CPS = 40;

function code(t, px, p) {
  const { W, H } = px;
  px.rect(NIGHT, 0, 0, W, H);
  const box = frame(px, 14, 10, W - 28, H - 20, p.title ?? 'reel.js', '#101a2c');
  const gutter = 22;
  const size = memo(p, 'size', () => fitLines(px, p.lines, [14, 12, 10], box.w - gutter - 12, (s) => Math.floor((box.h - 6) / s), p.lines.length));
  // each line as the rows it is on, the first with its number
  const { lines, numbers } = memo(p, 'rows', () => { const rows = p.lines.map((line) => inRows(px, line, size, box.w - gutter - 12)); return { lines: rows.flat(), numbers: rows.flatMap((of, i) => of.map((_, n) => (n ? null : i + 1))) }; });
  const rowH = size, rows = Math.floor((box.h - 6) / rowH);
  px.rect('#0c1424', box.x, box.y, gutter, box.h);
  let budget = Math.floor((t - 0.5) * CODE_CPS), started = 0;
  const shown = lines.map((line) => {
    if (budget >= 0) started++;
    const part = line.slice(0, Math.max(0, budget));
    budget -= line.length + 4;   // a beat at the end of each line
    return part;
  });
  const first = Math.max(0, started - rows);
  for (let i = first; i < Math.min(started, first + rows); i++) {
    const y = box.y + 4 + (i - first) * rowH;
    if (numbers[i]) px.text(String(numbers[i]), box.x + gutter - 4, y, Math.min(size, 12), MUTED, 'right');
    let x = box.x + gutter + 6;
    for (const [piece, c] of highlight(shown[i])) { px.text(piece, x, y, size, c); x += px.textW(piece, size); }
    if (shown[i].length < lines[i].length && i === started - 1) px.rect(LIGHT, x + 1, y + 2, Math.round(size / 3), Math.round(size * 0.75));
  }
}

/** Lays out a chat once: each message's side, lines and bubble size. */
function chatLayout(px, p) {
  const first = p.messages[0].from;
  let y = 0, last = null;
  return p.messages.map((m) => {
    const lines = px.wrap(m.text, 112, 12).flatMap((line) => inRows(px, line, 12, 164));
    const w = Math.max(...lines.map((l) => px.textW(l, 12))) + 10, h = lines.length * 12 + 5;
    const named = m.from !== last;
    if (named) y += last === null ? 0 : 4;
    const top = y + (named ? 11 : 0);
    y = top + h + 4;
    last = m.from;
    return { ...m, lines, w, h, named, top, bottom: y, mine: m.from !== first };
  });
}

const layouts = new WeakMap();

function chat(t, px, p) {
  const { H } = px;
  px.sky(NAVY, BLUE);
  const x = 66, y = 6, w = 188, h = H - 12;
  roundBox(px, x, y, w, h, '#f4f1de');
  px.rect(TEAL, x + 1, y + 1, w - 2, 15);
  px.rect(INK, x + 1, y + 16, w - 2, 1);
  px.text(p.title ?? p.messages[0].from, x + w / 2, y + 2, 14, INK, 'center');
  if (!layouts.has(p)) layouts.set(p, chatLayout(px, p));
  const msgs = layouts.get(p), every = p.every ?? 1.8, start = p.start ?? 0.8;
  const view = { x: x + 2, y: y + 19, w: w - 4, h: h - 22 };
  const shownCount = msgs.filter((_, i) => t >= start + i * every).length;
  const next = msgs[shownCount];
  const typing = next && t >= start + shownCount * every - 0.8;
  const bottom = (shownCount ? msgs[shownCount - 1].bottom : 0) + (typing ? 20 : 0);
  const scroll = Math.max(0, bottom - view.h + 4);
  px.clip([[view.x, view.y, view.w, view.h]], () => {
    msgs.slice(0, shownCount).forEach((m) => {
      const top = view.y + 2 + m.top - scroll;
      const bx = m.mine ? view.x + view.w - m.w - 6 : view.x + 6;
      if (m.named) px.text(m.from, m.mine ? bx + m.w : bx, top - 11, 10, MUTED, m.mine ? 'right' : 'left');
      roundBox(px, bx, top, m.w, m.h, m.mine ? TEAL : '#ffffff');
      m.lines.forEach((l, i) => px.text(l, bx + 5, top + 2 + i * 12, 12, INK));
    });
    if (typing) {
      const top = view.y + 2 + (shownCount ? msgs[shownCount - 1].bottom : 0) + 4 - scroll;
      const bx = next.mine ? view.x + view.w - 32 : view.x + 6;
      roundBox(px, bx, top, 26, 12, next.mine ? TEAL : '#ffffff');
      for (let k = 0; k < 3; k++) px.rect(MUTED, bx + 6 + k * 6, top + 5 - (Math.floor(t * 6) % 3 === k ? 1 : 0), 3, 3);
    }
  });
}

/** One big word or number on a paper card, punched in, a gold line drawn under it, and a line of words beneath. */
function big(t, px, p) {
  const { W, H } = px;
  dotted(px);
  const lay = memo(p, 'big', () => {
    const sub = p.sub ? px.wrap(p.sub, W - 76, 16) : [];
    const size = fit(px, p.text, sub.length > 1 ? 48 : 60, W - 76), wordW = px.textW(p.text, size);
    const w = Math.min(W - 24, Math.max(190, wordW + 64, ...sub.map((line) => px.textW(line, 16) + 44)));
    const h = 22 + size + 12 + (sub.length ? 8 + sub.length * 19 : 0) + 14;
    return { size, wordW, sub, w, h };
  });
  const { size, wordW, sub, w, h } = lay, x = Math.round((W - w) / 2), y = Math.round((H - h) / 2), cy = y + 22;
  px.rect(NIGHT, x + 3, y + 3, w, h);
  px.window(x, y, w, h, LIGHT);
  // the line under the word is drawn from the left once the word has landed, and then stays
  const lineW = Math.round(px.tween(t, 0.6, 0.4, 0, wordW + 12, 'out'));
  if (lineW > 0) px.rect(GOLD, Math.round(W / 2 - wordW / 2 - 6), cy + size + 3, lineW, 5);
  const k = px.tween(t, 0.1, 0.6, 0, 1, 'back');
  if (k > 0.05) px.zoom(k, W / 2, cy + size / 2, () => px.text(p.text, W / 2, cy, size, INK, 'center'));
  if (sub.length) typedBlock(px, p.sub, W / 2, cy + size + 20, t, 0.9, 16, '#2b3550', W - 76);
}

function image(t, px, p) {
  const { W, H } = px;
  px.rect(NIGHT, 0, 0, W, H);
  const k = 1 + Math.min(t, 30) * 0.004;   // a slow push in
  px.zoom(k, W / 2, H / 2, () => px.image(p.name, 16, 12, W - 32, H - 24));
}

/** A chunky arrow pointing right, `len` pixels long, centred on `y`, with an ink shadow. */
function arrow(px, x, y, len, c = GOLD) {
  const head = Math.min(6, len);
  for (const [dx, col] of [[1, INK], [0, c]]) {
    if (len > head) px.rect(col, x + dx, y - 2 + dx, len - head, 4);
    for (let i = 0; i < head; i++) px.rect(col, x + len - head + i + dx, y - (head - i) + dx, 1, 2 * (head - i));
  }
}

/** The icons that are one person, whom an item can give a skin and a hair colour. */
export const PERSON_ICONS = ['woman', 'man', 'girl', 'boy', 'baby'];
/** The skins and hair colours a person icon can have. */
export const SKINS = { light: PALETTE.s, medium: PALETTE.S, deep: PALETTE.d };
export const HAIRS = { black: '#2a1d14', brown: PALETTE.n, blonde: PALETTE.y, ginger: '#c2452d', grey: '#c3c9d0' };
/** The hair a person is given, by skin, when an item does not say. */
const HAIR_FOR = { light: ['brown', 'blonde', 'black', 'ginger'], medium: ['black', 'brown'], deep: ['black'] };

function hash(str) {
  let h = 7;
  for (const ch of str) h = (Math.imul(h, 31) + ch.codePointAt(0)) >>> 0;
  return h;
}

/**
 * The colours a person icon is drawn in, for px.sprite: the skin and hair its item says, or,
 * where it says nothing, a look of its own chosen from its label (or its place, unlabelled).
 * So nobody is drawn one colour by default, and the same person looks the same in every scene.
 * Null for an icon that is not one person.
 */
export function personLook(item, i = 0) {
  if (item.grey) return { t: FIGURE };   // a real person (greyItem, grave.js)
  if (!PERSON_ICONS.includes(item.icon)) return null;
  const h = hash((item.label ?? `${item.icon} ${i}`).trim().toLowerCase());
  const skin = item.skin ?? Object.keys(SKINS)[h % 3], hairs = HAIR_FOR[skin];
  return { s: SKINS[skin], n: HAIRS[item.hair ?? hairs[Math.floor(h / 3) % hairs.length]] };
}

/** What an item's picture is drawn from: an icon, a thing in the library, or one of the reel's own drawings (`drawn`), as the bank's wellies are where a row names them. A clock over a time shows that time. */
const itemDrawing = (item, drawn) => {
  if (!Object.hasOwn(ICONS, item.icon)) return drawingOf(item.icon, drawn);
  const at = item.icon === 'clock' ? timeNamed(item.label) : null, icon = { rows: ICONS[item.icon] };
  return at === null ? icon : clockAt(icon, at);
};
const wideOf = ({ rows }) => Math.max(...rows.map((row) => row.length));
/** How light a colour is, 0 to 255. */
const lightness = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.length === 4 ? hex[(i + 1) / 2].repeat(2) : hex.slice(i, i + 2), 16)); return 0.3 * r + 0.59 * g + 0.11 * b; };
/** Whether a drawing would be lost on a card's dark blue, most of it being as dark: a pair of sunglasses was. It is given a light edge there. */
function lostInTheDark({ rows, colours = {} }) {
  const cells = rows.flatMap((row) => [...row]).map((c) => colours[c] ?? PALETTE[c]).filter(Boolean);
  return cells.filter((c) => lightness(c) < 70).length > 0.7 * cells.length;
}
/** `rows` in one letter, for its edge. */
const shapeOf = (rows) => rows.map((row) => row.replace(/[^. ]/g, 'w'));

/**
 * Icons in a row, arriving one by one with their labels; `arrows` joins each to the next. A drawing of the reel's own is not the
 * size of an icon, so where there is one they are all drawn as big as leaves each its room, in one size of pixel, and stand on one line.
 */
function iconRow(t, px, p, arrows, drawn) {
  const { W, H } = px;
  dotted(px);
  const top = p.heading ? 34 : 8;
  if (p.heading) px.sign(p.heading, W / 2, 9, fit(px, p.heading, 16, W - 40), GOLD);
  const n = p.items.length, slot = W / n;
  const usual = n <= 2 ? 5 : n === 3 ? 4 : 3, looks = memo(p, 'looks', () => p.items.map((item) => itemDrawing(item, drawn)));
  const sc = memo(p, 'scale', () => {
    if (p.items.every((item) => Object.hasOwn(ICONS, item.icon))) return usual;
    const most = Math.max(72, ICON_SIZE * usual + 8), wides = looks.map(wideOf);
    // each clear of the edge and of the one before it, `apart` being an arrow and the room at its two ends where there is one
    const fits = (sc, apart) => looks.every(({ rows }, i) => rows.length * sc <= most && wides[i] * sc <= slot - (i > 0 && i < n - 1 ? 0 : 6) && (!i || ((wides[i - 1] + wides[i]) / 2) * sc + apart <= slot));
    return [5, 4, 3].find((sc) => sc <= usual && fits(sc, arrows ? 20 : 6)) ?? (fits(2, arrows ? 14 : 6) ? 2 : 1);
  });
  const dark = memo(p, 'dark', () => looks.map((look, i) => !Object.hasOwn(ICONS, p.items[i].icon) && lostInTheDark(look)));
  const wide = looks.map((look) => wideOf(look) * sc), size = Math.max(...looks.map((look) => look.rows.length)) * sc;
  const labelled = p.items.some((it) => it.label);
  // on two lines before it is made smaller: four long names side by side were drawn at 10, which is 10 pixels on a phone, over a caption of 19 (24 Dec 2026)
  const labelSize = memo(p, 'labelSize', () => [16, 14, 12].find((size) => p.items.every((it) => !it.label || (px.wrap(it.label, slot - 10, size).length <= 2 && it.label.split(/\s+/).every((word) => px.textW(word, size) <= slot - 10)))) ?? 10);
  const labels = memo(p, 'labels', () => p.items.map((it) => (it.label ? inLines(px, it.label, labelSize, slot - 10) : [])));
  const y0 = top + Math.round((H - top - 6 - size - (labelled ? 8 + labelSize * Math.max(...labels.map((lines) => lines.length)) : 0)) / 2);
  const { at: times, lit } = arrivals(p, p.items.length, t, 1.4);
  p.items.forEach((item, i) => {
    const at = times[i], cx = Math.round(slot * (i + 0.5));
    if (arrows && i > 0 && t >= at - 0.4) {
      const from = Math.round(cx - slot + wide[i - 1] / 2 + 5), to = Math.round(cx - wide[i] / 2 - 5);
      const len = Math.round((to - from) * px.clamp((t - at + 0.4) / 0.3, 0, 1));
      if (len > 0) arrow(px, from, y0 + size / 2, len);
    }
    if (t < at) return;
    const drop = Math.round(px.tween(t, at, 0.6, -size - y0, 0, 'bounce'));
    const { rows, colours } = looks[i];
    const x = Math.round(cx - wide[i] / 2), y = y0 + size - rows.length * sc + drop + (t > at + 0.6 ? px.bob(t + i, 2, 1) : 0);
    if (dark[i]) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) px.sprite(shapeOf(rows), x + dx, y + dy, sc);
    px.sprite(rows, x, y, sc, false, personLook(item, i) ?? colours);
    labels[i].forEach((line, n) => px.text(line, cx, y0 + size + 8 + n * labelSize, labelSize, i === lit ? GOLD : CREAM, 'center', INK));
  });
}

function icons(t, px, p, drawn) { iconRow(t, px, p, false, drawn); }
function flow(t, px, p, drawn) { iconRow(t, px, p, true, drawn); }

/** Two cards side by side: the one to avoid, with a cross, then the one to choose, with a tick. */
function compare(t, px, p, drawn) {
  const { W, H } = px;
  dotted(px);
  const top = p.heading ? 34 : 12;
  if (p.heading) px.sign(p.heading, W / 2, 9, fit(px, p.heading, 16, W - 40), GOLD);
  const w = 128, h = H - top - 10, { at: times } = arrivals(p, 2, t, 2);
  const labelSize = memo(p, 'labelSize', () => Math.min(fit(px, p.bad.label, 16, w - 12), fit(px, p.good.label, 16, w - 12)));
  [[p.bad, 'cross', p.calm ? SLATE : '#d63a3a', 0], [p.good, 'tick', p.calm ? SLATE : '#3fa34d', 1]].forEach(([side, mark, colour, i]) => {
    const at = times[i];
    if (t < at) return;
    const x = i ? W - 22 - w : 22, y = top + Math.round(px.tween(t, at, 0.5, H, 0, 'back'));
    px.rect('#0b1220', x + 3, y + 3, w, h);
    px.window(x, y, w, h, LIGHT);
    px.rect(colour, x + 1, y + 1, w - 2, 20);
    px.rect(INK, x + 1, y + 21, w - 2, 1);
    if (!p.calm) {   // neither is the right one, where it is told quietly (calmPicture, grave.js)
      px.window(x + w / 2 - 10, y + 2, 20, 18, LIGHT);
      px.sprite(ICONS[mark], x + w / 2 - 8, y + 3, 1);
    }
    const { rows, colours } = itemDrawing(side, drawn), sc = Math.max(1, Math.min(4, Math.floor((ICON_SIZE * 4 + 4) / rows.length), Math.floor((w - 16) / wideOf({ rows })))), size = rows.length * sc;
    const lines = inLines(px, side.label, labelSize, w - 12), room = h - 22 - (labelSize * lines.length + 10);
    const iy = y + 22 + Math.max(2, Math.round((room - size) / 2));
    px.sprite(rows, Math.round(x + w / 2 - (wideOf({ rows }) * sc) / 2), iy + (t > at + 0.5 ? px.bob(t + i * 2, 2, 1) : 0), sc, false, personLook(side, i) ?? colours);
    lines.forEach((line, n) => px.text(line, x + w / 2, y + h - labelSize * (lines.length - n) - 8, labelSize, INK, 'center'));
  });
}

/** What is wrong with the moments given to a picture's items: one for each. */
function timesShape(p) {
  const n = (p.items ?? p.rows ?? [p.bad, p.good]).length;
  return p.times && p.times.length !== n ? [`picture.times has ${p.times.length} moments for ${n} things: give one for each`] : [];
}

/** The most rows and columns a table picture can have, the fewest columns, and the most letters in a cell and across a row. */
export const TABLE_MAX = { rows: 5, cols: 4, minCols: 2, cell: 24, across: 56 };

/**
 * A small table on a paper card: a row of headings if it has one, then rows that arrive
 * one by one, the newest lit. The first column is read from the left, as names are; the
 * rest sit in the middle of their columns, as times and amounts do.
 */
function table(t, px, p) {
  const { W, H } = px;
  dotted(px);
  const top = p.heading ? 34 : 10, room = H - top - 10, widest = W - 24;
  if (p.heading) px.sign(p.heading, W / 2, 9, fit(px, p.heading, 16, W - 40), GOLD);
  const lines = [...(p.columns ? [p.columns] : []), ...p.rows], cols = p.rows[0].length, head = p.columns ? 1 : 0;
  const lay = memo(p, 'table', () => {
    const rowH = Math.min(26, Math.floor(room / lines.length));
    const widths = (size) => Array.from({ length: cols }, (_, c) => Math.max(...lines.map((line) => px.textW(line[c], size))) + 14);
    const total = (size) => widths(size).reduce((a, b) => a + b, 0);
    const size = [16, 14, 12, 10].find((sz) => sz + 6 <= rowH && total(sz) <= widest) ?? 10;
    const natural = widths(size), sum = total(size);
    // a table of little words is opened out, so it does not look lost; one too wide for the picture is squeezed to fit
    const want = sum > widest ? widest : Math.max(sum, Math.min(widest, 232));
    const colW = natural.map((w) => Math.floor(w * want / sum));
    return { rowH, size, colW, width: colW.reduce((a, b) => a + b, 0) };
  });
  const { rowH, size, colW, width } = lay, height = rowH * lines.length;
  const x0 = Math.round((W - width) / 2), y0 = top + Math.floor((room - height) / 2);
  const { at: times, lit: newest } = arrivals(p, p.rows.length, t, 1.4);
  px.rect(NIGHT, x0 + 2, y0 + 2, width + 2, height + 2);
  px.window(x0 - 1, y0 - 1, width + 2, height + 2, LIGHT);
  lines.forEach((line, r) => {
    const y = y0 + r * rowH, i = r - head, at = times[i];
    const heading = r < head, here = heading || t >= at, lit = !heading && i === newest;
    px.rect(heading ? BLUE : lit ? GOLD : i % 2 ? '#f1e7cb' : LIGHT, x0, y, width, rowH);
    if (r) px.rect(heading || r === head ? INK : '#cfc3a0', x0, y, width, 1);
    if (!here) return;
    const slide = heading ? 0 : Math.round(px.tween(t, at, 0.3, -8, 0, 'out'));
    let x = x0;
    line.forEach((cell, c) => {
      const s = fit(px, cell, size, colW[c] - 8, 8), ty = y + Math.round((rowH - s) / 2) - 1;
      if (c) px.text(cell, x + Math.round(colW[c] / 2) + slide, ty, s, heading ? CREAM : INK, 'center');
      else px.text(cell, x + 7 + slide, ty, s, heading ? CREAM : INK, 'left');
      x += colW[c];
    });
  });
  let x = x0;
  for (let c = 0; c < cols - 1; c++) { x += colW[c]; px.rect('#cfc3a0', x, y0 + head * rowH + 1, 1, height - head * rowH - 1); }
}

/** What is wrong with a table's rows and columns, beyond their being lists of text. */
function tableShape(p) {
  if (timesShape(p).length) return timesShape(p);
  const cols = p.rows[0].length;
  if (p.rows.some((row) => row.length !== cols)) return ['picture.rows must all have the same number of cells'];
  if (p.columns && p.columns.length !== cols) return [`picture.columns has ${p.columns.length} headings for rows of ${cols} cells: give one for each column`];
  const lines = [...(p.columns ? [p.columns] : []), ...p.rows];
  const across = Array.from({ length: cols }, (_, c) => Math.max(...lines.map((line) => [...line[c]].length))).reduce((a, b) => a + b, 0);
  if (across > TABLE_MAX.across) return [`picture: this table is too wide to read: the longest cell of each column comes to ${across} letters, and ${TABLE_MAX.across} fit. Shorten the cells, or use fewer columns`];
  return [];
}

/** What is wrong with a picture of waves, beyond its fields: a row of numbers with one end, or too long to read, or waves stretched along no numbers. */
const wavesShape = (p) => {
  if (p.taps ? p.waves || !p.lit || p.from === undefined : !p.waves) return [p.taps ? 'picture.taps is a tap at each number of a row, so it needs "from", "to" and "lit", and no "waves"' : 'picture.waves is needed for a waves picture, unless it has "taps"'];
  if ((p.from === undefined) !== (p.to === undefined)) return ['picture.from and picture.to go together: the first and last number of the row under the waves'];
  if (p.from === undefined) return p.stretch || p.lit ? [`picture.${p.stretch ? 'stretch is' : 'lit is'} along a row of numbers, so it needs "from" and "to"`] : [];
  if (p.lit?.some((n) => n < p.from || n > p.to)) return ['picture.lit names numbers of the row, so each must be between picture.from and picture.to'];
  return p.to - p.from < 1 || p.to - p.from > 19 || (p.stretch && p.from < 1) ? ['picture.from and picture.to must be 2 to 20 numbers apart, the smaller first' + (p.stretch ? ', from 1 or more' : '')] : [];
};

/** What is wrong with what carries something along in a picture of ways, or beats in time with it: a name nothing has a drawing for. */
const waysShape = (p, drawn) => [
  ...(p.ways.some(({ go }) => leaves(go)) && (p.ways.some(({ go }) => !leaves(go)) || p.count || p.beat || p.between) ? ['picture.ways: away and chase go together, and nothing counts or beats in time with them, as with bounce and zigzag'] : []),
  ...(p.beats !== undefined && (!p.beat || p.beats < 1 || p.beats > 4) ? ['picture.beats is how many times picture.beat beats each time up and down: 1 to 4'] : []),
  ...[...p.ways.map(({ on }, i) => [`picture.ways[${i}].on`, on]), ['picture.beat', p.beat], ['picture.between', p.between]].filter(([, name]) => name !== undefined && !drawingOf(name, drawn))
    .map(([where, name]) => `${where}: "${name}" is not something that can be drawn: it is a thing in the library, an icon or one of the reel's own drawings`)
];

/** Pixel art of the reel's own, from rows of palette letters, scaled to fill the picture. */
function sprite(t, px, p) {
  const { W, H } = px;
  px.sky(NAVY, BLUE);
  px.stars(t);
  const cols = Math.max(...p.rows.map((r) => r.length)), rows = p.rows.length;
  const room = H - (p.label ? 44 : 20);
  const sc = Math.max(1, Math.min(12, Math.floor((W - 32) / cols), Math.floor(room / rows)));
  const x = Math.round((W - cols * sc) / 2), y = Math.round(10 + (room - rows * sc) / 2);
  const drop = Math.round(px.tween(t, 0.2, 0.7, -y - rows * sc, 0, 'bounce'));
  px.sprite(p.rows, x, y + drop + (t > 0.9 ? px.bob(t, 2, 2) : 0), sc, false, p.colours ?? null);
  if (p.label && t >= 0.9) px.sign(p.label, W / 2, H - 30, fit(px, p.label, 16, W - 40), GOLD);
}

/** What a person's look is chosen from when nothing else is known of them: their label, or their id. */
const ownName = (th) => String(th.label ?? th.id ?? th.is).trim().toLowerCase();

const lettersOf = (text) => String(text ?? '').toLowerCase().replace(/[^\p{L}]/gu, '');
/** Grown-ups, who are as big as the outline of anybody at all: nothing on a stage moves when it is one of them instead. */
const GROWN = new Set(Object.keys(PEOPLE).filter((name) => !PEOPLE[name].outline && PEOPLE[name].rows.length === PEOPLE.person.rows.length));
/** The words a line calls a woman and a man by. */
const CALLED = { woman: /\b(she|her|hers|herself)\b/i, man: /\b(he|him|his|himself)\b/i };
/** The words of a label that say which somebody is, whatever the line says of anybody else: "Your dad" was a woman where "the nurse will ring when she can" (25 Dec 2026). */
const LABELLED = {
  woman: /\b(?:mums?|mummy|mam|mother|wife|widow|daughter|sister|niece|aunt(?:ie|y)?|gran(?:ny|dma|dmother|ddaughter)?|nan(?:a|na|ny)?|girl(?:friend)?|lady|woman|bride|queen|princess|nun|mrs|miss|ms)\b/i,
  man: /\b(?:dads?|daddy|father|husband|widower|son|brother|nephew|uncle|grand(?:ad|dad|pa|father|son)|boy(?:friend)?|lad|man|groom|bridegroom|king|prince|monk|mr)\b/i
};
/** What `label` calls somebody, without whose they are: "teacher", of "Your son's teacher". */
const ownWord = (label) => String(label ?? '').replace(/^.*['\u2019]s?\s+(?=\S)/u, '');
/** The labels of a child: "Your child", "Pupil", "Sam, aged 7", but no "Child benefit officer". */
const A_CHILD = /\b(?:child|kid|toddler|little one|girl|boy|pupil|school(?:child|girl|boy|kid))(?=$|[,.!?(]| (?:in|with|at|on|after|before|aged?|asleep|awake|feels|gets|has|is|who)\b)|\baged? (?:[2-9]|1[0-2])\b(?! (?:months?|weeks?))/i;
/** Which of LABELLED `label` is, or null; "Your son's teacher" is no son. */
const labelledAs = (label) => { const own = ownWord(label), [is, more] = Object.keys(LABELLED).filter((kind) => LABELLED[kind].test(own)); return is && !more ? is : null; };
/** What a letter to somebody is about that tells which they are: "You", in a gown for a smear test, was drawn as a man (25 Dec 2026). Never where it is about somebody of theirs. */
const ABOUT = { woman: /\b(?:cervical|cervix|smear tests?|mammograms?|breast (?:screening|clinic)|pregnant|pregnancy|maternity|antenatal|postnatal|midwi(?:fe|ves)|womb|ovar(?:y|ies|ian)|menopaus\w+|gynaecolog\w+|endometriosis)\b/i, man: /\b(?:prostate|testic\w+|vasectomy)\b/i };
const OF_THEIRS = /\b(?:your|my|his|her|their) (?:wife|partner|husband|girlfriend|boyfriend|mum|dad|mother|father|daughter|son|sister|brother|friend)\b/i;
function aboutWhom(says) { const all = says.join(' '), [is, more] = Object.keys(ABOUT).filter((kind) => ABOUT[kind].test(all)); return is && !more && !OF_THEIRS.test(all) ? is : null; }
/** Ids that say only that somebody is there, so two scenes may use one for two people: a kind of person, or a crowd (and `a`, `b` or `p1`, which have one letter). */
const ANYBODY = new Set([...Object.keys(PEOPLE), 'people', 'somebody', 'someone', 'crowd', 'group'].map(lettersOf));
const tellsWho = (id) => lettersOf(id).length > 1 && !ANYBODY.has(lettersOf(id));

/** The words of a label that start with a capital, as a name's do, in small letters. */
const namesIn = (label) => new Set((String(label ?? '').match(/\p{Lu}[\p{L}'-]*/gu) ?? []).map((word) => word.toLowerCase()));

/** Whether labels `a` and `b` name two people who share the name their id is: Anne Boleyn and Anne of Cleves, both `anne`. */
function namesake(id, a, b) {
  const shared = lettersOf(id), [x, y] = [namesIn(a), namesIn(b)];
  return x.has(shared) && y.has(shared) && [...x].some((word) => !y.has(word)) && [...y].some((word) => !x.has(word));
}

/** The label of whoever is watching: You, or You as they are in one scene ("You, asleep"), but nothing of theirs ("Your nose"). */
const IS_YOU = /^you(?![\p{L}'\u2019])/iu;

/** The top anybody is seen in, by who they are (their hash), and the one You are all over where nobody has said how you look. */
const topFor = (h) => TOPS[Math.floor(h / 7) % TOPS.length], YOURS = topFor(hash('you'));
/** The head of somebody beside a real person: no skin's colour, and lighter than the real one's (FIGURE). */
const UNKNOWN = '#aab0bb';

/** A label without whose they are, or a "the", at its front ("your daughter" is `daughter`), or as it is with none. */
const bare = (label) => label?.replace(/^(your|my|our|his|her|their|the)\s+(?=\S)/, '');

/** Whoever is told as coming to do harm. */
const FOES = /\b(?:invaders?|raiders?|attackers?|enem(?:y|ies)|barbarians?|(?:visi|ostro)goths?|goths|vandals|huns|(?:goth|vandal|hun) (?:warriors?|soldiers?|kings?|chiefs?|leaders?|riders?|fighters?|horsem[ae]n|army|warlords?))\b/i;
/** One of them alone, in a film that tells of them as a people (TRIBES), though not a girl of today who likes black, in one that says where the word is from. */
const TRIBESMAN = /\b(?:goth|vandal|hun)\b(?![- ](?:girl|boy|teen|kid|friend|sister|brother|daughter|son|mum|mom|dad|fan|singer|band|style|look)s?\b)/i;
/** What a film of the Goths, the Vandals or the Huns says, and one of today's goths, or of vandals at a bus stop, does not: their name as a people's, inside a sentence, Rome, or a year of theirs. */
const TRIBES = /\bHuns\b|\p{Ll},? (?:Goths?|Vandals?)\b|\bRom(?:e|ans?)\b|\b[Ii]n (?:AD )?[3-5]\d\d\b/u;

/**
 * A reel's pictures (one a scene, or undefined) with each person on its stages known for who
 * they are all through: the same label, or the same id where it tells who (tellsWho), is the
 * same person, whatever else a scene calls them. They keep the look they were first seen in,
 * with any skin and hair a scene says, and are not an outline in one scene and a woman
 * in another. A label changes with what is said, and a look chosen from it alone gave "Your son"
 * another face and another shirt when he was "Feels better" (23 December 2026). "Your daughter" and "Daughter",
 * as a crowded scene shortens it, are one too, but not "Your mum" and "His mum". Clothes a scene
 * says (`wears`) are that scene's own. Two people stood in one scene are never made to look alike.
 *
 * Whoever is dressed for a job is somebody, with a face, skin and hair of their own: an outline is all one colour, so a
 * nurse's uniform gave a nurse a blue head with no eyes (24 Dec 2026). They are a woman or a man as their label says ("Your dad"), or as `says` has them, what is said
 * in each scene ("she", "his"; for whoever is watching, what it is about: a smear test), or else as often the one as the other, by who they are, and the same all through the reel.
 * A child is a girl or a boy: "Your child", in a school uniform, was a grown man in one (25 Dec 2026).
 *
 * The person called You, in any scene, or known as `you`, is whoever is watching, in every scene, its words and whatever is under them there aside. Where they have said how they look, `you` draws them, dressed as a scene has them:
 * you(wears) gives { rows, colours }, all through the reel, but never You as a baby or a child, long ago. Where they have not, they are anybody, as above (24 Dec 2026: of 215
 * such people in the 93 reels kept ready, 115 were an outline with no face and 99 a woman nobody had asked for).
 *
 * A real person, by the name on them (`named`, namesOf in grave.js), is a plain grey figure all through, in whatever else they were to wear:
 * nobody who has a face of their own is given one by chance. Nor is anybody with them, but whoever is watching: they are dressed as they are
 * told to be, over a plain head with eyes (`beside`), as who they were is part of what happened. Grey all over, as they were, a film about the
 * Romans that named one emperor was seven scenes of blank people (26 Dec 2026). They are so still in a film told quietly from end to end
 * (`quietly`), as of a war or of somebody who has died, but not where one line of it is. Only where both somebody's skin and their hair are told are they drawn so.
 * Whoever attacks somebody has that plain head too, whoever else is there (FOES): a skin picked by chance made every invader of one film black.
 * So has whoever may be somebody real (`named.unsure`: Henry VIII's children, or a Painter who may have been William), and whoever is with them.
 * In a film told quietly throughout, an outline has no face (`known.hushed`): a red mouth was the brightest thing in a film about grief.
 */
export function samePeople(pictures, says = [], you = null, named = () => false, quietly = false) {
  const byLabel = new Map(), byId = new Map(), about = aboutWhom(says);
  // a film told quietly is as it always was: whoever may be somebody real is taken for them
  const isReal = (label) => (quietly && named.maybe ? named.maybe : named)(label);
  const tribes = says.some((say) => TRIBES.test(say ?? '')), isFoe = (label) => !quietly && (FOES.test(label ?? '') || (tribes && TRIBESMAN.test(label ?? ''))), isUnsure = (label) => !quietly && Boolean(named.unsure?.(label));
  const cast = pictures.map((p, i) => {
    if (p?.type !== 'stage') return [];
    const labels = p.things.map((th) => (Object.hasOwn(PEOPLE, th.is) ? th.label?.trim().toLowerCase() : undefined));
    const here = new Set(labels.map((label) => byLabel.get(label)));   // whoever is here by their label is them, before anybody is by their id
    return p.things.map((th, j) => {
      if (!Object.hasOwn(PEOPLE, th.is)) return null;
      const label = labels[j], first = tellsWho(th.id) ? byId.get(th.id) : undefined;
      const short = bare(label), whose = short === label ? [...byLabel.keys()].filter((one) => one !== label && bare(one) === label) : [short];
      const same = whose.length === 1 ? byLabel.get(whose[0]) : undefined;
      let who = byLabel.get(label) ?? (same && !here.has(same) ? same : undefined) ?? (first && !here.has(first.who) && !namesake(th.id, first.label, th.label) ? first.who : undefined);
      who ??= { as: ownName(th), kinds: new Set(), called: new Set(), named: Boolean(label) || tellsWho(th.id) };
      here.add(who);
      if (label && !byLabel.has(label)) byLabel.set(label, who);
      if (!byId.has(th.id)) byId.set(th.id, { who, label: th.label });
      if (isReal(th.label)) who.real = true;
      if (isFoe(th.label)) who.foe = true;
      if (isUnsure(th.label)) who.unsure = true;
      who.skin ??= th.skin;
      who.hair ??= th.hair;
      if (th.wears && WEARS[th.wears]) who.dressed = true;
      if (A_CHILD.test(ownWord(th.label)) || (th.wears === 'school-uniform' && PEOPLE[th.is].outline)) who.child = true;
      who.usual ??= usualLook(th) ?? undefined;
      if (lettersOf(th.id) === 'you' || IS_YOU.test(th.label?.trim() ?? '')) who.you = true;
      who.told ??= labelledAs(th.label) ?? undefined;
      for (const [kind, said] of Object.entries(CALLED)) if (said.test(says[i] ?? '')) who.called.add(kind);
      if (!PEOPLE[th.is].outline) who.kinds.add(th.is);
      return who;
    });
  });
  // and where one real person is, so is everybody but whoever is watching: who the others were is part of what happened
  // (whoever may be somebody real counts too: the King with Henry VIII's children is Henry)
  const real = cast.some((all) => all.some((who) => who?.real || who?.unsure)), grey = (who) => Boolean(who) && (real || who.foe) && !who.you && !(who.skin && who.hair);
  /** A move that turns somebody into a real person, or a real person into somebody else (older, crowned), has them the plain grey figure too, unless their own look is told (Cassius Clay, as he becomes Muhammad Ali). */
  const turned = (p, i) => (move) => {
    if (move.do !== 'change' || !Object.hasOwn(PEOPLE, move.what)) return move;
    const at = p.things.findIndex((th) => th.id === move.who);
    const who = cast[i][at];
    if (!grey(who) && (!(isReal(move.label) || isUnsure(move.label) || isFoe(move.label)) || (who?.skin && who.hair))) return move;
    return { ...move, what: 'person', ...(quietly || who?.real || isReal(move.label) ? { wears: undefined } : { beside: true }), grey: true };
  };
  return pictures.map((p, i) => (p?.type !== 'stage' ? p : {
    ...p,
    ...(Array.isArray(p.moves) ? { moves: p.moves.map(turned(p, i)) } : {}),
    things: p.things.map((th, j) => {
      const who = cast[i][j];
      if (!who) return th;
      if (grey(who)) {
        const bust = bustOf(th.label);
        if (bust) return { ...th, ...bust, is: undefined, wears: undefined, skin: undefined, hair: undefined };
        return { ...th, is: 'person', ...(quietly || who.real ? { wears: undefined } : { beside: true }), skin: undefined, hair: undefined, grey: true, ...(GROWN.has(th.is) || PEOPLE[th.is].outline ? {} : { size: 'small' }), known: { as: who.as } };
      }
      const [kind] = who.kinds, outline = PEOPLE[th.is].outline === true, [called] = who.called;
      const seenAs = who.told ?? (who.you || /^(?:the )?patient$/i.test(who.as) ? about : who.called.size === 1 ? called : null);   // what a line says of "she" is of somebody else than whoever is watching
      const adult = seenAs ?? (hash(`${who.as} at work`) % 2 ? 'woman' : 'man'), somebody = !who.child ? adult : adult === 'woman' ? 'girl' : 'boy';
      const seen = outline && who.named && who.kinds.size === 1 && (GROWN.has(kind) || (who.dressed && ['girl', 'boy'].includes(kind))) ? kind : outline && who.dressed ? somebody : th.is;
      return { ...th, is: seen, known: { as: who.as, ...(quietly ? { hushed: true } : {}), skin: who.skin, hair: who.hair, ...(who.usual ? { usual: who.usual } : {}), ...(you && who.you && (outline || GROWN.has(th.is)) ? { you: you(th.wears ?? null) } : {}) } };
    })
  }));
}

/**
 * The colours a person on a stage is drawn in: the skin and hair the reel says, or a look of
 * their own chosen from what they are known by (`known`, from samePeople), or else their label (or
 * their id), so the same person looks the same in every scene and nobody is one colour by
 * default; an older person has grey hair unless told. Whoever is watching is as they said (`known.you`). Their
 * top and trousers say what they wear, or are their own everyday ones. Null for a thing that is
 * not a person.
 */
export function stageLook(th) {
  const person = PEOPLE[th.is];
  if (!person) return null;
  if (th.grey && !th.beside) return { C: FIGURE, F: FIGURE, T: FIGURE };
  if (th.known?.you) return th.known.you.colours;
  const h = hash(th.known?.as ?? ownName(th)), wears = outfitOn(th.is, th.wears);
  const own = topFor(h), top = wears?.C ?? (person.outline && !th.known?.hushed && own === YOURS && !IS_YOU.test(th.known?.as ?? ownName(th)) ? TOPS[(TOPS.indexOf(own) + 1) % TOPS.length] : own), accents = { ...(wears?.A ? { A: wears.A } : {}), ...(wears?.Z ? { Z: wears.Z } : {}) };
  // an outline is one colour all over, its head (F) and legs too, unless what it wears says otherwise; never the one You are, or Citizens Advice is you over again
  if (person.outline) return { C: top, F: th.beside ? UNKNOWN : top, T: wears?.T ?? top, ...accents };
  const clothes = { C: top, T: wears?.T ?? LEGS[Math.floor(h / 61) % LEGS.length], U: wears?.U ?? INK, ...accents };
  const usual = th.known?.usual ?? usualLook(th), skins = usual?.skins ?? Object.keys(SKINS);
  const told = th.skin ?? th.known?.skin, skin = told ?? skins[h % skins.length], hairs = person.older ? ['grey'] : !told && usual ? usual.hairs : HAIR_FOR[skin];
  return { S: SKINS[skin], H: HAIRS[th.hair ?? (person.older ? undefined : th.known?.hair) ?? hairs[Math.floor(h / 3) % hairs.length]], ...clothes };
}

/** A place, a few things standing in it, and moves between them (stage.js). `drawn` is the reel's own drawings by name. */
/** What carries something along in a picture of ways is drawn from: a person with their clothes on, or whatever drawingOf has. */
function dressedOf(name, drawn = {}) {
  const drawing = drawingOf(name, drawn);
  if (!drawing || Object.hasOwn(drawn, name)) return drawing;
  const colours = Object.hasOwn(PEOPLE, name) ? stageLook({ is: name }) : personLook({ icon: name });
  return colours ? { ...drawing, colours: { ...drawing.colours, ...colours } } : drawing;
}

function stage(t, px, p, drawn) { drawStage(t, px, p, (th, i) => (PEOPLE[th.is] ? stageLook(th) : Object.hasOwn(drawn, th.is) ? null : personLook({ icon: th.is, label: th.label ?? th.id }, i)), drawn); }

/** A drawn answer (drawn.js), with the reel's name over the top of it where it opens the reel, as a title picture has it. */
function wholePicture(t, px, p) {
  drawnAnswer(t, px, p);
  if (p.title) nameOver(t, px, p.title, titleAt(px, { text: p.title, over: true }), true);
}

/** What is wrong with a stage beyond its fields' being there: stage.js checks it, and a person's skin and hair are checked here. */
function stageCheck(p, drawn) {
  return stageProblems(p, (th, where) => {
    const wrong = [];
    for (const key of ['skin', 'hair']) {
      if (th[key] === undefined) continue;
      const people = Object.keys(PEOPLE).filter((name) => !PEOPLE[name].outline);
      if (!people.includes(th.is)) wrong.push(`${where}.${key}: only a ${people.join(', ')} takes ${key}`);
      else if (!Object.hasOwn(LOOKS[key], th[key])) wrong.push(`${where}.${key} must be one of: ${Object.keys(LOOKS[key]).join(', ')}`);
    }
    return wrong;
  }, drawn);
}

/**
 * Every ready-made picture: its fields (a trailing ? marks optional ones), how it draws, and
 * any check beyond its fields. Kinds: text, list (of text), messages ([{ from, text }]), number,
 * flag (true or false), image (a name from images), objects (a list the picture's own check looks into), items (1 to 4 { icon, label? }), item
 * ({ icon, label }), rows (sprite rows of palette letters), colours ({ letter: '#rrggbb' }), and a drawn answer's tones, moments and marks (drawn.js).
 */
export const PICTURES = {
  title: { fields: { text: 'text', sub: 'text?', scene: 'whole?' }, draw: title },
  list: { fields: { items: 'list', heading: 'text?', numbered: 'flag?', every: 'number?', start: 'number?', times: 'times?' }, draw: list, check: timesShape },
  terminal: { fields: { lines: 'list', title: 'text?' }, draw: terminal },
  code: { fields: { lines: 'list', title: 'text?' }, draw: code },
  chat: { fields: { messages: 'messages', title: 'text?', every: 'number?', start: 'number?' }, draw: chat },
  big: { fields: { text: 'text', sub: 'text?' }, draw: big },
  image: { fields: { name: 'image' }, draw: image },
  icons: { fields: { items: 'items', heading: 'text?', every: 'number?', start: 'number?', times: 'times?' }, draw: icons, check: timesShape },
  flow: { fields: { items: 'items', heading: 'text?', every: 'number?', start: 'number?', times: 'times?' }, draw: flow, check: timesShape },
  compare: { fields: { bad: 'item', good: 'item', heading: 'text?', every: 'number?', start: 'number?', times: 'times?' }, draw: compare, check: timesShape },
  table: { fields: { rows: 'cells', columns: 'heads?', heading: 'text?', every: 'number?', start: 'number?', times: 'times?' }, draw: table, check: tableShape },
  ways: { fields: { ways: 'ways', heading: 'text?', count: 'flag?', between: 'text?', beat: 'text?', beats: 'whole?', every: 'number?', start: 'number?' }, draw: (t, px, p, drawn) => ways(t, px, p, drawn, dressedOf), check: waysShape },
  waves: { fields: { waves: 'waves?', taps: 'flag?', bars: 'flag?', level: 'flag?', loud: 'flag?', stretch: 'flag?', from: 'whole?', to: 'whole?', lit: 'wholes?', heading: 'text?', every: 'number?', start: 'number?' }, draw: waves, check: wavesShape },
  squeeze: { fields: { label: 'text?', hot: 'flag?', back: 'flag?', heading: 'text?', every: 'number?', start: 'number?' }, draw: squeeze },
  tosses: { fields: { tosses: 'tosses', from: 'whole?', steps: 'flag?', room: 'flag?', labels: 'list?', heading: 'text?', every: 'number?', start: 'number?' }, draw: tosses, check: tossesShape },
  sprite: { fields: { rows: 'rows', colours: 'colours?', label: 'text?' }, draw: sprite, check: spriteLetters },
  stage: { fields: { place: 'text', things: 'objects', moves: 'objects' }, draw: stage, check: stageCheck },
  drawn: { fields: { colours: 'tones', moments: 'moments', labels: 'marks?', title: 'text?', seconds: 'number?' }, draw: wholePicture, check: drawnProblems }
};

/** The names a picture can use for an icon. */
export const ICON_NAMES = Object.keys(ICONS);

/** The most rows, and letters in a row, a sprite picture can have. */
export const SPRITE_MAX = { rows: 40, cols: 64 };

/** Any letter in a sprite's rows that is neither see-through, a palette letter, nor one of its colours. */
function spriteLetters(p) {
  const own = p.colours && typeof p.colours === 'object' ? Object.keys(p.colours) : [];
  for (const [i, row] of (Array.isArray(p.rows) ? p.rows : []).entries()) {
    const odd = typeof row === 'string' && [...row].find((ch) => ch !== '.' && ch !== ' ' && !(ch in PALETTE) && !own.includes(ch));
    if (odd) return [`picture.rows[${i}] uses "${odd}", which is not a palette letter: add it to colours, such as { "${odd}": "#336699" }`];
  }
  return [];
}

const LOOKS = { skin: SKINS, hair: HAIRS };
const isIconItem = (v, labelled, drawn = {}) => v !== null && typeof v === 'object' && !Array.isArray(v) && (ICON_NAMES.includes(v.icon) || (typeof v.icon === 'string' && (Object.hasOwn(THINGS, v.icon) || Object.hasOwn(drawn, v.icon)) && drawingOf(v.icon, drawn) !== null)) &&
  (labelled ? isText(v.label) : v.label === undefined || isText(v.label)) &&
  Object.entries(v).every(([k, x]) => k === 'icon' || k === 'label' || (k in LOOKS && PERSON_ICONS.includes(v.icon) && Object.hasOwn(LOOKS[k], x)));
const iconHelp = `icons: ${Object.keys(ICONS).join(', ')}. A ${PERSON_ICONS.join(', ')} can also take skin (${Object.keys(SKINS).join(', ')}) and hair (${Object.keys(HAIRS).join(', ')})`;

const isText = (v) => typeof v === 'string' && v.trim() !== '';
/** One row of a table: a few short cells of text. */
const isCells = (v) => Array.isArray(v) && v.length >= TABLE_MAX.minCols && v.length <= TABLE_MAX.cols && v.every((cell) => isText(cell) && [...cell].length <= TABLE_MAX.cell);
const KINDS = {
  text: [isText, 'must be text'],
  list: [(v) => Array.isArray(v) && v.length > 0 && v.every((s) => typeof s === 'string'), 'must be a list of text, for example ["One", "Two"]'],
  messages: [(v) => Array.isArray(v) && v.length > 0 && v.every((m) => m && isText(m.from) && isText(m.text)), 'must be a list of { from: "Name", text: "Hello" }'],
  number: [(v) => typeof v === 'number' && Number.isFinite(v) && v >= 0, 'must be a number of seconds'],
  times: [(v) => Array.isArray(v) && v.length > 0 && v.every((s, i) => typeof s === 'number' && Number.isFinite(s) && s >= (v[i - 1] ?? 0)), 'must be a list of seconds, none before the one it follows, such as [0.6, 2.1]'],
  flag: [(v) => typeof v === 'boolean', 'must be true or false'],
  items: [(v, drawn) => Array.isArray(v) && v.length >= 1 && v.length <= 4 && v.every((it) => isIconItem(it, false, drawn)),
    `must be a list of 1 to 4 { icon, label }, such as [{ "icon": "house", "label": "Home" }], with ${iconHelp}`],
  item: [(v, drawn) => isIconItem(v, true, drawn), `must be { icon, label }, such as { "icon": "phone", "label": "Ring us" }, with ${iconHelp}`],
  rows: [(v) => Array.isArray(v) && v.length >= 1 && v.length <= SPRITE_MAX.rows && v.every((r) => typeof r === 'string' && r.length <= SPRITE_MAX.cols) && v.some((r) => r.length),
    `must be a list of rows of palette letters, such as ["..yy..", ".yyyy."], up to ${SPRITE_MAX.rows} rows of up to ${SPRITE_MAX.cols} letters`],
  cells: [(v) => Array.isArray(v) && v.length >= 1 && v.length <= TABLE_MAX.rows && v.every((row) => isCells(row)),
    `must be 1 to ${TABLE_MAX.rows} rows, each a list of ${TABLE_MAX.minCols} to ${TABLE_MAX.cols} short cells of text, such as [["High Street", "9:05"], ["Station", "9:20"]]`],
  heads: [(v) => isCells(v), `must be a list of ${TABLE_MAX.minCols} to ${TABLE_MAX.cols} short headings, one for each column, such as ["Stop", "Time"]`],
  ways: [(v) => Array.isArray(v) && [1, 2].includes(v.length) && v.every((way) => way !== null && typeof way === 'object' && Object.hasOwn(GOES, way.go) && (way.label === undefined || isText(way.label)) && (way.on === undefined || isText(way.on)) && Object.keys(way).every((k) => ['go', 'label', 'on'].includes(k))),
    `must be one or two { go, label, on }, such as [{ "go": "bounce", "label": "At home" }, { "go": "zigzag", "label": "On the train", "on": "train" }], where go is ${Object.keys(GOES).join(' or ')}`],
  waves: [(v) => Array.isArray(v) && v.length >= 1 && v.length <= WAVES_MAX && v.every((n) => typeof n === 'number' && Number.isFinite(n) && n !== 0 && Math.abs(n) <= 120), `must be a list of 1 to ${WAVES_MAX} numbers, each how many times that wave goes up and down, such as [4, 5]; one below nought is upside down`],
  wholes: [(v) => Array.isArray(v) && v.length >= 1 && v.length <= 20 && v.every((n) => Number.isInteger(n) && n >= 0 && n <= 999), 'must be a list of whole numbers, such as [5, 7, 11]'],
  tosses: [(v) => Array.isArray(v) && (v.length === 1 || v.length === 2) && v.every((s) => typeof s === 'string' && s.length <= TOSSES_MAX && /^[ud]+$/.test(s)), `must be a list of 1 or 2 runs of u (up, blue) and d (down, red), ${TOSSES_MAX} letters each at most, such as ["udduud"]`],
  tones: [(v) => Array.isArray(v) && v.every((c) => typeof c === 'string'), 'must be a list of colours, such as ["#13203a", "#ffcc4d"]'],
  moments: [(v) => Array.isArray(v) && v.length >= 1 && v.every((m) => typeof m === 'string'), `must be a list of 1 to ${DRAWN.moments} moments, each the cells that change in it, as text`],
  marks: [(v) => Array.isArray(v), 'must be a list of { text, x, y }'],
  whole: [(v) => Number.isInteger(v) && v >= 0 && v <= 999, 'must be a whole number'],
  objects: [(v) => Array.isArray(v), 'must be a list'],   // how many is the picture's own check, which says why
  colours: [(v) => v !== null && typeof v === 'object' && !Array.isArray(v) &&
    Object.entries(v).every(([k, c]) => [...k].length === 1 && k !== '.' && k !== ' ' && typeof c === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)),
    'must be letters and the colours they stand for, such as { "h": "#6b3e2e" }']
};

/**
 * Everything wrong with a scene's `picture`, as a list of messages (empty when it is fine).
 * `imageNames` are the reel's images, and `drawn` its own drawings by name (a stage may use them, and so may a row of icons or a compare).
 */
export function pictureProblems(picture, imageNames = [], drawn = {}) {
  const types = Object.keys(PICTURES);
  if (!picture || typeof picture !== 'object' || Array.isArray(picture)) return [`picture must be an object such as { type: 'title', text: 'Hello' }`];
  const spec = PICTURES[picture.type];
  if (!spec) return [`picture.type must be one of: ${types.join(', ')}`];
  const problems = [];
  const fields = Object.keys(spec.fields);
  for (const key of Object.keys(picture)) {
    if (key !== 'type' && !fields.includes(key)) problems.push(`picture: a ${picture.type} picture takes ${fields.join(', ')}, not ${key}`);
  }
  for (const [key, want] of Object.entries(spec.fields)) {
    const optional = want.endsWith('?'), kind = want.replace('?', ''), value = picture[key];
    if (value === undefined) { if (!optional) problems.push(`picture.${key} is needed for a ${picture.type} picture`); continue; }
    if (kind === 'image') {
      if (!imageNames.includes(value)) problems.push(`picture.${key} must name one of the reel's images${imageNames.length ? ` (${imageNames.join(', ')})` : ', and this reel has none'}`);
      continue;
    }
    const [ok, says] = KINDS[kind];
    if (!ok(value, drawn)) problems.push(`picture.${key} ${says}`);
  }
  if (spec.check && !problems.length) problems.push(...spec.check(picture, drawn));
  return problems;
}

/** Draws ready-made picture `spec` at time `t` with pixel kit `px`; `drawn` is the reel's own drawings by name. */
export function drawPicture(spec, t, px, drawn = {}) {
  const kind = PICTURES[spec?.type];
  if (!kind) throw new Error(`there is no ready-made picture called "${spec?.type}"`);
  kind.draw(t, px, spec, drawn);
}

const BARS = [CREAM, GOLD, TEAL, '#3fa34d', '#8e5bd6', '#d63a3a', BLUE];

/** The player's test card, shown when a reel will not load: colour bars, a rolling band of static and NO SIGNAL. */
export function noSignal(t, px) {
  const { W, H } = px, bw = W / BARS.length, frame = Math.floor(t * 12);
  BARS.forEach((c, i) => {
    const x = Math.round(i * bw), w = Math.round((i + 1) * bw) - x;
    px.rect(c, x, 0, w, 122);
    px.rect(i % 2 ? NIGHT : BARS[BARS.length - 1 - i], x, 122, w, 14);
  });
  px.rect(NIGHT, 0, 136, W, H - 136);
  for (let i = 0; i < 4; i++) px.rect(['#05080f', NAVY, '#1a2b47', MUTED][i], 24 + i * 22, 146, 22, 24);
  const band = Math.round((t * 40) % (H + 16)) - 16;
  px.dither(LIGHT, 0, band, W, 16, 0.25);
  for (let i = 0; i < 160; i++) {
    const x = Math.floor(px.rand(frame * 997 + i) * W), y = Math.floor(px.rand(frame * 991 + i + 0.5) * H);
    px.rect(i % 3 ? LIGHT : INK, x, y, 1 + (i % 2), 1);
  }
  px.sign('NO SIGNAL', W / 2, 44, 24, NIGHT, GOLD);
  px.sign('Have you tried turning it off and on again?', W / 2, 82, 12, NIGHT, CREAM);
}
