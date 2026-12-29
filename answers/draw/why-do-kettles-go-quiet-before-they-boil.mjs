// "Why do kettles go quiet before they boil?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do kettles go quiet before they boil?', title = 'WHY SO QUIET?';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'The noise is bubbles collapsing in cooler water. Just before a kettle boils, the water is hot all through, so they reach the top instead, and it goes quiet.',
  'At first, only water near the hot base makes bubbles. The water above is cooler, so those bubbles shrink and collapse.',
  'Each collapse makes a tiny shock in the water, like a little tap. Millions together sound like singing, then rumbling.',
  'As more water warms, bubbles rise farther before collapsing. Soon almost all the water is near 100 Celsius, which is 212 Fahrenheit.',
  'Then a bubble can rise all the way without collapsing. With far fewer collapses, the noise suddenly drops.',
  'At a rolling boil, big bubbles burst at the surface and steam escapes. You can still hear that, but it\'s a much softer sound.'
];
export const seconds = [6.9, 7.4, 7, 8.3, 6.9, 7.2];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const ST = '#c9d1da', ST1 = '#eef2f6', ST2 = '#97a3b1', DK = '#2f3642', DK2 = '#454e5d';
  const COOL = '#4a97d6', WARM = '#f0a07c', HOT = '#ff7a2f', HOT2 = '#ffc15a';
  const BUB = '#f4fbff', BUB2 = '#bfe2f5', AIR = '#eaf5fa', SOUND = '#7a3fb0', WALLC = '#f3e4c8', WALLC2 = '#e7d3ae', TOP = '#b9835a', TOP2 = '#d5a478';
  const N = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const clamp = (v) => Math.max(0, Math.min(1, v));

  function kitchen(y) { px.rect(0, 0, 107, 61, WALLC); px.rect(0, y - 12, 107, 1, WALLC2); px.rect(0, y, 107, 61 - y, TOP); px.rect(0, y, 107, 1, TOP2); }

  function bubble(x, y, r) {
    x = R(x); y = R(y);
    if (r < 1) { px.set(x, y, BUB); return; }
    if (r < 2) { px.rect(x, y, 2, 2, BUB); return; }
    r = R(r); if (r < 3) { px.rect(x - 1, y - 2, 3, 5, BUB); px.rect(x - 2, y - 1, 5, 3, BUB); px.rect(x, y, 2, 2, BUB2); return; }
    px.ellipse(x, y, r, r, BUB); px.ellipse(x, y, r - 1, r - 1, BUB2); px.ellipse(x + 1, y + 1, r - 2, r - 2, '#a9d6ef'); px.rect(x - R(r * 0.5), y - R(r * 0.5), Math.max(2, r >> 1), Math.max(1, r >> 3), '#ffffff'); px.set(x - R(r * 0.5), y - R(r * 0.5) + 1, '#ffffff');
  }
  function crack(x, y, r) {   // where a bubble shut: four short strokes flying off
    x = R(x); y = R(y); const c = '#ffffff', L = Math.max(1, R(r * 0.6));
    px.line(x - r - L, y - r - L, x - r, y - r, c); px.line(x + r, y - r, x + r + L, y - r - L, c); px.line(x - r - L, y + r + L, x - r, y + r, c); px.line(x + r, y + r, x + r + L, y + r + L, c);
  }
  // sound leaving the kettle: curved lines, as many and as thick as it is loud (0 to 1)
  function sound(cx, cy, loud, side, r0) {
    for (let k = 0; k < 3; k++) {
      const on = clamp(loud * 3.2 - k); if (on < 0.15) continue;
      const r = r0 + k * 5 + ((sec * 1.6) % 1) * 1.5, span = 0.55, w = on > 0.6 ? 2 : 1;
      for (let a = -span; a <= span; a += 0.02) px.rect(R(cx + side * r * Math.cos(a)), R(cy + r * 1.1 * Math.sin(a)), w, w, SOUND);
    }
  }

  const heat = (d) => d < -5 ? COOL : d < -2 ? '#6c9ccb' : d < 1 ? '#959fbb' : d < 4 ? '#c19fa6' : d < 8 ? '#e49f88' : WARM;   // cool to hot, d rows into the hot water

  // ---------- one kettle in every scene, its side cut open: water, and the hot plate under it ----------
  const CX = 49;
  function kettle(yt, yb, o) {
    const half = (y) => R(23 + 8 * (y - yt) / (yb - yt)), wt = yt + 8;   // the water's top
    px.outlined(() => px.poly([[CX - 20, yt + 4], [CX - 37, yt - 3], [CX - 41, yt], [CX - 27, yt + 18]], ST));   // the spout
    px.poly([[CX - 24, yt + 5], [CX - 37, yt - 2], [CX - 38, yt - 1], [CX - 25, yt + 8]], ST1);
    px.outlined(() => {   // the handle
      px.rect(CX + 22, yt + 1, 22, 6, DK); px.rect(CX + 39, yt + 1, 6, 27, DK); px.rect(CX + 27, yt + 24, 18, 5, DK);
    });
    px.rect(CX + 24, yt + 2, 19, 1, DK2); px.rect(CX + 40, yt + 3, 1, 22, DK2);
    const up = o.lid || 0;
    px.outlined(() => { px.rect(CX - 4, yt - 8 - up, 9, 4, DK); px.rect(CX - 19, yt - 4 - up, 39, 4, ST); px.rect(CX - 15, yt - 5 - up, 31, 1, ST); });
    px.rect(CX - 17, yt - 4 - up, 30, 1, ST1); px.rect(CX - 3, yt - 7 - up, 5, 1, DK2); px.rect(CX - 19, yt - 1 - up, 39, 1, ST2);
    px.outlined(() => { for (let y = yt; y <= yb; y++) px.rect(CX - half(y), y, 2 * half(y) + 1, 1, ST); });
    for (let y = yt; y <= yb; y++) { px.rect(CX - half(y), y, 2, 1, ST1); px.rect(CX + half(y) - 1, y, 2, 1, ST2); }
    px.rect(CX - 23, yt, 46, 1, ST1);
    // cut away
    const inX = (y) => half(y) - 5, warm = o.warm;   // warm: how far up the hot water has come, 0 to 1
    const line = (x) => yb - 4 - (yb - 4 - wt) * warm - (warm >= 1 ? 12 : 0) + Math.sin(x * 0.16 + sec * 0.9) * 1.2;
    for (let y = yt + 4; y <= yb - 4; y++) for (let x = CX - inX(y) - 1; x <= CX + inX(y) + 1; x++) {
      const edge = x === CX - inX(y) - 1 || x === CX + inX(y) + 1 || y === yt + 4, surf = wt + (o.heave || 0) * Math.sin(x * 0.42 + sec * 2.1);
      px.set(x, y, edge ? K : y < surf - 0.5 ? AIR : y < surf + 0.5 ? '#ffffff' : heat(y - line(x)));
    }
    // the plate under the water, glowing
    const g = Math.sin(sec * 1.2) > 0 ? HOT2 : '#ffb04a';
    px.rect(CX - inX(yb - 4) - 1, yb - 4, 2 * inX(yb - 4) + 3, 1, K); px.rect(CX - inX(yb - 4), yb - 3, 2 * inX(yb - 4) + 1, 2, HOT); px.rect(CX - inX(yb - 4) + 3, yb - 3, 2 * inX(yb - 4) - 5, 1, g);
    px.outlined(() => px.rect(CX - 34, yb + 2, 69, 4, DK)); px.rect(CX - 32, yb + 2, 65, 1, DK2);
    return { half, inX, wt, base: yb - 5 };
  }
  // bubbles leaving the plate; reach 0 to 1 is how far up they get before they shut, and past 1 they come out at the top
  function bubbles(k, n, reach, size, speed) {
    for (let i = 0; i < n; i++) {
      const u = (sec * speed * (0.85 + N(i, 3) * 0.3) + N(i, 1)) % 1, w = k.inX(k.base) - size - 1, x0 = CX - w + ((i * 3) % n + 0.5) / n * 2 * w, out = reach >= 1;
      const far = (k.base - k.wt) * (out ? 1 : reach * (0.8 + N(i, 4) * 0.2)), r = size * (0.7 + N(i, 5) * 0.3);
      if (out) { const y = k.base - r - u * (far - r), rr = r * Math.min(1, 0.35 + u * 0.9); if (u < 0.94) bubble(x0 + Math.sin(u * 9 + i) * 1.2, y, rr); else { px.line(R(x0 - rr - 1), k.wt - 2, R(x0 - rr), k.wt - 1, '#ffffff'); px.line(R(x0 + rr), k.wt - 1, R(x0 + rr + 1), k.wt - 2, '#ffffff'); } continue; }
      const up = clamp((u - 0.24) / 0.4), y = k.base - r * 0.7 - up * up * (3 - 2 * up) * Math.max(0, far - r);   // it swells on the hot plate, lets go, climbs, and shuts
      if (u < 0.24) bubble(x0, y, r * (0.35 + 0.65 * u / 0.24)); else if (u < 0.6) bubble(x0, y, r); else if (u < 0.76) bubble(x0, y, r * (1 - (u - 0.6) / 0.16)); else if (u < 0.92) crack(x0, y, size > 3 ? 2 : 1);
    }
  }
  function steam(x, y, dx, amount) {   // soft puffs, leaving
    const puffs = [];
    for (let i = 0; i < 5; i++) { const u = (sec * 0.28 + i / 5) % 1; if (amount < 0.3 || u > amount) continue; const r = 2 + u * 4, a = R(x + dx * u * 20 + Math.sin(u * 5 + i) * 1.5), b = R(y - u * 7); puffs.push([a, b, R(r)]); }
    for (const [a, b, r] of puffs) px.ellipse(a, b, r + 1, r + 1, '#a9b6c4'); for (const [a, b, r] of puffs) px.ellipse(a, b, r, r, '#ffffff'); for (const [a, b, r] of puffs) if (r > 3) px.ellipse(a + 1, b + 1, r - 2, r - 2, '#e9eff4');
  }

  if (scene === 0) {
    // from noisy, with bubbles that shut half way, to quiet, with bubbles that reach the top
    const s = E(0.35, 0.72);
    px.rect(0, 0, 107, 61, WALLC); px.rect(0, 0, 107, 17, '#5c3a78'); px.rect(0, 55, 107, 6, TOP); px.rect(0, 55, 107, 1, TOP2);
    const k = kettle(27, 53, { warm: 0.35 + 0.65 * s });
    bubbles(k, 6, s > 0.8 ? 1.2 : 0.5 + 0.4 * s, 3, 0.4);
    const loud = 1 - E(0.5, 0.75); sound(82, 40, loud, 1, 14);
    return;
  }
  if (scene === 1) {
    kitchen(53);
    const k = kettle(12, 51, { warm: 0.16 + 0.06 * E(0.2, 0.9) });
    bubbles(k, 5, 0.74, 5, 0.26); sound(82, 27, 0.3, 1, 14);
    return;
  }
  if (scene === 2) {
    // very close: one bubble shuts with a tap, then many do, and the taps go out through the kettle's side to an ear
    px.rect(0, 0, 107, 61, COOL); px.rect(0, 47, 66, 14, WARM); for (let x = 0; x < 66; x++) px.rect(x, 46 + R(Math.sin(x * 0.3 + sec) * 1), 1, 2, WARM);
    const many = E(0.42, 0.62), go = clamp(t / 0.3);
    if (t < 0.46) {
      const r = 15 * (1 - E(0.08, 0.24)), ring = clamp((t - 0.24) / 0.2);
      if (r > 0.6) { bubble(32, 27, r); if (go > 0.2 && r > 4) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const d = r + 3, x = 32 + a * d, y = 27 + b * d; px.line(R(x + a * 5), R(y + b * 5), R(x), R(y), '#ffffff', 1); for (let i = 1; i < 3; i++) { px.set(R(x + a * i + b * i), R(y + b * i + a * i), '#ffffff'); px.set(R(x + a * i - b * i), R(y + b * i - a * i), '#ffffff'); } } }
      else if (ring < 1) { for (const f of [0, 0.35]) { const q = 5 + (ring - f) * 34; if (ring > f) for (let a = 0; a < 6.283; a += 0.02) { const x = 32 + q * Math.cos(a), y = 27 + q * Math.sin(a); if (x < 65) px.set(R(x), R(y), '#ffffff'); } } if (ring < 0.5) crack(32, 27, 2); }
    }
    if (many > 0) for (let i = 0; i < 11; i++) {
      const u = (sec * 0.55 + N(i, 1)) % 1, x = R(8 + (i % 4) * 16 + N(i, 2) * 6), y = R(9 + Math.floor(i / 4) * 17 + N(i, 3) * 6); if (N(i, 6) > many) continue;
      if (u < 0.5) bubble(x, y, 6 * (1 - Math.max(0, u - 0.25) * 3.2)); else if (u < 0.85) { const q = 2 + R((u - 0.5) * 8); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) px.line(x + a * q, y + b * q, x + a * (q + 2), y + b * (q + 2), '#ffffff'); }
    }
    px.outlined(() => px.rect(66, -2, 6, 66, ST)); px.rect(66, 0, 1, 61, ST1); px.rect(71, 0, 1, 61, ST2); px.rect(73, 0, 34, 61, WALLC);
    const S = '#d79a6c', S2 = '#b87a4e', S3 = '#eebd94';   // somebody's ear, listening, with a bit of their hair and cheek
    px.outlined(() => { px.rect(101, -2, 10, 66, S); px.ellipse(99, 25, 8, 12, S); px.ellipse(100, 37, 5, 7, S); });
    px.rect(103, 6, 6, 50, S); px.ellipse(99, 25, 5, 9, S2); px.ellipse(101, 26, 4, 7, S); px.ellipse(101, 29, 2, 3, '#7a4a2c'); px.rect(94, 17, 2, 6, S3); px.outlined(() => px.poly([[92, -3], [110, -3], [110, 16], [104, 13], [96, 11]], '#33211b'));
    const loud = t < 0.46 ? (t > 0.27 && t < 0.42 ? 0.35 : 0) : many; sound(71, 27, loud, 1, 6);
    return;
  }
  if (scene === 3) {
    kitchen(53);
    const h = E(0.12, 0.8), k = kettle(12, 51, { warm: 0.25 + 0.66 * h });
    bubbles(k, 5, 0.45 + 0.45 * h, 5, 0.3);
    sound(26, 38, 1, -1, 13);
    // how hot: a thermometer beside it, almost up to the mark
    px.outlined(() => { px.rect(95, 10, 6, 35, '#ffffff'); px.ellipse(98, 47, 5, 5, '#e23b3b'); }); const top = R(39 - 24 * h);
    px.rect(97, 11, 2, 34, '#dfe6ee'); px.rect(97, top, 2, 45 - top, '#e23b3b'); px.rect(96, 45, 2, 2, '#ff9a9a'); px.rect(92, 13, 3, 1, K); px.rect(101, 13, 3, 1, K); px.label('100', 97, 5);
    return;
  }
  if (scene === 4) {
    kitchen(53);
    const s = E(0.05, 0.4), k = kettle(12, 51, { warm: 0.86 + 0.14 * s });
    bubbles(k, 5, s > 0.55 ? 1.2 : 0.86, 5, 0.32);
    const loud = 1 - E(0.45, 0.8); sound(82, 27, loud, 1, 14);
    return;
  }
  // scene 5: a full boil
  kitchen(53);
  const s = E(0.08, 0.4), k = kettle(20, 51, { warm: 1, heave: 1.6 * s, lid: s > 0.5 ? (Math.sin(sec * 7) > 0.2 ? 2 : 1) : 0 });
  for (let i = 0; i < 4; i++) {
    const u = (sec * 0.42 + [0, 0.52, 0.27, 0.78][i]) % 1, x = CX - 17 + i * 11, r = 3 + 3 * s;
    if (u < 0.7) bubble(x + Math.sin(u * 9 + i), k.base - r - (k.base - k.wt - r) * u / 0.7, r * Math.min(1, 0.4 + u)); else { const q = (u - 0.7) / 0.3, h = R(5 * Math.sin(q * Math.PI)); for (const d of [-1, 0, 1]) { px.rect(x + d * R(2 + q * 5) - 1, k.wt - 1 - h - (d ? 0 : 1), 2, 2, '#4a97d6'); px.set(x + d * R(2 + q * 5) - 1, k.wt - 1 - h - (d ? 0 : 1), '#ffffff'); } if (q < 0.5) { px.rect(x - 5, k.wt - 1, 3, 1, '#ffffff'); px.rect(x + 3, k.wt - 1, 3, 1, '#ffffff'); } }
  }
  steam(CX - 38, 14, 1.3, s); sound(82, 34, 0.3 * E(0.4, 0.6), 1, 14);
}
