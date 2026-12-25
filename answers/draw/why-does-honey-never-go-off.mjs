// "Why does honey never go off?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why does honey never go off?', title = 'HONEY';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Honey hardly ever goes off because it is mostly sugar, with little water. Germs need water to grow, and honey leaves them almost none they can use.',
  'Bees do the drying themselves. They fan their wings over nectar until most water leaves, then seal thick honey in wax comb.',
  'The sugar helps too, because sugar loves water and holds tight to what\'s left. So even that water is locked away, like water soaked into a dry sponge.',
  'Honey is also slightly sour, and germs dislike that acidity. It\'s another reason mould and bacteria struggle to get started in the jar.',
  'Kept sealed, no damp air gets in to feed germs. If honey turns cloudy or grainy, that\'s just sugar crystallising, not going off.',
  'You may hear of honey from Egyptian tombs that was still good to eat. Nobody has good proof that anyone tasted it, but honey does keep for years and years.',
  'So keep the lid tight and use a dry spoon. One warning: never give honey to a baby under one. It can hold germs that make them very ill.'
];
export const seconds = [7.8, 7.7, 8.2, 8.2, 7.9, 7.2, 5.9];

export function draw(scene, t, px) {
  const K = '#1a1a24', sec = px.seconds || 0;
  const H0 = '#ffd95a', H1 = '#f7b024', H2 = '#de8412', H3 = '#a9560c';
  const GL = '#d3ebef', EM = '#9cc9d4', WH = '#ffffff', PINK = '#ef7f8c';
  const R = Math.round;

  // rounded box, with an optional clip [x0, y0, x1, y1]
  function rr(x, y, w, h, r, c, cl) {
    x = R(x); y = R(y); w = R(w); h = R(h);
    for (let i = 0; i < h; i++) {
      const d = Math.min(i, h - 1 - i);
      let ins = 0;
      if (d < r) ins = r - R(Math.sqrt(Math.max(0, r * r - (r - d - 0.5) * (r - d - 0.5))));
      let a = x + ins, b = x + w - ins;
      const yy = y + i;
      if (cl) {
        if (yy < cl[1] || yy >= cl[3]) continue;
        a = Math.max(a, cl[0]); b = Math.min(b, cl[2]);
      }
      if (b > a) px.rect(a, yy, b - a, 1, c);
    }
  }

  // six-sided cell with its point at the top
  function hex(cx, cy, r, c, top) {
    for (let d = -Math.floor(r); d <= r; d++) {
      if (top !== undefined && d < top) continue;
      const w = R(0.87 * r * Math.min(1, 2 * (1 - Math.abs(d) / r)));
      if (w >= 0) px.rect(cx - w, cy + d, w * 2 + 1, 1, c);
    }
  }

  function drop(x, y, s) {
    x = R(x); y = R(y);
    px.outlined(() => {
      px.poly([[x - s, y], [x, y - 2.3 * s], [x + s, y]], '#4db4ec');
      px.ellipse(x, y, s, s, '#4db4ec');
    });
    const h = Math.max(1, R(s / 3));
    if (s >= 3) px.ellipse(x + 1, y + 1, s - 2, s - 2, '#2f93d4');
    px.rect(x - R(s / 2), y - h, h, h + 1, '#e4f8ff');
  }

  // a germ standing on the line yb; dry 0 is lively, 1 is wilted with thirst
  function germ(x, yb, r, mood, dry, ph) {
    ph = ph || 0; dry = dry || 0;
    const st = dry < 0.3 ? 0 : dry < 0.7 ? 1 : 2;
    let C = [['#3c8f3a', '#66bf45', '#b4ec6a'], ['#4f8840', '#86b653', '#c3e083'], ['#64804c', '#a3b574', '#d3deaa']][st];
    if (mood === 'sour') C = ['#8a9a2c', '#bccb3e', '#e6ee86'];
    x = R(x); yb = R(yb);
    const rx = r * (1 - 0.12 * dry), ry = r * 0.9 * (1 - 0.1 * dry);
    const ft = Math.max(1, R(r / 6)), cy = R(yb - ft - ry);
    const n = r < 8 ? 5 : 7, L = 2 + r * 0.2, aw = r > 10 ? 3 : 2;
    px.outlined(() => {
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (0.95 + i / (n - 1) * 1.1) + Math.sin(sec * 2 + i + ph) * 0.07 * (1 - dry);
        const ca = Math.cos(a), sa = Math.sin(a), side = i < (n - 1) / 2 ? -1 : 1;
        const mx = ca * (rx + L * 0.5), my = sa * (ry + L * 0.5);
        const ex = ca * (rx + L) * (1 - dry) + (mx + side * L * 0.55) * dry;
        const ey = Math.min(yb - 2 - cy, sa * (ry + L) * (1 - dry) + (my + L * 0.5) * dry);
        px.line(R(x + ca * (rx - 1)), R(cy + sa * (ry - 1)), R(x + mx), R(cy + my), C[0], aw);
        px.line(R(x + mx), R(cy + my), R(x + ex), R(cy + ey), C[0], aw);
      }
      const fw = Math.max(2, R(r * 0.3)), fo = R(r * 0.55), fy = cy + R(ry * 0.5);
      px.rect(x - fo, fy, fw, yb - fy, C[0]);
      px.rect(x + fo - fw + 1, fy, fw, yb - fy, C[0]);
      px.ellipse(x, cy, rx, ry, C[0]);
    });
    px.ellipse(x - 0.5, cy - 0.5, rx - 1, ry - 1, C[1]);
    px.ellipse(x - rx * 0.42, cy - ry * 0.55, rx * 0.3, ry * 0.2, C[2]);
    const u = Math.max(1, R(r / 6)), e1 = x - 3 * u, e2 = x + u, ey = cy - 3 * u;
    if (mood === 'sour') {
      // eyes squeezed tight, mouth turned right down
      const w = Math.max(1, u);
      px.line(e1 - 1, ey, e1 + 2 * u - 1, ey + u, K, w);
      px.line(e1 + 2 * u - 1, ey + u, e1 - 1, ey + 2 * u, K, w);
      px.line(e2 + 2 * u, ey, e2, ey + u, K, w);
      px.line(e2, ey + u, e2 + 2 * u, ey + 2 * u, K, w);
      px.rect(x - 2 * u, cy + u, 4 * u, u, K);
      px.rect(x - 3 * u, cy + 2 * u, u, u, K);
      px.rect(x + 2 * u, cy + 2 * u, u, u, K);
    } else if (st === 2) {
      // heavy, sad eyelids and a small frown
      px.rect(e1, ey + u, 2 * u, u, K);
      px.rect(e2, ey + u, 2 * u, u, K);
      px.rect(e1 - u, ey + 2 * u, u, u, K);
      px.rect(e2 + 2 * u, ey + 2 * u, u, u, K);
      px.rect(e1, ey + 2 * u, u, u, WH);
      px.rect(e1 + u, ey + 2 * u, u, u, K);
      px.rect(e2 + u, ey + 2 * u, u, u, WH);
      px.rect(e2, ey + 2 * u, u, u, K);
      px.rect(x - u, cy + u, 2 * u, u, K);
      px.rect(x - 2 * u, cy + 2 * u, u, u, K);
      px.rect(x + u, cy + 2 * u, u, u, K);
    } else {
      px.rect(e1, ey, 2 * u, 3 * u, WH);
      px.rect(e2, ey, 2 * u, 3 * u, WH);
      px.rect(e1 + u, ey + u, u, 2 * u, K);
      px.rect(e2, ey + u, u, 2 * u, K);
      if (st === 0) {
        px.rect(x - 2 * u, cy + 2 * u, 4 * u, u, K);
        px.rect(x - 3 * u, cy + u, u, u, K);
        px.rect(x + 2 * u, cy + u, u, u, K);
        if (u > 1) px.rect(x - u, cy + 3 * u, 2 * u, u, PINK);
      } else px.rect(x - u, cy + 2 * u, 2 * u, u, K);
    }
    return cy;
  }

  const BEE = [
    '......www...',
    '.....wwwww..',
    'k.k..wwwww..',
    '.kkk..www...',
    'kkkkyybbyyb.',
    'kekkyybbyybb',
    'kkkkyybbyyb.',
    '.kk.yybbyy..',
    '....k.k.k...'];

  function jarLabel(cx, cy) {
    px.outlined(() => px.ellipse(cx, cy, 10, 7, '#fff4d6'), H3);
    px.sprite(BEE, cx - 6, cy - 5, { k: K, e: WH, y: '#f2a92c', b: '#3b2416', w: '#8fc3dc' });
  }

  // glass jar; y is the top of its rim
  function jar(x, y, w, h, level) {
    px.outlined(() => {
      rr(x + 3, y, w - 6, 7, 1, GL);
      rr(x, y + 4, w, h - 4, 7, GL);
    });
    px.rect(x + 5, y + 2, w - 10, 6, EM);
    rr(x + 2, y + 6, w - 4, h - 8, 5, EM);
    const b = y + h, a = [x + 2, y + 6, w - 4, h - 8, 5];
    rr(...a, H1, [x, level, x + w, b]);
    rr(...a, H2, [x + w - 9, level, x + w, b]);
    rr(...a, H2, [x, b - 6, x + w, b]);
    rr(...a, H3, [x + w - 4, level, x + w, b]);
    rr(...a, H0, [x, level, x + w - 4, level + 2]);
    px.rect(x + 5, level + 4, 2, Math.max(1, b - level - 16), '#ffeb9e');
    px.rect(x + 5, b - 10, 2, 2, '#ffeb9e');
    px.rect(x + 4, y + 1, 6, 1, WH);
  }

  function lid(x, y, w, off) {
    px.outlined(() => rr(x, y, w, 9, 2, '#c8402e'));
    px.rect(x + 2, y, w - 4, 1, '#f08a6c');
    px.rect(x + 1, y + 1, w - 2, 2, '#e2604a');
    for (let i = x + 2; i < x + w - 2; i++) {
      if ((((i + off) % 4) + 4) % 4 === 0) px.rect(i, y + 4, 1, 4, '#8f2620');
    }
    px.rect(x + 2, y + 8, w - 4, 1, '#8f2620');
  }

  function kitchen() {
    px.rect(0, 0, 107, 61, '#3c7a94');
    px.rect(0, 53, 107, 8, '#a8734a');
    px.rect(0, 53, 107, 1, '#c99463');
    px.rect(0, 58, 107, 1, '#8f5d3a');
  }

  // ---------------------------------------------------------------- 0
  if (scene === 0) {
    kitchen();
    const dry = px.ease(0.34, 0.8), grow = px.ease(0.3, 0.8);
    const hw = y => {
      const v = (y - 28) / 29;
      if (v < 0 || v > 1) return 0;
      if (v < 0.3) return R(18 * Math.sqrt(1 - Math.pow((0.3 - v) / 0.34, 2)));
      return R(18 * Math.pow(1 - Math.pow((v - 0.3) / 0.7, 1.7), 0.75));
    };
    px.outlined(() => {
      for (let y = 28; y < 57; y++) px.rect(25 - hw(y), y, hw(y) * 2 + 1, 1, '#d8323a');
    });
    for (let y = 34; y < 57; y++) {
      const w = hw(y), q = R(w * 0.7);
      px.rect(25 + q, y, w - q + 1, 1, '#a82030');
    }
    px.ellipse(13, 38, 3, 4, '#f2666a');
    [38, 43, 48, 53].forEach((y, j) => {
      for (let i = -3; i <= 3; i++) {
        const x = 25 + i * 8 + (j % 2) * 4;
        if (Math.abs(x - 25) < hw(y) - 2) px.rect(x, y, 1, 2, '#ffd76a');
      }
    });
    // fluffy mould: ragged clumps with hairs, spreading over the berry's edge
    const clumps = [[35, 40, 4.2, 0.28], [29, 42, 3.4, 0.38], [38, 44, 3, 0.44], [32, 47, 3, 0.5], [25, 46, 2.2, 0.58]]
      .map(c => [c[0], c[1], c[2] * px.ease(c[3], c[3] + 0.24)]).filter(c => c[2] > 0.5);
    clumps.forEach(c => {
      const q = c[2] + 2;
      for (let y = R(c[1] - q); y <= c[1] + q; y++) {
        for (let x = R(c[0] - q); x <= c[0] + q; x++) {
          const dx = x - c[0], dy = y - c[1];
          if (dx * dx + dy * dy < q * q && Math.abs(x - 25) <= hw(y)) px.set(x, y, '#86202c');
        }
      }
    });
    clumps.forEach((c, j) => {
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * Math.PI * 2 + j * 0.7, l = c[2] + 1.4 + (i * 5 + j) % 3 * 0.8;
        const ex = R(c[0] + Math.cos(a) * l), ey = R(c[1] + Math.sin(a) * l);
        px.line(c[0], c[1], ex, ey, '#dde4d6');
        if (i % 2 === 0) px.set(ex, ey, '#8fa088');
      }
    });
    clumps.forEach(c => px.ellipse(c[0], c[1], c[2], c[2] * 0.9, '#bcc8b4'));
    clumps.forEach(c => px.ellipse(c[0] - 0.8, c[1] - 0.8, c[2] * 0.7, c[2] * 0.6, '#eaefe5'));
    clumps.forEach((c, j) => {
      if (c[2] > 1.8) {
        px.set(c[0] + 1, c[1] + 1, '#74906a');
        px.set(c[0] - 1 - (j % 2), c[1], '#74906a');
        px.set(c[0] + 1, c[1] - 2, '#8fa088');
      }
    });
    // leaves and stalk
    px.outlined(() => {
      px.poly([[24, 32], [12, 28], [9, 33], [17, 34]], '#3f9b3c');
      px.poly([[24, 32], [37, 28], [40, 33], [32, 34]], '#3f9b3c');
      px.poly([[18, 31], [31, 31], [25, 38]], '#3f9b3c');
      px.poly([[16, 31], [24, 30], [17, 37]], '#3f9b3c');
      px.poly([[33, 31], [25, 30], [32, 37]], '#3f9b3c');
      px.line(25, 31, 27, 24, '#3f9b3c', 3);
    });
    px.line(13, 30, 23, 32, '#7ecb58');
    px.line(35, 30, 27, 32, '#7ecb58');
    px.line(25, 33, 25, 36, '#7ecb58');
    // the strawberry is wet: the germs beside it grow
    drop(20, 44, 2);
    drop(25, 55, 2);
    germ(10, 57, 4 + 1.5 * grow, 'happy', 0, 1);
    germ(44, 57, 4 + 1.4 * grow, 'happy', 0, 3);
    // the honey is dry: the germs on it wilt and never grow
    jar(55, 20, 48, 38, 36);
    germ(68, 36, 6, 'happy', dry, 0);
    germ(89, 36, 6, 'happy', dry, 2);
    jarLabel(79, 47);
    return;
  }

  // ---------------------------------------------------------------- 1
  if (scene === 1) {
    px.rect(0, 0, 107, 61, '#edc768');
    const cells = [[4, 10], [32, 10], [18, 34], [46, 34], [4, 58], [32, 58]];
    cells.forEach(c => {
      hex(c[0], c[1], 14.5, '#b87c2a');
      hex(c[0], c[1], 13, '#8a5a22');
      hex(c[0] + 1, c[1] + 2, 10, '#a06c2c');
    });
    // thin and pale first, thick and golden last
    const FL = ['#fdf6d2', '#fbeaa4', '#f8d568', '#f7b733', '#f0a01c'];
    const SH = ['#eadfa8', '#e8cf7c', '#e6b944', '#e09a22', '#d07c10'];
    const nect = [[60, 10, 0], [88, 10, 1], [74, 34, 0], [102, 34, 1], [60, 58, 0], [88, 58, 1]];
    nect.forEach((c, i) => {
      // the bottom left cell has only just been filled, so it lags behind
      const k = px.ease(0.12 + i * 0.02, 0.66 + i * 0.012) * (i === 4 ? 0.3 : 1);
      const q = Math.min(4, Math.floor(k * 4.99));
      const top = -13 + R(7 * k);
      hex(c[0], c[1], 14.5, '#b87c2a');
      hex(c[0], c[1], 13, '#8a5a22');
      hex(c[0], c[1], 13, SH[q], top);
      hex(c[0] - 1, c[1] - 1, 11, FL[q], top + 1);
      px.rect(c[0] - 7, c[1] - 3, 2, 6, WH);
      px.rect(c[0] - 7, c[1] + 5, 2, 2, WH);
      if (q < 2) {
        // ripples: it is still runny
        const s = R(Math.sin(sec * 1.5 + i));
        px.rect(c[0] - 2 + s, c[1] + 4, 7, 1, SH[q]);
        px.rect(c[0] - s, c[1] - 6, 6, 1, SH[q]);
      }
      if (c[2]) {
        const w = px.ease(0.72 + i * 0.008, 0.84);
        if (w > 0.02) {
          const f = (r, d) => r <= 0 ? 0 : Math.max(0, R(0.87 * r * Math.min(1, 2 * (1 - Math.abs(d) / r))));
          for (let d = -13; d <= 13; d++) {
            const o = f(13, d), n = w > 0.98 ? 0 : f(13 * (1 - w), d);
            if (o <= 0) continue;
            if (n > 0) {
              px.rect(c[0] - o, c[1] + d, o - n, 1, '#d9b46c');
              px.rect(c[0] + n + 1, c[1] + d, o - n, 1, '#d9b46c');
            } else px.rect(c[0] - o, c[1] + d, o * 2 + 1, 1, '#d9b46c');
          }
          if (w > 0.98) {
            hex(c[0] - 1, c[1] - 1, 10, '#ecd094');
            hex(c[0] - 3, c[1] - 3, 5, '#f8e6b8');
            px.line(c[0] - 4, c[1] + 6, c[0] + 5, c[1] + 6, '#c0964c');
            px.line(c[0] + 3, c[1] - 4, c[0] + 7, c[1] - 1, '#c0964c');
          }
        }
      }
    });
    // air from the wings
    [17, 27, 43, 51].forEach((y, i) => {
      const x = 58 + ((sec * 14 + i * 13) % 42);
      px.line(R(x), y, R(x) + 6, y, WH);
    });
    // water leaving
    [[60, 14, 0], [74, 38, 0], [56, 57, 1], [88, 16, 0], [98, 38, 0], [65, 58, 1], [86, 58, 0]].forEach((d, i) => {
      if (!d[2] && t > 0.7) return;
      const p = (sec * 0.25 + i * 0.37) % 1;
      drop(d[0] + p * 9, d[1] - 1 - p * 14, p > 0.75 ? 1 : 2);
    });
    // bee
    const BD = '#3b2416';
    px.outlined(() => {
      px.line(20, 37, 15, 43, BD, 2); px.line(15, 43, 13, 51, BD, 2);
      px.line(26, 38, 25, 45, BD, 2); px.line(25, 45, 28, 53, BD, 2);
      px.line(31, 37, 37, 45, BD, 2); px.line(37, 45, 41, 54, BD, 2);
      px.line(9, 25, 7, 18, BD, 1); px.line(7, 18, 2, 17, BD, 1);
      px.line(13, 24, 14, 17, BD, 1); px.line(14, 17, 10, 13, BD, 1);
      for (let i = -15; i <= 14; i++) {
        const h = 10 * Math.sqrt(1 - (i / 15.6) * (i / 15.6)), yc = 33 + i * 0.25;
        const dk = Math.floor((i + 15) / 5) % 2 === 1;
        const y0 = R(yc - h), hh = Math.max(1, R(2 * h));
        px.rect(41 + i, y0, 1, hh, dk ? BD : '#f2a92c');
        if (hh > 9) {
          px.rect(41 + i, y0 + 2, 1, 3, dk ? '#6a452a' : '#ffd36a');
          px.rect(41 + i, y0 + hh - 4, 1, 4, dk ? '#28160e' : '#c97c1a');
        }
      }
      px.ellipse(25, 29, 10, 10, '#c9822a');
      px.ellipse(11, 31, 7, 8, '#6a452a');
    });
    px.ellipse(24, 27, 8, 7, '#e8a942');
    px.ellipse(22, 24, 5, 3, '#ffd98a');
    [[18, 33], [22, 36], [27, 35], [31, 32], [28, 29]].forEach(p => px.rect(p[0], p[1], 1, 2, '#c9822a'));
    px.ellipse(9, 30, 3, 4, K);
    px.rect(8, 28, 2, 2, WH);
    px.line(6, 37, 9, 38, K);
    const wing = (x, y, len, wid, a, c) => {
      const pts = [];
      for (let i = 0; i < 18; i++) {
        const th = i / 18 * Math.PI * 2, u = len / 2 - len / 2 * Math.cos(th);
        const v = wid / 2 * Math.sin(th) * (0.55 + 0.6 * u / len);
        pts.push([x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]);
      }
      px.poly(pts, c);
    };
    // the whole wing stays inside the picture at the top of its beat
    const f = Math.sin(sec * 12) * 0.22;
    px.outlined(() => wing(29, 23, 21, 10, -0.06 + f * 0.8, '#b4d9e8'));
    px.outlined(() => wing(26, 22, 29, 12, -0.44 + f, '#e2f4fb'));
    const wa = -0.44 + f;
    px.line(28, 21, R(26 + 24 * Math.cos(wa)), R(22 + 24 * Math.sin(wa)), '#8fbfd4');
    px.line(R(26 + 12 * Math.cos(wa)), R(22 + 12 * Math.sin(wa)),
      R(26 + 21 * Math.cos(wa + 0.17)), R(22 + 21 * Math.sin(wa + 0.17)), '#8fbfd4');
    return;
  }

  // ---------------------------------------------------------------- 2
  if (scene === 2) {
    const top = 26;
    // looking through the side of the jar: air above, honey below
    px.rect(0, 0, 107, 61, '#86b7c6');
    px.rect(0, 0, 107, 7, '#94c3d0');
    px.rect(0, top, 107, 35, H1);
    px.rect(0, top, 107, 2, H0);
    px.rect(0, 54, 107, 7, '#eb9f1e');
    [[8, 0], [43, 0.5], [63, 0.2], [98, 0.7]].forEach(b => {
      const p = (sec * 0.07 + b[1]) % 1, y = R(58 - p * 27);
      px.ellipse(b[0], y, 1, 1, '#ffe48a');
    });
    px.outlined(() => {
      px.rect(-3, -3, 7, 70, GL);
      px.rect(103, -3, 7, 70, GL);
    });
    px.rect(1, 4, 1, 48, WH);
    px.rect(105, 0, 2, 61, '#a8d0da');

    // a grain of sugar: a little cube with a face
    const sugar = (x, y) => {
      px.outlined(() => px.rect(x - 4, y - 4, 9, 9, '#fff6dc'));
      px.rect(x + 3, y - 4, 2, 9, '#e6d3a2'); px.rect(x - 4, y + 3, 9, 2, '#e6d3a2');
      px.rect(x - 4, y - 4, 7, 1, WH); px.rect(x - 4, y - 4, 1, 7, WH);
      px.rect(x - 2, y - 2, 1, 2, K); px.rect(x + 1, y - 2, 1, 2, K);
      px.rect(x - 1, y + 1, 2, 1, '#8a5a34');
    };
    // the germ wants the water, and stays thirsty
    germ(53, top, 10, 'happy', px.ease(0.57, 0.83), 0);

    const starts = [[13, 33], [24, 33], [40, 55], [28, 55], [15, 55], [11, 44]];
    const ends = [[0, -11], [10, -5], [10, 6], [0, 11], [-10, 6], [-10, -5]];
    const cluster = (mir, a, b) => {
      const k = px.ease(a, b), grab = px.ease(b - 0.05, b + 0.1);
      const mx = x => mir ? 106 - x : x;
      const dx = 38 - 12 * k, dy = 41 + 5 * k + Math.sin(sec * 1.6 + (mir ? 2 : 0)) * (1 - k);
      drop(mx(dx), dy, 5);
      const ps = starts.map((s, i) => {
        const wob = Math.sin(sec * 1.3 + i * 2) * 0.9 * (1 - k);
        return [R(mx(s[0] + (26 + ends[i][0] - s[0]) * k)), R(s[1] + (44 + ends[i][1] - s[1]) * k + wob)];
      });
      // little arms that take hold of the drop
      if (grab > 0.05) {
        ps.forEach((p, i) => {
          if (i === 0 || i === 3) return;
          const vx = mx(26) - p[0], vy = 45 - p[1], l = Math.sqrt(vx * vx + vy * vy) || 1;
          const g = 3 + 4 * grab;
          px.outlined(() => px.line(p[0], p[1], R(p[0] + vx / l * g), R(p[1] + vy / l * g), '#fff3cf', 2));
        });
      }
      ps.forEach(p => sugar(p[0], p[1]));
    };
    cluster(false, 0.13, 0.43);
    cluster(true, 0.28, 0.58);
    px.label('sugar', 53, 45);
    return;
  }

  // ---------------------------------------------------------------- 3
  if (scene === 3) {
    const top = 46;
    px.rect(0, 0, 107, 61, '#3c7a94');
    px.rect(8, 8, 91, 53, '#86b7c6');
    // honey
    px.rect(8, top, 91, 15, H1);
    px.rect(8, top, 91, 2, H0);
    px.rect(8, 57, 91, 4, H2);
    px.rect(93, top + 2, 6, 13, H2);
    px.rect(12, 50, 2, 5, '#ffeb9e');
    [[26, 0.1], [60, 0.6]].forEach(b => {
      const p = (sec * 0.06 + b[1]) % 1, y = R(59 - p * 9);
      px.ellipse(b[0], y, 1, 1, '#ffe48a');
    });
    // honey dipper, standing in the open jar
    const stick = (y0, y1, c, w, o) => {
      for (let y = y0; y <= y1; y++) px.rect(R(80 + (y + 2) / 6) - 1 + (o || 0), y, w, 1, c);
    };
    px.outlined(() => stick(12, 46, '#c98d4f', 3));
    stick(12, 46, '#e6b57a', 1);
    px.outlined(() => {
      [4, 6, 7, 6, 4].forEach((w, i) => {
        px.rect(88 - w, 47 + i * 3, w * 2 + 1, 2, '#c07a22');
        px.rect(86, 49 + i * 3, 5, 1, '#8f5212');
      });
    }, '#7a430c');
    [4, 6, 7, 6, 4].forEach((w, i) => px.rect(89 - w, 47 + i * 3, 4, 1, '#e8a846'));
    // glass sides
    px.outlined(() => {
      px.rect(5, 8, 4, 60, GL);
      px.rect(98, 8, 4, 60, GL);
    });
    px.rect(6, 16, 1, 38, WH);
    px.rect(99, 14, 2, 47, '#a8d0da');
    // round open mouth of the jar, with the stick coming up through it
    px.outlined(() => px.ellipse(53, 8, 50, 6, GL));
    px.ellipse(53, 8, 45, 4, K);
    px.ellipse(53, 8, 44, 3, '#5b93a8');
    stick(12, 13, '#d9c3a4', 3);
    px.outlined(() => stick(-3, 10, '#c98d4f', 3));
    stick(-3, 10, '#e6b57a', 1);
    px.rect(22, 12, 26, 1, WH);
    // the germs taste it
    const hopAt = k => t > k && t < k + 0.14 ? Math.sin((t - k) / 0.14 * Math.PI) : 0;
    const shiver = k => t > k + 0.14 && t < 0.85 ? R(Math.sin(sec * 6 + k * 20) * 0.9) : 0;
    const s0 = t > 0.34, s1 = t > 0.44, s2 = t > 0.5;
    germ(18 + shiver(0.44), top - 3 * hopAt(0.44), 5, s1 ? 'sour' : 'happy', 0, 1);
    germ(70 + shiver(0.5), top - 3 * hopAt(0.5), 6, s2 ? 'sour' : 'happy', 0, 4);
    if (s0) px.label('sour', 34, 54);
    const gx = 44 + shiver(0.34);
    const cy = germ(gx, top - 2 * hopAt(0.34), 12, s0 ? 'sour' : 'happy', 0, 0);
    if (!s0) {
      // one long lick, right down to the honey
      const lick = px.ease(0.03, 0.16) * (1 - px.ease(0.27, 0.33));
      if (lick > 0.05) {
        const y0 = cy + 5, h = Math.max(2, R((top + 2 - y0) * lick));
        px.outlined(() => rr(gx - 3, y0, 6, h, 2, PINK));
        px.rect(gx - 1, y0, 1, Math.max(1, h - 2), '#c9566a');
        if (t > 0.16) px.rect(gx - 2, y0 + h - 2, 4, 2, H0);
      }
    }
    return;
  }

  // ---------------------------------------------------------------- 4
  if (scene === 4) {
    kitchen();
    // a mug of hot tea
    const M1 = '#ece6d6', M2 = '#c9c0a8', BAND = '#4f9a62';
    px.outlined(() => rr(3, 35, 14, 16, 5, M1));
    rr(6, 38, 9, 10, 3, K);
    rr(7, 39, 8, 8, 2, '#3c7a94');
    px.outlined(() => {
      px.ellipse(27, 31, 14, 4, M1);
      px.rect(13, 31, 29, 18, M1);
      rr(13, 38, 29, 20, 4, M1);
    });
    px.rect(36, 35, 6, 19, M2);
    px.rect(17, 56, 20, 2, M2);
    px.rect(13, 43, 29, 6, BAND);
    px.rect(36, 43, 6, 6, '#36734a');
    px.rect(16, 37, 2, 5, WH);
    px.ellipse(27, 31, 12, 3, '#8a5a34');
    px.ellipse(27, 32, 11, 2, '#b97a45');
    px.rect(20, 32, 6, 1, '#d9a26c');
    // thin wisps of steam
    for (let i = 0; i < 3; i++) {
      const n = i === 1 ? 17 : 13;
      for (let k = 0; k < n; k++) {
        const x = 20 + i * 7 + R(Math.sin(k * 0.5 - sec * 1.8 + i) * 1.5);
        px.rect(x, 28 - k, k < n - 5 ? 2 : 1, 1, k < n - 6 ? '#dff0f5' : '#a5cbd7');
      }
    }
    // the sealed jar
    jar(55, 19, 48, 39, 29);
    const k = px.ease(0.44, 0.82), top = R(56 - 16 * k);
    if (k > 0.02) {
      // sugar crystals growing up from the bottom
      const a = [57, 25, 44, 31, 5];
      rr(...a, '#f4d88c', [55, top, 103, 58]);
      rr(...a, '#e2b85e', [96, top, 103, 58]);
      for (let gy = 0; gy < 6; gy++) {
        for (let gx = 0; gx < 9; gx++) {
          const x = 59 + gx * 5 + (gy % 2) * 2, y = 53 - gy * 3 - ((gx * 5 + gy) % 3 === 0 ? 1 : 0);
          if (y < top || x > 97) continue;
          px.rect(x, y, 2, 2, '#fff9e2');
          px.set(x + 1, y + 1, '#c9964a');
          if ((gx + gy) % 3 === 0) px.set(x + 3, y, '#c9964a');
        }
      }
      if (k > 0.1) {
        for (let i = 0; i < 8; i++) px.rect(60 + i * 5, top - 1 - (i % 2), 3, 2, '#fff9e2');
      }
    }
    jarLabel(79, 40);
    lid(56, 12, 46, 0);
    if (k > 0.5) px.label('sugar', 79, 53);
    px.label('damp air', 18, 5);
    // the damp drifts over, meets the lid and bounces off
    [{ h: [51, 17], b: [43, 11], c: 2 }, { h: [67, 8], b: [74, 6], c: 5 },
      { h: [51, 16], b: [45, 24], c: 2 }, { h: [86, 8], b: [94, 6], c: 5 }].forEach((d, i) => {
      const p = (sec * 0.17 + i * 0.25) % 1, sx = 23 + i * 3, sy = 13;
      let x, y, s = 2;
      if (p < 0.65) {
        const q = p / 0.65;
        x = sx + (d.h[0] - sx) * q;
        y = sy + (d.h[1] - sy) * q - Math.sin(q * Math.PI) * d.c;
        if (p < 0.07) s = 1;
      } else {
        const q = (p - 0.65) / 0.35;
        x = d.h[0] + (d.b[0] - d.h[0]) * q;
        y = d.h[1] + (d.b[1] - d.h[1]) * q;
        if (q > 0.55) s = 1;
      }
      drop(x, y, s);
    });
    return;
  }

  // ---------------------------------------------------------------- 5
  if (scene === 5) {
    px.rect(0, 0, 107, 61, '#8d6c49');
    for (let r = 0; r < 5; r++) {
      px.rect(0, r * 11 + 10, 107, 1, '#775839');
      for (let c = 0; c < 6; c++) px.rect(c * 22 + (r % 2) * 11, r * 11, 1, 10, '#775839');
    }
    px.rect(0, 53, 107, 8, '#b08a58');
    px.rect(0, 53, 107, 1, '#cba56e');
    // an ankh painted on the wall
    px.ellipse(47, 6, 3, 3, '#4f2f22');
    px.ellipse(47, 6, 1, 1, '#8d6c49');
    px.rect(43, 10, 9, 2, '#4f2f22');
    px.rect(46, 10, 3, 9, '#4f2f22');
    // an old cobweb in the corner
    const WEB = '#c9b89c', sp = [[-18, 1], [-15, 10], [-6, 16], [0, 19]];
    sp.forEach(s => px.line(106, 0, 106 + s[0], s[1], WEB));
    [0.45, 0.85].forEach(f => {
      for (let i = 0; i < 3; i++) {
        px.line(R(106 + sp[i][0] * f), R(sp[i][1] * f), R(106 + sp[i + 1][0] * f), R(sp[i + 1][1] * f), WEB);
      }
    });
    // golden mummy case
    const G = '#e8b23a', GD = '#b57d1e', GH = '#ffe08a', BL = '#2b5f9e';
    px.outlined(() => {
      px.poly([[8, 25], [34, 25], [37, 32], [32, 49], [31, 58], [11, 58], [10, 49], [5, 32]], G);
      px.ellipse(21, 11, 11, 8, G);
      px.poly([[10, 11], [32, 11], [35, 28], [7, 28]], G);
    });
    for (let y = 6; y < 28; y += 4) {
      const w = y < 11 ? R(10 * Math.sqrt(1 - Math.pow((y - 11) / 8.5, 2))) : 10 + R((y - 11) * 0.17);
      px.rect(21 - w, y, w * 2 + 1, 2, BL);
    }
    px.outlined(() => px.ellipse(21, 14, 6, 7, '#f3c552'));
    px.ellipse(19, 12, 3, 4, GH);
    px.rect(17, 12, 3, 1, K); px.rect(23, 12, 3, 1, K);
    px.rect(17, 13, 3, 1, WH); px.rect(23, 13, 3, 1, WH);
    px.set(18, 13, K); px.set(24, 13, K);
    px.rect(21, 14, 1, 3, GD);
    px.rect(19, 18, 5, 1, '#9c4a2a');
    px.rect(20, 3, 3, 4, '#c8402e');
    px.outlined(() => px.rect(20, 21, 3, 6, BL));
    px.line(9, 31, 26, 37, GD, 3); px.line(33, 31, 16, 37, GD, 3);
    px.line(9, 30, 26, 36, GH, 1); px.line(33, 30, 16, 36, GH, 1);
    px.rect(10, 41, 23, 2, BL);
    px.rect(11, 44, 21, 1, '#c8402e');
    px.rect(19, 46, 5, 11, BL);
    px.rect(21, 46, 1, 11, GH);
    px.rect(12, 50, 6, 1, GD); px.rect(25, 50, 6, 1, GD);
    px.rect(12, 54, 6, 1, GD); px.rect(25, 54, 6, 1, GD);
    // the clay pot
    const P1 = '#c4733f', P0 = '#e09a62', P2 = '#98502a', CUT = '#f0c294';
    const ow = y => {
      let w = 0;
      if (y >= 16 && y <= 56) w = 26 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 36) / 20.5, 2)));
      if (y < 20) w = Math.max(w, 11);
      if (y >= 48) w = Math.max(w, 13);
      return R(w);
    };
    px.outlined(() => {
      for (let y = 11; y < 58; y++) px.rect(71 - ow(y), y, ow(y) * 2 + 1, 1, P1);
      rr(57, 9, 29, 4, 1, P1);
      rr(62, 3, 19, 6, 2, '#d8b98a');
    });
    px.rect(58, 9, 20, 1, P0);
    px.rect(64, 4, 10, 1, '#f3dcb4');
    px.rect(58, 56, 27, 2, P2);
    px.ellipse(50, 39, 2, 3, P0);
    px.rect(62, 14, 2, 4, P0);
    // inside: thick clay wall, dark air, and honey gone dark, thick and grainy
    const A0 = '#eda838', A1 = '#c4700f', A2 = '#93480c', GR = '#cf8f38', GR2 = '#a9682a';
    const Y0 = 14, Y1 = 55, FLOOR = 52, LEVEL = 29, GRAIN = 41, OPEN = 0.35;
    const edge = (y, c) => R(71 - ow(y) * c);
    for (let y = Y0; y <= Y1; y++) {
      const a = edge(y, OPEN), o = ow(y);
      px.rect(a, y, 71 + o - a + 1, 1, CUT);
      if (y <= FLOOR) {
        const b = 71 + o - 4;
        px.rect(a, y, b - a + 1, 1, y < LEVEL ? '#4a2a1e' : y < LEVEL + 2 ? A0 : y >= GRAIN ? GR : A1);
        if (y >= LEVEL + 2) px.rect(b - 4, y, 5, 1, y >= GRAIN ? GR2 : A2);
        px.set(b + 1, y, P2);
      }
    }
    // stiff, lumpy surface
    [[65, 4], [73, 6], [84, 4]].forEach(l => px.rect(l[0], LEVEL - 1, l[1], 1, A0));
    // sugar grains settled at the bottom
    for (let gy = 0; gy < 4; gy++) {
      for (let gx = 0; gx < 6; gx++) {
        const x = 66 + gx * 5 + (gy % 2) * 2, y = GRAIN + 1 + gy * 3;
        if (x < edge(y, OPEN) + 2 || x > 71 + ow(y) - 7) continue;
        px.rect(x, y, 2, 2, '#f3d79a');
        px.set(x + 1, y + 1, A2);
      }
    }
    for (let i = 0; i < 6; i++) px.rect(65 + i * 5, GRAIN - 1, 3, 1, GR);
    px.rect(66, 33, 2, 4, '#f6c76a');
    px.rect(R(67 + ((sec * 2.5) % 18)), LEVEL, 4, 1, '#ffe3a0');
    // the front of the pot slides away from right to left
    const c = -1.1 + (1.1 + OPEN) * px.ease(0.1, 0.45);
    for (let y = Y0; y <= Y1; y++) {
      const o = ow(y), xf = edge(y, OPEN), x1 = 71 + o, x0 = edge(y, c);
      const e = Math.min(x0, x1 + 1);
      if (e > xf) {
        px.rect(xf, y, e - xf, 1, P1);
        const s = Math.max(xf, 71 + R(o * 0.7));
        if (e > s) px.rect(s, y, e - s, 1, P2);
      }
      if (x0 <= x1) {
        px.rect(x0, y, Math.min(2, x1 - x0 + 1), 1, CUT);
        px.set(x0 - 1, y, P2);
      }
    }
    // painted bands on what is left of the outside, and a bee to say honey
    for (let x = 46; x <= 96; x++) {
      const z = [0, 1, 2, 1][x % 4];
      [21, 44].forEach(b => {
        const y = b + z;
        if (Math.abs(x - 71) < ow(y) - 1 && x < edge(y, c) - 2) px.set(x, y, '#4f2f22');
      });
    }
    px.sprite(BEE, 49, 27, { k: '#4f2f22', e: '#f3dcb4', y: '#ffd069', b: '#4f2f22', w: '#f3dcb4' });
    return;
  }

  // ---------------------------------------------------------------- 6
  kitchen();
  const SK = '#a86c46', SKD = '#7d4a2e', SKH = '#c78a60';
  const SL = '#e0b13c', SLD = '#b5862a', SLH = '#f3cd6a';
  jar(4, 22, 44, 36, 32);
  jarLabel(26, 45);
  // a hand brings the lid down, screws it tight and goes
  const lidY = R(5 + 9 * px.ease(0, 0.13)), twist = px.ease(0.12, 0.27), lift = px.ease(0.28, 0.37);
  lid(5, lidY, 42, R(12 * twist));
  if (lift < 0.99) {
    const x = R(29 - 6 * twist), y = R(lidY - 28 * lift);
    px.outlined(() => px.rect(x - 8, y - 32, 17, 26, SL));
    px.rect(x - 8, y - 32, 3, 26, SLH);
    px.rect(x + 5, y - 32, 4, 26, SLD);
    px.outlined(() => rr(x - 9, y - 8, 19, 9, 3, SK));
    px.rect(x - 5, y - 8, 10, 1, SKH);
    // four fingers over the front of the lid
    for (let i = 0; i < 4; i++) {
      const long = i === 1 || i === 2 ? 9 : 7;
      px.outlined(() => rr(x - 9 + i * 5, y - 2, 4, long, 1, SK));
      px.rect(x - 9 + i * 5, y - 1, 1, long - 3, SKH);
      px.rect(x - 8 + i * 5, y - 4 + long, 2, 1, '#e0b090');
    }
    px.rect(x - 8, y - 3, 17, 2, SK);
  }
  // spoon
  px.outlined(() => {
    px.ellipse(64, 15, 7, 10, '#c3ccd6');
    px.rect(63, 24, 3, 22, '#c3ccd6');
  });
  px.ellipse(64, 15, 5, 8, '#9aa7b6');
  px.ellipse(65, 17, 4, 6, '#b3bfcc');
  px.rect(63, 25, 1, 20, '#eef3f7');
  px.rect(65, 25, 1, 20, '#8896a6');
  px.rect(60, 11, 1, 6, '#eef3f7');
  // water on it, until the tea towel goes by
  const wipe = 14 + 14 * px.ease(0.42, 0.62);
  [[61, 11], [67, 15], [62, 20], [65, 30]].forEach(d => {
    if (t < 0.42 || wipe < d[1] - 3) drop(d[0], d[1], 2);
  });
  // dry and shining
  if (t > 0.76) {
    px.rect(66, 8, 1, 7, WH);
    px.rect(63, 11, 7, 1, WH);
    px.rect(65, 10, 3, 3, WH);
  }
  // the same hand comes back with a tea towel
  const away = px.ease(0.62, 0.78);
  const hx = R(134 - 64 * px.ease(0.33, 0.42) + 24 * away), hy = R(wipe - 6 * away);
  if (hx < 125) {
    px.outlined(() => {
      px.rect(hx + 9, hy - 6, 60, 13, SL);
      rr(hx - 1, hy - 5, 12, 11, 3, SK);
    });
    px.rect(hx + 9, hy - 6, 60, 2, SLH);
    px.rect(hx + 9, hy + 4, 60, 3, SLD);
    px.rect(hx + 11, hy - 6, 1, 13, SLD);
    // cloth: gathered at the hand, hanging in folds, with a wavy striped hem
    const cx = hx - 6, y0 = hy - 8, h = 25, sway = Math.sin(sec * 1.5) * 0.3;
    px.outlined(() => {
      for (let yy = 0; yy <= h + 2; yy++) {
        const w = R(7 + 6 * Math.sqrt(yy / (h + 2)));
        for (let xx = -w; xx <= w; xx++) {
          const u = xx / w, f = Math.sin(u * 8 + 0.6 + sway * yy / h);
          if (yy > h + f * 1.7) continue;
          if (yy < 2 && Math.abs(u) > (yy === 0 ? 0.5 : 0.8)) continue;
          const s = yy - R(f * 1.3), red = s === h - 8 || s === h - 7 || s === h - 4;
          const col = red ? (f < -0.4 ? '#a83c34' : '#d0564a') : f < -0.4 ? '#c4c8d0' : f > 0.6 ? WH : '#ece9e0';
          px.set(cx + xx, y0 + yy, col);
        }
      }
    });
    px.outlined(() => {
      for (let i = 0; i < 4; i++) rr(hx - 6 + (i === 0 || i === 3 ? 1 : 0), hy - 5 + i * 3, 13, 3, 1, SK);
    });
    for (let i = 1; i < 4; i++) px.rect(hx - 4, hy - 5 + i * 3, 9, 1, SKD);
    px.rect(hx - 4, hy - 5, 8, 1, SKH);
  }
  // the hand holding the spoon, in front of the towel
  px.outlined(() => {
    rr(56, 52, 17, 14, 2, SL);
    rr(56, 39, 16, 14, 4, SK);
  });
  px.rect(57, 53, 15, 2, SLH);
  px.rect(68, 55, 4, 6, SLD);
  px.rect(58, 40, 9, 1, SKH);
  [42, 45, 48].forEach(y => px.rect(57, y, 9, 1, SKD));
  px.rect(66, 43, 1, 8, SKD);
  px.outlined(() => rr(62, 38, 9, 4, 2, SK), SKD);
  px.rect(64, 38, 5, 1, SKH);
}
