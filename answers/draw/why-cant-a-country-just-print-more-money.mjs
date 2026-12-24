// "Why can't a country just print more money?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why can\'t a country just print more money?', title = 'MORE MONEY?';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Printing more money wouldn\'t make a country richer, because money is only a claim on things that already exist.',
  'A country\'s wealth is the food, houses and work people can make. Printing notes alone makes none of those things.',
  'So if everyone has twice the money, they bid more for the same things. Prices simply rise to match it.',
  'It\'s like handing out extra raffle tickets for the same cake. The cake hasn\'t grown, so each ticket buys less.',
  'If people expect prices to keep rising, they spend and charge more quickly. That expectation makes the rise faster still.',
  'A little extra money can help when shops sit idle. But printing without limit soon outruns what people can make.',
  'That\'s why countries guard printing carefully. Money works because people trust it will still buy roughly the same tomorrow.'
];
export const seconds = [5.9, 7, 5.6, 6.5, 7.3, 6.2, 6.3];

export function draw(scene, t, px) {
  const K = "#1a1a24";
  const G0 = "#e6f6da", G1 = "#a9dda0", G2 = "#68b96f", G3 = "#2f7a48";
  const B0 = "#fbe0a4", B1 = "#f0b45c", B2 = "#d98b3a", B3 = "#a9602a";
  const W1 = "#cf9459", W2 = "#a96d3e", W3 = "#865030";
  const S1 = "#a9b7c6", S2 = "#7c8ca0", S3 = "#58677c";
  const WH = "#fbf7ec", WD = "#d9d3c6";
  const BR = "#b5573f", BL = "#d0765a", BD = "#8c3f30", RED = "#c9574a", SHOE = "#4a342c";
  const R = px.rect, E = px.ellipse, L = px.line, O = px.outlined;
  const rd = Math.round, fl = Math.floor;
  const clamp = v => Math.max(0, Math.min(1, v));
  const lerp = (a, b, f) => a + (b - a) * f;
  const sec = px.seconds;

  // ---------- things ----------
  // banknote with a little portrait in the middle
  const note = (x, y, s = 0) => {
    x = rd(x); y = rd(y);
    O(() => {
      for (let i = 0; i < 13; i++) {
        const o = rd(s * (i - 6) / 5);
        R(x + i, y + o, 1, 7, G2);
        R(x + i, y + o, 1, 1, G1);
        R(x + i, y + o + 6, 1, 1, G3);
      }
      E(x + 6, y + 3, 2, 2, G0);
      R(x + 5, y + 2, 3, 2, G3);
      R(x + 6, y + 4, 1, 1, G3);
      R(x + 4, y + 5, 5, 1, G3);
      R(x + 1, y + 3 + rd(-s), 1, 1, G0);
      R(x + 11, y + 3 + rd(s), 1, 1, G0);
    });
  };

  const miniNote = (x, y) => {
    O(() => {
      R(x, y, 9, 5, G2);
      R(x, y, 9, 1, G1);
      R(x, y + 4, 9, 1, G3);
      R(x + 3, y + 1, 3, 3, G0);
      R(x + 4, y + 2, 1, 1, G3);
      R(x + 3, y + 3, 3, 1, G3);
    });
  };

  const loaf = (x, b) => {
    x = rd(x); b = rd(b);
    const c = x + 9;
    O(() => {
      E(c, b - 6, 9, 5, B3);
      R(c - 7, b - 3, 15, 2, B3);
      E(c - 1, b - 7, 8, 4, B2);
      E(c - 2, b - 8, 6, 2, B1);
      for (let i = 0; i < 3; i++) {
        L(c - 5 + i * 5, b - 5, c - 3 + i * 5, b - 9, B3);
        L(c - 6 + i * 5, b - 5, c - 4 + i * 5, b - 9, B0);
      }
    });
  };

  const loafS = (x, b) => {
    x = rd(x); b = rd(b);
    O(() => {
      E(x + 6, b - 4, 6, 3, B3);
      E(x + 6, b - 5, 5, 2, B2);
      E(x + 5, b - 5, 4, 1, B1);
      for (let i = 0; i < 3; i++) L(x + 2 + i * 3, b - 4, x + 3 + i * 3, b - 6, B0);
    });
  };

  // printing press seen from the front: blank paper climbs from the roll at the
  // bottom, passes behind the green ink roller, and comes out on top as a note.
  // n counts notes printed; its fraction is how far the next one is out.
  const press = (x, b, n) => {
    const f = n - fl(n + 1e-6), p = f > 0.02 ? f : 1;
    const move = rd(p * 8);
    note(x + 3, b - 31 + 8 - move);
    // steel frame
    O(() => {
      R(x, b - 26, 2, 26, S2);
      R(x, b - 26, 1, 26, S1);
      R(x + 17, b - 26, 2, 26, S2);
      R(x + 18, b - 26, 1, 26, S3);
      R(x + 2, b - 2, 15, 1, S3);
      R(x - 1, b - 2, 4, 2, S3);
      R(x + 16, b - 2, 4, 2, S3);
    });
    // blank sheet
    O(() => { R(x + 3, b - 15, 13, 4, WH); });
    R(x + 3, b - 12 - move % 4, 13, 1, WD);
    // roll of blank paper
    O(() => {
      R(x + 3, b - 10, 13, 7, WH);
      R(x + 3, b - 5, 13, 2, WD);
      R(x + 3, b - 8, 13, 1, "#ffffff");
    });
    // inked roller with its engraving going round
    O(() => {
      R(x + 3, b - 23, 13, 7, G2);
      R(x + 3, b - 22, 13, 1, G1);
      R(x + 3, b - 17, 13, 1, G3);
    });
    for (let j = 0; j < 2; j++) {
      const yy = 6 - (move + j * 4) % 7;
      R(x + 6, b - 23 + yy, 7, 1, G3);
      R(x + 4, b - 23 + yy, 1, 1, G3);
      R(x + 14, b - 23 + yy, 1, 1, G3);
    }
    // axle ends
    R(x, b - 20, 2, 2, S3);
    R(x, b - 7, 2, 2, S3);
    R(x + 17, b - 7, 1, 2, S3);
    // crank on the side
    const cy = b - 20, hy = cy + rd(4 * Math.cos(p * Math.PI * 2));
    O(() => {
      R(x + 18, cy, 2, 2, S1);
      R(x + 20, Math.min(cy, hy), 1, Math.abs(hy - cy) + 1, S1);
      R(x + 20, hy - 1, 2, 3, W1);
    });
  };

  const fly = (sx, sy, dx, dy, f, s = 0, arc = 4) => {
    note(lerp(sx, dx, f), lerp(sy, dy, f * f) - Math.sin(Math.PI * f) * arc,
      2 * Math.sin(f * 6) * (1 - f) + s * f);
  };

  // span: how many notes are in the air at once. part 1 = only flying, 2 = only landed
  const heap = (list, n, hx, sx, sy, span = 1, part = 0) => {
    list.forEach((q, i) => {
      const f = clamp((n - i) / span);
      if (f > 0.999) { if (part !== 1) note(hx + q[0], q[1], q[2]); }
      else if (f > 0.02 && part !== 2) fly(sx, sy, hx + q[0], q[1], f, q[2], span > 1 ? 7 : 4);
    });
  };

  // ---------- people ----------
  const person = (x, b, o) => {
    x = rd(x);
    const d = o.d || 1, st = o.step || 0;
    const X = (dx, w = 1) => d > 0 ? x + dx : x - dx - w + 1;
    const arm = (sx, h, c) => {
      const ex = rd((sx + h[0]) / 2 - d), ey = rd((b - 21 + h[1]) / 2 + 2);
      L(sx, b - 21, ex, ey, c, 3);
      L(ex, ey, rd(h[0]), rd(h[1]), c, 3);
      E(rd(h[0]), rd(h[1]), 1, 1, o.skin);
    };
    if (o.back) O(() => arm(x - d * 3, o.back, o.topD));
    O(() => {
      for (let i = 0; i < 9; i++) {
        const q = rd(st * i / 8);
        R(x - 4 - q, b - 11 + i, 4, 1, o.leg);
        R(x + 1 + q, b - 11 + i, 4, 1, o.legD);
      }
      R(d > 0 ? x - 4 - st : x - 5 - st, b - 2, 5, 2, SHOE);
      R(d > 0 ? x + 1 + st : x + st, b - 2, 5, 2, SHOE);
      R(x - 4, b - 24, 9, 1, o.top);
      R(x - 5, b - 23, 11, 13, o.top);
      R(x + 4, b - 23, 2, 13, o.topD);
      R(x - 5, b - 11, 11, 1, o.topD);
      if (o.apron) {
        R(X(-2, 7), b - 20, 7, 13, WH);
        R(X(-2, 7), b - 8, 7, 1, WD);
        R(X(-2, 1), b - 23, 1, 3, WH);
        R(X(4, 1), b - 23, 1, 3, WH);
      }
      R(x - 1, b - 25, 3, 2, o.skinD);
      if (o.long) R(X(-6, 5), b - 33, 5, 11, o.hair);
      if (o.bun) E(x - d * 5, b - 34, 2, 2, o.hair);
      E(x, b - 30, 5, 5, o.skin);
      R(X(6), b - 30, 1, 2, o.skin);
      E(x - d, b - 33, 5, 2, o.hair);
      R(X(-5, 2), b - 33, 2, 5, o.hair);
      R(X(-3), b - 30, 1, 2, o.skinD);
      if (o.beard) { E(x + d, b - 27, 4, 2, o.hair); R(X(1, 4), b - 29, 4, 1, o.skin); }
      if (o.hat) {
        E(x, b - 35, 5, 2, WH);
        R(x - 4, b - 34, 9, 2, WD);
      }
      R(X(0), b - 31, 1, 2, K);
      R(X(3), b - 31, 1, 2, K);
      R(X(2, 2), b - 27, 2, 1, BD);
      if (!o.flat) R(X(4), b - 28, 1, 1, BD);
    });
    if (o.hand) O(() => arm(x + d, o.hand, o.top));
  };

  const thumb = (x, y, who) => { O(() => { R(rd(x), rd(y), 3, 2, who.skin); }); };

  const AMA = { skin: "#8a5636", skinD: "#6c4028", hair: "#2a1d22", top: "#e0a02e", topD: "#b87a20", leg: "#45598c", legD: "#364672", bun: 1 };
  const TOM = { skin: "#f0c09a", skinD: "#d09a74", hair: "#c9ccd2", top: "#5b7fc4", topD: "#43609c", leg: "#7a5c48", legD: "#5f4636", beard: 1 };
  const BAK = { skin: "#d79a68", skinD: "#b37848", hair: SHOE, top: RED, topD: BD, leg: S3, legD: "#3c4756", apron: 1, hat: 1 };
  const LIN = { skin: "#f2cda4", skinD: "#d3a67c", hair: SHOE, top: "#cf7480", topD: "#b05566", leg: S3, legD: "#3c4756", long: 1 };
  const mix = (a, b) => Object.assign({}, a, b);

  // ---------- places ----------
  const room = b => {
    R(0, 0, 107, 61, "#dce8ef");
    R(0, 42, 107, b - 42, "#cddde8");
    // pale shop awning along the top
    for (let i = 0; i < 12; i++) {
      const c = i % 2 ? "#e9f1f5" : "#c6d8e4", x = i * 9;
      R(x, 0, 9, 6, c);
      R(x + 1, 6, 7, 1, c);
      R(x + 2, 7, 5, 1, c);
    }
    R(0, b, 107, 61 - b, "#c7a880");
    R(0, b, 107, 1, "#ad8c66");
  };

  // stall: table, loaf, and its price in real notes on the board above
  const stall = (cx, b, hw, bw, n) => {
    const wide = bw > 30;
    const rows = 1 + clamp((n - 2) * 2);
    const H = rd(3 + 8 * rows), lx = cx - (bw - 1) / 2, top = b - 26 - H;
    O(() => {
      R(lx + 1, b - 27, 2, 15, W3);
      R(lx + bw - 3, b - 27, 2, 15, W3);
    });
    O(() => {
      R(lx, top, bw, H, W2);
      R(lx, top, bw, 1, W1);
      R(lx + 1, top + 1, bw - 2, H - 2, "#3d4d5c");
    });
    const k = fl(n + 1e-6), f = n - k;
    const at = i => {
      let x = wide ? (i % 2 ? cx + 2 : cx - 14) : cx - 6;
      if (wide && i === 0) x = lerp(cx - 6, cx - 14, clamp((n - 1) * 2));
      note(x, b - 35 - 8 * fl(i / 2));
    };
    for (let i = 0; i < k; i++) at(i);
    if (f > 0.5) at(k);
    O(() => {
      R(cx - hw + 2, b - 11, hw * 2 - 3, 11, W2);
      R(cx + hw - 4, b - 11, 3, 11, W3);
      R(cx - hw + 2, b - 10, hw * 2 - 3, 1, W3);
      R(cx - hw + 2, b - 5, hw * 2 - 3, 1, W3);
      R(cx - hw, b - 13, hw * 2 + 1, 3, W1);
      R(cx - hw, b - 11, hw * 2 + 1, 1, W2);
    });
    loaf(cx - 9, b - 13);
  };

  const street = () => {
    R(0, 0, 107, 61, "#cfe6f1");
    R(0, 38, 107, 16, "#bfdae8");
    R(0, 54, 107, 7, "#c9b48e");
    R(0, 54, 107, 1, "#a8926c");
  };

  // bakery cut open, with an open doorway on the right.
  // roof 0..1 tiles laid; box: 0 none, 1 empty money box, 2 a note in it
  const SHELF = [[43, 52], [43, 42], [43, 32]];
  const building = (roof, lit, box) => {
    const wall = lit ? "#f7e2b6" : "#c3c1bd", low = lit ? "#ecd09a" : "#b3b1ae";
    O(() => {
      R(3, 15, 57, 39, BR);
      R(3, 15, 1, 39, BL);
      R(6, 15, 51, 39, wall);
      R(57, 30, 3, 24, wall);
      R(6, 42, 54, 12, low);
      for (let y = 19; y < 54; y += 4) {
        R(3, y, 3, 1, BD);
        if (y < 29) R(57, y, 3, 1, BD);
      }
    });
    R(56, 29, 5, 1, K);
    R(60, 30, 1, 8, "#cfe6f1");
    R(60, 38, 1, 16, "#bfdae8");
    // roof timbers, then tiles laid from left to right
    O(() => {
      for (let y = 3; y < 15; y++) {
        const g = (y - 3) / 11, a = rd(14 - 13 * g), b = rd(48 + 13 * g);
        R(a, y, 3, 1, W2);
        R(b - 2, y, 3, 1, W2);
      }
      R(14, 3, 35, 2, W1);
      for (let x = 20; x < 46; x += 8) R(x, 4, 2, 10, W2);
      R(1, 13, 61, 2, W1);
      if (roof > 0) {
        const lim = fl(1 + 61 * roof);
        for (let y = 3; y < 15; y++) {
          const g = (y - 3) / 11, a = rd(14 - 13 * g), b = Math.min(rd(48 + 13 * g), lim);
          if (b < a) continue;
          const r = fl((y - 3) / 4), m = (y - 3) % 4;
          R(a, y, b - a + 1, 1, m === 3 ? "#7d3a4c" : m === 0 ? "#cf7480" : "#b05566");
          if (m !== 3) for (let x = a; x <= b; x++) if ((x + r * 3) % 6 === 0) R(x, y, 1, 1, "#7d3a4c");
        }
      }
    });
    // brick oven
    O(() => {
      E(16, 36, 9, 7, BR);
      R(7, 36, 19, 18, BR);
      R(23, 36, 3, 18, BD);
      E(14, 31, 4, 1, BL);
      for (let y = 49; y < 54; y += 3) R(7, y, 19, 1, BD);
      R(12, 50, 1, 2, BD); R(19, 50, 1, 2, BD);
    });
    const hole = lit ? "#5a2320" : "#33292e";
    O(() => { E(15, 41, 7, 6, hole); R(8, 41, 15, 6, hole); });
    if (lit) {
      for (let i = 0; i < 3; i++) {
        const h = 7 + rd(Math.sin(sec * 3 + i * 2)), x = 9 + i * 4;
        px.poly([[x, 45], [x + 2, 45 - h], [x + 4, 45]], "#ee7a2c");
        R(x + 2, 41, 1, 4, "#ffd45c");
      }
    }
    // money box on its own little shelf above the oven
    if (box) {
      if (box > 1) note(9, 17);
      O(() => {
        R(8, 23, 15, 3, W2);
        R(8, 23, 15, 1, W1);
        R(7, 26, 17, 1, W1);
      });
    }
    // bread shelves
    SHELF.forEach(s => O(() => { R(42, s[1], 15, 1, W1); }));
  };

  // baker at the oven, a loaf on his long wooden peel
  const peel = p => {
    loafS(9 + p, 46);
    O(() => { R(9 + p, 46, 13, 1, W1); L(21 + p, 46, 34 + p, 41, W1); });
    person(34, 54, mix(BAK, { d: -1, hand: [27 + p, 43], back: [32 + p, 41] }));
  };

  const bakerArm = (sx, hx, hy) => {
    O(() => {
      L(sx, 33, sx + 2, 38, BAK.top, 3);
      L(sx + 2, 38, hx, hy, BAK.top, 3);
      E(hx, hy, 1, 1, BAK.skin);
    });
  };

  // c = loaves baked and shelved so far, 0..3
  const bake = c => {
    const n = Math.min(3, fl(c + 1e-6)), f = c >= 3 ? 0 : c - n;
    for (let i = 0; i < n; i++) loafS(SHELF[i][0], SHELF[i][1]);
    if (f < 0.5) {
      peel(c >= 3 ? rd(1 + Math.sin(sec * 2)) : Math.max(0, rd(Math.sin(f * Math.PI * 2) * 3)));
    } else {
      const g = (f - 0.5) * 2, by = rd(lerp(43, SHELF[n][1], g));
      const lx = rd(lerp(31, 43, g));
      person(33, 54, mix(BAK, { d: 1, back: [Math.min(42, lx + 2), Math.min(46, by - 1)] }));
      loafS(lx, by);
      bakerArm(34, Math.min(43, lx + 2), Math.min(47, by - 1));
    }
  };

  // ================= SCENES =================
  if (scene === 0) {
    R(0, 0, 107, 61, "#dce8ef");
    R(0, 42, 107, 12, "#cddde8");
    R(0, 54, 107, 7, W1);
    R(0, 54, 107, 1, "#e6b47a");
    R(0, 59, 107, 2, W2);
    loaf(13, 45);
    loaf(3, 54);
    loaf(23, 54);
    const list = [[0, 47, 0], [20, 47, 0], [10, 47, 0],
      [3, 42, 1], [18, 42, -1], [10, 42, 0],
      [5, 37, -1], [16, 37, 1], [8, 32, 1], [14, 32, -1], [10, 27, 0], [12, 23, 1]];
    const n = 3 + 9 * clamp(t / 0.8);
    press(84, 54, n);
    heap(list, n, 46, 87, 23);
  }

  if (scene === 1) {
    street();
    building(px.ease(0.05, 0.42), true, 0);
    bake(3 * clamp(t / 0.5));
    const list = [[0, 47, 0], [4, 47, 0], [2, 43, 1], [4, 39, -1], [0, 39, 1], [3, 35, 0], [1, 31, 1], [2, 27, 0]];
    const n = 8 * clamp((t - 0.55) / 0.28);
    press(84, 54, n);
    heap(list, n, 64, 87, 23);
  }

  if (scene === 2) {
    const b = 56;
    room(b);
    stall(53, b, 16, 33, 1 + px.ease(0.58, 0.8));
    const push = rd(px.ease(0.4, 0.54));
    const bob = t < 0.85 ? rd(0.6 * Math.sin(sec * 3)) : 0;
    const drop = px.ease(0.12, 0.34);
    person(11, b, mix(AMA, { d: 1, hand: [25 + push, 39 + bob], back: [5, 44] }));
    person(95, b, mix(TOM, { d: -1, hand: [81 - push, 39 - bob], back: [101, 44] }));
    // the second note tucks in behind the first, both in one hand
    if (drop > 0) {
      note(21 + push, lerp(-9, 27, drop) + bob);
      note(73 - push, lerp(-9, 27, drop) - bob);
    }
    note(20 + push, 33 + bob);
    note(74 - push, 33 - bob);
    thumb(24 + push, 38 + bob, AMA);
    thumb(80 - push, 38 - bob, TOM);
  }

  if (scene === 3) {
    R(0, 0, 107, 61, "#bcd5d6");
    for (let y = 0; y < 61; y += 12) R(0, y, 107, 1, "#afcacc");
    O(() => { E(53, 35, 34, 14, "#f4f1ea"); });
    E(53, 36, 30, 11, "#dfdad0");
    const cx = 53, cy = 26, rx = 27, ry = 12;
    const cut = [0, 1, 2, 3].map(q => px.ease(0.5 + q * 0.07, 0.58 + q * 0.07));
    // the whole cake, never changing size
    O(() => {
      for (let x = -rx; x <= rx; x++) {
        const hy = rd(ry * Math.sqrt(1 - (x / 27.5) * (x / 27.5)));
        const dark = x > 15, drip = 1 + rd(1 + Math.sin(x * 0.9));
        for (let z = 1; z <= 7; z++) {
          const c = z <= drip ? (dark ? "#e2a3af" : "#f0bcc6")
            : z === 5 ? "#c8364a"
            : z === 4 ? "#fff3dc"
            : dark ? "#d99a4e" : "#ebb566";
          px.set(cx + x, cy + hy + z, c);
        }
        for (let y = -hy; y <= hy; y++) {
          const a = (Math.atan2(y / ry, x / rx) * 180 / Math.PI + 360) % 360;
          const q = Math.min(3, fl(a / 90)), k = fl(a / 45);
          const odd = cut[q] >= 1 ? k % 2 : q % 2;
          px.set(cx + x, cy + y, odd ? "#f8d3d9" : "#fdeaea");
        }
      }
    });
    // first two cuts: four pieces
    R(cx - rx, cy, rx * 2 + 1, 1, K);
    R(cx, cy - ry, 1, ry * 2 + 8, K);
    // four more cuts, each running from the rim to the very middle
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach((s, q) => {
      const f = cut[q];
      if (f <= 0) return;
      const ex = cx + s[0] * 19, ey = cy + s[1] * 8;
      L(ex, ey, rd(lerp(ex, cx, f)), rd(lerp(ey, cy, f)), K);
      if (s[1] > 0) R(ex, ey, 1, 9, K);
      else R(ex, ey - 1, 1, 1, K);
    });
    // eight strawberries: two on each quarter, one on each eighth
    [[-8, 18], [8, 18], [-20, 23], [20, 23], [-20, 30], [20, 30], [-8, 34], [8, 34]].forEach(p => {
      const x = cx + p[0], y = p[1];
      O(() => {
        R(x - 1, y - 1, 3, 2, "#d8323f");
        R(x, y + 1, 1, 1, "#d8323f");
        R(x - 1, y - 1, 1, 1, "#ff8d86");
        R(x - 1, y - 2, 3, 1, "#4c9a4a");
      });
    });
    // a ticket for a slice of this cake: the slice is printed on it
    const ticket = (x, y) => {
      x = rd(x) - 6; y = rd(y) - 3;
      O(() => {
        R(x, y, 13, 7, "#f4b93c");
        R(x, y, 13, 1, "#ffe08a");
        R(x, y + 6, 13, 1, "#c98a22");
        R(x + 4, y + 1, 8, 5, "#fff3dc");
      });
      px.sprite([
        ".....pp",
        "...pppp",
        "ppppppp",
        "rrrrrrr",
        "yyyyyyy"
      ], x + 4, y + 1, { p: "#e2a3af", r: "#c8364a", y: "#d99a4e" });
      R(x, y + 3, 1, 1, K);
      R(x + 12, y + 3, 1, 1, K);
      for (let i = 1; i < 6; i += 2) R(x + 2, y + i, 1, 1, "#c98a22");
    };
    // each first ticket has an extra one slide out from under it
    const from = [[22, 8], [84, 8], [22, 53], [84, 53]];
    const to = [[43, 6], [63, 6], [43, 55], [63, 55]];
    const side = [[9, 17], [97, 17], [9, 39], [97, 39]];
    for (let q = 0; q < 4; q++) {
      const go = px.ease(0.14 + q * 0.05, 0.31 + q * 0.05);
      if (go > 0) ticket(lerp(from[q][0], side[q][0], go), lerp(from[q][1], side[q][1], go));
      ticket(lerp(from[q][0], to[q][0], go), lerp(from[q][1], to[q][1], go));
    }
  }

  if (scene === 4) {
    const b = 56;
    room(b);
    const n = 2 + px.ease(0.38, 0.52) + px.ease(0.64, 0.72);
    stall(64, b, 16, 33, n);
    // the price she expects, in a thought: the same loaf, more notes
    const th = px.ease(0.02, 0.12);
    if (th > 0.6) {
      O(() => {
        R(6, 3, 36, 15, WH);
        R(4, 5, 40, 11, WH);
        R(3, 7, 42, 7, WH);
      });
      loafS(6, 14);
      const m = 2 + (t > 0.2 ? 1 : 0) + (t > 0.3 ? 1 : 0);
      for (let i = 0; i < m; i++) miniNote(22 + 10 * (i % 2), 11 - 6 * fl(i / 2));
    }
    if (th > 0.2) O(() => { R(22, 19, 2, 2, WH); });
    // she holds out more and more notes
    const push = t < 0.85 ? rd(0.5 + 0.5 * Math.sin(sec * (2 + 3 * t))) : 1;
    person(15, b, mix(AMA, { d: 1, hand: [30 + push, 39], back: [9, 44] }));
    const m3 = px.ease(0.34, 0.46), m4 = px.ease(0.52, 0.62);
    if (m4 > 0) note(27 + push, lerp(25, 21, m4));
    if (m3 > 0) note(26 + push, lerp(29, 25, m3));
    note(27 + push, 29);
    note(26 + push, 33);
    thumb(30 + push, 38, AMA);
    // the baker pushes the price board up
    const hy = rd(lerp(29, 22, clamp((n - 2) / 2)));
    person(97, b, mix(BAK, { d: -1, hand: [83, hy], back: [102, 44] }));
  }

  if (scene === 5) {
    street();
    const lit = t >= 0.22;
    building(1, lit, lit ? 2 : 1);
    // the flood, from the middle of the line
    const list = [[63, 47, 0], [78, 47, 0], [93, 47, 0], [70, 47, 0], [86, 47, 0],
      [62, 43, 1], [92, 43, -1], [77, 43, 0], [69, 43, -1], [85, 43, 1],
      [93, 39, 0], [80, 39, 1], [87, 38, -1], [91, 34, 1]];
    const n = (list.length + 2) * clamp((t - 0.5) / 0.33);
    press(84, 54, t > 0.5 && t < 0.83 ? sec * 2.5 : 0);
    heap(list, n, 0, 87, 23, 3, 1);

    const step = rd(3 * Math.abs(Math.sin(sec * 6)));
    const waits = () => person(72, 54, mix(LIN, { d: -1, hand: [65, 43], back: [78, 44] }));
    const hasLoaf = () => {
      person(72, 54, mix(LIN, { d: -1, hand: [63, 41], back: [78, 43] }));
      loafS(59, 40);
      thumb(63, 39, LIN);
    };

    if (t < 0.1) {
      // she holds her note out through the doorway, he comes to take it
      const g = px.ease(0.02, 0.09), nx = rd(lerp(52, 46, g)), bx = rd(lerp(33, 37, g));
      const took = g > 0.6;
      person(bx, 54, mix(BAK, { d: 1, flat: took ? 0 : 1, hand: took ? [nx + 1, 39] : [bx + 4, 43], back: [bx - 6, 43] }));
      person(72 - 3 * g, 54, mix(LIN, { d: -1, hand: [nx + 10, 39], back: [78 - 3 * g, 44] }));
      note(nx, 33);
      thumb(nx + 9, 38, LIN);
      if (took) thumb(nx, 38, BAK);
    } else if (t < 0.14) {
      const g = clamp((t - 0.1) / 0.04), bx = rd(lerp(37, 33, g)), nx = bx + 9;
      person(bx, 54, mix(BAK, { d: 1, hand: [nx + 1, 39], back: [bx - 6, 43] }));
      waits();
      note(nx, 33);
      thumb(nx, 38, BAK);
    } else if (t < 0.22) {
      // into the money box
      const g = px.ease(0.14, 0.21), nx = rd(lerp(15, 9, g)), ny = rd(lerp(27, 17, g));
      person(33, 54, mix(BAK, { d: -1, hand: [nx + 13, ny + 5], back: [39, 43] }));
      note(nx, ny);
      thumb(nx + 11, ny + 4, BAK);
      waits();
    } else if (t < 0.44) {
      // the oven is lit: the first loaf is hers
      const u = (t - 0.22) / 0.22;
      if (u < 0.3) {
        peel(rd(u / 0.3 * 4));
        waits();
      } else if (u < 0.7) {
        const w = clamp((u - 0.3) / 0.3), pass = clamp((u - 0.6) / 0.1);
        const bx = rd(lerp(33, 47, w));
        person(bx, 54, mix(BAK, { d: 1, step: w < 1 ? step : 0, back: [bx + 7, 41] }));
        if (w > 0.8) person(72, 54, mix(LIN, { d: -1, hand: [63, 41], back: [78, 44] }));
        else waits();
        loafS(bx + 5 + 7 * pass, 40);
        bakerArm(bx + 1, bx + 8, 41);
      } else {
        const w = (u - 0.7) / 0.3, bx = rd(lerp(47, 34, w));
        person(bx, 54, mix(BAK, { d: -1, step, hand: [bx - 5, 43], back: [bx + 6, 43] }));
        hasLoaf();
      }
    } else {
      // he bakes at a baker's pace while the notes race ahead
      bake(3 * clamp((t - 0.44) / 0.41));
      hasLoaf();
    }
    heap(list, n, 0, 87, 23, 3, 2);
  }

  if (scene === 6) {
    // today | the night between | tomorrow
    const b = 56, N = "#48548e";
    R(0, 0, 107, 61, N);
    R(0, 0, 33, 61, "#c6e4f1");
    R(33, 0, 3, 61, "#9db6da");
    R(36, 0, 3, 61, "#7083b6");
    R(68, 0, 3, 61, "#8a7bab");
    R(71, 0, 3, 61, "#e0a89c");
    R(74, 0, 33, 61, "#fbe3bd");
    R(0, b, 107, 5, "#6d6a86");
    R(0, b, 36, 5, "#c7a880");
    R(71, b, 36, 5, "#c7a880");
    [[41, 5], [49, 3], [57, 17], [66, 4], [42, 17], [65, 24], [64, 16]].forEach((p, i) => {
      R(p[0], p[1], 1, 1, Math.sin(sec * 1.5 + i * 2) > -0.4 ? "#fdf3c8" : "#a9b0d4");
    });
    // the moon crosses the night as she walks
    const go = px.ease(0.18, 0.8);
    const mx = rd(lerp(46, 61, go)), my = rd(11 - 2 * Math.sin(Math.PI * go));
    O(() => {
      for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
        if (x * x + y * y <= 27 && (x - 3) * (x - 3) + (y + 2) * (y + 2) > 18) px.set(mx + x, my + y, "#f6ecc0");
      }
    });
    const sun = cx => {
      const r2 = 7 + (Math.sin(sec * 1.5) > 0 ? 0.6 : 0);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        L(rd(cx + 6 * Math.cos(a)), rd(9 + 6 * Math.sin(a)), rd(cx + r2 * Math.cos(a)), rd(9 + r2 * Math.sin(a)), "#eb9d35");
      }
      O(() => { E(cx, 9, 4, 4, "#f8c83e"); E(cx - 1, 8, 2, 2, "#ffe382"); });
    };
    sun(17);
    sun(89);
    stall(17, b, 15, 29, 1);
    stall(89, b, 15, 29, 1);
    const x = rd(lerp(42, 52, go));
    const moving = go > 0.01 && go < 0.99;
    const st = moving ? rd(3 * Math.abs(Math.sin(sec * 3))) : 0;
    const br = moving ? 0 : rd(0.5 + 0.5 * Math.sin(sec * 1.6));
    person(x, b, mix(LIN, { d: 1, step: st, hand: [x + 9, 39 + br], back: [x - 5, 44] }));
    note(x + 6, 33 + br);
    thumb(x + 9, 38 + br, LIN);
  }
}
