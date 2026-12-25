// "How do supermarkets get you to buy more?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How do supermarkets get you to buy more?', title = 'SUPERMARKETS';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'They lead you past treats on your way to the basics, so you grab more than you meant to buy.',
  'At the door, bright fruit, warm bread and flowers catch your eye. They put you in a buying mood.',
  'Milk often sits at the far end, so you walk past everything else to reach it. That is partly because the cold store is at the back.',
  'The shelves you look at straight on hold the pricier brands. Sweets and toys sit low, where children spot them first.',
  'Big trolleys make your shopping look small, so you keep adding things. It is like taking a big bag out for one loaf.',
  'Buy one, get one free and other deals make another pack seem sensible. Soon your cupboard holds things nobody asked for.',
  'So take a list, use a small basket, and stay out of the treat aisles. You will buy supper, not the whole shop.'
];
export const seconds = [4.6, 5.8, 5.8, 6.4, 6.1, 7.4, 5.8];

export function draw(scene, t, px) {
  const O = "#1a1a24", W = "#f6f4ec", W2 = "#cfd6e0", G1 = "#9aa5b5", G2 = "#5f6b7d";
  const RED = "#d8403a", REDD = "#9c2a34", REDL = "#f27a62", ORG = "#f0923a", ORGD = "#c4642a", ORGL = "#ffbe66";
  const YEL = "#f7cf4a", YELD = "#d19a2c", GRN = "#4fa84e", GRND = "#2f7442", GRNL = "#8ed06a";
  const BLU = "#3f7fd0", BLUD = "#2a5596", BLUL = "#8cc4ee", PUR = "#7b4bb0", PURD = "#523080";
  const PNK = "#f08bb4", PNKD = "#c45a8c", BRN = "#8a5230", BRND = "#5c3422", TAN = "#d99a4e", CRM = "#f6dca6";
  const S1 = "#f0b890", S1D = "#d08c68", S2 = "#9a603c", S2D = "#74442c";
  const B1 = "#e9dfc8", B2 = "#d8cbb0", B3 = "#bfb092", T1 = "#3c6470", T2 = "#2e4f5c", T3 = "#24404c";
  const r = Math.round, L = (a, b, k) => a + (b - a) * k, E = (a, b) => px.ease(a, b);
  const mix = (p, q, k) => [L(p[0], q[0], k), L(p[1], q[1], k)];
  const sec = px.seconds || 0;

  // ---------- goods: x is the middle, y is the base ----------
  function milk(x, y) {
    x = r(x); y = r(y);
    px.outlined(() => {
      px.rect(x - 4, y - 9, 9, 9, W);
      px.rect(x - 3, y - 11, 7, 2, W);
      px.rect(x - 2, y - 14, 4, 3, GRN);
    });
    px.rect(x + 3, y - 9, 2, 9, W2);
    px.rect(x + 1, y - 10, 2, 3, G1);
    px.rect(x - 4, y - 5, 9, 3, GRN);
    px.rect(x + 3, y - 5, 2, 3, GRND);
    px.rect(x - 2, y - 14, 1, 2, GRNL);
  }
  // the same bottle, close up
  function milkBig(x, y) {
    x = r(x); y = r(y);
    px.outlined(() => {
      px.rect(x - 6, y - 15, 13, 15, W);
      px.rect(x - 5, y - 18, 11, 3, W);
      px.rect(x - 4, y - 20, 9, 2, W);
      px.rect(x - 3, y - 21, 6, 1, W);
      px.rect(x - 3, y - 25, 6, 4, GRN);
    });
    px.rect(x + 5, y - 15, 2, 15, W2);
    px.rect(x + 1, y - 21, 2, 1, W2);
    px.rect(x - 6, y - 1, 13, 1, W2);
    px.rect(x + 2, y - 17, 2, 6, G2);
    px.rect(x + 1, y - 17, 1, 6, W2);
    px.rect(x - 6, y - 9, 13, 6, GRN);
    px.rect(x + 5, y - 9, 2, 6, GRND);
    px.rect(x - 1, y - 8, 1, 1, W);
    px.rect(x - 2, y - 7, 3, 3, W);
    px.rect(x - 3, y - 25, 1, 3, GRNL);
    px.rect(x + 2, y - 25, 1, 4, GRND);
  }
  function loaf(x, y) {
    x = r(x); y = r(y);
    px.outlined(() => {
      px.rect(x - 6, y - 6, 13, 6, TAN);
      px.rect(x - 7, y - 8, 15, 4, TAN);
      px.rect(x - 6, y - 9, 13, 1, TAN);
    });
    px.rect(x + 1, y - 3, 6, 3, BRN);
    px.rect(x + 2, y - 8, 1, 3, ORGD);
    px.rect(x + 5, y - 8, 1, 3, ORGD);
    px.rect(x - 7, y - 8, 8, 4, BRN);
    px.rect(x - 6, y - 9, 6, 9, BRN);
    px.rect(x - 6, y - 7, 6, 3, CRM);
    px.rect(x - 5, y - 8, 4, 7, CRM);
  }
  function fruit(x, y, rad, c, cl, cd, stem) {
    x = r(x); y = r(y);
    px.outlined(() => {
      px.ellipse(x, y, rad, rad, cd);
      if (stem) px.rect(x, y - rad - 2, 1, 2, BRN);
    });
    px.ellipse(x - 1, y - 1, rad - 1, rad - 1, c);
    px.rect(x - r(rad / 2), y - r(rad / 2), rad > 4 ? 2 : 1, rad > 4 ? 2 : 1, cl);
    if (stem) px.rect(x + 1, y - rad - 2, 2, 1, GRNL);
  }
  function crisps(x, y) {
    x = r(x); y = r(y);
    px.outlined(() => px.rect(x - 4, y - 12, 9, 12, RED));
    px.rect(x + 3, y - 11, 2, 10, REDD);
    px.rect(x - 4, y - 12, 9, 1, REDL);
    px.rect(x - 4, y - 1, 9, 1, REDL);
    px.ellipse(x, y - 6, 3, 2, YEL);
    px.line(x - 1, y - 6, x + 1, y - 6, YELD);
  }
  function donut(x, y) {
    x = r(x); y = r(y);
    px.outlined(() => px.ellipse(x, y - 5, 5, 5, TAN));
    px.ellipse(x, y - 5, 4, 4, PNK);
    px.ellipse(x, y - 5, 1, 1, BRND);
    px.set(x - 2, y - 7, W); px.set(x + 2, y - 7, YEL); px.set(x + 3, y - 4, W);
    px.set(x - 3, y - 4, BLU); px.set(x, y - 2, YEL); px.set(x, y - 8, BLU);
  }
  function choc(x, y) {
    x = r(x); y = r(y);
    px.outlined(() => {
      px.rect(x - 3, y - 12, 7, 5, BRN);
      px.rect(x - 3, y - 8, 7, 8, PUR);
    });
    px.rect(x, y - 12, 1, 4, BRND);
    px.rect(x - 3, y - 10, 7, 1, BRND);
    px.rect(x + 2, y - 8, 2, 8, PURD);
    px.rect(x - 3, y - 5, 7, 2, YEL);
  }
  function cupcake(x, y) {
    x = r(x); y = r(y);
    px.outlined(() => {
      px.rect(x - 4, y - 5, 9, 3, BLU);
      px.rect(x - 3, y - 2, 7, 2, BLU);
      px.ellipse(x, y - 6, 5, 2, PNK);
      px.ellipse(x, y - 8, 3, 2, PNK);
      px.rect(x - 1, y - 12, 2, 2, RED);
    });
    px.rect(x - 2, y - 4, 1, 4, BLUL);
    px.rect(x + 1, y - 4, 1, 4, BLUD);
    px.rect(x + 3, y - 4, 1, 2, BLUD);
    px.line(x, y - 5, x + 4, y - 5, PNKD);
    px.line(x + 1, y - 8, x + 2, y - 8, PNKD);
    px.set(x - 2, y - 8, W);
  }
  function lolly(x, y) {
    x = r(x); y = r(y);
    px.outlined(() => {
      px.rect(x, y - 5, 1, 5, W);
      px.ellipse(x, y - 8, 4, 4, RED);
    });
    px.ellipse(x, y - 8, 3, 3, W);
    px.ellipse(x, y - 8, 2, 2, RED);
    px.set(x, y - 8, W);
  }
  function sweet(x, y) {
    x = r(x); y = r(y);
    px.outlined(() => {
      px.rect(x - 6, y - 7, 2, 5, ORG);
      px.rect(x + 5, y - 7, 2, 5, ORG);
      px.rect(x - 4, y - 5, 9, 1, ORG);
      px.ellipse(x, y - 5, 3, 3, YEL);
    });
    px.line(x - 1, y - 7, x - 1, y - 3, W);
    px.line(x + 2, y - 6, x + 2, y - 4, YELD);
  }
  const CARROT = [
    "...............kkk.kk.",
    ".......kkkkkkkkgggkggk",
    "....kkkhhhhoohokgggggk",
    "..kkooohoooooookggnkk.",
    "kkoooodoooodooonnggggk",
    "..kkoodoooodoookggnkk.",
    "....kkkoooodddoknggggk",
    ".......kkkkkkkkgggkggk",
    "...............kkk.kk."
  ];
  function carrot(x, y) {
    px.sprite(CARROT, r(x) - 11, r(y) - 9, { k: O, o: ORG, d: ORGD, h: ORGL, g: GRN, n: GRND });
  }
  function teddy(x, y) {
    x = r(x); y = r(y);
    px.outlined(() => {
      px.rect(x - 5, y - 13, 3, 3, TAN);
      px.rect(x + 3, y - 13, 3, 3, TAN);
      px.ellipse(x, y - 9, 4, 3, TAN);
      px.ellipse(x, y - 3, 4, 3, TAN);
      px.rect(x - 6, y - 5, 3, 2, TAN);
      px.rect(x + 4, y - 5, 3, 2, TAN);
      px.rect(x - 5, y - 2, 3, 2, BRN);
      px.rect(x + 3, y - 2, 3, 2, BRN);
    });
    px.ellipse(x, y - 3, 2, 2, CRM);
    px.ellipse(x, y - 8, 2, 1, CRM);
    px.set(x, y - 9, O); px.set(x - 2, y - 10, O); px.set(x + 2, y - 10, O);
  }
  function toyCar(x, y) {
    px.outlined(() => {
      px.rect(x - 6, y - 6, 13, 4, RED);
      px.rect(x - 4, y - 10, 8, 4, RED);
      px.ellipse(x - 3, y - 2, 2, 2, G2);
      px.ellipse(x + 4, y - 2, 2, 2, G2);
    });
    px.rect(x - 3, y - 9, 3, 3, BLUL);
    px.rect(x + 1, y - 9, 2, 3, BLUL);
    px.rect(x - 6, y - 3, 1, 1, REDD);
    px.rect(x - 6, y - 6, 13, 1, REDL);
    px.set(x - 3, y - 2, W2); px.set(x + 4, y - 2, W2);
  }
  // the same biscuits in a fancy box or a plain one
  function biscuitBox(x, y, h, fancy) {
    x = r(x); y = r(y);
    px.outlined(() => px.rect(x - 5, y - h, 11, h, fancy ? PUR : W));
    px.rect(x + 4, y - h, 2, h, fancy ? PURD : W2);
    if (fancy) {
      px.rect(x - 5, y - h, 11, 2, YEL);
      px.rect(x - 5, y - 2, 11, 2, YEL);
      px.rect(x + 4, y - h, 2, 2, YELD);
      px.rect(x + 4, y - 2, 2, 2, YELD);
    }
    const cy = y - r(h / 2);
    px.ellipse(x - 1, cy, 3, 3, TAN);
    px.set(x - 2, cy - 1, BRND); px.set(x, cy, BRND); px.set(x - 2, cy + 1, BRND);
  }
  function tin(x, y, w, h, c, cd) {
    x = r(x); y = r(y);
    const big = w > 6, e = big ? 2 : 1;
    px.outlined(() => {
      px.rect(x - w, y - h + e, 2 * w + 1, h - 2 * e, W2);
      px.ellipse(x, y - h + e, w, e, W2);
      px.ellipse(x, y - 1 - e, w, e, W2);
    });
    const ly = y - h + (big ? 6 : 3), lh = h - (big ? 11 : 5);
    px.rect(x - w, ly, 2 * w + 1, lh, c);
    px.rect(x + w - (big ? 3 : 1), ly, big ? 4 : 2, lh, cd);
    if (big) {
      px.ellipse(x, y - h + 2, w - 2, 1, G1);
      px.rect(x + w - 3, y - 4, 3, 1, G1);
      px.rect(x - w + 1, ly, 1, lh, BLUL);
      const cy = ly + r(lh / 2);
      px.ellipse(x - 1, cy, 6, 6, CRM);
      px.ellipse(x - 1, cy + 1, 4, 3, REDD);
      px.ellipse(x - 2, cy, 3, 3, RED);
      px.set(x - 3, cy - 1, REDL);
      px.rect(x - 3, cy - 4, 5, 1, GRN);
      px.rect(x - 1, cy - 5, 1, 2, GRND);
    } else {
      px.ellipse(x - 1, ly + r(lh / 2) - 1, 2, 2, CRM);
      px.rect(x - 2, ly + r(lh / 2) - 1, 2, 2, RED);
    }
  }
  const treats = [crisps, donut, choc, cupcake, lolly];
  const POUND = ["..aa", ".a..", "aaa.", ".a..", "aaaa"];
  const FOUR = ["a.a", "a.a", "aaa", "..a", "..a"];
  const ONE = [".a.", "aa.", ".a.", ".a.", "aaa"];

  function fly(t0, t1, x0, y0, x1, y1, hop, fn) {
    if (t < t0) return;
    const k = E(t0, t1);
    fn(L(x0, x1, k), L(y0, y1, k) - hop * 4 * k * (1 - k));
  }

  // ---------- taking things off a shelf by hand ----------
  // g: { t: when it is taken, x, y: its place on the shelf, to: where it lands, fn, over?, keep? }
  // grip: how far the thing's base is from the hand that holds it
  const REACH = 0.05, CARRY = 0.035, BACK = 0.025;
  function handAt(list, rest, over, grip) {
    for (const g of list) {
      const at = [g.x - grip[0], g.y - grip[1]], ov = g.over || over;
      if (t >= g.t - REACH && t < g.t) return mix(rest, at, E(g.t - REACH, g.t));
      if (t >= g.t && t < g.t + CARRY) return mix(at, ov, E(g.t, g.t + CARRY));
      if (g.keep && t >= g.t) return ov;
      if (t >= g.t + CARRY && t < g.t + CARRY + BACK) return mix(ov, rest, E(g.t + CARRY, g.t + CARRY + BACK));
    }
    return rest;
  }
  function taken(g, over, grip) {
    if (t < g.t) return;
    const ov = g.over || over, held = [ov[0] + grip[0], ov[1] + grip[1]];
    let p;
    if (t < g.t + CARRY || g.keep) p = mix([g.x, g.y], held, E(g.t, g.t + CARRY));
    else p = mix(held, g.to, E(g.t + CARRY, g.t + CARRY + 0.04));
    g.fn(p[0], p[1]);
  }

  // ---------- trolley, side on; up = height of the rim ----------
  function trolley(x, y, s, up, inside) {
    const X = v => r(x + v * s), Y = v => r(y + v * s), w = Math.max(1, r(1.3 * s));
    px.outlined(() => {
      px.line(X(5), Y(-12), X(3), Y(-5), G1, w);
      px.line(X(3), Y(-5), X(31), Y(-5), G1, w);
      px.line(X(31), Y(-5), X(27), Y(-12), G1, w);
      px.line(X(0), Y(-up), X(-4), Y(-up - 3), G1, Math.max(2, w));
      px.ellipse(X(5), Y(-2), r(2 * s), r(2 * s), G2);
      px.ellipse(X(29), Y(-2), r(2 * s), r(2 * s), G2);
      px.poly([[X(0), Y(-up)], [X(36), Y(-up)], [X(32), Y(-12)], [X(4), Y(-12)]], T3);
    });
    px.set(X(5), Y(-2), W2);
    px.set(X(29), Y(-2), W2);
    // the red handle you push
    px.outlined(() => px.rect(X(-9), Y(-up - 4), r(9 * s), Math.max(2, r(2 * s)), RED));
    px.rect(X(-9), Y(-up - 4), r(9 * s), 1, REDL);
    inside();
    for (let i = 1; i < 7; i++) {
      const gx = X(4 + 28 * i / 7);
      px.line(gx, Y(-up), gx, Y(-12), G1);
    }
    for (let i = 1; i < 3; i++) {
      const f = i / 3, gy = Y(L(-up, -12, f));
      px.line(X(4 * f), gy, X(36 - 4 * f), gy, G1);
    }
    px.line(X(0), Y(-up), X(4), Y(-12), W2);
    px.line(X(36), Y(-up), X(32), Y(-12), W2);
    px.line(X(4), Y(-12), X(32), Y(-12), W2, w);
    px.line(X(0), Y(-up), X(36), Y(-up), W2, w);
  }

  // ---------- hand basket; h = its depth ----------
  function basket(x, y, s, h, inside) {
    const a = r(15 * s), b = r(12 * s), top = y - h - r(13 * s), rim = s > 1 ? 3 : 2;
    px.outlined(() => {
      px.line(x - a + 1, y - h, x - 6, top, G2, 2);
      px.line(x + a - 1, y - h, x + 6, top, G2, 2);
      px.line(x - 6, top, x + 6, top, G2, 2);
    });
    px.outlined(() => px.poly([[x - a, y - h], [x + a, y - h], [x + b, y], [x - b, y]], T3));
    inside();
    for (let i = -2; i <= 2; i++) {
      const gx = x + r(i * b / 2.6);
      px.line(gx, y - h, gx, y, RED);
    }
    px.line(x - a, y - h, x - b, y, RED, 2);
    px.line(x + a, y - h, x + b, y, REDD, 2);
    px.outlined(() => px.rect(x - b, y - 2, 2 * b + 1, 3, REDD));
    px.outlined(() => px.rect(x - a - 1, y - h - 1, 2 * a + 3, rim, RED));
    px.rect(x - a - 1, y - h - 1, 2 * a + 3, 1, REDL);
  }

  // ---------- a person, side on, facing right ----------
  function person(o) {
    const s = o.s, ux = v => r(o.x + v * s), uy = v => r(o.y + v * s), q = v => Math.max(1, r(v * s));
    const st = o.stride || 0, ph = o.walk || 0;
    // the arm on the far side, if it is doing something
    if (o.far) {
      const fx = r(o.far[0]), fy = r(o.far[1]);
      px.outlined(() => {
        px.line(ux(2), uy(-23), fx, fy, o.topD, q(3.5));
        px.ellipse(fx, fy, q(2), q(2), o.skinD);
      });
    }
    const leg = (dir, c) => {
      const sw = Math.sin(ph) * dir, lift = Math.max(0, Math.cos(ph) * dir) * 2 * st;
      const fx = L(dir * 2, sw * 6, st), fy = -1 - lift;
      px.outlined(() => {
        px.line(ux(0), uy(-16), ux(fx / 2 + 1), uy(-9 - lift / 2), c, q(5));
        px.line(ux(fx / 2 + 1), uy(-9 - lift / 2), ux(fx), uy(fy - 2), c, q(4));
        px.rect(ux(fx - 2), uy(fy - 2), q(7), q(3), o.shoe);
      });
    };
    leg(-1, o.legD);
    leg(1, o.leg);
    px.outlined(() => {
      px.rect(ux(-1), uy(-31), q(4), q(5), o.skinD);
      px.ellipse(ux(0), uy(-25), q(5), q(4), o.top);
      px.rect(ux(-5), uy(-25), q(5) * 2 + 1, q(10), o.top);
      px.ellipse(ux(0), uy(-36), q(6), q(6), o.hair);
      if (o.bun) px.ellipse(ux(-6), uy(-38), q(3), q(3), o.hair);
      px.ellipse(ux(2), uy(-34), q(5), q(5), o.skin);
      px.rect(ux(7), uy(-34), q(1.5), q(2), o.skin);
    });
    px.rect(ux(3), uy(-24), q(2.5), q(9), o.topD);
    px.rect(ux(-1), uy(-35), q(2), q(3), o.skinD);
    px.rect(ux(4), uy(-36), q(1), q(2), O);
    px.rect(ux(4), uy(-31), q(2.5), 1, REDD);
    if (o.smile) px.set(ux(4) - 1, uy(-31) - 1, REDD);
    if (o.hand) {
      const sx = ux(0), sy = uy(-25), hx = r(o.hand[0]), hy = r(o.hand[1]);
      const ex = r((sx + hx) / 2 - s), ey = r((sy + hy) / 2 + 3 * s);
      px.outlined(() => {
        px.line(sx, sy, ex, ey, o.top, q(4));
        px.line(ex, ey, hx, hy, o.top, q(3.5));
        px.ellipse(hx, hy, q(2), q(2), o.skin);
      });
    }
  }

  // ==================== SCENE 0 ====================
  if (scene === 0) {
    const ez = v => { const u = Math.max(0, Math.min(1, (v - 0.05) / 0.75)); return u * u * (3 - 2 * u); };
    const off = 70 * ez(t);
    const shelfX = (k, when) => 8 + 12 * k - (k === 11 ? 1 : 0) - 70 * ez(when);
    px.rect(0, 0, 107, 61, T1);
    // floor
    px.rect(0, 51, 107, 10, B2);
    px.rect(0, 51, 107, 1, B3);
    for (let i = 0; i < 14; i++) {
      const fx = r(i * 16 - off);
      px.line(fx + 4, 52, fx, 60, B3);
    }
    // treat counter
    const end = r(145 - off);
    px.rect(0, 18, end, 13, T2);
    px.rect(0, 31, end, 3, B1);
    px.rect(0, 33, end, 1, B3);
    px.rect(0, 34, end, 17, T3);
    // which treat she takes, when, and where it lands
    const list = [
      [3, 0.14, 41, 47], [4, 0.25, 50, 47], [5, 0.36, 59, 47],
      [6, 0.47, 46, 42], [7, 0.59, 55, 44], [8, 0.73, 0, 0]
    ].map(g => ({
      k: g[0], t: g[1], x: shelfX(g[0], Math.min(t, g[1])), y: 31, to: [g[2], g[3]], fn: treats[g[0] % 5],
      keep: g[0] === 8, over: g[0] === 8 ? [30, 27] : null
    }));
    for (let k = 0; k < 12; k++) {
      const sx = shelfX(k, t);
      const gone = list.some(g => g.k === k && t >= g.t);
      if (!gone && sx > -8 && sx < 114) treats[k % 5](sx, 31);
    }
    // milk fridge at the far end
    const fx = r(147 - off);
    if (fx < 108) {
      px.outlined(() => px.rect(fx, 19, 40, 34, W));
      px.rect(fx + 2, 21, 40, 30, BLUL);
      px.rect(fx + 2, 50, 40, 1, W2);
      px.rect(fx, 52, 40, 1, W2);
      milkBig(fx + 8, 50);
      milkBig(fx + 22, 50);
    }
    const go = E(0.03, 0.12) * (1 - E(0.7, 0.8));
    const rest = [27, 33], over = [36, 30], grip = [5, 6];
    trolley(31, 59, 1, 22, () => {
      // the two that land at the back first, then the front row, then the one in her hand
      for (const i of [3, 4, 0, 1, 2, 5]) taken(list[i], over, grip);
    });
    person({ x: 15, y: 60, s: 0.95, walk: off * 0.28, stride: go, skin: S2, skinD: S2D, hair: BRND, bun: true,
      top: YEL, topD: YELD, leg: BLU, legD: BLUD, shoe: REDD, smile: t > 0.12,
      far: [28, 34], hand: handAt(list, rest, over, grip) });
    return;
  }

  // ==================== SCENE 1 ====================
  if (scene === 1) {
    px.rect(0, 0, 107, 61, T1);
    // stand with two levels
    px.outlined(() => px.rect(43, 27, 70, 30, T2));
    px.rect(43, 27, 64, 3, B1);
    px.rect(43, 29, 64, 1, B3);
    px.rect(43, 30, 64, 1, T3);
    px.rect(43, 53, 64, 4, BRN);
    px.rect(43, 53, 64, 1, TAN);
    // two wisps of steam from the warm bread
    for (const x of [54, 65])
      for (let y = 0; y < 10; y++) px.set(r(x + Math.sin(y * 0.8 + sec * 1.6 + x)), y, W2);
    // bread
    const bag = [[51, 17, 48, 7], [59, 17, 59, 5], [67, 17, 70, 7]];
    for (const b of bag) {
      px.outlined(() => {
        px.line(b[0], b[1], b[2], b[3], TAN, 5);
        px.ellipse(b[2], b[3], 2, 2, TAN);
      });
      for (let i = 0; i < 2; i++) {
        const bx = r(L(b[2], b[0], i * 0.35)), by = b[3] + i * 4;
        px.line(bx - 1, by + 1, bx + 1, by - 1, CRM);
      }
    }
    loaf(52, 19);
    loaf(66, 19);
    px.outlined(() => px.poly([[45, 18], [73, 18], [71, 26], [47, 26]], YELD));
    px.rect(45, 18, 29, 2, TAN);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 6; i++) px.rect(49 + i * 4 - (j % 2) * 2, 21 + j * 2, 2, 1, BRN);
    // flowers
    const sway = Math.sin(sec * 1.3) * 0.6;
    const fl = [[82, 5, PNK, PNKD, 83], [78, 11, RED, REDD, 81], [87, 10, RED, REDD, 86],
      [99, 5, YEL, YELD, 98], [94, 10, YEL, YELD, 95]];
    for (const f of fl) px.line(f[4], 20, r(f[0] + sway), f[1] + 2, GRN, 2);
    px.line(84, 18, 88, 14, GRND, 2);
    px.line(98, 18, 101, 13, GRND, 2);
    for (const f of fl) {
      const x = r(f[0] + sway), y = f[1];
      if (f[2] === YEL) {
        px.outlined(() => {
          px.ellipse(x, y, 3, 1, YEL); px.ellipse(x, y, 1, 3, YEL);
          px.rect(x - 2, y - 2, 5, 5, YEL);
        });
        px.ellipse(x, y, 1, 1, ORG);
      } else {
        px.outlined(() => {
          px.rect(x - 3, y - 2, 7, 4, f[2]);
          px.rect(x - 2, y + 2, 5, 1, f[2]);
          px.set(x - 3, y - 3, f[2]); px.set(x, y - 3, f[2]); px.set(x + 3, y - 3, f[2]);
        });
        px.rect(x + 1, y - 1, 2, 3, f[3]);
      }
    }
    for (const bx of [78, 91]) {
      px.outlined(() => px.poly([[bx, 17], [bx + 11, 17], [bx + 9, 26], [bx + 2, 26]], G1));
      px.rect(bx, 17, 12, 2, W2);
      px.rect(bx + 3, 20, 1, 6, W2);
      px.rect(bx + 7, 20, 2, 6, G2);
    }
    // fruit
    const apple = (x, y) => fruit(x, y, 4, RED, REDL, REDD, true);
    const orange = (x, y) => fruit(x, y, 4, ORG, YEL, ORGD);
    const gone = t > 0.72;
    if (!gone) apple(55, 36);
    apple(64, 36);
    apple(50, 43); apple(59, 43); apple(68, 43);
    orange(85, 36); orange(93, 36);
    orange(81, 43); orange(89, 43); orange(97, 43);
    for (const c of [[45, 29], [76, 27]]) {
      px.outlined(() => px.rect(c[0], 45, c[1], 8, TAN));
      px.rect(c[0], 48, c[1], 1, BRN);
      px.rect(c[0], 52, c[1], 1, BRN);
      px.rect(c[0] + 3, 45, 2, 8, CRM);
      px.rect(c[0] + c[1] - 5, 45, 2, 8, CRM);
    }
    // glass doors slide apart
    const g = r(L(2, 50, E(0, 0.42)));
    const lx = 53 - g, rx = 54 + g;
    px.rect(0, 0, Math.max(0, lx - 3), 57, BLUL);
    px.rect(rx + 3, 0, 60, 57, BLUL);
    if (lx > 8) {
      px.line(lx - 34, 40, lx - 10, 10, W, 3);
      px.line(lx - 28, 46, lx - 8, 21, W);
      px.line(rx + 9, 40, rx + 33, 10, W, 3);
      px.line(rx + 15, 46, rx + 35, 21, W);
    }
    px.rect(lx - 3, 0, 3, 57, W2); px.rect(lx, 0, 1, 57, O); px.rect(lx - 4, 0, 1, 57, O);
    px.rect(rx, 0, 3, 57, W2); px.rect(rx - 1, 0, 1, 57, O); px.rect(rx + 3, 0, 1, 57, O);
    px.rect(0, 57, 107, 4, B2);
    px.rect(0, 57, 107, 1, B3);
    // the shopper steps up and takes an apple
    const step = E(0.28, 0.56), x = L(13, 23, step);
    const a = E(0.59, 0.71), b = E(0.73, 0.84);
    const hx = L(L(x + 6, 50, a), 37, b), hy = L(L(47, 37, a), 36, b);
    person({ x: x, y: 60, s: 1.25, walk: step * 6.28, stride: E(0.28, 0.34) * (1 - E(0.5, 0.56)), smile: t > 0.45,
      skin: S2, skinD: S2D, hair: BRND, bun: true, top: YEL, topD: YELD, leg: BLU, legD: BLUD, shoe: REDD,
      hand: [hx, hy] });
    if (gone) apple(r(hx) + r(L(5, 0, b)), r(hy) + r(L(-1, -6, b)));
    return;
  }

  // ==================== SCENE 2 ====================
  if (scene === 2) {
    px.rect(0, 0, 107, 61, T1);
    px.rect(0, 47, 107, 14, B2);
    px.rect(0, 47, 107, 1, B3);
    // the glass door she came in by
    px.rect(0, 0, 9, 47, BLUL);
    px.line(1, 22, 7, 12, W, 2);
    px.line(3, 27, 7, 20, W);
    px.rect(9, 0, 1, 47, O); px.rect(10, 0, 2, 47, W2); px.rect(12, 0, 1, 47, O);
    // long shelves of everything else
    px.outlined(() => px.rect(14, 0, 60, 47, T2));
    px.rect(14, 32, 60, 15, T3);
    for (const y of [14, 30]) {
      px.rect(14, y, 60, 2, B1);
      px.rect(14, y + 1, 60, 1, B3);
    }
    loaf(23, 14); teddy(38, 14); toyCar(52, 14); sweet(66, 14);
    // the walk, from the door to the far end
    const u = Math.max(0, Math.min(1, (t - 0.03) / 0.69)), k = u * u * (3 - 2 * u);
    const X = 6 + 60 * k, tx = X + 11;
    const list = [
      { t: 0.26, x: 33, y: 30, fn: cupcake, to: [tx + 9, 49] },
      { t: 0.37, x: 45, y: 30, fn: donut, to: [tx + 19, 49] },
      { t: 0.54, x: 67, y: 30, fn: lolly, to: [tx + 14, 47] }
    ];
    crisps(21, 30);
    choc(56, 30);
    for (const g of list) if (t < g.t) g.fn(g.x, g.y);
    // milk fridge at the far end
    px.outlined(() => px.rect(76, 5, 40, 43, W));
    px.rect(77, 7, 40, 30, BLUL);
    px.rect(77, 36, 40, 1, W2);
    px.rect(76, 38, 40, 1, G1);
    px.rect(76, 46, 40, 2, W2);
    milkBig(84, 36);
    milkBig(99, 36);
    // how far she has walked
    for (let x = 3; x < X - 9; x += 6) px.rect(x, 56, 3, 2, BLU);
    const rest = [X + 8, 39], over = [X + 11, 34], grip = [5, 3];
    trolley(tx, 58, 0.75, 22, () => {
      for (const i of [2, 0, 1]) taken(list[i], over, grip);
    });
    let hand = handAt(list, rest, over, grip);
    if (t > 0.72) hand = mix(rest, [78, 31], E(0.73, 0.82));
    person({ x: X, y: 60, s: 0.7, walk: 60 * k * 0.36, stride: E(0.03, 0.1) * (1 - E(0.64, 0.72)),
      skin: S2, skinD: S2D, hair: BRND, bun: true, top: YEL, topD: YELD, leg: BLU, legD: BLUD, shoe: REDD,
      smile: t > 0.76, far: [X + 9, 40], hand: hand });
    return;
  }

  // ==================== SCENE 3 ====================
  if (scene === 3) {
    px.rect(0, 0, 107, 61, T1);
    px.rect(0, 56, 107, 5, B2);
    px.rect(0, 56, 107, 1, B3);
    // shelves
    px.outlined(() => px.rect(47, 1, 60, 60, T2));
    px.rect(47, 1, 60, 2, B2);
    const board = (y, h) => { px.rect(47, y, 60, h, B1); px.rect(47, y + h - 1, 60, 1, B3); px.rect(47, y + h, 60, 1, T3); };
    board(18, 8); board(40, 2); board(52, 9);
    px.rect(47, 1, 2, 60, B2);
    const take = E(0.44, 0.58);
    for (let i = 1; i < 4; i++) biscuitBox(57 + i * 13, 18, 14, true);
    lolly(57, 40); teddy(70, 40); toyCar(83, 40); sweet(97, 40);
    for (let i = 0; i < 4; i++) biscuitBox(57 + i * 13, 52, 9, false);
    // prices, whole, each on its own shelf edge
    const tag = (y, n) => {
      px.outlined(() => px.rect(84, y, 12, 7, YEL));
      px.sprite(POUND, 86, y + 1, { a: O });
      px.sprite(n, 91, y + 1, { a: O });
    };
    tag(19, FOUR);
    tag(53, ONE);
    // grown-up
    const go = E(0.34, 0.44);
    person({ x: 17, y: 60, s: 1.28, skin: S1, skinD: S1D, hair: W2, top: BLU, topD: BLUD, leg: G2, legD: T3, shoe: BRND,
      smile: t > 0.56, hand: [L(L(23, 49, go), 41, take), L(47, 16, go)] });
    biscuitBox(57 - 9 * take, 18 - take, 14, true);
    if (go > 0.95) {
      const fx = r(L(49, 41, take));
      px.outlined(() => px.rect(fx, 14, 4, 3, S1));
      px.rect(fx + 1, 15, 3, 1, S1D);
    }
    // child in front
    person({ x: 32, y: 60, s: 0.68, skin: S2, skinD: S2D, hair: BRND, top: RED, topD: REDD, leg: GRN, legD: GRND, shoe: W,
      smile: t > 0.75, hand: [L(34, 42, E(0.7, 0.82)), L(52, 41, E(0.7, 0.82))] });
    // where each of them looks
    const look = (x0, x1, y, k) => {
      for (let x = x0; x < x0 + (x1 - x0) * k; x += 4) px.rect(x, y, 2, 1, YEL);
    };
    look(29, take > 0.3 ? 41 : 50, 12, E(0.1, 0.3));
    look(40, 52, 35, E(0.62, 0.8));
    return;
  }

  // ==================== SCENE 4 ====================
  if (scene === 4) {
    px.rect(0, 0, 107, 61, T1);
    px.rect(0, 50, 107, 11, B2);
    px.rect(0, 50, 107, 1, B3);
    px.ellipse(20, 58, 15, 1, B3);
    px.ellipse(74, 58, 26, 1, B3);
    const app = (x, y) => fruit(x, y - 4, 3, RED, REDL, REDD, true);
    // the same three things, stacked the same way
    basket(20, 57, 1, 11, () => {
      fly(0, 0.1, 13, 32, 13, 55, 0, milk);
      fly(0.05, 0.15, 26, 22, 26, 55, 0, loaf);
      fly(0.1, 0.2, 23, 14, 23, 45, 0, app);
    });
    trolley(47, 58, 1.5, 32, () => {
      fly(0, 0.1, 58, 16, 58, 39, 0, milk);
      fly(0.05, 0.15, 72, 6, 72, 39, 0, loaf);
      fly(0.1, 0.2, 68, -2, 68, 29, 0, app);
      // still looks empty, so more goes in
      fly(0.4, 0.52, 88, -2, 88, 39, 0, crisps);
      fly(0.53, 0.65, 77, -2, 77, 28, 0, donut);
      fly(0.66, 0.78, 88, -2, 88, 26, 0, cupcake);
    });
    return;
  }

  // ==================== SCENE 5 ====================
  if (scene === 5) {
    px.rect(0, 0, 107, 61, T1);
    px.rect(0, 57, 107, 4, T2);
    // shop shelf
    px.rect(0, 40, 48, 4, B1);
    px.rect(0, 43, 48, 1, B3);
    px.rect(0, 44, 48, 1, O);
    px.rect(48, 40, 1, 5, O);
    if (t > 0.13) tin(L(13, 35, E(0.13, 0.28)), 40, 9, 28, BLU, BLUD);
    tin(13, 40, 9, 28, BLU, BLUD);
    // one pound coin pays
    const cy = r(L(62, 52, E(0, 0.08)));
    px.outlined(() => px.ellipse(13, cy, 6, 6, YELD));
    px.ellipse(12, cy - 1, 5, 5, YEL);
    px.ellipse(13, cy, 4, 4, W2);
    px.sprite(POUND, 11, cy - 2, { a: O });
    // the second one's own tag, hung on it: nothing to pay
    if (t > 0.26) {
      px.outlined(() => { px.rect(24, 47, 23, 11, "#d8433b"); });
      px.rect(24, 47, 23, 1, "#f07a62"); px.rect(35, 44, 1, 3, O);
      px.label("Free", 35, 52);
    }
    // kitchen cupboard, doors open
    px.outlined(() => px.rect(57, 4, 45, 54, CRM));
    px.rect(59, 6, 41, 50, BRND);
    px.outlined(() => px.poly([[56, 4], [52, 7], [52, 60], [56, 57]], CRM));
    px.outlined(() => px.poly([[103, 4], [106, 7], [106, 60], [103, 57]], TAN));
    px.rect(53, 32, 1, 4, BRN);
    px.rect(59, 21, 41, 2, TAN);
    px.rect(59, 39, 41, 2, TAN);
    const small = (c, cd) => (x, y) => tin(x, y, 4, 13, c, cd);
    const box = (x, y) => {
      x = r(x); y = r(y);
      px.outlined(() => px.rect(x - 4, y - 13, 9, 13, PUR));
      px.rect(x + 3, y - 13, 2, 13, PURD);
      px.rect(x - 4, y - 11, 9, 2, YEL);
      px.ellipse(x - 1, y - 5, 2, 2, TAN);
    };
    const IN = 0.055, ALL = 0.093;
    const pairs = [
      [-1, 64, 56, small(GRN, GRND)],
      [0.38, 64, 21, small(BLU, BLUD)],
      [0.473, 84, 21, small(ORG, ORGD)],
      [0.566, 64, 39, box],
      [0.659, 84, 39, small(PNK, PNKD)],
      [0.752, 84, 56, crisps]
    ];
    // what is already on the shelves
    for (const p of pairs) if (t >= p[0] + IN) {
      p[3](p[1], p[2]);
      p[3](p[1] + 10, p[2]);
    }
    // a hand brings in the next pair, sets it down and goes back for more
    for (const p of pairs) {
      if (p[0] < 0 || t < p[0] || t >= p[0] + ALL) continue;
      const d = 56 * (1 - E(p[0], p[0] + IN)), away = 60 * E(p[0] + IN, p[0] + ALL);
      if (t < p[0] + IN) {
        p[3](p[1] + d, p[2]);
        p[3](p[1] + 10 + d, p[2]);
      }
      const hx = r(p[1] + 16 + d + away), hy = p[2] - 6;
      px.outlined(() => {
        px.line(hx + 8, hy, hx + 62, hy + 3, BLU, 8);
        px.ellipse(hx + 2, hy, 4, 4, S1);
        px.rect(hx - 4, hy - 3, 6, 6, S1);
      });
      px.line(hx + 9, hy + 3, hx + 62, hy + 6, BLUD, 2);
      px.rect(hx - 4, hy - 1, 4, 1, S1D);
      px.rect(hx - 4, hy + 1, 4, 1, S1D);
    }
    return;
  }

  // ==================== SCENE 6 ====================
  px.rect(0, 0, 107, 61, T1);
  px.rect(0, 50, 107, 11, B2);
  px.rect(0, 50, 107, 1, B3);
  const mv = r(125 * E(0.47, 0.8));
  if (mv < 120) {
    // the treat shelf is left behind, untouched
    px.outlined(() => px.rect(-4 - mv, 4, 118, 47, T2));
    px.rect(-4 - mv, 21, 118, 3, B1);
    px.rect(-4 - mv, 23, 118, 1, B3);
    px.rect(-4 - mv, 24, 118, 27, T3);
    for (let k = 4; k < 9; k++) treats[k % 5](6 + k * 12 - mv, 21);
  }
  // the list
  px.outlined(() => px.rect(6, 7, 36, 49, W));
  px.rect(40, 7, 2, 49, W2);
  px.rect(6, 54, 36, 2, W2);
  px.rect(8, 27, 31, 1, W2);
  px.rect(8, 40, 31, 1, W2);
  milk(18, 25);
  loaf(18, 38);
  carrot(19, 52);
  const tick = (y, t0) => {
    if (t < t0) return;
    const k = E(t0, t0 + 0.05);
    px.line(31, y, 33, y + 2, GRN, 2);
    if (k > 0.4) px.line(33, y + 2, r(L(33, 38, k)), r(L(y + 2, y - 4, k)), GRN, 2);
  };
  tick(19, 0.12);
  tick(34, 0.25);
  tick(47, 0.38);
  // hand holding the list
  px.outlined(() => {
    px.line(51, 66, 47, 59, BLU, 8);
    px.ellipse(45, 56, 4, 4, S1);
    px.line(43, 55, 38, 54, S1, 3);
  });
  px.rect(45, 58, 4, 2, S1D);
  px.rect(37, 53, 2, 1, W);
  // small basket: stands on the floor, then is picked up and carried
  const bob = Math.sin(sec * 3) * 0.6 * E(0.5, 0.56) * (1 - E(0.74, 0.8));
  const bx = 77, by = r(57 - 2 * E(0.47, 0.52) + bob);
  // each thing: start, x in the basket, resting base, base when let go, hand from its middle, hand above its base
  const things = [
    [0.02, bx - 10, by - 2, 40, 0, 16, milk],
    [0.15, bx + 4, by - 2, 38, 0, 11, loaf],
    [0.28, bx + 4, by - 11, 37, 7, 10, carrot]
  ];
  let hand = null;
  basket(bx, by, 1.25, 22, () => {
    for (const g of things) {
      const c = g[0];
      if (t < c) continue;
      const down = L(-6, g[3], E(c, c + 0.07));
      const base = t < c + 0.07 ? down : L(g[3], g[2], E(c + 0.07, c + 0.11));
      g[6](g[1], base);
      if (t < c + 0.13) {
        const up = E(c + 0.075, c + 0.13);
        hand = [g[1] + g[4], L(down - g[5], -24, up)];
      }
    }
  });
  // last of all the hand takes the basket by its handle
  if (t >= 0.41) hand = [bx, L(-24, by - 38, E(0.41, 0.47))];
  if (hand) {
    const hx = r(hand[0]), hy = r(hand[1]);
    if (hy > -12) {
      const sx = r(hx + 7 + Math.max(0, hy) * 0.82);
      px.outlined(() => px.line(sx, -6, hx + 7, hy - 6, BLU, 9));
      px.line(sx + 3, -4, hx + 10, hy - 4, BLUD, 2);
      px.outlined(() => {
        px.line(hx + 6, hy - 5, hx + 2, hy - 1, S1, 6);
        px.rect(hx - 5, hy - 3, 11, 6, S1);
        px.rect(hx - 4, hy + 3, 9, 1, S1);
      });
      for (let i = 0; i < 3; i++) px.rect(hx - 3 + i * 3, hy, 1, 4, S1D);
      px.rect(hx - 4, hy - 3, 5, 1, CRM);
    }
  }
}
