// Whoever was sent a reel about one of the site's own questions is asked it (service/guess.mjs hands the page its line-up): three that might
// have done it stand under a lamp each, their names on keys at their feet. Press one, or just Play: either way the reel keeps its answer to
// the end. Its first line, which says it, is said last, over the line-up, as the lamp finds who did it and the others are free to go.
import { drawingOf } from '../../src/stage.js';
import { PALETTE } from '../../src/palette.js';
import { calm } from './calm.js';
import { skyWords } from './making.js';
import { showOf } from './reels.js';

/** Where the line-up stands, across the picture's 320, and the floor under it, in picture pixels. */
const AT = [56, 160, 264], FLOOR = 128;
/** The board over them, how long the lamp stays on each as it goes along, and how long after it stops the others leave, in seconds. */
const BOARD = 48, SWEEP = 0.45, LEAVE = 0.7;
/** What is said under them: in place of the reel's name, as the board asks what that would say again, and how to answer. */
const WHICH = 'Which one is it?', ASKS = 'Press your guess, or just Play. Sound will start.';
/** How much of the picture's height a name may take, from its foot. */
const NAME_MOST = 0.3;
/** How long the line-up stays, once one is pressed, in ms. */
export const STAYS = 900;

/** A colour as it is out of the light. */
const dim = (c) => (/^#[0-9a-f]{6}$/i.test(c) ? `#${[1, 3, 5].map((k) => Math.round(parseInt(c.slice(k, k + 2), 16) * 0.35 + 45).toString(16).padStart(2, '0')).join('')}` : c);
const hops = (t, n) => (t > 0 && t < n ? 6 * Math.abs(Math.sin(t * 9)) : 0);

/** The line-up onto pixel kit `px`: a wall with lines to measure them by, a board over it saying `says`, a sentence or two, and `of`, how each stands: `lit`, how high a `hop`, how far it has `gone`, and whether it is `asked` whether it was them. */
export function lineUp(px, guess, says, of) {
  const { W, H } = px, dark = of.some(({ lit }) => !lit);
  px.rect(dark ? '#72879c' : '#8ba0b4', 0, 0, W, FLOOR);
  const lines = (even, odd, x, wide) => { for (let y = 60, n = 0; y < FLOOR; y += 11, n++) px.rect(n % 2 ? odd : even, x(y), y, wide(y), n % 2 ? 1 : 2); };
  lines('#667d93', '#7b91a6', () => 0, () => W);
  for (let y = 55; y < FLOOR; y += 22) for (const x of [4, W - 12]) px.rect('#667d93', x, y, 8, 2);
  of.forEach(({ lit }, i) => {
    if (!lit) return;
    const wide = (y) => 44 + Math.floor((y - BOARD - 1) / 7) * 4;
    for (let y = BOARD + 1; y < FLOOR; y += 7) px.rect('#a9bccd', AT[i] - wide(y) / 2, y, wide(y), Math.min(7, FLOOR - y));
    lines('#8399ae', '#98adc0', (y) => AT[i] - wide(y) / 2, wide);
  });
  px.rect('#4a5b6d', 0, FLOOR, W, H - FLOOR); px.rect('#34424f', 0, FLOOR, W, 3);
  // the board: what it is about, peeping over its edge, and the words in the room that leaves
  px.rect('#141b2d', 0, 0, W, BOARD);
  const about = drawingOf(guess.about, guess.drawings), across = about.rows[0].length * 2, side = across + 20, tall = Math.min(about.rows.length, 20);
  px.rect('#f0e2bf', 5, 3, across + 10, BOARD - 4); px.rect('#a9d8f0', 7, 5, across + 6, BOARD - 6);
  px.sprite(about.rows.slice(0, tall), 10, BOARD - 1 - tall * 2, 2, false, about.colours);
  px.rect('#ffcc4d', 0, BOARD - 1, W, 2);
  const room = W - side - 8, whole = skyWords(px, says.join(' '), room, 40), each = says.map((one) => skyWords(px, one, room, 20));
  // two sentences on one line where they fit, else a line each
  const apart = says.length > 1 && whole.lines.length > 1 && each.every(({ lines }) => lines.length === 1);
  const { size, lines: words } = apart ? { size: Math.min(...each.map((one) => one.size)), lines: says } : whole, top = Math.round((BOARD - 2 - words.length * (size - 1)) / 2);
  words.forEach((line, j) => px.text(line, side + room / 2, top + j * (size - 1), size, '#fdf6e3', 'center'));
  guess.of.forEach(({ is }, i) => {
    const { rows, colours } = drawingOf(is, guess.drawings), { lit, hop = 0, gone = 0, asked = false } = of[i];
    const sc = rows.length > 17 || rows[0].length > 22 ? 3 : 4, wide = rows[0].length * sc, x = Math.round(AT[i] - wide / 2 + gone);
    if (x > W || x + wide < 0) return;
    px.rect('#34424f', x - 2, FLOOR + 3, wide + 4, 2);
    px.sprite(rows, x, FLOOR + 3 - rows.length * sc - Math.round(hop), sc, false, Object.fromEntries(Object.entries({ ...PALETTE, ...colours }).map(([k, c]) => [k, lit ? c : dim(c)])));
    if (asked) px.bubble('Me?', AT[i] + (i === 2 ? -66 : 26), BOARD + 5, 18, AT[i] + (i === 2 ? -30 : 34));
  });
}

/** What the end says of a guess: "You got it.", "Not the oil.", or a sentence of its own; nothing of none (-1). */
export const saidOf = ({ of, did }, at) => (at < 0 ? '' : at === did ? 'You got it.' : of[at].says.endsWith('.') ? of[at].says : `Not ${of[at].says}.`);

/** Who did it, `t` seconds into the reel's last line: the lamp goes along the three and back to the one that did, and the others leave. */
export function verdict(px, guess, at, t) {
  const { did, of, asks, it } = guess, found = SWEEP * of.length, on = t < found ? Math.floor(t / SWEEP) : did, off = Math.max(0, t - found - LEAVE);
  lineUp(px, guess, t < found ? [asks] : [saidOf(guess, at), it].filter(Boolean), of.map((_, i) => (i === did
    ? { lit: i === on, hop: hops(t - found, 1.05) }
    : { lit: i === on, hop: off ? 3 * Math.abs(Math.sin(off * 11)) : 0, gone: Math.sign(i - did) * off * 130 })));
}

/** The reel `source` with its answer kept to the end: its first scene, which says it, goes last. */
export const keptBack = (source) => ({ ...source, scenes: [...source.scenes.slice(1), source.scenes[0]] });

/**
 * Asks the question of the reel `source` (as it came, with its `clips`) that `player` is to open as `show`, before it plays: `guess`, its
 * line-up, stands in the picture until then, each of the three a key that plays it, as Play does. Hands back the show to open instead, its
 * answer kept to the end; or null where their names do not fit, and it opens as it came. Its hush() is for a page that comes to say who to ring:
 * the line-up goes, there and at the end, and a reel nobody has played yet is opened as it came.
 */
export function askFirst({ player, id, source, clips, show, guess }) {
  const { root } = player, screen = root.querySelector('.reel-screen'), { intro } = show.reel;
  const made = (tag, className, textContent) => Object.assign(document.createElement(tag), { className, textContent });
  const holder = made('div', 'guess', '');
  holder.setAttribute('role', 'group'); holder.setAttribute('aria-label', guess.asks);
  let at = -1, since = 0, hushed = false, label = '';
  const { reel, ...kept } = showOf(id, keptBack(source), { clips }, '', show.plays), last = reel.scenes.length - 1;
  guess.of.forEach(({ label: name }, i) => {
    const key = Object.assign(made('button', 'guess-key', ''), { type: 'button' });
    key.append(made('span', '', name));
    key.addEventListener('click', () => {
      if (at >= 0) return;
      at = i; since = performance.now();
      key.classList.add('is-it'); root.classList.add('is-guessed');
      label = player.show.end?.label;
      player.takeEnd({ end: { ...player.show.end, label: saidOf(guess, at) }, after: player.show.after });
      if (holder.contains(document.activeElement)) player.playKey.focus({ preventScroll: true });
      player.start();
      setTimeout(() => { holder.remove(); root.classList.remove('is-guessed'); }, calm() ? 0 : STAYS);
    });
    holder.append(key);
  });
  screen.append(holder);
  // the biggest letters on a phone have no room for three names side by side, or stand over whoever they name: the reel is as it was, and
  // where they are made that big with the line-up standing, the names go, and Play is there
  const names = [...holder.children].map((key) => key.firstElementChild), fits = () => names.every((name) => name.scrollWidth <= name.clientWidth + 1 && name.offsetHeight <= screen.offsetHeight * NAME_MOST);
  if (!fits()) { holder.remove(); return null; }
  const looks = new ResizeObserver(() => holder.classList.toggle('no-room', !fits()));
  for (const part of [screen, ...names]) looks.observe(part);
  root.classList.add('is-guessing');
  root.addEventListener('reelplay', () => { looks.disconnect(); root.classList.remove('is-guessing'); if (at < 0) holder.remove(); }, { once: true });
  const scenes = reel.scenes.map((scene, i) => (i === last ? { ...scene, draw: (t, px) => (hushed ? scene.draw(t, px, scene) : verdict(px, guess, at, px.still ? 99 : t)) } : scene));
  return {
    ...kept, reel: { ...reel, scenes, asks: WHICH, intro: ASKS },
    hush() {
      if (hushed) return;
      hushed = true;
      looks.disconnect();
      holder.remove();
      root.classList.remove('is-guessing', 'is-guessed');
      if (player.intro) {
        const came = showOf(id, source, { clips }, '', false);
        player.open({ ...player.show, ...came, reel: { ...came.reel, intro }, before: null });
      } else if (at >= 0) player.takeEnd({ end: { ...player.show.end, label }, after: player.show.after });
    },
    before: {
      draw(px, still) {
        const t = (performance.now() - since) / 1000;
        lineUp(px, guess, [guess.asks], guess.of.map((_, i) => ({ lit: at < 0 || at === i, hop: at === i && !still ? hops(t, STAYS / 1000) : 0, asked: at === i })));
      },
      /** Whether it still stands in the picture, though the reel has begun: for a moment after one of them is pressed. */
      get stands() { return !hushed && at >= 0 && performance.now() - since < STAYS; }
    }
  };
}
