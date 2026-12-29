// What the letters' cartoons share (reels/<name>/draw.mjs): people, hands, coins, paper and big letters, drawn on the grid of a drawn answer (grid.mjs).
// letterKit(px) is a program's tools for the moment it is asked for; every place is in cells, and nothing here knows which letter it is for.

export const K = '#1a1a24', WHITE = '#ffffff';
export const BROWN = ['#4a2c20', '#6e4229', '#94603a', '#b97e50'], GREY = ['#7f8a9c', '#aab4c4', '#d4dce6'], STEEL = ['#4d566b', '#6c7790', '#98a5bd'];
export const RED = ['#a02a30', '#d63a3a', '#f2776c'], GOLD = ['#c98a1e', '#ffc93e', '#ffe99a'], GREEN = ['#22713f', '#35a35c', '#7fd69a'], BLUE = ['#2a5296', '#3f7fd6', '#7fb2f0'];
export const ORANGE = ['#a84c18', '#f0842f', '#ffb46a'], TEAL = ['#1f5f68', '#2f8f98', '#7ccdd0'], YELLOW = ['#c08a1c', '#f2b632', '#ffd978'], PURPLE = ['#56408c', '#7a5cc0', '#ab93e2'];
export const PAPER = ['#d8cfbb', '#ebe4d6', '#fffaf0'], CARD = ['#a37440', '#cf9a5e', '#e8bd86'];
/** Skins: shade, base, light, cheek, crease. */
export const SKIN = {
  light: ['#d99a78', '#f4c4a0', '#ffe0c6', '#ec9a86', '#9a5a44'], tan: ['#b87344', '#dda070', '#f2c298', '#e08a68', '#6e4229'],
  brown: ['#7c4a2c', '#a4683f', '#c48a5c', '#b4583c', '#4a2c20'], dark: ['#4a2c20', '#6e4229', '#94603a', '#8a4a38', '#2e1810']
};
/** Hair: shade, base, light. */
export const HAIR = { brown: BROWN, black: ['#16141f', '#2b2836', '#4b475c'], grey: GREY, red: ['#8a3a1c', '#bd5a2a', '#e08848'], fair: ['#b98a38', '#e0b45c', '#f7da94'] };

const GLYPHS = {
  0: ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'], 1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'], 2: ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  3: ['.###.', '#...#', '....#', '..##.', '....#', '#...#', '.###.'], 6: ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'], 9: ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  4: ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'], 5: ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'], 7: ['#####', '....#', '...#.', '..#..', '..#..', '..#..', '..#..'],
  8: ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'], L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'], M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'], X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'], P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'], '£': ['..##.', '.#..#', '.#...', '####.', '.#...', '.#...', '#####'], '?': ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'], ',': ['.....', '.....', '.....', '.....', '.....', '..#..', '.#...']
};
const COIN = ['..rr.', '.r..r', '.r...', 'rrr..', '.r...', '.r...', 'rrrrr'], COINBIG = ['...rrr.', '..r...r', '..r....', '..r....', 'rrrrr..', '..r....', '..r....', '..r....', 'rrrrrrr'];
/** Hands: h holds something small between finger and thumb, t is that thumb, g grips an edge from the side, f is a fist, a lies flat, p points to the left. */
const HANDS = {
  h: ['.....lllllss..', '...llssssssss.', '..lsssssssssd.', '.lssssssssdd..', '.lsssssss.....', 'lssssssss.....', 'lssssssss.....', 'lssssssss.....', 'lssssssss.....', 'lssssssss.....', 'sssssssss.....', '.ssssssssd....', '.sssssssssss..', '..ddsssssssd..', '....dddddd....'],
  t: ['....llll.', '..lssssss', 'lssssssss', '.dssssdd.'], g: ['..lssss', '.lsssss', 'lsskkkk', 'lssssss', 'ssskkkk', 'sssssss', 'ssskkkk', '.ssssss', '.dsssss', '..ddddd'],
  f: ['ldldl', 'sdsds', 'sssss', 'ssssd', '.sdd.'], a: ['..lllllss.....', '.lssssssssssl.', 'lsssssssssssss', 'sssssssssssdd.', 'dsssssssssss..', '.ddddddddd....'],
  p: ['......lllll..', 'lllllllssssl.', 'lsssssssssssd', '.dddddsssssss', '....lssssssss', '....dssssssss', '....lsssssssd', '.....ddddddd.']
};

