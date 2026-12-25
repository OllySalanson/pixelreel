// "How do you make a strong password?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How do you make a strong password?', title = 'STRONG PASSWORD';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Make it long, and different everywhere. Three or more random words joined together are strong enough for many uses, and a password manager can remember them all.',
  'Fast computers now try billions of guesses each second, testing common passwords first, so short or predictable choices fall almost immediately.',
  'Random words beat clever patterns, because guessing means knowing which words, in which order, not your birthday or pet\'s name.',
  'Each added character multiplies the trials, like another dial on a safe lock, far beyond what eight chosen letters can offer.',
  'Never reuse it, because after one site leaks it, criminals try that same password on your email, bank, and everywhere else.',
  'Turn on two-step checks too, so a stolen password still isn\'t enough without your phone or security key confirming you.',
  'That\'s why a leaked password from a forgotten old forum can still explain a break-in months later, unless yours was unique there.'
];
export const seconds = [6.2, 8.5, 7.5, 7.2, 7, 6.2, 7];

export function draw(scene, t, px) {
  const K = "#1a1a24", R = Math.round, F = Math.floor;
  const BRASS = ["#ffdf8a", "#e0a63a", "#a8702a"];
  const BLUE = ["#7fb4e6", "#3f78b5", "#2a5488"];
  const GREEN = ["#9fe0a0", "#4aa564", "#2d7446"];
  const WALL = "#a9cfd2", DESK = "#c79a6b";
  const lin = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

  // ---------- small pictures ----------
  const duck = { r: [
    "...kkkk......",
    "..kyyyyk.....",
    ".kyykyyk.....",
    "oooyyyyk...k.",
    "oooyyyyk..kyk",
    "..kyyyykkkyyk",
    ".kyyyyyyyyyyk",
    ".kyyydddyyyyk",
    ".kyyyyddddyyk",
    "..kyyyyyyyyk.",
    "...kkkkkkkk.."], p: { k: K, y: "#ffd23f", d: "#d99a1c", o: "#f07f24" } };
  const teapot = { r: [
    "......kk......",
    ".....krrk.....",
    "...kkkkkkkk...",
    "kk.krrrrrrkkk.",
    "krkkrlrrrrk..k",
    "krrkllrrrrdk.k",
    ".krrlrrrrrdk.k",
    "..krrrrrrrdkk.",
    "...krrrrrdk...",
    "....kkkkkk...."], p: { k: K, r: "#d8433c", l: "#ff9a8c", d: "#9c2a2e" } };
  const cactus = { r: [
    "....kkk....",
    "...kglgk...",
    "...kglgk.kk",
    "kk.kglgkkgk",
    "kgkkglgkkgk",
    "kgkkglggggk",
    "kgggglgkkk.",
    ".kkkglgk...",
    "..kkkkkkk..",
    "..kpppppk..",
    "...kpppk...",
    "...kkkkk..."], p: { k: K, g: "#3f9b52", l: "#86d17f", p: "#c96a3a" } };
  const sock = { r: [
    ".kkkkkkk...",
    ".kwwwwwk...",
    ".kkkkkkk...",
    ".kbbbbbk...",
    ".kwwwwwk...",
    ".kbbbbbk...",
    ".kwwwwwkk..",
    ".kbbbbbbbk.",
    ".kbbbbbbwwk",
    ".kwbbbbbwwk",
    "..kkbbbbwwk",
    "....kkkkkk."], p: { k: K, b: "#8a56b8", w: "#ffffff" } };
  const dogFace = { r: [
    "..kkkkkkkkk..",
    ".kbbbbbbbbbk.",
    "kdkbbbbbbbkdk",
    "kdkbkbbbkbkdk",
    "kddkbbbbbkddk",
    "kddkbwwwbkddk",
    "kddkwkkkwkddk",
    ".kkkwwkwwkkk.",
    "...kwwwwwk...",
    "....kpppk....",
    "....kkkkk...."], p: { k: K, b: "#c98a4b", d: "#7d4b2a", w: "#fff0d8", p: "#f07f8f" } };
  const cakeSmall = { r: [
    "...y..y..y...",
    "...o..o..o...",
    "...b..b..b...",
    "...b..b..b...",
    ".kkkkkkkkkkk.",
    "kwwwwwwwwwwwk",
    "kwpwwpwwwpwwk",
    "kppwpppwpppwk",
    "kpppppppppppk",
    "krrrrrrrrrrrk",
    "kpppppppppppk",
    ".kkkkkkkkkkk."], p: { k: K, y: "#ffd23f", o: "#f07f24", b: "#3f78b5", w: "#ffffff", p: "#f59ab5", r: "#d8433c" } };
  const ODD = [duck, teapot, cactus, sock];
  const D = [
    "xxx x.x x.x x.x xxx", ".x. xx. .x. .x. xxx", "xxx ..x xxx x.. xxx",
    "xxx ..x xxx ..x xxx", "x.x x.x xxx ..x ..x", "xxx x.. xxx ..x xxx",
    "xxx x.. xxx x.x xxx", "xxx ..x .x. .x. .x.", "xxx x.x xxx x.x xxx",
    "xxx x.x xxx ..x xxx"].map(s => ({ r: s.split(" "), p: { x: K } }));
  const ABC = {
    D: "xx. x.x x.x x.x xx.", U: "x.x x.x x.x x.x xxx", C: "xxx x.. x.. x.. xxx",
    K: "x.x x.x xx. x.x x.x", T: "xxx .x. .x. .x. .x.", E: "xxx x.. xx. x.. xxx",
    A: ".x. x.x xxx x.x x.x", P: "xxx x.x xxx x.. x..", O: "xxx x.x x.x x.x xxx",
    S: "xxx x.. xxx ..x xxx" };

  // ---------- helpers ----------
  function sp(rows, x, y, pal, s, y0, y1) {
    for (let j = 0; j < rows.length; j++)
      for (let q = 0; q < s; q++) {
        const yy = y + j * s + q;
        if (yy < y0 || yy > y1) continue;
        for (let i = 0; i < rows[j].length; i++) {
          const c = pal[rows[j][i]];
          if (c) px.rect(x + i * s, yy, s, 1, c);
        }
      }
  }
  function wheel(x, y, w, h, list, pos, s) {
    px.rect(x, y, w, h, "#fff6df");
    px.rect(x, y, w, 1, "#d9cba8");
    px.rect(x, y + h - 1, w, 1, "#d9cba8");
    const n = list.length, f = F(pos + 1e-6), fr = Math.max(0, pos - f);
    for (let j = 0; j < 2; j++) {
      const it = list[(((f + j) % n) + n) % n];
      sp(it.r, x + F((w - it.r[0].length * s) / 2),
        y + F((h - it.r.length * s) / 2) + R((j - fr) * (h + 1)), it.p, s, y, y + h - 1);
    }
  }
  function shackle(cx, yb, hw, sh, L, th) {
    const top = yb - sh - L, ry = Math.min(hw, sh - 2);
    px.outlined(() => {
      for (let dy = 0; dy < ry; dy++) {
        const Y = ry - dy;
        for (let dx = -hw; dx <= hw; dx++) {
          const o = (dx / (hw + 0.4)) ** 2 + (Y / (ry + 0.4)) ** 2;
          const iw = hw - th + 0.4, ih = Math.max(0.5, ry - th + 0.4);
          const n = (dx / iw) ** 2 + (Y / ih) ** 2;
          if (o <= 1 && n > 1)
            px.set(cx + dx, top + dy, dx < -hw * 0.3 || dy === 0 ? "#e3e8ee" : dx > hw * 0.5 ? "#8b95a3" : "#b9c1cc");
        }
      }
      const ly = top + ry;
      px.rect(cx - hw, ly, th, yb - ly + 1, "#b9c1cc");
      px.rect(cx - hw, ly, 1, yb - ly + 1, "#e3e8ee");
      px.rect(cx + hw - th + 1, ly, th, sh - ry + (L ? 0 : 1), "#b9c1cc");
      px.rect(cx + hw, ly, 1, sh - ry + (L ? 0 : 1), "#8b95a3");
    });
  }
  // a padlock: o = {cx,y,h,n,fw,fh,gap,m,W,sh,hw,th,L,c,frame,w(i,x,y)}
  function lock(o) {
    const n = o.n || 0;
    const W = o.W || n * o.fw + (n - 1) * o.gap + 2 * o.m;
    const x = R(o.cx - (W - 1) / 2), y = o.y, h = o.h, c = o.c, L = R(o.L || 0);
    shackle(R(o.cx), y, o.hw, o.sh, L, o.th);
    px.outlined(() => {
      px.rect(x + 1, y, W - 2, h, c[1]);
      px.rect(x, y + 1, W, h - 2, c[1]);
      px.rect(x + 1, y + h - 1, W - 2, 1, c[2]);
      px.rect(x + W - 1, y + 1, 1, h - 2, c[2]);
      px.rect(x + 1, y, W - 2, 1, c[0]);
      px.rect(x, y + 1, 1, h - 2, c[0]);
    });
    if (L > 1) px.rect(R(o.cx) + o.hw - o.th + 1, y, o.th, 1, K);
    for (let i = 0; i < n; i++) {
      const wx = x + o.m + i * (o.fw + o.gap), wy = y + F((h - o.fh) / 2);
      if (o.frame) px.rect(wx - 1, wy - 1, o.fw + 2, o.fh + 2, K);
      o.w(i, wx, wy);
    }
  }
  function codeLock(cx, y, L) {
    lock({ cx, y, h: 11, n: 4, fw: 5, fh: 7, gap: 1, m: 1, sh: 7, hw: 8, th: 3, L, c: BRASS,
      w: (i, a, b) => wheel(a, b, 5, 7, D, i + 1, 1) });
  }
  function bg(wall, desk, y, edge) {
    px.rect(0, 0, 107, 61, wall);
    px.rect(0, y, 107, 61 - y, desk);
    px.rect(0, y, 107, 1, edge);
  }
  function laptop(x, y, w, h, bh, scr, body) {
    const b = y + h;
    px.outlined(() => {
      px.poly([[x, b + 1], [x + w - 1, b + 1], [x + w + 2, b + bh], [x - 3, b + bh]], body[0]);
      px.rect(x - 3, b + bh, w + 6, 1, body[1]);
    });
    for (let r = 0; r < F((bh - 2) / 2); r++)
      for (let kx = x + 3 + (r % 2); kx < x + w - 5; kx += 4) px.rect(kx, b + 2 + r * 2, 3, 1, "#5d6472");
    px.outlined(() => {
      px.rect(x + 1, y, w - 2, h, "#454b5b");
      px.rect(x, y + 1, w, h - 1, "#454b5b");
      px.rect(x + 1, y, w - 2, 1, "#6d7588");
    });
    px.rect(x + 2, y + 2, w - 4, h - 4, scr);
  }
  function shutter(x, y, w, hh) {
    if (hh < 1) return;
    px.rect(x, y, w, hh, "#a7afb8");
    for (let q = hh - 4; q >= 0; q -= 3) px.rect(x, y + q, w, 1, "#7d8691");
    px.rect(x, y + hh - 1, w, 1, "#4f5763");
  }
  function envelope(cx, cy) {
    px.outlined(() => px.rect(cx - 11, cy - 5, 23, 10, "#ffffff"));
    px.rect(cx - 11, cy + 4, 23, 1, "#cfd6de");
    px.line(cx - 11, cy - 5, cx, cy + 1, "#6d7588");
    px.line(cx + 11, cy - 5, cx, cy + 1, "#6d7588");
  }
  function gamepad(cx, cy) {
    px.outlined(() => {
      px.ellipse(cx - 7, cy + 1, 4, 4, "#8a56b8");
      px.ellipse(cx + 7, cy + 1, 4, 4, "#8a56b8");
      px.rect(cx - 8, cy - 4, 17, 6, "#8a56b8");
      px.rect(cx - 7, cy - 4, 15, 1, "#b98be0");
    });
    px.rect(cx - 8, cy - 1, 5, 1, K);
    px.rect(cx - 6, cy - 3, 1, 5, K);
    px.rect(cx + 4, cy, 2, 2, "#ffd23f");
    px.rect(cx + 7, cy - 2, 2, 2, "#ff7a6c");
  }
  // a big pound coin and a stack of them
  function coins(cx, cy) {
    px.outlined(() => {
      for (let i = 0; i < 5; i++) {
        px.rect(cx + 2 + (i % 2), cy + 4 - i * 2, 10, 2, "#f0bd3c");
        px.rect(cx + 2 + (i % 2), cy + 5 - i * 2, 10, 1, "#b57d20");
      }
    });
    px.outlined(() => px.ellipse(cx - 7, cy, 5, 5, "#f0bd3c"));
    px.ellipse(cx - 7, cy, 4, 4, "#eef1f5");
    sp(["..xx.", ".x..x", ".x...", "xxx..", ".x...", ".x...", "xxxxx"], cx - 9, cy - 3, { x: K }, 1, 0, 60);
  }
  // a phone: what it guards on top, its lock below, clear space between
  function phone(x, open, L, content) {
    px.outlined(() => {
      px.rect(x + 1, 1, 29, 45, "#3b4152");
      px.rect(x, 2, 31, 43, "#3b4152");
      px.rect(x + 1, 1, 29, 1, "#6d7588");
    });
    px.rect(x + 12, 3, 7, 1, K);
    px.rect(x + 9, 3, 1, 1, "#7fb4e6");
    px.rect(x + 1, 5, 29, 14, "#fdf0cc");
    content(x + 15, 11);
    shutter(x + 1, 5, 29, R(14 * (1 - open)));
    px.rect(x + 1, 19, 29, 25, "#cfe6ea");
    px.rect(x + 1, 19, 29, 1, "#7fa9b3");
    codeLock(x + 15, 32, L);
  }
  // burglar's striped arm, and a gloved fist: four fingers gripping the stolen code
  // dir 1: arm from the lower right, -1: from the lower left
  function thief(x, y, dir, dy, note) {
    x = R(x);
    const X = (a, w) => dir > 0 ? x + a : x + 28 - a - w;
    const G = "#5b5b70", GL = "#85859e", GD = "#3a3a4c";
    px.outlined(() => {
      for (let a = 42; a < 80; a++) {
        const drop = R(Math.max(0, a - 46) * 0.45);
        for (let yy = y + drop; yy <= Math.min(60, y + 10 + drop); yy++) {
          const u = (a - 42) * 0.91 + (yy - y) * 0.41;
          px.set(X(a, 1), yy, F(u / 4) % 2 ? "#efece2" : "#33384f");
        }
      }
    });
    px.outlined(() => {
      px.rect(X(31, 8), y, 8, 11, G);
      px.rect(X(33, 6), y, 6, 1, GL);
      px.rect(X(39, 3), y, 3, 11, GL);
    });
    px.rect(X(39, 1), y, 1, 11, GD);
    if (note) {
      px.outlined(() => px.rect(x, y + dy, 28, 9, "#fff3c4"));
      px.rect(x, y + dy + 8, 28, 1, "#dcc98a");
      for (let i = 0; i < 4; i++)
        sp(D[i + 1].r, (dir > 0 ? x + 2 : x + 8) + i * 5, y + dy + 2, { x: "#b5302e" }, 1, 0, 60);
    }
    const tips = [24, 22, 23, 25];
    for (let i = 0; i < 4; i++) {
      const fy = y + i * 3, w = 33 - tips[i];
      px.outlined(() => px.rect(X(tips[i], w), fy, w, 2, G));
      px.rect(X(31, 4), fy, 4, 2, G);
      px.rect(X(tips[i] + 1, w), fy, w, 1, GL);
    }
  }

  // ---------- scenes ----------
  if (scene === 0) {
    bg(WALL, DESK, 54, "#a87c50");
    laptop(4, 19, 99, 37, 4, "#e3f1ee", ["#c3c8d0", "#8b919c"]);
    // the lock grows long, the wheels stop on odd things, each word is typed below
    const g = px.ease(0.04, 0.3), W = R(20 + 65 * g) | 1, bx = 53 - (W - 1) / 2;
    lock({ cx: 53, y: 31, h: 22, W, n: 0, sh: 7, hw: 9, th: 3,
      L: 2 * (1 - px.ease(0.8, 0.85)), c: BLUE });
    px.rect(bx + 2, 32, W - 4, 20, "#fff6df");
    const win = [[2, 16], [19, 23], [43, 23], [67, 16]], stop = [0, 0.42, 0.56, 0.7];
    for (let i = 0; i < 4; i++) {
      if (win[i][0] + win[i][1] > W - 2) continue;
      const pos = i ? i - 8 * (1 - px.ease(0.06, stop[i])) : 0;
      wheel(bx + win[i][0], 32, win[i][1], 12, ODD, pos, 1);
      if (i) px.rect(bx + win[i][0] - 1, 32, 1, 12, K);
    }
    px.rect(bx + 2, 44, W - 4, 1, K);
    const text = "DUCKTEAPOTCACTUSSOCK", cnt = 4 + F(16 * lin(0.42, 0.8) + 0.01);
    for (let q = 0; q < cnt; q++) {
      const ink = q < 4 ? "#a3620c" : q < 10 ? "#b5302e" : q < 16 ? "#2d7446" : "#6b3f98";
      sp(ABC[text[q]].split(" "), bx + 3 + 4 * q, 46, { x: ink }, 1, 0, 60);
    }
    if (cnt < 20 && 4 * cnt + 3 < W - 2 && px.seconds % 1 < 0.65)
      px.rect(bx + 3 + 4 * cnt, 46, 1, 5, K);
  }

  if (scene === 1) {
    bg("#98a6c4", "#7d6a78", 46, "#655460");
    laptop(5, 4, 36, 40, 7, "#16324a", ["#6b7080", "#474b59"]);
    // the list: the commonest codes at the top, the odd ones still waiting
    const list = [[1, 1, 1, 1], [0, 0, 0, 0], [1, 2, 3, 4], [7, 2, 9, 4], [3, 8, 6, 1]];
    const cur = t < 0.24 ? 0 : t < 0.46 ? 1 : 2, won = t > 0.62;
    px.rect(7, 6 + cur * 7, 32, 7, won ? "#2f8f4e" : "#2f6488");
    for (let r = 0; r < 5; r++)
      for (let i = 0; i < 4; i++)
        sp(D[list[r][i]].r, 10 + i * 5, 7 + r * 7,
          { x: r === cur ? "#ffffff" : r < cur ? "#6fb7c9" : "#3d6a82" }, 1, 6, 41);
    const cross = ["x...x", ".x.x.", "..x..", ".x.x.", "x...x"];
    const tick = ["....x", "...xx", "x.xx.", "xxx..", ".x..."];
    if (t > 0.17) sp(cross, 32, 7, { x: "#ff7a6c" }, 1, 0, 60);
    if (t > 0.4) sp(cross, 32, 14, { x: "#ff7a6c" }, 1, 0, 60);
    if (won) sp(tick, 32, 21, { x: "#ffffff" }, 1, 0, 60);
    // lead from the computer into the lock
    px.line(43, 49, 45, 55, "#2b2b38", 2);
    px.line(45, 55, 48, 53, "#2b2b38", 2);
    px.line(48, 53, 48, 45, "#2b2b38", 2);
    px.outlined(() => px.rect(47, 42, 5, 5, "#c3c8d0"));
    lock({ cx: 78, y: 33, h: 24, n: 4, fw: 10, fh: 16, gap: 3, m: 2, sh: 20, hw: 15, th: 5,
      L: 8 * px.ease(0.64, 0.72), c: BRASS, frame: true,
      w: (i, a, b) => wheel(a, b, 10, 16, D,
        1 - px.ease(0.24, 0.31) + (i + 1) * px.ease(0.46, 0.58), 2) });
  }

  if (scene === 2) {
    px.rect(0, 0, 107, 32, "#f3dfb8");
    px.rect(0, 32, 107, 29, WALL);
    // the pet
    const C = "#c98a4b", CL = "#e0a869", CD = "#7d4b2a";
    px.outlined(() => {
      px.ellipse(80, 24, 7, 6, C);
      px.rect(75, 26, 4, 5, CL);
      px.rect(82, 26, 4, 5, CL);
    });
    px.outlined(() => {
      px.ellipse(80, 12, 8, 8, C);
      px.ellipse(77, 8, 4, 3, CL);
      px.ellipse(72, 13, 2, 6, CD);
      px.ellipse(88, 13, 2, 6, CD);
    });
    px.ellipse(80, 16, 4, 3, "#fff0d8");
    px.rect(79, 13, 3, 2, K);
    px.rect(80, 15, 1, 2, K);
    px.rect(79, 18, 3, 2, "#f07f8f");
    const shut = (px.seconds % 3.2) > 3;
    px.rect(76, shut ? 11 : 10, 2, shut ? 1 : 2, K);
    px.rect(83, shut ? 11 : 10, 2, shut ? 1 : 2, K);
    px.rect(75, 21, 11, 2, "#d8433c");
    px.rect(79, 22, 3, 3, "#ffd23f");
    // the birthday cake, standing clear beside the dog
    for (let i = 0; i < 3; i++) {
      const x = 95 + i * 4, w = Math.sin(px.seconds * 2.5 + i * 2) > 0.3 ? 1 : 0;
      px.rect(x, 10, 1, 6, "#3f78b5");
      px.rect(x - 1, 7, 3, 2, "#f07f24");
      px.rect(x, 5 + w, 1, 5 - w, "#f07f24");
      px.rect(x, 8, 1, 1, "#ffe27a");
    }
    px.outlined(() => {
      px.rect(93, 29, 13, 2, "#e3e8ee");
      px.rect(94, 17, 11, 12, "#f59ab5");
      px.rect(95, 16, 9, 1, "#ffffff");
    });
    px.rect(94, 17, 11, 3, "#ffffff");
    for (const q of [[94, 2], [97, 3], [100, 2], [103, 3]]) px.rect(q[0], 20, 2, q[1], "#ffffff");
    px.rect(94, 25, 11, 1, "#d8433c");
    px.rect(104, 23, 1, 6, "#cf6f8d");
    // the guessable lock: just as long, but a pattern made of the dog and the cake
    const own = [1, 0, 1, 0];
    lock({ cx: 34, y: 14, h: 17, n: 4, fw: 14, fh: 13, gap: 2, m: 2, sh: 8, hw: 11, th: 3,
      L: 3 * px.ease(0.4, 0.46), c: BRASS, frame: true,
      w: (i, a, b) => wheel(a, b, 14, 13, [cakeSmall, dogFace, sock, duck],
        own[i] - 6 * (1 - px.ease(0.03, 0.24 + 0.04 * i)), 1) });
    // the random lock: every order tried is wrong
    const at = [1, 3, 0, 2];
    lock({ cx: 53, y: 42, h: 17, n: 4, fw: 16, fh: 13, gap: 3, m: 3, sh: 8, hw: 11, th: 3, L: 0,
      c: BLUE, frame: true,
      w: (i, a, b) => {
        let p = at[i];
        for (let k = 0; k < 4; k++) p += px.ease(0.15 + 0.16 * k + 0.02 * i, 0.25 + 0.16 * k + 0.02 * i);
        wheel(a, b, 16, 13, ODD, p, 1);
      } });
  }

  if (scene === 3) {
    bg(WALL, "#8bb5ba", 45, "#7ba6ac");
    const PAPER = "#fff3c4", B = 48;
    // stacks of ten paper slips, one slip for every try
    const stacks = (x, cnt) => {
      for (let c = 0; c * 10 < cnt; c++) {
        const rows = Math.min(10, cnt - c * 10);
        px.rect(x + 3 * c, B - 2 * rows, 4, 2 * rows + 1, "#a07f42");
        px.rect(x + 3 * c + 1, B - 2 * rows, 2, 2 * rows, "#d9b978");
        for (let r = 0; r < rows; r++) px.rect(x + 3 * c + 1, B - 1 - 2 * r, 2, 1, PAPER);
      }
    };
    // the count of tries, big, under its stacks
    const count = (cnt, right) => {
      const s = String(cnt);
      for (let j = 0; j < s.length; j++)
        sp(D[+s[s.length - 1 - j]].r, right - 5 - 8 * j, 50, { x: K }, 2, 0, 60);
    };
    const dial = (cx, n, v) => lock({ cx, y: 7, h: 14, W: [0, 16, 23, 32][n], n, fw: 8, fh: 12, gap: 1,
      m: n === 1 ? 4 : 3, sh: 6, hw: [0, 5, 7, 9][n], th: 2, L: 0, c: BLUE,
      w: (i, a, b) => wheel(a, b, 8, 12, D, F(v / Math.pow(10, n - 1 - i)) % 10, 2) });

    const c1 = 1 + F(9 * px.ease(0, 0.16) + 0.01);
    const c2 = F(100 * px.ease(0.26, 0.44) + 0.01);
    const c3 = F(1000 * px.ease(0.52, 0.8) + 0.01);
    px.outlined(() => stacks(9, c1));
    count(c1, 17);
    if (c2 > 0) {
      px.outlined(() => stacks(24, c2));
      count(c2, 50);
    }
    if (c3 > 0) {
      const n = F((c3 - 1) / 100);
      px.outlined(() => {
        for (let d = n; d > 0; d--) {
          const u = F((d + 1) / 2);
          px.rect(62 + d, B - 20 - u, 31, 21, u % 2 ? PAPER : "#dcc98a");
          px.rect(92 + d, B - 20 - u, 1, 21, d % 2 ? "#c9ab68" : "#a07f42");
        }
        stacks(62, Math.min(100, c3));
      });
      count(c3, 92);
    }
    if (t > 0.04 && t < 0.25) px.label("guesses", 37, 55);
    if (t > 0.28 && t < 0.5) px.label("guesses", 72, 55);
    // each longer lock slides out from behind the one before
    if (t > 0.44) dial(R(39 + 38 * px.ease(0.44, 0.52)), 3, Math.max(0, c3 - 1));
    if (t > 0.17) dial(R(11 + 28 * px.ease(0.17, 0.26)), 2, Math.max(0, c2 - 1));
    dial(10.5, 1, c1 - 1);
  }

  if (scene === 4) {
    bg(WALL, DESK, 46, "#a87c50");
    const x = 112 - 107 * px.ease(0.02, 0.19) + 33 * px.ease(0.4, 0.5) + 22 * px.ease(0.63, 0.71);
    thief(x, 47, 1, R(-14 * (1 - px.ease(0.24, 0.33))), t > 0.2);
    phone(4, px.ease(0.22, 0.32), 3 * px.ease(0.18, 0.23), gamepad);
    phone(38, px.ease(0.56, 0.65), 3 * px.ease(0.51, 0.56), envelope);
    phone(72, px.ease(0.76, 0.84), 3 * px.ease(0.71, 0.76), coins);
  }

  if (scene === 5) {
    bg(WALL, DESK, 46, "#a87c50");
    laptop(4, 3, 61, 41, 7, "#cfe6ea", ["#c3c8d0", "#8b919c"]);
    // the shutter jerks up a little and is held
    const tug = px.ease(0.46, 0.51) - px.ease(0.55, 0.6);
    px.rect(6, 5, 57, 13, "#e0a63a");
    shutter(6, 5, 57, 13 - R(2 * tug));
    px.rect(6, 18, 57, 1, "#7fa9b3");
    codeLock(20, 30, 3 * px.ease(0.37, 0.43));
    // the second lock comes from the phone, already shut, with that phone on its face
    const gx = R(88 - 40 * px.ease(0.03, 0.17)), ly = 28 - R(tug);
    lock({ cx: gx, y: ly, h: 13, W: 25, sh: 7, hw: 8, th: 3, L: 0, c: GREEN });
    px.rect(gx - 4, ly + 1, 9, 11, K);
    px.rect(gx - 1, ly + 2, 3, 1, "#8b95a3");
    px.rect(gx - 3, ly + 3, 7, 7, "#eafbe6");
    sp([".sss.", ".s.s.", "ggggg", "ggggg", "ggggg"], gx - 2, ly + 4,
      { s: "#5d6472", g: "#2d7446" }, 1, 0, 60);
    // the thief has only the code
    thief(-40 + 58 * px.ease(0.2, 0.33), 49, -1, 0, true);
    // the owner's hand: palm and knuckles behind the phone
    const S = "#8d5a3a", SL = "#b07a52";
    px.outlined(() => {
      px.rect(73, 16, 5, 26, S);
      px.ellipse(89, 43, 15, 9, S);
      px.rect(80, 46, 18, 9, S);
    });
    px.rect(80, 49, 2, 5, SL);
    px.outlined(() => {
      px.rect(77, 54, 24, 9, "#e0a63a");
      px.rect(77, 54, 24, 2, "#ffdf8a");
    });
    px.outlined(() => {
      px.rect(79, 9, 21, 34, "#3b4152");
      px.rect(78, 10, 23, 32, "#3b4152");
      px.rect(79, 9, 21, 1, "#6d7588");
    });
    px.rect(86, 10, 7, 1, K);
    px.rect(80, 12, 19, 28, "#eafbe6");
    lock({ cx: 89, y: 19, h: 8, W: 13, sh: 6, hw: 4, th: 2, L: 0, c: GREEN });
    // the phone asks its owner: yes or no?
    if (t > 0.42) {
      px.rect(81, 30, 8, 8, "#4aa564");
      sp([".....x", "....xx", "x..xx.", "xxxx..", ".xx..."], 82, 31, { x: "#ffffff" }, 1, 0, 60);
      px.rect(90, 30, 8, 8, "#d8433c");
      sp(["xx..xx", ".xxxx.", "..xx..", "..xx..", ".xxxx.", "xx..xx"], 91, 31, { x: "#ffffff" }, 1, 0, 60);
    }
    // four fingers growing from the knuckles and curling over the edge
    for (let i = 0; i < 4; i++) {
      const fy = 16 + i * 6;
      px.rect(76, fy - 1, 4, 7, K);
      px.rect(80, fy + 1, 1, 3, K);
      px.rect(73, fy, 6, 5, S);
      px.rect(79, fy + 1, 1, 3, S);
      px.rect(74, fy, 5, 1, SL);
      px.rect(78, fy + 1, 1, 2, "#d9a787");
    }
    // the thumb on the other side
    px.outlined(() => {
      px.rect(101, 29, 4, 14, S);
      px.rect(102, 28, 2, 1, S);
    });
    px.rect(100, 43, 4, 3, S);
    px.rect(101, 30, 1, 3, "#d9a787");
  }

  if (scene === 6) {
    bg(WALL, DESK, 46, "#a87c50");
    // the window: the months go by outside
    px.outlined(() => px.rect(44, 4, 25, 31, "#f4f1e8"));
    px.rect(46, 6, 21, 27, t < 0.5 ? "#8fd0f0" : "#c9d8e4");
    px.rect(46, 28, 21, 5, t < 0.6 ? "#6fae58" : "#ffffff");
    px.rect(55, 17, 3, 13, "#6b4630");
    px.line(55, 19, 51, 13, "#6b4630");
    px.line(57, 19, 61, 13, "#6b4630");
    px.line(56, 17, 54, 9, "#6b4630");
    px.line(57, 17, 59, 8, "#6b4630");
    const leaves = [[52, 16], [60, 16], [56, 9], [52, 11], [60, 11], [56, 14]];
    for (let i = 0; i < leaves.length; i++) {
      const gone = 0.46 + i * 0.022;
      const c = t < 0.3 + i * 0.015 ? "#3f9b52" : "#e8862a";
      if (t < gone) px.ellipse(leaves[i][0], leaves[i][1], 3, 3, c);
      else if (t < 0.61) px.rect(leaves[i][0], Math.min(28, R(leaves[i][1] + (t - gone) * 170)), 2, 1, c);
    }
    if (t > 0.6)
      for (let i = 0; i < 6; i++)
        px.set(50 + ((i * 5) % 14), 7 + F((px.seconds * 3 + i * 7) % 21), "#ffffff");
    // sash bar, curtains and sill
    px.rect(46, 20, 21, 1, "#f4f1e8");
    px.rect(46, 21, 21, 1, "#cfc9b8");
    for (const x of [44, 65]) {
      px.rect(x, 4, 4, 30, "#c9525c");
      px.rect(x + 1, 5, 1, 29, "#9c3a48");
      px.rect(x + 3, 5, 1, 29, "#9c3a48");
    }
    px.rect(44, 4, 25, 2, "#7d4b2a");
    px.outlined(() => px.rect(43, 34, 27, 2, "#f4f1e8"));

    // the code leaks, waits, and is used later
    const x = 112 - 105 * px.ease(0, 0.15) + 53 * px.ease(0.61, 0.71);
    thief(x, 47, 1, R(-16 * (1 - px.ease(0.19, 0.29))), t > 0.14);

    // the forgotten old forum on its old computer
    px.outlined(() => {
      px.rect(13, 41, 17, 3, "#b7a67a");
      px.rect(9, 43, 25, 3, "#d9cba3");
    });
    px.outlined(() => {
      px.rect(4, 3, 35, 39, "#d9cba3");
      px.rect(3, 4, 37, 37, "#d9cba3");
      px.rect(4, 3, 35, 1, "#f1e7c8");
      px.rect(3, 4, 1, 37, "#f1e7c8");
      px.rect(4, 41, 35, 1, "#ab9a6e");
      px.rect(39, 4, 1, 37, "#ab9a6e");
    });
    px.rect(6, 5, 31, 33, "#8f8260");
    px.rect(7, 6, 29, 31, "#31524a");
    px.rect(28, 39, 4, 1, "#8f8260");
    px.rect(34, 39, 2, 1, "#4aa564");
    // a post: somebody's face and what they said
    px.rect(8, 12, 6, 2, "#d8433c");
    px.ellipse(11, 9, 2, 2, "#e8b48c");
    px.rect(9, 7, 4, 1, "#6b4630");
    const bub = t > 0.48 ? "#b9c4b8" : "#f4f1e8";
    px.rect(16, 7, 8, 6, bub);
    px.set(15, 10, bub);
    px.rect(17, 9, 6, 1, "#5d6472");
    px.rect(17, 11, 4, 1, "#5d6472");
    codeLock(21, 25, 3 * px.ease(0.1, 0.16));
    // nobody has been here for months: a spider spins its web across the corner
    const d = px.ease(0.33, 0.58);
    if (d > 0) {
      const web = [
        "xxxxxxxxxxx",
        "..x....x.xx",
        "...x...xx.x",
        "...x...xxxx",
        "....x.x...x",
        "....xx....x",
        "....xxx...x",
        "...x...xx.x",
        ".........xx",
        "..........x",
        "..........x"];
      for (let j = 0; j < 11; j++)
        for (let i = 0; i < 11; i++)
          if (web[j][i] === "x" && 10 - i + j < 21 * d) px.set(25 + i, 6 + j, "#cfdcd6");
      const drop = px.ease(0.56, 0.68);
      if (drop > 0) {
        const bob = drop >= 1 && Math.sin(px.seconds * 1.6) > 0 ? 1 : 0;
        const sy = 14 + R(4 * drop) + bob;
        px.rect(33, 14, 1, sy - 14, "#cfdcd6");
        sp(["x...x", ".xxx.", "xxxxx", ".xxx.", "x...x"], 31, sy, { x: K }, 1, 0, 60);
      }
    }
    // today's phone, same code
    phone(72, px.ease(0.76, 0.84), 3 * px.ease(0.71, 0.76), coins);
  }
}
