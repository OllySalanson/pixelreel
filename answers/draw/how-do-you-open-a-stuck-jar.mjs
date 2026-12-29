// "How do you open a stuck jar?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How do you open a stuck jar?', title = 'STUCK JAR';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Tap the lid edge, towel grip it, then twist. Warm water or a spoon lift helps air in.',
  'As food cools, air inside shrinks, leaving lower pressure than outside. That outside air presses the lid down tight.',
  'Tap the lid rim round with a spoon. That cracks the seal, like a suction cup peeling off glass, letting air in.',
  'Wrap a tea towel round the lid and hold the jar steady. Twist the lid, not the jar, and your grip won\'t slip.',
  'Still tight? Warm the lid with warm water, then lift one edge gently with a spoon until air hisses in. If the glass chips, throw it all away.',
  'Once it pops, opening is easy, because pressure is equal inside and out. Never force a bulging lid; throw that jar away safely.'
];
export const seconds = [5.4, 7.3, 6.9, 7.1, 8.6, 7.8];

export function draw(scene, t, px) {
  const K = '#1a1a24';
  const G1 = '#ffe594', G15 = '#f9d062', G2 = '#f0b93a', G3 = '#c98a22', G4 = '#8f5c18';
  const J1 = '#f0566c', J2 = '#cc2340', J3 = '#981630';
  const A1 = '#ffffff', A2 = '#eaf6fa', A3 = '#a5cbd9', A4 = '#7fa9ba';
  const BLUE = '#1f5fd0', HEAT = '#e8702a';
  const CREAM = '#fff4d8', TAN = '#d9b98a', SEAL = '#b5533c';
  const SKIN = [
    ['#f4c7a1', '#dd9f74', '#b5744c', '#fde6d6'],
    ['#a9693f', '#8a5230', '#66391f', '#dba98a'],
    ['#d69a68', '#b87b4c', '#8f5a34', '#f3cfae']
  ];
  const SLEEVE = [
    ['#4f9d8a', '#397766', '#76bfab'],
    ['#e0a03c', '#b67a26', '#f2c26e'],
    ['#7a68b8', '#594a90', '#9f8fd4']
  ];
  const R = Math.round;
  const E = (a, b) => px.ease(a, b);
  const mod = (a, n) => ((a % n) + n) % n;
  const sec = px.seconds || 0;
  // the near edge of a round lid, seen a little from above
  const curve = dx => R(4 * Math.sqrt(Math.max(0, 1 - (dx / 30) * (dx / 30))));

  function background(counterY) {
    px.rect(0, 0, 107, 61, '#d9ebe8');
    for (let y = 20; y < counterY; y += 17) px.rect(0, y, 107, 1, '#cbe0dd');
    for (let r = 0; r < 3; r++) {
      const y = 21 + r * 17;
      for (let x = (r % 2) * 12 + 8; x < 107; x += 24) {
        if (y < counterY) px.rect(x, y, 1, Math.min(16, counterY - y), '#cbe0dd');
      }
    }
    px.rect(0, counterY, 107, 61 - counterY, '#c8986a');
    px.rect(0, counterY, 107, 1, '#e2ba8c');
  }

  function strawberry(x, y) {
    px.sprite([
      '..g.ggg.g..',
      '...ggggg...',
      '..rrgggrr..',
      '.rprrgrrrr.',
      'rprryrrryrr',
      'rrrrrrrrrrd',
      'ryrrryrrrdd',
      '.rrrrrrryd.',
      '..ryrrrdd..',
      '...rrrdd...',
      '....rdd....'
    ], x, y, { g: '#3f9a4a', r: '#e0304a', p: '#ff9aa6', y: '#ffe08a', d: '#a81c36' });
  }

  // ---------- marks ----------
  // straight up or down arrow; w is the thickness of its shaft
  function arrowV(x, tail, tip, s, w) {
    const d = tip > tail ? 1 : -1;
    for (let i = 0; i <= s; i++) px.rect(x - i, tip - d * i, 2 * i + 1, 1, BLUE);
    const a = tip - d * (s + 1);
    const half = (w - 1) / 2;
    if ((a - tail) * d >= 0) px.rect(x - half, Math.min(a, tail), w, Math.abs(a - tail) + 1, BLUE);
  }

  // moving air: dashes running along a path, with a head pointing 'left' or 'up'
  function flow(pts, p, dir) {
    if (p <= 0.02) return;
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
    const L = total * p;
    let d = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let q = 0; q <= len; q += 0.5) {
        if (d + q > L) break;
        if (mod(d + q - sec * 6, 10) < 2) continue;
        const x = a[0] + (b[0] - a[0]) * q / len;
        const y = a[1] + (b[1] - a[1]) * q / len;
        px.rect(R(x) - 1, R(y), 2, 2, BLUE);
      }
      d += len;
    }
    if (p > 0.92) {
      const e = pts[pts.length - 1];
      for (let i = 0; i <= 3; i++) {
        if (dir === 'up') px.rect(e[0] - 1 - i, e[1] + i, 2 * i + 2, 1, BLUE);
        else px.rect(e[0] - 3 + i, e[1] - i, 1, 2 * i + 2, BLUE);
      }
    }
  }

  function heat(x, yBottom, h) {
    if (h < 4) return;
    for (let i = 0; i < h; i++) {
      px.rect(x + R(Math.sin(i * 0.7 + sec * 2) * 1.3), yBottom - i, 2, 1, HEAT);
    }
  }

  // short strokes in the air round the place where the spoon lands
  function tapMarks(x, y) {
    px.line(x - 10, y - 4, x - 14, y - 6, K);
    px.line(x - 9, y - 8, x - 12, y - 12, K);
    px.line(x + 4, y + 4, x + 8, y + 5, K);
    px.line(x + 4, y + 7, x + 7, y + 10, K);
  }

  // the turning arrow, lying on the side of the lid itself
  function turnArrow(x, T, p) {
    if (p <= 0.05) return;
    const end = -27 + R(19 * p);
    px.outlined(() => {
      for (let dx = -27; dx <= end; dx++) px.rect(x + dx, T + 3 + curve(dx), 1, 3, '#ffffff');
      const yc = T + 4 + curve(end);
      for (let i = 0; i <= 4; i++) px.rect(x + end + i, yc - (4 - i), 1, 2 * (4 - i) + 1, '#ffffff');
    });
  }

  // ---------- the jar: one body for every scene ----------
  const TAB = [27, 30, 32, 33, 34];
  const bodyW = (u, neck) => u < 16 ? neck : u < 21 ? TAB[u - 16] : 35;

  function blob(x, y, c) {
    px.rect(x, y + 1, 4, 2, c);
    px.rect(x + 1, y, 2, 4, c);
  }

  function jarBody(cx, T0, jam, round) {
    for (let y = T0 + 16; y < 61; y++) {
      const u = y - T0, h = bodyW(u, 24) - 3;
      if (u < 18) px.rect(cx - h, y, 2 * h + 1, 1, A2);
      else {
        px.rect(cx - h, y, 2 * h + 1, 1, jam);
        px.rect(cx + h - 5, y, 6, 1, J3);
      }
      px.set(cx - h - 2, y, A1);
      px.set(cx + h + 3, y, A4);
    }
    // top of the jam: a round surface seen through the glass, or a cut edge
    if (round) px.ellipse(cx, T0 + 18, 28, 3, J1);
    else px.rect(cx - 29, T0 + 18, 59, 1, J1);
    px.rect(cx - 29, T0 + 22, 2, 10, '#f9b3bc');
    px.rect(cx - 29, T0 + 34, 2, 3, '#f9b3bc');
    blob(cx + 19, T0 + 25, J1);
    blob(cx - 23, T0 + 31, J3);
    blob(cx + 21, T0 + 36, J1);
    px.rect(cx - 15, T0 + 20, 31, 16, TAN);
    px.rect(cx - 14, T0 + 21, 29, 14, CREAM);
    strawberry(cx - 5, T0 + 22);
  }

  // whole jar, seen a little from above, with a round open mouth
  function jarFront(cx, T0) {
    px.outlined(() => {
      px.ellipse(cx, T0 + 2, 24, 6, A3);
      for (let y = T0 + 2; y < 63; y++) {
        const h = bodyW(y - T0, 24);
        px.rect(cx - h, y, 2 * h + 1, 1, A3);
      }
    });
    px.rect(cx - 21, T0 + 3, 43, 13, A2);
    jarBody(cx, T0, J2, true);
    // screw thread on the neck
    for (let dx = -21; dx <= 21; dx++) {
      const c = R(5 * Math.sqrt(1 - (dx / 24) * (dx / 24)));
      px.set(cx + dx, T0 + 5 + c, A4);
      px.set(cx + dx, T0 + 9 + c, A4);
    }
    // the mouth: a ring of glass, and the clear back wall inside it
    px.ellipse(cx, T0 + 2, 24, 6, A3);
    px.ellipse(cx, T0 + 2, 23, 5, A1);
    px.ellipse(cx, T0 + 2, 20, 4, K);
    px.ellipse(cx, T0 + 2, 19, 3, A4);
    // the jam, down inside it
    px.ellipse(cx, T0 + 3, 17, 2, "#c4213c");
    px.rect(cx - 9, T0 + 3, 6, 1, "#f07a8a");
  }

  function lidFront(x, T, off, dent) {
    px.outlined(() => {
      px.ellipse(x, T, 30, 4, G1);
      for (let dx = -30; dx <= 30; dx++) {
        const c = curve(dx);
        px.rect(x + dx, T, 1, 11 + c, dx >= 21 ? G3 : G2);
      }
    });
    for (let k = 0; k < 28; k++) {
      const a = k * Math.PI / 14 + off;
      if (Math.cos(a) > 0.12) {
        const dx = R(30 * Math.sin(a));
        px.rect(x + dx, T + curve(dx) + 3, 1, 6, dx >= 21 ? G4 : G3);
      }
    }
    for (let dx = -23; dx <= -20; dx++) px.rect(x + dx, T + curve(dx) + 2, 1, 7, G1);
    for (let dx = -30; dx <= 30; dx++) px.set(x + dx, T + curve(dx) + 10, dx >= 21 ? G4 : G3);
    px.ellipse(x, T, 30, 4, G1);
    px.ellipse(x, T, 26, 3, G15);
    if (dent) {
      // the middle is sucked down: shade on the near-light side, light on the far
      px.ellipse(x, T, 20, 2, G3);
      px.ellipse(x + 2, T + 1, 16, 1, G2);
    } else {
      px.ellipse(x - 4, T - 1, 14, 1, G1);
    }
  }

  // tea towel wrapped round the SIDE of the lid; wrap 0..1 runs right to left.
  // The gold rim of the lid stays in sight below it.
  function towel(x, T, off, wrap, tail) {
    const W1 = '#6fc2a6', W2 = '#4f9f86', W3 = '#93d8c0', WH = '#f4fff9';
    const lo = R(18 - 50 * wrap);
    px.outlined(() => {
      if (tail > 0) {
        px.poly([[x + 27, T + 4], [x + 33, T + 3], [x + 39, T + 16], [x + 33, T + 20], [x + 28, T + 9]], W2);
        px.line(x + 33, T + 17, x + 37, T + 14, WH);
        px.line(x + 32, T + 7, x + 35, T + 15, W1);
      } else {
        const q = x + lo + 32;
        px.poly([[q - 27, T + 4], [q - 33, T + 3], [q - 39, T + 16], [q - 33, T + 20], [q - 28, T + 9]], W1);
        px.line(q - 33, T + 17, q - 37, T + 14, WH);
        px.line(q - 32, T + 7, q - 35, T + 15, W2);
      }
      for (let dx = lo; dx <= 32; dx++) {
        const c = curve(dx);
        const top = T + c - 1 + (Math.abs(dx) > 30 ? 1 : 0);
        const w = Math.sin((dx - off) * 0.5);
        const bot = T + 7 + c + (w > 0.5 ? 1 : 0);
        const base = dx > 20 ? W2 : w > 0.75 ? W3 : W1;
        px.rect(x + dx, top, 1, bot - top + 1, base);
        if (mod(dx - R(off), 9) === 0) px.rect(x + dx, top, 1, bot - top + 1, WH);
        px.set(x + dx, top + 2, WH);
        px.set(x + dx, T + 6 + c, WH);
      }
    });
  }

  // a hand laid over the lid from above, arm going off to the right
  function handTop(hx, y, sk, sl) {
    const s = SKIN[sk], c = SLEEVE[sl];
    const right = Math.max(110, hx + 62);
    px.outlined(() => {
      px.rect(hx + 5, y - 8, 26, 9, s[0]);
      px.rect(hx + 5, y - 1, 26, 2, s[1]);
      px.rect(hx + 30, y - 9, right - hx - 30, 12, c[0]);
      px.rect(hx + 30, y, right - hx - 30, 3, c[1]);
      px.rect(hx + 28, y - 9, 3, 12, c[2]);
      px.ellipse(hx, y - 3, 14, 6, s[0]);
      px.ellipse(hx + 6, y, 7, 2, s[1]);
      const len = [10, 12, 12, 10];
      for (let i = 0; i < 4; i++) {
        const fx = hx - 12 + i * 6, l = len[i];
        px.rect(fx, y - 3, 5, l, s[0]);
        px.rect(fx + 4, y - 3, 1, l, s[1]);
        px.rect(fx + 1, y - 3 + l, 3, 1, s[1]);
        px.rect(fx + 1, y - 3 + l - 3, 3, 2, s[3]);
        px.rect(fx + 1, y - 3, 3, 1, s[1]);
      }
    });
    for (let i = 0; i < 3; i++) px.rect(hx - 7 + i * 6, y - 3, 1, 7, s[2]);
  }

  // a hand holding the jar's body, arm coming from the left
  function handHold(x, y, sk, sl) {
    const s = SKIN[sk], c = SLEEVE[sl];
    px.outlined(() => {
      px.rect(x - 16, y + 4, 14, 11, s[0]);
      px.rect(x - 16, y + 12, 14, 3, s[1]);
      px.rect(x - 60, y + 2, 46, 15, c[0]);
      px.rect(x - 60, y + 13, 46, 4, c[1]);
      px.rect(x - 15, y + 2, 3, 15, c[2]);
      px.ellipse(x - 1, y + 9, 8, 9, s[0]);
      px.ellipse(x - 1, y + 15, 5, 3, s[1]);
      const len = [17, 20, 20, 16];
      for (let i = 0; i < 4; i++) {
        const fy = y + i * 5, l = len[i];
        px.rect(x, fy, l, 4, s[0]);
        px.rect(x, fy + 3, l, 1, s[1]);
        px.rect(x + l, fy + 1, 1, 2, s[1]);
        px.rect(x + l - 3, fy + 1, 2, 2, s[3]);
      }
    });
    for (let i = 0; i < 3; i++) px.rect(x, y + 4 + i * 5, 6, 1, s[2]);
  }

  // spoon with its bowl at bx,by and its handle running to the hand
  function spoon(bx, by, hx, hy, ry) {
    px.outlined(() => {
      px.line(bx + 5, by, hx + 5, hy, '#c3ced9', 3);
      px.ellipse(bx, by, 6, ry, '#eef3f7');
    });
    px.ellipse(bx + 1, by + 1, 3, Math.max(1, ry - 2), '#aab7c5');
    px.rect(bx - 3, by - 1, 3, 1, '#ffffff');
  }

  // a fist round a handle, arm going off to the right
  function fist(hx, hy, sk, sl) {
    const s = SKIN[sk], c = SLEEVE[sl];
    px.outlined(() => {
      px.rect(hx + 11, hy - 4, 9, 9, s[0]);
      px.rect(hx + 11, hy + 3, 9, 2, s[1]);
      px.rect(hx + 18, hy - 5, 50, 12, c[0]);
      px.rect(hx + 18, hy + 4, 50, 3, c[1]);
      px.rect(hx + 17, hy - 5, 3, 12, c[2]);
      px.ellipse(hx + 8, hy, 8, 6, s[1]);
      for (let i = 0; i < 4; i++) {
        const fx = hx + i * 4;
        px.rect(fx, hy - 3, 3, 9, s[0]);
        px.rect(fx + 2, hy - 2, 1, 8, s[1]);
        px.rect(fx + 3, hy - 3, 1, 9, s[2]);
      }
      px.ellipse(hx + 4, hy - 4, 6, 2, s[0]);
      px.rect(hx, hy - 2, 9, 1, s[2]);
      px.rect(hx - 1, hy - 5, 2, 1, s[3]);
    });
  }

  // ---------- the same jar, its lid and neck cut open ----------
  // dip: how far the middle is pushed in. lift: how far the right edge is bent up
  function lidY(dx, dip, lift) {
    const q = dx / 18;
    const d = Math.abs(dx) < 18 ? (1 - q * q) * dip : 0;
    let s = Math.max(0, Math.min(1, (dx - 8) / 12));
    s = s * s * (3 - 2 * s);
    return R(d - lift * s);
  }

  function jarSection(cx, T, hot, dip, lift) {
    const jam = hot > 0.66 ? '#e8562e' : hot > 0.33 ? '#da3a36' : J2;
    px.outlined(() => {
      for (let y = T + 8; y < 63; y++) {
        const h = bodyW(y - T, 23);
        px.rect(cx - h, y, 2 * h + 1, 1, A3);
      }
    });
    // the air space, right up to the underside of the lid
    for (let dx = -19; dx <= 19; dx++) {
      const top = T + lidY(dx, dip, lift) + 2;
      px.rect(cx + dx, top, 1, T + 16 - top, A2);
    }
    px.rect(cx - 22, T + 8, 1, 8, A1);
    px.rect(cx + 23, T + 8, 1, 8, A4);
    jarBody(cx, T, jam, false);
  }

  // seal: thickness of the soft ring on the right, 4 when it is stuck to the glass
  function lidSection(cx, T, dip, lift, seal) {
    px.outlined(() => {
      for (let dx = -30; dx <= 30; dx++) {
        const x = cx + dx, y = T + lidY(dx, dip, lift), a = Math.abs(dx);
        px.rect(x, y, 1, 3, G2);
        if (a >= 19 && a <= 25) px.rect(x, y + 3, 1, dx > 0 ? seal : 4, SEAL);
        if (a >= 28) {
          px.rect(x, y + 3, 1, 8, dx === -30 ? G1 : dx === 30 ? G3 : G2);
          px.set(x, y + 10, G3);
        }
        px.set(x, y, G1);
        if (a < 28) px.set(x, y + 2, G3);
      }
    });
  }

  // ================= scenes =================
  if (scene === 0) {
    const cx = 44, T0 = 31;
    const tw = E(0.44, 0.62);
    const T = T0 - R(5 * tw);
    background(57);
    jarFront(cx, T0);
    lidFront(cx, T, 0.5 * tw, t < 0.46);
    if (t < 0.28) {
      // the spoon lands on the rim, twice
      const out = R(E(0.17, 0.27) * 50);
      const r = t < 0.18 ? Math.abs(Math.sin(Math.PI * t / 0.09)) * 4 : 4 * E(0.17, 0.2);
      if (r < 1.8 && out === 0) tapMarks(cx + 30, T);
      const by = R(T - 3 - r), hy = R(T - 7 - r * 0.3);
      spoon(cx + 30 + out, by, 88 + out, hy, 4);
      fist(88 + out, hy, 2, 2);
    }
    if (t > 0.18) {
      const slide = R((1 - E(0.18, 0.31)) * 80);
      towel(cx + slide, T, 11 * tw, E(0.24, 0.42), -1);
      turnArrow(cx, T, tw);
      handTop(cx + slide + 1 + R(11 * tw), T + 2, 2, 2);
    }
    // air comes in from the side and turns up under the edge of the lid
    flow([[100, 44], [cx + 30, 44], [cx + 30, 39]], E(0.64, 0.8), 'up');
    if (t > 0.68) px.label('air', 93, 37);
    return;
  }

  if (scene === 1) {
    const cx = 53, T = 24;
    const cool = E(0.03, 0.42);
    const press = E(0.38, 0.8);
    const dip = 5 * press;
    background(57);
    const h = R(24 * (1 - cool));
    heat(4, 51, h);
    heat(10, 48, h);
    heat(95, 48, h);
    heat(101, 51, h);
    jarSection(cx, T, 1 - cool, dip, 0);
    lidSection(cx, T, dip, 0, 4);
    const bob = R(0.5 + 0.5 * Math.sin(sec * 2.5));
    // outside air: always just as strong
    for (let i = -2; i <= 2; i++) {
      const dx = i * 12;
      const tip = T + lidY(dx, dip, 0) - 3 - bob;
      arrowV(cx + dx, tip - 13, tip, 4, 3);
    }
    // inside air: the push gets thin and weak as it cools
    const s = cool < 0.35 ? 4 : cool < 0.75 ? 3 : 2;
    const w = cool < 0.75 ? 3 : 1;
    const tip = T + 5 + R(4 * cool);
    for (let i = -1; i <= 1; i++) arrowV(cx + i * 11, T + 16, tip, s, w);
    px.label('air', 13, 12);
    return;
  }

  if (scene === 2) {
    const cx = 36, T = 24;
    const crack = E(0.35, 0.44);
    const dip = 5 * (1 - E(0.7, 0.82));
    background(57);
    jarSection(cx, T, 0, dip, 0);
    // the edge stays down; only the soft ring lets go of the glass
    lidSection(cx, T, dip, 0, R(4 - 3 * crack));
    flow([
      [100, T + 13], [cx + 26, T + 13], [cx + 26, T + 5], [cx + 19, T + 5],
      [cx + 13, T + 12], [cx + 3, T + 12]
    ], E(0.46, 0.68), 'left');
    // three taps, each landing on the rim; the last one stays there
    const r = t < 0.36 ? Math.abs(Math.sin(Math.PI * t / 0.12)) * 7 : 0;
    const by = R(T - 3 - r), hy = R(T - 8 - r * 0.4);
    if (r < 2) tapMarks(cx + 30, T);
    spoon(cx + 30, by, 86, hy, 4);
    fist(86, hy, 0, 0);
    if (t > 0.48) px.label('air', 92, 31);
    return;
  }

  if (scene === 3) {
    const cx = 55, T0 = 16;
    const tw = E(0.5, 0.78);
    const T = T0 - R(4 * tw);
    background(56);
    jarFront(cx, T0);
    lidFront(cx, T, 0.5 * tw, t < 0.52);
    const slide = R((1 - E(0.0, 0.16)) * 75);
    towel(cx + slide, T, 11 * tw, E(0.12, 0.33), 1);
    turnArrow(cx, T, tw);
    handTop(cx + slide + 1 + R(11 * tw), T + 2, 1, 1);
    const come = R((1 - E(0.28, 0.45)) * 48);
    handHold(19 - come, 39, 1, 1);
    return;
  }

  if (scene === 4) {
    const cx = 36, T = 24;
    const lev = E(0.48, 0.62);
    const dip = 5 * (1 - E(0.73, 0.84)), lift = 4 * lev;
    background(57);
    jarSection(cx, T, 0, dip, lift);
    lidSection(cx, T, dip, lift, 4);

    // warm water from the kitchen tap
    if (t < 0.42) {
      const start = E(0.0, 0.07), stop = E(0.34, 0.41);
      const sx = 31, y0 = 13, yEnd = T + lidY(sx + 3 - cx, dip, lift) - 1;
      const a = R(y0 + (yEnd - y0) * stop), b = R(y0 + (yEnd - y0) * start);
      if (b > a) {
        px.rect(sx, a, 6, b - a + 1, '#8fd3ee');
        px.rect(sx + 1, a, 2, b - a + 1, '#dff5ff');
        px.rect(sx + 5, a, 1, b - a + 1, '#5fb0d6');
        for (let y = a; y <= b; y++) {
          if (mod(y - R(sec * 10), 7) < 2) px.set(sx + 3, y, '#dff5ff');
        }
      }
      const spread = R(33 * E(0.06, 0.16));
      if (spread > 3 && stop < 1) {
        for (let dx = -30; dx <= 30; dx++) {
          if (Math.abs(dx + 2) > spread) continue;
          const y = T + lidY(dx, dip, lift);
          px.rect(cx + dx, y - 2, 1, 2, '#8fd3ee');
          if (mod(dx + R(sec * 6), 9) < 3) px.set(cx + dx, y - 2, '#dff5ff');
        }
      }
      const run = R(13 * E(0.12, 0.2) * (1 - stop));
      if (run > 0) {
        for (const x of [cx - 34, cx + 32]) {
          px.rect(x, T - 1, 3, run, '#8fd3ee');
          px.rect(x + 1, T - 1, 1, run, '#dff5ff');
          if (run > 11) px.rect(x + 1, R(T + 13 + mod(sec * 6, 7)), 2, 2, '#5fb0d6');
        }
      }
    }
    px.outlined(() => {
      px.rect(-2, 4, 34, 5, '#c3ced9');
      px.ellipse(33, 7, 4, 3, '#c3ced9');
      px.rect(30, 6, 8, 5, '#c3ced9');
      px.rect(29, 10, 10, 2, '#8593a3');
    });
    px.rect(0, 5, 31, 1, '#ffffff');
    px.rect(0, 8, 29, 1, '#8593a3');
    px.rect(31, 7, 1, 3, '#ffffff');
    px.rect(36, 7, 2, 3, '#8593a3');
    // the hot tap: a red spot
    px.outlined(() => px.ellipse(12, 6, 3, 3, '#d8323c'));
    px.rect(11, 5, 2, 1, '#ff9a9a');

    // the lid is warm
    const warm = R(12 * E(0.12, 0.24) * (1 - E(0.42, 0.52)));
    heat(cx + 10, 19, warm);
    heat(cx + 18, 19, warm);
    heat(cx + 26, 19, warm);

    // spoon tip under the rim: the handle goes down, that one edge bends up
    if (t > 0.34) {
      const off = R((1 - E(0.36, 0.48)) * 48);
      const by = R(T + 14 - 4 * lev), hy = R(T + 13 + 5 * lev);
      spoon(cx + 34 + off, by, 88 + off, hy, 3);
      fist(88 + off, hy, 2, 2);
    }
    // air slips in under the lifted edge, and only then does the dent pop up
    flow([
      [cx + 48, T + 30], [cx + 41, T + 21], [cx + 36, T + 17], [cx + 30, T + 14],
      [cx + 26, T + 12], [cx + 26, T + 5], [cx + 19, T + 5], [cx + 13, T + 12], [cx + 3, T + 12]
    ], E(0.58, 0.74), 'left');
    if (t > 0.6) px.label('air', 94, 53);
    return;
  }

  // scene 5
  {
    const cx = 44, T0 = 33;
    const tw = E(0.24, 0.4);
    const up = E(0.42, 0.62);
    const side = E(0.46, 0.66);
    const float = t > 0.68 ? R(0.5 + 0.5 * Math.sin(sec * 1.6)) : 0;
    const T = R(T0 - 2 * tw - 23 * up) + float;
    const lx = cx + R(8 * side);
    background(57);
    jarFront(cx, T0);
    // the dent in the middle of the lid pops up first
    lidFront(lx, T, 0.5 * tw, t < 0.08);
    if (t >= 0.08 && t < 0.22) {
      px.line(cx, T0 - 7, cx, T0 - 11, K);
      px.line(cx - 12, T0 - 7, cx - 15, T0 - 10, K);
      px.line(cx + 12, T0 - 7, cx + 15, T0 - 10, K);
    }
    if (t < 0.44) turnArrow(lx, T, tw);
    if (t > 0.12) {
      const slide = R((1 - E(0.12, 0.25)) * 80);
      handTop(lx + 1 + slide + R(11 * tw), T + 2, 0, 0);
    }
  }
}
