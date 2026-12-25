// "What actually is the cloud?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'What actually is the cloud?', title = 'THE CLOUD';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'The cloud is other people\'s computers working for you online. Your photos live on their machines, not in the sky.',
  'Early diagrams drew the internet as a cloud, because what went on inside it didn\'t matter. The name stuck, even though the machines are firmly on the ground.',
  'Saving a photo to the cloud sends it over the internet to a server room. Powerful computers there store it safely, day or night.',
  'Because it\'s online, you can open it anywhere there\'s a connection. Phone, laptop, or tablet can all fetch that same file.',
  'It isn\'t usually saved just once. Most firms keep copies on several machines, so if one breaks, another still has it.',
  'Sometimes the cloud does the thinking, not just storing. Streaming and smart apps run remotely, then send you the result.',
  'So remember whose computers hold your things, and keep backups of what matters. Without internet, that cloud is just out of reach.'
];
export const seconds = [5.7, 10.5, 6.9, 6.7, 6.1, 7.1, 7.4];

export function draw(scene, t, px) {
  const K = "#1a1a24", W = "#ffffff", ICE = "#dfe8f2", G1 = "#aeb9ca", G2 = "#7a879a";
  const C1 = "#59627a", C0 = "#3a4152", C2 = "#262b3a", U1 = "#4b5a80", U2 = "#7d90c4", SCR = "#1d2a4d";
  const OK = "#4fc07a", GOLD = "#ffc93e", RED = "#e0443f", RD = "#a82c30", SEND = "#1f4f9a";
  const SEA = "#3f8fd6", SE1 = "#8fcbf0", SKY = "#bfe3f5", SAND = "#f0d79a", SAND2 = "#c99a5c";
  const GR = "#7fbf6a", GR2 = "#5f9f55", CREAM = "#f3e9d8", CREAM2 = "#e2d2b8";
  // shade, base, light, nail, crease
  const SKA = ["#8a5030", "#b87344", "#d69460", "#f0c8a8", "#5e3320"];
  const SKB = ["#c98868", "#f0b890", "#ffd8b8", "#ffe8dc", "#8e5a42"];
  const TL = ["#2a6a5e", "#3f9482", "#6cbba6"];
  const S = px.seconds || 0, R = Math.round, PI = Math.PI;
  const E = (a, b) => px.ease(a, b);
  const mix = (a, b, f) => a + (b - a) * f;

  // ---------- shapes ----------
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
    cap(x0 - 0.4, y0 - 0.9, r0 - 0.9, x1 - 0.4, y1 - 0.9, r1 - 0.9, k[1]);
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy) || 1;
    let ux = -dy / L, uy = dx / L;
    if (uy > 0) { ux = -ux; uy = -uy; }
    px.line(R(x0 + ux * r0 * 0.55), R(y0 + uy * r0 * 0.55),
      R(x1 + ux * r1 * 0.55), R(y1 + uy * r1 * 0.55), k[2], 1);
  }
  function along(pts, f) {
    let total = 0;
    const len = [];
    for (let i = 1; i < pts.length; i++) {
      const l = Math.sqrt(Math.pow(pts[i][0] - pts[i - 1][0], 2) + Math.pow(pts[i][1] - pts[i - 1][1], 2));
      len.push(l); total += l;
    }
    let d = f * total;
    for (let i = 0; i < len.length; i++) {
      if (d <= len[i] || i === len.length - 1) {
        const k = Math.max(0, Math.min(1, d / (len[i] || 1)));
        return [mix(pts[i][0], pts[i + 1][0], k), mix(pts[i][1], pts[i + 1][1], k)];
      }
      d -= len[i];
    }
    return pts[0];
  }
  function tick(x, y) {
    px.outlined(() => {
      px.line(x - 5, y, x - 2, y + 3, OK, 3);
      px.line(x - 2, y + 3, x + 5, y - 4, OK, 3);
    });
  }
  function cross(x, y, r) {
    px.outlined(() => {
      px.line(x - r, y - r, x + r, y + r, RED, 3);
      px.line(x + r, y - r, x - r, y + r, RED, 3);
    });
  }

  // ---------- the holiday photo: a red boat, the sea and the sand ----------
  const PC = [SE1, SKY, GOLD, SEA, SE1, SAND, SAND2, W, ICE, RED, RD];
  const PG = [G1, ICE, W, G2, G1, ICE, G1, W, ICE, C1, C0];
  // on: how much of it, from the left, is in colour
  function photo(x, y, w, h, on = 1) {
    x = R(x); y = R(y); w = R(w); h = R(h);
    px.outlined(() => px.rect(x, y, w, h, W));
    const iw = w - 2, ih = h - 2, b = [];
    for (let j = 0; j < ih; j++) { const row = []; for (let i = 0; i < iw; i++) row.push(0); b.push(row); }
    const put = (u, v, n, m, c) => {
      for (let j = v; j < v + m; j++) for (let i = u; i < u + n; i++)
        if (j >= 0 && j < ih && i >= 0 && i < iw) b[j][i] = c;
    };
    const hz = R(ih * 0.5), sd = R(ih * 0.8), cx = R(iw * 0.4), lo = Math.max(1, R(ih * 0.18));
    put(0, hz - lo, iw, lo, 1);
    const s = Math.max(2, R(ih * 0.24)), sx = iw - s - 1;
    put(sx, 1, s, s, 2);
    if (s > 3) { put(sx, 1, 1, 1, 0); put(sx + s - 1, 1, 1, 1, 0); put(sx, s, 1, 1, 0); put(sx + s - 1, s, 1, 1, 0); }
    put(0, hz, iw, sd - hz, 3);
    put(0, sd, iw, ih - sd, 5);
    if (ih > 8) {
      put(iw - 5, hz + 1, 3, 1, 4);
      put(1, sd - 1, 3, 1, 4);
      put(0, ih - 1, R(iw * 0.45), 1, 6);
    }
    const sh = Math.max(2, R(ih * 0.4));
    for (let i = 0; i < sh; i++) {
      const n = Math.floor(i * 0.5);
      put(cx - n, hz - sh + i, n, 1, 8);
      put(cx, hz - sh + i, 1 + Math.floor(i * 0.75), 1, 7);
    }
    const ht = Math.max(1, R(ih * 0.14)), hw = Math.max(2, R(iw * 0.2));
    for (let i = 0; i < ht; i++) put(cx - hw + i, hz + i, 2 * hw + 1 - 2 * i, 1, ht > 1 && i === ht - 1 ? 10 : 9);
    for (let j = 0; j < ih; j++) for (let i = 0; i < iw; i++)
      px.set(x + 1 + i, y + 1 + j, (i < on * iw ? PC : PG)[b[j][i]]);
  }

  // ---------- the computers ----------
  function unit(x, y, w, i, on) {
    const room = Math.max(2, w - 5), dk = on ? SCR : C1;
    px.rect(x, y, w, 4, on ? U1 : G1);
    px.rect(x, y, w, 1, on ? U2 : ICE);
    if (i % 2 === 0) { for (let u = 1; u + 1 <= room; u += 3) px.rect(x + u, y + 1, 2, 2, dk); }
    else px.rect(x + 1, y + 2, room, 1, dk);
    for (let u = 0; u < 2; u++) {
      const lit = Math.floor(S * 0.9 + i * 1.7 + u * 2.5 + x * 0.3) % 4 ? OK : GOLD;
      px.set(x + w - 2 - u * 2, y + 2, on ? lit : C1);
    }
  }
  // a tall cabinet with its top and its right side showing
  function rack(x, y, w, h, d, on = true) {
    px.outlined(() => {
      for (let i = d; i >= 1; i--) {
        px.rect(x + i, y - i, w, 1, on ? G2 : G1);
        px.rect(x + w - 1 + i, y - i, 1, h, on ? C2 : C1);
      }
      px.rect(x, y, w, h, on ? C0 : G2);
    });
    px.rect(x, y, w, 1, on ? C1 : G1);
    px.rect(x, y, 1, h, on ? C1 : G1);
    for (let v = y + 2, i = 0; v + 4 <= y + h; v += 5, i++) unit(x + 2, v, w - 4, i, on);
  }
  // a building with its front wall cut open; b is the row it stands on
  function serverRoom(x, y, w, b) {
    px.outlined(() => {
      px.rect(x, y + 4, w, b - y - 4, G1);
      px.rect(x - 2, y, w + 4, 5, G2);
    });
    px.rect(x - 2, y, w + 4, 1, ICE);
    px.rect(x - 2, y + 4, w + 4, 1, C1);
    px.rect(x, y + 5, 1, b - y - 5, ICE);
    px.rect(x + w - 1, y + 5, 1, b - y - 5, G2);
    px.rect(x + 2, y + 7, w - 4, b - y - 7, K);
    px.rect(x + 3, y + 8, w - 6, b - y - 8, CREAM);
    px.rect(x + 3, y + 8, w - 6, 1, W);
    px.rect(x + 3, b - 3, w - 6, 3, G2);
  }

  // ---------- phone, tablet and the hand that holds them ----------
  function phone(x, y, w, h) {
    px.outlined(() => { px.rect(x + w, y + 7, 1, 4, C1); rr(x, y, w, h, 3, C0); });
    px.rect(x + 3, y, w - 6, 1, G2);
    px.rect(x, y + 3, 1, h - 6, G2);
    rr(x + 2, y + 2, w - 4, h - 4, 2, SCR);
    px.rect(x + R(w / 2) - 1, y + 3, 2, 1, K);
    px.rect(x + R(w / 2) - 3, y + h - 4, 6, 1, C1);
  }
  // a thumb with its nail and the crease of its joint
  function thumb(x0, y0, x1, y1, k) {
    px.outlined(() => limb(x0, y0, 4, x1, y1, 2.9, k));
    px.ellipse(x1, y1 - 0.6, 1.3, 1.5, k[3]);
    const mx = R(mix(x1, x0, 0.55)), my = R(mix(y1, y0, 0.55));
    px.line(mx - 1, my, mx + 1, my, k[0], 1);
  }
  // draws the hand behind and the phone; what comes back draws thumb and fingers in front
  function phoneInHand(x, y, w, h, k) {
    const cx = x + w / 2 - 1, b = y + h, up = R(h * 0.36);
    px.outlined(() => limb(cx, b - 5, w / 2 + 2, cx, b + 30, w * 0.4 + 1, k));
    phone(x, y, w, h);
    return () => {
      for (let i = 0; i < 4; i++) {
        const fy = b - 21 + i * 5;
        px.outlined(() => limb(x + w + 2, fy, 2.2, x + w, fy, 2, k));
      }
      thumb(x - 1, b - 1, x + 3, b - up, k);
      px.ellipse(x + 1.5, b + 4, 3, 3, k[1]);
    };
  }
  function tablet(x, y, w, h) {
    px.outlined(() => rr(x, y, w, h, 3, G1));
    px.rect(x + 3, y, w - 6, 1, W);
    px.rect(x, y + 3, 1, h - 6, W);
    px.rect(x + 3, y + h - 1, w - 6, 1, G2);
    px.rect(x + w - 1, y + 3, 1, h - 6, G2);
    rr(x + 2, y + 3, w - 4, h - 6, 1, SCR);
    px.rect(x + R(w / 2) - 1, y + 1, 2, 1, C0);
  }
  function cuff(x, y, w) {
    px.outlined(() => px.rect(x, y, w, 20, TL[1]));
    px.rect(x, y, w, 1, TL[2]);
    px.rect(x + w - 5, y + 1, 5, 20, TL[0]);
  }
  // three small squares, one lit: the screen is waiting
  function waiting(x, y) {
    for (let i = 0; i < 3; i++) px.rect(x + i * 5, y, 2, 2, i === Math.floor(S * 2) % 3 ? W : U2);
  }

  // ================= 0: the cloud opens, and it is computers =================
  if (scene === 0) {
    px.rect(0, 0, 107, 61, "#3f6fb0");
    px.rect(0, 33, 107, 14, "#6d9bd0");
    px.ellipse(26, 52, 38, 10, GR2);
    px.ellipse(96, 53, 36, 9, GR2);
    px.rect(0, 47, 107, 14, GR);
    const puffs = list => px.outlined(() => {
      for (const p of list) px.ellipse(p[0], p[1], p[2], p[3], G1);
      for (const p of list) px.ellipse(p[0] - 0.7, p[1] - 1.2, p[2] - 1.1, p[3] - 1.3, ICE);
      for (const p of list) px.ellipse(p[0] - p[2] * 0.2, p[1] - p[3] * 0.26, p[2] * 0.62, p[3] * 0.56, W);
    });
    const up = E(0.1, 0.36);
    puffs([[46, 38, 9, 9], [97, 38, 8, 9], [58, 31, 12, 10], [88, 31.5, 12, 10], [73, 30.5, 14, 10.5]]);
    if (up > 0) {
      px.rect(45, 48, 54, 3, G2);
      px.rect(45, 48, 54, 1, G1);
      rack(48, 28, 14, 22, 3);
      rack(63, 28, 14, 22, 3);
      rack(78, 28, 14, 22, 3);
    }
    const front = [
      [58, 32, 13, 10.5, 44, 37, 5.5, 5.5], [74, 31, 14, 11, 99.5, 36, 5, 5.5],
      [88, 32, 12, 11, 100, 40, 5, 5], [48, 41, 11, 8.5, 42, 41.5, 6, 5.5],
      [62, 42, 15, 8.5, 43, 46.5, 7.5, 4.5], [84, 42, 15, 8.5, 99.5, 46.5, 5.5, 4.5],
      [96, 41, 8, 8.5, 101, 43, 4.3, 5]
    ];
    puffs(front.map(p => [mix(p[0], p[4], up), mix(p[1], p[5], up), mix(p[2], p[6], up), mix(p[3], p[7], up)]));
    const grip = phoneInHand(5, 20, 22, 34, SKA);
    photo(7, 25, 16, 13);
    grip();
    const f = E(0.46, 0.7);
    if (f > 0) photo(mix(7, 62, f), mix(25, 32, f) - 4 * Math.sin(PI * f), 16, 13);
    if (up >= 1) px.label("computers", 71, 54);
    return;
  }

  // ================= 1: a cloud drawn over the muddle; the real thing =================
  if (scene === 1) {
    const PAPER = "#fffaf0";
    px.rect(0, 0, 107, 61, SAND2);
    for (let i = 0; i < 7; i++) px.rect(0, 5 + i * 9, 107, 1, "#b58648");
    px.rect(6, 58, 65, 2, "#9a7040");
    px.rect(70, 6, 2, 54, "#9a7040");
    px.outlined(() => px.rect(4, 3, 65, 54, PAPER));
    px.rect(4, 56, 65, 1, CREAM2);
    px.rect(68, 3, 1, 54, CREAM2);
    px.outlined(() => px.rect(36, 4, 3, 3, RED));
    px.set(36, 4, W);
    // four computers, each joined to what is in the middle
    for (const l of [[17, 19, 25, 31], [56, 19, 47, 25], [18, 37, 26, 32], [55, 37, 48, 34]])
      px.line(l[0], l[1], l[2], l[3], SEA, 1);
    for (const c of [[12, 12], [61, 12], [12, 43], [61, 43]]) {
      px.outlined(() => px.rect(c[0] - 5, c[1] - 4, 11, 8, SKY), SEA);
      px.rect(c[0] - 4, c[1] - 3, 4, 1, W);
      px.rect(c[0] - 4, c[1] - 2, 1, 2, W);
      px.rect(c[0] - 1, c[1] + 5, 3, 1, SEA);
      px.rect(c[0] - 4, c[1] + 6, 9, 1, SEA);
    }
    // what really goes on in between: boxes and a muddle of wires
    const wire = (a, b, m, c) => {
      let last = null;
      for (let s = 0; s <= 16; s++) {
        const u = s / 16, v = 1 - u;
        const p = [R(v * v * a[0] + 2 * u * v * m[0] + u * u * b[0]), R(v * v * a[1] + 2 * u * v * m[1] + u * u * b[1])];
        if (last) px.line(last[0], last[1], p[0], p[1], c, 1);
        last = p;
      }
    };
    const B = [[25, 31], [33, 20], [46, 24], [36, 35], [48, 34]];
    wire(B[0], B[1], [22, 18], RED);
    wire(B[0], B[2], [38, 38], OK);
    wire(B[1], B[4], [34, 32], GOLD);
    wire(B[1], B[2], [40, 14], C1);
    wire(B[3], B[2], [32, 22], RED);
    wire(B[0], B[4], [36, 16], SEA);
    wire(B[3], B[4], [44, 28], OK);
    wire(B[1], B[3], [46, 30], C1);
    for (const b of B) {
      px.outlined(() => px.rect(b[0] - 4, b[1] - 2, 8, 4, G1), C0);
      px.rect(b[0] - 4, b[1] - 2, 8, 1, ICE);
      px.rect(b[0] - 3, b[1], 2, 1, C0);
      px.set(b[0], b[1], C0);
      px.set(b[0] + 2, b[1], OK);
    }
    // the cloud
    const EL = [[26, 32, 8.5, 7.5], [35, 24, 10.5, 9.5], [45, 27, 8.5, 7.5], [48.5, 33, 7.5, 6.5], [37, 34, 15, 6]];
    const CX = 37, CY = 30, A0 = PI * 0.8;
    const inside = (x, y) => y <= 39 && EL.some(e => Math.pow((x - e[0]) / e[2], 2) + Math.pow((y - e[1]) / e[3], 2) <= 1);
    const come = E(0, 0.1), g = E(0.1, 0.38), f = E(0.38, 0.5), out = E(0.5, 0.58);
    for (let y = 12; y <= 41; y++) for (let x = 15; x <= 58; x++) {
      if (!inside(x, y)) continue;
      const edge = !inside(x - 2, y) || !inside(x + 2, y) || !inside(x, y - 2) || !inside(x, y + 2);
      if (edge) {
        let a = (Math.atan2(y - CY, x - CX) - A0) / (2 * PI);
        a -= Math.floor(a);
        if (g >= 1 || a < g) px.set(x, y, SEA);
      } else if (f > 0 && x <= 16 + 42 * f) {
        px.set(x, y, !inside(x + 3, y + 4) ? SKY : !inside(x + 6, y + 8) ? ICE : W);
      }
    }
    if (t > 0.57) px.label("drawing", 36, 51);

    // the hand that draws it
    const away = Math.max(1 - come, out);
    if (away < 1) {
      const a = A0 + g * 2 * PI;
      let r = 30;
      while (r > 0 && !inside(CX + r * Math.cos(a), CY + r * Math.sin(a))) r -= 0.5;
      let x = CX + r * Math.cos(a), y = CY + r * Math.sin(a);
      if (f > 0) {
        const back = E(0.38, 0.41);
        x = mix(x, 18 + 37 * f, back);
        y = mix(y, 29 + 6 * Math.sin(f * PI * 5), back);
      }
      x = R(x + 85 * away); y = R(y + 28 * away);
      const k = SKB;
      px.outlined(() => {
        limb(x + 26, y + 9, 9.5, x + 50, y + 25, 9, k);
        limb(x + 13, y + 13, 3.4, x + 25, y + 15, 4.4, k);
        limb(x + 11, y + 8, 3.6, x + 25, y + 9, 4.6, k);
      });
      px.line(x + 12, y + 11, x + 23, y + 12, k[4], 1);
      px.outlined(() => {
        px.poly([[x + 50, y + 12], [x + 84, y + 35], [x + 72, y + 54], [x + 38, y + 31]], U2);
        px.poly([[x + 42, y + 25], [x + 76, y + 48], [x + 72, y + 54], [x + 38, y + 31]], U1);
        px.poly([[x + 50, y + 12], [x + 54, y + 15], [x + 42, y + 34], [x + 38, y + 31]], W);
      });
      const at = (l, s) => [x + 0.62 * l + 0.78 * s, y - 0.78 * l + 0.62 * s];
      px.outlined(() => {
        px.poly([at(0, -0.6), at(5, -1.6), at(5, 1.6), at(0, 0.6)], C0);
        px.poly([at(4, -2.6), at(26, -2.6), at(26, 2.6), at(4, 2.6)], SEA);
        px.poly([at(4, -2.4), at(26, -2.4), at(26, -0.8), at(4, -0.8)], SE1);
        px.poly([at(22, -2.6), at(26, -2.6), at(26, 2.6), at(22, 2.6)], SCR);
      });
      px.outlined(() => {
        limb(x + 23, y + 8, 4.6, x + 9, y, 3.2, k);
        limb(x + 27, y + 1, 5, x + 9, y - 7, 3.4, k);
        px.ellipse(x + 8, y - 7.6, 1.8, 1.4, k[3]);
      });
      px.ellipse(x + 27, y + 7, 5.5, 6, k[1]);
      px.line(x + 17, y - 5, x + 16, y - 2, k[0], 1);
    }

    // the real machine, standing on the ground
    const sl = E(0.58, 0.72);
    if (sl > 0) {
      const x = R(73 + 36 * (1 - sl));
      px.rect(x - 1, 0, 40, 61, K);
      px.rect(x, 0, 40, 61, SKY);
      px.rect(x, 30, 40, 16, ICE);
      for (let i = 0; i < 40; i++) {
        const h = R(5 + 4 * Math.sin((i + 4) / 9));
        px.rect(x + i, 45 - h, 1, h, GR2);
      }
      px.rect(x, 45, 40, 16, GR);
      px.rect(x + 2, 50, 40, 7, G2);
      px.rect(x + 2, 50, 40, 1, G1);
      px.rect(x + 2, 57, 40, 1, C1);
      rack(x + 6, 17, 20, 37, 4);
      if (sl >= 1) px.label("real", 90, 7);
    }
    return;
  }

  // ================= 2: phone, mast, buried cable, server room =================
  if (scene === 2) {
    const stage = t > 0.78 ? 2 : t > 0.7 ? 1 : 0;
    const hi = [SKY, "#7d7fb5", "#27345e"][stage], low = [ICE, "#e6a98a", "#354577"][stage];
    px.rect(0, 0, 107, 61, hi);
    px.rect(0, 32, 107, 12, low);
    if (stage === 2) {
      for (const s of [[3, 4], [22, 5], [27, 11], [33, 3], [34, 24], [52, 6], [55, 16], [51, 27], [104, 4], [36, 33]])
        px.set(s[0], s[1], W);
      px.ellipse(12, 8, 5, 5, SAND);
      px.ellipse(14.6, 6.6, 4.4, 4.4, hi);
    } else {
      px.outlined(() => px.ellipse(12, 8 + 40 * E(0.56, 0.78), 5, 5, GOLD));
      if (t < 0.56) px.rect(9, 5, 3, 1, SAND);
    }
    px.rect(0, 44, 107, 17, "#8a6a48");
    px.rect(0, 44, 107, 2, stage === 2 ? GR2 : GR);
    px.rect(0, 46, 107, 1, "#6f5236");
    for (let i = 0; i < 16; i++) px.rect((i * 23 + 34) % 105, 48 + (i * 7) % 11, 3, 1, "#6f5236");
    // the cable under the ground
    const run = [[43, 45], [43, 54], [81, 54], [81, 45]];
    px.outlined(() => { for (let i = 0; i < 3; i++) px.line(run[i][0], run[i][1], run[i + 1][0], run[i + 1][1], G2, 3); });
    for (let i = 0; i < 3; i++) px.line(run[i][0], run[i][1], run[i + 1][0], run[i + 1][1], ICE, 1);
    serverRoom(57, 12, 48, 44);
    for (let i = 0; i < 3; i++) rack(61 + i * 14, 26, 11, 17, 2);
    // the phone mast
    px.outlined(() => {
      px.line(42, 13, 38, 44, G2, 1);
      px.line(44, 13, 48, 44, G2, 1);
      for (const b of [[41, 20, 45], [40, 27, 46], [39, 35, 47]]) px.line(b[0], b[1], b[2], b[1], G2, 1);
      px.line(41, 20, 46, 27, G1, 1);
      px.line(46, 27, 39, 35, G1, 1);
      px.line(39, 35, 48, 43, G1, 1);
      px.rect(38, 11, 11, 1, G2);
      px.rect(38, 7, 2, 8, ICE);
      px.rect(42, 5, 3, 9, ICE);
      px.rect(47, 7, 2, 8, ICE);
    });
    px.rect(39, 7, 1, 8, G1);
    px.rect(44, 5, 1, 9, G1);
    px.rect(48, 7, 1, 8, G1);
    const grip = phoneInHand(5, 17, 22, 34, SKA);
    photo(7, 22, 16, 13);
    grip();
    const shown = t < 0.06 ? 0 : t < 0.5 ? 1 + Math.floor(S * 2) % 3 : 3;
    for (let k = 0; k < shown; k++) {
      const r = 4 + k * 3;
      for (let a = -1.0; a <= 0.3; a += 0.05)
        px.set(R(27 + r * Math.cos(a)), R(19 + r * Math.sin(a)), stage === 2 ? SAND : SEND);
    }
    const q = E(0.1, 0.54);
    if (q > 0) {
      const p = along([[15, 28], [43, 10], [43, 54], [81, 54], [81, 33]], q);
      const big = E(0.48, 0.54), w = mix(12, 16, big), h = mix(10, 13, big);
      photo(p[0] - w / 2, p[1] - h / 2, w, h);
    }
    if (t > 0.3) px.label("server room", 82, 6);
    return;
  }

  // ================= 3: one photo in the far building, three devices =================
  if (scene === 3) {
    px.rect(0, 0, 107, 61, SKY);
    px.ellipse(53, 53, 92, 29, GR2);
    px.ellipse(53, 72, 96, 34, GR);
    serverRoom(36, 1, 34, 25);
    rack(40, 12, 11, 12, 2);
    rack(54, 12, 11, 12, 2);
    photo(46, 11, 13, 11);
    // the table
    px.rect(0, 50, 107, 1, K);
    px.rect(0, 51, 107, 10, SAND2);
    px.rect(0, 51, 107, 1, SAND);
    // laptop
    px.outlined(() => {
      rr(33, 32, 37, 20, 2, G1);
      for (let i = 0; i < 7; i++) px.rect(32 - R(i / 2), 52 + i, 39 + 2 * R(i / 2), 1, i === 6 ? G2 : G1);
    });
    px.rect(35, 32, 33, 1, W);
    px.rect(33, 34, 1, 17, W);
    px.rect(35, 34, 33, 16, SCR);
    px.rect(32, 52, 39, 1, ICE);
    for (let j = 0; j < 12; j++) { px.rect(34 + j * 3, 53, 2, 1, C1); px.rect(33 + j * 3, 55, 2, 1, C1); }
    px.rect(46, 57, 11, 1, G2);
    // tablet and phone, held
    px.outlined(() => limb(93, 52, 9.5, 93, 80, 9, SKA));
    tablet(77, 22, 25, 31);
    const grip = phoneInHand(5, 28, 18, 28, SKA);
    const dev = [
      { a: 0.06, line: [[30, 13], [13, 13], [13, 22]], fly: [[52, 16], [14, 14], [13, 37]], p: [7, 32, 12, 11] },
      { a: 0.24, line: [[52, 23], [52, 26]], fly: [[52, 16], [51, 42]], p: [40, 35, 23, 14] },
      { a: 0.42, line: [[74, 13], [89, 13], [89, 16]], fly: [[52, 16], [89, 14], [89, 35]], p: [80, 28, 19, 14] }
    ];
    for (const d of dev) if (t >= d.a + 0.18) photo(d.p[0], d.p[1], d.p[2], d.p[3]);
    grip();
    thumb(100, 57, 97, 48, SKA);
    px.ellipse(97.5, 58, 3.5, 3, SKA[1]);
    cuff(82, 59, 23);
    // the way each copy takes
    for (const d of dev) {
      const g = E(d.a, d.a + 0.1);
      if (g <= 0) continue;
      for (let i = 0; i <= 60 * g; i++) {
        const p = along(d.line, i / 60);
        px.rect(R(p[0]), R(p[1]), 2, 2, SEND);
      }
      if (g >= 1) {
        const e = d.line[d.line.length - 1];
        px.rect(e[0] - 2, e[1] + 1, 6, 1, SEND);
        px.rect(e[0] - 1, e[1] + 2, 4, 1, SEND);
        px.rect(e[0], e[1] + 3, 2, 1, SEND);
      }
    }
    for (const d of dev) {
      const f = E(d.a + 0.03, d.a + 0.18);
      if (f <= 0 || t >= d.a + 0.18) continue;
      const p = along(d.fly, f), w = mix(13, d.p[2], f), h = mix(11, d.p[3], f);
      photo(p[0] - w / 2, p[1] - h / 2, w, h);
    }
    return;
  }

  // ================= 4: three copies; one machine breaks in two =================
  if (scene === 4) {
    px.rect(0, 0, 107, 61, ICE);
    px.rect(0, 47, 107, 14, G1);
    px.rect(0, 47, 107, 1, G2);
    const bad = t > 0.56, shake = bad && t < 0.61 ? (Math.floor(t * 100) % 2 ? 1 : -1) : 0;
    const X = [4, 38 + shake, 72], TOP = 19;
    for (let i = 0; i < 3; i++) {
      px.rect(X[i] + 1, 57, 28, 2, "#94a0b4");
      rack(X[i], TOP, 26, 37, 4, i !== 1 || !bad);
    }
    const c2 = E(0.12, 0.27), c3 = E(0.27, 0.42);
    photo(X[0] + 3, 26, 20, 17);
    if (c2 > 0) photo(mix(7, X[1] + 3, c2), 26, 20, 17, bad ? 0 : 1);
    if (c3 > 0) photo(mix(41, 75, c3), 26, 20, 17);
    if (bad) {
      const cr = [[17, -5], [12, 4], [17, 12], [11, 18], [17, 26], [13, 31], [18, 37]];
      const crackX = y => {
        const v = Math.max(-5, Math.min(37, y - TOP));
        for (let i = 0; i < 6; i++)
          if (v <= cr[i + 1][1]) return R(X[1] + mix(cr[i][0], cr[i + 1][0], (v - cr[i][1]) / (cr[i + 1][1] - cr[i][1])));
        return X[1] + 18;
      };
      // the right half slips down, so that nothing on it meets any more
      const off = R(3 * E(0.6, 0.67));
      if (off > 0) for (let y = 60; y >= 14; y--) for (let x = crackX(y - off); x <= X[1] + 30; x++) {
        const c = y - off < 14 ? ICE : px.get(x, y - off);
        if (c) px.set(x, y, c);
      }
      const g = E(0.56, 0.62) * 6;
      for (let i = 0; i < 6; i++) {
        const f = Math.min(1, g - i);
        if (f <= 0) break;
        const a = cr[i], b = cr[i + 1];
        px.line(X[1] + a[0], TOP + a[1], R(X[1] + mix(a[0], b[0], f)), R(TOP + mix(a[1], b[1], f)), K, 3);
      }
    }
    if (t > 0.65) cross(53, 7, 4);
    if (t > 0.74) { tick(19, 7); tick(87, 7); }
    return;
  }

  // ================= 5: a computer far away does the work =================
  if (scene === 5) {
    // a word goes out in one language, is worked out in the far machines, and comes home in another
    px.rect(0, 0, 107, 61, SKY);
    px.ellipse(53, 53, 92, 22, GR2);
    px.ellipse(53, 72, 96, 40, GR);
    const g = E(0.1, 0.28), w = E(0.34, 0.62), b = E(0.66, 0.82);
    serverRoom(60, 14, 43, 57);
    rack(65, 26, 13, 26, 3);
    rack(83, 26, 13, 26, 3);
    const GL = { H: "101101101111101101101", O: "111101101101101101111", L: "100100100100100100111", A: "010101101111101101101", E: "111100100110100100111", K: "101101110100110101101", S: "111100100111001001111", U: "101101101101101101111" };
    const word = (cx, y, all, c) => { [...all].forEach((l, n) => { const x0 = cx - all.length * 2 + n * 4; for (let q = 0; q < 21; q++) if (GL[l][q] === "1") px.rect(x0 + q % 3, y + Math.floor(q / 3), 1, 1, c); }); };
    // `f` of the card is done: green, with its letters right; the rest is still being tried
    const card = (cx, cy, f) => {
      const x = R(cx) - 13, y = R(cy) - 7;
      px.outlined(() => px.rect(x, y, 26, 14, SAND));
      px.rect(x, y, 26, 1, CREAM);
      if (f > 0) { px.rect(x, y, R(26 * f), 14, "#8fdc9a"); px.rect(x, y, R(26 * f), 1, "#d6f7d2"); }
      const n = Math.round(5 * f), tries = "KSUEAHLO";
      word(x + 13, y + 4, f <= 0 ? "HOLA" : [..."HELLO"].map((l, k) => (k < n ? l : tries[(Math.floor(S * 9) + k * 3) % 8])).join(""), K);
      if (f > 0 && f < 1) px.rect(x + R(26 * f), y, 1, 14, GOLD);
    };
    // the way out and the way home
    const way = (y, d, q) => {
      if (q <= 0) return;
      px.rect(d > 0 ? 40 : 55 - R(13 * q), y, R(13 * q), 2, SEND);
      if (q >= 1) for (let n = 0; n < 4; n++) px.rect(d > 0 ? 53 + n : 41 - n, y - 3 + n, 1, 8 - 2 * n, SEND);
    };
    way(22, 1, E(0.04, 0.12));
    way(43, -1, E(0.6, 0.68));
    if (g >= 1 && b <= 0) card(81.5, 39, w);
    // the tablet at home
    px.outlined(() => limb(17, 50, 11, 17, 80, 10, SKA));
    tablet(3, 14, 33, 37);
    if (g <= 0) card(19.5, 31, 0);
    else if (b >= 1) card(19.5, 31, 1);
    else waiting(13, 30);
    thumb(9, 54, 12, 46, SKA);
    px.ellipse(11.5, 56, 3.6, 3, SKA[1]);
    cuff(5, 58, 25);
    if (g > 0 && g < 1) card(mix(19.5, 81.5, g), mix(31, 39, g) - 12 * Math.sin(g * PI), 0);
    if (b > 0 && b < 1) card(mix(81.5, 19.5, b), mix(39, 31, b) + 10 * Math.sin(b * PI), 1);
    if (t > 0.3) px.label("thinks here", 81, 6);
    return;
  }

  // ================= 6: the line is cut; your own copy still opens =================
  const cut = t > 0.2, open = E(0.42, 0.52), happy = open >= 1;
  px.rect(0, 0, 107, 61, CREAM);
  px.rect(0, 44, 72, 17, CREAM2);
  // outside, beyond the wall of the house
  px.rect(76, 0, 31, 61, SKY);
  px.rect(76, 46, 31, 15, GR);
  px.rect(76, 46, 31, 1, GR2);
  px.outlined(() => { px.line(76, 54, 92, 54, SEA, 1); px.line(92, 54, 92, 50, SEA, 1); });
  serverRoom(80, 13, 24, 50);
  rack(85, 25, 12, 24, 2);
  photo(84, 31, 14, 11);
  px.rect(71, 0, 5, 61, K);
  px.rect(72, 0, 3, 61, SKA[1]);
  for (let i = 0; i < 16; i++) px.rect(72, i * 4 + 3, 3, 1, SKA[0]);

  // the owner, from the chest up
  const H = "#3a241c", H1 = "#5e3d2c", k = SKA, BLUSH = "#d0785a";
  px.outlined(() => {
    px.poly([[-5, 62], [-4, 47], [2, 42], [10, 39], [21, 39], [28, 42], [32, 47], [33, 62]], TL[1]);
    px.poly([[25, 41], [28, 42], [32, 47], [33, 62], [27, 62]], TL[0]);
    px.poly([[-2, 46], [3, 42], [10, 40], [10, 42], [3, 45], [-1, 49]], TL[2]);
  });
  px.outlined(() => { px.rect(11, 33, 9, 7, k[0]); px.ellipse(15.5, 40, 4.5, 2.5, k[0]); });
  px.outlined(() => {
    px.ellipse(4.5, 26, 2.2, 3.2, k[1]);
    px.ellipse(26.5, 26, 2.2, 3.2, k[0]);
    px.ellipse(15.5, 24, 10.6, 11.6, k[0]);
    px.ellipse(14.8, 23.4, 9.9, 11, k[1]);
  });
  px.ellipse(10, 19.5, 3, 1.4, k[2]);
  px.outlined(() => {
    for (const h of [[6.5, 16, 3.6, 5], [11, 12.5, 5.5, 4.6], [18, 12, 5.8, 4.4], [24, 16, 3.6, 5]])
      px.ellipse(h[0], h[1], h[2], h[3], H);
  });
  px.line(6, 13, 9, 10, H1, 1);
  px.line(14, 10, 18, 9, H1, 1);
  px.line(5, 16, 5, 18, H1, 1);
  for (const e of [9, 18]) {
    px.rect(e, 23, 4, 4, W);
    px.rect(e + 2, 24, 2, 3, K);
  }
  if (cut && !happy) {
    px.line(9, 21, 12, 20, H, 1);
    px.line(18, 20, 21, 21, H, 1);
  } else {
    px.rect(9, 20, 4, 1, H);
    px.rect(18, 20, 4, 1, H);
  }
  px.rect(15, 26, 2, 3, k[2]);
  px.rect(15, 29, 3, 1, k[0]);
  px.rect(7, 28, 3, 2, BLUSH);
  px.rect(21, 28, 3, 2, BLUSH);
  if (happy) {
    px.set(11, 30, k[4]);
    px.set(20, 30, k[4]);
    px.rect(12, 31, 8, 1, W);
    px.rect(13, 32, 6, 1, RD);
    px.rect(14, 33, 4, 1, k[4]);
  } else if (cut) {
    px.rect(13, 31, 6, 1, k[4]);
    px.set(12, 32, k[4]);
    px.set(19, 32, k[4]);
  } else {
    px.rect(13, 32, 6, 1, k[4]);
    px.set(12, 31, k[4]);
    px.set(19, 31, k[4]);
  }

  // hand, forearm in its sleeve, and the tablet
  px.outlined(() => limb(35, 51, 4.6, 42, 45, 4.8, k));
  px.outlined(() => limb(20, 61, 7, 30, 54, 5.6, TL));
  tablet(31, 13, 24, 31);
  // the owner's own memory stick, with a copy of the photo kept on it
  px.outlined(() => { px.rect(55, 25, 2, 5, G1); rr(57, 22, 13, 11, 2, RED); });
  px.rect(59, 22, 9, 1, BLUSH);
  px.rect(59, 32, 9, 1, RD);
  photo(59, 24, 9, 7);
  if (!cut) photo(34, 18, 18, 15);
  else if (open <= 0) waiting(37, 27);
  else photo(mix(59, 34, open), mix(24, 18, open), mix(9, 18, open), mix(7, 15, open));
  thumb(37, 49, 40, 40, k);
  px.ellipse(38.5, 50.5, 3, 2.4, k[1]);

  // the table, the router and its cable
  px.rect(0, 55, 71, 6, SAND2);
  px.rect(0, 54, 71, 1, K);
  px.rect(0, 55, 71, 1, SAND);
  px.outlined(() => {
    if (cut) {
      px.line(58, 51, 60, 52, SEA, 1);
      px.line(68, 52, 70, 51, SEA, 1);
    } else px.line(58, 51, 70, 51, SEA, 1);
  });
  px.outlined(() => {
    px.rect(48, 46, 1, 4, C0);
    px.rect(56, 46, 1, 4, C0);
    rr(47, 49, 11, 6, 1, W);
  });
  px.rect(48, 54, 9, 1, G1);
  px.rect(57, 50, 1, 4, ICE);
  for (let i = 0; i < 3; i++) px.rect(49 + i * 3, 51, 2, 1, cut ? RED : OK);
  if (cut) cross(64, 50, 3);
  if (t > 0.28) px.label("out of reach", 89, 7);
  if (happy) px.label("your own copy", 47, 6);
  if (t > 0.6) tick(63, 15);
}
