// "Are some infinities bigger than others?": each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run drawn-reels.
export const title = "THE HOTEL THAT NEVER ENDS";

export function draw(scene, t, px) {
  const s = px.seconds, R = Math.round, F = Math.floor, S = Math.sin, C = Math.cos, e = px.ease;
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, frac = (v) => v - F(v);
  const hash = (n) => frac(Math.abs(S(n * 127.1 + 11.7) * 43758.5453));
  const RED = "#cf3338", RDK = "#a3242c", WHITE = "#f6f0e2", WDK = "#d8cfbc", GOLD = "#ffd84a", INKY = "#141a2e";
  const DIG = [["kkk", "k.k", "k.k", "k.k", "kkk"], [".k.", "kk.", ".k.", ".k.", "kkk"], ["kkk", "..k", "kkk", "k..", "kkk"], ["kkk", "..k", ".kk", "..k", "kkk"], ["k.k", "k.k", "kkk", "..k", "..k"], ["kkk", "k..", "kkk", "..k", "kkk"], ["kkk", "k..", "kkk", "k.k", "kkk"], ["kkk", "..k", "..k", ".k.", ".k."], ["kkk", "k.k", "kkk", "k.k", "kkk"]];
  const digit = (n, x, y, c) => px.sprite(DIG[n], x, y, { k: c });

  // the guests: skin, hair, coat, its lit side, trousers, and how the hair goes
  const WHO = [
    ["#f1c6a0", "#7a3f1d", "#2f7fd1", "#62a9ec", "#2a3350", 0],
    ["#8a5636", "#1f1a1c", "#f08a24", "#ffb45c", "#39424f", 1],
    ["#f5d3b3", "#e0b23c", "#3aa655", "#6fd084", "#4a3a5a", 2],
    ["#c98d5e", "#2a2020", "#a44fc4", "#cc84e4", "#2d3a4a", 1],
    ["#f0c9a8", "#c9ccd6", "#e4d33a", "#fff08a", "#4b4038", 0],
    ["#6b4028", "#17131a", "#28b5b5", "#6be0dd", "#3a2f45", 2],
    ["#f3cba9", "#c5502a", "#e8609a", "#ff9cc4", "#2f3b55", 1],
    ["#d9a77a", "#4a2e1c", "#8892a6", "#b6bfd0", "#31343f", 0]
  ];
  const HI = ["#f1c6a0", "#3a2a20", "#ff5fa2", "#ffa3cb", "#5b3a66", 0];

  // somebody, 20 cells high, feet at by
  function guy(x, by, w, o = {}) {
    x = R(x); by = R(by);
    const [skin, hair, coat, lit, legs, cut] = w, st = o.walk == null ? 0 : F(o.walk * 2) % 2 ? 1 : -1;
    px.outlined(() => {
      px.rect(x - 3, by - 5, 3, 5 - (st > 0 ? 1 : 0), legs); px.rect(x + 1, by - 5, 3, 5 - (st < 0 ? 1 : 0), legs);
      px.rect(x - 4, by - 13, 9, 8, coat); px.rect(x - 4, by - 13, 3, 8, lit);
      if (o.up) { px.rect(x - 6, by - 17, 2, 6, lit); px.rect(x + 5, by - 17, 2, 6, coat); px.rect(x - 6, by - 19, 2, 2, skin); px.rect(x + 5, by - 19, 2, 2, skin); }
      else if (o.wave != null) { const k = F(o.wave * 1.6) % 2; px.rect(x + 5, by - 16, 2, 5, coat); px.rect(x + 5 + k, by - 19, 2, 3, skin); }
      px.rect(x - 3, by - 20, 7, 8, skin); px.rect(x - 2, by - 21, 5, 1, hair); px.rect(x - 3, by - 20, 7, 2, hair);
      if (cut === 1) { px.rect(x - 3, by - 18, 1, 2, hair); px.rect(x + 3, by - 18, 1, 2, hair); }
      if (cut === 2) { px.rect(x - 4, by - 19, 1, 8, hair); px.rect(x + 4, by - 19, 1, 8, hair); px.rect(x - 3, by - 18, 1, 1, hair); }
      if (o.cap) { px.rect(x - 4, by - 21, 9, 3, "#7d1f2b"); px.rect(x - 4, by - 18, 9, 1, "#1d1a24"); px.rect(x, by - 21, 1, 2, GOLD); }
      if (o.bag) { px.rect(x + 5, by - 7, 6, 6, "#8a5a2c"); px.rect(x + 7, by - 8, 2, 1, "#c98f4a"); px.rect(x + 5, by - 5, 6, 1, "#c98f4a"); }
    });
    px.set(x - 1, by - 16, INKY); px.set(x + 2, by - 16, INKY);
    if (o.sad) { px.rect(x, by - 14, 2, 1, "#8c3a34"); } else { px.rect(x - 1, by - 13, 3, 1, "#a8463c"); px.set(x - 2, by - 14, "#a8463c"); px.set(x + 2, by - 14, "#a8463c"); }
  }
  // the same people, further off: 11 cells high
  function mini(x, by, w, walk) {
    x = R(x); by = R(by); const [skin, hair, coat, lit, legs, cut] = w, st = walk == null ? 0 : F(walk * 3) % 2 ? 1 : -1;
    px.outlined(() => {
      px.rect(x - 2, by - 3, 2, 3 - (st > 0 ? 1 : 0), legs); px.rect(x + 1, by - 3, 2, 3 - (st < 0 ? 1 : 0), legs);
      px.rect(x - 2, by - 7, 5, 4, coat); px.rect(x - 2, by - 7, 2, 4, lit);
      px.rect(x - 2, by - 11, 5, 4, skin); px.rect(x - 2, by - 12, 5, 2, hair); if (cut === 2) { px.rect(x - 3, by - 11, 1, 4, hair); px.rect(x + 3, by - 11, 1, 4, hair); }
    });
    px.set(x - 1, by - 9, INKY); px.set(x + 1, by - 9, INKY);
  }
  const sky = (h) => { px.rect(0, 0, 107, h, "#18224a"); for (let i = 0; i < 26; i++) px.set(R(hash(i) * 106), R(hash(i + 40) * (h - 4)), i % 4 ? "#4c5a8c" : "#9aa8d8"); };
  function rain(y0, y1, n) {
    for (let i = 0; i < n; i++) { const sp = 34 + 10 * hash(i), y = y0 + ((hash(i + 7) * 90 + s * sp) % (y1 - y0 + 6)) - 3, x = (hash(i + 21) * 120 - (y - y0) * 0.25 + 120) % 112; if (y >= y0 && y < y1 - 2) px.line(R(x), R(y), R(x - 1), R(y + 2), "#7f9fd6", 1); }
  }

  // ---- the hotel with no end, in true perspective: x to the right is further off, for ever ----
  const VX = 106, A = 104, HY = 33, STEP = 0.42;
  const at = (k) => VX - A / (1 + STEP * k), size = (k) => 1 / (1 + STEP * k);
  function motel(lit) {
    for (let x = 0; x < 106; x++) {
      const u = A / (VX - x - 0.5), k = (u - 1) / STEP, i = F(k), p = k - i, z = 1 / u, wide = A * STEP / (u * u), on = lit(Math.max(0, i));
      for (let y = 17; y < 61; y++) {
        const v = (y + 0.5 - HY) / z; let c = null;
        if (v < -14 || v > 27) continue;
        if (v < -9) c = v < -13 ? "#e8705a" : (F(k * 6) + F(v)) % 2 ? "#b93f3a" : "#c94c42";
        else if (v < -8) c = "#5a1f2a";
        else if (v < 22) {
          c = v > 19 ? "#a88f78" : v < -6 ? "#c9b594" : "#ead9b4";
          if (k < 0) c = "#ead9b4";
          else if (wide < 3.2) { if (v > -3 && v < 17) c = x % 2 ? (on ? "#ffdf6a" : "#3a4468") : "#b79f80"; }
          else {
            if (p > 0.12 && p < 0.52 && v > -4) c = p < 0.15 || p > 0.49 || v < -3 ? "#4a3040" : on ? (v > 20 ? "#e0a03c" : "#ffd873") : "#2c5f6e";
            if (p > 0.6 && p < 0.92 && v > 0 && v < 12) c = p < 0.63 || p > 0.89 || v < 1.2 || v > 10.8 ? "#4a3040" : on ? (Math.abs(p - 0.76) < 0.02 * (wide < 9 ? 0 : 1) ? "#4a3040" : "#ffe79a") : "#2b3a5e";
          }
        } else c = v < 23 ? "#d6cdbd" : "#8f8b96";
        px.set(x, y, c);
      }
    }
    // the numbers over the near doors
    for (let i = 0; i < 4; i++) {
      const x = R(at(i + 0.32)), y = R(HY - 6.6 * size(i + 0.32) - (i ? 2 : 4));
      if (i < 3) { px.rect(x - 2, y - 1, 5, 7, WHITE); digit(i + 1, x - 1, y, INKY); }
    }
  }
  const ground = () => { px.rect(0, 33, 107, 28, "#2a3152"); for (let i = 0; i < 9; i++) px.rect(R(hash(i + 3) * 100), 50 + R(hash(i + 5) * 9), 6 + R(6 * hash(i)), 1, "#39426a"); };

  // ---------- 0: full, and it never stops ----------
  function scene0() {
    sky(33); ground();
    const far = 0.3 + 40 * Math.pow(e(0.3, 0.72), 2.2) + 3 * e(0.15, 0.3);
    motel((i) => i < far || t > 0.74);
    const lit = (i) => i < far || t > 0.74;
    if (lit(0)) guy(at(0.32) - 0.5, HY + 21.5 * size(0.32), WHO[0], { wave: s });
    if (lit(1)) mini(at(1.33), HY + 22 * size(1.33), WHO[1]);
    if (lit(2)) { const x = R(at(2.33)), b = R(HY + 22 * size(2.33)); px.rect(x - 1, b - 8, 3, 3, WHO[2][0]); px.rect(x - 1, b - 9, 3, 1, WHO[2][1]); px.rect(x - 1, b - 5, 3, 5, WHO[2][2]); }
    if (lit(3)) { const x = R(at(3.33)), b = R(HY + 22 * size(3.33)); px.rect(x, b - 6, 2, 2, WHO[3][0]); px.rect(x, b - 4, 2, 4, WHO[3][2]); }
  }

  // ---------- 1: everybody moves up one ----------
  const front = (roof, plinth, floor) => {
    px.rect(0, 0, 107, 61, "#ead9b4"); px.rect(0, 0, 107, roof, "#c94c42");
    for (let y = 1; y < roof; y += 3) for (let x = (y % 2) * 3; x < 107; x += 6) px.rect(x, y, 3, 1, "#b03a37");
    px.rect(0, roof, 107, 1, "#5a1f2a"); px.rect(0, roof + 1, 107, 2, "#c9b594"); px.rect(0, plinth, 107, floor - plinth, "#a88f78");
    px.rect(0, floor, 107, 61 - floor, "#8f8b96"); px.rect(0, floor, 107, 1, "#d6cdbd");
  };
  function doorway(cx, top, bot, w, n, open, glow) {
    px.rect(cx - F(w / 2) - 1, top - 1, w + 2, bot - top + 1, "#4a3040");
    px.rect(cx - F(w / 2), top, w, bot - top, open ? (glow ? "#ffe98f" : "#ffcf5e") : "#2c7f86");
    if (open) px.rect(cx - F(w / 2), bot - 2, w, 2, "#e0a03c");
    px.rect(cx - 3, top - 9, 7, 7, "#4a3040"); px.rect(cx - 2, top - 9, 5, 7, WHITE); digit(n, cx - 1, top - 8, INKY);
  }
  function scene1() {
    const X = (k) => 16 + 27 * k, by = 50;
    front(8, 46, 50);
    for (let k = 0; k < 4; k++) doorway(X(k), 21, 50, 15, k + 1, true, k === 0 && t > 0.6 && t < 0.8);
    const mv = e(0.38, 0.62), out = Math.min(e(0.32, 0.4), 1 - e(0.6, 0.68));
    for (let k = 3; k >= 0; k--) guy(X(k) + 27 * mv, by - 1 + 6 * out, WHO[k], { walk: mv > 0.01 && mv < 0.99 ? s * 1.6 : null });
    // where each has gone
    const ar = e(0.68, 0.76);
    if (ar > 0) for (let k = 0; k < 3; k++) { const x0 = X(k) + 6, l = R(14 * ar); px.outlined(() => { px.rect(x0, 55, l, 2, GOLD); if (ar > 0.9) px.poly([[x0 + 13, 52], [x0 + 18, 56], [x0 + 13, 60]], GOLD); }); }
    const nx = t < 0.74 ? lerp(-14, 5, e(0.02, 0.2)) : lerp(5, X(0), e(0.74, 0.84)), nw = (t > 0.02 && t < 0.2) || (t > 0.74 && t < 0.84);
    guy(Math.max(nx, -14), lerp(59, by - 1, e(0.76, 0.86)), WHO[6], { bag: t < 0.86, walk: nw ? s * 1.6 : null });
  }

  // ---------- 2: an endless coach, and everybody doubles ----------
  function scene2() {
    const X = (k) => 7 + 13 * k, by = 31;
    front(3, 29, 32);
    for (let k = 0; k < 8; k++) doorway(X(k), 14, 32, 9, k + 1, true, k % 2 === 0 && t > 0.6);
    // each goes to double the number
    const mv = e(0.38, 0.62), out = Math.min(e(0.32, 0.39), 1 - e(0.61, 0.67));
    for (let k = 7; k >= 0; k--) { const x = lerp(X(k), X(2 * k + 1), mv); if (x < 112) mini(x, by + 7 * out - (k % 2) * out, WHO[k], mv > 0.01 && mv < 0.99 ? s * 1.4 : null); }
    // the coach: a front, and no back
    const dx = R(lerp(-112, 0, e(0, 0.18)));
    px.outlined(() => { px.rect(dx - 20, 42, 122, 16, "#2f7fd1"); px.rect(dx + 101, 45, 3, 13, "#2f7fd1"); });
    px.rect(dx - 20, 42, 122, 2, "#62a9ec"); px.rect(dx - 20, 54, 122, 2, "#f6f0e2");
    px.rect(dx + 92, 45, 11, 8, "#cfeaf5"); px.rect(dx + 100, 45, 1, 8, INKY); px.rect(dx + 102, 54, 2, 2, GOLD);
    const go = e(0.68, 0.84);
    for (let k = 0; k < 8; k++) {
      const wx = dx + 2 + k * 11; px.rect(wx - 1, 45, 10, 8, INKY); px.rect(wx, 46, 8, 7, "#cfeaf5");
      px.rect(wx + 2, 48, 4, 4, HI[0]); px.rect(wx + 2, 47, 4, 2, HI[1]); px.rect(wx + 1, 52, 6, 1, HI[2]); px.set(wx + 3, 50, INKY); px.set(wx + 5, 50, INKY);
    }
    for (const w of [14, 40, 66, 92]) px.outlined(() => { px.ellipse(dx + w, 58, 3.4, 3.4, "#2b2d38"); px.ellipse(dx + w, 58, 1.4, 1.4, "#c3c8d4"); });
    // and the coach's lot take the odd ones
    if (go > 0) for (let k = 0; k < 4; k++) mini(X(2 * k), lerp(44, by, go), HI, go < 0.99 ? s * 1.4 : null);
  }

  // ---------- the scarves ----------
  const PAT = ["RWWRRWRWWRWRRW", "WWRRWRWWRRWRWW", "RRWWWRWRRWWRWR", "WRRRWWRWRWWWRR", "RWRWWWRRWRRWRW", "WWWRRRWRWWRRWR", "RRRWRWWWRRWWRW", "WRWWRRRWWRRWWR"];
  const NEW = "WRRWRW";
  const sq = (ch, x, y, w, h) => { px.rect(x, y, w, h, ch === "R" ? RED : WHITE); px.rect(x, y + h - 1, w, 1, ch === "R" ? RDK : WDK); for (let i = 1; i < w - 1; i += 2) px.set(x + i, y + 2, ch === "R" ? RDK : WDK); };
  function scarf(p, x, y, w, h, wob) { for (let i = 0; x + i * w < 107; i++) { const d = wob ? R(S(s * 1.6 + i * 0.7 + wob) * 0.9) : 0; sq(p[i % p.length], x + i * w, y + d, w, h); } }
  // head and shoulders of somebody in a scarf, which goes off to the right for ever
  function wearer(x, y, w, p, wob, sad) {
    const [skin, hair, coat, lit, , cut] = w;
    px.outlined(() => { px.rect(x - 6, y + 12, 13, 14, coat); px.rect(x - 6, y + 12, 4, 14, lit); });
    px.outlined(() => { px.rect(x - 4, y, 9, 9, skin); px.rect(x - 3, y - 1, 7, 1, hair); px.rect(x - 4, y, 9, 2, hair); if (cut === 1) { px.rect(x - 4, y + 2, 1, 2, hair); px.rect(x + 4, y + 2, 1, 2, hair); } if (cut === 2) { px.rect(x - 5, y + 1, 1, 9, hair); px.rect(x + 5, y + 1, 1, 9, hair); } });
    px.rect(x - 2, y + 4, 1, 2, INKY); px.rect(x + 2, y + 4, 1, 2, INKY); if (sad) { px.rect(x - 1, y + 6, 3, 1, "#a8463c"); px.set(x - 2, y + 7, "#a8463c"); px.set(x + 2, y + 7, "#a8463c"); } else { px.rect(x - 1, y + 7, 3, 1, "#a8463c"); px.set(x - 2, y + 6, "#a8463c"); px.set(x + 2, y + 6, "#a8463c"); }
    px.outlined(() => { px.rect(x - 6, y + 9, 7, 5, p[0] === "R" ? RED : WHITE); scarf(p, x - 6, y + 9, 7, 5, wob); });
  }
  function scene3() {
    px.rect(0, 0, 107, 61, "#1d274c"); rain(0, 61, 30);
    const rows = [[12, 1, 3, 6], [30, 12, 5, 7], [10, 23, 1, 0], [32, 34, 6, 3], [14, 46, 2, 4]];
    rows.forEach(([x, y, w, p], i) => wearer(x + R(lerp(70 + i * 16, 0, e(0, 0.2 + i * 0.03))), y, WHO[w], PAT[p], 1 + i * 2.1));
    rain(0, 61, 14);
    // the manager is not sure of it
    const up = R(lerp(34, 0, e(0.76, 0.86)));
    if (up < 34) {
      px.outlined(() => { px.rect(82, 50 + up, 19, 12, "#7d1f2b"); px.rect(82, 50 + up, 6, 12, "#a5323f"); px.rect(90, 50 + up, 4, 4, WHITE); });
      px.outlined(() => { px.rect(86, 37 + up, 12, 13, "#f0c9a8"); px.rect(84, 34 + up, 16, 4, "#7d1f2b"); px.rect(84, 38 + up, 16, 1, "#1d1a24"); px.rect(91, 34 + up, 2, 3, GOLD); });
      px.rect(89, 41 + up, 1, 2, INKY); px.rect(94, 41 + up, 1, 2, INKY); px.rect(88, 45 + up, 8, 2, "#6b3b22"); px.rect(91, 48 + up, 3, 1, "#a8463c");
      px.outlined(() => { px.rect(66, 36 + up, 14, 12, WHITE); px.poly([[79, 43 + up], [84, 46 + up], [79, 47 + up]], WHITE); });
      px.rect(71, 38 + up, 4, 1, INKY); px.rect(70, 39 + up, 1, 1, INKY); px.rect(74, 39 + up, 2, 2, INKY); px.rect(72, 41 + up, 2, 2, INKY); px.rect(72, 45 + up, 2, 1, INKY);
    }
  }

  // ---------- 4 and 5: the scarf that is on none of them ----------
  const QX = 14, QW = 8, QH = 6, RY = (r) => 1 + r * 7, NY = 51;
  function rowsOf(dim) {
    px.rect(0, 0, 107, 61, "#1d274c"); px.rect(0, 45, 107, 16, "#33406e"); px.rect(0, 45, 107, 1, "#5a6aa0");
    for (let r = 0; r < 6; r++) {
      px.rect(1, RY(r), 10, QH, "#4a3040"); px.rect(2, RY(r), 8, QH, WHITE); digit(r + 1, 3, RY(r), INKY);
      scarf(PAT[r], QX, RY(r), QW, QH);
      for (let i = 0; i < 12; i++) px.rect(QX + i * QW - 1, RY(r), 1, QH, "#1d274c");
      if (dim(r)) for (let i = 0; i < 12; i++) { const c = PAT[r][i] === "R" ? "#6c3048" : "#7c7f93"; if (i !== r) px.rect(QX + i * QW, RY(r), QW - 1, QH, c); }
    }
  }
  const frame = (x, y, w, h, c) => { px.rect(x - 1, y - 1, w + 2, 1, c); px.rect(x - 1, y + h, w + 2, 1, c); px.rect(x - 1, y - 1, 1, h + 2, c); px.rect(x + w, y - 1, 1, h + 2, c); };
  const cellX = (i) => QX + i * QW;
  const fresh = (n) => { for (let i = 0; i < n; i++) sq(NEW[i], cellX(i), NY, QW - 1, QH); };
  // the first two are knitted slowly, and the rest as fast as you like: when each begins, and how long it takes
  const BEG4 = [0.36, 0.69], LEN4 = 0.14, BEG5 = [0, 0, 0.05, 0.11, 0.17, 0.23], LEN5 = 0.05;
  function off(r) { const y = RY(r); px.rect(2, y, 8, QH, "#d8352f"); digit(r + 1, 2, y, "#7d1720"); for (let i = 0; i < 4; i++) { px.set(6 + i, y + 1 + i, "#ffffff"); px.set(9 - i, y + 1 + i, "#ffffff"); } }
  // somebody nobody has met yet, whose scarf it will turn out to be
  function who(up) {
    const by = R(S(s * 2.2) * 0.7);
    px.outlined(() => { px.rect(1, 57 + up, 11, 6, "#4a5890"); });
    px.outlined(() => { px.rect(2, 47 + up, 9, 9, "#6575b4"); px.rect(3, 46 + up, 7, 1, "#6575b4"); });
    px.rect(5, 48 + up + by, 3, 1, GOLD); px.rect(8, 49 + up + by, 1, 2, GOLD); px.rect(6, 51 + up + by, 2, 1, GOLD); px.set(4, 49 + up + by, GOLD); px.rect(6, 53 + up + by, 1, 1, GOLD);
  }
  // knits square `i` from row `i`, `k` of the way through: it comes down, and turns over to the other colour on the way
  function knit(i, k) {
    frame(cellX(i), RY(i), QW - 1, QH, GOLD);
    if (k >= 1 || k <= 0.3) return;
    const m = cl((k - 0.35) / 0.65), y = R(lerp(RY(i), NY, m * m * (3 - 2 * m)));
    px.outlined(() => sq(m > 0.5 ? NEW[i] : PAT[i][i], cellX(i), y, QW - 1, QH)); frame(cellX(i), y, QW - 1, QH, GOLD);
  }
  function wool(done) {
    px.outlined(() => { fresh(done); if (!done) px.rect(cellX(0), NY, 1, QH, "#8793c4"); });
    for (let i = done; i < 6; i++) for (const [a, b] of [[0, 0], [2, 0], [4, 0], [6, 0], [0, 5], [2, 5], [4, 5], [6, 5], [0, 2], [6, 2], [0, 4], [6, 4]]) px.set(cellX(i) + a, NY + b, "#7180b4");
    const nx = cellX(done); if (done < 6) px.outlined(() => { px.line(nx, NY - 2, nx + 13, NY + 7, "#e8c98a", 1); px.line(nx, NY + 7, nx + 13, NY - 2, "#e8c98a", 1); });
  }
  const tie = (i) => { const x = cellX(i) + 3; for (let y = RY(i) + QH + 1; y < NY - 1; y += 2) px.set(x, y, GOLD); frame(cellX(i), NY, QW - 1, QH, GOLD); };
  function scene4() {
    const out = [0.58, 0.9];
    rowsOf((q) => q < 2 && t > out[q] + 0.02);
    who(0);
    let done = 0; for (let i = 0; i < 2; i++) if (t >= BEG4[i] + LEN4) done = i + 1;
    wool(done);
    for (let i = 0; i < 2; i++) {
      const k = cl((t - BEG4[i]) / LEN4); if (k <= 0) continue;
      knit(i, k); if (k >= 1 && t < out[i] + 0.1) tie(i);
      if (t > out[i]) off(i);
    }
  }
  function scene5() {
    const end = (i) => (i < 2 ? 0 : BEG5[i] + LEN5);
    rowsOf((q) => t >= end(q));
    let done = 0; for (let i = 0; i < 6; i++) if (t >= end(i)) done = i + 1;
    wool(done);
    if (done === 6) for (let i = 6; i < 12; i++) for (let a = 0; a < 7; a += 2) px.set(cellX(i) + a, NY + 2, "#7180b4");
    for (let i = 0; i < 6; i++) { const k = i < 2 ? 1 : cl((t - BEG5[i]) / LEN5); if (k <= 0) continue; knit(i, k); if (k >= 1) off(i); }
    // different from every one of them, by a square: each in turn
    if (t > 0.33 && t < 0.62) tie(Math.min(5, F((t - 0.33) / 0.048)));
    // and here is who has got it on
    const turn = e(0.74, 0.8), up = R(lerp(0, 16, turn)), face = R(lerp(16, 0, e(0.8, 0.88)));
    if (up < 16) who(up);
    if (face < 16) { const [skin, hair, coat, lit] = WHO[4]; px.outlined(() => { px.rect(1, 57 + face, 11, 6, coat); px.rect(1, 57 + face, 4, 6, lit); }); px.outlined(() => { px.rect(2, 47 + face, 9, 9, skin); px.rect(3, 46 + face, 7, 1, hair); px.rect(2, 47 + face, 9, 2, hair); }); px.rect(4, 51 + face, 1, 2, INKY); px.rect(8, 51 + face, 1, 2, INKY); px.rect(5, 54 + face, 3, 1, "#a8463c"); rain(46, 61, 9); }
  }

  // ---------- 6: endless rooms, and still not enough ----------
  function scene6() {
    sky(33); ground(); motel(() => true);
    const go = e(0.04, 0.2), inn = t > 0.2, mv = e(0.12, 0.2), door = at(0.32) - 0.5, full = t > 0.5;
    // everybody moves up one
    const one = (k, w) => { const x = at(k), b = HY + 22 * size(k); if (size(k) > 0.75) guy(x - 0.5, HY + 21.5 * size(k), w); else if (size(k) > 0.5) mini(x, b, w); else { px.rect(R(x) - 1, R(b) - 8, 3, 3, w[0]); px.rect(R(x) - 1, R(b) - 9, 3, 1, w[1]); px.rect(R(x) - 1, R(b) - 5, 3, 5, w[2]); } };
    one(2.33 + mv, WHO[2]); one(1.33 + mv, WHO[1]); if (mv < 1) one(0.32 + mv * 1.01, WHO[0]);
    // the one who was missed has room one now
    const x = R(lerp(66, door, go)), y = R(lerp(59, HY + 21.5 * size(0.32), go));
    guy(x, y, WHO[4], inn ? {} : { walk: s * 3 });
    px.outlined(() => { for (let q = 0; q < (inn ? 5 : 8); q++) px.rect(x - 4 + q * 4, y - 12 + (q > 1 && !inn ? R(S(s * 5 + q) * 0.7) : 0), 4, 3, NEW[q % 6] === "R" ? RED : WHITE); });
    // and out in the rain, somebody else, with everybody behind
    rain(18, 61, 26);
    const come = R(lerp(75, 0, e(0.4, 0.52)));
    if (come < 74) {
      wearer(86 + come, 29, WHO[5], PAT[7], 2); wearer(98 + come, 35, WHO[3], PAT[6], 4);
      wearer(50 + come, 38, WHO[6], "RRWRRRWWRWRW", 0, true);
    }
    const boss = ["#f0c9a8", "#6b3b22", "#7d1f2b", "#a5323f", "#2a2430", 0];
    if (full) guy(33, 58, boss, { cap: true, up: true, sad: true }); else guy(33, 58, boss, { cap: true });
    rain(18, 61, 10);
    // the coach, you could fit in; this lot, you never can
    const c = e(0.66, 0.71), d = e(0.79, 0.84);
    if (c > 0) { const y = R(lerp(-14, 3, c)); px.outlined(() => { px.rect(43, y, 21, 8, "#2f7fd1"); }); px.rect(43, y, 21, 1, "#7fbdf2"); for (let q = 0; q < 4; q++) px.rect(45 + q * 5, y + 2, 3, 3, "#dff0ff"); px.outlined(() => { px.rect(46, y + 8, 3, 2, INKY); px.rect(58, y + 8, 3, 2, INKY); }); px.outlined(() => { px.line(66, y + 4, 68, y + 6, "#4fd06a", 2); px.line(68, y + 6, 72, y, "#4fd06a", 2); }); }
    if (d > 0) { const y = R(lerp(-14, 4, d)); px.outlined(() => { for (let q = 0; q < 5; q++) px.rect(76 + q * 4, y, 4, 6, "RRWRW"[q] === "R" ? RED : WHITE); }); px.outlined(() => { px.line(98, y, 103, y + 5, "#ff5a4f", 2); px.line(103, y, 98, y + 5, "#ff5a4f", 2); }); }
  }
  [scene0, scene1, scene2, scene3, scene4, scene5, scene6][scene]();
}
