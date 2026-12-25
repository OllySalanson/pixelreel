// How a reel somebody was sent stands in its picture until Play: as a letter that has come for them. Its first picture is the stamp, its name is
// what the letter is addressed with, and at the press the stamp grows into the cartoon. Of eight made-up readers sent a link with no words beside it, none
// would sooner have had the first picture by itself, which said nobody had sent it (25 Dec 2026). No sender is named: a link says nothing of who sent it.
import { skyWords } from './making.js';
import { filmOf } from './windup.js';
import { calm } from './calm.js';
import { lengthSaid } from './reels.js';

const W = 320, H = 180;
/** The letter, its edge and its stamp (x, y, wide, tall), and where its name goes: clear of the key in the picture's corner that fills the screen with it. */
const LETTER = [13, 10, 281, 143], EDGE = 5, STAMP = [189, 27, 90, 51], NAME = [31, 87, 246, 54];
const DESK = '#2c4a6e', GRAIN = '#294568', PAPER = '#fdf6e3', INK = '#141b2d', PALE = '#4b5672', RED = '#c8443c', BLUE = '#2f62b5', MARK = 'rgba(20,27,45,0.55)';
/** How long the stamp takes to grow, in ms: as the reel begins, so nothing waits for it. */
export const GROWS = 700;

/** The dashes round a letter from far away. */
function edge(px, [x, y, w, h]) {
  const dash = (i, ...at) => px.rect(i % 2 ? RED : BLUE, ...at);
  for (let i = 0; i * 14 < w; i++) { const wide = Math.min(10, w - i * 14); dash(i, x + i * 14, y, wide, EDGE); dash(i + 1, x + i * 14, y + h - EDGE, wide, EDGE); }
  for (let i = 0; 9 + i * 14 < h - EDGE; i++) { const tall = Math.min(10, h - EDGE - 9 - i * 14); dash(i, x, y + 9 + i * 14, EDGE, tall); dash(i + 1, x + w - EDGE, y + 9 + i * 14, EDGE, tall); }
}

/**
 * Draws the letter: `name`, the reel's, `says` over it (what it is and how long), and the stamp, `picture(x, y, w, h)`, `grown` from 0, on the
 * letter, to 1, the whole of the picture.
 */
export function paintPost(px, { name, says = [], picture, grown = 0 }) {
  px.rect(DESK, 0, 0, W, H);
  for (let y = 0; y < H; y += 12) px.rect(GRAIN, 0, y, W, 6);
  const [lx, ly, lw, lh] = LETTER;
  px.rect('rgba(8,14,28,0.45)', lx + 5, ly + 6, lw, lh);
  px.rect(PAPER, lx, ly, lw, lh);
  edge(px, LETTER);
  says.forEach((line, i) => px.text(line, NAME[0], STAMP[1] + i * 19, 20, PALE, 'left'));
  const { size, lines } = skyWords(px, name, NAME[2], NAME[3]), top = NAME[1] + Math.round((NAME[3] - lines.length * (size - 1)) / 2);
  lines.forEach((line, i) => px.text(line, NAME[0], top + i * (size - 1), size, INK, 'left'));
  const [x, y, w, h] = STAMP.map((from, i) => Math.round(from + ([0, 0, W, H][i] - from) * grown)), rim = Math.round(5 * (1 - grown));
  px.rect('rgba(20,27,45,0.25)', x - rim + 2, y - rim + 2, w + 2 * rim, h + 2 * rim);
  px.rect('#ffffff', x - rim, y - rim, w + 2 * rim, h + 2 * rim);
  if (rim > 2) {   // the holes round a stamp
    for (let i = x - rim; i < x + w + rim; i += 6) { px.rect(PAPER, i, y - rim, 3, 2); px.rect(PAPER, i, y + h + rim - 2, 3, 2); }
    for (let j = y - rim; j < y + h + rim; j += 6) { px.rect(PAPER, x - rim, j, 2, 3); px.rect(PAPER, x + w + rim - 2, j, 2, 3); }
  }
  picture(x, y, w, h);
  if (!grown) for (let line = 0; line < 4; line++) for (let i = 0; i < 26; i++) px.rect(MARK, STAMP[0] - 56 + i * 3, STAMP[1] + 8 + line * 9 + [0, 1, 2, 1][(i >> 1) % 4], 3, 1);
}

/** Slow, quick, slow, from 0 to 1. */
const eased = (k) => (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);

/**
 * What stands in `player`'s picture until Play (show.before), for whoever was sent `show`: the letter, and as it begins, the stamp grown into
 * the cartoon, moving already. Held still, there is only the letter, and then the cartoon.
 */
export function asPost({ player, show, name, english = true }) {
  const { reel } = show;
  const blank = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
  const film = filmOf(player.g, { reel, get durations() { return show.durations; }, blank, sharp: () => player.canvas.width / W });
  const says = english ? ['A cartoon,', lengthSaid(show.line.total)] : [];
  let since = null;
  return {
    draw(px, still) {
      if (still) { since = null; paintPost(px, { name, says, picture: (...at) => film(0, ...at) }); return; }
      since ??= performance.now();
      const g = player.g, scene = reel.scenes[0], grown = eased(Math.min(1, (performance.now() - since) / GROWS));
      paintPost(px, { name, says, grown, picture: (x, y, w, h) => {
        g.save();
        g.beginPath(); g.rect(x, y, w, h); g.clip();
        g.translate(x, y); g.scale(w / W, h / H);
        px.still = false;
        try { scene.draw(player.sceneTime(), px, scene); } catch { /* as far as it got: the player says so as it draws the scene itself */ }
        g.restore();
      } });
    },
    get stands() { return !calm() && player.player?.index === 0 && player.player.playing && (since === null || performance.now() - since < GROWS); }
  };
}
