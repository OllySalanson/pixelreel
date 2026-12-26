// What a film that moves all the time is drawn with (reels/<name>/draw.mjs): the grid's own px (answers/grid.mjs), and people, hats, numbers and weather for it.
// Everything is asked for by the second, `s`, so that it lands on the word it is drawn for.
export const K = '#1a1a24';
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, u) => a + (b - a) * u;
/** 0 before `from`, 1 after `to`, and eased between. */
export const ease = (s, from, to) => { const u = clamp((s - from) / (to - from)); return u * u * (3 - 2 * u); };
/** 0 before `from`, 1 after `to`, going fast and landing softly. */
export const land = (s, from, to) => 1 - (1 - clamp((s - from) / (to - from))) ** 3;
/** The same every time: a number from 0 to 1 for `n`. */
export const some = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const R = Math.round;

const DIGITS = {
  0: ['.###.', '##.##', '##.##', '##.##', '##.##', '##.##', '.###.'], 1: ['..##.', '.###.', '..##.', '..##.', '..##.', '..##.', '.####'],
  2: ['.###.', '##.##', '...##', '..##.', '.##..', '##...', '#####'], 3: ['####.', '...##', '...##', '.###.', '...##', '...##', '####.'],
  4: ['##.##', '##.##', '##.##', '#####', '...##', '...##', '...##'], 5: ['#####', '##...', '####.', '...##', '...##', '##.##', '.###.'],
  6: ['.###.', '##...', '####.', '##.##', '##.##', '##.##', '.###.'], 7: ['#####', '...##', '..##.', '..##.', '.##..', '.##..', '.##..'],
  8: ['.###.', '##.##', '##.##', '.###.', '##.##', '##.##', '.###.'], 9: ['.###.', '##.##', '##.##', '.####', '...##', '...##', '.###.'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'], ',': ['.....', '.....', '.....', '.....', '..##.', '..##.', '.##..']
};
/** A number in big figures, its middle at x and its top at y, `big` cells to a dot. */
export function number(px, text, x, y, c, big = 1, edge = K) {
  const t = String(text), w = t.length * 6 * big - big, x0 = R(x - w / 2);
  px.outlined(() => [...t].forEach((ch, n) => (DIGITS[ch] ?? []).forEach((row, j) => [...row].forEach((on, i) => { if (on === '#') px.rect(x0 + (n * 6 + i) * big, y + j * big, big, big, c); }))), edge);
}

/** A sky in bands, the top colour first, each `h` rows. */
export function bands(px, y, list) {
  for (const [h, c] of list) { px.rect(0, y, px.W, h, c); y += h; }
}

/** A mountain with snow on it: its top at x, y, down to `foot`, `half` wide each way. */
export function mountain(px, x, y, foot, half, [rock, shade, snow, cold], snowTo = 0.4) {
  for (let j = y; j <= foot; j++) {
    const u = (j - y) / (foot - y), w = half * u, zig = R(2.4 * some(j * 3.1 + x) - 1.2);
    for (let i = R(x - w); i <= x + w; i++) {
      const right = i > x + zig + (j - y) * 0.12, edge = snowTo * (0.8 + 0.07 * Math.abs(((i + R(x)) % 9 + 9) % 9 - 4) + 0.05 * Math.abs(((i + R(x)) % 5 + 5) % 5 - 2));
      px.set(i, j, u < edge ? (right ? cold : snow) : right ? shade : rock);
    }
  }
}

export const BLUE = { coat: '#2f4f9e', light: '#4d74cc', dark: '#223a78', trim: '#d8423c', legs: '#d9dbe4', legs2: '#a9adbf', hat: '#2a4488', peak: K };
/** Their friend: the grey and green of the Emperor's riflemen, and the hat with the cock's feathers. */
export const GREY = { coat: '#8fa3a6', light: '#b4c6c6', dark: '#6b7f84', trim: '#3f9a4e', legs: '#8a9ca3', legs2: '#6b7d86', hat: '#23252f', feathers: true };
const FACES = [['#f0bd95', '#d8946a', '#5b3a29'], ['#f6cda8', '#dda078', '#b5702f'], ['#e8b088', '#c98560', '#2f2320'], ['#f3c39c', '#d99770', '#8a5a36']];

/**
 * A small soldier marching, 19 cells high, his feet on y: `step` is how far through his stride (0 to 1), `way` 1 to the right.
 * `bob` his spring, `hatOff` how far his hat has flown, `arm` where his hand is: 'swing', 'wave' or 'mug'.
 */
export function soldier(px, x, y, step, { way = 1, look = 0, dress = BLUE, gun = true, pack = true, hatOff = 0, arm = 'swing', shut = false, hat = true, bow = false } = {}) {
  const [skin, dark, hair] = FACES[look % FACES.length], a = step * Math.PI * 2, up = Math.abs(Math.sin(a)) > 0.7 ? 1 : 0, X = (d) => x + way * d;
  x = R(x); y = R(y);
  const block = (d, j, w, h, c) => px.rect(way > 0 ? x + d : x - d - w + 1, y - j, w, h, c);
  px.outlined(() => {
    // the leg behind, the one in front
    const back = R(Math.sin(a + Math.PI) * 3), front = R(Math.sin(a) * 3);
    for (const [to, c] of [[back, dress.legs2], [front, dress.legs]]) {
      px.line(X(0), y - 6, X(to), y - 1, c, 2);
      block(to - 0, 1, 3, 1, '#4a3327'); block(to - 0, 0, 3, 1, K);
    }
    if (pack) { block(-5, 12 + up, 3, 5, '#8a5a34'); block(-5, 13 + up, 3, 1, '#d8c49a'); }
    if (gun) { px.line(X(-3), y - 9 - up, X(-1), y - 20 - up, '#6b4a30'); px.set(X(-1), y - 21 - up, '#9aa1b3'); px.set(X(-1), y - 22 - up, '#c9cede'); }
    block(-2, 12 + up, 5, 7, dress.coat); block(2, 12 + up, 1, 7, dress.light); block(-2, 6 + up, 5, 1, dress.dark); block(-2, 8 + up, 5, 1, '#e8dfc8');
    block(-1, 13 + up, 4, 1, dress.trim);
    // his face
    block(-2, 18 + up, 5, 5, skin); block(-2, 18 + up, 1, 4, hair); block(3, 16 + up, 1, 1, dark);
    if (look % 2) block(1, 15 + up, 2, 1, hair);
    // his arm
    if (arm === 'swing') { const h = R(Math.sin(a + Math.PI) * 3); px.line(X(0), y - 11 - up, X(h), y - 7 - up, dress.dark, 2); px.set(X(h), y - 6 - up, skin); }
    if (arm === 'wave') { const h = bow ? 4 : Math.sin(a * 2) > 0 ? 5 : 4; px.line(X(2), y - 12 - up, X(h), y - 17 - up, dress.dark, 2); px.rect(X(h), y - 20 - up, 2, 2, skin); }
    if (arm === 'mug') { px.line(X(2), y - 11 - up, X(5), y - 14 - up, dress.dark, 2); block(5, 18 + up, 3, 4, '#e9b44c'); block(5, 19 + up, 3, 1, '#fff6dd'); }
    if (hat && !hatOff) hatOn(px, x, y - 19 - up, way, dress);
  });
  px.set(X(2), y - 17 - up, shut ? dark : K);
  if (hat && hatOff) px.outlined(() => hatOn(px, x - way * hatOff, y - 21 - hatOff * 0.6, way, dress));
}

/** A small soldier's hat, its brim on y. */
export function hatOn(px, x, y, way, dress) {
  const at = (d, j, w, h, c) => px.rect(way > 0 ? x + d : x - d - w + 1, y + j, w, h, c);
  if (dress.feathers) {
    at(-3, 0, 8, 1, dress.hat); at(-1, -3, 4, 3, dress.hat); at(-1, -1, 4, 1, '#3f9a4e');
    at(-5, -4, 4, 2, '#2f6b52'); at(-6, -3, 3, 2, '#1f4a3c'); at(-4, -5, 3, 1, '#3f8a68');
  } else { at(-2, -3, 5, 3, dress.hat); at(-2, -3, 5, 1, dress.light); at(-2, -1, 5, 1, dress.trim); at(3, 0, 2, 1, dress.peak); }
}

/** Snow, falling and blown across: how `hard`, and which way the wind goes. */
export function snowfall(px, s, hard = 40, wind = -14, fall = 26, c = '#ffffff') {
  for (let i = 0; i < hard; i++) {
    const w = px.W + 6, h = px.H + 4, far = 0.6 + 0.4 * some(i + 90), x = (((some(i) * w + s * wind * far) % w) + w) % w - 3, y = ((some(i + 40) * h + s * fall * far) % h) - 2;
    px.set(x, y, c); if (i % 4 === 0) px.set(x + 1, y, c);
  }
}

/** The same tools, with everything drawn `dx` cells to the right and `dy` down: for something that comes in, or a view that moves along. */
export const moved = (px, dx, dy = 0) => ({
  ...px,
  set: (x, y, c) => px.set(x + dx, y + dy, c), rect: (x, y, w, h, c) => px.rect(x + dx, y + dy, w, h, c), ellipse: (x, y, a, b, c) => px.ellipse(x + dx, y + dy, a, b, c),
  poly: (points, c) => px.poly(points.map(([x, y]) => [x + dx, y + dy]), c), line: (x0, y0, x1, y1, c, wide) => px.line(x0 + dx, y0 + dy, x1 + dx, y1 + dy, c, wide),
  label: (text, x, y) => { const at = x + dx; if (at > 4 && at < px.W - 4) px.label(text, at, y + dy); }
});

/** A bubble with words in it, `w` cells wide, dark so that its words stand out, and its tail's end at tx, ty. */
export function bubble(px, x, y, w, text, tx, ty) {
  const at = Math.max(x - w / 2 + 4, Math.min(x + w / 2 - 4, tx)), c = '#26324a';
  px.outlined(() => { px.poly([[at - 3, y], [at + 3, y], [tx, ty]], c); px.rect(x - w / 2 + 1, y - 5, w - 2, 10, c); px.rect(x - w / 2, y - 4, w, 8, c); }, '#ffffff');
  px.label(text, x, y);
}
