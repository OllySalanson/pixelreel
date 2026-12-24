// "How does ChatGPT know what to say?": each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run drawn-reels.
export const title = "HOW CHATGPT TALKS";

export function draw(scene, t, px) {
  const K = "#1a1a24", CARD = "#fff3d9", CARDSH = "#e2d2ae", NAVY = "#2b3566", GOLD = "#ffcf3f", SKY = "#cfe6f2";
  const BLUE = "#7dbde6", SEA = "#2f6fb5", SEAL = "#5b97d3";
  const R = Math.round, E = px.ease, S = px.seconds;
  const P = {
    k: K, o: "#e8892f", d: "#c4651d", w: "#fff6e6", p: "#e77f8e", r: "#cf3f3f", y: "#f4c542",
    b: "#3f74c9", c: "#6d9be0", a: "#2c559b", f: "#b98a4a", g: "#4c9a4f", n: "#7a4a2b",
    u: "#8a5fb0", v: "#b592d6", q: "#5b3a80", j: "#d3bcea", W: "#ffffff",
    t: "#c9a368", s: CARDSH, e: "#dd5f34", l: "#9fb0c4", h: "#c9a58c", m: "#6b7a90",
    x: "#b5703c", z: "#86491f", i: "#ecc99c"
  };
  const GH = "#c3ccd6", GD = "#9aa7b5";
  const GP = {
    k: GD, o: GH, d: GD, w: "#d6dde4", p: GD, r: GH, y: "#d6dde4", b: GD, c: GH, a: GD, f: GD, g: GH, n: GD,
    u: GH, v: "#d6dde4", q: GD, j: "#d6dde4", W: "#d6dde4", t: GD, s: "#d6dde4", e: GH
  };
  const ICON = {
    cat: ["...........", ".o.......o.", ".oo.....oo.", ".ooododooo.", ".ooooooooo.", ".okoooooko.", ".okoooooko.", ".oowwpwwoo.", ".owwkwkwwo.", "..ooooooo..", "..........."],
    sit: ["..o...o....", "..oo.oo....", "..ooooo....", "..okoko....", "..oopoo....", "...ooo.....", "..ooooo..o.", ".oowwwoo..o", ".oowwwoo..o", ".oowwwoo.oo", ".ooooooooo."],
    // the rug of scene 1 from above: one gold line, threads at each end
    mat: ["...........", "...........", "trrrrrrrrrt", ".ryyyyyyyr.", "tryrrrrryrt", ".ryrrrrryr.", "tryrrrrryrt", ".ryyyyyyyr.", "trrrrrrrrrt", "...........", "..........."],
    // a robin
    bird: ["...........", "...nnn.....", "..nennn....", ".kekennn...", "..eeeennn..", "..eeeenffn.", "..eeewnfffn", "...wwwwnnnn", "....www..nn", "....k.k....", "...kkkk...."],
    // a sofa from the front: low back, round arms, two seat cushions, short feet
    sofa: ["...........", "...........", "...........", "...........", "..vvvvvvv..", "..uuuuuuu..", ".vuuuuuuuv.", "vujjjqjjjvu", "uuvvvqvvvuu", "uuqqqqqqquu", ".n.......n."],
    moon: ["...yyyy....", "..yyyy.....", ".yyyy......", ".yyy.......", "yyyy.......", "yyyy.......", "yyyy.......", ".yyyy.....y", ".yyyyy..yyy", "..yyyyyyyy.", "....yyyyy.."],
    fish: ["...........", "...........", "...ccc.....", "..ccccc..b.", ".cccccccbb.", "ckccccccbb.", ".cccccccbb.", "..ccccc..b.", "...ccc.....", "...........", "..........."],
    tree: ["...........", "....ggg....", "..ggggggg..", ".ggggggggg.", ".ggggggggg.", "..ggggggg..", "....gng....", ".....n.....", ".....n.....", "....nnn....", "..........."],
    flag: [".n.........", ".naaaWWWrrr", ".naaaWWWrrr", ".naaaWWWrrr", ".naaaWWWrrr", ".naaaWWWrrr", ".naaaWWWrrr", ".n.........", ".n.........", ".n.........", ".n........."],
    eiffel: [".....n.....", ".....n.....", ".....n.....", "....nnn....", "....nnn....", "....nnn....", "...nn.nn...", "..nnnnnnn..", "..nn...nn..", ".nn.....nn.", "nn.......nn"],
    roo: [".....x.x...", ".....xxx...", ".....xkxx..", ".....xxxxk.", ".....xx....", "....xxxxx..", "...xxxi.x..", "..zxxxi....", "..zxxxx....", ".xzzxx.....", "xx..zzzzz.."],
    opera: ["...........", ".....W.....", ".....WW....", "..W..WWW...", "..WW.lWWW..", "W.WWWlWWWW.", "WWlWWWlWWW.", "WWWlWWWlWWW", "hhhhhhhhhhh", "bbbbbbbbbbb", "bbcbbbbccbb"],
    parl: [".....maa...", ".....maa...", ".....m.....", ".....m.....", "....mmm....", "....m.m....", "...m...m...", "..gmgggmg..", ".ggggggggg.", "gwwgggggwwg", "ggggggggggg"]
  };

  // ---------- tiles ----------
  function frame(x, y, s, bg, sh, line) {
    px.rect(x + 1, y, s - 2, s, line || K);
    px.rect(x, y + 1, s, s - 2, line || K);
    px.rect(x + 1, y + 1, s - 2, s - 2, bg);
    if (sh) px.rect(x + 1, y + s - 2, s - 2, 1, sh);
  }
  function tile(kind, x, y, mode) {
    x = R(x); y = R(y);
    if (mode === "gold") {
      px.rect(x - 1, y, 15, 13, GOLD);
      px.rect(x, y - 1, 13, 15, GOLD);
    }
    if (mode === "ghost") {
      frame(x, y, 13, "#e8eef2", null, GD);
      px.sprite(ICON[kind], x + 1, y + 1, GP);
      return;
    }
    if (kind === "moon") frame(x, y, 13, NAVY, null);
    else if (kind === "opera") frame(x, y, 13, BLUE, null);
    else if (kind === "flag" || kind === "eiffel" || kind === "parl") frame(x, y, 13, SKY, null);
    else frame(x, y, 13, CARD, CARDSH);
    px.sprite(ICON[kind], x + 1, y + 1, P);
  }
  function empty(x, y, fill, c) {
    x = R(x); y = R(y);
    px.rect(x + 1, y + 1, 11, 11, fill);
    for (let i = 0; i < 48; i++) {
      if ((i + 1) % 6 >= 3) continue;
      const e = Math.floor(i / 12), q = i % 12;
      if (e === 0) px.set(x + q, y, c);
      else if (e === 1) px.set(x + 12, y + q, c);
      else if (e === 2) px.set(x + 12 - q, y + 12, c);
      else px.set(x, y + 12 - q, c);
    }
  }
  function dashPoly(pts, c) {
    let n = Math.floor(S * 2);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const len = Math.max(1, R(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))));
      for (let j = 0; j < len; j++) {
        if (n % 6 < 4) px.set(R(a[0] + (b[0] - a[0]) * j / len), R(a[1] + (b[1] - a[1]) * j / len), c);
        n++;
      }
    }
  }

  // ---------- things ----------
  function trap(cx, cy, w, h) {
    const s = h * 0.5;
    return [[R(cx - w / 2 + s), R(cy - h / 2)], [R(cx + w / 2 - s), R(cy - h / 2)], [R(cx + w / 2), R(cy + h / 2)], [R(cx - w / 2), R(cy + h / 2)]];
  }
  function mat(cx, cy, w, h) {
    const fr = Math.max(1, R(w * 0.05));
    px.outlined(() => {
      for (let j = 0; j <= h; j += 2) {
        const s = h * 0.5 * (1 - j / h), y = R(cy - h / 2 + j);
        px.rect(R(cx - w / 2 + s) - fr, y, fr + 1, 1, "#f0dfae");
        px.rect(R(cx + w / 2 - s), y, fr + 1, 1, "#f0dfae");
      }
      px.poly(trap(cx, cy, w, h), P.r);
    });
    px.poly(trap(cx, cy, w * 0.84, h * 0.66), P.y);
    px.poly(trap(cx, cy, w * 0.74, h * 0.42), P.r);
  }
  // one sail of the Opera House: the tip leans out to the left over a glass mouth,
  // the back sweeps down to the right
  function shell(tx, ty, fx, rx, by, big) {
    const h = by - ty;
    const L = (v) => R(tx + (fx - tx) * Math.pow(v, 0.7));
    const Q = (v) => R(tx + (rx - tx) * Math.pow(v, 0.7));
    px.outlined(() => {
      for (let y = ty; y <= by; y++) {
        const v = (y - ty) / h;
        px.rect(L(v), y, Q(v) - L(v) + 1, 1, "#ffffff");
      }
    });
    if (big) {
      px.line(fx + 4, by, Q(0.3) - 1, R(ty + 0.3 * h), "#ccd7e3");
      px.line(fx + 5, by, Q(0.6) - 2, R(ty + 0.6 * h), "#ccd7e3");
    }
    for (let y = ty; y <= by; y++) {
      const v = (y - ty) / h, l = L(v), q = Q(v), n = q - l + 1;
      const s = Math.floor(n * 0.3);
      if (s > 0) px.rect(q - s + 1, y, s, 1, "#dbe4ee");
      if (big && n > 4) px.set(q, y, "#b4c3d4");
      const m = big ? R(Math.max(0, v - 0.3) * 5) : (v > 0.5 ? 1 : 0);
      if (m > 0) px.rect(l, y, m, 1, "#4a6484");
    }
  }
  function bigCat(cx, by, eyes) {
    const O = P.o, L = "#f7a84a", D = P.d, W = P.w, k = P.p;
    const s = R(Math.sin(S * 1.6) * 1.5);
    const tl = [[12, -3], [17, -4], [20, -8], [20, -13], [18 + s, -18]];
    px.outlined(() => {
      for (let i = 0; i < 4; i++) {
        px.line(cx + tl[i][0], by + tl[i][1], cx + tl[i + 1][0], by + tl[i + 1][1], O, 5);
        px.ellipse(cx + tl[i + 1][0], by + tl[i + 1][1], 2, 2, O);
      }
      px.ellipse(cx + 18 + s, by - 19, 2.5, 3, D);
    });
    px.outlined(() => {
      px.ellipse(cx, by - 13, 12, 13, D);
      px.ellipse(cx + 9, by - 6, 7, 6, D);
      px.ellipse(cx - 1, by - 13, 11, 12, O);
      px.ellipse(cx + 8, by - 7, 6, 5, O);
      px.ellipse(cx - 9, by - 6, 7, 6, O);
    });
    px.ellipse(cx - 11, by - 8, 3, 2, L);
    px.rect(cx - 11, by - 16, 3, 1, D);
    px.rect(cx - 11, by - 13, 4, 1, D);
    px.rect(cx + 8, by - 16, 3, 1, D);
    px.rect(cx + 8, by - 13, 3, 1, D);
    px.ellipse(cx, by - 14, 5, 6, W);
    px.rect(cx - 5, by - 10, 11, 9, O);
    px.rect(cx - 6, by - 9, 1, 8, D);
    px.rect(cx + 6, by - 9, 1, 8, D);
    px.rect(cx, by - 9, 1, 9, D);
    px.rect(cx - 5, by - 10, 1, 8, L);
    px.outlined(() => {
      px.ellipse(cx - 4, by - 2, 3, 2, W);
      px.ellipse(cx + 4, by - 2, 3, 2, W);
    });
    px.outlined(() => {
      px.poly([[cx - 13, by - 31], [cx - 12, by - 44], [cx - 3, by - 36]], O);
      px.poly([[cx + 13, by - 31], [cx + 12, by - 44], [cx + 3, by - 36]], O);
      px.ellipse(cx, by - 29, 14, 10, D);
      px.ellipse(cx - 1, by - 30, 13, 9, O);
    });
    px.poly([[cx - 11, by - 37], [cx - 11, by - 41], [cx - 7, by - 38]], k);
    px.poly([[cx + 11, by - 37], [cx + 11, by - 41], [cx + 7, by - 38]], k);
    px.ellipse(cx - 7, by - 35, 3, 1, L);
    px.rect(cx, by - 38, 1, 4, D);
    px.rect(cx - 3, by - 38, 1, 3, D);
    px.rect(cx + 3, by - 38, 1, 3, D);
    px.rect(cx - 13, by - 28, 3, 1, D);
    px.rect(cx + 11, by - 28, 3, 1, D);
    px.ellipse(cx - 3, by - 23, 4, 3, W);
    px.ellipse(cx + 3, by - 23, 4, 3, W);
    px.rect(cx - 1, by - 26, 3, 1, k);
    px.set(cx, by - 25, k);
    px.sprite(["...k...", "k..k..k", ".kk.kk."], cx - 3, by - 24, { k: K });
    px.line(cx - 10, by - 24, cx - 17, by - 25, "#3a2a2a");
    px.line(cx - 10, by - 22, cx - 16, by - 21, "#3a2a2a");
    px.line(cx + 10, by - 24, cx + 17, by - 25, "#3a2a2a");
    px.line(cx + 10, by - 22, cx + 16, by - 21, "#3a2a2a");
    if (eyes === "happy") {
      px.sprite([".kkk.", "k...k"], cx - 8, by - 31, { k: K });
      px.sprite([".kkk.", "k...k"], cx + 4, by - 31, { k: K });
    } else if (S % 3.4 > 3.2) {
      px.rect(cx - 8, by - 29, 5, 1, K);
      px.rect(cx + 4, by - 29, 5, 1, K);
    } else {
      for (const ex of [cx - 6, cx + 6]) {
        px.ellipse(ex, by - 30, 3, 3, K);
        px.ellipse(ex, by - 30, 2, 2, "#cdea8a");
        px.rect(ex - 1, by - 31, 2, 3, K);
        px.set(ex - 1, by - 31, "#ffffff");
      }
    }
  }
  function bar(x, w, base, h) {
    h = R(h);
    if (h < 1) return;
    px.outlined(() => px.rect(x, base - h, w, h, "#3aa6a0"));
    px.rect(x, base - h, 2, h, "#7bd6ca");
    px.rect(x, base - h, w, 1, "#7bd6ca");
    px.rect(x + w - 2, base - h, 2, h, "#267a7a");
  }
  function cross(x, y, n) {
    px.outlined(() => {
      px.line(x, y, x + n, y + n, "#e0393e", 3);
      px.line(x + n, y, x, y + n, "#e0393e", 3);
    });
  }
  function tick(x, y) {
    px.outlined(() => {
      px.line(x, y + 5, x + 4, y + 9, "#4cc06a", 3);
      px.line(x + 4, y + 9, x + 12, y, "#4cc06a", 3);
    });
  }
  const BOOKS = [["#c8503f", "#96382c"], ["#3f74c9", "#2c559b"], ["#e0a63a", "#b07c22"], ["#4c9a4f", "#35703a"], ["#8a5fb0", "#66428a"]];
  function book(x, y, i) {
    y = R(y);
    const c = BOOKS[i % 5];
    px.outlined(() => px.rect(x, y, 11, 14, c[0]));
    px.rect(x, y, 2, 14, c[1]);
    px.rect(x + 2, y + 12, 9, 2, P.w);
    px.rect(x + 4, y + 3, 5, 2, P.w);
  }
  function wallBack() {
    px.rect(0, 0, 107, 61, "#36415f");
    px.rect(0, 0, 107, 16, "#4a5679");
    px.rect(0, 16, 107, 1, K);
  }
  function chute() {
    px.rect(0, 0, 15, 61, "#6b5468");
    px.rect(0, 0, 2, 61, "#574356");
    px.rect(15, 0, 1, 61, K);
  }

  // Canberra: a low green hill and a very tall mast, coming up on the left
  function canberra(rise) {
    if (rise > 0) {
      const o = R(44 * (1 - rise));
      px.rect(2, 18 + o, 44, 42, K);
      px.rect(3, 19 + o, 42, 40, SKY);
      px.outlined(() => px.ellipse(24, 50 + o, 19, 8.6, "#4f9a48"));
      px.ellipse(23, 50 + o, 17, 8, "#66b356");
      px.ellipse(16, 45 + o, 5, 1, "#8fd070");
      px.rect(3, 49 + o, 42, 10, "#4f9a48");
      px.rect(3, 49 + o, 42, 1, "#8fd070");
      // white walls let into the hill, and the pillared front between them
      for (const wx of [7, 33]) {
        px.rect(wx, 46 + o, 9, 1, "#2f6a35");
        px.rect(wx, 47 + o, 9, 2, "#f7f7f2");
      }
      px.outlined(() => px.rect(19, 45 + o, 11, 4, "#f7f7f2"));
      for (let i = 0; i < 5; i++) px.rect(20 + 2 * i, 46 + o, 1, 3, "#5b6a86");
      // the mast: two far legs, two near legs, one pole
      px.line(24, 29 + o, 22, 37 + o, "#6b7a90");
      px.line(22, 37 + o, 20, 42 + o, "#6b7a90");
      px.line(24, 29 + o, 26, 37 + o, "#6b7a90");
      px.line(26, 37 + o, 28, 42 + o, "#6b7a90");
      px.outlined(() => {
        px.line(24, 21 + o, 24, 29 + o, "#dbe3ec");
        px.line(24, 29 + o, 20, 36 + o, "#dbe3ec");
        px.line(20, 36 + o, 15, 44 + o, "#dbe3ec");
        px.line(24, 29 + o, 28, 36 + o, "#b9c4d2");
        px.line(28, 36 + o, 33, 44 + o, "#b9c4d2");
      });
      // the flag
      px.outlined(() => px.rect(25, 21 + o, 9, 5, "#2c559b"));
      px.sprite(["W.r.W", "rrrrr", "W.r.W"], 25, 21 + o, P);
      px.set(26, 25 + o, "#ffffff");
      px.set(31, 21 + o, "#ffffff");
      px.set(30, 23 + o, "#ffffff");
      px.set(32, 23 + o, "#ffffff");
      px.set(31, 25 + o, "#ffffff");
    }
  }
  function operaHouse(dx, dy) {
    const at = (tx, ty, fx, rx) => shell(tx + dx, ty + dy, fx + dx, rx + dx, 42 + dy, true);
    at(54, 28, 58, 70);
    at(61, 21, 66, 83);
    at(71, 14, 77, 97);
    at(92, 30, 95, 103);
    px.outlined(() => px.poly([[54 + dx, 42 + dy], [101 + dx, 42 + dy], [104 + dx, 48 + dy], [52 + dx, 48 + dy]], "#d2ab90"));
    px.rect(54 + dx, 42 + dy, 48, 1, "#ecd0b8");
    for (let i = 0; i < 11; i++) px.rect(56 + dx + 4 * i, 45 + dy, 3, 1, "#7d5847");
    px.rect(53 + dx, 47 + dy, 51, 1, "#b58a70");
    px.rect(56 + dx, 50 + dy, 44, 1, "#24588f");
  }
  // ==================== SCENE 0 ====================
  if (scene === 0) {
    px.rect(0, 0, 107, 61, BLUE);
    px.rect(0, 34, 107, 16, "#98cdec");
    px.rect(0, 48, 107, 13, SEA);
    for (let i = 0; i < 12; i++) px.rect((i * 23 + Math.floor(S * 1.5)) % 110 - 3, 53 + (i * 4) % 7, 3 + i % 3, 1, SEAL);
    // two gulls going over
    for (const [x0, y, v] of [[4, 24, 5], [88, 29, 3.5]]) {
      const x = R((x0 + S * v) % 116) - 5, up = Math.floor(S * 3 + x0) % 2;
      px.sprite(up ? ["W...W", ".W.W.", "..W.."] : [".....", "WW.WW", "..W.."], x, y, P);
    }
    // Sydney, big and in the middle: what everybody thinks of. It moves over when Canberra comes up
    const over = E(0.78, 0.88), dx = R(-25 * (1 - over));
    operaHouse(dx, 4);
    const c1 = E(0.72, 0.77), c2 = E(0.76, 0.81);
    if (c1 > 0) {
      px.outlined(() => {
        px.line(62 + dx, 22, R(62 + dx + 33 * c1), R(22 + 27 * c1), "#e0393e", 4);
        if (c2 > 0) px.line(95 + dx, 22, R(95 + dx - 33 * c2), R(22 + 27 * c2), "#e0393e", 4);
      });
    }
    canberra(E(0.8, 0.9));
    if (t > 0.92) tick(6, 23);
    if (t > 0.36) px.label("Sydney", 78 + dx, 55);
    if (t > 0.9) px.label("Canberra", 24, 53);
    return;
  }

  // ==================== SCENE 1 ====================
  if (scene === 1) {
    px.rect(0, 0, 107, 61, "#cbe6ea");
    px.rect(0, 43, 107, 18, "#b0d5da");
    const cx = 66, land = E(0.68, 0.81), sat = E(0.78, 0.84);
    if (land < 1) {
      px.poly(trap(cx, 51, 66, 12), "#d6ecee");
      dashPoly(trap(cx, 51, 66, 12), "#4a5a70");
    }
    // the watcher's thought: its bubbles rise from our corner, well clear of the cat
    const a = E(0.22, 0.26), b = E(0.25, 0.3), d = E(0.28, 0.34), c = E(0.32, 0.42);
    if (a > 0.3) px.outlined(() => px.ellipse(3, 58, 2 * a, 1.8 * a, "#ffffff"), "#4a5a70");
    if (b > 0.3) px.outlined(() => px.ellipse(7, 50, 2.8 * b, 2.5 * b, "#ffffff"), "#4a5a70");
    if (d > 0.3) px.outlined(() => px.ellipse(13, 39, 4 * d, 3.4 * d, "#ffffff"), "#4a5a70");
    if (c > 0.25) {
      px.outlined(() => {
        px.ellipse(19 - 8 * c, 17 + 2 * c, 8 * c, 7 * c, "#ffffff");
        px.ellipse(19, 17 - 5 * c, 10 * c, 8 * c, "#ffffff");
        px.ellipse(19 + 9 * c, 17 + 1 * c, 8 * c, 7 * c, "#ffffff");
        px.ellipse(19, 17 + 6 * c, 11 * c, 6 * c, "#ffffff");
        px.ellipse(19, 17, 8 * c, 8 * c, "#ffffff");
      }, "#4a5a70");
    }
    if (t > 0.5) {
      const g = E(0.5, 0.57);
      mat(19, 17, 7 + 15 * g, 3 + 5 * g);
    }
    if (land > 0) mat(19 + (cx - 19) * land, 17 + 34 * land, 22 + 44 * land, 8 + 4 * land);
    bigCat(cx, R(47 + 3 * sat), sat > 0.6 ? "happy" : "front");
    return;
  }

  // ==================== SCENE 2 ====================
  if (scene === 2) {
    px.rect(0, 0, 107, 61, "#cbe6ea");
    px.rect(0, 57, 107, 4, "#8fbcc4");
    px.rect(0, 57, 107, 1, "#4a5a70");
    const cols = [9, 39, 71], kinds = ["mat", "sofa", "moon"];
    const small = 2 * E(0.18, 0.28);
    const hs = [small + 36 * E(0.38, 0.49), small + 22 * E(0.5, 0.59), small + 1 * E(0.61, 0.68)];
    tile("cat", 46, 3);
    tile("sit", 61, 3);
    const fly = E(0.72, 0.82);
    if (fly < 1) empty(76, 3, "#e6f3f5", "#4a5a70");
    if (t > 0.82) empty(91, 3 + 4 * (1 - E(0.81, 0.85)), "#e6f3f5", "#4a5a70");
    for (let i = 0; i < 3; i++) {
      bar(cols[i], 19, 57, hs[i]);
      tile(kinds[i], cols[i] + 3, 57 - R(hs[i]) - 13, i === 0 && t > 0.69 ? "gold" : "");
    }
    if (fly > 0) tile("mat", 12 + 64 * fly, 6 - 3 * fly + 15 * Math.sin(Math.PI * fly), "gold");
    return;
  }

  // ==================== SCENE 3 ====================
  if (scene === 3) {
    wallBack();
    // what it practises on goes by, slowly and then fast
    chute();
    const run = 9 * S + 26 * Math.max(0, S - 0.66 * S / Math.max(t, 0.001));
    for (let i = 0; i < 5; i++) book(2, (i * 18 + run) % 90 - 18, i);
    // three steps: with each the wrong word drops and the right one climbs
    const turn = (E(0.47, 0.51) + E(0.53, 0.57) + E(0.59, 0.63)) / 3;
    const LINES = [["cat", "sit", "fish", "mat"], ["cat", "sit", "tree", "sofa"], ["cat", "sit", "moon", "mat"], ["cat", "sit", "bird", "sofa"]];
    // the first line slowly, the others quicker and quicker
    const from = 0.7, each = 0.1, k = t < from ? 0 : 1 + Math.min(2, Math.floor((t - from) / each)), q = k ? (t - from - (k - 1) * each) / each : 0;
    const [one, two, wrong, right] = LINES[k];
    const done = k ? Math.max(0, Math.min(1, (q - 0.3) / 0.3)) : turn;
    for (const [kind, x, h] of [[wrong, 33, 23 - 19 * done], [right, 69, 5 + 20 * done]]) {
      const high = R(h);
      bar(x, 21, 58, high);
      tile(kind, x + 4, 58 - high - 13, kind === (done < 0.55 ? wrong : right) ? "gold" : "");
      // which way it is going
      if (done > 0.02 && done < 0.98) {
        const down = kind === wrong, ax = x + 26, ay = 42;
        px.outlined(() => px.poly(down ? [[ax - 3, ay], [ax + 3, ay], [ax, ay + 5]] : [[ax - 3, ay + 4], [ax + 3, ay + 4], [ax, ay - 1]], down ? "#e0393e" : "#4cc06a"));
      }
    }
    px.rect(16, 58, 91, 3, "#232b45");
    px.rect(16, 58, 91, 1, K);
    // the line it is reading, with the last word to guess
    tile(one, 27, 2);
    tile(two, 42, 2);
    if (t > 0.17) empty(57, 2, "#5d6a90", "#dfe7ff");
    else tile(right, 57, 2);
    if (k) {
      tile(q < 0.4 ? wrong : right, 57, 2, "gold");
      if (q < 0.4) cross(79, 4, 8);
      else tick(78, 3);
      return;
    }
    for (const [kind, a, there, seen, off, gone] of [[wrong, 0.27, 0.32, 0.36, 0.4, 0.44], [right, 0.41, 0.44, 0.63, 8, 9]]) {
      if (t < a || t > gone) continue;
      tile(kind, 57, 2 - 16 * (1 - E(a, there)) - 16 * E(off, gone), "gold");
      if (t < seen || t > off) continue;
      if (kind === right) tick(78, 3);
      else cross(79, 4, 8);
    }
    return;
  }

  // ==================== SCENE 4 ====================
  if (scene === 4) {
    wallBack();
    const up = E(0.56, 0.64), tall = E(0.66, 0.78);
    const h = R(-16 + 21 * up), he = h + R(20 * tall);
    // two shelves of books, going one after another until there are none
    const gone = E(0.4, 0.5);
    if (gone < 1) {
      for (let row = 0; row < 2; row++) {
        for (let i = 0; i < 7; i++) {
          const leave = E(0.08 + 0.018 * (i * 5 % 7) + 0.03 * row, 0.18 + 0.018 * (i * 5 % 7) + 0.03 * row);
          if (leave < 1) book(6 + 14 * i, 20 + 21 * row + 60 * leave, i + row * 2);
        }
      }
      px.rect(0, 57 + R(5 * gone), 107, 4, "#36415f");
      for (let row = 0; row < 2; row++) {
        const y = 36 + 21 * row + R(30 * gone);
        px.outlined(() => px.rect(0, y, 107, 2, "#8a5a3c"));
        px.rect(0, y, 107, 1, "#b9825a");
      }
    }
    const ask = E(0.4, 0.48);
    if (ask > 0) {
      const y = R(2 - 16 * (1 - ask));
      tile("flag", 20, y);
      empty(35, y, "#5d6a90", "#dfe7ff");
    }
    if (up > 0) {
      // clock tower
      let x = 28, y = 43 - h;
      bar(x + 1, 13, 58, h);
      frame(x, y, 15, SKY);
      px.sprite([
        "......m......",
        ".....mmm.....",
        "....mmmmm....",
        "...mmmmmmm...",
        "...ltkkkts...",
        "...lkWkWks...",
        "...lkWkkks...",
        "...lkWWWks...",
        "...ltkkkts...",
        "...lttttts...",
        "...ltststs...",
        "...ltststs...",
        "ggggggggggggg"
      ], x + 1, y + 1, { m: "#4d6b62", l: "#e3c485", t: "#c9a35f", s: "#9c7a40", k: K, W: "#ffffff", g: "#7fb069" });
      // pyramid
      x = 80;
      bar(x + 1, 13, 58, h);
      frame(x, y, 15, SKY);
      px.rect(x + 1, y + 11, 13, 3, "#ecd08a");
      px.poly([[x + 1, y + 12], [x + 7, y + 3], [x + 13, y + 12]], "#d9ae57");
      px.poly([[x + 7, y + 3], [x + 13, y + 12], [x + 10, y + 12]], "#a87c36");
      px.rect(x + 5, y + 7, 3, 1, "#bd9244");
      px.rect(x + 4, y + 10, 4, 1, "#bd9244");
      // Eiffel Tower
      x = 54;
      y = 43 - he;
      bar(x + 1, 13, 58, he);
      if (t > 0.76) {
        px.rect(x - 1, y, 17, 15, GOLD);
        px.rect(x, y - 1, 15, 17, GOLD);
      }
      frame(x, y, 15, SKY);
      px.rect(x + 1, y + 13, 13, 1, "#7fb069");
      const hw = [0, 0, 0, 1, 1, 1, 2, 2, 3, 5, 5, 6];
      const gap = { 7: 0, 8: 1, 10: 3, 11: 4 };
      for (let i = 0; i < hw.length; i++) {
        const yy = y + 1 + i, w = hw[i], deck = i === 6 || i === 9;
        px.rect(x + 7 - w, yy, 2 * w + 1, 1, deck ? "#5f3a26" : "#8a5a3c");
        if (w > 0 && !deck) {
          px.set(x + 7 - w, yy, "#b9825a");
          px.set(x + 7 + w, yy, "#5f3a26");
        }
        if (gap[i] !== undefined) px.rect(x + 7 - gap[i], yy, 2 * gap[i] + 1, 1, SKY);
      }
      // the ledge they stand on
      const ly = 58 + R(3 * (1 - up));
      px.rect(0, ly, 107, 4, "#232b45");
      px.rect(0, ly, 107, 1, K);
      const fly = E(0.78, 0.85);
      if (fly > 0) tile("eiffel", 55 - 20 * fly, 19 - 17 * fly, "gold");
    }
    if (t > 0.78) px.label("Paris", 61, 41);
    return;
  }

  // ==================== SCENE 5 ====================
  if (scene === 5) {
    // Sydney: sky, harbour, and the Opera House as big as it will go
    px.rect(0, 0, 107, 61, BLUE);
    px.rect(49, 30, 58, 15, "#98cdec");
    px.rect(49, 45, 58, 16, SEA);
    for (let i = 0; i < 9; i++) {
      const gx = 50 + (i * 23 + Math.floor(S * 1.5)) % 54;
      px.rect(gx, 51 + (i * 4) % 9, 3 + i % 3, 1, SEAL);
    }
    operaHouse(0, 0);

    // the guessing on the left
    px.rect(0, 0, 48, 61, "#36415f");
    px.rect(0, 0, 48, 16, "#4a5679");
    px.rect(0, 16, 48, 1, K);
    px.rect(48, 0, 1, 61, K);
    tile("roo", 10, 2);
    const fly = E(0.36, 0.46);
    if (fly < 1) empty(25, 2, "#5d6a90", "#dfe7ff");
    // two bars, nearly level: the Opera House wins by a little
    const g = E(0.04, 0.24), hp = R(11 * g), ho = R(14 * g);
    bar(9, 13, 58, hp);
    tile("parl", 9, 45 - hp);
    bar(27, 13, 58, ho);
    tile("opera", 27, 45 - ho, t > 0.31 ? "gold" : "");
    px.rect(0, 58, 48, 3, "#232b45");
    px.rect(0, 58, 48, 1, K);
    if (fly > 0) tile("opera", 27 - 2 * fly, 31 - 29 * fly, "gold");

    // the big red cross, one stroke and then the other
    const c1 = E(0.54, 0.6), c2 = E(0.59, 0.65);
    if (c1 > 0) {
      px.outlined(() => {
        px.line(62, 17, R(62 + 33 * c1), R(17 + 30 * c1), "#e0393e", 4);
        if (c2 > 0) px.line(95, 17, R(95 - 33 * c2), R(17 + 30 * c2), "#e0393e", 4);
      });
    }

    if (t >= 0.67) px.rect(0, 17, 48, 41, "#36415f");
    canberra(E(0.55, 0.67));
    if (t > 0.7) tick(6, 23);
    if (t > 0.38) px.label("Sydney", 78, 8);
    if (t > 0.67) px.label("Canberra", 24, 53);
    return;
  }

  // ==================== SCENE 6 ====================
  px.rect(0, 0, 107, 61, "#cbe2e4");
  px.ellipse(70, 62, 60, 40, "#bcd8db");
  // the stack of books: every one a whole book, paler and paler towards the top
  const cols6 = [["#c8503f", "#3f74c9", "#e0a63a"], ["#d28e86", "#86a5d2", "#dfc284"], ["#dcb9b6", "#aac3dc", "#e2d6b4"]];
  const page = ["#fff6e6", "#f1f1ea", "#f1f1ea"], edge = [K, "#7f8aa0", "#9db3bf"], leaf = ["#e2d2ae", "#e2d2ae", "#cbe2e4"];
  const wob = [0, 2, -1, 1, -1, 2, 0, 2, -1, 1];
  for (let k = 0; k < 10; k++) {
    const lv = k < 4 ? 0 : k < 7 ? 1 : 2;
    const x = 3 + R(k * 1.1 + wob[k] + Math.sin(S * 0.9) * k * 0.12), y = 55 - 6 * k;
    px.outlined(() => px.rect(x, y, 21, 5, cols6[lv][k % 3]), edge[lv]);
    px.rect(x + 3, y + 1, 18, 3, page[lv]);
    px.rect(x + 3, y + 2, 18, 1, leaf[lv]);
  }
  // the friend
  const SK = "#9a6240", SKD = "#7a4a2f", SKL = "#b87d55";
  const HR = "#dcd9de", HRD = "#a9a5b2", SHINE = "#eef2f8";
  const JM = "#2f8f83", JMD = "#216a63", JML = "#4db3a4";
  const oy = R(9 * (1 - E(0.2, 0.42)));
  px.outlined(() => {
    px.ellipse(42, 15, 14, 11, HRD);
    px.ellipse(31, 21, 5, 7, HRD);
    px.ellipse(53, 21, 5, 7, HRD);
    px.ellipse(41, 13, 13, 9, HR);
    px.ellipse(30, 19, 4, 5, HR);
  });
  // body and the arm that reaches out, one piece
  px.outlined(() => px.ellipse(62, 49 + oy, 5, 4, SK));
  px.outlined(() => {
    px.poly([[24, 62], [27, 42], [36, 35], [48, 35], [56, 41], [58, 62]], JM);
    px.ellipse(53, 44, 4, 5, JM);
    px.line(53, 46, 55, 54 + R(oy / 2), JM, 7);
    px.ellipse(55, 54 + R(oy / 2), 4, 4, JM);
    px.line(55, 54 + R(oy / 2), 59, 51 + oy, JM, 6);
  });
  px.line(49, 46, 51, 60, JMD, 1);
  px.line(29, 43, 27, 60, JML, 2);
  px.line(54, 42, 55, 48, JML, 1);
  px.outlined(() => {
    px.rect(38, 29, 8, 7, SKD);
    px.ellipse(42, 36, 5, 2, SKD);
  });
  px.outlined(() => {
    px.ellipse(42, 20, 10, 11, SKD);
    px.ellipse(41, 20, 9, 10.5, SK);
  });
  px.ellipse(36, 15, 2, 2, SKL);
  px.ellipse(42, 10, 10, 4, HR);
  px.ellipse(34, 13, 3, 3, HR);
  px.ellipse(50, 13, 3, 3, HRD);
  px.ellipse(38, 8, 4, 1, SHINE);
  for (const gx of [35, 44]) {
    px.rect(gx, 17, 6, 6, "#4a2f52");
    if (S % 3.8 > 3.6) {
      px.rect(gx + 1, 18, 4, 4, SK);
      px.rect(gx + 1, 20, 4, 1, K);
    } else {
      px.rect(gx + 1, 18, 4, 4, "#ffffff");
      px.rect(gx + 3, 19, 2, 2, K);
    }
  }
  px.rect(41, 19, 3, 1, "#4a2f52");
  px.rect(42, 22, 1, 2, SKD);
  px.rect(41, 24, 3, 1, SKD);
  px.ellipse(36, 25, 1.5, 1, "#b9654c");
  px.ellipse(48, 25, 1.5, 1, "#b9654c");
  px.sprite(["k......k", "kwwwwwwk", ".kwwwwk.", "..kkkk.."], 38, 26, { k: K, w: "#ffffff" });
  // the picture held out: the Opera House of scene 5, its corners showing round the lens
  const tx = 63, ty = 20 + oy;
  frame(tx, ty, 29, BLUE);
  px.rect(tx + 1, ty + 21, 27, 7, SEA);
  shell(67, 33 + oy, 69, 75, 39 + oy, false);
  shell(70, 29 + oy, 73, 82, 39 + oy, false);
  shell(75, 25 + oy, 78, 87, 39 + oy, false);
  px.outlined(() => px.rect(67, 40 + oy, 21, 2, "#d2ab90"));
  px.rect(67, 41 + oy, 21, 1, "#b58a70");
  px.rect(70, 44 + oy, 5, 1, SEAL);
  px.rect(79, 45 + oy, 6, 1, SEAL);
  px.rect(86, 46 + oy, 4, 1, SEAL);
  // thumb over the corner of the picture, joined to the hand
  px.outlined(() => px.line(62, 48 + oy, 66, 45 + oy, SK, 3));
  px.ellipse(61, 49 + oy, 3, 3, SK);
  px.line(62, 47 + oy, 65, 44 + oy, SKL, 1);
  // another hand brings the magnifying glass
  const go = E(0.56, 0.74);
  if (go > 0) {
    const lx = R(77 + 48 * (1 - go)), ly = R(34 + 12 * (1 - go));
    px.outlined(() => px.line(lx + 11, ly + 11, lx + 23, ly + 23, P.b, 5));
    px.line(lx + 12, ly + 10, lx + 21, ly + 19, P.c, 1);
    for (let dy = -16; dy <= 16; dy++) {
      for (let dx = -16; dx <= 16; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > 15.4) continue;
        if (d <= 11.6) {
          if (d > 9.7 && d <= 10.7 && dx > 3 && dy < -5) px.set(lx + dx, ly + dy, "#ffffff");
          continue;
        }
        let c = HRD;
        if (d > 14.5 || d <= 12.5) c = K;
        else if (dx + dy < -8) c = SHINE;
        else if (dx + dy > 9) c = "#7f8aa0";
        px.set(lx + dx, ly + dy, c);
      }
    }
    px.outlined(() => px.line(lx + 27, ly + 26, lx + 38, ly + 34, "#c8503f", 13));
    px.outlined(() => px.ellipse(lx + 21, ly + 21, 6, 5, "#e9b592"));
    px.ellipse(lx + 19, ly + 18, 3, 1, "#f8d3b8");
    px.line(lx + 17, ly + 21, lx + 21, ly + 19, SKL);
    px.line(lx + 18, ly + 24, lx + 22, ly + 22, SKL);
    // the slip is found: the same red cross as in the practising
    if (t > 0.77) cross(72, 29, 10);
  }
}
