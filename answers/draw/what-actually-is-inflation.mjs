// "What actually is inflation?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'What actually is inflation?', title = 'INFLATION';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Inflation is prices generally rising over time. Each coin then buys less than it did before.',
  'It isn\'t one bus fare going up. It\'s most everyday things, food, rent and haircuts, creeping up together.',
  'It happens when demand chases too few goods. Sellers can charge more, and higher costs push prices up again.',
  'Think of a market where every stall has a queue like this one. When everyone tries to buy more than there is, prices rise all round.',
  'People measure it with a basket of everyday goods. If that basket costs more this year, inflation is shown.',
  'If your pay stays still, you\'re poorer in real terms. Savings sitting idle shrink in what they can buy.',
  'So watch whether pay and savings keep up. That\'s the bit of inflation that touches your kitchen table.'
];
export const seconds = [5.5, 6.4, 7, 6.6, 6.2, 6.7, 5.4];

export function draw(scene, t, px) {
  const K = "#1a1a24", WH = "#ffffff", S = px.seconds || 0;
  const R = Math.round, E = (a, b) => px.ease(a, b);
  // every ramp runs shade, base, light
  const BR = ["#6a3d26", "#935c3a", "#b57a50"];
  const PA = ["#cf9272", "#f2c4a0", "#ffe0c8"];
  const TN = ["#a86f48", "#d69c6e", "#efc096"];
  const DS = ["#3f2418", "#633a26", "#85543a"];
  const BLK = ["#241a1c", "#3a2823", "#664a3e"];
  const GREY = ["#8a92a2", "#c3c9d3", "#ffffff"];
  const WOOD = ["#7d4a28", "#a96d3c", "#cf9a60"];
  const ORG = ["#b8501c", "#e8792f", "#ffab66"];
  const PUR = ["#553c86", "#7d5bb5", "#a98bd8"];
  const TEA = ["#2b6b60", "#3f9482", "#8fd6c4"];
  const RED = ["#9c2b30", "#d8433e", "#f07c68"];
  const BLU = ["#2b4f8a", "#3f6fb5", "#7aa3ea"];
  const GO = ["#b07c1e", "#e6b23a", "#ffe08a"];
  const CR = ["#a8642a", "#dc9848", "#f6cd86"], CRM = "#fbe9bd";
  const ST = ["#76838f", "#aab5c2", "#e2e8ee"];
  const BK = ["#6b4120", "#9a6532", "#c98f50", "#ecc080"], DG = BK[0];
  const PIG = ["#c46f82", "#ef9fae", "#ffd0d8"];
  const DK = "#2b303b", GRN = "#3fae5a", GHOST = "#8fc4bf";
  const W0 = "#2f6a70", W1 = "#3a7a7e", W2 = "#285d64";

  // ---------- small tools ----------
  const sup = (u, n) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), n)), 1 / n);
  const blink = ph => t < 0.8 && ((S + ph) % 3.1) < 0.2;
  function rr(x, y, w, h, r, c) {
    for (let i = 0; i < r; i++) {
      const q = r - i - 0.5, ins = R(r - Math.sqrt(r * r - q * q));
      px.rect(x + ins, y + i, w - 2 * ins, 1, c);
      px.rect(x + ins, y + h - 1 - i, w - 2 * ins, 1, c);
    }
    px.rect(x, y + r, w, h - 2 * r, c);
  }
  function cap(x0, y0, r0, x1, y1, r1, c) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = -dy / L, ny = dx / L;
    px.ellipse(x0, y0, r0, r0, c);
    px.ellipse(x1, y1, r1, r1, c);
    px.poly([[x0 + nx * r0, y0 + ny * r0], [x1 + nx * r1, y1 + ny * r1],
      [x1 - nx * r1, y1 - ny * r1], [x0 - nx * r0, y0 - ny * r0]], c);
  }
  // a rounded limb: shade below, base, light along the upper side
  function limb(x0, y0, r0, x1, y1, r1, k) {
    cap(x0, y0, r0, x1, y1, r1, k[0]);
    cap(x0 - 0.4, y0 - 0.8, r0 - 0.8, x1 - 0.4, y1 - 0.8, r1 - 0.8, k[1]);
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
    let ux = -dy / L, uy = dx / L;
    if (uy > 0.05 || (Math.abs(uy) <= 0.05 && ux > 0)) { ux = -ux; uy = -uy; }
    px.line(R(x0 + ux * r0 * 0.55), R(y0 + uy * r0 * 0.55),
      R(x1 + ux * r1 * 0.55), R(y1 + uy * r1 * 0.55), k[2], 1);
  }
  function ball(cx, cy, rx, ry, k) {
    px.ellipse(cx, cy, rx, ry, k[0]);
    px.ellipse(cx - 0.7, cy - 0.7, rx - 0.9, ry - 0.9, k[1]);
    px.ellipse(cx - rx * 0.36, cy - ry * 0.42, rx * 0.34, ry * 0.26, k[2]);
  }
  function ring(cx, cy, r, c, half) {
    for (let y = Math.floor(cy - r - 2); y <= cy + r + 2; y++)
      for (let x = Math.floor(cx - r - 2); x <= cx + r + 2; x++) {
        const d = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
        if (Math.abs(d - r) < half) px.set(x, y, c);
      }
  }
  const crease = (x0, y0, x1, y1, c) => px.line(R(x0), R(y0), R(x1), R(y1), c, 1);
  // the one kind of mark: a straight red arrow pointing up
  function arrow(x, y0, y1) {
    y1 = R(y1);
    if (y0 - y1 < 6) return;
    px.outlined(() => {
      px.rect(x - 1, y1, 2, y0 - y1, RED[1]);
      px.rect(x - 2, y1 + 1, 4, 1, RED[1]);
      px.rect(x - 3, y1 + 2, 6, 1, RED[1]);
    });
  }
  const NUM = {
    "£": ["011", "010", "111", "010", "111"], 0: ["111", "101", "101", "101", "111"],
    1: ["010", "110", "010", "010", "111"], 2: ["111", "001", "111", "100", "111"],
    3: ["111", "001", "011", "001", "111"], 4: ["101", "101", "111", "001", "001"],
    5: ["111", "100", "111", "001", "111"]
  };
  function num(str, x, y, k, c) {
    const a = String(str).split("");
    a.forEach((q, i) => NUM[q].forEach((row, v) => {
      for (let u = 0; u < 3; u++)
        if (row[u] === "1") px.rect(x + (i * 4 + u) * k, y + v * k, k, k, c);
    }));
  }

  // ---------- people ----------
  // head and shoulders; (x, y) the middle of the head, w half its width
  function head(x, y, w, o) {
    x = R(x); y = R(y);
    const s = o.skin, hr = o.hair, st = o.style, tn = o.turn || 0, big = w >= 10;
    const h = R(w * 1.12), fx = x + R(tn * w * 0.28);
    const wrap = st === "long" || st === "scarf";
    if (wrap) px.outlined(() => {
      const q = w + 2, end = y + h + (st === "long" ? 7 : 3);
      for (let d = -q; d <= q; d++) {
        const top = R(y - (h + 2) * sup(d / (q + 0.5), 2.4));
        const low = end - (Math.abs(d) > q - 2 ? 2 : 0);
        px.rect(x + d, top, 1, low - top, d > w * 0.4 ? hr[0] : hr[1]);
      }
    });
    if (st === "bun") px.outlined(() => ball(x - tn * 3, y - h - 3, 4, 3.5, hr));
    if (st === "afro") px.outlined(() => ball(x - tn * 2, y - 4, w + 4, h + 2, hr));
    if (o.top) {
      const c = o.top, ty = y + h + 1, q = o.hw || R(w * 1.65), a = R(w * 0.45);
      px.outlined(() => px.rect(x - a + 1, y + h - 3, 2 * a - 1, 7, s[0]));
      px.outlined(() => {
        px.poly([[x - a, ty + 1], [x + a, ty + 1], [x + q - 3, ty + 4], [x + q, ty + 9], [x + q + 1, 68],
          [x - q - 1, 68], [x - q, ty + 9], [x - q + 3, ty + 4]], c[1]);
        px.poly([[x + q - 5, ty + 5], [x + q - 2, ty + 5], [x + q, ty + 9], [x + q + 1, 68], [x + q - 6, 68]], c[0]);
      });
      crease(x - q + 4, ty + 5, x - a - 1, ty + 3, c[2]);
      crease(x - q + 2, ty + 7, x - q + 1, ty + 16, c[2]);
      crease(x - q + 3, ty + 7, x - q + 2, ty + 14, c[2]);
      crease(x - q * 0.55, ty + 10, x - q * 0.6, ty + 20, c[0]);
      crease(x + q * 0.35, ty + 9, x + q * 0.15, ty + 15, c[0]);
      px.poly([[x - a - 1, ty], [x + a + 1, ty], [x + a - 1, ty + 4], [x - a + 1, ty + 4]], c[0]);
      px.poly([[x - a, ty], [x + a, ty], [x + a - 2, ty + 2], [x - a + 2, ty + 2]], s[0]);
      if (st === "scarf") px.outlined(() => ball(x, ty + 1, w * 0.8, 4, hr));
    }
    // the face
    px.outlined(() => {
      if (!wrap && st !== "afro") {
        if (tn < 0.95 && tn > -0.3) px.ellipse(x - w, y + 1, 2, 3, s[1]);
        if (tn < 0.3) px.ellipse(x + w, y + 1, 2, 3, s[0]);
      }
      for (let v = -h; v <= h; v++) {
        const q = v / (h + 0.5);
        let a = w * sup(q, 2.5);
        if (v > 0) a *= 1 - 0.2 * q * q;
        const l = R(a), sw = Math.min(l, R(w * 0.28));
        const beard = o.beard && v > h * 0.4;
        px.rect(x - l, y + v, 2 * l + 1, 1, beard ? hr[1] : s[1]);
        px.rect(x + l - sw + 1, y + v, sw, 1, beard ? hr[0] : s[0]);
        if (v >= h - 1) px.rect(x - l + 1, y + v, 2 * l, 1, beard ? hr[0] : s[0]);
      }
    });
    if (!wrap && st !== "afro" && tn > -0.3) px.rect(x - w - 1, y, 1, 3, s[0]);
    // light on the cheek
    px.ellipse(x - w * 0.55 + tn, y + h * (o.beard ? 0.2 : 0.38), w * 0.2, h * 0.12, s[2]);
    // the hair in front, its lower edge cut differently for each style
    const ow = w + (wrap || st === "afro" ? 2 : 1), oh = h + 2;
    const line = u => {
      const v = u - tn * 0.25, side = Math.abs(u) > 0.84;
      let q;
      if (st === "long") q = -0.86 + 0.8 * Math.pow(Math.abs(v), 1.6) + (side ? 0.25 : 0);
      else if (st === "crop") q = -0.56 - 0.12 * (v + 1) + (side ? 0.45 : 0);
      else if (st === "scarf") q = -0.66 + 0.5 * Math.pow(Math.abs(v), 4) + (side ? 1.1 : 0);
      else q = -0.68 + 0.4 * Math.pow(Math.abs(v), 4) + (side ? 0.35 : 0);
      return Math.min(0.8, q);
    };
    const topAt = d => R(y - oh * sup(d / (ow + 0.5), 2.4));
    px.outlined(() => {
      for (let d = -ow; d <= ow; d++) {
        const top = topAt(d), low = R(y + h * line(d / ow));
        if (low >= top) px.rect(x + d, top, 1, low - top + 1, d > ow * 0.42 ? hr[0] : hr[1]);
      }
    });
    for (let d = -R(ow * 0.62); d <= -1; d++) {
      const mid = d > -ow * 0.5 && d < -ow * 0.18;
      px.rect(x + d, topAt(d) + 2, 1, mid ? 2 : 1, hr[2]);
    }
    // eyes, brows, nose and mouth, all moved round with the turn of the head
    const ew = big ? 5 : w >= 8 ? 4 : 3, g = big ? 2 : 1;
    const eh = (big ? 4 : 3) + (o.wide ? 1 : 0), ey = y - 1 - (o.wide ? 1 : 0);
    const look = o.look || [0, 0], bc = o.brow || (st === "scarf" ? K : hr[1]);
    for (let e = 0; e < 2; e++) {
      const far = (e === 1 && tn > 0.3) || (e === 0 && tn < -0.3);
      const q = far ? ew - 1 : ew;
      const x0 = e ? fx + g + 1 : fx - g - q, y0 = ey + (e ? (o.tip || 0) : 0);
      if (o.shut) px.rect(x0, y0 + eh - 2, q, 1, K);
      else {
        px.rect(x0, y0, q, eh, WH);
        if (big) px.rect(x0, y0 - 1, q, 1, K);
        const pw = Math.max(2, q - 2), ph = Math.abs(look[1]) > 0.3 ? eh - 1 : eh;
        const ex = x0 + R((q - pw) * (1 + look[0]) / 2), py = look[1] > 0.3 ? y0 + 1 : y0;
        px.rect(ex, py, pw, ph, K);
        if (pw > 2) px.set(ex, py, WH);
      }
      const by = y0 - (big ? 3 : 2) - (o.brows === "up" ? 1 : 0);
      if (o.brows === "worry") {
        if (e) { px.rect(x0, by - 1, 2, 1, bc); px.rect(x0 + 2, by, q - 2, 1, bc); }
        else { px.rect(x0, by, q - 2, 1, bc); px.rect(x0 + q - 2, by - 1, 2, 1, bc); }
      } else px.rect(x0, by, q, 1, bc);
    }
    const ny = y + (big ? 4 : 3), nx = fx + R(tn * 1.4), my = ny + 3, mx = fx + R(tn);
    px.rect(nx - 1, ny, 3, 1, s[0]);
    if (big) { px.rect(nx + 1, ny - 2, 1, 2, s[0]); px.set(nx, ny - 1, s[2]); }
    const mw = big ? 3 : 2, m = o.mouth || "flat";
    if (m === "oh") {
      px.rect(mx - 1, my - 1, 3, big ? 4 : 3, K);
      if (big) px.rect(mx - 2, my, 5, 2, K);
      px.rect(mx - (big ? 1 : 0), my + 1, big ? 3 : 1, 1, RED[1]);
    } else {
      px.rect(mx - mw + 1, my, 2 * mw - 1, 1, K);
      if (m === "smile") { px.set(mx - mw, my - 1, K); px.set(mx + mw, my - 1, K); }
      if (m === "sad") { px.set(mx - mw, my + 1, K); px.set(mx + mw, my + 1, K); }
      if (big) px.rect(mx - 1, my + 2, 3, 1, s[0]);
    }
  }
  const woman = (x, y, w, o) => head(x, y, w, Object.assign(
    { style: "long", skin: BR, hair: BLK, top: ORG, turn: 0.5 }, o));

  // forearms folded on the table, one hand laid over the other sleeve
  function folded(cx, y, q, s, c) {
    px.outlined(() => limb(cx + q, y, 5, cx, y + 1.5, 4.4, c));
    crease(cx + q - 1, y - 2, cx + q - 3, y + 1, c[0]);
    crease(cx + q + 2, y, cx + q, y + 3, c[0]);
    px.outlined(() => limb(cx - q, y + 0.5, 5, cx + q * 0.3, y - 0.5, 4.2, c));
    crease(cx - q + 1, y - 1, cx - q + 4, y + 2, c[0]);
    crease(cx - q + 5, y - 1, cx - q + 7, y + 1, c[0]);
    const hx = R(cx + q * 0.3) + 2, len = [6, 7, 7, 5];
    px.outlined(() => {
      for (let i = 0; i < 4; i++) {
        px.rect(hx, y - 4 + i * 2, len[i], 1, s[1]);
        px.rect(hx, y - 3 + i * 2, len[i], 1, s[0]);
      }
    });
    for (let i = 0; i < 4; i++) px.rect(hx + 2, y - 4 + i * 2, 2, 1, s[2]);
    px.outlined(() => {
      px.rect(hx - 3, y - 5, 3, 9, c[2]);
      px.rect(hx - 3, y + 1, 3, 3, c[1]);
    });
  }
  // an arm from the left edge with a banknote between thumb and fingers
  function noteHand(x, y, s, c) {
    x = R(x); y = R(y);
    px.outlined(() => limb(-14, y + 11, 6.5, x - 12, y + 3, 5.5, c));
    crease(x - 16, y + 1, x - 18, y + 7, c[0]);
    crease(x - 23, y + 3, x - 26, y + 9, c[0]);
    crease(x - 20, y + 7, x - 17, y + 8, c[0]);
    // the first finger behind the note, the others curled below it
    px.outlined(() => limb(x, y - 2.5, 3, x + 11, y - 3.6, 2.4, s));
    px.outlined(() => limb(x - 1, y + 5, 3, x + 7, y + 6.6, 2.4, s));
    px.outlined(() => px.poly([[x + 5, y - 3], [x + 20, y - 5], [x + 21, y + 3], [x + 6, y + 5]], TEA[2]));
    crease(x + 7, y - 3, x + 19, y - 4, WH);
    crease(x + 8, y + 4, x + 20, y + 2, TEA[1]);
    num("£", x + 15, y - 3, 1, TEA[0]);
    px.outlined(() => {
      ball(x - 2, y + 1, 6, 5.4, s);
      limb(x + 1, y + 1.6, 2.9, x + 9, y + 0.8, 2.4, s);
    });
    px.rect(x + 8, y - 1, 3, 2, s[2]);
    crease(x + 4, y + 1, x + 4, y + 3, s[0]);
    crease(x - 1, y + 4, x + 2, y + 5, s[0]);
    px.outlined(() => {
      px.poly([[x - 12, y - 3], [x - 7, y - 4], [x - 6, y + 7], [x - 11, y + 8]], c[1]);
      px.poly([[x - 12, y - 3], [x - 9, y - 4], [x - 8, y + 4], [x - 11, y + 5]], c[2]);
      px.poly([[x - 11, y + 5], [x - 6, y + 4], [x - 6, y + 7], [x - 11, y + 8]], c[0]);
    });
  }

  // ---------- things ----------
  // the twelve-sided pound: a gold rim, a silver middle
  function pound(x, y, r) {
    const gon = (cx, cy, q, c) => {
      const p = [];
      for (let i = 0; i < 12; i++) {
        const a = (i + 0.5) * Math.PI / 6;
        p.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]);
      }
      px.poly(p, c);
    };
    px.outlined(() => gon(x, y, r + 0.6, GO[0]));
    gon(x - 0.6, y - 0.6, r - 0.2, GO[2]);
    gon(x + 0.3, y + 0.3, r - 0.6, GO[1]);
    if (r < 8) {
      px.ellipse(x, y, r - 1.9, r - 1.9, ST[2]);
      num("£", R(x) - 1, R(y) - 2, 1, K);
      return;
    }
    px.ellipse(x, y, r - 2.2, r - 2.2, ST[0]);
    px.ellipse(x + 0.3, y + 0.3, r - 2.8, r - 2.8, ST[1]);
    px.ellipse(x - 1.2, y - 1.4, r - 4.8, r - 4.8, ST[2]);
    px.sprite([
      "..ggg...gg.",
      ".gg..g.ggg.",
      ".gg.....gg.",
      "gggg....gg.",
      ".gg.....gg.",
      ".gg.....gg.",
      "gggggg.gggg"], R(x) - 5, R(y) - 4, { g: K });
  }
  // a pile of pounds with milled edges; things stand on it at pileTop
  const pileTop = (base, n) => base - 3 * n - 1;
  function pile(cx, base, n, r) {
    const off = [0, 1, 0, -1, 0, 1, -1, 0, 0];
    px.outlined(() => {
      for (let i = 0; i < n; i++) {
        const y = base - 3 * (i + 1), x = cx + (i === n - 1 ? 0 : off[i % 9]);
        px.rect(x - r, y, 2 * r + 1, 2, GO[1]);
        px.rect(x - r + 1, y, 4, 2, GO[2]);
        for (let d = -r + 2; d < r - 3; d += 2) px.set(x + d, y + 1, d < -r + 5 ? GO[1] : GO[0]);
        px.rect(x + r - 3, y, 4, 2, GO[0]);
        px.rect(x - r, y + 2, 2 * r + 1, 1, DG);
      }
      const y = base - 3 * n;
      px.rect(cx - r, y - 1, 2 * r + 1, 1, GO[1]);
      px.ellipse(cx, y - 1, r, 2.4, GO[2]);
      px.ellipse(cx, y - 1, r - 3, 1.4, ST[2]);
    });
  }
  // a baker's loaf, flat below, round above, with cuts in its crust
  function loaf(x, y, hw, hh) {
    px.outlined(() => {
      for (let d = -hw; d <= hw; d++) {
        const top = R(y - hh * sup(d / (hw + 0.6), 2.3)), low = Math.max(top, y - R(hh * 0.22));
        px.rect(x + d, top, 1, y - top, d > hw * 0.62 ? CR[0] : CR[1]);
        px.rect(x + d, low, 1, y - low, CR[0]);
      }
    });
    const cuts = hw > 7 ? [-1, 0, 1] : [-0.8, 0.5];
    for (const i of cuts) {
      const u = x + i * hw * 0.5;
      if (hw > 7) crease(u, y - hh * 0.8, u + hw * 0.2, y - hh * 0.4, CR[0]);
      px.line(R(u - 1), R(y - hh * 0.8), R(u - 1 + hw * 0.2), R(y - hh * 0.4), CR[2], hw > 9 ? 2 : 1);
    }
    if (hw > 7) crease(x - hw * 0.8, y - hh * 0.55, x - hw * 0.65, y - hh * 0.72, CR[2]);
  }
  // the shopping; y is the rim of the basket it stands in
  function milk(x, y, k) {
    const cw = R(10 * k), cx = R(x - 18 * k), cy = R(y - 15 * k), ch = R(18 * k), a = R(3 * k);
    px.outlined(() => {
      px.rect(cx, cy, cw, ch, WH);
      px.poly([[cx, cy], [cx + 2 * k, cy - 5 * k], [cx + cw - 1 - 2 * k, cy - 5 * k], [cx + cw - 1, cy]], ST[2]);
      px.rect(cx + a, cy - R(7 * k), cw - 2 * a, Math.max(1, R(2 * k)), BLU[1]);
    });
    px.rect(cx, R(y - 11 * k), cw, Math.max(2, R(5 * k)), BLU[1]);
    const e = Math.max(1, R(2 * k));
    px.rect(cx + cw - e, cy, e, R(4 * k), ST[2]);
    px.rect(cx + cw - e, R(y - 6 * k) + 1, e, R(8 * k), ST[2]);
  }
  function apple(x, y, k) {
    px.outlined(() => ball(x + 14 * k, y - 3 * k, 6 * k, 5.6 * k, RED));
    px.rect(R(x + 11 * k), R(y - 6 * k), Math.max(1, R(2 * k)), Math.max(1, R(1.6 * k)), WH);
    px.rect(R(x + 14 * k), R(y - 10 * k), 1, R(3 * k), WOOD[0]);
    px.rect(R(x + 14 * k) + 1, R(y - 10 * k), Math.max(2, R(3 * k)), Math.max(1, R(1.6 * k)), GRN);
  }
  const breadIn = (x, y, k) => loaf(R(x + k), R(y + 2), R(11 * k), R(14 * k));
  function goods(x, y, k) {
    milk(x, y, k);
    if (k > 0.8) px.outlined(() => {
      limb(x + 7, y - 13, 2, x + 15, y - 14, 2.8, GO);
      limb(x + 15, y - 14, 2.8, x + 21, y - 7, 2.4, GO);
      px.rect(R(x + 5), R(y - 15), 2, 3, WOOD[0]);
    });
    breadIn(x, y, k);
    apple(x, y, k);
  }
  // the places left empty by what is gone
  function ghostMilk(x, y, k) {
    const cw = R(10 * k), cx = R(x - 18 * k), top = R(y - 21 * k);
    for (let v = top + 3; v < y; v++) if ((v - top) % 4 < 2) { px.set(cx - 1, v, GHOST); px.set(cx + cw, v, GHOST); }
    px.set(cx, top + 1, GHOST); px.set(cx + cw - 1, top + 1, GHOST);
    px.rect(cx + 2, top, 2, 1, GHOST); px.rect(cx + cw - 3, top, 1, 1, GHOST);
  }
  function ghostApple(x, y, k) {
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12;
      if (i % 3 && Math.sin(a) < 0.5) px.set(R(x + 14 * k + 6.6 * k * Math.cos(a)), R(y - 3 * k + 6.4 * k * Math.sin(a)), GHOST);
    }
  }
  // the woven basket itself, standing at y
  function weave(x, y, hw, hh) {
    x = R(x); y = R(y);
    px.outlined(() => {
      for (let r = 0; r < hh; r++) {
        const half = r < 2 ? hw + 1 : R(hw - hw * 0.2 * r / hh);
        for (let d = -half; d <= half; d++) {
          let c;
          if (r < 2) c = (d + r + 300) % 4 < 2 ? BK[3] : BK[2];
          else {
            const b = Math.floor((r - 2) / 3), q = (r - 2) % 3, m = (d + (b % 2) * 3 + 300) % 6;
            c = q === 2 || m === 0 ? BK[0] : m < 4 && q === 0 ? BK[3] : BK[2];
          }
          if (d > half * 0.5) c = c === BK[3] ? BK[2] : c === BK[2] ? BK[1] : c;
          px.set(x + d, y - hh + r, c);
        }
      }
    });
  }
  function basket(x, y, hw, hh, k) {
    goods(R(x), R(y) - hh, k);
    weave(x, y, hw, hh);
  }
  // a china pig, d = 1 looks right, -1 looks left; feet at y
  function pig(x, y, k, d) {
    px.outlined(() => {
      for (const u of [-7, 6]) px.rect(R(x + d * u * k - 1.8 * k), R(y - 4 * k), Math.max(2, R(3.8 * k)), R(4 * k), PIG[0]);
      ball(x, y - 10 * k, 12 * k, 8 * k, PIG);
      px.poly([[x + d * 3 * k, y - 16 * k], [x + d * 8 * k, y - 21 * k], [x + d * 10 * k, y - 14 * k]], PIG[0]);
      px.ellipse(x + d * 11.5 * k, y - 8.5 * k, 3.2 * k, 3.4 * k, PIG[2]);
    });
    const e = k > 0.6 ? 2 : 1;
    px.rect(R(x + d * 6.5 * k), R(y - 12 * k), e, e, K);
    px.rect(R(x + d * 11 * k), R(y - 9 * k), 1, e, PIG[0]);
    px.rect(R(x + d * 13 * k), R(y - 9 * k), 1, e, PIG[0]);
    px.rect(R(x - 4 * k), R(y - 17.6 * k), R(6 * k), 1, K);
  }

  // ---------- the kitchen, the same in scenes 0, 5 and 6 ----------
  function kitchen(shelfY, windowed) {
    px.rect(0, 0, 107, 61, W0);
    if (!windowed) px.poly([[30, 19], [66, 19], [98, 46], [62, 46]], W1);
    for (const y of [30, 38]) px.rect(0, y, 107, 1, W2);
    for (let i = 0; i < 9; i++) {
      px.rect(5 + i * 13, 31, 1, 7, W2);
      px.rect(11 + i * 13, 39, 1, 7, W2);
    }
    if (windowed) {
      px.rect(34, 1, 39, 36, W2);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) px.rect(36 + i * 18, 3 + j * 16, 17, 15, "#5f9fa0");
      px.rect(32, 34, 43, 2, W1);
    }
    if (shelfY) {
      px.rect(74, shelfY + 1, 33, 2, W2);
      px.rect(74, shelfY, 33, 1, W1);
      for (let i = 0; i < 3; i++) {
        const y = shelfY - 7;
        rr(77 + i * 10, y, 6, 7, 1, W1);
        px.rect(83 + i * 10, y + 2, 2, 1, W1);
        px.rect(84 + i * 10, y + 2, 1, 3, W1);
        px.rect(83 + i * 10, y + 4, 2, 1, W1);
        px.rect(82 + i * 10, y + 1, 1, 6, W2);
      }
    }
  }
  function table(y) {
    px.rect(0, y, 107, 61 - y, WOOD[1]);
    px.rect(0, y - 1, 107, 1, K);
    px.rect(0, y, 107, 1, WOOD[2]);
    px.rect(40, 59, 30, 1, WOOD[0]);
    px.rect(76, 58, 31, 1, WOOD[0]);
    px.rect(0, y + 3, 14, 1, WOOD[0]);
  }
  const shade = (x, y, rx, c) => px.ellipse(x, y, rx, 1.8, c);

  // =====================================================================
  if (scene === 0) {
    // the coin stays the same, what it buys gets shorter and shorter
    kitchen(0, false);
    table(46);
    const n = 9 - R(7 * E(0.16, 0.72)), X = 58, Y = 52;
    shade(83, 57, 26, WOOD[0]);
    px.outlined(() => rr(55, Y, 50, 5, 1, BK[2]));
    px.rect(56, Y, 48, 1, BK[3]);
    px.rect(56, Y + 4, 48, 1, BK[1]);
    // where the whole loaf used to reach
    if (n < 9) {
      for (let x = X + (n - 1) * 4 + 18; x < 102; x++) if (x % 4 < 2) px.set(x, Y - 23, GHOST);
      for (let y = Y - 20; y < Y - 1; y++) if (y % 4 < 2) px.set(104, y, GHOST);
    }
    for (let i = 0; i < n; i++) {
      const x = X + i * 4;
      px.outlined(() => {
        rr(x, Y - 22, 15, 10, 4, CR[1]);
        px.rect(x + 1, Y - 14, 13, 14, CR[1]);
      });
      px.rect(x + 13, Y - 13, 1, 13, CR[0]);
      px.rect(x + 14, Y - 18, 1, 5, CR[0]);
      px.rect(x + 1, Y - 1, 13, 1, CR[0]);
      rr(x + 2, Y - 20, 11, 8, 3, CRM);
      px.rect(x + 3, Y - 14, 9, 12, CRM);
      px.rect(x + 11, Y - 18, 1, 15, CR[2]);
      px.rect(x + 3, Y - 3, 9, 1, CR[2]);
      px.rect(x + 4, Y - 22, 5, 1, CR[2]);
      if (i === n - 1) {
        const holes = [[5, 17], [8, 15], [6, 11], [9, 9], [5, 7], [8, 5]];
        for (const q of holes) px.set(x + q[0], Y - q[1], CR[2]);
      }
    }
    for (let i = n; i < 9; i++) {
      px.set(X + 14 + i * 4 - (i % 3), Y - 1, CR[1]);
      if (i % 2) px.set(X + 11 + i * 4, Y - 1, CRM);
    }
    woman(18, 36, 11, {
      hw: 18, look: [1, 0.1], shut: blink(1.4), brows: n > 6 ? "flat" : "worry",
      mouth: n > 7 ? "smile" : n > 4 ? "flat" : "sad"
    });
    // her hand, the coin held between finger and thumb
    const x = 42, y = 34;
    px.outlined(() => {
      limb(x + 9, y + 13, 3, x + 11, y + 7, 2.6, BR);
      limb(x + 11, y + 7, 2.6, x + 9, y + 2, 2.2, BR);
    });
    pound(44, 32, 10);
    px.outlined(() => {
      limb(x - 7, y + 24, 5, x + 1, y + 17, 6.4, BR);
      limb(x + 3, y + 20.5, 2.5, x + 8, y + 21, 2.5, BR);
      limb(x + 3, y + 16.5, 2.7, x + 10, y + 17, 2.7, BR);
      limb(x + 3, y + 12.5, 2.7, x + 10.5, y + 12.5, 2.7, BR);
    });
    crease(x + 4, y + 15, x + 12, y + 15, BR[0]);
    crease(x + 4, y + 19, x + 11, y + 19, BR[0]);
    // the thumb leans in over the rim, its nail towards us
    px.outlined(() => {
      limb(x - 5, y + 18, 3.6, x - 4, y + 13, 3.2, BR);
      limb(x - 4, y + 13, 3.2, x + 1, y + 7.6, 2.7, BR);
    });
    px.rect(x, y + 6, 3, 2, "#e6b898");
    px.rect(x - 1, y + 8, 3, 1, "#e6b898");
    crease(x - 5, y + 12, x - 3, y + 14, BR[0]);
    px.outlined(() => limb(18, 68, 8, 31, 59, 6.6, ORG));
    crease(25, 58, 28, 64, ORG[0]);
    crease(21, 61, 23, 65, ORG[0]);
    px.outlined(() => px.poly([[30, 53], [34, 51], [40, 61], [36, 64]], ORG[2]));
    px.label("£1 buys", 80, 22);
    return;
  }

  if (scene === 1) {
    // a street: first the bus goes up on its pounds, and then all the rest
    const SKY = "#b4d8e8", FAR = "#93bacd", FAR2 = "#a6cbdb", PAV = "#8793a8", PAV2 = "#6f7b92";
    px.rect(0, 0, 107, 61, SKY);
    px.rect(0, 19, 107, 24, FAR2);
    for (let i = 0; i < 4; i++) {
      const x = i * 28 - 3;
      px.rect(x + 20, 7, 5, 10, FAR);
      px.rect(x + 19, 7, 7, 1, FAR);
      px.poly([[x, 20], [x + 7, 11], [x + 28, 11], [x + 28, 20]], FAR);
      px.rect(x, 19, 28, 2, FAR);
      for (const u of [3, 12, 21]) {
        px.rect(x + u, 23, 5, 7, FAR);
        px.rect(x + u + 2, 23, 1, 7, FAR2);
      }
      px.rect(x + 3, 33, 5, 10, FAR);
      px.rect(x + 12, 33, 14, 7, FAR);
    }
    px.rect(0, 42, 107, 19, PAV);
    px.rect(0, 42, 107, 1, SKY);
    px.rect(0, 50, 107, 1, PAV2);
    for (let i = 0; i < 5; i++) crease(8 + i * 24, 43, 2 + i * 25, 49, PAV2);
    const st = (a, b, n0, n1) => n0 + R((n1 - n0) * E(a, b));
    const nb = st(0.12, 0.32, 2, 7), nl = st(0.44, 0.6, 3, 7), nh = st(0.57, 0.72, 2, 6), ns = st(0.67, 0.82, 2, 6);

    // the house
    shade(77, 47, 13, PAV2);
    pile(73, 47, nh, 10);
    arrow(73, 45, pileTop(47, nh) + 5);
    let x = 73, y = pileTop(47, nh);
    px.outlined(() => {
      px.rect(x + 4, y - 22, 4, 8, RED[0]);
      px.rect(x - 10, y - 12, 21, 12, CRM);
      px.poly([[x - 13, y - 11], [x - 8, y - 19], [x + 9, y - 19], [x + 13, y - 11]], ST[0]);
    });
    px.rect(x + 4, y - 22, 1, 3, RED[2]);
    crease(x - 8, y - 18, x + 7, y - 18, ST[1]);
    crease(x - 9, y - 15, x + 9, y - 15, "#5c6875");
    px.rect(x - 10, y - 11, 21, 1, CR[2]);
    px.rect(x + 8, y - 11, 3, 11, CR[2]);
    px.rect(x - 8, y - 9, 7, 6, K);
    px.rect(x - 7, y - 8, 2, 4, "#cdeaf5");
    px.rect(x - 4, y - 8, 2, 4, "#cdeaf5");
    px.rect(x + 2, y - 9, 5, 9, K);
    px.rect(x + 3, y - 8, 3, 8, TEA[1]);
    px.set(x + 5, y - 4, GO[2]);

    // the scissors, wide open: two whole blades crossing at the screw
    shade(98, 47, 9, PAV2);
    pile(94, 47, ns, 9);
    arrow(94, 45, pileTop(47, ns) + 5);
    x = 94; y = pileTop(47, ns);
    for (const e of [-1, 1]) {
      px.outlined(() => px.poly([[x - 2 * e, y - 7], [x + 4 * e, y - 15], [x + 9 * e, y - 26],
        [x + 7 * e, y - 26], [x - e, y - 15], [x - 6 * e, y - 9]], e < 0 ? ST[1] : ST[2]));
      crease(x + 3 * e, y - 15, x + 8 * e, y - 25, e < 0 ? WH : ST[0]);
    }
    px.outlined(() => {
      ring(x - 5, y - 5, 3.7, BLU[1], 1.1);
      ring(x + 5, y - 5, 3.7, BLU[1], 1.1);
    });
    for (const e of [-5, 5]) {
      px.rect(x + e - 3, y - 8, 2, 1, BLU[2]);
      px.rect(x + e - 4, y - 7, 1, 3, BLU[2]);
      px.rect(x + e + 1, y - 2, 2, 1, BLU[0]);
    }
    px.rect(x - 1, y - 14, 2, 2, K);

    // the bus
    shade(24, 57, 16, PAV2);
    pile(18, 57, nb, 13);
    arrow(18, 55, pileTop(57, nb) + 5);
    x = 1; y = pileTop(57, nb);
    px.outlined(() => {
      rr(x, y - 22, 35, 20, 2, RED[1]);
      px.ellipse(x + 11, y - 3, 3.2, 3.2, DK);
      px.ellipse(x + 28, y - 3, 3.2, 3.2, DK);
    });
    px.rect(x + 2, y - 22, 30, 1, RED[2]);
    px.rect(x, y - 19, 1, 14, RED[2]);
    px.rect(x + 33, y - 20, 2, 17, RED[0]);
    px.rect(x + 1, y - 12, 33, 1, RED[2]);
    px.rect(x + 15, y - 3, 9, 1, RED[0]);
    for (let i = 0; i < 5; i++) {
      px.rect(x + 2 + i * 6, y - 19, 6, 6, K);
      px.rect(x + 2 + i * 6, y - 19, 5, 5, "#cdeaf5");
      crease(x + 2 + i * 6, y - 16, x + 4 + i * 6, y - 18, WH);
      if (i) {
        px.rect(x + 2 + i * 6, y - 10, 6, 5, K);
        px.rect(x + 2 + i * 6, y - 10, 5, 4, "#cdeaf5");
        crease(x + 2 + i * 6, y - 8, x + 4 + i * 6, y - 10, WH);
      }
    }
    px.rect(x + 2, y - 10, 5, 8, K);
    px.rect(x + 3, y - 9, 1, 6, "#cdeaf5");
    px.rect(x + 5, y - 9, 1, 6, "#cdeaf5");
    for (const w of [11, 28]) px.ellipse(x + w, y - 3, 1.4, 1.4, ST[1]);
    px.rect(x, y - 4, 1, 2, GO[2]);

    // the loaf, nearest of all
    shade(53, 57, 13, PAV2);
    pile(48, 57, nl, 10);
    arrow(48, 55, pileTop(57, nl) + 5);
    loaf(48, pileTop(57, nl), 12, 14);
    if (t > 0.42) { px.label("rent", 73, 54); px.label("haircut", 93, 54); }
    return;
  }

  if (scene === 2) {
    // one bear left; each new hand with money puts its price up
    const WA = "#ecd2a0", WB = "#f7e6c0", WC = "#d6b67c", GLASS = "#b9d8da";
    px.rect(0, 0, 107, 61, WA);
    px.rect(0, 48, 107, 13, WC);
    // the shop window, the houses over the road seen through it
    px.rect(2, 3, 43, 42, WC);
    px.rect(3, 4, 41, 39, WB);
    px.rect(5, 6, 37, 35, GLASS);
    px.poly([[5, 24], [11, 17], [22, 17], [27, 24]], GREY[1]);
    px.rect(5, 24, 21, 17, GREY[1]);
    px.poly([[27, 27], [33, 20], [42, 20], [42, 27]], GREY[1]);
    px.rect(28, 27, 14, 14, GREY[1]);
    for (const q of [[8, 27], [15, 27], [31, 30], [8, 34], [15, 34]]) px.rect(q[0], q[1], 4, 4, GLASS);
    px.rect(22, 6, 3, 35, WB);
    px.rect(5, 23, 37, 2, WB);
    px.rect(1, 43, 45, 2, WB);
    px.rect(1, 45, 45, 1, WC);
    px.poly([[82, 20], [107, 20], [107, 46], [94, 46]], WB);
    // the empty shelf, a bear-shaped gap for each one that has gone
    const gone = [
      ".oo.....oo.",
      "offo...offo",
      "offfooofffo",
      ".fffffffff.",
      ".offfffffo.",
      ".offfffffo.",
      "..fffffff..",
      ".offfffffo.",
      "offfffffffo",
      "fffffffffff",
      "offfffffffo",
      ".fffffffff.",
      "offffffffFo",
      "ooo.ooo.ooo"];
    for (const x of [84, 96]) px.sprite(gone, x, 1, { o: WOOD[1], f: WC, F: WC });
    px.outlined(() => px.rect(83, 15, 26, 3, WOOD[1]));
    px.rect(83, 15, 26, 1, WOOD[2]);
    px.rect(84, 19, 23, 1, WC);
    const more = 1 + 3 * E(0.08, 0.7), n = Math.min(3, Math.floor(more + 0.12) - 1);
    head(94, 31, 8, {
      style: "crop", skin: TN, hair: WOOD, beard: true, brow: WOOD[0], top: BLU, hw: 13, turn: -0.5,
      look: [-1, 0], wide: n > 1, brows: n > 1 ? "up" : "flat", mouth: n > 1 ? "oh" : "smile", shut: n < 2 && blink(1.6)
    });
    // the counter
    px.outlined(() => px.rect(47, 46, 64, 20, WOOD[1]));
    px.rect(47, 46, 60, 4, WOOD[2]);
    px.rect(47, 50, 60, 1, WOOD[0]);
    px.rect(47, 59, 60, 1, WOOD[0]);
    px.ellipse(71, 48.5, 14, 1.6, WOOD[1]);
    // the price, on a stick that stands behind the bear
    px.outlined(() => px.rect(65, 14, 3, 12, WOOD[2]));
    px.rect(67, 14, 1, 12, WOOD[0]);
    px.outlined(() => px.rect(52, 1, 28, 14, WH));
    px.rect(52, 14, 28, 1, GREY[1]);
    px.rect(79, 1, 1, 14, GREY[1]);
    num("£" + (10 + 5 * n), 55, 3, 2, n ? RED[1] : K);
    // the bear
    const bx = 66;
    px.outlined(() => ball(bx, 40, 9, 8, CR));
    px.ellipse(bx - 0.5, 41, 5, 5.4, CRM);
    px.ellipse(bx + 2, 43, 2.5, 3, CR[2]);
    px.outlined(() => ball(bx - 9, 39, 3.4, 5.6, CR));
    px.outlined(() => ball(bx + 9, 39, 3.4, 5.6, CR));
    px.outlined(() => ball(bx - 8, 45.5, 5, 4, CR));
    px.outlined(() => ball(bx + 8, 45.5, 5, 4, CR));
    px.ellipse(bx - 8.5, 45.8, 2.6, 2.2, CRM);
    px.ellipse(bx + 7.5, 45.8, 2.6, 2.2, CRM);
    px.outlined(() => {
      ball(bx - 8, 20.5, 3.6, 3.6, CR);
      ball(bx + 8, 20.5, 3.6, 3.6, CR);
      ball(bx, 27, 10, 7.8, CR);
    });
    px.ellipse(bx - 8, 20.5, 1.5, 1.5, CR[0]);
    px.ellipse(bx + 8, 20.5, 1.5, 1.5, CR[0]);
    px.ellipse(bx, 30, 4.6, 3.2, CRM);
    px.rect(bx - 1, 28, 3, 2, K);
    px.rect(bx, 30, 1, 1, K);
    px.rect(bx - 1, 31, 3, 1, K);
    for (const e of [-5, 4]) { px.rect(bx + e, 24, 2, 3, K); px.set(bx + e, 24, WH); }
    px.outlined(() => {
      px.poly([[bx - 6, 34], [bx, 36], [bx - 6, 39]], RED[1]);
      px.poly([[bx + 6, 34], [bx, 36], [bx + 6, 39]], RED[0]);
      px.rect(bx - 1, 35, 3, 3, RED[2]);
    });
    // the hands: one is there already, the others push in after it
    const who = [[PA, PUR, 10, 27], [BR, TEA, 24, 30], [TN, RED, 38, 26], [DS, BLU, 52, 24]];
    for (let i = 0; i < 4; i++) {
      const q = Math.max(0, Math.min(1, more - i));
      if (q <= 0) continue;
      const w = who[i], e = 1 - (1 - q) * (1 - q);
      noteHand(-24 + (w[3] + 24) * e + Math.sin(S * 2.4 + i * 2) * 0.9, w[2], w[0], w[1]);
    }
    px.label("last one", 66, 54);
    return;
  }

  if (scene === 3) {
    // the longer the queue for two loaves, the bigger the number on the card
    const SKY = "#a9d4ec", FAR = "#8fb9d2", FAR2 = "#9cc7df";
    const HK = [K, BLK[1], BLK[2]];
    px.rect(0, 0, 107, 61, SKY);
    // the rest of the market, far off
    for (let i = 0; i < 3; i++) {
      const x = i * 25 - 5;
      px.rect(x + 2, 24, 19, 16, FAR2);
      px.rect(x + 2, 24, 2, 24, FAR);
      px.rect(x + 19, 24, 2, 24, FAR);
      for (let j = 0; j < 6; j++) {
        const c = j % 2 ? FAR2 : FAR;
        px.rect(x + j * 4, 16, 4, 8, c);
        px.rect(x + j * 4 + 1, 24, 2, 1, c);
      }
      px.rect(x, 15, 24, 1, FAR);
      for (let j = 0; j < 4; j++) px.ellipse(x + 5 + j * 4.4, 36, 2, 2, FAR);
      px.rect(x + 1, 37, 21, 12, FAR);
      px.rect(x + 1, 41, 21, 1, FAR2);
    }
    px.rect(0, 48, 107, 13, FAR);
    px.rect(0, 52, 107, 1, FAR2);
    px.rect(70, 12, 37, 30, FAR);
    // the stallholder
    px.outlined(() => px.rect(68, 10, 2, 34, WOOD[1]));
    px.rect(68, 10, 1, 34, WOOD[2]);
    head(97, 28, 7, {
      style: "bun", skin: PA, hair: GREY, brow: GREY[0], top: TEA, hw: 12, turn: -0.5, look: [-1, 0],
      mouth: "smile", shut: blink(2.2)
    });
    px.outlined(() => px.rect(68, 40, 43, 25, WOOD[1]));
    px.rect(68, 40, 39, 2, WOOD[2]);
    px.rect(68, 42, 39, 1, WOOD[0]);
    px.rect(68, 51, 39, 1, WOOD[0]);
    px.rect(74, 41, 21, 1, WOOD[1]);
    loaf(87, 40, 7, 9);
    loaf(78, 41, 8, 10);
    // the awning
    for (let i = 0; i < 6; i++) {
      const x = 65 + i * 7, c = i % 2 ? WH : RED[1], d = i % 2 ? GREY[1] : RED[0];
      px.outlined(() => {
        px.rect(x, 2, 7, 8, c);
        px.ellipse(x + 3, 9.5, 3.4, 2.6, c);
      });
      px.rect(x, 8, 7, 1, d);
      px.rect(x + 6, 2, 1, 8, d);
      px.rect(x, 2, 6, 1, i % 2 ? WH : RED[2]);
    }
    const goIn = [1, E(0.08, 0.24), E(0.2, 0.36), E(0.32, 0.48), E(0.44, 0.6)];
    let n = 0;
    for (const q of goIn) if (q > 0.7) n++;
    px.rect(79, 46, 21, 15, WOOD[0]);
    px.outlined(() => px.rect(77, 45, 21, 14, WH));
    px.rect(77, 58, 21, 1, GREY[1]);
    px.rect(97, 45, 1, 14, GREY[1]);
    num("£" + n, 81, 47, 2, n > 1 ? RED[1] : K);
    // the queue: the taller back row first, then the front
    const L = [
      { x: 55, y: 34, o: { style: "long", skin: BR, hair: HK, top: ORG, turn: 0.7, look: [1, 0.1], mouth: n > 3 ? "oh" : "flat", brows: n > 2 ? "worry" : "flat", shut: n < 4 && blink(1.3) } },
      { x: 42, y: 18, o: { style: "crop", skin: PA, hair: WOOD, top: PUR, turn: 0.8, look: [1, 0.5], mouth: "flat", brows: "worry", tip: 1 } },
      { x: 29, y: 37, o: { style: "afro", skin: DS, hair: HK, top: TEA, turn: 0.6, look: [1, 0], mouth: "flat", brows: "up", shut: blink(2.4) } },
      { x: 16, y: 19, o: { style: "crop", skin: TN, hair: HK, top: RED, turn: 0.6, look: [1, 0], mouth: "sad", brows: "flat", tip: -1 } },
      { x: 6, y: 38, o: { style: "scarf", skin: PA, hair: PUR, top: ORG, turn: 0.6, look: [1, -0.5], mouth: "flat", brows: "worry" } }
    ];
    for (const i of [3, 1, 4, 2, 0]) {
      const q = goIn[i];
      if (q <= 0) continue;
      const step = q < 1 && q > 0 ? Math.abs(Math.sin(q * 9)) : 0;
      head(-18 + (L[i].x + 18) * q, L[i].y - step, 9, L[i].o);
    }
    return;
  }

  if (scene === 4) {
    // the very same basket, taken to the till again a year on; last year's receipt stays to compare
    const V0 = "#b3a6c9", V1 = "#9989b5", V2 = "#c3b8d6";
    px.rect(0, 0, 107, 61, V0);
    const tall = [9, 6, 11, 8, 10, 6, 9, 12, 7, 10, 8];
    for (let i = 0; i < 11; i++) {
      rr(i * 10 + 1, 17 - tall[i], 8, tall[i], 1, V2);
      rr(i * 10 - 3, 36 - tall[(i + 4) % 11], 8, tall[(i + 4) % 11], 1, V2);
    }
    for (const y of [17, 36]) px.rect(0, y, 107, 2, V1);
    px.rect(0, 42, 107, 19, WOOD[1]);
    px.rect(0, 41, 107, 1, K);
    px.rect(0, 42, 107, 1, WOOD[2]);
    px.rect(0, 60, 107, 1, WOOD[0]);
    const slip = E(0.36, 0.48), turn = E(0.42, 0.56), rise = E(0.6, 0.76), p = R(50 + 4 * rise);
    // the calendar
    px.outlined(() => {
      px.rect(7, 3, 42, 11, RED[1]);
      px.rect(7, 14, 42, 7, CRM);
    });
    px.rect(7, 3, 42, 1, RED[2]);
    px.rect(7, 13, 42, 1, RED[0]);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 7; i++) px.rect(8 + i * 6, 15 + j * 3, 4, 2, CR[2]);
    if (turn > 0.05 && turn < 0.95) {
      const q = Math.max(2, R(17 * (1 - turn)));
      px.outlined(() => px.rect(7, 4, 42, q, WH));
      px.rect(7, 3 + q, 42, 1, CR[2]);
    } else px.label(turn < 0.5 ? "last year" : "this year", 28, 8);
    for (const x of [11, 43]) px.rect(x, 1, 2, 4, K);
    // the basket
    px.ellipse(32, 57, 25, 2.4, WOOD[0]);
    basket(28, 57, 24, 18, 1);
    // the receipt, sliding out from under the till
    if (slip > 0) {
      const ry = R(31 + 15 * slip);
      px.rect(64, ry + 2, 26, 14, WOOD[0]);
      px.outlined(() => px.rect(61, ry, 26, 14, WH));
      px.rect(61, ry + 13, 26, 1, ST[2]);
      px.rect(86, ry, 1, 14, ST[2]);
      num("£50", 63, ry + 2, 2, TEA[1]);
    }
    // the till
    px.rect(60, 46, 47, 1, WOOD[0]);
    if (slip > 0.5) px.outlined(() => px.rect(61, 46, 26, 1, ST[2]));
    px.outlined(() => px.rect(75, 23, 12, 5, ST[0]));
    px.outlined(() => {
      px.poly([[62, 27], [101, 27], [103, 40], [59, 40]], ST[1]);
      px.rect(59, 39, 45, 6, ST[0]);
    });
    px.rect(62, 27, 39, 1, ST[2]);
    px.rect(60, 40, 43, 1, ST[1]);
    px.rect(77, 42, 9, 1, K);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) {
      const c = i === 5 ? (j === 0 ? RED[1] : GRN) : WH;
      px.rect(64 + i * 6, 30 + j * 3, 5, 2, c);
      px.rect(68 + i * 6, 30 + j * 3, 1, 2, i === 5 ? c : ST[2]);
    }
    px.outlined(() => rr(59, 3, 43, 21, 2, ST[0]));
    px.rect(61, 3, 38, 1, ST[1]);
    px.rect(61, 5, 39, 17, K);
    num("£" + p, 64, 6, 3, p > 50 ? RED[2] : TEA[2]);
    // from the old price up to the new one
    arrow(96, 58, 58 - 10 * rise);
    return;
  }

  if (scene === 5) {
    // the pay is the same and the pig is the same, but the shopping each one gets is less
    kitchen(0, true);
    const lm = E(0.1, 0.3), la = E(0.22, 0.42), rm = E(0.5, 0.68), ra = E(0.62, 0.82);
    const side = E(0.42, 0.54);
    woman(53, 18, 10, {
      hw: 16, turn: -0.5 + side, look: [side < 0.5 ? -1 : 1, (la > 0.1 && la < 0.95) || (ra > 0.1 && ra < 0.95) ? -1 : 0],
      brows: lm > 0.5 ? "worry" : "flat", mouth: la > 0.7 ? "sad" : lm > 0.4 ? "flat" : "smile",
      shut: (t < 0.1 && blink(1.8)) || (t > 0.44 && t < 0.47)
    });
    table(38);
    shade(56, 48, 17, WOOD[0]);
    folded(53, 43, 12, BR, ORG);
    const k = 0.75, rim = 28;
    const set = (x, m, a) => {
      shade(x + 3, 43, 16, WOOD[0]);
      if (m > 0.1) ghostMilk(x, rim, k);
      if (a > 0.1) ghostApple(x, rim, k);
      if (m < 1) milk(x, rim - R(46 * m), k);
      breadIn(x, rim, k);
      if (a < 1) apple(x, rim - R(46 * a), k);
      weave(x, 43, 16, 15);
    };
    set(19, lm, la);
    set(88, rm, ra);
    shade(24, 48, 14, WOOD[0]);
    pile(17, 48, 3, 9);
    pound(28, 43, 5.4);
    shade(91, 48, 12, WOOD[0]);
    pig(88, 48, 0.72, -1);
    px.label("pay", 19, 53);
    px.label("savings", 87, 53);
    return;
  }

  // scene 6: the same table; prices go up, pay goes up less, and will it catch up?
  kitchen(11, false);
  const cost = E(0.06, 0.3), pay = E(0.4, 0.66), ask = E(0.7, 0.8);
  const np = 2 + R(5 * cost), nw = 2 + R(2 * pay);
  woman(18, 25, 11, {
    hw: 17, turn: 0.6, look: [1, cost > 0.4 && pay < 0.3 ? -1 : 0],
    brows: cost > 0.6 ? "worry" : "flat", mouth: "flat", shut: blink(1.2)
  });
  table(45);
  const line = pileTop(48, 7);
  if (cost > 0.9) for (let x = 77; x < 103; x++) {
    if (x % 4 < 2 && (ask < 0.5 || x < 83 || x > 97)) px.set(x, line, WH);
  }
  shade(64, 48, 14, WOOD[0]);
  pile(58, 48, np, 9);
  basket(58, pileTop(48, np), 14, 10, 0.6);
  pound(69, 43, 5.4);
  shade(94, 48, 12, WOOD[0]);
  pile(88, 48, nw, 9);
  pound(98, 43, 5.4);
  // her arms folded on the table, her savings in front of her
  shade(21, 54, 17, WOOD[0]);
  folded(18, 49, 12, BR, ORG);
  const k = 0.46 + 0.26 * pay;
  shade(15, 58, 13 * k, WOOD[0]);
  pig(12, 58, k, 1);
  if (ask > 0.5) {
    const Q = ["01110", "11011", "00011", "00110", "00100", "00000", "00100"];
    px.outlined(() => Q.forEach((row, v) => {
      for (let u = 0; u < 5; u++) if (row[u] === "1") px.rect(85 + u * 2, 16 + v * 2, 2, 2, WH);
    }));
  }
  px.label("prices", 58, 53);
  px.label("pay", 88, 53);
}
