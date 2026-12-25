// "How does insurance make any money?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does insurance make any money?', title = 'INSURANCE';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'An insurer charges everybody a little, pays the few who claim, and invests the rest while it waits. What is left after its costs is profit.',
  'One house fire could ruin one family, so thousands pay a small premium. Together that makes a big shared pot.',
  'In any year, most people with home or car insurance make no claim at all. So a small payment from everybody covers the few big bills.',
  'When somebody crashes a car or floods a kitchen, the bill is paid from that shared pot. They pay the first part themselves, called the excess.',
  'Insurers also invest the pot while they wait, which tops it up. And people who are more likely to claim pay more to begin with.',
  'But one bad year, with storms or many big claims, can wipe that profit away. Then insurers lose money.',
  'So your premium is not money saved up for you. It buys a promise, but only for what your policy covers, so read what it leaves out.'
];
export const seconds = [9.1, 6.5, 8.7, 7.6, 8.5, 6.3, 8.7];

export function draw(scene, t, px) {
  const K = "#1a1a24", R = Math.round, S = px.seconds || 0, PI = Math.PI;
  const E = (a, b) => px.ease(a, b);
  const SK = ["#5a3322", "#8a5030", "#b87344", "#d69460", "#f0b890", "#ffd8b8"];
  const DK = [SK[0], SK[1], SK[2]], MD = [SK[1], SK[2], SK[3]], TN = [SK[2], SK[3], SK[4]], LT = [SK[3], SK[4], SK[5]];
  const RED = ["#a83a38", "#d9534a", "#f07c6c"];
  const GREEN = ["#2f6a3a", "#4c9a50", "#86c474"];
  const BLUE = ["#264f85", "#3f7fd0", "#78aee8"];
  const PURP = ["#5e3a7c", "#9a5cc0", "#9a5cc0"];
  const GL = ["#f2fbfd", "#c9e4ec", "#9fc4d4"];
  const RIM = ["#6d7892", "#aab4c6", "#e4e8f0"];
  const WALL = ["#d8c4a4", "#f3e6cf"];
  const G = "#ffc93e", GH = "#ffe99a", GD = "#d9961e", GB = "#8a5412", ORG = "#f0842f";
  const BLACK = ["#2a2430", "#4a4458"], GREY = [RIM[1], RIM[2]];
  const ROOM = "#3f6c8c", ROOM1 = "#355d7b", ROOM2 = "#2b4c66";
  const SKY = "#a9d6e6", WAT = "#4f9fd8";

  // ---------- small tools ----------
  function ln(a, b, c, w) { px.line(R(a[0]), R(a[1]), R(b[0]), R(b[1]), c, w || 1); }
  function bez(a, c, b, q) {
    const p = 1 - q;
    return [p * p * a[0] + 2 * p * q * c[0] + q * q * b[0], p * p * a[1] + 2 * p * q * c[1] + q * q * b[1]];
  }
  function cap(x0, y0, r0, x1, y1, r1, c) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / L, ny = dx / L;
    px.ellipse(x0, y0, r0, r0, c);
    px.ellipse(x1, y1, r1, r1, c);
    px.poly([[x0 + nx * r0, y0 + ny * r0], [x1 + nx * r1, y1 + ny * r1],
      [x1 - nx * r1, y1 - ny * r1], [x0 - nx * r0, y0 - ny * r0]], c);
  }
  function limb(x0, y0, r0, x1, y1, r1, k) {
    cap(x0, y0, r0, x1, y1, r1, k[0]);
    cap(x0 - 0.4, y0 - 0.9, r0 - 0.9, x1 - 0.4, y1 - 0.9, r1 - 0.9, k[1]);
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
    let ux = -dy / L, uy = dx / L;
    if (uy > 0 || (Math.abs(uy) < 0.01 && ux > 0)) { ux = -ux; uy = -uy; }
    px.line(R(x0 + ux * r0 * 0.55), R(y0 + uy * r0 * 0.55),
      R(x1 + ux * r1 * 0.55), R(y1 + uy * r1 * 0.55), k[2], 1);
  }
  // a plain straight arrow, to the right ("r") or down ("d")
  function arrow(x, y, dir, len, c, w, H) {
    len = R(len);
    if (len < H + 2) return;
    const half = i => i < len - H - 1 ? w : len - 1 - i;
    px.outlined(() => {
      for (let i = 0; i < len; i++) {
        const h = half(i);
        if (dir === "r") px.rect(x + i, y - h, 1, 2 * h + 1, c[1]);
        else px.rect(x - h, y + i, 2 * h + 1, 1, c[1]);
      }
    });
    for (let i = 0; i < len - 1; i++) {
      const h = half(i);
      if (dir === "r") { px.set(x + i, y - h, c[2]); px.set(x + i, y + h, c[0]); }
      else { px.set(x - h, y + i, c[2]); px.set(x + h, y + i, c[0]); }
    }
  }
  function tick(x, y) {
    px.outlined(() => {
      px.line(x - 3, y, x - 1, y + 2, GREEN[1], 2);
      px.line(x - 1, y + 2, x + 4, y - 3, GREEN[1], 2);
    });
  }

  // ---------- coins: a hook open to the right, a bar, a long foot ----------
  const BIG = [
    "...kkkkk...",
    "..klllllk..",
    ".klggppggk.",
    "klggpggpgdk",
    "klggpggggdk",
    "klgppppggdk",
    "klggpggggdk",
    "kgggpggggdk",
    ".kgpppppdk.",
    "..kdddddk..",
    "...kkkkk..."];
  const MID = [
    "..kkkkk..",
    ".klllllk.",
    "klggppgdk",
    "klgpggpdk",
    "klppppgdk",
    "klgpgggdk",
    "kgpppppdk",
    ".kgddddk.",
    "..kkkkk.."];
  const TILT = [
    ".........",
    "..kkkkk..",
    ".klllggk.",
    "klgppggdk",
    "kgggggddk",
    "kdgggdddk",
    ".kdddddk.",
    "..kkkkk..",
    "........."];
  const CM = { k: K, l: GH, g: G, d: GD, p: GB };
  const PM = { k: GB, l: GH, g: G, d: GD, p: GB };
  function coin(x, y) { px.sprite(BIG, R(x) - 5, R(y) - 5, CM); }
  function coinM(x, y) { px.sprite(MID, R(x) - 4, R(y) - 4, CM); }

  // ---------- the jar everybody pays into ----------
  function jarIn(j, v) {
    const k = v - (j.top + 3), b = j.bot - v;
    let i = 0;
    if (k >= 0 && k < 4) i = [3, 2, 1, 1][k];
    if (b >= 0 && b < 6) {
      const q = 5.5 - b;
      i = Math.max(i, R(6 - Math.sqrt(36 - q * q)));
    }
    return i;
  }
  function rowsOf(j) { return Math.floor((j.bot - j.top - 9) / 4); }
  function levelOf(j, fill) { return j.bot - 6 - 4 * fill * rowsOf(j); }
  // a jumble of whole round coins, each one always in its own place
  function pile(j, fill) {
    const rows = rowsOf(j), n = Math.ceil((2 * j.hw + 1) / 7) + 1, lim = fill * rows;
    const clip = (u, v, c) => {
      if (v > j.bot || v < j.top + 4) return;
      const i = jarIn(j, v);
      if (u < j.cx - j.hw + i || u > j.cx + j.hw - i) return;
      px.set(u, v, c);
    };
    const list = [];
    for (let r = 0; r <= rows; r++)
      for (let i = 0; i < n; i++) {
        const d = (i - (n - 1) / 2) / (n / 2), h = (i * 7 + r * 5) % 9;
        if (r + 1.2 * d * d + h * 0.05 > lim) continue;
        list.push({
          x: j.cx - R((n - 1) * 3.5) + i * 7 + (r % 2 ? 3 : 0) - 4 + (h % 3 - 1),
          y: j.bot - 8 - r * 4 + (h % 4 === 1 && r > 0 ? 1 : 0),
          r: r, flat: h % 3 === 2, key: ((i * 5 + r * 8) % 11) * 100 + r * 10 + i
        });
      }
    for (const c of list) if (c.r > 0)
      for (let v = 5; v < 9; v++) for (let u = 1; u < 8; u++) clip(c.x + u, c.y + v, GB);
    list.sort((a, b) => a.key - b.key);
    for (const c of list) {
      const sp = c.flat ? TILT : MID;
      for (let v = 0; v < 9; v++) for (let u = 0; u < 9; u++) {
        const ch = sp[v][u];
        if (ch !== ".") clip(c.x + u, c.y + v, PM[ch]);
      }
    }
  }
  // inner() draws what is falling inside, behind the front of the rim
  function jar(j, fill, inner) {
    const cx = j.cx, top = j.top, hw = j.hw, bot = j.bot, a = hw - 3;
    px.outlined(() => {
      for (let v = top + 3; v <= bot; v++) {
        const i = jarIn(j, v);
        px.rect(cx - hw + i, v, 2 * (hw - i) + 1, 1, GL[1]);
      }
      px.ellipse(cx, top, a + 0.4, 3.4, RIM[1]);
      px.rect(cx - a, top, 2 * a + 1, 4, RIM[1]);
    });
    px.ellipse(cx, top, a - 1.6, 2.4, RIM[0]);
    px.ellipse(cx, top + 1, a - 2.6, 1.4, GL[2]);
    px.rect(cx + hw - 2, top + 8, 3, bot - top - 14, GL[2]);
    pile(j, fill);
    if (inner) inner();
    // light on the glass
    const L = R((bot - top) * 0.36);
    px.rect(cx - hw + 2, top + 9, 2, L, GL[0]);
    px.rect(cx - hw + 2, top + 11 + L, 2, 2, GL[0]);
    // the front of the rim
    for (let u = -a; u <= a; u++) {
      const q = Math.sqrt(Math.max(0, 1 - (u / (a + 0.4)) * (u / (a + 0.4))));
      const z = u / (a - 1.6), qi = Math.sqrt(Math.max(0, 1 - z * z));
      const yt = Math.abs(u) > a - 2 ? top : top + Math.floor(2.4 * qi) + 1;
      const yb = top + 3 + Math.floor(3.4 * q);
      px.rect(cx + u, yt, 1, yb - yt + 1, u > a * 0.5 ? RIM[0] : RIM[1]);
      if (u < -a * 0.35 && u > -a * 0.75) px.rect(cx + u, yt, 1, yb - yt + 1, RIM[2]);
      px.set(cx + u, yt, RIM[2]);
      px.set(cx + u, yb + 1, K);
    }
  }
  // a coin on its way in: over the rim, then down inside
  function drop(j, a, c, off, fill, q) {
    const over = [j.cx + off, j.top - 4];
    if (q < 0.72) { const p = bez(a, c, over, q / 0.72); return [p[0], p[1], false]; }
    const f = (q - 0.72) / 0.28;
    return [over[0], over[1] + (levelOf(j, fill) - 1 - over[1]) * f * f, true];
  }
  function flow(n, rate, s0, path) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const p = (S - s0) * rate - i / n;
      if (p >= 0) out.push(path(i, p % 1));
    }
    return out;
  }
  // draws the jar and what is inside it; gives back what draws the coins still outside
  function jarWith(j, fill, list, big) {
    const f = big ? coin : coinM;
    jar(j, fill, () => list.forEach(p => { if (p[2]) f(p[0], p[1]); }));
    return () => list.forEach(p => { if (!p[2]) f(p[0], p[1]); });
  }

  // ---------- people ----------
  // (x, y) is the middle of the head; s skin, h hair, c clothes, k hair style, l look, m mood
  function person(x, y, o) {
    const s = o.s, h = o.h, c = o.c, l = o.l || 0, m = o.m === undefined ? 1 : o.m, k = o.k;
    if (k === "long") px.outlined(() => {
      px.ellipse(x, y - 1, 9.4, 9.4, h[0]);
      px.rect(x - 9, y, 19, 14, h[0]);
    });
    px.outlined(() => {
      px.rect(x - 2, y + 7, 5, 7, s[0]);
      px.ellipse(x, y + 19, 12.4, 8.4, c[0]);
      px.rect(x - 12, y + 19, 25, 40, c[0]);
    });
    px.ellipse(x - 2, y + 20, 10.4, 8.4, c[1]);
    px.rect(x - 12, y + 20, 21, 40, c[1]);
    px.line(x - 9, y + 15, x - 6, y + 13, c[2], 1);
    px.line(x - 10, y + 17, x - 10, y + 20, c[2], 1);
    px.ellipse(x, y + 11, 3.4, 2.4, s[0]);
    px.outlined(() => {
      if (k === "short") px.ellipse(x, y - 4, 7.4, 6.4, h[0]);
      if (k === "long") px.ellipse(x, y - 2, 8.4, 8.4, h[0]);
      if (k === "curly") for (let i = 0; i < 7; i++) {
        const a = PI + (i / 6) * PI;
        px.ellipse(R(x + 6 * Math.cos(a)), R(y - 3 + 5 * Math.sin(a)), 3.4, 3.4, h[0]);
      }
      if (k === "bald") {
        px.ellipse(x, y - 2, 6.4, 7.4, s[1]);
        px.rect(x - 7, y - 3, 3, 5, h[0]);
        px.rect(x + 5, y - 3, 3, 5, h[0]);
      }
      if (k !== "long") { px.rect(x - 8, y, 3, 4, s[1]); px.rect(x + 6, y, 3, 4, s[0]); }
      px.ellipse(x, y + 1, 6.4, 7.4, s[0]);
      px.ellipse(x - 1, y, 5.4, 6.4, s[1]);
    });
    if (k === "short") { px.rect(x - 5, y - 6, 11, 2, h[0]); px.rect(x - 6, y - 4, 2, 2, h[0]); }
    if (k === "long") { px.rect(x - 6, y - 6, 7, 3, h[0]); px.rect(x + 1, y - 6, 5, 2, h[0]); }
    if (k === "bald") { px.rect(x - 7, y - 3, 1, 4, h[1]); px.rect(x - 3, y - 7, 3, 1, s[2]); }
    else px.line(x - 5, y - 6, x - 2, y - 8, h[1], 1);
    px.rect(x - 5, y + 3, 2, 1, s[2]);
    // brows, eyes, nose, mouth
    const br = k === "bald" ? h[0] : (s === DK ? K : h[0]);
    if (m < 0) {
      px.line(x - 4 + l, y - 1, x - 2 + l, y - 2, br, 1);
      px.line(x + 2 + l, y - 2, x + 4 + l, y - 1, br, 1);
    } else {
      px.rect(x - 4 + l, y - 2, 3, 1, br);
      px.rect(x + 2 + l, y - 2, 3, 1, br);
    }
    const shut = (S + x * 0.37) % 3.7 < 0.16;
    px.rect(x - 4 + l, shut ? y + 1 : y, 2, shut ? 1 : 2, K);
    px.rect(x + 2 + l, shut ? y + 1 : y, 2, shut ? 1 : 2, K);
    px.rect(x + l, y + 2, 1, 1, s[0]);
    if (m > 0) {
      px.rect(x - 2 + l, y + 4, 5, 1, RIM[2]);
      px.rect(x - 1 + l, y + 5, 3, 1, RED[0]);
      px.set(x - 3 + l, y + 3, K); px.set(x + 3 + l, y + 3, K);
      px.set(x - 2 + l, y + 5, K); px.set(x + 2 + l, y + 5, K);
    } else if (m < 0) {
      px.rect(x - 1 + l, y + 4, 3, 1, K);
      px.set(x - 2 + l, y + 5, K); px.set(x + 2 + l, y + 5, K);
    } else px.rect(x - 1 + l, y + 5, 3, 1, K);
  }
  // shoulder, elbow, forearm, hand, and one coin held up in it
  function holdUp(x, y, d, s, c) {
    const hx = x + 13 * d;
    px.outlined(() => limb(x + 9 * d, y + 17, 4.4, x + 13 * d, y + 23, 4.2, c));
    px.outlined(() => limb(hx, y + 23, 4.2, hx, y + 10, 3.4, c));
    px.rect(hx - 3, y + 7, 7, 1, c[2]);
    px.outlined(() => limb(hx, y + 4, 2.8, hx, y + 1, 3.3, s));
    coin(hx, y - 7);
    px.outlined(() => px.rect(hx - 1, y - 2, 2, 5, s[1]));
    px.set(hx - 1, y - 2, s[2]);
  }
  // shoulder, elbow, forearm, open hand held out to the right, palm up
  function reach(x, y, s, c) {
    px.outlined(() => limb(x + 8, y + 17, 4.6, x + 13, y + 22, 4.2, c));
    px.outlined(() => limb(x + 13, y + 22, 4.2, x + 20, y + 17, 3.5, c));
    px.outlined(() => {
      limb(x + 24, y + 15, 2.8, x + 31, y + 14, 1.9, s);
      limb(x + 23, y + 14, 1.8, x + 24, y + 11, 1.3, s);
    });
    px.line(x + 26, y + 16, x + 30, y + 15, s[0], 1);
    px.line(x + 20, y + 13, x + 23, y + 18, c[2], 1);
  }
  // an open hand, palm up; its arm comes in from the right
  function palm(x, y, s, c) {
    const X = u => x + u;
    px.outlined(() => {
      limb(X(11), y + 6, 4.6, X(18), y + 8, 5.4, s);
      limb(X(9), y + 6, 4.2, X(-4), y + 5, 3.1, s);
      limb(X(-4), y + 5, 3, X(-8), y + 2, 2.3, s);
    });
    ln([X(-6), y + 5], [X(6), y + 7], s[0]);
    px.outlined(() => limb(X(13), y + 3, 2.8, X(7), y - 1, 2.3, s));
    px.outlined(() => px.poly([[X(14), y], [X(60), y - 1], [X(60), y + 20], [X(13), y + 16]], c[1]));
    px.poly([[X(14), y + 12], [X(60), y + 14], [X(60), y + 20], [X(13), y + 16]], c[0]);
    px.poly([[X(14), y], [X(17), y], [X(16), y + 16], [X(13), y + 16]], c[2]);
  }

  // ---------- houses ----------
  function roof(x, e, hw, rh, c, dx, dy, a) {
    const co = Math.cos(a || 0), si = Math.sin(a || 0);
    const P = (u, v) => [x + (dx || 0) + u * co - v * si, e + (dy || 0) + u * si + v * co];
    const W = v => hw + 3 + 6 * v / rh;
    px.outlined(() => px.poly([P(-hw - 3, 0), P(-hw + 3, -rh), P(hw - 3, -rh), P(hw + 3, 0)], c[1]));
    let n = 0;
    for (let v = -3; v > -rh + 1; v -= 3, n++) {
      ln(P(-W(v) + 1, v), P(W(v) - 1, v), c[0]);
      for (let u = -W(v) + 3 + (n % 2) * 2; u < W(v) - 1; u += 5) {
        const p = P(u, v + 1);
        px.set(R(p[0]), R(p[1]), c[0]);
      }
    }
    ln(P(-hw + 4, -rh + 1), P(hw - 4, -rh + 1), c[2]);
  }
  function chimney(x, y, h) {
    px.outlined(() => {
      px.rect(x + 1, y - 2, 3, 2, ORG);
      px.rect(x, y, 5, h, RED[0]);
    });
    px.rect(x, y, 5, 1, RED[1]);
    px.rect(x, y + 1, 1, h - 1, RED[1]);
  }
  function walls(x, g, hw, hh) {
    px.outlined(() => px.rect(x - hw, g - hh, 2 * hw + 1, hh, WALL[1]));
    px.rect(x + hw - 1, g - hh, 2, hh, WALL[0]);
    px.rect(x - hw, g - hh, 2 * hw + 1, 2, WALL[0]);
  }
  function win(x, y, w, h, c, plain) {
    px.outlined(() => px.rect(x, y, w, h, RIM[2]));
    px.rect(x + 1, y + 1, w - 2, h - 2, c);
    if (!plain) {
      px.rect(x + (w >> 1), y + 1, 1, h - 2, RIM[2]);
      px.rect(x + 1, y + (h >> 1), w - 2, 1, RIM[2]);
    }
    px.rect(x - 1, y + h, w + 2, 1, RIM[0]);
  }
  function door(x, g, w, h, c) {
    px.outlined(() => px.rect(x, g - h, w, h, c[1]));
    px.rect(x + w - 1, g - h, 1, h, c[0]);
    px.rect(x, g - h, 1, h, c[2]);
    px.rect(x + 1, g - h + 2, w - 2, 2, GL[2]);
    px.set(x + w - 2, g - (h >> 1), G);
  }

  // ---------- fire and rain ----------
  function tongue(f, k, c) {
    const w = f[2] * k, h = R(f[3] * k);
    for (let v = 0; v < h; v++) {
      const q = v / h;
      const half = w * Math.sqrt(1 - q) * (0.82 + 0.18 * Math.cos(q * 5));
      const sh = Math.sin(S * 4 + f[0] + q * 3) * q * 1.8;
      px.rect(R(f[0] + sh - half), f[1] - v, Math.max(1, R(2 * half)), 1, c);
    }
  }
  function fire(list) {
    px.outlined(() => list.forEach(f => tongue(f, 1, RED[1])));
    list.forEach(f => tongue(f, 0.76, ORG));
    list.forEach(f => tongue(f, 0.48, G));
    list.forEach(f => tongue(f, 0.24, GH));
  }
  function rain(n, x1, y1, c, clear) {
    for (let i = 0; i < n; i++) {
      const v = (i * 23 + S * 55) % (y1 + 6) - 5;
      const u = ((i * 31 + v * 0.5) % x1 + x1) % x1;
      if (clear && u > clear[0] && v < clear[1]) continue;
      px.line(R(u), R(v), R(u + 1), R(v + 3), c, 1);
    }
  }

  // ======================================================= 0
  if (scene === 0) {
    px.rect(0, 0, 107, 61, ROOM);
    px.rect(0, 53, 107, 8, ROOM1);
    const j = { cx: 48, top: 28, hw: 20, bot: 58 };
    const fill = 0.2 + 0.66 * E(0.06, 0.84);
    px.ellipse(52, 59, 23, 1.6, ROOM2);
    arrow(3, 41, "r", 22, GREEN, 4, 8);
    // a thick stream goes in
    const list = flow(9, 0.42, -3, (i, q) =>
      drop(j, [-6, 31 + (i % 2) * 2], [20, 19], (i % 3 - 1) * 6, fill, q));
    const outer = jarWith(j, fill, list);
    outer();
    // one coin now and then goes out, to somebody's hand
    if (t > 0.3) {
      const inX = 34 * (1 - E(0.3, 0.42));
      if (t > 0.6) coinM(79 + inX, 44);
      if (t > 0.42) {
        arrow(87, 36, "r", 8, RED, 1, 3);
        const q = ((S - 9.1 * 0.42) * 0.4) % 1;
        if (q < 0.8) { const p = bez([62, 25], [75, 17], [79, 43], q / 0.8); coinM(p[0], p[1]); }
      }
      palm(80 + R(inX), 46, MD, RED);
      if (t > 0.42) px.label("paid out", 94, 27);
    }
    if (t < 0.7) px.label("paid in", 13, 53);
    // the insurer's own arm comes round what is left
    if (t >= 0.7) {
      const d = R(-52 * (1 - E(0.7, 0.82)));
      px.outlined(() => px.rect(45 + d, 40, 21, 13, GREEN[0]));
      px.rect(45 + d, 40, 21, 1, GREEN[1]);
      px.rect(45 + d, 40, 1, 13, GREEN[1]);
      px.outlined(() => {
        limb(25 + d, 55, 4, 32 + d, 54, 4.2, TN);
        limb(30 + d, 52, 2.2, 36 + d, 47, 1.8, TN);
        limb(33 + d, 52, 2, 43 + d, 51, 1.8, TN);
        limb(33 + d, 55, 2, 44 + d, 54.6, 1.8, TN);
        limb(32 + d, 58, 2, 42 + d, 58, 1.8, TN);
      });
      px.line(33 + d, 53, 43 + d, 53, TN[0], 1);
      px.line(33 + d, 56, 43 + d, 56, TN[0], 1);
      px.outlined(() => px.rect(20 + d, 50, 4, 10, RIM[2]));
      px.rect(20 + d, 57, 4, 3, RIM[1]);
      px.outlined(() => limb(-40 + d, 57, 7, 15 + d, 55, 5.6, [BLACK[0], BLACK[1], RIM[0]]));
      px.set(16 + d, 58, G); px.set(13 + d, 58, G);
      if (d > -34) px.label("profit", 55 + d, 46);
    }
    return;
  }

  // ======================================================= 1
  if (scene === 1) {
    px.rect(0, 0, 107, 61, SKY);
    px.poly([[36, 28], [56, 21], [107, 19], [107, 61], [36, 61]], GREEN[2]);
    px.rect(0, 47, 107, 14, GREEN[2]);
    // smoke, then the house on fire
    for (let i = 0; i < 4; i++) {
      const q = (S * 0.14 + i / 4) % 1;
      px.ellipse(R(27 + 12 * q), R(13 - 17 * q), 3.4 + 2 * q, 2.4 + 2 * q, RIM[1]);
    }
    chimney(30, 13, 12);
    walls(19, 49, 16, 21);
    win(6, 32, 9, 9, K, true);
    win(24, 32, 9, 9, ORG);
    door(17, 49, 5, 12, BLUE);
    roof(19, 28, 16, 13, RED);
    fire([[7, 25, 5, 14], [28, 25, 5, 15], [17, 26, 8, 23]]);
    fire([[10, 40, 3, 9]]);
    // the crowd, row behind row up the hill
    const MINI = ["..hhh..", ".hhhhh.", ".hsssh.", ".sksks.", ".sssss.", "..sss..", "ccccccc", "ccccccc", "ccccccc"];
    const hs = [SK[0], BLACK[0], RIM[1], BLACK[0], ORG, SK[1], BLACK[1]];
    const ss = [SK[4], SK[1], SK[4], SK[2], SK[5], SK[3], SK[1]];
    const cs = [BLUE[1], GREEN[1], RED[1], PURP[1], G];
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 9; i++) {
        const n = i * 3 + r * 5, x = 42 + i * 8 + (r % 2) * 4;
        px.outlined(() => px.sprite(MINI, x - 3, 15 + r * 8, { h: hs[n % 7], s: ss[n % 7], k: K, c: cs[(i * 2 + r) % 5] }));
      }
    const j = { cx: 72, top: 28, hw: 14, bot: 58 };
    const fill = 0.05 + 0.85 * E(0.2, 0.86);
    px.ellipse(74, 59, 16, 1.6, GREEN[1]);
    // one coin from each of them
    const from = [[50, 20], [98, 20], [58, 28], [90, 28], [106, 28], [66, 20], [82, 20]];
    const list = flow(7, 0.4, 1.2, (i, q) => {
      const a = from[(i * 3) % 7];
      return drop(j, a, [(a[0] + 72) / 2, 13], (i % 3 - 1) * 4, fill, q);
    });
    const outer = jarWith(j, fill, list);
    outer();
    const m = t < 0.36 ? -1 : 0;
    person(44, 38, { s: MD, h: BLACK, c: RED, k: "long", l: t < 0.3 ? -1 : 1, m: m });
    person(99, 38, { s: LT, h: GREY, c: BLUE, k: "bald", l: -1, m: m });
    holdUp(44, 38, 1, MD, RED);
    holdUp(99, 38, -1, LT, BLUE);
    if (t > 0.36) px.label("a little each", 74, 8);
    return;
  }

  // ======================================================= 2
  if (scene === 2) {
    px.rect(0, 0, 107, 61, SKY);
    px.rect(0, 22, 107, 39, GREEN[2]);
    px.rect(0, 30, 75, 2, RIM[1]);
    px.rect(0, 58, 107, 3, RIM[1]);
    const FACE = [
      "..hhhh..",
      ".hhhhhh.",
      ".hssssh.",
      ".ssssss.",
      ".skssks.",
      ".ssssss.",
      ".smssms.",
      "..smms..",
      "...ss...",
      "cccccccc"];
    const who = [
      [SK[4], SK[0], GREEN[1], RED[0]], [SK[1], BLACK[0], G, K], null,
      [SK[2], BLACK[0], BLUE[1], K], [SK[5], RIM[1], RED[1], RED[0]], [SK[4], ORG, GREEN[0], RED[0]]];
    const roofs = [RED, BLUE, RED, GREEN, RED, BLUE], doors = [BLUE, RED, GREEN, RED, GREEN, RED];
    const burn = E(0.2, 0.3);
    for (let i = 0; i < 6; i++) {
      const x = 13 + (i % 3) * 24, g = i < 3 ? 30 : 59, e = g - 16;
      chimney(x + 3, e - 11, 8);
      walls(x, g, 10, 16);
      win(x - 8, e + 2, 12, 12, who[i] || burn < 0.1 ? GL[2] : K, true);
      if (who[i]) {
        const nod = Math.sin(S * 1.5 + i * 2) > 0.7 ? 1 : 0;
        px.sprite(nod ? FACE.slice(0, 9) : FACE, x - 6, e + 3 + nod,
          { h: who[i][1], s: who[i][0], k: K, m: who[i][3], c: who[i][2] });
      } else {
        px.rect(x - 3, e + 3, 1, 10, RIM[2]);
        px.rect(x - 7, e + 7, 10, 1, RIM[2]);
      }
      door(x + 6, g, 3, 11, doors[i]);
      roof(x, e, 9, 9, roofs[i]);
    }
    if (burn > 0.1) {
      fire([[54, 12, 3.6, R(9 * burn)], [68, 12, 3.6, R(9 * burn)], [61, 13, 6, R(14 * burn)]]);
      fire([[58, 26, 3, R(8 * burn)]]);
    }
    const j = { cx: 91, top: 24, hw: 13, bot: 57 };
    const fill = 0.18 + 0.7 * E(0.08, 0.84);
    px.ellipse(93, 58, 14, 1.4, RIM[0]);
    const from = [[61, 49], [37, 21], [37, 49], [13, 21], [13, 49]];
    const ctrl = [[74, 18], [70, 36], [70, 16], [62, 40], [62, 20]];
    const list = flow(5, 0.28, 0.2, (i, q) =>
      drop(j, from[i], ctrl[i], (i % 3 - 1) * 3 + 2, fill, q));
    const outer = jarWith(j, fill, list);
    outer();
    // a few go out, to the one that burns
    if (t > 0.36) {
      const q = ((S - 8.7 * 0.36) * 0.5) % 1;
      const p = bez([85, 20], [77, 11], [66, 20], q);
      coinM(p[0], p[1]);
    }
    if (t > 0.3) px.label("one claim", 90, 8);
    return;
  }

  // ======================================================= 3
  if (scene === 3) {
    // the crash
    px.rect(0, 0, 60, 32, SKY);
    px.rect(0, 26, 60, 6, RIM[0]);
    px.rect(0, 26, 60, 1, RIM[1]);
    px.outlined(() => px.rect(53, 2, 12, 26, RED[1]));
    for (let v = 5; v < 28; v += 4) {
      px.rect(53, v, 7, 1, WALL[0]);
      px.rect((v >> 2) % 2 ? 55 : 58, v - 3, 1, 3, WALL[0]);
    }
    px.line(53, 15, 56, 13, K, 1); px.line(56, 13, 57, 9, K, 1); px.line(55, 14, 58, 17, K, 1);
    for (let i = 0; i < 3; i++) {
      const q = (S * 0.28 + i / 3) % 1;
      px.ellipse(R(44 + 2 * Math.sin(i * 2 + q * 4)), R(12 - 13 * q), 1.4 + 2 * q, 1.4 + 1.6 * q, GL[0]);
    }
    const O = a => a.map(p => [p[0] + 1, p[1] + 2]);
    px.outlined(() => px.poly(O([[10, 22], [10, 15], [13, 13], [18, 8], [32, 8], [38, 14], [41, 10], [44, 14],
      [47, 12], [50, 16], [48, 18], [51, 21], [50, 23], [10, 23]]), BLUE[1]));
    px.rect(11, 22, 38, 3, BLUE[0]);
    px.rect(19, 10, 14, 1, BLUE[2]);
    px.rect(12, 17, 26, 1, BLUE[2]);
    px.poly(O([[38, 15], [41, 11], [43, 15], [41, 19]]), BLUE[0]);
    px.line(45, 17, 48, 21, BLUE[0], 1);
    px.line(42, 13, 44, 16, BLUE[2], 1);
    px.poly(O([[16, 14], [20, 10], [24, 10], [24, 14]]), K);
    px.poly(O([[26, 14], [26, 10], [31, 10], [35, 14]]), K);
    px.poly(O([[18, 13], [20, 11], [23, 11], [23, 13]]), GL[1]);
    px.poly(O([[27, 13], [27, 11], [30, 11], [32, 13]]), GL[1]);
    px.rect(26, 17, 1, 6, BLUE[0]);
    px.rect(29, 19, 3, 1, K);
    px.rect(11, 18, 2, 3, RED[1]);
    px.rect(48, 18, 2, 2, GH);
    for (const u of [19, 42]) {
      px.outlined(() => px.ellipse(u, 24, 4.4, 4.4, BLACK[0]));
      px.ellipse(u, 24, 2.4, 2.4, RIM[1]);
      px.rect(u, 24, 1, 1, RIM[0]);
    }
    // the kitchen
    px.rect(0, 31, 60, 30, WALL[1]);
    for (let v = 35; v < 42; v += 4) px.rect(29, v, 31, 1, WALL[0]);
    for (let u = 33; u < 60; u += 6) px.rect(u, 32, 1, 10, WALL[0]);
    px.outlined(() => px.rect(-2, 44, 64, 18, GREEN[1]));
    px.rect(26, 45, 1, 16, GREEN[0]);
    px.rect(27, 46, 32, 1, GREEN[2]);
    // a washing machine under the worktop
    px.outlined(() => px.rect(3, 45, 21, 17, RIM[2]));
    px.rect(22, 45, 2, 16, RIM[1]);
    px.rect(3, 47, 21, 1, RIM[1]);
    px.rect(5, 45, 4, 1, BLUE[1]);
    px.rect(19, 45, 2, 2, RIM[0]);
    px.outlined(() => px.ellipse(13, 54, 5.4, 5.4, RIM[1]));
    px.ellipse(13, 54, 3.4, 3.4, BLUE[0]);
    px.rect(11, 52, 2, 1, GL[1]);
    px.outlined(() => px.rect(-2, 42, 64, 2, SK[2]));
    px.rect(0, 42, 60, 1, SK[3]);
    px.outlined(() => {
      px.rect(49, 34, 2, 8, RIM[1]);
      px.rect(41, 33, 10, 2, RIM[1]);
      px.rect(41, 34, 2, 3, RIM[1]);
      px.rect(47, 40, 6, 2, RIM[1]);
    });
    px.rect(41, 33, 9, 1, RIM[2]);
    px.rect(49, 35, 1, 6, RIM[2]);
    px.outlined(() => px.rect(32, 42, 24, 9, RIM[2]));
    px.rect(32, 49, 24, 2, RIM[1]);
    // water: out of the tap, over the front, across the floor
    px.rect(41, 38, 2, 5, WAT);
    px.rect(41, 38, 1, 5, GL[1]);
    px.rect(33, 42, 22, 2, WAT);
    for (const b of [[34, 5], [46, 6]]) {
      px.rect(b[0], 43, b[1], 14, WAT);
      for (let v = 0; v < 3; v++) px.rect(b[0] + 1 + v % 2 * 2, 44 + (v * 4 + R(S * 6)) % 10, 1, 3, GL[1]);
    }
    for (let x = 0; x < 60; x++) {
      const y = R(55 + 0.8 * Math.sin(x * 0.32 + S * 1.8));
      px.rect(x, y, 1, 61 - y, WAT);
      px.set(x, y, GL[1]);
    }
    for (let i = 0; i < 4; i++) px.rect(4 + i * 15 + R(Math.sin(S + i)), 57 + i % 2 * 2, 5, 1, BLUE[2]);
    px.rect(0, 31, 60, 1, K);
    // the pot that pays for both
    px.rect(60, 0, 47, 61, ROOM);
    px.rect(60, 53, 47, 8, ROOM1);
    px.rect(60, 0, 1, 61, K);
    const j = { cx: 84, top: 15, hw: 19, bot: 57 };
    px.ellipse(87, 58, 17, 1.6, ROOM2);
    jar(j, 0.92 - 0.4 * E(0.18, 0.82));
    for (let i = 0; i < 8; i++) {
      const s = 0.2 + i * 0.065, f = E(s, s + 0.2);
      if (f <= 0 || f >= 1) continue;
      const p = i % 2 ? bez([76, 11], [58, 14], [38, 46], f) : bez([76, 11], [58, 2], [32, 18], f);
      coin(p[0], p[1]);
    }
    if (t > 0.5) { tick(23, 4); px.label("paid", 10, 8); }
    if (t > 0.6) { tick(23, 36); px.label("paid", 10, 37); }
    return;
  }

  // ======================================================= 4
  if (scene === 4) {
    px.rect(0, 0, 53, 61, ROOM);
    px.rect(0, 53, 53, 8, ROOM1);
    // the chart on the wall
    px.outlined(() => px.rect(3, 3, 46, 25, BLACK[1]));
    px.rect(3, 3, 46, 1, RIM[0]);
    px.rect(5, 5, 42, 21, GL[0]);
    for (let v = 10; v < 26; v += 5) px.rect(5, v, 42, 1, GL[1]);
    const P = [[8, 24], [14, 20], [19, 22], [28, 16], [33, 18], [41, 10]];
    const g = E(0.1, 0.38), L = 5 * g;
    let tip = P[0];
    if (g > 0) px.outlined(() => {
      for (let i = 0; i < 5; i++) {
        const q = Math.min(1, L - i);
        if (q <= 0) break;
        tip = [P[i][0] + (P[i + 1][0] - P[i][0]) * q, P[i][1] + (P[i + 1][1] - P[i][1]) * q];
        ln(P[i], tip, GREEN[1], 2);
      }
      if (g > 0.98) px.poly([[36, 7], [45, 6], [44, 15]], GREEN[1]);
    });
    // the jar below it, topped up by what the money earned
    const j = { cx: 19, top: 37, hw: 15, bot: 58 };
    const fill = 0.3 + 0.56 * E(0.36, 0.66);
    px.ellipse(22, 59, 16, 1.4, ROOM2);
    const list = t > 0.36 ? flow(3, 0.42, 8.5 * 0.36, (i, q) =>
      drop(j, [43, 15], [47, 30], (i - 1) * 4 + 2, fill, q)) : [];
    const outer = jarWith(j, fill, list, true);
    outer();
    const up = E(0.01, 0.1);
    if (g < 0.98) {
      if (up < 1) { const p = bez([14, 36], [8, 30], [8, 23], up); coin(p[0], p[1]); }
      else coin(tip[0], tip[1]);
    }
    px.label("invested", 17, 9);
    // two homes: high and dry on the hill, and right at the river's edge
    px.rect(53, 0, 54, 61, SKY);
    px.poly([[53, 26], [102, 26], [107, 30], [107, 61], [53, 61]], GREEN[1]);
    px.rect(53, 26, 49, 1, GREEN[2]);
    px.poly([[53, 47], [70, 44], [107, 42], [107, 61], [53, 61]], GREEN[2]);
    px.poly([[53, 57], [70, 56], [82, 52], [98, 50], [102, 45], [107, 43], [107, 61], [53, 61]], WAT);
    const home = (g0, c, d) => {
      chimney(97, g0 - 23, 8);
      walls(93, g0, 9, 14);
      win(86, g0 - 10, 7, 7, GL[2]);
      door(96, g0, 5, 11, d);
      roof(93, g0 - 14, 9, 8, c);
    };
    home(26, RED, GREEN);
    home(57, BLUE, RED);
    // the river laps at the door
    for (let x = 53; x < 107; x++) {
      const base = x < 80 ? 57 : 55;
      const y = R(base + 0.8 * Math.sin(x * 0.4 + S * 2));
      px.rect(x, y, 1, 61 - y, WAT);
      px.set(x, y, GL[1]);
    }
    for (let i = 0; i < 4; i++) px.rect(58 + i * 13 + R(Math.sin(S * 1.2 + i * 2)), 59, 5, 1, BLUE[2]);
    for (let i = 0; i < 2; i++) px.rect(104 + R(Math.sin(S * 1.2 + i * 2)), 47 + i * 4, 3, 1, GL[1]);
    // one coin from the dry house, five from the one by the river
    const put = (x, y, s) => { const f = E(s, s + 0.06); if (f > 0) coinM(x, y - 8 * (1 - f)); };
    put(70, 21, 0.5);
    [[59, 51], [67, 51], [75, 51], [63, 43], [71, 43]].forEach((p, i) => put(p[0], p[1], 0.56 + i * 0.05));
    px.rect(53, 0, 1, 61, K);
    if (t > 0.64) px.label("pays more", 67, 33);
    return;
  }

  // ======================================================= 5
  if (scene === 5) {
    px.rect(0, 0, 107, 61, "#46546f");
    px.rect(0, 54, 107, 7, GREEN[0]);
    const dr = R(Math.sin(S * 0.7));
    px.outlined(() => {
      for (const c of [[4, 1, 14, 9], [22, 0, 15, 11], [42, 1, 14, 9], [57, -1, 10, 7]])
        px.ellipse(c[0] + dr, c[1], c[2] + 0.4, c[3] + 0.4, RIM[0]);
    });
    for (const c of [[4, -2, 12, 7], [22, -3, 12, 9], [41, -2, 11, 7]])
      px.ellipse(c[0] + dr, c[1], c[2] + 0.4, c[3] + 0.4, RIM[1]);
    rain(34, 107, 56, GL[2], [64, 15]);
    for (const [i, x] of [16, 47].entries()) {
      const e = 39, lift = E(0.17 + i * 0.12, 0.42 + i * 0.12);
      // the dark loft and its timbers, bare once the roof has gone
      px.outlined(() => px.poly([[x - 12, e], [x - 8, e - 7], [x + 8, e - 7], [x + 12, e]], BLACK[0]));
      for (const u of [-10, -5, 0, 5, 10]) px.line(x + u, e - 1, x + R(u * 0.75), e - 7, SK[2], 2);
      px.rect(x - 8, e - 7, 17, 1, SK[3]);
      walls(x, 57, 12, 18);
      win(x - 10, e + 5, 9, 8, K);
      door(x + 3, 57, 6, 13, i ? BLUE : GREEN);
      const sw = Math.sin(S * 1.7 + i * 2) * lift;
      roof(x, e, 12, 10, RED, (1 + i * 3) * lift + sw, (-11 - i * 3) * lift + sw, 0.24 * lift + 0.04 * sw);
    }
    // loose tiles carried off by the wind
    if (t > 0.3) for (let i = 0; i < 3; i++) {
      const q = (S * 0.3 + i / 3) % 1;
      const x = R(8 + 54 * q), y = R(30 + i * 4 - 9 * Math.sin(PI * q));
      px.outlined(() => px.rect(x, y, 4, 3, RED[1]));
      px.rect(x, y, 4, 1, RED[2]);
    }
    const f = E(0.2, 0.86), j = { cx: 86, top: 20, hw: 17, bot: 57 };
    px.ellipse(88, 58, 16, 1.4, ROOM2);
    jar(j, 0.94 - 0.82 * f);
    // the mark the pile must stay above
    for (let u = 66; u <= 106; u++) if ((u - 66) % 6 < 4) px.rect(u, 41, 1, 2, RED[0]);
    if (f > 0.02 && f < 0.99) for (let i = 0; i < 6; i++) {
      const a = (S - 6.3 * 0.2) * 0.62 - i / 6;
      if (a < 0) continue;
      const q = a % 1;
      const p = i % 2 ? bez([78, 16], [62, 8], [47, 40], q) : bez([78, 16], [40, 2], [16, 40], q);
      coin(p[0], p[1]);
    }
    if (f > 0.78) arrow(86, 30, "d", 18, RED, 1, 5);
    if (f < 0.5) px.label("profit", 86, 8);
    if (f > 0.78) px.label("a loss", 86, 8);
    return;
  }

  // ======================================================= 6
  px.rect(0, 0, 107, 61, SKY);
  px.rect(0, 52, 107, 9, GREEN[2]);
  const bad = E(0.5, 0.62), mend = E(0.74, 0.87);
  // your house
  chimney(29, 5, 10);
  walls(19, 63, 18, 36);
  win(15, 32, 9, 9, GL[2]);
  roof(19, 27, 18, 18, RED);
  if (bad > 0) {
    // a hole torn in the tiles, with the timbers showing
    const n = R(11 * bad), wob = [2, 0, 1, 0, 2, 1, 0, 1, 0, 2, 3];
    for (let v = 0; v < n; v++) px.rect(7 + wob[v], 13 + v, 17 - wob[v] - wob[(v + 4) % 11], 1, K);
    if (n > 8) for (const u of [11, 17]) { px.rect(u, 13, 2, 10, SK[2]); px.rect(u, 13, 1, 10, SK[3]); }
    // new tiles go on from the bottom up
    const m = R(11 * mend);
    for (let y = 23; y > 23 - m; y--) {
      px.rect(7, y, 17, 1, y % 3 === 0 ? RED[1] : RED[2]);
      if (y % 3 === 1) for (let u = 9 + (Math.floor(y / 3) % 2) * 2; u < 23; u += 5) px.set(u, y, RED[1]);
    }
    // the old tiles come down
    if (bad < 1) for (let i = 0; i < 4; i++) {
      const x = R(8 + i * 5 - 5 * bad), y = R(21 + i % 2 * 4 + 34 * bad * bad);
      px.outlined(() => px.rect(x, y, 4, 3, RED[1]));
      px.rect(x, y, 4, 1, RED[2]);
    }
  }
  // the storm comes over, and goes
  const cy = R(-18 + 18 * E(0.42, 0.5) - 18 * E(0.76, 0.88));
  if (t > 0.48 && t < 0.8) rain(16, 48, 24, BLUE[1]);
  if (cy > -17) {
    px.outlined(() => {
      for (const c of [[4, 0, 12, 6], [20, 0, 12, 8], [36, 0, 12, 6]])
        px.ellipse(c[0], c[1] + cy, c[2] + 0.4, c[3] + 0.4, RIM[0]);
    });
    for (const c of [[3, -2, 10, 5], [19, -2, 10, 7], [35, -2, 10, 5]])
      px.ellipse(c[0], c[1] + cy, c[2] + 0.4, c[3] + 0.4, RIM[1]);
  }
  if (mend > 0.04) {
    // the ladder of whoever is mending it
    px.outlined(() => {
      px.line(1, 61, 4, 23, SK[3], 1);
      px.line(9, 61, 12, 23, SK[3], 1);
      for (let i = 0; i < 6; i++) px.rect(R(1.5 + i * 0.47), 56 - i * 6, 8, 1, SK[3]);
    });
  }
  // everybody else, behind the jar they share
  const nm = bad > 0.5 && mend < 0.3 ? 0 : 1;
  person(79, 24, { s: LT, h: GREY, c: BLUE, k: "bald", l: -1, m: nm });
  person(99, 25, { s: DK, h: BLACK, c: PURP, k: "curly", l: -1, m: nm });
  const j = { cx: 85, top: 34, hw: 14, bot: 59 };
  px.ellipse(87, 60, 15, 1.4, GREEN[1]);
  const give = E(0.05, 0.26), first = [];
  if (give > 0 && give < 1) first.push(drop(j, [65, 44], [62, 27], -10, 0.8, give));
  const outer = jarWith(j, 0.84 - 0.24 * E(0.68, 0.86), first, true);
  // you
  person(36, 37, { s: MD, h: BLACK, c: RED, k: "long", l: 1, m: bad > 0.3 && mend < 0.4 ? -1 : 1 });
  reach(36, 37, MD, RED);
  if (give <= 0 || t > 0.78) coin(65, 44);
  if (t > 0.66) for (let i = 0; i < 2; i++) {
    const a = (S - 8.7 * 0.66) * 0.6 - i / 2;
    if (a < 0) continue;
    const p = bez([74, 36], [62, 27], [61, 43], a % 1);
    coin(p[0], p[1]);
  }
  outer();
  if (t > 0.3) px.label("everyone's pot", 84, 8);
  if (t > 0.1) px.label("you", 20, 50);
}
