// The pixel kit: the drawing helpers every scene's draw(t, px) receives.
// Scenes draw on a 320x180 grid of logical pixels; the player scales it up crisply.
import { between } from './calm.js';
import { BAYER, PALETTE as SPRITE_PALETTE } from './palette.js';
import { drawPicture } from './pictures.js';
import { transitionFrame } from './transitions.js';

export const W = 320;
export const H = 180;
/**
 * How long each drawing of a reel stays, at the least, in milliseconds, wherever one plays: about 20 a second is plenty for pixel art, and easy on the machine. It is 50 less a
 * little, for the screen's own beat: three pictures of an ordinary screen are 49.9 ms as often as 50.1, and what walks trembled (test/beat.test.js).
 */
export const FRAME_MS = 44;
export const FONT = "'Orange Kid', monospace";
/**
 * How far down its own height a letter's foot is. Told to stand letters by their top, each browser finds that top its own way: in Safari and
 * Firefox every word stood lower than it was drawn to, by three of the picture's points where its letters are biggest. So they are stood by the foot, from
 * where Chrome has it, which the videos have too.
 */
export const LETTER_FOOT = 0.7296;

/** Which way `str` is read, by its first letter, as a browser tells it: 'rtl' for Arabic, Hebrew and their like. Drawn the other way, its full stop or "?" stands at its start. */
export const directionOf = (str) => (/^\P{L}*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u.test(str) ? 'rtl' : 'ltr');

/** Palette letters for px.sprite(), from palette.js. Any other character is used as a CSS colour. */
export const PALETTE = SPRITE_PALETTE;

