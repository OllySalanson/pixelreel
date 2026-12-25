// "How do you spot a fake email?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How do you spot a fake email?', title = 'FAKE EMAIL';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'A fake email rushes you before you check who sent it. That rush is one of the surest warning signs.',
  'Check the sender\'s full address, not just the friendly name. Odd letters at the end are a bad sign, but even an address that looks right can be faked.',
  'Don\'t trust the blue words in the email. Hover your mouse over them, and the real destination often looks nothing like the company named.',
  'Fake emails threaten your account, or promise a prize you never entered. Real companies won\'t punish you for pausing to check first.',
  'Watch for a vague greeting, odd spelling, or an attachment you weren\'t expecting. Never pay, or open it, just because the email says so.',
  'Don\'t reply, and don\'t use any phone number in that email. Go straight to the company\'s own app or website, and ask them there.',
  'If you already paid or typed in your details, ring your bank straight away, change any password you typed, and report it. If not, still report it, then delete it.'
];
export const seconds = [6.6, 7.5, 7.1, 7.6, 7.9, 7, 8.7];

export function draw(scene, t, px) {
  const K = "#1a1a24", WH = "#ffffff", S = px.seconds || 0, R = Math.round;
  const E = (a, b) => px.ease(a, b);
  // shade, base, light, nail, crease
  const SK = ["#65391f", "#8f5a38", "#b07a50", "#dcae88", "#3f2215"];
  const PALM = ["#9a6444", "#c08a64", "#dcab84", "#f0cdb0", "#65391f"];
  const PALE = ["#c98a68", "#f0b994", "#ffd9bc", "#ffe9dc", "#8e5a42"];
  const TAN = ["#b5764e", "#d99c70", "#f0bf94", "#f0bf94", "#b5764e"];
  // shade, base, light
  const HAIR = ["#211716", "#3a2925", "#5f463e"];
  const YEL = ["#c07f1e", "#f2b632", "#ffd96e"];
  const RED = ["#a02c30", "#d8433e", "#f28470"];
  const BLU = ["#20479c", "#2f62c9", "#6f9cec"];
  const GRN = ["#24783f", "#3fae5a", "#8fdc98"];
  const GOLD = ["#a06c18", "#e6b23a", "#ffe79a"];
  const STL = ["#76838f", "#b4bfcb", "#eef3f7"];
  const DK = ["#2a2f3d", "#4a5266", "#7c88a0"];
  const WOOD = ["#7a4d2a", "#a9743f", "#cf9a60"];
  const BOX = ["#9a6a3c", "#cf9a60", "#e6ba84"];
  const PAP0 = "#cfc4a6", PAPM = "#e8dfc8", PAP = "#f8f4e8", INK = "#8a93a8";
  const W1 = "#4a7391", W2 = "#527d9c", SH = "#3f6480";

  // ---------- basic shapes ----------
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
  // rounded limb: shade below, base, light along the upper side
  function limb(x0, y0, r0, x1, y1, r1, k) {
    cap(x0, y0, r0, x1, y1, r1, k[0]);
    cap(x0 - 0.4, y0 - 0.8, Math.max(0.8, r0 - 0.9), x1 - 0.4, y1 - 0.8, Math.max(0.8, r1 - 0.9), k[1]);
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
    let ux = -dy / L, uy = dx / L;
    if (uy > 0) { ux = -ux; uy = -uy; }
    px.line(R(x0 + ux * r0 * 0.55), R(y0 + uy * r0 * 0.55),
      R(x1 + ux * r1 * 0.55), R(y1 + uy * r1 * 0.55), k[2], 1);
  }
  function seg(a, b, c) { px.line(R(a[0]), R(a[1]), R(b[0]), R(b[1]), c, 1); }
  // draw only where inside(x, y) is true
  function clip(inside, fn) {
    const keep = [];
    for (let y = 0; y < 61; y++) for (let x = 0; x < 107; x++)
      if (!inside(x, y)) keep.push([x, y, px.get(x, y)]);
    fn();
    keep.forEach(p => px.set(p[0], p[1], p[2]));
  }
  function words(x, y, list, c) {
    list.forEach(w => { px.rect(x, y, w, 2, c); x += w + 2; });
  }

  // ---------- the room and the laptop ----------
  function room(desk, patch) {
    px.rect(0, 0, 107, 61, W1);
    if (patch) px.poly([[24, 0], [58, 0], [30, desk], [-4, desk]], W2);
    px.rect(0, desk, 107, 61 - desk, WOOD[1]);
    px.rect(0, desk, 107, 1, WOOD[2]);
    px.rect(0, desk + 5, 107, 1, WOOD[0]);
  }
  function laptop(x0, x1, y0, y1, page, rows, deep) {
    const n = rows || 2, d = deep || 15;
    px.outlined(() => {
      px.poly([[x0 - 1, y1 + 2], [x1 + 1, y1 + 2], [x1 + 8, y1 + d], [x0 - 8, y1 + d]], STL[1]);
    });
    px.rect(x0, y1 + 2, x1 - x0, 1, STL[2]);
    for (let j = 0; j < n; j++)
      for (let x = x0 + 5 - j * 2; x < x1 - 6 + j * 2; x += 8) {
        px.rect(x, y1 + 4 + j * 4, 6, 3, DK[1]);
        px.rect(x, y1 + 4 + j * 4, 6, 1, DK[2]);
      }
    px.outlined(() => {
      px.poly([[x0 + 6, y0], [x1 - 6, y0], [x1, y1], [x0, y1]], DK[1]);
      px.rect(x0 + 12, y1, x1 - x0 - 24, 2, DK[0]);
    });
    px.line(x0 + 7, y0, x1 - 7, y0, DK[2], 1);
    px.line(x0 + 6, y0 + 1, x0 + 1, y1 - 2, DK[2], 1);
    px.poly([[x0 + 9, y0 + 3], [x1 - 9, y0 + 3], [x1 - 4, y1 - 4], [x0 + 4, y1 - 4]], page || PAP);
    px.poly([[x0 + 9, y0 + 3], [x1 - 9, y0 + 3], [x1 - 8.4, y0 + 8], [x0 + 8.4, y0 + 8]], BLU[1]);
    px.rect(x0 + 10, y0 + 3, x1 - x0 - 20, 1, BLU[2]);
    [RED[2], GOLD[1], GRN[2]].forEach((c, i) => px.rect(x0 + 12 + i * 4, y0 + 5, 2, 2, c));
  }

  // ---------- things ----------
  function bank(cx, cy, n, c) {
    cx = R(cx); cy = R(cy);
    const h = R(n * 0.6), top = cy - R(n * 0.95), cw = n >= 7 ? 3 : 1, ch = Math.max(3, R(n * 0.7));
    for (let i = 0; i <= h; i++) {
      const w = R(n * i / h);
      px.rect(cx - w, top + i, 2 * w + 1, 1, c);
    }
    const y = top + h + 2;
    px.rect(cx - n + 1, y, cw, ch, c);
    px.rect(cx - (cw >> 1), y, cw, ch, c);
    px.rect(cx + n - cw, y, cw, ch, c);
    px.rect(cx - n, y + ch + 1, 2 * n + 1, n >= 7 ? 2 : 1, c);
  }
  // a whole steel fish hook: shank at x, the bottom of its bend at row y, barb on the left
  function hook(x, y, lineColour) {
    x = R(x); y = R(y);
    px.line(x, -2, x, y - 19, lineColour || STL[2], 1);
    px.outlined(() => {
      px.ellipse(x, y - 17, 2, 2, STL[1]);
      px.rect(x - 1, y - 15, 3, 11, STL[1]);
      for (let q = 0; q <= 3.15; q += 0.08)
        px.rect(R(x - 6 + 6 * Math.cos(q)) - 1, R(y - 5 + 4 * Math.sin(q)) - 1, 3, 3, STL[1]);
      px.poly([[x - 13, y - 4], [x - 13, y - 12], [x - 12, y - 13], [x - 7, y - 7],
        [x - 10, y - 7.5], [x - 10, y - 4]], STL[1]);
    });
    px.set(x, y - 17, K);
    px.rect(x - 1, y - 14, 1, 9, STL[2]);
    px.rect(x + 1, y - 14, 1, 10, STL[0]);
    for (let q = 0.4; q < 2.4; q += 0.08)
      px.set(R(x - 6 + 6 * Math.cos(q)), R(y - 5 + 4 * Math.sin(q)) + 1, STL[0]);
    px.rect(x - 13, y - 11, 1, 7, STL[2]);
  }
  // a sealed envelope, its top edge at y
  function envelope(cx, y, w, h, shadow) {
    const x0 = cx - R(w / 2), my = y + R(h * 0.52);
    if (shadow) px.rect(x0 + 3, y + 3, w, h, shadow);
    px.outlined(() => px.rect(x0, y, w, h, PAP));
    px.poly([[x0 + w, y], [cx, my], [x0 + w, y + h]], PAPM);
    px.poly([[x0 + 1, y + h], [cx, my - 2], [x0 + w - 1, y + h]], PAPM);
    px.line(x0, y + h - 1, cx, my - 2, PAP0, 1);
    px.line(x0 + w - 1, y + h - 1, cx, my - 2, PAP0, 1);
    px.rect(x0, y + h - 1, w, 1, PAP0);
    px.poly([[x0, y], [x0 + w, y], [cx, my + 3]], WH);
    px.line(x0, y, cx, my + 3, K, 1);
    px.line(x0 + w - 1, y, cx, my + 3, K, 1);
    // the slit the hook goes through
    px.rect(cx - 6, y + 5, 13, 1, K);
  }
  function alarmClock(cx, cy, r, ang) {
    px.outlined(() => {
      px.ellipse(cx - r * 0.65, cy - r * 0.88, r * 0.36, r * 0.34, GOLD[1]);
      px.ellipse(cx + r * 0.65, cy - r * 0.88, r * 0.36, r * 0.34, GOLD[0]);
      px.line(R(cx - r * 0.6), R(cy + r * 0.7), R(cx - r * 0.9), R(cy + r), RED[0], 2);
      px.line(R(cx + r * 0.6), R(cy + r * 0.7), R(cx + r * 0.9), R(cy + r), RED[0], 2);
      px.ellipse(cx, cy, r, r, RED[0]);
    });
    px.ellipse(cx - 0.6, cy - 0.7, r - 1, r - 1, RED[1]);
    px.line(R(cx - r * 0.75), R(cy - 1), R(cx - r * 0.45), R(cy - r * 0.65), RED[2], 1);
    const f = r - 2.4;
    px.ellipse(cx, cy, f, f, WH);
    px.set(cx, R(cy - f + 0.6), INK);
    px.set(cx, R(cy + f - 0.6), INK);
    px.set(R(cx - f + 0.6), cy, INK);
    px.set(R(cx + f - 0.6), cy, INK);
    px.line(cx, cy, cx, R(cy - f * 0.55), K, 1);
    px.line(cx, cy, R(cx + f * 0.72 * Math.sin(ang)), R(cy - f * 0.72 * Math.cos(ang)), RED[1], 1);
    px.set(cx, cy, K);
  }
  function padlock(cx, y) {
    px.outlined(() => {
      for (let q = 0; q <= 3.15; q += 0.06)
        px.rect(R(cx + 5 * Math.cos(q)) - 1, R(y + 5 - 4 * Math.sin(q)) - 1, 3, 3, STL[1]);
      px.rect(cx - 6, y + 5, 3, 4, STL[1]);
      px.rect(cx + 4, y + 5, 3, 4, STL[0]);
    });
    px.rect(cx - 6, y + 4, 1, 3, STL[2]);
    px.line(cx - 4, y + 1, cx - 1, y, STL[2], 1);
    px.outlined(() => rr(cx - 8, y + 7, 17, 11, 2, RED[1]));
    px.rect(cx + 6, y + 8, 3, 9, RED[0]);
    px.rect(cx - 6, y + 17, 13, 1, RED[0]);
    px.rect(cx - 8, y + 9, 1, 7, RED[2]);
    px.rect(cx - 6, y + 7, 11, 1, RED[2]);
    px.ellipse(cx, y + 11, 2, 2, K);
    px.rect(cx - 1, y + 12, 3, 4, K);
  }
  function goldCup(cx, y) {
    px.outlined(() => {
      for (const e of [-1, 1]) for (let q = 0; q < 6.3; q += 0.08)
        px.rect(R(cx + e * 9 + 3 * Math.cos(q)), R(y + 5 + 3.4 * Math.sin(q)), 2, 2, e < 0 ? GOLD[1] : GOLD[0]);
      px.rect(cx - 8, y, 17, 2, GOLD[1]);
      px.poly([[cx - 7, y + 2], [cx + 8, y + 2], [cx + 6.5, y + 8], [cx + 3, y + 12], [cx - 2, y + 12], [cx - 5.5, y + 8]], GOLD[1]);
      px.rect(cx - 1, y + 12, 3, 3, GOLD[1]);
      px.rect(cx - 4, y + 14, 9, 2, GOLD[1]);
      px.rect(cx - 6, y + 16, 13, 2, GOLD[0]);
    });
    px.poly([[cx + 4, y + 2], [cx + 8, y + 2], [cx + 6.5, y + 8], [cx + 3, y + 12], [cx + 1.5, y + 12]], GOLD[0]);
    px.rect(cx - 8, y, 14, 1, GOLD[2]);
    px.rect(cx - 5, y + 3, 2, 6, GOLD[2]);
    px.rect(cx - 7, y + 2, 15, 1, GOLD[0]);
    px.rect(cx - 6, y + 16, 9, 1, GOLD[1]);
    px.rect(cx - 1, y + 5, 3, 3, GOLD[2]);
    px.set(cx, y + 4, GOLD[2]);
    px.set(cx, y + 8, GOLD[2]);
  }
  // an old telephone receiver lying flat
  function handset(cx, cy) {
    px.outlined(() => {
      rr(cx - 10, cy - 3, 6, 8, 2, DK[1]);
      rr(cx + 5, cy - 3, 6, 8, 2, DK[1]);
      px.rect(cx - 8, cy - 5, 17, 4, DK[1]);
    });
    px.rect(cx - 7, cy - 5, 14, 1, DK[2]);
    px.rect(cx - 10, cy - 1, 1, 4, DK[2]);
    px.rect(cx - 8, cy + 4, 3, 1, DK[0]);
    px.rect(cx + 7, cy + 4, 3, 1, DK[0]);
  }
  function arrow(x, y) {
    px.outlined(() => px.poly([[x, y], [x + 13, y + 13], [x + 7.5, y + 13], [x + 11, y + 20],
      [x + 7.5, y + 21.5], [x + 4, y + 14.5], [x, y + 18]], WH));
    px.line(R(x + 5), R(y + 14), R(x + 8), R(y + 20), STL[1], 1);
    px.line(R(x + 7), R(y + 12), R(x + 11), R(y + 12), STL[1], 1);
  }

  // ---------- hands ----------
  // a pointing hand: fingertip at x, y; a is the way from the tip back to the arm
  function pointing(x, y, a, z, f, k, sl) {
    const c = Math.cos(a), s = Math.sin(a);
    const P = (u, v) => [x + (u * c - v * f * s) * z, y + (u * s + v * f * c) * z];
    const L = (u0, v0, r0, u1, v1, r1) => {
      const p = P(u0, v0), q = P(u1, v1);
      limb(p[0], p[1], r0 * z, q[0], q[1], r1 * z, k);
    };
    px.outlined(() => {
      L(54, 3, 11, 78, 6, 10);
      L(42, 2, 13, 54, 3, 12);
      L(36, -13, 3.8, 46, -9, 4.4);
      L(31, -8, 4.2, 46, -5, 4.8);
      L(28, -2, 4.6, 44, 0, 5);
      L(30, 15, 4.4, 50, 12, 6);
      L(1, 0, 4.8, 40, 6, 5.8);
      const n = P(0.5, -0.5);
      px.ellipse(n[0], n[1], 3 * z, 2.3 * z, k[3]);
    });
    seg(P(34, -10), P(46, -7), k[4]);
    seg(P(29, -5), P(46, -2), k[4]);
    seg(P(27, 0), P(42, 2), k[4]);
    seg(P(17, 0), P(17, 5), k[0]);
    px.outlined(() => {
      px.poly([P(64, -10), P(125, -9), P(125, 24), P(62, 19)], sl[1]);
      px.poly([P(63, 11), P(125, 14), P(125, 24), P(62, 19)], sl[0]);
      px.poly([P(64, -10), P(70, -10), P(68, 19), P(62, 19)], sl[2]);
    });
    seg(P(84, -4), P(88, 10), sl[0]);
  }
  // a fist closed round a handle; a is the way along the handle to the arm
  function fist(x, y, a, k, sl) {
    const c = Math.cos(a), s = Math.sin(a);
    const P = (u, v) => [x + u * c - v * s, y + u * s + v * c];
    const L = (u0, v0, r0, u1, v1, r1) => {
      const p = P(u0, v0), q = P(u1, v1);
      limb(p[0], p[1], r0, q[0], q[1], r1, k);
    };
    px.outlined(() => {
      L(18, -2, 8, 36, -1, 8);
      L(9, -5, 6, 20, -4, 8);
      for (let i = 3; i >= 0; i--) L(i * 5.2, 8 - i * 0.6, 3, i * 5.2, -1, 3);
      L(12, -8, 4, -1, -4, 3);
      const n = P(-1.6, -4.2);
      px.ellipse(n[0], n[1], 1.8, 1.5, k[3]);
    });
    for (let i = 0; i < 3; i++) seg(P(i * 5.2 + 2.6, 9 - i * 0.6), P(i * 5.2 + 2.6, -1), k[4]);
    seg(P(1, -1), P(12, -4), k[4]);
    for (let i = 0; i < 4; i++) {
      const p = P(i * 5.2 - 1, 6 - i * 0.6);
      px.rect(R(p[0]), R(p[1]), 2, 1, k[2]);
    }
    px.outlined(() => {
      px.poly([P(20, -13), P(70, -16), P(70, 16), P(21, 11)], sl[1]);
      px.poly([P(21, 5), P(70, 8), P(70, 16), P(21, 11)], sl[0]);
      px.poly([P(20, -13), P(23, -13), P(24, 11), P(21, 11)], sl[2]);
    });
  }
  // an open palm held up to stop, thumb on our left
  function stopHand(x, y) {
    x = R(x); y = R(y);
    const hs = [10, 13, 12, 8];
    px.outlined(() => px.poly([[x - 7, y + 9], [x + 9, y + 9], [x + 13, y + 34], [x - 9, y + 34]], YEL[1]));
    px.poly([[x + 5, y + 10], [x + 9, y + 10], [x + 13, y + 34], [x + 7, y + 34]], YEL[0]);
    px.rect(x - 7, y + 12, 16, 1, YEL[0]);
    px.outlined(() => {
      cap(x - 6, y + 6, 3.4, x - 13, y - 2, 2.3, PALM[1]);
      rr(x - 9, y - 1, 19, 12, 4, PALM[0]);
      rr(x - 9, y - 1, 17, 11, 4, PALM[1]);
      hs.forEach((h, i) => rr(x - 9 + 5 * i, y - 2 - h, 4, h + 4, 1, PALM[1]));
    });
    hs.forEach((h, i) => {
      const fx = x - 9 + 5 * i, top = y - 2 - h;
      px.rect(fx + 3, top + 1, 1, h, PALM[0]);
      px.rect(fx, top + 1, 1, h - 2, PALM[2]);
      px.rect(fx + 1, top + 1, 2, 2, PALM[2]);
      px.rect(fx, top + R(h * 0.42), 4, 1, PALM[0]);
      px.rect(fx, top + R(h * 0.76), 4, 1, PALM[0]);
    });
    px.ellipse(x - 5, y + 6, 3, 2.6, PALM[2]);
    px.line(x - 13, y - 3, x - 9, y + 2, PALM[2], 1);
    px.line(x - 1, y + 1, x - 2, y + 8, PALM[0], 1);
    px.line(x + 1, y + 3, x + 7, y + 1, PALM[0], 1);
  }

  // ---------- people ----------
  function body(x, y, k, s, c) {
    const P = L => L.map(p => [x + p[0] * k, y + p[1] * k]);
    px.outlined(() => {
      px.poly(P([[-5, 11], [6, 11], [7, 21], [-6, 21]]), s[0]);
      px.poly(P([[-7, 18], [8, 18], [17, 21], [23, 27], [26, 52], [-25, 52], [-22, 27], [-16, 21]]), c[1]);
    });
    px.poly(P([[13, 20], [17, 21], [23, 27], [26, 52], [16, 52], [18, 30]]), c[0]);
    px.poly(P([[-16, 21], [-9, 19.4], [-17, 27], [-20, 52], [-25, 52], [-22, 27]]), c[2]);
    px.poly(P([[-7, 17.5], [8, 17.5], [6, 22], [0.5, 24], [-5, 22]]), c[0]);
    px.poly(P([[-5, 16], [6, 16], [4, 20], [0.5, 21.4], [-3.5, 20]]), s[0]);
    const f = P([[-12, 32], [-9, 40], [11, 30], [8, 37]]);
    seg(f[0], f[1], c[0]);
    seg(f[2], f[3], c[0]);
  }
  function head(x, y, k, o) {
    const q = o.turn || 0, s = o.skin || SK, h = o.hair || HAIR, tp = o.tip || 0;
    const co = Math.cos(tp), si = Math.sin(tp);
    const P = (u, v) => [x + (u * co - v * si) * k, y + (u * si + v * co) * k];
    const el = (u, v, a, b, c) => { const p = P(u, v); px.ellipse(p[0], p[1], a * k, b * k, c); };
    const dab = (u, v, w, hh, c) => { const p = P(u, v); px.rect(R(p[0]), R(p[1]), w, hh, c); };
    px.outlined(() => {
      if (o.beanie) {
        el(-q, -8, 14.6, 11.5, o.beanie[1]);
      } else {
        for (let i = 0; i < 12; i++) {
          const a = Math.PI * (1 + i / 11);
          el(-1.8 * q + 12.4 * Math.cos(a), -5 + 11 * Math.sin(a), 3.6, 3.6, h[0]);
        }
        el(-1.8 * q, -5, 14, 12.6, h[0]);
        if (o.bob) {
          px.poly([P(-15.8, -6), P(15.8, -6), P(15.4, 9), P(12, 12), P(-12, 12), P(-15.4, 9)], h[0]);
        }
      }
      if (!o.bob) {
        if (q > -0.4) el(-13 + 1.6 * q, 2, 3, 4.2, s[1]);
        if (q < 0.4) el(13 + 1.6 * q, 2, 3, 4.2, s[0]);
      }
      el(0, -1, 13, 13, s[0]);
      el(1.5 * q, 6.5, 10, 9.8, s[0]);
    });
    if (!o.bob && q > -0.4) el(-13 + 1.6 * q, 2.4, 1.2, 2.2, s[0]);
    // the lit part of the face; the right side stays in shade
    el(-1.4, -1.4, 11.7, 12, s[1]);
    el(1.5 * q - 1.3, 5.6, 8.8, 8.8, s[1]);
    el(-6.6 + 1.5 * q, 6, 2.8, 1.8, s[2]);
    el(-5 + q, -5, 4.4, 1.8, s[2]);
    if (o.beanie) {
      const b = o.beanie;
      el(-q, -11.8, 13.6, 5.4, b[1]);
      el(-q - 5, -14.4, 6, 2.6, b[2]);
      px.poly([P(-14.4, -11.4), P(14, -11.4), P(13.8, -6.6), P(-14.2, -6.6)], b[0]);
      for (let u = -12; u <= 12; u += 4) seg(P(u, -10.4), P(u, -7.6), b[1]);
    } else {
      el(-1.5 * q, -13.5, 12.4, 5.6, h[0]);
      el(-12 + q, -5, 2, 4.6, h[0]);
      el(12 + q, -5, 2, 4.6, h[0]);
      if (o.bob) {
        el(-12.6, 1, 2.2, 9, h[0]);
        el(12.8, 1, 2.2, 9, h[0]);
        seg(P(-14, -4), P(-14, 7), h[1]);
        seg(P(-12.6, 0), P(-12.6, 8), h[1]);
      }
      el(-1.8 * q - 3.5, -12.6, 8.6, 3.8, h[1]);
      dab(-10 - q, -12, 3, 1, h[2]);
      dab(-8 - q, -14.4, 3, 1, h[2]);
      dab(-3 - q, -15.6, 4, 1, h[2]);
      dab(-4 - q, -12.4, 2, 1, h[2]);
      dab(2 - q, -13.4, 2, 1, h[2]);
      dab(-6 - q, -11, 2, 1, h[0]);
    }
    if (o.mask) {
      px.poly([P(-13, -3.2), P(12.8, -3.2), P(12.6, 5), P(3.6 * q + 4, 6), P(3.6 * q, 2.8),
        P(3.6 * q - 4, 6), P(-12.6, 5)], o.mask);
    }
    const look = o.look || [0, 0], bl = S % 4, blink = bl > 2.2 && bl < 2.36;
    for (const e of [-1, 1]) {
      const p = P(e * 5.6 + 3.2 * q, 1.4), far = e * q > 0.5;
      const w = far || k < 0.7 ? 4 : 5, hh = o.wide ? 6 : 4;
      const ex = R(p[0] - w / 2), ey = R(p[1] - hh / 2), base = o.mask || s[1];
      if (blink) {
        px.rect(ex, R(p[1]), w, 1, o.mask ? s[1] : K);
      } else {
        px.rect(ex, ey, w, hh, WH);
        px.rect(ex, ey, w, 1, STL[1]);
        px.rect(ex, ey - 1, w, 1, K);
        px.set(ex, ey + hh - 1, base);
        px.set(ex + w - 1, ey + hh - 1, base);
        const pw = k < 0.7 ? 2 : 3;
        const ix = Math.max(ex, Math.min(ex + w - pw, R(ex + (w - pw) / 2 + look[0] * 1.2)));
        const iy = Math.max(ey, Math.min(ey + hh - 3, R(ey + (hh - 3) / 2 + look[1] * 1.6)));
        px.rect(ix, iy, pw, 3, K);
        if (pw > 2) px.set(ix, iy, WH);
      }
      if (!o.mask) {
        let a = -5.2, b = -4.6;
        if (o.brow === "worried") { a = -7; b = -5; }
        if (o.brow === "wary") { if (e < 0) { a = -3.2; b = -5; } else { a = -6.4; b = -6.6; } }
        const i = P(e * 2.8 + 3.2 * q, a), j = P(e * 8.4 + 3.2 * q, b);
        px.line(R(i[0]), R(i[1]), R(j[0]), R(j[1]), h[0], o.bob ? 1 : 2);
      }
    }
    // nose
    seg(P(3.8 * q + 1.2, 3.4), P(3.8 * q + 2, 6.4), s[0]);
    dab(3.8 * q - 1.4, 7, 4, 1, s[0]);
    dab(3.8 * q - 0.4, 4.6, 1, 2, s[2]);
    // mouth
    const m = P(2.6 * q, 11), mx = R(m[0]), my = R(m[1]);
    if (o.mouth === "oh") {
      px.ellipse(mx, my, 2.5, 2.8, K);
      px.rect(mx - 1, my + 1, 3, 1, RED[1]);
    } else if (o.mouth === "grin") {
      px.rect(mx - 5, my - 2, 11, 1, K);
      px.rect(mx - 5, my - 1, 11, 2, K);
      px.rect(mx - 4, my + 1, 9, 1, K);
      px.rect(mx - 3, my + 2, 7, 1, K);
      px.rect(mx - 4, my - 1, 9, 2, WH);
      px.rect(mx - 3, my + 1, 7, 1, WH);
      px.rect(mx - 2, my - 1, 1, 3, STL[1]);
      px.rect(mx + 2, my - 1, 1, 3, STL[1]);
    } else if (o.mouth === "smile") {
      px.rect(mx - 3, my + 1, 7, 1, K);
      px.set(mx - 4, my, K);
      px.set(mx + 4, my, K);
      px.rect(mx - 1, my + 3, 3, 1, s[0]);
    } else {
      px.rect(mx - 3, my, 6, 1, K);
      px.set(mx + 3, my + 1, K);
      px.rect(mx - 1, my + 2, 3, 1, s[0]);
    }
  }

  // ==================== the scenes ====================
  if (scene === 0) {
    room(57, false);
    laptop(52, 118, 20, 54, "#9cc4e4");
    const g = E(0, 0.14), stop = E(0.5, 0.62);
    const shake = stop < 0.5 ? R(Math.sin(S * 20)) : 0;
    const z = 0.75 + 0.25 * g, w = R(44 * z), h = R(27 * z), cx = 82 + shake, y0 = 30;
    envelope(cx, y0, w, h, BLU[2]);
    // the clock on it: hurry, hurry
    const cy = y0 + R(h * (0.7 - 0.07 * g)), r = 5.6 + 2.4 * g;
    const ang = 4 * Math.min(S, 2.9) + 0.8 * Math.max(0, S - 2.9);
    alarmClock(cx, cy, r, ang);
    if (g > 0.8) {
      const d = R(0.5 + 0.5 * Math.sin(S * 5));
      for (const e of [-1, 1]) {
        px.line(cx + e * (11 + d), cy - 5, cx + e * (14 + d), cy - 7, RED[1], 1);
        px.line(cx + e * (11 + d), cy - 1, cx + e * (15 + d), cy - 1, RED[1], 1);
        px.line(cx + e * (11 + d), cy + 3, cx + e * (14 + d), cy + 5, RED[1], 1);
      }
    }
    hook(cx + 6, 35, W2);
    body(19, 38, 0.9, SK, YEL);
    head(19, 38, 0.9, {
      turn: 0.8, tip: stop > 0.5 ? -0.07 : 0.05, wide: stop < 0.5,
      look: stop > 0.5 ? [1, -0.4] : [1, 0.4],
      brow: stop > 0.5 ? "wary" : "worried", mouth: stop > 0.5 ? "flat" : "oh"
    });
    // the finger rushes out, then goes; the palm comes up instead
    const reach = E(0.14, 0.34) * (1 - E(0.45, 0.54));
    if (reach > 0) pointing(30 + 34 * reach, 74 - 29 * reach, 2.4, 0.5, -1, SK, YEL);
    if (stop > 0) stopHand(47, 46 + 34 * (1 - stop));
    return;
  }

  if (scene === 1) {
    room(44, false);
    laptop(3, 104, 1, 51);
    px.poly([[89, 9], [94, 9], [100, 47], [93, 47]], PAPM);
    px.outlined(() => px.ellipse(20, 20, 8, 8, BLU[0]));
    px.ellipse(19.4, 19.2, 7, 7, BLU[1]);
    px.line(14, 18, 17, 14, BLU[2], 1);
    bank(20, 20, 5, WH);
    px.label("Your Bank", 54, 13);
    words(36, 20, [5, 3, 7, 4, 6], INK);
    words(13, 32, [10, 14, 8, 12, 15, 7], PAP0);
    words(12, 37, [7, 12, 16, 9, 11, 9], PAP0);
    words(11, 42, [12, 8, 13, 7], PAP0);
    const g = E(0.1, 0.4), X = 48, Y = 39;
    const gx = R(X + 62 * (1 - g)), gy = R(Y + 30 * (1 - g));
    clip((x, y) => y < 47 && x > 10 && x < 97, () => px.ellipse(gx + 3, gy + 4, 21, 21, PAP0));
    px.outlined(() => limb(gx + 20, gy + 4, 3, gx + 64, gy + 13, 3.6, WOOD));
    px.outlined(() => {
      limb(gx + 19, gy + 4, 3, gx + 25, gy + 5, 3, STL);
      px.ellipse(gx, gy, 20.5, 20.5, STL[0]);
    });
    px.ellipse(gx - 0.6, gy - 0.6, 19.5, 19.5, STL[1]);
    for (let q = 3.1; q < 4.9; q += 0.02)
      px.set(R(gx + 19.2 * Math.cos(q)), R(gy + 19.2 * Math.sin(q)), STL[2]);
    px.ellipse(gx, gy, 18, 18, K);
    px.ellipse(gx, gy, 17.3, 17.3, "#a9d8ea");
    // what is really there is only seen through the glass
    clip((x, y) => (x - gx + 0.4) * (x - gx + 0.4) + (y - gy + 0.4) * (y - gy + 0.4) < 270, () => {
      px.rect(gx - 18, gy - 18, 37, 37, "#eefaff");
      px.line(X - 14, Y - 5, X - 10, Y - 11, "#a9d8ea", 1);
      px.line(X - 12, Y - 4, X - 9, Y - 9, "#a9d8ea", 1);
      head(X, 34, 0.72, {
        skin: PALE, beanie: DK, mask: "#23262f",
        look: [Math.sin(S * 1.3) > 0 ? 1 : -1, 0], mouth: "flat"
      });
      px.rect(X - 20, 39, 41, 1, K);
      px.rect(X - 20, 40, 41, 10, WH);
      px.rect(X - 20, 50, 41, 1, PAP0);
      px.rect(X - 11, 52, 9, 2, PAP0);
      px.rect(X, 52, 10, 2, PAP0);
      px.outlined(() => {
        for (const d of [-15, -12, -9, 9, 12, 15]) px.rect(X + d - 1, 36, 2, 5, PALE[1]);
      });
      for (const d of [-15, -12, -9, 9, 12, 15]) px.rect(X + d - 1, 36, 1, 3, PALE[2]);
      if (g <= 0.985) for (let i = 0; i < 6; i++) px.rect(X - 13 + i * 5, 43, 3, 4, INK);
    });
    if (g > 0.985) {
      px.label("xq7@bnak.zz", X, 44);
      const w = R(16 * E(0.5, 0.62));
      if (w > 0) px.rect(X - 2, 48, w, 2, RED[1]);
    }
    fist(gx + 31, gy + 7, 0.18, SK, YEL);
    // so it is not the bank at all
    const no = E(0.7, 0.8), r = 5 * no;
    if (r > 1) {
      px.outlined(() => px.ellipse(28, 13, r, r, RED[1]));
      if (no > 0.8) {
        px.line(26, 11, 30, 15, WH, 1);
        px.line(30, 11, 26, 15, WH, 1);
        px.line(27, 11, 30, 14, WH, 1);
        px.line(29, 11, 26, 14, WH, 1);
      }
    }
    return;
  }

  if (scene === 2) {
    room(44, false);
    laptop(3, 104, 1, 51);
    const over = E(0.14, 0.4), open = E(0.46, 0.64), hot = over > 0.95;
    words(14, 12, [8, 11, 6, 9], PAP0);
    words(14, 16, [12, 6, 10], PAP0);
    // the blue words
    rr(12, 21, 33, 12, 2, hot ? BLU[1] : BLU[0]);
    if (hot) px.rect(14, 21, 29, 1, BLU[2]);
    px.rect(14, 35, 29, 1, BLU[1]);
    px.label("Your Bank", 26, 26);
    words(11, 39, [9, 13, 7, 8], PAP0);
    words(11, 43, [6, 10, 12], PAP0);
    if (hot) for (let i = 0; i < 2; i++) {
      const f = (S * 0.5 + i / 2) % 1;
      px.rect(R(46 + 6 * f), 26, 2, 2, BLU[1]);
    }
    // light thrown on to the laptop and desk
    px.poly([[54, 57], [104, 57], [112, 61], [46 - 6 * open, 61]], "#d6e6f4");
    // the bank's front, standing out of the screen
    px.outlined(() => {
      px.poly([[52, 12], [79, 1], [106, 12]], STL[1]);
      px.rect(56, 12, 47, 42, STL[1]);
      px.rect(53, 54, 53, 4, STL[1]);
    });
    px.line(54, 11, 78, 1, STL[2], 1);
    px.poly([[63, 11], [79, 4.5], [95, 11]], STL[0]);
    px.rect(53, 12, 53, 1, K);
    px.rect(53, 54, 53, 1, STL[2]);
    px.rect(53, 57, 53, 1, STL[0]);
    // the room behind the door
    px.rect(62, 13, 35, 41, "#2b2447");
    px.rect(68, 17, 23, 31, "#41366a");
    px.poly([[62, 54], [68, 48], [91, 48], [97, 54]], "#41366a");
    clip((x, y) => x >= 62 && x <= 96 && y >= 13 && y <= 53, () => {
      if (open > 0) {
        const bob = R(Math.sin(S * 1.8) * 0.6), cx = 83.5 + 14 * (1 - open), cy = 34 + bob;
        body(cx, cy, 0.86, PALE, ["#1f222c", DK[1], DK[2]]);
        head(cx, cy, 0.86, {
          skin: PALE, beanie: DK, mask: "#1f222c", turn: -0.5, tip: -0.06,
          look: [-1, 0], mouth: "grin"
        });
      }
      const th = open * 1.38, w = Math.max(6, 35 * Math.cos(th)), dy = 4 * Math.sin(th);
      px.outlined(() => px.poly([[62, 12], [62 + w, 12 + dy], [62 + w, 55 - dy], [62, 55]], BLU[1]));
      px.line(62, 14, R(62 + w - 1), R(14 + dy), BLU[2], 1);
      if (w > 14) {
        const pw = R(w - 10);
        for (const y of [18, 36]) {
          px.rect(67, y, pw, 13, BLU[0]);
          px.rect(67, y + 12, pw, 1, BLU[2]);
          px.rect(67 + pw - 1, y, 1, 13, BLU[2]);
        }
      }
      px.outlined(() => px.rect(R(62 + w - 4), 32, 2, 3, GOLD[1]));
      px.set(R(62 + w - 4), 32, GOLD[2]);
    });
    // columns either side, light on the left of each
    for (const x of [56, 98]) {
      px.rect(x, 13, 5, 41, STL[1]);
      px.rect(x + 1, 15, 1, 37, STL[2]);
      px.rect(x + 3, 15, 2, 37, STL[0]);
      px.rect(x, 13, 5, 2, STL[2]);
      px.rect(x, 52, 5, 2, STL[2]);
    }
    px.rect(61, 13, 1, 41, K);
    px.rect(97, 13, 1, 41, K);
    // his fingers round the edge
    if (open > 0.85) {
      px.outlined(() => {
        for (let i = 0; i < 4; i++) limb(97, 38 + i * 4, 1.6, 101, 38 + i * 4, 1.6, PALE);
      });
    }
    arrow(38 + 8 * (1 - over), 31 + 14 * (1 - over));
    return;
  }

  if (scene === 3) {
    room(54, true);
    const a = E(0, 0.13), b = E(0.24, 0.38), calm = E(0.52, 0.64);
    const sw = R(Math.sin(S * 1.6)), sw2 = R(Math.sin(S * 1.6 + 2));
    // the scare
    const lx = 18 + sw, ly = R(16 - 24 * (1 - a));
    envelope(lx, ly, 31, 26, SH);
    padlock(lx, ly + 7);
    hook(lx + 6, ly + 5);
    // the prize
    const rx = 89 + sw2, ry = R(16 - 48 * (1 - b));
    if (b > 0) {
      envelope(rx, ry, 31, 26, SH);
      goldCup(rx, ry + 7);
      hook(rx + 6, ry + 5);
    }
    const toRight = E(0.25, 0.34);
    const turn = (-0.9 + 1.8 * toRight) * (1 - calm);
    px.poly([[30, 55], [78, 55], [86, 61], [30, 61]], WOOD[0]);
    body(51, 24, 0.86, SK, YEL);
    head(51, 24, 0.86, {
      turn, tip: calm > 0.5 ? 0.05 : 0.08 * (toRight > 0.5 ? 1 : -1),
      wide: calm < 0.5, look: calm > 0.5 ? [0, 0] : [toRight > 0.5 ? 1 : -1, 0],
      brow: calm > 0.5 ? "calm" : "worried", mouth: calm > 0.5 ? "smile" : "oh"
    });
    if (calm > 0) stopHand(63, 48 + 32 * (1 - calm));
    if (a > 0.9) px.label("locked!", 18, 50);
    if (b > 0.9) px.label("you won!", 90, 50);
    return;
  }

  if (scene === 4) {
    room(44, false);
    laptop(2, 70, 1, 47);
    px.label("Dear Custmer", 35, 15);
    const u = R(34 * E(0.03, 0.14));
    if (u > 0) px.rect(18, 20, u, 2, RED[1]);
    words(12, 26, [8, 12, 6, 10], INK);
    words(12, 32, [12, 7, 14, 6], INK);
    words(12, 38, [6, 10, 9], INK);
    const sq = E(0.17, 0.32);
    for (const [x, y, w] of [[22, 29, 12], [35, 35, 14]])
      for (let i = 0; i < w * sq; i++) px.set(x + i, y + (i % 4 < 2 ? 0 : 1), RED[1]);
    // the parcel clipped to it
    const p = E(0.4, 0.55), hop = p > 0.9 ? Math.max(0, Math.sin(S * 3)) : 0;
    const l = R(7 * p), r = R(13 * p + hop), DARK = "#17131f";
    px.poly([[66, 59], [70, 55], [107, 52], [107, 61], [68, 61]], WOOD[0]);
    px.outlined(() => {
      px.poly([[70, 34], [70, 33 - l], [101, 33 - r], [105, 30 - r], [105, 31], [99, 34]], DARK);
      px.rect(70, 34, 30, 24, BOX[1]);
      px.poly([[100, 34], [106, 30], [106, 53], [100, 58]], BOX[0]);
    });
    if (p > 0.6) {
      const shut = S % 2.9 > 2.7, gl = R(Math.sin(S * 1.3));
      for (const [x, y, e] of [[81, 30, -1], [92, 29, 1]]) {
        if (shut) px.rect(x - 3, y, 7, 1, GOLD[1]);
        else {
          px.ellipse(x, y, 3.6, 3, GOLD[1]);
          px.ellipse(x - 0.4, y - 0.4, 2.8, 2.2, "#ffe14d");
          px.rect(x + gl, y - 2, 2, 5, K);
          px.set(x - 2, y, WH);
          // a scowling lid, low towards the middle
          px.line(x + e * 4, y - 4, x - e * 4, y - 1, DARK, 2);
        }
      }
    }
    px.rect(70, 34, 30, 1, BOX[2]);
    px.rect(70, 35, 1, 22, BOX[2]);
    px.rect(70, 57, 30, 1, BOX[0]);
    px.rect(83, 34, 5, 9, RED[1]);
    px.rect(83, 34, 1, 9, RED[2]);
    px.rect(87, 34, 1, 9, RED[0]);
    px.outlined(() => {
      px.poly([[68, 33 - l], [101, 33 - r], [101, 28 - r], [68, 28 - l]], BOX[1]);
      px.poly([[68, 28 - l], [101, 28 - r], [106, 24 - r], [74, 24 - l]], BOX[2]);
      px.poly([[101, 33 - r], [106, 29 - r], [106, 24 - r], [101, 28 - r]], BOX[0]);
    });
    const at = x => 28 - l + (l - r) * (x - 68) / 33;
    px.poly([[83, at(83)], [88, at(88)], [88, at(88) + 5], [83, at(83) + 5]], RED[1]);
    px.poly([[83, at(83)], [88, at(88)], [93, at(88) - 4], [88, at(83) - 4]], RED[2]);
    px.line(68, 28 - l, 100, 28 - r, BOX[0], 1);
    // a big paper clip holding the two together
    const X = 62, Y = 13, wire = [];
    const leg = (x, y0, y1) => { for (let y = y0; y !== y1; y += y1 > y0 ? 1 : -1) wire.push([x, y]); };
    const arc = (cx, cy, rx, ry, q0, q1) => {
      for (let i = 0; i <= 30; i++) {
        const q = q0 + (q1 - q0) * i / 30;
        wire.push([cx + rx * Math.cos(q), cy + ry * Math.sin(q)]);
      }
    };
    leg(3, 16, 7);
    arc(5.5, 7, 2.5, 2.5, Math.PI, 2 * Math.PI);
    leg(8, 7, 20);
    arc(4, 20, 4, 4, 0, Math.PI);
    leg(0, 20, 5);
    arc(5.5, 5, 5.5, 5, Math.PI, 2 * Math.PI);
    leg(11, 5, 17);
    px.outlined(() => wire.forEach(q => px.rect(R(X + q[0]), R(Y + q[1]), 2, 2, STL[1])));
    wire.forEach(q => px.set(R(X + q[0]), R(Y + q[1]), STL[2]));
    if (p > 0.8) px.label("open me", 85, 50);
    return;
  }

  if (scene === 5) {
    room(54, true);
    const no = E(0.04, 0.2), tap = E(0.38, 0.56), go = E(0.6, 0.68), away = E(0.64, 0.76), ok = E(0.74, 0.84);
    const cx = 22 + R(Math.sin(S * 1.5));
    // the email and the telephone number it wants you to ring
    envelope(cx, 14, 35, 28, SH);
    handset(cx, 31);
    hook(cx + 6, 19);
    px.label("call us!", 22, 50);
    // no: a red round with a cross, at its corner, so that the telephone is still seen to be one
    if (no > 0.2) {
      const r = 5.4 * no, x = cx + 11, y = 38;
      px.outlined(() => px.ellipse(x, y, r, r, RED[1]));
      if (no > 0.8) [[-2, -2, 2, 2], [2, -2, -2, 2]].forEach(q => px.line(x + q[0], y + q[1], x + q[2], y + q[3], WH, 2));
    }
    // your own phone
    px.rect(57, 8, 40, 46, SH);
    px.poly([[60, 55], [100, 55], [107, 61], [60, 61]], WOOD[0]);
    px.outlined(() => {
      px.rect(92, 14, 2, 8, DK[2]);
      rr(52, 3, 41, 72, 5, DK[1]);
    });
    px.rect(57, 3, 31, 1, DK[2]);
    px.rect(52, 8, 1, 53, DK[2]);
    px.rect(91, 8, 2, 53, DK[0]);
    px.rect(68, 5, 9, 1, DK[0]);
    rr(55, 8, 35, 64, 2, "#dcebf6");
    if (go < 0.5) {
      const d = tap > 0.95 ? 1 : 0;
      rr(62, 15, 23, 24, 3, STL[1]);
      px.outlined(() => rr(61 + d, 13 + d, 23 - d, 23 - d, 3, BLU[1]));
      px.rect(64 + d, 13 + d, 17, 1, BLU[2]);
      px.rect(64, 35, 17, 1, BLU[0]);
      bank(72, 25, 8, WH);
      const GL = [
        ["w....", "www..", "wwwww", "www..", "w...."],
        [".w.w.", "wwwww", "wwwww", ".www.", "..w.."],
        ["..www", "..w.w", "..w..", "www..", "ww..."]
      ];
      [GRN[1], RED[1], GOLD[1]].forEach((c, i) => {
        rr(57 + i * 11, 42, 9, 9, 2, c);
        px.sprite(GL[i], 59 + i * 11, 44, { w: WH });
        rr(57 + i * 11, 55, 9, 9, 2, [GOLD[1], BLU[1], GRN[1]][i]);
      });
    } else {
      // inside the bank's own app: its sign, and somebody to ask
      clip((x, y) => x >= 55 && x <= 89 && y >= 8, () => {
        body(72, 41, 0.76, TAN, BLU);
        head(72, 41, 0.76, {
          skin: TAN, hair: STL, bob: true, turn: -0.25, tip: 0.04,
          look: [0, 0], brow: "calm", mouth: "smile"
        });
        rr(55, 8, 35, 16, 2, BLU[1]);
        px.rect(55, 12, 35, 12, BLU[1]);
        px.rect(57, 8, 31, 1, BLU[2]);
        px.rect(55, 23, 35, 1, BLU[0]);
        bank(72, 16, 7, WH);
      });
      px.label("my bank", 72, 55);
    }
    if (ok > 0) {
      const r = 7 * ok;
      px.outlined(() => px.ellipse(92, 50, r, r, GRN[0]));
      px.ellipse(91.5, 49.4, Math.max(0.5, r - 1), Math.max(0.5, r - 1), GRN[1]);
      if (ok > 0.7) {
        px.line(88, 50, 91, 53, WH, 2);
        px.line(91, 53, 95, 47, WH, 2);
      }
    }
    if (tap > 0 && away < 1) {
      pointing(76 + 36 * (1 - tap) + 40 * away, 30 + 24 * (1 - tap) + 32 * away, 0.5, 0.52, 1, SK, YEL);
    }
    return;
  }

  // scene 6: clicked, the card on the hook, the call, then the bank's shield
  room(48, false);
  laptop(54, 114, 1, 41, PAP, 1, 17);
  const done = t > 0.09, pull = E(0.13, 0.27), call = E(0.29, 0.42), safe = E(0.5, 0.62), free = E(0.58, 0.7);
  const tug = pull > 0.95 && safe < 0.4 ? R(Math.sin(S * 6)) : 0;
  const by = done ? 12 : 11;
  px.rect(69, 13, 33, 10, PAP0);
  px.outlined(() => rr(68, by, 33, done ? 10 : 11, 2, done ? RED[0] : RED[1]));
  px.rect(70, by, 29, 1, done ? RED[1] : RED[2]);
  px.label(done ? "clicked" : "click here", done ? 81 : 84, by + 5);
  if (pull > 0) {
    const cx = 85, cy = R(36 + 40 * (1 - pull)) + tug;
    if (pull > 0.95) px.rect(cx + 17, 30, 3, 7, PAP0);
    px.outlined(() => rr(cx - 16, cy - 9, 33, 19, 2, BLU[1]));
    px.rect(cx - 14, cy - 9, 29, 1, BLU[2]);
    px.rect(cx - 16, cy - 7, 1, 14, BLU[2]);
    px.rect(cx - 16, cy - 5, 33, 4, DK[0]);
    px.rect(cx - 14, cy + 9, 29, 1, BLU[0]);
    px.outlined(() => px.rect(cx - 13, cy + 1, 6, 5, GOLD[1]));
    px.rect(cx - 13, cy + 1, 6, 1, GOLD[2]);
    px.rect(cx - 10, cy + 2, 1, 4, GOLD[0]);
    for (let i = 0; i < 4; i++) px.rect(cx - 3 + i * 5, cy + 5, 3, 1, WH);
    if (free < 1) hook(100 + 12 * free, cy - 1 - 38 * free, STL[0]);
  }
  if (t < 0.2) {
    const m = E(0, 0.07), away = E(0.13, 0.2);
    arrow(R(92 + 2 * m + 16 * away), R(27 - 7 * m + 34 * away));
  }
  if (safe > 0) {
    const cx = 85, cy = 37;
    const shape = (s, half) => [[-14, -11], [-7, -11.5], [0, -14], [7, -11.5], [14, -11], [14, 2], [10, 10], [0, 17], [-10, 10], [-14, 2]]
      .map(q => [cx + (half ? Math.max(0, q[0]) : q[0]) * s, cy + q[1] * s]);
    px.outlined(() => px.poly(shape(safe * 0.88), GRN[2]));
    px.poly(shape(safe * 0.74), GRN[1]);
    px.poly(shape(safe * 0.74, true), GRN[0]);
    if (safe > 0.9) bank(cx, cy, 7, WH);
  }
  // you, turned towards it
  const talking = call > 0.9 && safe < 0.9, calmNow = safe > 0.7;
  body(28, 30, 0.92, SK, YEL);
  head(28, 30, 0.92, {
    turn: 0.75, tip: call > 0.5 ? -0.08 : 0.04,
    wide: done && !calmNow, look: [1, done && !calmNow ? 0.4 : 0],
    brow: done && !calmNow ? "worried" : "calm",
    mouth: calmNow ? "smile" : !done ? "smile" : talking && Math.floor(S * 2.5) % 2 ? "flat" : "oh"
  });
  if (call > 0) {
    const d = R(44 * (1 - call));
    px.outlined(() => rr(10, 18 + d, 7, 30, 2, DK[1]));
    px.rect(10, 20 + d, 1, 25, DK[2]);
    px.rect(12, 18 + d, 3, 1, DK[2]);
    px.rect(16, 20 + d, 1, 25, DK[0]);
    px.outlined(() => {
      limb(8, 45 + d, 4.6, 9, 36 + d, 4.4, SK);
      for (let i = 0; i < 4; i++) limb(8, 30 + i * 4 + d, 1.8, 15, 31 + i * 4 + d, 1.7, SK);
    });
    for (let i = 0; i < 3; i++) px.line(8, 32 + i * 4 + d, 15, 33 + i * 4 + d, SK[4], 1);
    px.outlined(() => {
      px.poly([[3, 45 + d], [14, 46 + d], [16, 75 + d], [-4, 75 + d]], YEL[1]);
      px.poly([[11, 47 + d], [14, 47 + d], [16, 75 + d], [11, 75 + d]], YEL[0]);
      px.poly([[3, 45 + d], [14, 46 + d], [14, 49 + d], [3, 48 + d]], YEL[2]);
    });
    px.line(4, 53 + d, 9, 56 + d, YEL[0], 1);
  }
  if (safe > 0.95) px.label("my bank", 62, 53);
}
