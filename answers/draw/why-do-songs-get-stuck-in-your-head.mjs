// "Why do songs get stuck in your head?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why do songs get stuck in your head?', title = 'EARWORMS';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'A song sticks because its catchy bit repeats, and you know it so well that your brain keeps replaying it.',
  'When you know a song, your brain guesses the next bit before it comes. So when the music stops, your brain can carry on by itself.',
  'Simple, bouncy tunes with a little surprise stick best, especially ones you\'ve heard again and again.',
  'Each replay makes the next one easier, just as feet crossing the same grass slowly wear a path.',
  'So the tune often pops up when your mind has little to do, like during the washing up.',
  'To shift it, give your mind another job, like a puzzle or a good chat with a friend.'
];
export const seconds = [6.1, 6.3, 6.7, 6.4, 5.1, 5.4];

export function draw(scene, t, px) {
  const K = '#1a1a24';
  const sec = px.seconds || 0;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const ez = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
  const R = Math.round;
  // note colours: base, light, shade (red, blue, green)
  const N = [['#e23d3d', '#ff9a8a', '#a82a34'], ['#2f86ea', '#9accff', '#2260b0'], ['#35ad5c', '#8fe09a', '#23804a']];
  const PINK = '#ee9aa6', PSH = '#d67a8c', PHI = '#f9c4c6', DEEP = '#7a2f45', GRV = '#8a2f4e';
  const KID = { skin: '#a0653f', dark: '#7d4a2e', blush: '#b8654a', hair: '#3f2722', hairHi: '#67443a', curly: true, cut: true, bt: 0.8 };
  const PAL = { skin: '#f3c09a', dark: '#d8946e', blush: '#ee9a86', hair: '#c8602a', hairHi: '#e88a48', curly: false, cut: false, bt: 1.2 };

  // a smooth curve through a few points
  const sm = (a) => {
    const o = [], n = a.length;
    for (let i = 0; i < n - 1; i++) {
      const p0 = a[Math.max(0, i - 1)], p1 = a[i], p2 = a[i + 1], p3 = a[Math.min(n - 1, i + 2)];
      for (let j = 0; j < 6; j++) {
        const u = j / 6, f = (m) => 0.5 * (2 * p1[m] + (p2[m] - p0[m]) * u + (2 * p0[m] - 5 * p1[m] + 4 * p2[m] - p3[m]) * u * u + (3 * p1[m] - p0[m] - 3 * p2[m] + p3[m]) * u * u * u);
        o.push([f(0), f(1)]);
      }
    }
    o.push(a[n - 1]);
    return o;
  };

  // ---------- music notes in four sizes ----------
  const TINY = ['..a..', '..aa.', '..a.a', '..a..', 'aaa..', 'aaa..'];
  const SMALL = [
    '...aa..',
    '...aaa.',
    '...a.aa',
    '...a..a',
    '...a...',
    '.aaa...',
    'abaa...',
    'aaaa...',
    '.aa....'
  ];
  const MID = [
    '....ba...',
    '....baa..',
    '....baaa.',
    '....ba.aa',
    '....ba..a',
    '....ba..a',
    '....ba...',
    '.aaaba...',
    'abbaaa...',
    'abaaaa...',
    'aaaaad...',
    '.aadd....'
  ];
  const LARGE = [
    '.....ba....',
    '.....baa...',
    '.....baaa..',
    '.....ba.aa.',
    '.....ba..aa',
    '.....ba...a',
    '.....ba...a',
    '.....ba....',
    '.....ba....',
    '.aaaaba....',
    'abbaaaa....',
    'abaaaaa....',
    'aaaaaad....',
    '.aaadd.....'
  ];
  const stamp = (rows, dx, dy) => (x, y, c, ol) => {
    px.outlined(() => px.sprite(rows, R(x) - dx, R(y) - dy, { a: c[0], b: c[1], d: c[2] }), ol || K);
  };
  const noteT = stamp(TINY, 2, 3), noteS = stamp(SMALL, 3, 4), noteM = stamp(MID, 4, 6), noteL = stamp(LARGE, 5, 7);
  // a note that is only guessed: pale and empty, with a dashed edge, waiting for its colour
  function hollow(rows, x, y, dx, dy) {
    const H = rows.length, W = rows[0].length, X = R(x) - dx, Y = R(y) - dy, go = Math.floor(sec * 2);
    const at = (i, j) => j >= 0 && j < H && i >= 0 && i < W && rows[j][i] !== '.';
    for (let j = -1; j <= H; j++) for (let i = -1; i <= W; i++) {
      if (at(i, j)) px.set(X + i, Y + j, PHI);
      else if ((at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1)) && (i + j + 8 + go) % 4 !== 0) px.set(X + i, Y + j, K);
    }
  }

  // the way a sound takes: out of the speaker, low under the hair, up into the ear
  const bez = (a, b, c, d) => (u) => {
    const v = 1 - u, f = (m) => v * v * v * a[m] + 3 * u * v * v * b[m] + 3 * u * u * v * c[m] + u * u * u * d[m];
    return [f(0), f(1)];
  };
  function fly(way, u, c, big, hop) {
    if (u < 0 || u >= 1) return;
    const p = way(u), y = p[1] - (hop || 0);
    if (big && u < 0.7) noteM(p[0], y, c);
    else if (u < 0.88) noteS(p[0], y, c);
    else noteT(p[0], y, c);
  }

  // ---------- the tune's round trip: starts at the bottom, runs clockwise, even speed ----------
  const mkRing = (x, y, rx, ry) => {
    const pts = [], len = [0], n = 144;
    const pw = (v, e) => (v < 0 ? -1 : 1) * Math.pow(Math.abs(v), e);
    for (let i = 0; i <= n; i++) {
      const a = i / n * 2 * Math.PI + Math.PI / 2;
      pts.push([x + pw(Math.cos(a), 0.85) * rx, y + pw(Math.sin(a), 0.7) * ry]);
      if (i) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    }
    return (u) => {
      u = ((u % 1) + 1) % 1;
      const want = u * len[n];
      let i = 1;
      while (i < n && len[i] < want) i++;
      const f = (want - len[i - 1]) / ((len[i] - len[i - 1]) || 1);
      return [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)];
    };
  };
  // a trail of golden light left behind by the notes: 1 faint, 1.5 gold, 2 bright, 3 strongest
  function trail(ring, from, upto, lv) {
    const n = Math.floor(130 * clamp(upto)), q = [];
    if (lv < 1) return;
    for (let i = 0; i < n; i++) { const p = ring(from + i / 130); q.push([R(p[0]) - 1, R(p[1]) - 1]); }
    const each = (o, w, c) => q.forEach((p) => px.rect(p[0] + o, p[1] + o, w, w, c));
    if (lv === 1) each(0, 2, '#ffe08a');
    if (lv === 1.5) each(0, 2, '#ffc928');
    if (lv === 2) { each(-1, 4, '#c07c1e'); each(0, 2, '#ffc928'); }
    if (lv === 3) { each(-1, 5, '#c07c1e'); each(0, 3, '#ffc928'); each(1, 1, '#fff0a0'); }
  }
  // an arrowhead that sits on the trail and always turns to point along it
  const RT7 = ['aa.....', 'aaaa...', 'aaaaaa.', 'aaaaaaa', 'aaaaaa.', 'aaaa...', 'aa.....'];
  const DG7 = ['......a', '.....aa', '....aaa', '...aaaa', '..aaaaa', '.aaaaaa', 'aaaaaaa'];
  const RT5 = ['aa...', 'aaaa.', 'aaaaa', 'aaaa.', 'aa...'];
  const DG5 = ['....a', '...aa', '..aaa', '.aaaa', 'aaaaa'];
  function arrow(ring, u, big) {
    const p = ring(u), a = ring(u - 0.02), b = ring(u + 0.02);
    let dir = R(Math.atan2(b[1] - a[1], b[0] - a[0]) / (Math.PI / 4));
    dir = ((dir % 8) + 8) % 8;
    const rows = big ? (dir % 2 ? DG7 : RT7) : (dir % 2 ? DG5 : RT5), h = (rows.length - 1) / 2, turns = Math.floor(dir / 2);
    px.outlined(() => {
      for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows.length; i++) {
        if (rows[j][i] !== 'a') continue;
        let x = i - h, y = j - h;
        for (let n = 0; n < turns; n++) { const o = x; x = -y; y = o; }
        px.set(R(p[0]) + x, R(p[1]) + y, '#ffc928');
      }
    });
  }

  // ---------- shoulders ----------
  function shirt(cx, oy, s, d, c, c2) {
    const M = (a) => a.map((p) => [cx + d * p[0] * s, oy + p[1] * s]);
    px.outlined(() => {
      px.poly(M([[-15, 45], [5, 45], [12, 49], [17, 56], [19, 80], [-27, 80], [-26, 56], [-22, 49]]), c);
      px.ellipse(cx - d * 5 * s, oy + 46 * s, 10.5 * s, 2 * s, c2);
    });
    px.poly(M([[-27, 80], [-26, 56], [-23, 51], [-21, 58], [-21, 80]]), c2);
  }

  // ---------- a hand seen from the back, fingers pointing left (flip: right) ----------
  const HAND = [
    '...sssss..',
    '.ssssssss.',
    'ssssssssss',
    'dddsssssss',
    'ssssssssss',
    'dddsssssss',
    'ssssssssss',
    '.ddssssss.'
  ];
  // a hand gripping a rim: thumb in front, fingers out of sight behind
  const GRIP = [
    'ss.......',
    'sss......',
    '.sssss...',
    '..sssssss',
    '..dssssss',
    '...dsssss'
  ];

  // ---------- the ear, drawn last so a note can slip in behind it ----------
  function ear(cx, oy, s, d, o) {
    const E = (x, y, rx, ry, c) => px.ellipse(cx + d * x * s, oy + y * s, rx * s, ry * s, c);
    px.outlined(() => E(0.5, 27.6, 3.8, 4.8, o.skin));
    E(0.9, 27.6, 2.1, 3.1, o.dark);
    E(0.2, 28.8, 1.3, 1.6, o.skin);
    E(1.8, 27.6, 0.9, 1.2, DEEP);
  }

  // ---------- a head in profile; d = 1 faces right, -1 faces left ----------
  function head(cx, oy, s, d, o) {
    const X = (x) => cx + d * x * s, Y = (y) => oy + y * s;
    const E = (x, y, rx, ry, c) => px.ellipse(X(x), Y(y), rx * s, ry * s, c);
    const P = (a, c) => px.poly(a.map((p) => [X(p[0]), Y(p[1])]), c);
    const W = Math.max(1, R(s));
    const Ln = (a, c, w, dy) => {
      const q = sm(a);
      for (let i = 1; i < q.length; i++)
        px.line(R(X(q[i - 1][0])), R(Y(q[i - 1][1]) + (dy || 0)), R(X(q[i][0])), R(Y(q[i][1]) + (dy || 0)), c, w || 1);
    };
    const bumps = [];
    for (let a = 142; a <= 318; a += 16) {
      const q = a * Math.PI / 180;
      bumps.push([-1 + 23.2 * Math.cos(q), 18 + 17 * Math.sin(q)]);
    }
    px.outlined(() => {
      P([[-14, 24], [2, 30], [4, 39], [5, 47], [-14, 47]], o.skin);
      if (o.curly) {
        E(-1, 18, 23.5, 17.5, o.hair);
        bumps.forEach((b) => E(b[0], b[1], 3.3, 3.1, o.hair));
      } else {
        P([[-24.5, 16], [-26, 38], [-22, 46], [-10, 45], [-6, 20]], o.hair);
        E(-1, 18, 24, 18.5, o.hair);
      }
      P([[21, 8], [23, 13], [23.6, 18], [23.4, 21], [24.6, 24.5], [27, 27.6], [26.4, 29.6], [24, 30.2], [25.3, 32], [24.3, 33.6], [25, 35.3], [23.3, 37], [23.6, 40], [20.5, 43], [12, 42.6], [4, 39.6], [-2, 35], [-4, 30], [-3, 22], [6, 15], [14, 9.5]], o.skin);
    });
    if (o.curly) bumps.forEach((b) => px.ellipse(X(b[0]) - 0.8 * s, Y(b[1]) - 0.8 * s, 1.3 * s, 1 * s, o.hairHi));
    else {
      Ln([[-19, 11], [-13, 5], [-5, 2.5], [4, 3]], o.hairHi, 2);
      Ln([[-19, 20], [-21, 29], [-20, 39]], o.hairHi, 1);
      Ln([[-6, 11], [2, 8], [10, 6]], o.hairHi, 1);
    }
    // jaw and neck in shade
    P([[0, 36.6], [4, 39.6], [12, 42.6], [20.5, 43], [23.4, 40.6], [19, 41.2], [12, 40.4], [4, 37.4]], o.dark);
    P([[-3, 36], [4, 39.8], [4.6, 45], [-5, 43]], o.dark);

    if (o.cut) {
      // bone rim, then the space inside
      px.outlined(() => {
        E(-3.5, 14, 19.5, 12.2, '#f4e6c8');
        E(-10, 20.5, 12.5, 8, '#f4e6c8');
      });
      E(-3.5, 14, 18.3, 11.1, DEEP);
      E(-10, 20.5, 11.3, 6.9, DEEP);
      // stem, little brain at the back, lower lobe
      P([[-7, 21], [-3, 21], [-4.4, 27.2], [-7.4, 27.2]], PSH);
      E(-13.6, 23, 6.2, 3.8, '#c9657c');
      Ln([[-18.6, 22], [-13.6, 23], [-9, 22]], GRV, 1);
      Ln([[-18, 24], [-13.6, 25], [-9.4, 24]], GRV, 1);
      E(0.3, 21, 9.6, 3.9, PSH);
      E(0, 20.4, 9, 3.4, PINK);
      // the big folded part
      const br = [];
      for (let a = 8; a < 368; a += 30) {
        const q = a * Math.PI / 180;
        br.push([-3.5 + 14.6 * Math.cos(q), 12.6 + 6.9 * Math.sin(q), Math.sin(q)]);
      }
      br.forEach((b) => E(b[0] + 0.4, b[1] + 0.7, 3.6, 3.3, PSH));
      E(-3.3, 13.2, 15.6, 8, PSH);
      br.forEach((b) => E(b[0], b[1], 3.4, 3, PINK));
      E(-3.5, 12.6, 15.2, 7.6, PINK);
      br.forEach((b) => { if (b[2] < 0.2) E(b[0] - d * 0.8, b[1] - 1.2, 1.5, 0.8, PHI); });
      const folds = [
        [[-3.5, 4], [-1.5, 6.5], [-3, 9.5], [-0.5, 12.5]],
        [[2.5, 4.5], [4, 7.5], [8, 7.3], [10, 10.5]],
        [[3, 12.6], [6, 10.8], [9, 13.4], [12.6, 12.2]],
        [[-9, 4.4], [-7.4, 7.4], [-10.4, 9.4], [-7.4, 12]],
        [[-15, 6], [-12.8, 8.6], [-15.4, 11], [-13, 13.6]],
        [[-20, 12], [-17.6, 13.4], [-18.4, 16], [-14.6, 17.6]],
        [[-5, 21.4], [-1, 20.4], [3, 21.8], [7, 20.8]]
      ];
      folds.forEach((f) => Ln(f, PHI, W, W));
      folds.forEach((f) => Ln(f, PSH, W, 0));
    }

    // eye and brow
    if (((sec + (o.bt || 0)) % 3.7) > 3.5 && t < 0.9) {
      Ln([[16.4, 24.6], [18.6, 25.8], [21, 24.8]], K, W);
    } else {
      const lift = o.up ? -1 : o.down ? 1.2 : 0;
      E(18.8, 24.6, 2.6, 3.1, '#ffffff');
      E(19.8, 24.8 + lift, 1.5, 2.1, K);
      px.rect(R(X(19.9)) - 1, R(Y(23.8 + lift)), W, W, '#ffffff');
      Ln([[16.4, 22.6], [18.6, 21.3], [21.2, 21.9]], K, W);
    }
    const bl = o.up ? -0.8 : 0;
    Ln([[17, 18.8 + bl], [19.2, 17.7 + bl], [21.6, 18.4 + bl]], o.hair, W);
    E(14.2, 31.4, 2.7, 1.6, o.blush);
    Ln([[24.2, 29], [25.2, 28.6]], o.dark, W);
    if (o.talk) {
      E(21.4, 34, 2.3, 1.9, DEEP);
      Ln([[20.6, 35], [22.2, 35]], '#e23d3d', 1);
    } else Ln([[24.2, 33.6], [21.6, 34.8], [18.8, 33.2]], DEEP, W);
  }

  // ---------- the radio on its table, clear of the head ----------
  function radio(on) {
    px.outlined(() => px.rect(-2, 55, 29, 8, '#c08a5a'));
    px.rect(0, 55, 27, 1, '#e0b07c');
    px.outlined(() => {
      px.line(4, 36, 8, 25, '#8c98a8', 1);
      px.rect(7, 32, 13, 2, '#f4e6c8');
      px.rect(7, 32, 2, 5, '#f4e6c8');
      px.rect(18, 32, 2, 5, '#f4e6c8');
      px.rect(1, 37, 24, 17, '#2c8f94');
    });
    px.rect(1, 37, 24, 2, '#6cc6c4');
    px.rect(1, 51, 24, 3, '#1f6a72');
    const pu = on ? 0.5 + 0.5 * Math.sin(sec * 5) : 0;
    px.ellipse(17, 46, 6.6, 6.6, K);
    px.ellipse(17, 46, 5.6, 5.6, '#f4e6c8');
    px.ellipse(17, 46, 3.8 + pu * 0.8, 3.8 + pu * 0.8, '#46505e');
    px.ellipse(17, 46, 1.5, 1.5, '#8c98a8');
    px.rect(2, 41, 7, 5, K);
    px.rect(3, 42, 5, 3, on ? '#ffc928' : '#46505e');
    px.rect(6, 42, 1, 3, on ? '#e23d3d' : '#8c98a8');
    px.ellipse(5, 49, 1.6, 1.6, '#f4e6c8');
  }
  const room = () => {
    px.rect(0, 0, 107, 61, '#cfe6ee');
    px.rect(0, 47, 107, 14, '#c0dbe6');
  };

  // =====================================================================
  if (scene === 0) {
    room();
    radio(t < 0.3);
    const cx = 72, oy = 21.5, s = 1.15;
    head(cx, oy, s, 1, KID);
    const ring = mkRing(68, 37, 15, 5), hole = [cx + 1, 53.5];
    const way = bez([17, 47], [34, 55.5], [62, 55.5], hole);
    const T0 = 0.2125, RATE = 1 / 0.35, GAP = 0.25, turn = (t - T0) * RATE;
    // first time round leaves a faint trail, the next a strong one
    trail(ring, 0, turn, 1);
    if (turn > 1) trail(ring, 0, turn - 1, 3);
    if (turn >= 0.75) arrow(ring, turn - 0.75, true);
    const enter = (k) => T0 + k * GAP / RATE;
    for (let k = 2; k >= 0; k--) {
      const e = enter(k);
      if (t >= e) {
        const q = ring(turn - k * GAP);
        noteM(q[0], q[1], N[k]);
      } else if (t >= e - 0.05) {
        const q = ring(0), v = (t - e + 0.05) / 0.05;
        noteS(lerp(hole[0], q[0], v), lerp(hole[1] - 2, q[1], v), N[k]);
      }
    }
    ear(cx, oy, s, 1, KID);
    for (let k = 2; k >= 0; k--) fly(way, (t - (enter(k) - 0.35)) / 0.3, N[k], true);
    return;
  }

  // =====================================================================
  if (scene === 1) {
    const cx = 69, oy = 4, s = 1.3, hole = [70, 41];
    const way = bez([17, 46], [34, 58], [66, 58], hole);
    const slot = [[50, 24], [64, 21], [78, 18]];
    // when the empty shape appears, and when the real note reaches the ear
    const guess = [9, 0.21, 0.6], heard = [0.1, 0.5, 9];
    room();
    radio(true);
    head(cx, oy, s, 1, Object.assign({}, KID, { up: (t > 0.21 && t < 0.5) || t > 0.6 }));
    for (let k = 0; k < 3; k++) {
      const x = slot[k][0], y = slot[k][1], v = (t - heard[k]) / 0.05;
      if (v >= 1) {
        noteL(x, y - Math.sin(clamp((v - 1) / 1.4) * Math.PI) * 2, N[k]);
        continue;
      }
      if (t >= guess[k]) {
        if (t < guess[k] + 0.025) hollow(SMALL, x, y, 3, 4);
        else hollow(LARGE, x, y, 5, 7);
      }
      if (v >= 0) (v < 0.6 ? noteS : noteM)(lerp(hole[0], x, v), lerp(36, y, v), N[k]);
    }
    ear(cx, oy, s, 1, KID);
    fly(way, (t + 0.1) / 0.2, N[0], true);
    fly(way, (t - 0.3) / 0.2, N[1], true);
    // the last one is still on its way, but its place is already waiting
    if (t > 0.72) {
      const p = way(0.22 * ez((t - 0.72) / 0.1));
      noteM(p[0], p[1] + Math.sin(sec * 2.4) * 0.7, N[2]);
    }
    return;
  }

  // =====================================================================
  if (scene === 2) {
    // one easy tune: same, same, jump! Heard three times, stronger in the brain each time
    const cx = 69, oy = 4, s = 1.3, hole = [70, 41];
    const way = bez([17, 46], [34, 58], [66, 58], hole);
    const S = [[47, 29], [61, 29], [75, 23]], col = [0, 0, 1];
    const P = [-0.1, 0.2, 0.49], SP = 0.06, FL = 0.15, IN = 0.04;
    const heard = [0, 0, 0], hop = [0, 0, 0];
    let wow = false;
    for (let p = 0; p < 3; p++) for (let k = 0; k < 3; k++) {
      const u = (t - (P[p] + k * SP + FL + IN)) / 0.07;
      if (u >= 0) heard[k]++;
      if (u > 0 && u < 1) hop[k] = Math.sin(u * Math.PI) * 2;
      if (k === 2 && u >= 0 && u < 1.4) wow = true;
    }
    if (t > 0.88) for (let k = 0; k < 3; k++) {
      const v = (((sec * 0.8 - k / 3) % 1) + 1) % 1;
      if (v < 0.3) hop[k] = Math.sin(v / 0.3 * Math.PI) * 1.4;
    }
    room();
    radio(true);
    head(cx, oy, s, 1, Object.assign({}, KID, { up: wow }));
    // the track the tune wears: pale, then gold, then deep gold
    const seg = (w, c, lv) => {
      for (let k = 0; k < 2; k++)
        if (Math.min(heard[k], heard[k + 1]) === lv) px.line(S[k][0], S[k][1], S[k + 1][0], S[k + 1][1], c, w);
    };
    seg(2, '#ffe08a', 1);
    seg(4, '#c07c1e', 2);
    seg(2, '#ffc928', 2);
    seg(5, '#c07c1e', 3);
    seg(3, '#ffc928', 3);
    seg(1, '#fff0a0', 3);
    for (let k = 0; k < 3; k++) {
      const c = N[col[k]], x = S[k][0], y = S[k][1] - hop[k];
      if (heard[k] === 1) noteS(x + 2, y - 3, c);
      else if (heard[k] === 2) noteM(x + 2, y - 3, c);
      else if (heard[k] > 2) noteL(x + 2, y - 4, c);
    }
    for (let p = 0; p < 3; p++) for (let k = 2; k >= 0; k--) {
      const v = (t - P[p] - k * SP - FL) / IN;
      if (v >= 0 && v < 1) noteS(lerp(hole[0], S[k][0] + 2, v), lerp(36, S[k][1] - 3, v), N[col[k]]);
    }
    ear(cx, oy, s, 1, KID);
    for (let p = 0; p < 3; p++) for (let k = 2; k >= 0; k--) {
      const u = (t - P[p] - k * SP) / FL;
      fly(way, u, N[col[k]], false, u < 0.7 ? Math.abs(Math.sin(u / 0.7 * Math.PI * 2)) * (k === 2 ? 4 : 2) : 0);
    }
    // and here it comes again
    if (t > 0.8) {
      const p = way(0.24 * ez((t - 0.8) / 0.06));
      noteS(p[0], p[1] + Math.sin(sec * 2.4) * 0.7, N[0]);
    }
    return;
  }

  // =====================================================================
  if (scene === 3) {
    // the same child crosses the same grass three times, quicker each time
    const TRIP = [[0, 0.33, 24, 82], [0.37, 0.61, 82, 24], [0.65, 0.84, 24, 82]];
    const i3 = t < 0.355 ? 0 : t < 0.635 ? 1 : 2, L = TRIP[i3], d = i3 === 1 ? -1 : 1;
    const go = clamp((t - L[0]) / (L[1] - L[0]));
    const wx = lerp(L[2], L[3], go), bx = R(wx - 4 * d);
    const front = bx + d * (4 + 16 * go);
    const worn = (x) => {
      const end = Math.min(x - 7, 98 - x);
      if (end < 0) return 0;
      const n = i3 + ((d > 0 ? x < front : x > front) ? 1 : 0);
      return Math.min(n, end < 3 ? 1 : end < 6 ? 2 : 3);
    };

    // sky, hedge, grass
    px.rect(0, 0, 107, 61, '#cfe6ee');
    for (let i = 0; i < 14; i++) px.ellipse(i * 8.5, 38, 6, 3 + (i * 5) % 3, '#549a44');
    px.rect(0, 38, 107, 23, '#549a44');
    for (let i = 0; i < 27; i++) {
      const x = i * 4, h = 2 + ((i * 7) % 3);
      px.poly([[x, 43], [x + 2, 42 - h], [x + 4, 43]], '#6cb14e');
    }
    px.rect(0, 42, 107, 19, '#6cb14e');
    for (let i = 0; i < 14; i++) {
      const x = (i * 31 + 5) % 104, y = 44 + ((i * 5) % 2);
      px.line(x, y, x - 1, y - 2, '#8ccb62', 1);
      px.line(x + 1, y, x + 2, y - 2, '#8ccb62', 1);
    }
    // the path: pressed flat, then thin, then bare earth
    for (let x = 0; x < 107; x++) {
      const n = worn(x), e = R(Math.sin(x * 0.13) * 1.2);
      if (n === 1) px.rect(x, 52 + e, 1, 6, '#9cc968');
      if (n === 2) {
        px.rect(x, 50 + e, 1, 8, '#9cc968');
        px.rect(x, 52 + e, 1, 4, '#b39a5c');
      }
      if (n === 3) {
        px.rect(x, 48 + e, 1, 11, '#8a6038');
        px.rect(x, 49 + e, 1, 9, '#c0905a');
        if ((x * 13) % 17 === 0) px.rect(x, 52 + e, 2, 1, '#e0b884');
      }
    }
    for (let i = 0; i < 22; i++) {
      const x = i * 5 + 1;
      if (worn(x) === 1) px.line(x, 56, x + 3, 54, '#3f7f38', 1);
    }

    // the child, whole, always seen from the side
    const cyc = go * 2, A = 58 / 8;
    const step = (u) => {
      u = ((u % 1) + 1) % 1;
      return u < 0.5 ? [A - 4 * A * u, 0] : [-A + 4 * A * (u - 0.5), Math.sin((u - 0.5) * 2 * Math.PI) * 3];
    };
    const near = step(cyc), far = step(cyc + 0.5);
    const bob = R(Math.abs(Math.sin(cyc * 2 * Math.PI))), oy = 4 - bob;
    const SHOE = [
      '.aaaa.....',
      'aabaaa....',
      'aaaaawaaa.',
      'aaaaaaaaaa',
      'wwwwwwwwww'
    ];
    const leg = (st, isFar) => {
      const fx = R(bx + d * st[0]), fy = R((isFar ? 57 : 59) - st[1]), c = isFar ? '#2f4f86' : '#3f68a8';
      const ax = fx - d, ay = fy - 5, hy = 46 - bob;
      const kx = (bx + ax) / 2 + d * (st[1] > 0.3 ? 2 + st[1] * 0.6 : 1), ky = (hy + ay) / 2;
      px.outlined(() => {
        px.sprite(SHOE, d > 0 ? fx - 4 : fx - 5, fy - 5, { a: isFar ? '#a82a34' : '#e23d3d', b: '#ff9a8a', w: '#f4e6c8' }, d < 0);
        px.line(R(kx), R(ky), ax, ay, c, 4);
        px.line(bx, hy, R(kx), R(ky), c, 5);
      });
    };
    const limb = (st, isFar) => {
      const sw = -st[0] / A, sy = 39 - bob;
      const hx = bx + d * (sw * 6 + 2), hy = 47 - Math.abs(sw) * 2 - bob;
      const ex = (bx + hx) / 2 - d * 2, ey = (sy + hy) / 2 + 0.5;
      const skin = isFar ? KID.dark : KID.skin;
      px.outlined(() => {
        px.line(R(ex), R(ey), R(hx), R(hy), skin, 3);
        px.ellipse(R(hx), R(hy), 1.8, 1.8, skin);
        px.line(bx, sy, R(ex), R(ey), isFar ? '#c07c1e' : '#e8a02e', 4);
      });
      if (!isFar) px.line(bx - 1, sy, R(ex) - 1, R(ey) - 1, '#ffc928', 1);
    };
    limb(far, true);
    leg(far, true);
    leg(near, false);
    const hd = R(wx);
    head(hd, oy, 0.75, d, KID);

    // the tune goes round once each crossing, and its trail grows stronger
    const ring = mkRing(hd - d * 2.6, oy + 11.2, d * 8, 3.4), LV = [0, 1, 1.5, 2];
    trail(ring, 0, 1, LV[i3]);
    trail(ring, 0, go, LV[i3 + 1]);
    const q = ring(go + (i3 === 2 ? clamp((t - 0.84) / 0.16) * 1.2 : 0));
    noteS(q[0], q[1], N[0]);
    ear(hd, oy, 0.75, d, KID);

    px.outlined(() => px.poly([[-4, 36], [3, 36], [5, 39], [5, 46], [-5, 46], [-6, 40]].map((p) => [bx + d * p[0], p[1] - bob]), '#e8a02e'));
    px.rect(bx + 3, 40 - bob, 2, 6, '#c07c1e');
    px.rect(bx - 3, 36 - bob, 6, 1, '#c07c1e');
    limb(near, false);

    // long grass still standing where nobody has walked
    for (let i = 0; i < 22; i++) {
      const x = i * 5 + 1;
      if (worn(x) > 0) continue;
      px.line(x, 59, x - 1, 49, '#3f7f38', 1);
      px.line(x + 1, 59, x + 1, 47, '#8ccb62', 1);
      px.line(x + 2, 59, x + 4, 50, '#3f7f38', 1);
    }
    for (let i = 0; i < 22; i++) {
      const x = i * 5, h = (i * 3) % 2;
      px.poly([[x, 61], [x + 1, 60 - h], [x + 3, 61]], '#3f7f38');
    }
    return;
  }

  // =====================================================================
  if (scene === 4) {
    px.rect(0, 0, 107, 61, '#d8ead8');
    for (let y = 11; y < 61; y += 12) px.rect(0, y, 107, 1, '#c6dcc8');
    for (let x = 14; x < 107; x += 16) px.rect(x, 0, 1, 61, '#c6dcc8');
    const cx = 77, oy = 3;
    // tap
    px.outlined(() => {
      px.rect(3, 20, 3, 32, '#a9b6c4');
      px.rect(3, 18, 9, 3, '#a9b6c4');
      px.rect(9, 18, 3, 6, '#a9b6c4');
    });
    px.rect(3, 20, 1, 30, '#ffffff');
    px.rect(4, 18, 7, 1, '#ffffff');

    head(cx, oy, 1, -1, Object.assign({}, KID, { up: true }));
    shirt(cx, oy, 1, -1, '#e8a02e', '#c07c1e');

    // plate, its foot in the suds
    px.outlined(() => px.ellipse(28, 34, 14, 14, '#ffffff'));
    px.ellipse(28.8, 34.8, 12.2, 12.2, '#dff0fa');
    px.ellipse(28, 34, 10.2, 10.2, '#5a9ad8');
    px.ellipse(28, 34, 9.2, 9.2, '#ffffff');
    px.line(20, 31, 23, 27, '#dff0fa', 1);

    // suds and basin
    const HI = [1, 3, 2, 4, 2, 3, 1, 1, 1];
    px.outlined(() => HI.forEach((h, i) => px.ellipse(6 + i * 5.1, 52 - h, 4, 3.8, '#ffffff')), '#8fb4cc');
    HI.forEach((h, i) => px.ellipse(7 + i * 5.1, 53 - h, 2, 1.6, '#dff0fa'));
    px.outlined(() => {
      px.rect(1, 53, 50, 3, '#f7f4ea');
      px.poly([[3, 56], [49, 56], [46, 62], [6, 62]], '#e2dccb');
    });
    px.rect(1, 53, 50, 1, '#ffffff');

    // the other hand holds the plate by its rim, thumb in front
    px.outlined(() => {
      px.line(69, 61, 46, 46, KID.skin, 5);
      px.sprite(GRIP, 37, 41, { s: KID.skin, d: KID.dark });
    });
    px.line(68, 62, 46, 48, KID.dark, 1);

    // near hand: fingers over the sponge, going round and round
    const hx = R(30 + Math.cos(sec * 3) * 2.6), hy = R(31 + Math.sin(sec * 3) * 2);
    px.outlined(() => {
      px.rect(hx - 11, hy - 4, 14, 7, '#ffc928');
      px.rect(hx - 11, hy + 3, 14, 2, '#35ad5c');
    });
    px.rect(hx - 10, hy - 3, 4, 1, '#fff0a0');
    px.rect(hx - 9, hy, 1, 1, '#c07c1e');
    px.rect(hx - 7, hy - 1, 1, 1, '#c07c1e');
    const ex = 69, ey = 57, wx = hx + 5, wy = hy + 1;
    const al = Math.hypot(ex - wx, ey - wy), nx = -(ey - wy) / al, ny = (ex - wx) / al;
    px.outlined(() => {
      px.poly([[wx - nx * 2.8, wy - ny * 2.8], [ex - nx * 4.2, ey - ny * 4.2], [ex + nx * 4.2, ey + ny * 4.2], [wx + nx * 2.8, wy + ny * 2.8]], KID.skin);
      px.sprite(HAND, hx - 4, hy - 3, { s: KID.skin, d: KID.dark });
    });
    px.line(R(wx + nx * 1.6 + 2), R(wy + ny * 1.6 + 1), R(ex + nx * 3), R(ey + ny * 3), KID.dark, 1);
    px.outlined(() => {
      px.line(83, 55, 69, 57, '#e8a02e', 9);
      px.ellipse(68, 57, 4.4, 4.8, '#e8a02e');
    });
    px.ellipse(84, 55.5, 6, 6, '#e8a02e');
    px.line(79, 51, 69, 53, '#ffc928', 1);

    // bubbles
    for (let i = 0; i < 3; i++) {
      const u = (sec * 0.12 + i * 0.37) % 1;
      const x = R(19 + i * 9 + Math.sin(sec + i * 2) * 1.5), y = R(16 - u * 11);
      px.ellipse(x, y, 2.4, 2.4, '#8fb4cc');
      px.ellipse(x, y, 1.5, 1.5, '#ffffff');
    }

    // a quiet, empty brain; then the tune pops up by itself and goes round
    const ring = mkRing(cx + 3.5, oy + 13.5, 12, 5);
    const from = 0.4, turn = 2.35 - (1 - t) / 0.35;
    if (turn > 0) trail(ring, from, turn, 2);
    if (turn >= 0.75) arrow(ring, from + turn - 0.75, false);
    for (let k = 2; k >= 0; k--) {
      const a = turn - k * 0.25;
      if (a < 0) continue;
      const q = ring(from + a);
      if (a < 0.06) noteT(q[0], q[1], N[k]);
      else noteS(q[0], q[1], N[k]);
    }
    ear(cx, oy, 1, -1, KID);
    return;
  }

  // =====================================================================
  // scene 5: two friends, one jigsaw; the tune fades away, then the puzzle fills the mind
  px.rect(0, 0, 107, 61, '#f3e3c4');
  px.rect(0, 35, 107, 12, '#e6d0a8');
  const cx = 80, oy = 3, s = 0.9;
  const chat = t > 0.68, beat = Math.sin(sec * 5);
  head(24, 5, 0.8, 1, Object.assign({}, PAL, { down: !chat, talk: chat && (beat > 0 || t > 0.93) }));
  ear(24, 5, 0.8, 1, PAL);
  shirt(24, 5, 0.8, 1, '#4a9a6a', '#357a50');
  head(cx, oy, s, -1, Object.assign({}, KID, { down: !chat, talk: chat && beat < -0.2 && t < 0.9 }));

  // a jigsaw of a fish in three pieces: head, middle, tail; each round knob fits the next piece
  const jig = (W, H) => {
    const a = R(W / 3), b = R(W * 2 / 3), mid = (H - 1) / 2, large = W > 30, r = large ? 2.6 : 1.7;
    const piece = (i, j) => {
      if (Math.hypot(i - (a + r * 0.55), j - mid) <= r) return 0;
      if (Math.hypot(i - (b + r * 0.55), j - mid) <= r) return 1;
      return i < a ? 0 : i < b ? 1 : 2;
    };
    const pic = (i, j) => {
      const dx = (i - W * 0.42) / (W * 0.31), dy = (j - mid) / (H * 0.4);
      const body = dx * dx + dy * dy <= 1;
      const fin = i >= W * 0.7 && i <= W * 0.91 && Math.abs(j - mid) <= (i - W * 0.66) * H * 0.4 / (W * 0.25);
      if (large) {
        if (i >= 9 && i <= 10 && j >= 4 && j <= 5) return K;
        if (i >= 9 && i <= 11 && j >= 3 && j <= 5) return '#ffffff';
      } else if (i === 5 && j === 4) return K;
      const p = piece(i, j);
      if ((i < W - 1 && piece(i + 1, j) !== p) || (j < H - 1 && piece(i, j + 1) !== p)) return body || fin ? '#a8641a' : '#1c4a8c';
      if (body) return dy < -0.5 ? '#fff0a0' : dy > 0.5 ? '#e8a02e' : '#ffc928';
      if (fin) return '#e8a02e';
      if ((j === 1 && i % 9 < 3) || (j === H - 2 && (i + 5) % 9 < 3)) return '#9accff';
      return '#2f86ea';
    };
    return (k, x, y) => {
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (piece(i, j) === k) px.set(R(x) + i, R(y) + j, pic(i, j));
    };
  };

  // in the brain: first the tune goes round, then it pales and is gone
  const ring = mkRing(83, 15.2, 11, 4.5), turn = 0.75 + t * 1.4;
  trail(ring, 0, 1, t < 0.22 ? 2 : t < 0.32 ? 1.5 : t < 0.42 ? 1 : 0);
  if (t < 0.3) arrow(ring, turn - 0.75, false);
  for (let n = 2; n >= 0; n--) {
    const q = ring(turn - n * 0.25), l = N[n][1];
    if (t < 0.26) noteS(q[0], q[1], N[n]);
    else if (t < 0.38) noteS(q[0], q[1], [l, l, l], GRV);
    else if (t < 0.45) noteS(q[0], q[1], [PHI, PHI, PHI], PSH);
  }
  // then the puzzle comes in, piece by piece, into the empty space
  const small = jig(24, 11), land = [0.48, 0.56, 0.66], which = [1, 2, 0];
  if (t >= land[0]) px.outlined(() => { for (let n = 0; n < 3; n++) if (t >= land[n]) small(which[n], 71, 10); });
  ear(cx, oy, s, -1, KID);
  shirt(cx, 1.5, s, -1, '#e8a02e', '#c07c1e');

  // the table
  px.rect(0, 46, 107, 15, '#b07a4a');
  px.rect(0, 45, 107, 1, K);
  px.rect(0, 46, 107, 1, '#d8a670');

  // on the table: the middle lies ready, the child brings the tail, the friend the head
  const TW = 44, TH = 13, x0 = 31, y0 = 47;
  const big = jig(TW, TH);
  const goT = ez((t - 0.22) / 0.16), goH = ez((t - 0.42) / 0.16);
  const tailOff = R(9 * (1 - goT)), headOff = R(-9 * (1 - goH));
  px.outlined(() => {
    big(1, x0, y0);
    if (goT >= 1) big(2, x0, y0);
    if (goH >= 1) big(0, x0, y0);
  });
  if (goT < 1) px.outlined(() => big(2, x0 + tailOff, y0));
  if (goH < 1) px.outlined(() => big(0, x0 + headOff, y0));

  // arms
  const arm = (left, edge, elbow, skin, dark, cloth, hi) => {
    const hx = left ? edge - 7 : edge - 3, hy = 50;
    px.outlined(() => {
      px.line(elbow, 56, left ? hx + 2 : hx + 7, hy + 4, skin, 5);
      px.sprite(HAND, hx, hy, { s: skin, d: dark }, left);
    });
    const sh = left ? elbow + 3 : elbow - 3;
    px.outlined(() => {
      px.line(sh, 48, elbow, 55, cloth, 8);
      px.ellipse(elbow, 55, 4.2, 4, cloth);
    });
    px.rect(sh - 3, 43, 7, 5, cloth);
    px.line(sh - 2, 49, elbow - 2, 54, hi, 1);
  };
  const backH = R(4 * ez((t - 0.6) / 0.08)), backT = R(4 * ez((t - 0.4) / 0.08));
  arm(true, x0 + headOff - backH, 11, PAL.skin, PAL.dark, '#4a9a6a', '#8fe09a');
  arm(false, x0 + TW + tailOff + backT, 96, KID.skin, KID.dark, '#e8a02e', '#ffc928');
}
