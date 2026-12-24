// "How do fireflies glow?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How do fireflies glow?', title = 'FIREFLIES';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Fireflies glow because of a chemical reaction inside their bodies, near the tip of the tail.',
  'In there is a chemical called luciferin, and when it joins with oxygen, it gives off light.',
  'It needs a helper, an enzyme, to get it going, plus a little of the body\'s fuel.',
  'Like a glow stick, it shines without getting hot, so the firefly doesn\'t cook itself.',
  'To flash, its nerves control when oxygen reaches the chemicals. No oxygen, no light.',
  'Those flashes are how many fireflies find a mate, with each kind using its own pattern.',
  'But watch out. Some females copy another kind\'s flashes, then eat the male who turns up.'
];
export const seconds = [5.3, 5.8, 5.9, 4.9, 6.8, 5.6, 6.1];

export function draw(scene, t, px) {
  const OUT = '#1a1a24';
  const E = (a, b) => px.ease(a, b);
  const S = px.seconds;
  const R = Math.round;
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = v => Math.max(0, Math.min(1, v));
  const pulse = (a, b) => E(a, a + 0.05) - E(b, b + 0.05);

  // ---------- helpers ----------
  function smooth(pts) {
    const out = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n];
      for (let j = 0; j < 6; j++) {
        const u = j / 6, u2 = u * u, u3 = u2 * u;
        const f = m => 0.5 * (2 * b[m] + (c[m] - a[m]) * u +
          (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * u2 +
          (3 * b[m] - a[m] - 3 * c[m] + d[m]) * u3);
        out.push([f(0), f(1)]);
      }
    }
    return out;
  }
  const blob = (pts, c, ox = 0, oy = 0) =>
    px.poly(smooth(pts).map(p => [ox + p[0], oy + p[1]]), c);

  // a clean round ball, D cells across, tones = [shade, middle, light]
  function ball(cx, cy, D, tones) {
    D = R(D);
    if (D < 2) return;
    const x0 = R(cx - D / 2), y0 = R(cy - D / 2), r2 = D * D / 4;
    for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) {
      const dx = i + 0.5 - D / 2, dy = j + 0.5 - D / 2;
      if (dx * dx + dy * dy > r2) continue;
      const sx = dx + 0.12 * D, sy = dy + 0.12 * D;
      const hx = dx + 0.2 * D, hy = dy + 0.2 * D;
      let c = tones[1];
      if (Math.sqrt(sx * sx + sy * sy) > 0.55 * D) c = tones[0];
      if (Math.sqrt(hx * hx + hy * hy) < 0.17 * D) c = tones[2];
      px.set(x0 + i, y0 + j, c);
    }
  }
  // a star of n points
  function star(cx, cy, rx, ry, n, inner, c) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = i * Math.PI / n - Math.PI / 2, k = i % 2 ? inner : 1;
      pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    px.poly(pts, c);
  }
  const flat = c => [c, c, c];
  const AMBER = ['#c4741f', '#f0a33a', '#ffdc8c'];
  const BLUE = ['#3a86c4', '#6cc4f5', '#dcf5ff'];
  const PINK = ['#b83a55', '#e8607a', '#ffc4cc'];
  const ROSE = ['#d9808a', '#ffb3b0', '#ffe6e2'];

  // luciferin: a ring of six places with one left open, where oxygen fits.
  // D = size of a ball, P = distance between balls
  const lucSpots = P => {
    const h = P / 2, v = R(P * 0.866);
    return [[-h, -v], [h, -v], [P, 0], [-h, v], [h, v]];
  };
  function luc(cx, cy, D, P) {
    cx = R(cx); cy = R(cy);
    px.outlined(() => lucSpots(P).forEach(q => ball(cx + q[0], cy + q[1], D, AMBER)));
  }
  // oxygen: two blue balls, the leading one centred on cx, cy
  function oxy(cx, cy, D, P) {
    if (D < 3) return;
    cx = R(cx); cy = R(cy);
    px.outlined(() => {
      ball(cx - P, cy, D, BLUE);
      ball(cx, cy, D, BLUE);
    });
  }

  const LAN = [
    ['#9a9a6a', '#b9b884', '#76764f'],
    ['#c9d850', '#e3ee86', '#9fb03a'],
    ['#e9ff4f', '#fbffc4', '#c2e23a']
  ];
  const lv = g => g < 0.25 ? 0 : g < 0.75 ? 1 : 2;

  function halo(x, y, g, r) {
    if (g < 0.08) return;
    px.ellipse(x, y, r * g, r * 0.88 * g, '#35566a');
    px.ellipse(x, y, r * 0.7 * g, r * 0.62 * g, '#5f8a55');
  }

  const DARK = { e: '#4a3a3e', el: '#75605c', edge: '#e8b84e', stripe: false };
  const HUNTER = { e: '#7a6236', el: '#a58a4e', edge: '#e2c878', stripe: true };

  // side view of a firefly, head left (or right when flipped);
  // sy = -1 is on its back, rot tips the head down
  function fly(ox, oy, s, flip, o) {
    ox = R(ox); oy = R(oy);
    const sy = o.sy === undefined ? 1 : o.sy;
    const rot = o.rot || 0, cr = Math.cos(rot), sr = Math.sin(rot);
    const T = (x, y) => {
      const dx = x - 55, dy = y - 40;
      const x2 = 55 + dx * cr + dy * sr, y2 = 40 + dy * cr - dx * sr;
      return [ox + (flip ? -1 : 1) * x2 * s, oy + y2 * s * sy];
    };
    const P = (pts, c) => px.poly(pts.map(p => T(p[0], p[1])), c);
    const B = (pts, c) => P(smooth(pts), c);
    const El = (x, y, rx, ry, c) => {
      if (rot) {
        const pts = [];
        for (let i = 0; i < 16; i++) {
          const a = i * Math.PI / 8;
          pts.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]);
        }
        P(pts, c);
      } else {
        const q = T(x, y);
        px.ellipse(q[0], q[1], Math.max(1, rx * s), Math.max(1, ry * s * Math.abs(sy)), c);
      }
    };
    const W = s > 1.35 ? 3 : s > 0.75 ? 2 : 1;
    const floor = oy + 40 * s;
    const L = (pts, c, w = 1, stand = false) => {
      const q = pts.map(p => {
        const m = T(p[0], p[1]);
        return [R(m[0]), R(stand && sy > 0 ? Math.min(m[1], floor) : m[1])];
      });
      for (let i = 1; i < q.length; i++) px.line(q[i - 1][0], q[i - 1][1], q[i][0], q[i][1], c, w);
    };
    const pal = o.pal || DARK;
    const col = LAN[lv(o.g)];
    const kick = o.kick || 0;
    const tucked = o.up || o.tuck;
    const legs = o.legs ? o.legs : tucked
      ? [[[20, 24], [15, 30 + kick], [19, 35 + kick]], [[27, 26], [24, 32 - kick], [29, 36 - kick]], [[33, 26], [36, 32 + kick], [42, 34 + kick]]]
      : o.cut
        ? [[[18, 23], [11, 27], [8, 35], [4, 36.5]], [[26, 25], [21, 29], [23, 35], [19, 36.5]], [[34, 25], [39, 30], [41, 35.5], [45, 36.5]]]
        : [[[18, 23], [11, 29], [8, 39], [5, 40]], [[26, 25], [21, 31], [24, 39], [20, 40]], [[34, 25], [41, 30], [44, 39], [48, 40]]];
    const a = Math.sin(S * 2);

    // far feeler and far legs
    px.outlined(() => {
      L([[11, 13], [6, 6], [3, 2 + a * 0.6]], '#5f4236');
      legs.forEach((g, i) => {
        const d = o.legs && i === 2 ? -4 : 5;
        L(g.map(p => [p[0] + d, p[1] - (tucked ? 1 : 0)]), '#4a332c', W, true);
      });
    });
    // flying wing
    if (o.up) {
      const w = Math.sin(S * 9) * 3;
      px.outlined(() => {
        B([[30, 12], [52, -4 + w], [70, -11 + w], [80, -8 + w], [74, 2 + w], [54, 11]], '#9fb2d0');
        L([[36, 9], [56, 1 + w], [74, -5 + w]], '#c8d6ea');
      });
    }
    // abdomen with the lantern at its tip
    px.outlined(() => {
      if (o.cut) B([[30, 14], [50, 11], [70, 11], [82, 15], [87, 23], [82, 31.5], [69, 35.5], [52, 34], [37, 27]], '#7a5646');
      else B([[30, 14], [50, 11], [70, 12], [81, 17], [85, 24], [80, 31], [68, 35], [52, 33], [37, 27]], '#7a5646');
      B([[37, 26], [48, 31], [52, 32], [50, 28], [44, 25]], '#5a4038');
      L([[41, 15], [39, 22], [41, 28]], '#5a4038');
      L([[47, 15], [45, 22], [47, 30]], '#5a4038');
      if (!o.cut) {
        B([[55, 15], [71, 14], [80, 18], [83, 24], [79, 30], [68, 34], [56, 33], [52, 24]], col[0]);
        B([[56, 31], [68, 33], [79, 29], [82, 25], [77, 27], [67, 30]], col[2]);
        B([[57, 19], [66, 17], [74, 19], [66, 22], [56, 26]], col[1]);
        L([[69, 16], [67, 24], [68, 32]], col[2]);
      }
    });
    if (o.cut) o.cut(T, B, L);
    // thorax and near legs
    px.outlined(() => {
      El(28, 19, 10, 8, '#5a4038');
      legs.forEach(g => L(g, '#8a6048', W, true));
    });
    // wing cover
    px.outlined(() => {
      if (o.up) {
        B([[24, 9], [32, -6], [46, -16], [56, -17], [57, -10], [46, 3], [32, 13]], pal.e);
        B([[29, 3], [35, -6], [46, -13], [50, -13], [40, -4], [32, 5]], pal.el);
        L([[34, 11], [46, 2], [56, -9]], pal.edge);
      } else if (o.cut) {
        // lifted a little, so the opened tail is clear
        B([[22, 8], [32, 2.5], [48, 1], [64, 2.5], [77, 7], [84, 11], [68, 12], [46, 13.5], [26, 16]], pal.e);
        B([[28, 8], [36, 4.5], [50, 3], [60, 5], [46, 6.5], [32, 10]], pal.el);
        L([[29, 15], [46, 13], [66, 11.5], [79, 10.5]], pal.edge, Math.min(W, 2));
      } else {
        B([[22, 8], [32, 2], [48, 1], [64, 5], [76, 13], [80, 17], [66, 16], [46, 15], [26, 16]], pal.e);
        B([[28, 8], [36, 4], [50, 3], [58, 6], [44, 7], [32, 10]], pal.el);
        if (pal.stripe) L([[31, 11], [50, 10], [68, 13]], pal.edge);
        L([[29, 15], [46, 14], [66, 15], [77, 16]], pal.edge, W);
      }
    });
    // head, eye and near feeler
    px.outlined(() => {
      L([[8, 13], [1, 7], [-3, 1.5 + a * 0.8]], '#a87a5c');
      El(9, 18.5, 6, 6, '#8a6048');
      El(7.5, 18.5, 3.8, 4, '#20202c');
      if (s > 0.75) {
        const q = T(5.5, 16);
        px.rect(R(q[0]), R(q[1]), 2, 2, '#ffffff');
      } else {
        const q = T(6.5, 17);
        px.set(R(q[0]), R(q[1]), '#ffffff');
      }
    });
    // shield over the head, its dark mark on the crest
    px.outlined(() => {
      B([[6, 12], [10, 5], [18, 3], [25, 7], [27, 15], [20, 17], [11, 15]], '#f0cf7a');
      B([[12, 14], [20, 16], [26, 14], [25, 11], [19, 14]], '#c99f4c');
      B([[11, 8], [15, 4.5], [21, 4.5], [25, 9], [18, 11]], '#e2705f');
      B([[14, 6.5], [18, 4], [22, 6.5], [18, 8.5]], '#2c2228');
    });
    return { L, B, P, T };
  }

  // ---------- backgrounds ----------
  function meadow() {
    px.rect(0, 0, 107, 61, '#26345f');
    px.poly([[0, 44], [25, 40], [55, 43], [85, 39], [107, 42], [107, 61], [0, 61]], '#202c52');
  }
  function ground(y) {
    px.outlined(() => {
      px.poly([[-2, y], [109, y], [109, 64], [-2, 64]], '#3f7a4a');
      px.rect(-1, y, 110, 1, '#5c9c58');
    });
  }
  // the big leaf of scenes 5 and 6
  function leaf() {
    px.outlined(() => {
      px.poly([[-2, 49], [109, 49], [109, 64], [-2, 64]], '#3f7a4a');
      for (let x = -4; x < 107; x += 15) {
        px.line(x, 55, x + 6, 51, '#2f6340');
        px.line(x, 56, x + 6, 60, '#2f6340');
      }
      px.rect(-1, 55, 110, 1, '#5c9c58');
      px.rect(-1, 49, 110, 1, '#5c9c58');
    });
  }
  function cellBack() {
    px.rect(0, 0, 107, 61, '#1f3d42');
    px.ellipse(53, 30, 58, 35, '#274d50');
  }
  // light bursting out from behind the joined pieces
  function shine(g, cx, cy, rx, ry) {
    if (g < 0.04) return;
    px.ellipse(cx, cy, 84 * g, 56 * g, '#4f7440');
    [-3.02, -2.62, -2.22, -1.8, -1.36, -0.94, -0.52, -0.12].forEach(a => {
      const r = 95 * g;
      px.poly([[cx, cy],
        [cx + Math.cos(a - 0.09) * r, cy + Math.sin(a - 0.09) * r],
        [cx + Math.cos(a + 0.09) * r, cy + Math.sin(a + 0.09) * r]], '#7fa648');
    });
    px.ellipse(cx, cy, rx * g, ry * g, '#c9dd4e');
    px.ellipse(cx, cy, (rx - 4) * g, (ry - 3) * g, '#f6ffb0');
  }

  // ---------- scene 0 ----------
  if (scene === 0) {
    const k = E(0.27, 0.6), g = lerp(0.8, 1, k);
    const cx = 75, cy = 45;
    meadow();
    // light pouring out of the tail
    px.ellipse(cx, cy, 40 * g, 26 * g, '#35566a');
    for (let i = 0; i < 14; i++) {
      const a = i * Math.PI / 7 + 0.1;
      px.poly([[cx, cy],
        [cx + Math.cos(a - 0.1) * 39 * g, cy + Math.sin(a - 0.1) * 25 * g],
        [cx + Math.cos(a + 0.1) * 39 * g, cy + Math.sin(a + 0.1) * 25 * g]], '#5a8a5c');
    }
    px.ellipse(cx, cy, 28 * g, 18 * g, '#86b04c');
    ground(57);
    fly(4, 20, 1.06, false, {
      g: 1,
      cut: (T, B) => {
        // the skin is cut away: pale cut edge, then the glowing inside
        B([[52, 13], [70, 12], [80, 15.5], [85, 23], [80, 31], [69, 34.3], [55, 33], [50, 27], [49, 19]], '#f4e3b0');
        B([[53, 14.3], [70, 13.3], [79, 16.7], [83.3, 23], [79, 29.8], [69, 33], [56, 31.8], [51.4, 26.5], [50.5, 19.5]], '#a9cf34');
        // the light bursts from the place where the two pieces join
        const q = T(67, 23.2), w = lerp(0.82, 1, k) + Math.sin(S * 2) * 0.03;
        star(q[0], q[1], 17 * w, 10.5 * w, 12, 0.66, '#e6f55a');
        px.ellipse(q[0], q[1], 12.5 * w, 7.5 * w, '#fcffd0');
        const x = R(q[0]) + 2, y = R(q[1]);
        luc(x, y, 5, 6);
        oxy(x - 6, y, 5, 6);
      }
    });
    return;
  }

  // ---------- scene 1 ----------
  if (scene === 1) {
    cellBack();
    const a = E(0.14, 0.62), b = E(0.4, 0.69), g = E(0.68, 0.84);
    shine(g, 53, 24, 47, 25);
    const w = Math.sin(S * 2) * 1.3 * (1 - b);
    const lx = R(lerp(78, 61, a)), ox = R(lerp(28, 47, b));
    luc(lx, 24 + w, 15, 14);
    oxy(ox, 24 - w, 15, 14);
    px.label('luciferin', lx + 5, 53);
    px.label('oxygen', ox - 7, 53);
    return;
  }

  // ---------- scene 2 ----------
  if (scene === 2) {
    cellBack();
    const D = 13, P = 12, LX = 52, LY = 25, FX = 88, FY = 37;
    const bump = E(0.01, 0.09) - E(0.1, 0.2);
    const e = E(0.2, 0.42), f = E(0.48, 0.62), snap = E(0.65, 0.72);
    const open = 1 - E(0.69, 0.79), g = E(0.77, 0.85);
    shine(g, 53, 28, 60, 40);
    const ey = R(lerp(66, 0, e));
    // the enzyme: a body that holds one piece, an arm that pushes in the other
    const bend = pts => pts.map(p =>
      [p[0] - 9 * open * Math.max(0, Math.min(1.3, (48 - p[1]) / 24)), p[1]]);
    px.outlined(() => {
      blob([[30, 12], [36, 5], [52, 3.5], [70, 2.5], [86, 2.5], [99, 7], [104, 24], [102, 44], [92, 56], [70, 58.5], [40, 58.5], [16, 58], [8, 52], [14, 45], [26, 42], [30, 36], [29.5, 25]], '#8a5cc0', 0, ey);
      blob(bend([[9, 18], [12, 11], [19, 8], [25, 11], [24, 16], [20.5, 20], [19.5, 25], [20.5, 30], [24, 36], [30, 43], [30, 55], [12, 56], [7, 46], [7, 32]]), '#8a5cc0', 0, ey);
      blob([[102, 24], [101, 43], [91, 54.5], [70, 57], [46, 57.5], [68, 55], [87, 51], [97, 40]], '#6c449c', 0, ey);
      blob([[33, 12], [38, 7], [50, 5.4], [44, 7.5], [38, 10], [34, 16]], '#ad82dc', 0, ey);
      blob(bend([[10, 19], [13, 12.5], [18, 10], [15, 15], [12, 22], [10, 31]]), '#ad82dc', 0, ey);
    });
    // a hollow in the exact shape of the joined pieces, open to the left
    const hollow = (size, c) => {
      px.rect(28, R(LY + ey - size / 2), 14, size, c);
      lucSpots(P).concat([[-P, 0]]).forEach(q =>
        ball(LX + q[0], LY + ey + q[1], size, flat(c)));
      ball(LX, LY + ey, 13, flat(c));
    };
    const RING = lucSpots(5).concat([[-5, 0]]);
    const BEADS = [[-2, -10], [2, -17.5], [-2, -25]];
    hollow(D + 4, '#4a2f72');
    RING.forEach(q => ball(FX + q[0], FY + ey + q[1], 9, flat('#4a2f72')));
    ball(FX, FY + ey, 9, flat('#4a2f72'));
    BEADS.forEach(q => ball(FX + q[0], FY + ey + q[1], 12, flat('#4a2f72')));
    if (g > 0.05) {
      hollow(D + 4 + R(4 * g), '#c9dd4e');
      hollow(D + 1 + R(4 * g), '#f6ffb0');
    }
    // the two pieces: alone they nudge and drift apart, held by the enzyme they join
    const w = Math.sin(S * 2) * 1.2 * (1 - e);
    luc(lerp(74, LX, e), LY + w, D, P);
    oxy(lerp(30 + 20 * bump, LX - P - 8 * open, e), LY - w, D, P);
    // fuel: a small ring with a tail of three beads; it snaps and gives a spark
    if (f > 0.01) {
      const fy = R(lerp(-52, 0, f));
      const head = () => {
        RING.forEach(q => ball(FX + q[0], FY + fy + q[1], 5, PINK));
        ball(FX + BEADS[0][0], FY + fy + BEADS[0][1], 8, ROSE);
      };
      const tail = () => [1, 2].forEach(i =>
        ball(FX + BEADS[i][0] + R(5 * snap), FY + fy + BEADS[i][1] - R(4 * snap), 8, ROSE));
      if (snap < 0.03) px.outlined(() => { tail(); head(); });
      else {
        const r = (8.5 + Math.sin(S * 3) * 0.6) * snap;
        star(FX + 1, 21, r, r, 8, 0.45, '#ffd84f');
        star(FX + 1, 21, r * 0.6, r * 0.6, 8, 0.5, '#fffbe0');
        px.outlined(tail);
        px.outlined(head);
      }
    }
    if (e > 0.95) px.label('enzyme', 25, 52);
    if (f > 0.95) px.label('fuel', FX, 52);
    return;
  }

  // ---------- scene 3 ----------
  if (scene === 3) {
    const on = E(0.03, 0.2), hot = E(0.16, 0.62);
    // two thermometers, the same in every way
    const thermo = (x, level) => {
      px.outlined(() => {
        px.rect(x - 1, 4, 3, 1, '#dfe8f0');
        px.rect(x - 2, 5, 5, 38, '#dfe8f0');
        ball(x + 0.5, 45.5, 11, ['#b4c2d2', '#dfe8f0', '#dfe8f0']);
      });
      for (let y = 9; y < 38; y += 4) px.rect(x + 1, y, 2, 1, '#7f8ea3');
      ball(x + 0.5, 45.5, 7, ['#b02c3a', '#e0404a', '#ffb0a8']);
      px.rect(x - 1, R(level), 3, 43 - R(level), '#e0404a');
    };
    // the firefly side: its light comes on, the thermometer only touches the tip
    px.rect(0, 0, 107, 61, '#26345f');
    halo(52, 43, on, 34);
    px.outlined(() => {
      px.poly([[-2, 56], [84, 56], [84, 64], [-2, 64]], '#3f7a4a');
      px.rect(-1, 56, 84, 1, '#5c9c58');
    });
    thermo(72, 35);
    fly(1, 26, 0.76, false, { g: on });
    // the candle side: its flame comes on
    px.rect(80, 0, 27, 61, '#38293f');
    const band = (rx, ry, c) => {
      if (rx < 1) return;
      for (let y = 0; y < 61; y++) {
        const d = 1 - Math.pow((y + 0.5 - 35) / ry, 2);
        if (d <= 0) continue;
        const h = rx * Math.sqrt(d), x0 = Math.max(80, R(98 - h));
        const x1 = Math.min(107, R(98 + h));
        if (x1 > x0) px.rect(x0, y, x1 - x0, 1, c);
      }
    };
    const warm = on * 0.55 + hot * 0.45;
    band(36 * warm, 44 * warm, '#5c3540');
    band(24 * warm, 33 * warm, '#86483c');
    band(15 * warm, 24 * warm, '#b0643c');
    px.rect(79, 0, 2, 61, OUT);
    px.outlined(() => {
      px.rect(92, 52, 12, 12, '#f1e6cf');
      px.rect(101, 52, 3, 12, '#cdbb9a');
      px.ellipse(98, 52, 6, 2, '#fff8e6');
      px.rect(94, 53, 2, 2 + R(5 * hot), '#fff8e6');
    });
    px.rect(97, 46, 2, 6, OUT);
    if (on > 0.12) {
      const wv = Math.sin(S * 3);
      const F = pts => pts.map(p => [98 + (p[0] - 92) * 0.88 * on, 49 + (p[1] - 49) * on]);
      px.outlined(() => {
        blob(F([[92 + wv * 0.8, 15 + wv], [95, 26], [99, 36], [98, 44], [92, 48], [86, 44], [85, 36], [89, 26]]), '#ff9a2e');
        blob(F([[92 + wv * 0.4, 27 + wv], [95, 36], [95, 43], [92, 46], [89, 43], [89, 36]]), '#ffd84f');
        blob(F([[92, 36], [94, 41], [92, 45], [90, 41]]), '#fff6cf');
      });
    }
    thermo(87, lerp(35, 7, hot));
    return;
  }

  // ---------- scene 4 ----------
  if (scene === 4) {
    // the whole firefly first, then we move in on its opened tail
    const zoom = E(0.02, 0.19);
    const s = lerp(1.12, 1.5, zoom), z = s / 1.5;
    const ox = R(lerp(4, -29, zoom)), oy = R(56 - 40 * s);
    const go = E(0.26, 0.46), off = E(0.68, 0.82), used = E(0.66, 0.77);
    const g = E(0.44, 0.54) * (1 - off);
    const signal = t > 0.2 && t < 0.63;
    const IN = [['#3f4236', '#4b4e3c'], ['#a9ba44', '#c9d850'], ['#dcf244', '#fbffc4']];
    meadow();
    halo(ox + 67 * s, oy + 23 * s, g, 54);
    ground(56);
    fly(ox, oy, s, false, {
      g: 0,
      legs: [[[18, 23], [11, 29], [8, 39], [5, 40]], [[26, 25], [21, 31], [24, 39], [20, 40]], [[34, 25], [31, 32], [33, 39], [29, 40]]],
      cut: (T, B, L) => {
        // the skin cut away: pale edge, then the inside of the body
        B([[36, 16], [52, 13], [70, 12], [80, 15.5], [85, 23], [80, 31], [69, 34.3], [55, 33], [45, 29.8], [37, 25.5]], '#f4e3b0');
        B([[36, 17], [52, 14], [70, 13.2], [79, 16.6], [83.6, 23], [79, 30], [69, 33.2], [55, 32], [45, 28.8], [37, 24.6]], '#74485a');
        // the lantern
        const c = IN[lv(g)];
        const inside = [[54, 14.8], [70, 13.6], [79, 17], [83, 23], [79, 29.6], [69, 32.8], [57, 31.6], [52.5, 27], [51.8, 20]];
        px.outlined(() => B(inside, c[0]));
        B(inside.map(p => [67.5 + (p[0] - 67.5) * 0.82, 23.2 + (p[1] - 23.2) * 0.8]), c[1]);
        // the air tube, open into the lantern
        const a = T(34, 20), b = T(53, 20);
        const x0 = R(a[0]), x1 = R(b[0]), yc = R(a[1]), h = R(5 * z);
        px.outlined(() => px.rect(x0, yc - h - 1, x1 - x0, 2 * h + 3, '#cfe3ee'));
        px.rect(x0, yc - h, x1 - x0 + 1, 2 * h + 1, '#24405c');
        // the nerve along the belly, with its message running to the lantern
        const N = [[33, 24], [43, 26.9], [49, 28.6], [55, 28]];
        px.outlined(() => L(N, signal ? '#ffe27a' : '#a39ba8', 2));
        if (signal) {
          const u = (((t - 0.2) / 0.14) % 1) * 2.99, i = Math.floor(u), k = u - i;
          const q = T(lerp(N[i][0], N[i + 1][0], k), lerp(N[i][1], N[i + 1][1], k));
          px.outlined(() => ball(q[0], q[1], 4, flat('#ffffff')));
        }
        // luciferin waits in the lantern; oxygen comes along the tube to it
        const D = R(9 * z), P = R(8 * z / 2) * 2;
        const m = T(70, 22.8), lx = R(m[0]), ly = R(m[1]);
        const wait = T(47.3, 20);
        luc(lx, ly, D, P);
        // the next oxygen moves up the tube, and then has to stay there
        const next = E(0.5, 0.62);
        if (next > 0.02) {
          const q = T(lerp(33, 47.3, next), 20);
          oxy(q[0], yc, D, P);
        }
        const size = 1 - used;
        oxy(lerp(wait[0], lx - P, go), lerp(yc, ly, go), R(D * size), R(P * size));
      }
    });
    if (zoom > 0.98) {
      px.line(35, 39, 35, 45, '#ffffff');
      px.label('nerve', 34, 50);
    }
    return;
  }

  // ---------- scene 5 ----------
  if (scene === 5) {
    const s = 0.58;
    meadow();
    const m = clamp(1 - E(0.15, 0.2) + E(0.6, 0.66));
    const f = clamp(pulse(0.24, 0.42) + E(0.68, 0.75));
    const go = E(0.42, 0.72), down = go > 0.97;
    const mx = R(lerp(50, 52, go));
    const my = R(lerp(11, 25, go) + Math.sin(S * 2.5) * 0.8 * (1 - go));
    halo(94, 39, f, 26);
    halo(mx - 39, my + 14, m, 26);
    leaf();
    fly(55, 25, s, false, { g: f });
    fly(mx, my, s, true, { g: m, up: !down });
    return;
  }

  // ---------- scene 6 ----------
  meadow();
  const go = E(0.36, 0.53), grab = E(0.57, 0.66), roll = E(0.58, 0.63);
  const m = clamp(1 - E(0.12, 0.17) + E(0.4, 0.45) - E(0.68, 0.78));
  const h = clamp(pulse(0.2, 0.36) + E(0.5, 0.56));
  // she waits, then lunges and lowers her head to him
  const hx = R(lerp(44, 41, grab));
  const hy = R(19 - 4 * Math.sin(Math.PI * grab));
  // he flies in, lands facing her, and is thrown on his back
  const ms = 0.47;
  const turn = Math.cos(Math.PI * roll);
  const sy = turn >= 0 ? Math.max(0.8, turn) : Math.min(-0.8, turn);
  const mx = R(lerp(41, 42, go) + grab);
  const landed = 39.5 - 20 * ms * sy - 4 * Math.sin(Math.PI * roll);
  const my = R(lerp(9, landed, go) + Math.sin(S * 2.5) * 0.8 * (1 - go));
  halo(hx + 49, hy + 17, h, 26);
  halo(mx - 31, my + 11 * sy, m, 21);
  leaf();
  fly(mx, my, ms, true, {
    g: m, sy, up: go < 0.97, tuck: roll > 0.3,
    kick: roll > 0.5 ? Math.sin(S * 4) * 1.6 * (1 - E(0.76, 0.9)) : 0
  });
  const H = fly(hx, hy, 0.72, false, { g: h, pal: HUNTER, rot: 0.08 * grab });
  // two thin curved jaws, like pincers: they open as he lands, then grip his head
  const bite = E(0.62, 0.68);
  const op = 0.1 + 0.9 * E(0.49, 0.56) * (1 - bite) + 0.3 * bite +
    (bite > 0.95 ? Math.sin(S * 4) * 0.12 : 0);
  const jaw = pts => px.outlined(() => {
    H.L(pts, '#c08a5a');
    H.L(pts.slice(0, 2), '#94603c', 2);
  });
  jaw([[6, 21], [0, 19 - op * 3], [-6, 20 - op * 5], [-8, 24 - op * 5]]);
  jaw([[7, 26], [1, 29 + op * 2], [-5, 29.5 + op * 4], [-8, 26.5 + op * 4]]);
}
