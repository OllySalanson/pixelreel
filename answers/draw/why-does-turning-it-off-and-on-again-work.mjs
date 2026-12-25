// "Why does turning it off and on again work?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why does turning it off and on again work?', title = 'RESTART IT';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Turning it off and on again clears the stuck state. Everything starts fresh, like a first switch-on.',
  'As you use a device, programs leave bits in its temporary memory. Bits clash, settings drift, and it slows or freezes.',
  'Think of that memory as a desk never cleared for weeks. Papers pile up, useful things get buried, and nothing\'s easy to find.',
  'Switching off clears that temporary memory, though it can take a few seconds. On a Windows computer, choose Restart instead, because Shut down can keep some of the old muddle.',
  'Your saved photos and documents live on proper storage, not that temporary memory. So restarting wipes the mess without wiping your files away.',
  'It also reloads the bits that talk to the screen, sound and network. Timers reset, connections remake, and a fresh start often unfreezes things.',
  'That\'s why it\'s worth trying first, after saving your work. If the same fault returns, it may need an update or a repair.'
];
export const seconds = [6.9, 8, 7.9, 8.2, 8, 8.6, 7.3];

export function draw(scene, t, px) {
  const e = px.ease, sec = px.seconds, R = Math.round;
  const K = "#1a1a24", BODY = "#4a5368", BLITE = "#6b7690", BDARK = "#363c4e", RIM = "#a3abbd";
  const OFF = "#20283c", SLOT = "#2f3a56", WHITE = "#f7f4ea", BOARD = "#2f7d5b";
  const WATER = "#3fa7d6", SKY = "#7cd0ee", SAND = "#ecd08a";
  const FO = "#f28a2e", FL = "#ffb257", FD = "#c96f1f";
  const C = [
    ["#e5533d", "#ff8a6b", "#b0372c"],
    ["#f5bd3a", "#ffe08a", "#c98a1e"],
    ["#3f8fe0", "#86c0ff", "#2a62a8"],
    ["#4fb86a", "#92e0a0", "#2f8548"]
  ];
  const SK1 = ["#c98a62", "#e3ab82", "#a06a48"];
  const SK2 = ["#8d5a3b", "#b57d58", "#6b4029"];
  const SK3 = ["#efb996", "#fbd8bf", "#cf9272"];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function bg() {
    px.rect(0, 0, 107, 61, "#f3e6cf");
    px.rect(0, 52, 107, 9, "#dcc39c");
    px.rect(0, 52, 107, 1, "#c9ab7e");
  }
  function rr(x, y, w, h, r, c) {
    for (let j = 0; j < h; j++) {
      const d = j < r ? r - j - 0.5 : j >= h - r ? j - (h - r) + 0.5 : 0;
      const ins = R(r - Math.sqrt(Math.max(0, r * r - d * d)));
      px.rect(x + ins, y + j, w - 2 * ins, 1, c);
    }
  }
  function arc(cx, cy, r, a0, a1, c) {
    const n = Math.ceil(r * Math.abs(a1 - a0) * 2) + 1;
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n;
      px.rect(R(cx + Math.cos(a) * r), R(cy + Math.sin(a) * r), 2, 1, c);
    }
  }

  // ---- what lies in memory: small tiles, each with its own picture ----
  // b y g: helpers for screen, sound, network. F H G: the fish, house and cat programs
  const INK = {
    s: SKY, w: WATER, a: SAND, o: FO, d: FD, W: WHITE, k: K, r: C[0][0], y: C[1][1],
    b: C[2][2], g: C[3][0], c: BLITE, e: C[3][1], p: C[0][1]
  };
  const BASE = { b: C[2], y: C[1], g: C[3] };
  const PIC = {
    F: [
      ["sssssssss", "wwwwwwwww", "dwwoWooww", "ddooWokow", "wdooWooow", "ddooWooow", "dwwoWooww", "wwwwwwwww", "aaaaaaaaa"],
      ["sssssss", "dwoWoww", "ddoWoko", "ddoWooo", "dwoWoww", "wwwwwww", "aaaaaaa"]
    ],
    H: [
      ["sssssssss", "ssssrssss", "sssrrrsss", "ssrrrrrss", "srrrrrrrs", "ssyyyyyss", "ssyybyyss", "ssyybyyss", "ggggggggg"],
      ["sssssss", "sssrsss", "ssrrrss", "srrrrrs", "syybyys", "syybyys", "ggggggg"]
    ],
    G: [
      ["yyyyyyyyy", "ycyyyyycy", "yccyyyccy", "ycccccccy", "ycecccecy", "ycccccccy", "ycccpcccy", "yycccccyy", "yyyyyyyyy"],
      ["cyyyyyc", "ccyyycc", "ccccccc", "cecccec", "ccccccc", "cccpccc", "ycccccy"]
    ],
    b: [
      [".........", ".kkkkkkk.", ".k.....k.", ".k.....k.", ".k.....k.", ".kkkkkkk.", "....k....", "..kkkkk..", "........."],
      [".......", ".kkkkk.", ".k...k.", ".k...k.", ".kkkkk.", "...k...", "..kkk.."]
    ],
    y: [
      [".........", "....k....", "...kk.k..", ".kkkk..k.", ".kkkk..k.", ".kkkk..k.", "...kk.k..", "....k....", "........."],
      ["...k...", "..kk.k.", ".kkk..k", ".kkk..k", ".kkk..k", "..kk.k.", "...k..."]
    ],
    g: [
      [".........", "..kkkkk..", ".k.....k.", "...kkk...", "..k...k..", ".........", "...kkk...", "...kkk...", "........."],
      [".......", ".kkkkk.", "k.....k", "..kkk..", ".k...k.", "...k...", "......."]
    ]
  };
  let clip = [0, 0, 107, 61];
  // r: full half-size, 5 or 4. g: how much of it is there. slope: how crooked it lies
  function bit(cx, cy, r, g, slope, k, torn) {
    const q = R(r * g);
    if (q < 2) return;
    cx = R(cx); cy = R(cy);
    const P = PIC[k][r === 5 ? 0 : 1], n = r - 1, side = slope > 0 ? -1 : 1;
    const inside = (u, v) => Math.abs(u) <= q && Math.abs(v) <= q &&
      !(torn && u + side * v > q * 1.2 + 1 + Math.floor((u - side * v + 40) / 2) % 2);
    for (let u = -q; u <= q; u++) for (let v = -q; v <= q; v++) {
      if (!inside(u, v)) continue;
      const X = cx + u, Y = cy + v + R(u * slope);
      if (X < clip[0] || Y < clip[1] || X >= clip[0] + clip[2] || Y >= clip[1] + clip[3]) continue;
      if (!inside(u - 1, v) || !inside(u + 1, v) || !inside(u, v - 1) || !inside(u, v + 1)) {
        px.set(X, Y, K);
        continue;
      }
      const iu = clamp(R(u * r / q) + n, 0, 2 * n), iv = clamp(R(v * r / q) + n, 0, 2 * n);
      const ch = P[iv][iu];
      let c = INK[ch];
      if (ch === ".") {
        const b = BASE[k];
        c = iu === 0 || iv === 0 ? b[1] : iu === 2 * n || iv === 2 * n ? b[2] : b[0];
      }
      px.set(X, Y, c);
    }
  }
  function tray(x, y, w, h, p, on) {
    px.rect(x - 2, y - 2, w + 4, h + 4, K);
    px.rect(x - 1, y - 1, w + 2, h + 2, on ? RIM : BODY);
    px.rect(x, y, w, h, OFF);
    if (!p) return;
    for (let by = y + h - 1 - p; by >= y; by -= p)
      for (let bx = x; bx + p <= x + w - 1; bx += p)
        px.rect(bx + 1, by + 1, p - 1, p - 1, on ? SLOT : "#273048");
  }
  // tidy tiles, each growing in its own place
  function neat(x, y, w, h, r, list, fn) {
    clip = [x, y, w, h];
    const p = r * 2, cols = Math.floor((w - 1) / p);
    for (let i = 0; i < list.length; i++) {
      const cy = y + h - 1 - Math.floor(i / cols) * p - r;
      bit(x + (i % cols) * p + r, cy, r, fn(i), 0, list[i], false);
    }
  }
  // the jumble: x, y in the tray, slope, whose scrap it is
  const SMALL = [
    [27, 11, 0.25, "H"], [5, 5, -0.2, "F"], [21, 5, 0.25, "H"],
    [28, 5, -0.25, "F"], [7, 11, 0.25, "H"], [13, 5, 0.25, "G"], [17, 11, -0.25, "G"]
  ];
  const WIDE = [
    [46, 14, -0.2, "F"], [65, 14, 0.25, "F"], [6, 6, 0.2, "F"], [28, 6, -0.25, "F"],
    [56, 13, 0.3, "H"], [16, 7, -0.3, "H"], [38, 6, 0.2, "H"], [65, 6, -0.2, "H"],
    [47, 7, 0.3, "G"], [57, 6, -0.15, "G"], [21, 13, 0.3, "G"], [40, 13, -0.3, "G"]
  ];
  const TALL = [
    [6, 19, 0.2, "H"], [17, 20, -0.25, "F"], [34, 20, -0.2, "H"], [27, 18, 0.25, "G"],
    [22, 26, 0.3, "H"], [7, 7, -0.2, "F"], [27, 7, -0.25, "H"], [17, 8, 0.25, "G"],
    [34, 8, 0.2, "F"], [11, 14, 0.3, "G"], [31, 14, -0.25, "F"]
  ];
  function heap(tab, x, y, w, h, r, base, g) {
    if (g <= 0) return;
    neat(x, y, w, h, r, base, () => g);
    const dy = tab === SMALL ? h - 17 : 0;
    tab.forEach(s => bit(x + s[0], y + s[1] + dy, r, g, s[2], s[3], true));
  }

  // ---- pictures ----
  function house(a, b, m, n) {
    const c = a + Math.floor((m - 1) / 2), large = n > 14;
    px.rect(a, b, m, n, SKY);
    const gy = b + R(n * 0.78);
    px.rect(a, gy, m, b + n - gy, C[3][0]);
    const hw = Math.max(2, R(n * 0.36)), bot = b + n - Math.max(1, R(n * 0.12));
    const top = b + R(n * 0.5), rt = b + Math.max(1, R(n * 0.1)), rh = top - rt;
    if (large) px.ellipse(c - (m > 50 ? 24 : 12), b + 4, 2.5, 2.5, C[1][0]);
    if (m > 50) {
      px.outlined(() => {
        px.rect(c + 22, b + 13, 3, 6, FD);
        px.ellipse(c + 23, b + 9, 6, 6, C[3][2]);
        px.ellipse(c + 21, b + 7, 3, 3, C[3][0]);
      });
    }
    const walls = () => {
      if (large) px.rect(c + hw - 4, rt + 1, 3, rh - 1, C[0][2]);
      px.rect(c - hw, top, 2 * hw + 1, bot - top, C[1][1]);
      for (let j = 0; j < rh; j++) {
        const q = R((j + 1) / rh * (hw + 1));
        px.rect(c - q, rt + j, 2 * q + 1, 1, C[0][0]);
      }
    };
    if (large) px.outlined(walls); else walls();
    const dw = R(n * 0.07), dh = R(n * 0.26);
    px.rect(c - dw, bot - dh, 2 * dw + 1, dh, C[2][2]);
    if (large) {
      px.rect(c - hw + 1, top + 2, 3, 3, C[2][0]);
      px.rect(c + hw - 3, top + 2, 3, 3, C[2][0]);
    }
  }
  function cat(a, b, m, n) {
    px.rect(a, b, m, n, C[1][1]);
    if (n < 10) {
      // too small for curves: the hand-placed cat, ears and all
      const P = PIC.G[1], ox = a + Math.floor((m - 7) / 2), oy = b + Math.floor((n - 7) / 2);
      for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) px.set(ox + i, oy + j, INK[P[j][i]]);
      return;
    }
    const c = a + (m - 1) / 2, rx = Math.min(m * 0.36, n * 0.46), ry = n * 0.34, cy = b + n * 0.56 - 0.5;
    px.outlined(() => {
      px.poly([[c - rx, cy], [c - rx * 0.85, b + n * 0.08], [c - rx * 0.05, cy - ry * 0.7]], BLITE);
      px.poly([[c + rx, cy], [c + rx * 0.85, b + n * 0.08], [c + rx * 0.05, cy - ry * 0.7]], BLITE);
      px.ellipse(c, cy, rx, ry, BLITE);
    });
    const d = Math.max(1, R(rx * 0.45)), ey = R(cy - ry * 0.25 - 1);
    [-d, d].forEach(o => {
      const ex = R(c + o - 1);
      px.rect(ex, ey, 3, 3, C[3][1]);
      px.rect(ex + 1, ey, 1, 3, K);
    });
    const ny = R(cy + ry * 0.35);
    if (n > 18) {
      px.rect(R(c) - 1, ny, 3, 1, C[0][1]);
      px.set(R(c), ny + 1, C[0][1]);
      [-1, 1].forEach(s => {
        px.line(R(c + s * 5), ny, R(c + s * 14), ny - 1, WHITE);
        px.line(R(c + s * 5), ny + 2, R(c + s * 14), ny + 3, WHITE);
      });
    } else px.set(R(c), ny, C[0][1]);
  }
  function photo(k, x, y, w, h) {
    x = R(x); y = R(y); w = R(w); h = R(h);
    px.rect(x, y, w, h, WHITE);
    const a = x + 1, b = y + 1, m = w - 2, n = h - 2;
    const f = u => a + u * m, g = v => b + v * n;
    const band = (v0, v1, c) => px.rect(a, b + R(v0 * n), m, R(v1 * n) - R(v0 * n), c);
    if (k === 0) {
      band(0, 1, SKY);
      if (n < 9) px.rect(R(f(0.68)), b + 1, 2, 2, C[1][0]);
      else px.ellipse(R(f(0.72)), R(g(0.24)), n * 0.15, n * 0.15, C[1][0]);
      band(0.5, 1, C[2][0]);
      band(0.78, 1, SAND);
    } else if (k === 1) {
      cat(a, b, m, n);
    } else if (k === 2) {
      const step = n > 10 ? 3 : 2;
      for (let v = 1; v < n; v += step) px.rect(a + 1, b + v, m - 2 - (v % 4), 1, RIM);
    } else if (k === 3) {
      band(0, 1, C[3][1]);
      const cx = R(f(0.5) - 0.5);
      px.rect(cx, R(g(0.5)), 1, b + n - R(g(0.5)), C[3][2]);
      px.ellipse(cx, R(g(0.38)), n * 0.28, n * 0.28, C[0][0]);
      px.ellipse(cx, R(g(0.38)), n * 0.1, n * 0.1, C[1][0]);
    } else house(a, b, m, n);
  }
  function fish(cx, cy, s, wag) {
    px.outlined(() => {
      px.poly([[cx - 8 * s, cy], [cx - 16 * s, cy - 6 * s + wag], [cx - 13.5 * s, cy + wag * 0.5], [cx - 16 * s, cy + 6 * s + wag]], FD);
      px.poly([[cx - 5 * s, cy - 5 * s], [cx - 2 * s, cy - 8.6 * s], [cx + 4 * s, cy - 5 * s]], FD);
      px.poly([[cx - 3 * s, cy + 5 * s], [cx - 3 * s, cy + 8.2 * s], [cx + 3 * s, cy + 5 * s]], FD);
      px.ellipse(cx, cy, 11 * s, 6.5 * s, FO);
      px.ellipse(cx - 1 * s, cy - 2.6 * s, 7.5 * s, 2.6 * s, FL);
      px.ellipse(cx + 2 * s, cy, 1.5 * s, 5.8 * s, WHITE);
      px.ellipse(cx - 6 * s, cy, 1.2 * s, 4.4 * s, WHITE);
    });
    const q = s > 0.9 ? 3 : 2;
    const ex = R(cx + 5.5 * s), ey = R(cy - 3 * s);
    px.rect(ex, ey, q, q, WHITE);
    px.rect(ex + 1, ey + 1, q - 1, q - 1, K);
    px.rect(R(cx + 8 * s), R(cy + 2 * s), R(2 * s), 1, K);
  }
  function sea(x, y, w, h, fx, ph) {
    px.rect(x, y, w, h, WATER);
    px.rect(x, y, w, R(h / 4), SKY);
    const sh = Math.max(2, R(h * 0.13));
    px.rect(x, y + h - sh, w, sh, SAND);
    [0.07, 0.9].forEach((u, n) => {
      for (let j = 0; j < h * (0.45 - n * 0.1); j++)
        px.rect(x + R(u * w) + R(Math.sin(j * 0.7 + ph * 0.4 + n)), y + h - sh - j, 2, 1, C[3][2]);
    });
    const s = Math.min(h / 21, w / 40);
    const cx = x + w * fx, cy = y + (h - 1) / 2 + Math.sin(ph * 0.5) * 0.5;
    fish(cx, cy, s, Math.sin(ph * 1.6) * 2 * s);
    const g = Math.max(3, cy - y - 2), q = s > 0.9 ? 2 : 1;
    for (let i = 0; i < 3; i++)
      px.rect(R(cx + 13 * s) + (i % 2) * 2, R(cy - 1 - ((ph * 1.2 + i * g / 3) % g)), q, q, WHITE);
  }
  function grab(x, y, w, h) {
    const out = [];
    for (let j = 0; j < h; j++) {
      const row = [];
      for (let i = 0; i < w; i++) row.push(String(px.get(x + i, y + j) || K).toLowerCase());
      out.push(row);
    }
    return out;
  }
  // a stuck picture: the water goes dull, one strip slips, the fish keeps its colours
  const DULL = {};
  DULL[WATER] = "#7f93a6"; DULL[SKY] = "#a9b7c2"; DULL[SAND] = "#b8ad94"; DULL[C[3][2]] = "#5d7a68";
  function freeze(x, y, w, h, k) {
    const a = grab(x, y, w, h), d = R(w * 0.08 * k);
    for (let j = 0; j < h; j++) {
      const o = j >= R(h * 0.46) && j < R(h * 0.7) ? d : 0;
      for (let i = 0; i < w; i++) {
        const c = a[j][(i - o + w) % w];
        px.set(x + i, y + j, k > 0.5 ? (DULL[c] || c) : c);
      }
    }
  }
  // the waiting ring that a stuck screen shows
  function ring(cx, cy, large) {
    const a = large ? 7 : 4, b = large ? 5 : 3, q = large ? 3 : 2, o = large ? 1 : 0;
    const P = [[0, -a], [b, -b], [a, 0], [b, b], [0, a], [-b, b], [-a, 0], [-b, -b]];
    const step = Math.floor(sec * 5) % 8;
    P.forEach((p, i) => {
      const d = (step - i + 8) % 8;
      px.rect(cx + p[0] - o, cy + p[1] - o, q, q, d === 0 ? WHITE : d < 3 ? "#d3dae2" : BODY);
    });
  }
  function paintApp(x, y, w, h) {
    px.rect(x, y, w, h, C[2][2]);
    photo(4, x + 19, y + 1, 35, 20);
    [C[0][0], C[1][0], C[3][0], SKY].forEach((c, i) => {
      px.rect(x + 6, y + 1 + i * 5, 7, 4, WHITE);
      px.rect(x + 7, y + 2 + i * 5, 5, 2, c);
    });
    px.outlined(() => {
      px.line(x + 68, y + 3, x + 63, y + 11, FL, 2);
      px.line(x + 63, y + 11, x + 62, y + 13, RIM, 3);
      px.ellipse(x + 61, y + 16, 1.6, 2.2, C[0][0]);
    });
  }
  function app(k, x, y, w, h, o) {
    if (k === 0) sea(x, y, w, h, o.fx, o.ph);
    else if (k === 1) house(x, y, w, h);
    else if (k === 2) cat(x, y, w, h);
    else paintApp(x, y, w, h);
  }
  function screen(x, y, w, h, o) {
    px.rect(x - 1, y - 1, w + 2, h + 2, K);
    if (o.open > 0) {
      const p = o.prog || 0;
      if (o.slide > 0 && o.slide < 1) {
        app(o.next, x, y, w, h, o);
        const B = grab(x, y, w, h);
        app(p, x, y, w, h, o);
        const A = grab(x, y, w, h), d = R(h * o.slide);
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++)
          px.set(x + i, y + j, j < d ? B[h - d + j][i] : A[j - d][i]);
      } else app(p, x, y, w, h, o);
      if (o.stuck > 0) {
        freeze(x, y, w, h, o.stuck);
        if (o.stuck > 0.5) ring(x + R(w * 0.19), y + Math.floor(h / 2), h > 16);
      }
    }
    if (o.open < 1) {
      const hh = Math.min(Math.ceil(h / 2), Math.ceil(h * (1 - o.open) / 2));
      px.rect(x, y, w, hh, OFF);
      px.rect(x, y + h - hh, w, hh, OFF);
      if (o.open <= 0) {
        for (let j = 0; j < h - 4; j++) {
          px.rect(x + R(w * 0.4) - R(j * 0.6), y + 2 + j, 3, 1, SLOT);
          px.rect(x + R(w * 0.4) + 6 - R(j * 0.6), y + 2 + j, 1, 1, SLOT);
        }
      }
    }
  }

  // ---- the tablet and the hand ----
  function tablet(X, Y, W, H, by, press) {
    px.outlined(() => {
      px.rect(X + W - 1, by - 4, press ? 2 : 3, 9, C[0][0]);
      rr(X, Y, W, H, 4, BODY);
      px.rect(X + 4, Y, W - 8, 1, BLITE);
      px.rect(X, Y + 4, 1, H - 8, BLITE);
      px.rect(X + 4, Y + H - 1, W - 8, 1, BDARK);
      px.rect(X + W - 1, Y + 4, 1, H - 8, BDARK);
    });
  }
  function hand(x, y, S) {
    x = R(x);
    if (x > 107) return;
    px.outlined(() => { rr(x + 9, y + 11, 24, 7, 3, S[2]); });
    px.outlined(() => { rr(x + 7, y + 5, 24, 7, 3, S[0]); px.rect(x + 10, y + 10, 20, 1, S[2]); });
    px.outlined(() => {
      rr(x, y - 4, 28, 9, 4, S[0]);
      px.rect(x + 4, y - 4, 22, 1, S[1]);
      px.rect(x + 4, y + 4, 22, 1, S[2]);
    });
    px.rect(x + 1, y - 2, 4, 3, S[1]);
    px.rect(x + 9, y - 2, 1, 4, S[2]);
  }
  // o.on: the power is on. o.open: how far the screen is lit
  function small(X, o) {
    tablet(X, 19, 39, 40, 30, o.press);
    screen(X + 3, 22, 33, 13, o);
    tray(X + 3, 39, 33, 17, 8, o.on);
    o.mem(X + 3, 39, 33, 17);
  }
  function wide(o) {
    tablet(4, 2, 87, 57, 17, o.press);
    px.rect(7, 30, 81, 27, BOARD);
    screen(11, 6, 73, 22, o);
    tray(12, 33, 71, 21, 10, o.on);
    o.mem(12, 33, 71, 21);
  }
  // a wire: lit as far as k, with pulses running along it
  function track(pts, k, c, lite, dead) {
    let L = 0, s = 0;
    for (let i = 1; i < pts.length; i++)
      L += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const n = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
      const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]);
      for (let j = 0; j <= n; j++) {
        const q = s + j;
        const on = k > 0 && q <= k * L;
        const pulse = (((q - sec * 10) % 12) + 12) % 12 < 2.5;
        px.rect(a[0] + dx * j, a[1] + dy * j, 2, 2, on ? (pulse ? lite : c) : dead);
      }
      s += n;
    }
  }
  function sheet(cx, cy, hw, hh, a, c) {
    cx = R(cx); cy = R(cy);
    const ca = Math.cos(a), sa = Math.sin(a), E = hw + hh;
    for (let dy = -E; dy <= E; dy++) for (let dx = -E; dx <= E; dx++) {
      const u = dx * ca + dy * sa, v = dy * ca - dx * sa;
      if (Math.abs(u) > hw || Math.abs(v) > hh) continue;
      const edge = Math.abs(u) > hw - 1 || Math.abs(v) > hh - 1;
      const line = R(v + 30) % 3 === 0 && u > -hw + 2.5 && u < hw - 3;
      px.set(cx + dx, cy + dy, edge ? K : line ? "#b4bac6" : c);
    }
  }

  bg();

  if (scene === 0) {
    px.rect(0, 0, 107, 18, "#f3e6cf");
    small(1, {
      on: true, open: 1, fx: 0.66, ph: 20, stuck: 1, press: false,
      mem: (x, y, w, h) => heap(SMALL, x, y, w, h, 4, "bygF", 1)
    });
    px.rect(42, 45, 3, 3, FD);
    for (let i = 0; i < 5; i++) px.rect(45 + i, 42 + i, 1, 9 - 2 * i, FD);
    // off, dark and empty; on, memory fills; only then the picture
    const before = t < 0.22;
    const press = (t > 0.08 && t < 0.17) || (t > 0.26 && t < 0.35);
    small(52, {
      on: before ? t < 0.12 : t > 0.3,
      open: before ? 1 - e(0.1, 0.16) : e(0.59, 0.65),
      fx: before ? 0.66 : 0.42 + 0.14 * e(0.6, 0.98),
      ph: before ? 20 : sec * 3, stuck: before ? 1 : 0, press: press,
      mem: (x, y, w, h) => {
        if (before) heap(SMALL, x, y, w, h, 4, "bygF", 1 - e(0.1, 0.17));
        else neat(x, y, w, h, 4, "bygF", i => e(0.36 + i * 0.05, 0.42 + i * 0.05));
      }
    });
    hand(press ? 93 : 94, 30, SK1);

  } else if (scene === 1) {
    const T = [0.1, 0.25, 0.44], seq = [0, 1, 2, 0];
    let prog = 0, next = 0, slide = 0;
    T.forEach((a, g) => {
      if (t <= a) return;
      slide = e(a, a + 0.08);
      prog = seq[g]; next = seq[g + 1];
      if (slide >= 1) { prog = next; slide = 0; }
    });
    const u = clamp((t - 0.44) / 0.34, 0, 1), go = 1 - (1 - u) * (1 - u);
    const first = t < 0.3;
    wide({
      on: true, open: 1, prog: prog, next: next, slide: slide, press: false,
      fx: first ? 0.35 + t * 0.8 : 0.3 + 0.38 * go,
      ph: first ? sec * 3 : 20 * go,
      stuck: e(0.77, 0.82),
      mem: (x, y, w, h) => {
        neat(x, y, w, h, 5, "bygF", () => 1);
        // each program, as it leaves, drops torn tiles of itself out of the screen
        clip = [11, 6, 73, 48];
        WIDE.forEach((s, i) => {
          const a = T[Math.floor(i / 4)] + 0.03 + (i % 4) * 0.02, k = e(a, a + 0.09);
          if (k <= 0) return;
          const end = y + s[1];
          bit(x + s[0], 20 + (end - 20) * k, 5, 1, s[2], s[3], true);
        });
      }
    });

  } else if (scene === 2) {
    px.rect(0, 0, 107, 61, "#cfe0e4");
    px.rect(0, 28, 107, 10, "#bfd3d9");
    const S = SK2, J = "#2f8f8a", JL = "#4fb3aa", JD = "#226b6a", H = "#33211f", HL = "#523632";
    // body
    px.outlined(() => {
      px.ellipse(53, 41, 20, 13, J);
      px.ellipse(47, 38, 12, 8, JL);
      px.ellipse(50, 41, 14, 9, J);
      px.rect(50, 24, 7, 6, S[2]);
    });
    // head
    px.outlined(() => {
      px.ellipse(53, 13, 12, 10, H);
      px.ellipse(44, 17, 2, 3, S[0]);
      px.ellipse(62, 17, 2, 3, S[2]);
      px.ellipse(53, 17, 9, 9, S[2]);
      px.ellipse(53, 20, 7.5, 6, S[2]);
      px.ellipse(52, 16.5, 8, 8.5, S[0]);
      px.ellipse(52, 20, 6.5, 5.5, S[0]);
      px.ellipse(53, 7.5, 9, 3.5, H);
      px.ellipse(48, 6, 4, 1.5, HL);
    });
    const look = R(Math.sin(sec * 1.5) * 1.2);
    [47, 55].forEach(ex => {
      px.rect(ex, 15, 5, 3, WHITE);
      px.rect(ex + 1 + clamp(look + 1, 0, 2), 16, 2, 2, K);
      px.rect(ex, 12, 4, 1, H);
    });
    px.rect(53, 19, 1, 2, S[2]);
    px.rect(51, 23, 5, 1, "#5a2320");
    px.set(50, 24, "#5a2320");
    px.set(56, 24, "#5a2320");
    // arm up, three fingers scratching in her hair
    const sc = R(Math.sin(sec * 4));
    px.outlined(() => {
      px.line(70, 36, 81, 27, J, 7);
      px.line(81, 27, 71, 14, J, 6);
      px.line(80, 24, 73, 14, JD, 2);
      px.ellipse(68 + sc, 10, 4, 4.5, S[0]);
      px.rect(60 + sc, 6, 7, 2, S[0]);
      px.rect(59 + sc, 9, 7, 2, S[0]);
      px.rect(60 + sc, 12, 7, 2, S[0]);
      px.rect(67 + sc, 7, 3, 1, S[1]);
    });
    // desk
    px.rect(0, 37, 107, 21, "#c98f56");
    px.rect(0, 37, 107, 1, K);
    px.rect(0, 38, 107, 1, "#e0ac74");
    px.rect(0, 47, 107, 1, "#bb8149");
    px.rect(0, 57, 107, 4, "#8f5c33");
    px.rect(0, 57, 107, 1, K);
    // the other arm, in one piece from shoulder to fingers
    px.outlined(() => {
      px.ellipse(28, 47, 4, 3.5, S[0]);
      px.rect(21, 45, 6, 2, S[0]);
      px.rect(21, 48, 6, 2, S[0]);
      px.line(39, 34, 32, 44, J, 7);
      px.line(37, 33, 31, 42, JL, 2);
    });
    // useful things
    px.outlined(() => {
      px.ellipse(9, 37, 4, 4, C[0][2]);
      px.rect(10, 31, 11, 13, C[0][0]);
      px.rect(11, 32, 2, 11, C[0][1]);
      px.rect(19, 32, 2, 12, C[0][2]);
      px.rect(10, 31, 11, 2, WHITE);
    });
    px.ellipse(8, 37, 1, 2, "#bfd3d9");
    px.outlined(() => {
      rr(76, 41, 24, 14, 2, BODY);
      px.rect(78, 43, 20, 10, WATER);
      px.rect(78, 43, 20, 3, SKY);
    });
    // a key lying flat: round bow with a hole, long shaft, teeth
    px.outlined(() => {
      px.ellipse(48, 48, 4.5, 4.5, C[1][0]);
      px.rect(52, 47, 15, 3, C[1][0]);
      px.rect(60, 50, 2, 3, C[1][0]);
      px.rect(64, 50, 3, 3, C[1][0]);
      px.rect(52, 47, 15, 1, C[1][1]);
      px.rect(46, 44, 4, 1, C[1][1]);
    });
    px.ellipse(47, 48, 2, 2, K);
    px.ellipse(47, 48, 1, 1, "#c98f56");
    // papers drop from above, one after another; the key is covered last, and whole
    const P = [
      [16, 42, 0.2], [92, 42, -0.15], [22, 50, -0.1], [84, 50, 0.15], [13, 51, 0.3],
      [94, 51, -0.3], [29, 45, 0.35], [87, 44, -0.35], [19, 46, -0.3], [81, 42, 0.2],
      [31, 51, -0.2], [79, 48, -0.1], [26, 41, 0.12], [90, 47, 0.25], [12, 46, -0.15],
      [50, 49, -0.15], [64, 49, 0.2], [39, 47, 0.3], [71, 45, -0.2], [57, 45, 0.12],
      [45, 41, -0.12], [65, 41, 0.08]
    ];
    const PC = ["#fbf7ec", "#e6edf6", "#fdeab9", "#fbf7ec", "#f8d3c9"];
    P.forEach((s, i) => {
      const a = 0.075 + i * 0.032, k = e(a, a + 0.05);
      if (k <= 0) return;
      const side = i % 2 ? 1 : -1;
      sheet(s[0], -8 + (s[1] + 8) * k, 10, 6, s[2] + (1 - k) * side * 0.4, PC[i % 5]);
    });

  } else if (scene === 3) {
    // off: dark and empty together. on: memory fills first, then the picture comes
    const before = t < 0.45;
    const press = (t > 0.19 && t < 0.31) || (t > 0.53 && t < 0.6);
    wide({
      on: before ? t < 0.23 : t > 0.56,
      open: before ? 1 - e(0.21, 0.28) : e(0.76, 0.82),
      fx: before ? 0.68 : 0.42 + 0.14 * e(0.77, 1),
      ph: before ? 20 : sec * 3, stuck: before ? 1 : 0, press: press,
      mem: (x, y, w, h) => {
        if (before) heap(WIDE, x, y, w, h, 5, "bygF", 1 - e(0.21, 0.28));
        else neat(x, y, w, h, 5, "bygF", i => e(0.59 + i * 0.04, 0.63 + i * 0.04));
      }
    });
    hand(108 - 14 * e(0.03, 0.16) - (press ? 1 : 0) + 4 * e(0.64, 0.72), 17, SK1);

  } else if (scene === 4) {
    const press = (t > 0.52 && t < 0.6) || (t > 0.67 && t < 0.74);
    const before = t < 0.64;
    const on = t < 0.55 || t > 0.7;
    px.outlined(() => {
      px.rect(91, 26, press ? 2 : 3, 9, C[0][0]);
      rr(-10, -10, 102, 69, 4, BODY);
      px.rect(91, 0, 1, 55, BDARK);
      px.rect(0, 58, 88, 1, BDARK);
    });
    tray(4, 18, 41, 35, 10, on);
    tray(50, 18, 39, 35, 0, on);
    photo(0, 50, 18, 19, 17);
    photo(1, 70, 18, 19, 17);
    photo(2, 50, 36, 19, 17);
    photo(3, 70, 36, 19, 17);
    if (before) heap(TALL, 4, 18, 41, 35, 5, "bygF", 1 - e(0.54, 0.61));
    else neat(4, 18, 41, 35, 5, "bygF", i => e(0.72 + i * 0.025, 0.76 + i * 0.025));
    px.label("memory", 24, 9);
    px.label("saved", 69, 9);
    hand(108 - 13 * e(0.34, 0.48) - (press ? 1 : 0), 30, SK2);

  } else if (scene === 5) {
    px.outlined(() => {
      rr(3, 3, 77, 55, 4, BODY);
      px.rect(7, 3, 69, 1, BLITE);
      px.rect(3, 7, 1, 47, BLITE);
      px.rect(7, 57, 69, 1, BDARK);
      px.rect(79, 7, 1, 47, BDARK);
    });
    px.rect(6, 6, 71, 49, K);
    px.rect(7, 7, 69, 47, BOARD);
    const dead = "#1f5a41";
    track([[28, 37], [28, 33], [21, 33], [21, 29]], e(0.17, 0.24), C[2][0], C[2][1], dead);
    track([[38, 37], [38, 31], [46, 31], [46, 28]], e(0.3, 0.36), C[1][0], C[1][1], dead);
    track([[48, 37], [48, 34], [66, 34], [66, 27]], e(0.43, 0.5), C[3][0], C[3][1], dead);
    // screen
    screen(9, 10, 25, 18, { open: e(0.24, 0.31), fx: 0.47 + 0.05 * e(0.3, 0.9), ph: sec * 3, stuck: 0 });
    // speaker
    const live = t > 0.36;
    const beat = live ? Math.sin(sec * 5) * 0.6 : 0;
    px.outlined(() => {
      px.ellipse(47, 19, 7, 7, RIM);
      px.ellipse(47, 19, 5.7, 5.7, BDARK);
      px.ellipse(47, 19, 4.2 + beat, 4.2 + beat, BODY);
      px.ellipse(46, 18, 2.6 + beat, 2.6 + beat, BLITE);
      px.ellipse(47, 19, 1.4, 1.4, RIM);
    });
    if (live) {
      const r = 9.6 + Math.sin(sec * 5) * 0.5;
      arc(46.5, 19, r, -0.6, 0.6, C[1][0]);
      arc(46.5, 19, r, Math.PI - 0.6, Math.PI + 0.6, C[1][0]);
    }
    // the wireless part: grey while it waits, green once its helper is back
    const sent = t > 0.5;
    px.outlined(() => { rr(61, 13, 13, 13, 3, OFF); });
    px.sprite([
      "..WWWWWWW..",
      ".WWWWWWWWW.",
      "WWW.....WWW",
      "W..WWWWW..W",
      "..WWWWWWW..",
      "..WW...WW..",
      "....WWW....",
      "....WWW....",
      ".....W....."
    ], 62, 15, { W: sent ? C[3][0] : BLITE });
    // memory, with three helpers settling in, each marked with the part it wakes
    tray(24, 40, 31, 11, 10, true);
    neat(24, 40, 31, 11, 5, "byg", i => e(0.09 + i * 0.13, 0.16 + i * 0.13));
    // router outside
    const linked = t > 0.64;
    px.outlined(() => {
      [92, 102].forEach(x => {
        px.rect(x, 16, 2, 28, BODY);
        px.rect(x, 16, 1, 28, BLITE);
      });
      rr(91, 43, 14, 10, 2, WHITE);
      px.rect(93, 51, 10, 1, RIM);
    });
    for (let i = 0; i < 3; i++) px.rect(94 + i * 3, 46, 2, 2, linked ? C[3][0] : RIM);
    // three waves in the clear air between the two
    const glow = Math.floor(sec * 2) % 3;
    for (let i = 0; i < 3; i++)
      if (t > 0.52 + i * 0.04)
        arc(74, 20, 8 + i * 3, -0.5, 0.5, linked && i === glow ? C[3][0] : C[3][2]);

  } else {
    const before = t < 0.56;
    const press = (t > 0.46 && t < 0.53) || (t > 0.59 && t < 0.66);
    const on = before ? t < 0.49 : t > 0.62;
    const open = before ? 1 - e(0.47, 0.52) : e(0.77, 0.83);
    tablet(4, 2, 87, 57, 17, press);
    px.rect(6, 30, 84, 27, BOARD);
    // the painting is open before; after the restart the screen comes back fresh
    screen(11, 6, 73, 22, {
      prog: before ? 3 : 0, open: open, stuck: 0,
      fx: 0.42 + 0.14 * e(0.78, 1), ph: sec * 3
    });
    // memory
    tray(9, 34, 33, 19, 8, on);
    if (before) heap(SMALL, 9, 34, 33, 19, 4, "bygH", 1 - e(0.47, 0.53));
    else neat(9, 34, 33, 19, 4, "bygF", i => e(0.66 + i * 0.025, 0.7 + i * 0.025));
    // saved things, each in its own place, with room for more
    tray(46, 34, 41, 19, 0, on);
    px.rect(74, 34, 13, 9, on ? SLOT : "#273048");
    px.rect(74, 44, 13, 9, on ? SLOT : "#273048");
    photo(0, 46, 34, 13, 9);
    photo(1, 60, 34, 13, 9);
    photo(2, 46, 44, 13, 9);
    photo(3, 60, 44, 13, 9);
    // the painting is saved: a copy slides down into the empty place
    const k = e(0.15, 0.34);
    if (k >= 1) photo(4, 74, 34, 13, 9);
    else if (k > 0)
      px.outlined(() => { photo(4, 30 + 44 * k, 7 + 27 * k, 35 - 22 * k, 20 - 11 * k); });
    hand(108 - 14 * e(0.35, 0.45) - (press ? 1 : 0) + 4 * e(0.7, 0.78), 17, SK3);
  }
}