/** Easing curves for px.tween(): each turns progress from 0 to 1 into a shaped 0 to 1. */
export const EASE = {
  linear: (k) => k,
  in: (k) => k * k * k,
  out: (k) => 1 - (1 - k) ** 3,
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
  back: (k) => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2,
  bounce(k) {
    const n = 7.5625, d = 2.75;
    if (k < 1 / d) return n * k * k;
    if (k < 2 / d) { k -= 1.5 / d; return n * k * k + 0.75; }
    if (k < 2.5 / d) { k -= 2.25 / d; return n * k * k + 0.9375; }
    k -= 2.625 / d;
    return n * k * k + 0.984375;
  },
  elastic: (k) => (k <= 0 || k >= 1 ? k : 2 ** (-10 * k) * Math.sin((k * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1)
};

/** A steady pseudo-random number in [0, 1) for any number `n`: the same `n` always gives the same answer. */
export function rand(n) {
  const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
}

const mod = (a, n) => ((a % n) + n) % n;

const inks = new WeakMap();
/** Where the letters of a drawing's rows are: its first and last columns, its top row and its foot, and how wide its rows are. */
function inkOf(rows) {
  if (!inks.has(rows)) {
    const ink = { from: Infinity, to: 0, top: Infinity, foot: 0, wide: 0 };
    rows.forEach((row, j) => {
      const first = row.search(/[^. ]/);
      ink.wide = Math.max(ink.wide, row.length);
      if (first < 0) return;
      ink.from = Math.min(ink.from, first); ink.to = Math.max(ink.to, row.length - row.match(/[. ]*$/)[0].length);
      ink.top = Math.min(ink.top, j); ink.foot = j + 1;
    });
    inks.set(rows, ink);
  }
  return inks.get(rows);
}
const CONFETTI = ['#ffcc4d', '#55d6be', '#d63a3a', '#8e5bd6', '#ff8c2a', '#fdf6e3', '#3fa34d'];

/**
 * @param {CanvasRenderingContext2D} g   a context already scaled so 1 unit = 1 logical pixel
 * @param {Record<string, HTMLImageElement>} images   the reel's pictures, by name
 */
export function createKit(g, images = {}) {
  const patterns = new Map(), toned = new Map();
  let sheet = null;   // px.grid's: the last grid it was given, painted once
  let tone = null;   // while px.toned draws: the colour everything goes towards, and how far
  /** Plain colour `c` as it is painted: itself, or part of the way to the tone. */
  const paint = (c) => {
    if (!tone || typeof c !== 'string' || c[0] !== '#') return c;
    const key = `${c}${tone.to}${tone.k}`;
    if (!toned.has(key)) toned.set(key, between(c, tone.to, tone.k));
    return toned.get(key);
  };

  /** A repeating 4x4 dither tile at the canvas's real resolution, so it stays crisp when scaled. */
  function ditherPattern(colour, steps) {
    if (!g.createPattern || typeof DOMMatrix === 'undefined') return null;
    const m = g.getTransform();
    const k = Math.max(1, Math.round(Math.hypot(m.a, m.b)));
    const key = `${colour}|${steps}|${k}`;
    if (!patterns.has(key)) {
      const tile = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(4 * k, 4 * k)
        : Object.assign(document.createElement('canvas'), { width: 4 * k, height: 4 * k });
      const tg = tile.getContext('2d');
      tg.fillStyle = colour;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (BAYER[j][i] < steps) tg.fillRect(i * k, j * k, k, k);
      const pattern = g.createPattern(tile, 'repeat');
      pattern.setTransform(new DOMMatrix([1 / k, 0, 0, 1 / k, 0, 0]));
      patterns.set(key, pattern);
    }
    return patterns.get(key);
  }

  /**
   * How big a picture pixel is on the canvas, and where the picture's corner is, while something is drawn closer (px.view): a
   * box's edges are then put on whole pixels of the canvas, so one 5 and a third of them wide has no pale seam beside it.
   */
  let canvas = null, seen = null;
  const seat = () => { const m = canvas && g.getTransform?.(); return m && !m.b && !m.c ? { k: m.a, x: m.e, y: m.f } : canvas && {}; };
  const box = (x, y, w, h) => {
    if (!canvas?.k) { g.fillRect(x, y, w, h); return; }
    const { k, x: dx, y: dy } = canvas, left = Math.round(dx + x * k), top = Math.round(dy + y * k);
    g.fillRect((left - dx) / k, (top - dy) / k, (Math.round(dx + (x + w) * k) - left) / k, (Math.round(dy + (y + h) * k) - top) / k);
  };
  /** Runs `draw` with the canvas moved or scaled by `how`, and puts it back. */
  const moved = (how, draw) => {
    const was = canvas;
    g.save(); how(); canvas = seat();
    try { draw(); } finally { g.restore(); canvas = was; }
  };

  const px = {
    W, H, PAL: PALETTE, EASE,

    /**
     * True while whoever plays the reel holds each picture still (less motion asked for, or before Play): a move that
     * is plain only part of the way through, such as a fight, is then drawn at that moment (stage.js, HELD).
     */
    still: false,

    /** A filled rectangle. */
    rect(c, x, y, w, h) { g.fillStyle = paint(c); box(Math.round(x), Math.round(y), w, h); },

    /** Runs `draw` with every plain colour it paints `k` (0 to 1) of the way to colour `to`: how something steps back without being seen through. */
    toned(to, k, draw) {
      const was = tone;
      tone = k > 0 ? { to, k } : null;
      try { draw(); } finally { tone = was; }
    },

    /**
     * Draws rows of palette letters ('.' or ' ' is see-through), each letter `sc` pixels big.
     * `colours` adds letters of its own, such as { h: '#3b2a20' }, ahead of the palette.
     */
    sprite(rows, x, y, sc = 1, flip = false, colours = null) {
      for (let j = 0; j < rows.length; j++) {
        for (let i = 0; i < rows[j].length; i++) {
          const ch = rows[j][flip ? rows[j].length - 1 - i : i];
          if (ch === '.' || ch === ' ') continue;
          g.fillStyle = paint(colours?.[ch] || PALETTE[ch] || ch);
          box(Math.round(x + i * sc), Math.round(y + j * sc), sc, sc);
        }
      }
    },

    /**
     * A whole picture of square cells, each a place in `colours` ('#rrggbb'), `cols` of them a row and `size` pixels a side. The same `cells` are
     * painted once, a pixel a cell, and laid down whole each frame after: some two thousand boxes a frame ran at 35 frames a second on Safari.
     */
    grid(cells, cols, colours, x, y, size) {
      const rows = cells.length / cols, shades = tone ? `${tone.to}${tone.k}` : '';
      if (sheet === null || sheet.cells !== cells || sheet.shades !== shades) {
        const canvas = sheet?.canvas ?? (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(cols, rows) : typeof document !== 'undefined' ? document.createElement('canvas') : null);
        if (canvas) {
          if (canvas.width !== cols || canvas.height !== rows) Object.assign(canvas, { width: cols, height: rows });
          const c = canvas.getContext('2d'), all = c.createImageData(cols, rows), rgb = colours.map((colour) => parseInt(paint(colour).slice(1), 16));
          for (let i = 0, at = 0; i < cells.length; i++) {
            const k = rgb[cells[i]];
            all.data[at++] = k >> 16; all.data[at++] = (k >> 8) & 255; all.data[at++] = k & 255; all.data[at++] = 255;
          }
          c.putImageData(all, 0, 0);
          sheet = { canvas, cells, shades };
        }
      }
      if (sheet) { g.drawImage(sheet.canvas, x, y, cols * size, rows * size); return; }
      // nowhere to paint it first, as where a picture is drawn with no browser: a box for each run of one colour
      for (let j = 0; j < rows; j++) {
        for (let i = 0, n; i < cols; i += n) {
          const k = cells[j * cols + i];
          for (n = 1; i + n < cols && cells[j * cols + i + n] === k;) n++;
          px.rect(colours[k], x + i * size, y + j * size, n * size, size);
        }
      }
    },

    /** Pixel-font text. `align` is 'left', 'center' or 'right'; `shadow`, a colour, adds a drop shadow. */
    text(str, x, y, size = 12, col = '#fdf6e3', align = 'left', shadow = null) {
      g.font = size + 'px ' + FONT; g.textBaseline = 'alphabetic'; g.textAlign = align; g.direction = directionOf(str);
      const foot = Math.round(y) + size * LETTER_FOOT;
      if (shadow) { g.fillStyle = shadow; g.fillText(str, Math.round(x) + 1, foot + 1); }
      g.fillStyle = col;
      g.fillText(str, Math.round(x), foot);
      g.textAlign = 'left';
    },

    /** Pixel-font text with a line of colour `ring` all round its letters, for what is read on anything behind it. */
    ringed(str, x, y, size = 12, col = '#fdf6e3', align = 'left', ring = '#1a1a1a') {
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, 1], [1, -1], [-1, -1], [1, 1]]) px.text(str, x + dx, y + dy, size, ring, align);
      px.text(str, x, y, size, col, align);
    },

    /** The width `str` takes in the pixel font. */
    textW(str, size = 12) { g.font = size + 'px ' + FONT; return Math.ceil(g.measureText(str).width); },

    /** Breaks `str` into lines no wider than `maxW` (a newline always breaks). */
    wrap(str, maxW, size = 12) {
      const lines = [];
      for (const para of String(str).split('\n')) {
        let line = '';
        for (const word of para.split(/\s+/).filter(Boolean)) {
          const longer = line ? line + ' ' + word : word;
          if (line && px.textW(longer, size) > maxW) { lines.push(line); line = word; } else line = longer;
        }
        lines.push(line);
      }
      return lines;
    },

    /** A framed panel: ink border, cream fill. */
    window(x, y, w, h, fill = '#ebeac5') {
      px.rect('#171717', x, y, w, h);
      px.rect(fill, x + 1, y + 1, w - 2, h - 2);
    },

    /** A label in a framed panel, centred on `cx`. */
    sign(str, cx, y, size = 12, bg = '#ebeac5', fg = '#202020') {
      const w = px.textW(str, size) + 10, h = size + 5;
      px.window(cx - w / 2, y, w, h, bg);
      px.text(str, cx, y + 2, size, fg, 'center');
    },

    /**
     * A speech bubble with its top-left corner at x, y, wrapped to `maxW`. With `tailX`, a tail
     * under it points down at that x. Returns where it landed: { x, y, w, h }.
     */
    bubble(str, x, y, size = 12, tailX = null, bg = '#fdf6e3', fg = '#202020', maxW = 150) {
      const lines = px.wrap(str, maxW, size), lh = size + 1;
      const w = Math.max(...lines.map((l) => px.textW(l, size))) + 10, h = lines.length * lh + 5;
      x = Math.round(x); y = Math.round(y);
      px.rect('#171717', x + 1, y, w - 2, h); px.rect('#171717', x, y + 1, w, h - 2);
      px.rect(bg, x + 1, y + 1, w - 2, h - 2);
      if (tailX !== null) {
        const tx = Math.round(Math.max(x + 3, Math.min(x + w - 10, tailX - 3)));
        px.rect(bg, tx + 1, y + h - 1, 5, 1);
        px.rect('#171717', tx + 1, y + h, 1, 1); px.rect(bg, tx + 2, y + h, 3, 1); px.rect('#171717', tx + 5, y + h, 1, 1);
        px.rect('#171717', tx + 2, y + h + 1, 1, 1); px.rect(bg, tx + 3, y + h + 1, 1, 1); px.rect('#171717', tx + 4, y + h + 1, 1, 1);
        px.rect('#171717', tx + 3, y + h + 2, 1, 1);
      }
      lines.forEach((l, i) => px.text(l, x + 5, y + 2 + i * lh, size, fg));
      return { x, y, w, h };
    },

    /** A banded sky from colour `top` to colour `bot` (both #rrggbb). */
    sky(top, bot) {
      const ch = (hex, p) => parseInt(hex.substr(p, 2), 16);
      for (let i = 0; i < 10; i++) {
        const k = i / 9;
        const col = [1, 3, 5].map((p) => Math.round(ch(top, p) * (1 - k) + ch(bot, p) * k).toString(16).padStart(2, '0'));
        px.rect('#' + col.join(''), 0, i * 18, W, 18);
      }
    },

    /** Twinkling stars across the top of the picture. */
    stars(t) {
      for (let i = 0; i < 34; i++) {
        const x = (i * 97) % W, y = (i * 53) % 96;
        if ((i + Math.floor(t * 2)) % 7) px.rect('#fdf6e3', x, y, 1, 1);
      }
    },

    /** A crescent moon. */
    moon(cx = 280, cy = 26) {
      for (let y = -9; y <= 9; y++) {
        for (let x = -9; x <= 9; x++) {
          if (x * x + y * y <= 81 && (x - 5) * (x - 5) + (y + 3) * (y + 3) > 56) px.rect('#fdf6e3', cx + x, cy + y, 1, 1);
        }
      }
    },

    /**
     * Rolling hills along the bottom of the picture, tops between y - amp and y. The shape
     * repeats every 320 pixels, so moving `shift` scrolls them forever: px.hills(c, 140, 20, t * 15).
     * A different `seed` gives a different range.
     */
    hills(c, y, amp = 16, shift = 0, seed = 1) {
      const waves = [0, 1, 2, 3].map((i) => [1 + i * 2 + Math.floor(rand(seed * 7 + i) * 2), rand(seed * 13 + i) * 2 * Math.PI, 1 / (i + 1)]);
      const total = waves.reduce((s, [, , a]) => s + a, 0), s0 = Math.round(shift);
      let runX = 0, runTop = null;
      for (let x = 0; x <= W; x++) {
        let top = null;
        if (x < W) {
          const u = ((x + s0) / W) * 2 * Math.PI;
          const v = waves.reduce((s, [f, ph, a]) => s + a * Math.sin(f * u + ph), 0) / total;
          top = Math.round(y - amp * (0.5 + 0.5 * v));
        }
        if (top !== runTop) {
          if (runTop !== null) px.rect(c, runX, runTop, x - runX, H - runTop);
          runX = x; runTop = top;
        }
      }
    },

    /** A few chunky clouds drifting right to left across a band starting at y. */
    clouds(t, y, speed = 6, colour = '#fdf6e3', count = 3, seed = 1) {
      for (let i = 0; i < count; i++) {
        const w = 22 + Math.floor(rand(seed * 5 + i) * 26), span = W + w + 20;
        const x = W + 10 - mod(rand(seed * 3 + i) * span + t * speed * (0.75 + rand(seed + i) * 0.5), span);
        const yy = y + Math.floor(rand(seed * 11 + i) * 22);
        px.rect(colour, x + 2, yy, w - 4, 8); px.rect(colour, x, yy + 2, w, 4);
        px.rect(colour, x + w * 0.25 + 2, yy - 4, w * 0.4 - 4, 4); px.rect(colour, x + w * 0.25, yy - 2, w * 0.4, 2);
      }
    },

    /** Calls draw(x) once for each copy of a `width`-wide layer needed to fill the picture, scrolled `speed` px a second. */
    parallax(t, speed, width, draw) {
      const from = -Math.round(mod(t * speed, width));
      for (let x = from; x < W; x += width) draw(x);
    },

    /**
     * What draw(kit) draws, as a grid of colours and not on the picture: { w, h, cells, colours }, each cell a number in
     * `colours`, one a picture pixel. For what is made of plain boxes, as a stage's place is: no words, and nothing see-through.
     */
    cells(draw) {
      const cells = new Int32Array(W * H), colours = ['#000000'], at = new Map([['#000000', 0]]);
      draw(createKit({
        fillStyle: '#000000',
        fillRect(x, y, w, h) {
          if (!at.has(this.fillStyle)) { at.set(this.fillStyle, colours.length); colours.push(this.fillStyle); }
          const from = Math.max(0, Math.round(x)), to = Math.min(W, Math.round(x + w));
          if (to > from) for (let j = Math.max(0, Math.round(y)); j < Math.min(H, Math.round(y + h)); j++) cells.fill(at.get(this.fillStyle), j * W + from, j * W + to);
        }
      }));
      return { w: W, h: H, cells, colours };
    },

    /** Runs `draw`, which draws what spreads out round something rather than stands there: rings, a glow, steam (px.reach). */
    around(draw) { draw(); },

    /**
     * Where all that draw(kit) draws is inside the picture, and not on it: { near, all, low }, the first two each { x0, y0, x1, y1 } in
     * picture pixels or null for nothing. `all` is everything, `near` is without what kit.around draws, and `low` is how far across
     * what of that is under row `floor` goes. Its words are as wide as they are here.
     */
    reach(draw, floor = H) {
      const boxes = [0, 1].map(() => ({ x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity })), was = [], widths = new Map();
      let k = 1, dx = 0, dy = 0, spread = false, low = 0;
      const drawn = (x, y, w, h) => {
        const x0 = Math.max(0, dx + x * k), x1 = Math.min(W, dx + (x + w) * k), y0 = Math.max(0, dy + y * k), y1 = Math.min(H, dy + (y + h) * k);
        if (!(x1 > x0 && y1 > y0)) return;
        if (!spread && y1 > floor && x1 > low) low = x1;
        for (const one of spread ? [boxes[1]] : boxes) {
          if (x0 < one.x0) one.x0 = x0;
          if (x1 > one.x1) one.x1 = x1;
          if (y0 < one.y0) one.y0 = y0;
          if (y1 > one.y1) one.y1 = y1;
        }
      };
      const own = createKit({
        font: '', textAlign: 'left',
        fillRect: drawn,
        measureText(str) {   // each once: measuring them again at every moment was most of the work
          const key = `${this.font} ${str}`;
          if (!widths.has(key)) { g.font = this.font; widths.set(key, { width: g.measureText(str).width }); }
          return widths.get(key);
        },
        fillText(str, x, foot) { const w = this.measureText(str).width, h = parseFloat(this.font); drawn(this.textAlign === 'center' ? x - w / 2 : this.textAlign === 'right' ? x - w : x, foot - h * LETTER_FOOT, w, h); },
        save() { was.push([k, dx, dy]); }, restore() { [k, dx, dy] = was.pop(); },
        translate(x, y) { dx += x * k; dy += y * k; }, scale(by) { k *= by; },
        beginPath() {}, rect() {}, clip() {}
      });
      own.around = (one) => { const before = spread; spread = true; try { one(); } finally { spread = before; } };
      // a drawing is as wide and as high as its letters go: looked at once, and not a letter at a time
      own.sprite = (rows, x, y, sc = 1, flip = false) => {
        const { from, to, top, foot, wide } = inkOf(rows);
        if (foot > top) drawn(Math.round(x + (flip ? wide - to : from) * sc), Math.round(y + top * sc), (to - from) * sc, (foot - top) * sc);
      };
      draw(own);
      const [near, all] = boxes.map((one) => (one.x0 < one.x1 ? one : null));
      return { near, all, low };
    },

    /** A filled circle. */
    circle(c, cx, cy, r) {
      cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
      for (let dy = -r; dy <= r; dy++) {
        const half = Math.floor(Math.sqrt((r + 0.5) ** 2 - dy * dy));
        px.rect(c, cx - half, cy + dy, half * 2 + 1, 1);
      }
    },

    /** A circle outline, `w` pixels thick, or as much of it as is above row `foot`. */
    ring(c, cx, cy, r, w = 1, foot = Infinity) {
      cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
      const inner = r - w;
      for (let dy = -r; dy <= r && cy + dy < foot; dy++) {
        const half = Math.floor(Math.sqrt((r + 0.5) ** 2 - dy * dy));
        if (inner < 0 || Math.abs(dy) > inner) { px.rect(c, cx - half, cy + dy, half * 2 + 1, 1); continue; }
        const hole = Math.floor(Math.sqrt((inner + 0.5) ** 2 - dy * dy));
        px.rect(c, cx - half, cy + dy, half - hole, 1);
        px.rect(c, cx + hole + 1, cy + dy, half - hole, 1);
      }
    },

    /** A one-pixel line from x0, y0 to x1, y1. */
    line(c, x0, y0, x1, y1) {
      [x0, y0, x1, y1] = [x0, y0, x1, y1].map(Math.round);
      if (![x0, y0, x1, y1].every(Number.isFinite)) return;
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        px.rect(c, x0, y0, 1, 1);
        if (x0 === x1 && y0 === y1) return;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    },

    /** Speckles a box with colour `c` in an ordered dither: `level` 0 leaves it clear, 1 fills it. */
    dither(c, x, y, w, h, level) {
      const steps = Math.round(Math.max(0, Math.min(1, level)) * 16);
      if (steps <= 0) return;
      if (steps >= 16) { px.rect(c, x, y, w, h); return; }
      [x, y, w, h] = [x, y, w, h].map(Math.round);
      const pattern = ditherPattern(c, steps);
      if (pattern) { g.fillStyle = pattern; g.fillRect(x, y, w, h); return; }
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (BAYER[mod(j, 4)][mod(i, 4)] < steps) px.rect(c, i, j, 1, 1);
    },

    /**
     * One of the reel's pictures (see `images` in reel.js), fitted inside the box and framed.
     * Smoothed, so photos and screenshots never shimmer. Returns where it landed, or null
     * while it is still loading.
     */
    image(name, x = 0, y = 0, w = W, h = H, frame = true) {
      const img = images[name];
      if (!img || !img.complete || !img.naturalWidth) { px.rect('#13203a', x, y, w, h); return null; }
      const k = Math.min(w / img.naturalWidth, h / img.naturalHeight), dw = img.naturalWidth * k, dh = img.naturalHeight * k;
      const dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(img, dx, dy, dw, dh);
      g.imageSmoothingEnabled = false;
      if (frame) { g.strokeStyle = '#171717'; g.lineWidth = 2; g.strokeRect(dx - 1, dy - 1, dw + 2, dh + 2); }
      return { x: dx, y: dy, w: dw, h: dh, k };
    },

    /** A gentle bounce: add it to a y position. */
    bob(t, speed = 3, amp = 2) { return Math.round(Math.sin(t * speed) * amp); },

    /** True once item `i` of a list should show, revealing one every `every` seconds from `start`. */
    shown(t, i, every = 2.5, start = 0.5) { return t >= start + i * every; },

    /** Part of the way from a to b: k = 0 gives a, k = 1 gives b. */
    lerp(a, b, k) { return a + (b - a) * k; },

    /** Keeps v between lo and hi. */
    clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); },

    rand,

    /**
     * Animates a number from `from` to `to` over `dur` seconds starting at `start`, shaped by
     * an easing curve: 'linear', 'in', 'out' (the default), 'inOut', 'back', 'bounce', 'elastic'.
     */
    tween(t, start, dur, from, to, ease = 'out') {
      const k = dur > 0 ? Math.max(0, Math.min(1, (t - start) / dur)) : t >= start ? 1 : 0;
      return from + (to - from) * (typeof ease === 'function' ? ease : EASE[ease] ?? EASE.out)(k);
    },

    /** Picks the frame of an animation for time t: `frames` is a list (of sprites, colours, anything), shown `fps` a second. */
    frame(t, fps, frames) { return frames[mod(Math.floor(t * fps), frames.length)]; },

    /** True for the first half of every blink: `rate` blinks a second. */
    blink(t, rate = 2) { return mod(Math.floor(t * rate * 2), 2) === 0; },

    /** The part of `str` typed so far, `cps` characters a second from `start`. */
    typed(str, t, start = 0, cps = 15) { return String(str).slice(0, Math.max(0, Math.floor((t - start) * cps + 1e-9))); },

    /** Types `str` out from `start`, with a cursor while it types. Returns true once it is all there. */
    type(str, x, y, t, size = 12, col = '#fdf6e3', start = 0, cps = 15) {
      if (t < start) return false;
      const shown = px.typed(str, t, start, cps), done = shown.length >= String(str).length;
      px.text(shown, x, y, size, col);
      if (!done) px.rect(col, x + px.textW(shown, size) + 1, y + Math.round(size * 0.15), Math.max(2, Math.round(size / 4)), Math.round(size * 0.7));
      return done;
    },

    /** A burst of confetti from x, y at time `start`, falling away over about two seconds. */
    confetti(t, start, x, y, count = 40) {
      const dt = t - start;
      if (dt < 0 || dt > 3) return;
      for (let i = 0; i < count; i++) {
        if (dt > 1.6 + rand(i * 3.1) * 1.2) continue;
        const a = -Math.PI / 2 + (rand(i * 1.7) - 0.5) * 2.4, v = 60 + rand(i * 2.3) * 100;
        const cx = x + Math.cos(a) * v * dt + Math.sin(dt * 7 + i) * 3 * dt, cy = y + Math.sin(a) * v * dt + 95 * dt * dt;
        const spin = mod(Math.floor(dt * 12 + i), 3);   // pieces tumble as they fall
        px.rect(CONFETTI[i % CONFETTI.length], cx, cy, [3, 2, 1][spin], [1, 2, 3][spin]);
      }
    },

    /** A little star that twinkles at x, y. */
    sparkle(x, y, t, col = '#fdf6e3', rate = 6) {
      const n = [0, 1, 2, 1][mod(Math.floor(t * rate), 4)];
      px.rect(col, x, y, 1, 1);
      for (let k = 1; k <= n; k++) {
        px.rect(col, x - k, y, 1, 1); px.rect(col, x + k, y, 1, 1);
        px.rect(col, x, y - k, 1, 1); px.rect(col, x, y + k, 1, 1);
      }
    },

    /** A shake that starts at `start` and dies away over `dur` seconds: returns [dx, dy] to add to positions, or pass to px.shift(). */
    shake(t, start, dur = 0.5, amp = 3) {
      const k = (t - start) / dur;
      if (!(k >= 0 && k < 1)) return [0, 0];
      const f = Math.floor(t * 30), a = amp * (1 - k);
      return [Math.round((rand(f) * 2 - 1) * a), Math.round((rand(f + 99) * 2 - 1) * a)];
    },

    /** Draws whatever fn() draws moved by dx, dy (whole pixels). */
    shift(dx, dy, fn) { moved(() => g.translate(Math.round(dx), Math.round(dy)), fn); },

    /** Draws whatever fn() draws magnified `k` times around cx, cy. Whole numbers keep the pixels square. */
    zoom(k, cx, cy, fn) { moved(() => { g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy); }, fn); },

    /** How far up what is being drawn is seen: the top of the picture, or lower down while it is drawn closer (px.view). */
    top: 0,

    /**
     * Draws whatever fn() draws `k` times as big and then moved by x, y, as from a camera closer to it, inside the picture and
     * with its boxes on whole pixels of the canvas whatever `k` is.
     */
    view({ k, x, y }, fn) {
      if (k === 1 && !x && !y) { fn(); return; }
      const was = [canvas, seen, px.top];
      px.clip([[0, 0, W, H]], () => {
        canvas = {}; seen = { k, x, y }; px.top = -y / k;
        try { moved(() => { g.translate(x, y); g.scale(k, k); }, fn); } finally { [canvas, seen, px.top] = was; }
      });
    },

    /** Inside px.view, draws whatever fn() draws as if it were not: what fills the picture, such as rain, wherever the camera is. */
    unmoved(fn) {
      if (!seen) { fn(); return; }
      const { k, x, y } = seen, top = px.top;
      px.top = 0;
      try { moved(() => { g.scale(1 / k, 1 / k); g.translate(-x, -y); }, fn); } finally { px.top = top; }
    },

    /** Draws whatever fn() draws only inside `rects`, a list of [x, y, w, h]. */
    clip(rects, fn) {
      g.save(); g.beginPath();
      for (const [x, y, w, h] of rects) g.rect(x, y, w, h);
      g.clip();
      try { fn(); } finally { g.restore(); }
    },

    /**
     * Frame `p` (0 to 1) of a transition from one picture to another inside `box`: drawOld()
     * and drawNew() each paint a whole picture. The player uses this between scenes; a scene
     * can use it too. `kind` is one of the transitions (see transitions.js).
     */
    transition(kind, p, drawOld, drawNew, box = { x: 0, y: 0, w: W, h: H }) {
      const f = transitionFrame(kind, p, box);
      px.clip([[box.x, box.y, box.w, box.h]], () => px.shift(f.newAt[0], f.newAt[1], drawNew));
      if (f.old.length) px.clip(f.old, () => px.shift(f.oldAt[0], f.oldAt[1], drawOld));
      if (f.cover?.rects) for (const [x, y, w, h] of f.cover.rects) px.rect(f.cover.colour, x, y, w, h);
      else if (f.cover) px.dither(f.cover.colour, box.x, box.y, box.w, box.h, f.cover.level);
    },

    /** Draws a ready-made picture (the same `picture` objects a scene can have) at time t; `drawn` is its reel's own drawings by name, if a stage uses any. */
    picture(spec, t, drawn) { drawPicture(spec, t, px, drawn); }
  };
  return px;
}