export function letterKit(px) {
  const R = Math.round, S = px.seconds || 0;
  const disc = (x, y, r, c) => { x = R(x); y = R(y); for (let d = -Math.floor(r); d <= Math.floor(r); d++) { const h = Math.floor(Math.sqrt(r * r - d * d)); px.rect(x - h, y + d, 2 * h + 1, 1, c); } };
  const rr = (x, y, w, h, r, c) => {
    for (let i = 0; i < r; i++) { const q = r - i - 0.5, ins = R(r - Math.sqrt(r * r - q * q)); px.rect(x + ins, y + i, w - 2 * ins, 1, c); px.rect(x + ins, y + h - 1 - i, w - 2 * ins, 1, c); }
    px.rect(x, y + r, w, h - 2 * r, c);
  };
  const cap = (x0, y0, r0, x1, y1, r1, c) => {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    px.ellipse(x0, y0, r0, r0, c); px.ellipse(x1, y1, r1, r1, c);
    px.poly([[x0 + nx * r0, y0 + ny * r0], [x1 + nx * r1, y1 + ny * r1], [x1 - nx * r1, y1 - ny * r1], [x0 - nx * r0, y0 - ny * r0]], c);
  };
  const limb = (x0, y0, r0, x1, y1, r1, k) => {
    cap(x0, y0, r0, x1, y1, r1, k[0]); cap(x0 - 0.4, y0 - 0.9, r0 - 0.9, x1 - 0.4, y1 - 0.9, r1 - 0.9, k[1]);
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
    let ux = -dy / L, uy = dx / L;
    if (uy > 0) { ux = -ux; uy = -uy; }
    px.line(R(x0 + ux * r0 * 0.55), R(y0 + uy * r0 * 0.55), R(x1 + ux * r1 * 0.55), R(y1 + uy * r1 * 0.55), k[2], 1);
  };
  const arrow = (x, y, a, len, c, w = 1.8, hd = 7) => {
    if (len < hd + 1) return;
    const C = Math.cos(a), N = Math.sin(a), q = (u, v) => [x + u * C - v * N, y + u * N + v * C];
    px.outlined(() => px.poly([q(0, -w), q(len - hd, -w), q(len - hd, -w - hd * 0.6), q(len, 0), q(len - hd, w + hd * 0.6), q(len - hd, w), q(0, w)], c));
  };
  const cross = (x, y, h, wide = 2) => px.outlined(() => { px.line(x - h, y - h, x + h, y + h, RED[1], wide); px.line(x + h, y - h, x - h, y + h, RED[1], wide); });
  const tick = (x, y, n = 6, k = 1) => { if (k > 0) px.outlined(() => { px.line(x - n, y, x - n / 3, y + n * 0.65, GREEN[1], 3); if (k > 0.4) px.line(x - n / 3, y + n * 0.65, x - n / 3 + (n * 4 / 3) * Math.min(1, (k - 0.4) / 0.6), y + n * 0.65 - n * 1.5 * Math.min(1, (k - 0.4) / 0.6), GREEN[1], 3); }); };

  /** `text` in letters 5 by 7, each cell of one `s` cells big, from its left edge. */
  const big = (text, x, y, s, c) => [...text].forEach((ch, n) => GLYPHS[ch]?.forEach((row, j) => [...row].forEach((on, i) => { if (on === '#') px.rect(x + (n * 6 + i) * s, y + j * s, s, s, c); })));
  const wide = (text, s = 1) => ([...text].length * 6 - 1) * s;

  // ---------- a room ----------
  const room = (wall, under = null, from = 42) => { px.rect(0, 0, 107, 61, wall); if (under) px.rect(0, from, 107, 61 - from, under); };
  const table = (y = 54) => { px.rect(0, y, 107, 1, K); px.rect(0, y + 1, 107, 60 - y, BROWN[2]); px.rect(0, y + 1, 107, 1, BROWN[3]); px.rect(8, y + 4, 13, 1, BROWN[1]); px.rect(60, y + 5, 17, 1, BROWN[1]); px.rect(92, y + 3, 11, 1, BROWN[1]); };

  // ---------- money ----------
  const coin = (x, y, r = 4.4, plain = false) => {
    x = R(x); y = R(y);
    px.outlined(() => disc(x, y, r, GOLD[0])); disc(x, y, r - 1, GOLD[1]);
    if (r < 4) { px.rect(x - 1, y - 1, 2, 1, GOLD[2]); px.set(x - 1, y, GOLD[2]); return; }
    const a = R(r * 0.65), b = R(r * 0.15);
    px.line(x - a, y - b, x - b, y - a, GOLD[2], 1);
    if (!plain) { if (r >= 5) px.sprite(COINBIG, x - 3, y - 4, { r: BROWN[0] }); else px.sprite(COIN, x - 2, y - 3, { r: BROWN[0] }); }
  };
  /** Coins lying on each other, `n` high, the lowest at `y`; `k` its colours. */
  const stack = (x, y, n, w = 17, k = GOLD) => {
    if (n < 1) return;
    px.outlined(() => { for (let i = 0; i < n; i++) px.rect(x - (w >> 1) + ((i * 7) % 3 === 1 ? 1 : 0), y - 3 * i - 2, w, 3, k[1]); });
    for (let i = 0; i < n; i++) { const u = x - (w >> 1) + ((i * 7) % 3 === 1 ? 1 : 0), v = y - 3 * i - 2; px.rect(u, v, w, 1, k[2]); px.rect(u, v + 2, w, 1, k[0]); px.rect(u + w - 3, v, 3, 2, k[0]); for (let j = 2; j < w - 3; j += 3) px.set(u + j, v + 1, k[0]); }
  };

  // ---------- paper ----------
  const lines = (x, y, list, c = GREY[1]) => list.forEach((w, i) => { if (w) px.rect(x, y + i * 3, w, 1, c); });
  /** A letter: its top left corner, how big it is, its heading's colour, and how long each line of writing is. */
  const letter = (x, y, w, h, { head = BLUE, rows = [], from = 9, fold = true } = {}) => {
    x = R(x); y = R(y);
    px.outlined(() => px.rect(x, y, w, h, PAPER[2])); px.rect(x + w - 2, y, 2, h, PAPER[1]); px.rect(x, y + h - 1, w, 1, PAPER[0]);
    if (head) { px.rect(x + 3, y + 3, 5, 3, head[1]); px.rect(x + 9, y + 3, Math.min(10, w - 14), 1, head[1]); px.rect(x + 9, y + 5, Math.min(7, w - 16), 1, GREY[1]); }
    lines(x + 3, y + from, rows);
    if (fold) px.rect(x, y + R(h / 2), w, 1, PAPER[1]);
  };
  const envelope = (cx, y, w, h, k = CARD) => {
    const x = R(cx - w / 2), my = y + R(h * 0.55);
    px.outlined(() => px.rect(x, y, w, h, k[1])); px.poly([[x, y + h - 1], [cx, my - 2], [x + w - 1, y + h - 1]], k[0]); px.poly([[x, y], [x + w - 1, y], [cx, my + 1]], k[2]);
    px.line(x, y, cx, my + 1, k[0], 1); px.line(x + w - 1, y, cx, my + 1, k[0], 1);
  };
  /** A calendar on the wall: `days` of its squares gone, in rows of seven. */
  const calendar = (x, y, w, h, days = 0, k = RED) => {
    px.outlined(() => px.rect(x, y, w, h, PAPER[2])); px.rect(x, y + h - 2, w, 2, GREY[1]); px.rect(x, y, w, 8, k[1]); px.rect(x, y, w, 1, k[2]); px.rect(x, y + 7, w, 1, k[0]);
    for (let u = x + 4; u < x + w - 3; u += 7) { px.outlined(() => px.rect(u, y - 2, 2, 5, GREY[1])); px.rect(u, y - 2, 1, 5, GREY[2]); }
    const s = Math.floor((w - 3) / 7), rows = Math.floor((h - 12) / s), left = x + ((w - s * 7 + 1) >> 1);
    for (let i = 0; i < rows * 7; i++) { const u = left + (i % 7) * s, v = y + 10 + Math.floor(i / 7) * s; px.rect(u, v, s - 1, s - 1, i < days ? GREY[1] : GREY[2]); if (i < days) px.line(u, v, u + s - 2, v + s - 2, GREY[0], 1); }
  };
  /** A round glass with a handle: what is under it is drawn by `inside`, in the light. */
  const glass = (x, y, r, inside = null) => {
    px.outlined(() => cap(x + r * 0.75, y + r * 0.75, 2.4, x + r * 1.55, y + r * 1.55, 2.8, BROWN[2]));
    px.outlined(() => disc(x, y, r + 1.4, STEEL[2])); disc(x, y, r - 0.6, '#eef7ff');
    inside?.();
    px.line(R(x - r * 0.6), R(y - r * 0.25), R(x - r * 0.25), R(y - r * 0.6), WHITE, 1);
  };
  const phone = (x, y, w = 22, h = 38, screen = '#dcebf7') => {
    px.outlined(() => rr(x, y, w, h, 3, '#30384c')); px.rect(x + 2, y + 1, w - 5, 1, STEEL[1]); px.rect(x + 2, y + 4, w - 4, h - 8, screen); px.rect(x + (w >> 1) - 2, y + 2, 5, 1, K);
  };

  // ---------- people ----------
  const hand = (kind, x, y, k, flip = false) => px.outlined(() => px.sprite(HANDS[kind], R(x), R(y), { s: k[1], d: k[0], l: k[2], k: k[4] }, flip));
  /** Head and shoulders are one person: the head's middle is (x, y), the jumper goes down to the bottom of the picture. */
  const torso = (x, y, c, k) => {
    px.outlined(() => px.poly([[x - 6, y + 13], [x + 6, y + 13], [x + 14, y + 16], [x + 18, y + 21], [x + 20, 66], [x - 20, 66], [x - 18, y + 21], [x - 14, y + 16]], c[1]));
    px.poly([[x + 11, y + 16], [x + 14, y + 17], [x + 17, y + 21], [x + 19, 66], [x + 13, 66]], c[0]);
    px.line(x - 15, y + 19, x - 10, y + 16, c[2], 1); px.line(x - 16, y + 21, x - 17, y + 27, c[2], 1); px.line(x - 11, y + 24, x - 12, 62, c[0], 1);
    px.outlined(() => px.rect(x - 4, y + 9, 9, 6, k[0]));
    px.rect(x - 6, y + 15, 13, 2, c[2]); px.rect(x - 5, y + 17, 11, 1, c[0]);
  };
  const CURLS = [[-8, -7, 5.3], [-4, -11, 5.3], [2, -12, 5.3], [7, -9, 5.3], [9, -4, 4.3], [-9, -3, 4.3], [0, -7, 7.4]], CROWN = [7, 5, 3, 2, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0];
  /** `cut`: short, curly, long (to the shoulders), bun, or bald (a fringe of it at the sides). `mood`: flat, smile, worry, oh. */
  const head = (x, y, k, { hair: h = HAIR.brown, cut = 'short', lx = 0, ly = 0, mood = 'flat', glasses = false, beard = false } = {}) => {
    x = R(x); y = R(y);
    if (cut === 'bun') { px.outlined(() => disc(x + 1, y - 18, 5, h[1])); px.line(x - 2, y - 20, x, y - 22, h[2], 1); }
    if (cut === 'long') { px.outlined(() => rr(x - 12, y - 10, 25, 28, 6, h[0])); px.rect(x - 11, y - 4, 3, 18, h[1]); }
    px.outlined(() => {
      px.ellipse(x - 10, y + 2, 2, 3, k[1]); px.ellipse(x + 10, y + 2, 2, 3, k[0]);
      if (cut === 'curly') CURLS.forEach((q) => disc(x + q[0], y + q[1], q[2], h[1]));
      else if (cut === 'bald') rr(x - 9, y - 13, 19, 14, 6, k[1]);
      else { CROWN.forEach((v, i) => px.rect(x - 11 + v, y - 15 + i, 23 - 2 * v, 1, h[1])); px.rect(x - 1, y - 16, 5, 1, h[1]); }
      rr(x - 9, y - 9, 19, 21, 6, k[0]);
    });
    rr(x - 9, y - 9, 17, 20, 6, k[1]); px.rect(x - 11, y + 2, 1, 2, k[0]); px.rect(x - 8, y - 5, 16, 1, k[0]);
    if (cut === 'curly') {
      px.rect(x - 9, y - 10, 19, 4, h[1]); [-7, -2, 3, 7].forEach((a) => disc(x + a, y - 7, 2.3, h[1])); disc(x + 8, y - 9, 3.3, h[0]); disc(x + 10, y - 4, 2.3, h[0]);
      [[-8, -9], [-4, -13], [1, -14], [-3, -8], [3, -9]].forEach((q) => { px.rect(x + q[0], y + q[1], 3, 1, h[2]); px.set(x + q[0] - 1, y + q[1] + 1, h[2]); });
    } else if (cut === 'bald') {
      px.rect(x - 8, y - 12, 15, 8, k[1]); px.rect(x - 5, y - 11, 6, 1, k[2]); px.rect(x - 7, y - 9, 2, 2, k[2]);
      px.outlined(() => { px.rect(x - 11, y - 5, 3, 7, h[1]); px.rect(x + 9, y - 5, 3, 7, h[0]); }); px.rect(x - 11, y - 5, 1, 5, h[2]);
    } else {
      px.rect(x - 9, y - 10, 19, 5, h[1]); px.rect(x - 10, y - 5, 4, 2, h[1]); px.rect(x - 10, y - 3, 2, 2, h[1]); px.rect(x - 2, y - 5, 5, 1, h[1]); px.rect(x + 6, y - 12, 3, 2, h[0]); px.rect(x + 7, y - 10, 4, 7, h[0]); px.rect(x + 9, y - 3, 2, 2, h[0]);
      px.line(x - 8, y - 8, x - 3, y - 13, h[2], 1); px.line(x - 7, y - 7, x - 4, y - 10, h[2], 1); px.line(x - 2, y - 8, x + 2, y - 12, h[2], 1); px.line(x + 2, y - 6, x + 6, y - 10, h[0], 1);
    }
    px.rect(x - 8, y, 1, 4, k[2]); px.rect(x - 7, y + 5, 3, 2, k[3]); px.rect(x + 4, y + 5, 3, 2, k[3]); px.rect(x - 1, y + 1, 1, 3, k[2]); px.rect(x - 1, y + 4, 3, 1, k[0]); px.set(x + 1, y + 3, k[0]);
    if (beard) { px.outlined(() => px.poly([[x - 9, y + 5], [x + 9, y + 5], [x + 8, y + 11], [x + 4, y + 14], [x - 4, y + 14], [x - 8, y + 11]], h[1]), h[0]); px.rect(x - 4, y + 5, 9, 1, h[2]); }
    const blink = S % 3.3 > 3.12;
    for (const e of [-6, 3]) {
      if (mood === 'smile') { px.rect(x + e + 1, y, 2, 1, K); px.set(x + e, y + 1, K); px.set(x + e + 3, y + 1, K); }
      else if (blink) px.rect(x + e, y + 1, 4, 1, K);
      else { px.rect(x + e, y - 2, 4, 1, K); px.rect(x + e, y - 1, 4, 4, WHITE); px.rect(x + e + 1 + lx, y + ly, 2, 3, K); }
    }
    const b = cut === 'bald' ? h[0] : h === HAIR.grey ? GREY[0] : h[0];
    if (mood === 'worry') { px.rect(x - 7, y - 3, 2, 1, b); px.rect(x - 5, y - 4, 2, 1, b); px.rect(x + 6, y - 3, 2, 1, b); px.rect(x + 4, y - 4, 2, 1, b); }
    else { const up = mood === 'oh' ? 1 : 0; px.rect(x - 6, y - 4 - up, 4, 1, b); px.rect(x + 3, y - 4 - up, 4, 1, b); }
    if (glasses) for (const e of [-7, 2]) { px.rect(x + e, y - 3, 6, 1, K); px.rect(x + e, y + 3, 6, 1, K); px.rect(x + e, y - 3, 1, 7, K); px.rect(x + e + 5, y - 3, 1, 7, K); }
    if (glasses) px.rect(x - 1, y - 1, 3, 1, K);
    if (mood === 'smile') { px.rect(x - 4, y + 6, 9, 2, K); px.rect(x - 3, y + 8, 7, 1, K); px.rect(x - 2, y + 9, 5, 1, K); px.rect(x - 3, y + 7, 7, 1, WHITE); px.rect(x - 2, y + 8, 5, 1, RED[1]); }
    else if (mood === 'oh') { px.rect(x - 1, y + 7, 4, 4, K); px.rect(x, y + 9, 2, 1, RED[1]); }
    else if (mood === 'worry') { px.rect(x - 2, y + 7, 5, 1, k[4]); px.set(x - 3, y + 8, k[4]); px.set(x + 3, y + 8, k[4]); }
    else px.rect(x - 3, y + 8, 7, 1, beard ? k[3] : k[4]);
  };
  /** A bent arm from shoulder to elbow to wrist, with a cuff; the hand is drawn by whoever asks. */
  const arm = (sx, sy, ex, ey, wx, wy, c) => {
    px.outlined(() => limb(sx, sy, 4, ex, ey, 4.2, c)); px.outlined(() => limb(ex, ey, 4.2, wx, wy, 3.8, c));
    const dx = wx - ex, dy = wy - ey, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, q = (a, b) => [wx - uy * a + ux * b, wy + ux * a + uy * b];
    px.outlined(() => px.poly([q(-5, -1.5), q(5, -1.5), q(5, 1.5), q(-5, 1.5)], c[2])); px.poly([q(1.5, -1.5), q(5, -1.5), q(5, 1.5), q(1.5, 1.5)], c[1]);
  };
  /** Both hands holding something `w` wide by its sides, its middle at x, the hands' tops at y, for somebody whose shoulders are at (x, sy). */
  const holding = (x, sy, y, w, c, k) => {
    px.outlined(() => limb(x - 17, sy, 4.6, x - (w >> 1) - 3, y + 8, 4, c)); px.outlined(() => limb(x + 17, sy, 4.6, x + (w >> 1) + 3, y + 8, 4, c));
    return () => { hand('g', x - (w >> 1) - 5, y, k); hand('g', x + (w >> 1) - 1, y, k, true); };
  };
  /** Somebody on the phone: it is at the ear on the side `flip` says, with the hand and arm that hold it there. */
  const calling = (x, y, c, k, flip = false) => {
    const d = flip ? -1 : 1, u = x + 12 * d;
    px.outlined(() => limb(x + 19 * d, y + 30, 4.4, u + 3 * d, y + 14, 3.8, c));
    px.outlined(() => rr(u - 2, y - 6, 5, 15, 2, '#30384c')); px.rect(u - 1, y - 5, 1, 12, STEEL[1]);
    hand('f', flip ? u - 4 : u, y + 5, k, flip);
  };
  return { S, R, calling, disc, rr, cap, limb, arrow, cross, tick, big, wide, room, table, coin, stack, lines, letter, envelope, calendar, glass, phone, hand, torso, head, arm, holding };
}
