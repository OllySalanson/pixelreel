// "Where did the Big Bang happen?": each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run drawn-reels.
export const title = "THE BIG BANG";

export function draw(scene, t, px) {
  const OUT = "#1a1a24";
  const sec = px.seconds || 0;
  const H = (a, b, c) => {
    const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
    return v - Math.floor(v);
  };
  // which flat step are we on: no blends anywhere
  const stepAt = (times) => {
    let n = 0;
    times.forEach((q) => { if (t >= q) n++; });
    return n;
  };

  const rr = (x, y, w, h, r, c) => {
    px.rect(x + r, y, w - 2 * r, h, c);
    px.rect(x, y + r, w, h - 2 * r, c);
    px.ellipse(x + r, y + r, r, r, c);
    px.ellipse(x + w - 1 - r, y + r, r, r, c);
    px.ellipse(x + r, y + h - 1 - r, r, r, c);
    px.ellipse(x + w - 1 - r, y + h - 1 - r, r, r, c);
  };

  // ---------- a spiral galaxy: [core, inner, arm, gap] ----------
  const PALS = [
    ["#fffbe0", "#ffd36e", "#a9ccff", "#38408c"],
    ["#fffbe0", "#ffd36e", "#f3b6d6", "#5a3478"],
    ["#fffbe0", "#ffd36e", "#8fe0e6", "#28507e"]
  ];
  const galaxy = (cx, cy, r, rot, sq, dir, pal, hot) => {
    if (r < 0.6) return;
    const co = Math.cos(rot), si = Math.sin(rot);
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(106, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(60, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx, dy = y - cy;
        const u = dx * co + dy * si, v = (-dx * si + dy * co) / sq;
        const q = Math.sqrt(u * u + v * v) / r;
        if (q > 1) continue;
        let c = null;
        if (q < 0.2 + 0.25 * hot) c = pal[0];
        else if (q < 0.36 + 0.25 * hot) c = pal[1];
        else if (Math.cos(2 * Math.atan2(v, u) * dir - 7.5 * q) > 0.05) c = pal[2];
        else if (q < 0.74 + 0.26 * hot) c = pal[3];
        if (c) px.set(x, y, c);
      }
    }
  };

  // ---------- raisins: wrinkled, dented, the same all the way through ----------
  const BIG = [
    "....ooooo.....",
    "..oohhhmmooo..",
    ".ohhdhmdmmmmo.",
    "ohhdhmmdmmdmso",
    "ohmdmmdhmmdmso",
    "oomdmmdhmdmmso",
    ".ohmdmdmmdmsso",
    "ohmmdmmdmdmsoo",
    "ommmmdmdmmdso.",
    ".ommdmmmmdsso.",
    "..oosmmsssoo..",
    "....ooooooo..."
  ];
  const FACE = [
    "....ooooo.....",
    "..oohhhmmooo..",
    ".ohhhmmmmmmmo.",
    "ohhwwwmmwwwmso",
    "ohmwwpmmwwpmso",
    "oomwwpmmwwpmso",
    ".ohmmmmmmmmsso",
    "ohmtmmmmmtmsoo",
    "omdmtttttmdso.",
    ".ommdmmmmdsso.",
    "..oosmmsssoo..",
    "....ooooooo..."
  ];
  const RC = {
    o: OUT, h: "#a8656e", m: "#6f3746", s: "#4c2331", d: "#3a1824",
    w: "#ffffff", p: OUT, t: "#ffd9c0"
  };

  // ---------- the field shared by scenes 3, 4 and 5 ----------
  const AX = 40, AY = 30, S1 = 1.4, S2 = 1.3;
  const odd = (j) => ((j % 2) + 2) % 2;
  const spot = (i, j) => {
    if (i === 0 && j === 0) return [0, 0];
    if (i === 1 && j === 0) return [19, -2];
    return [17 * (i + odd(j) * 0.5) + (H(i, j, 1) - 0.5) * 3, 14 * j + (H(i, j, 2) - 0.5) * 2.4];
  };
  const B1 = [AX + 19 * S1, AY - 2 * S1];
  const place = (p, s1, s2) => {
    const x = AX + p[0] * s1, y = AY + p[1] * s1;
    return [B1[0] + (x - B1[0]) * s2, B1[1] + (y - B1[1]) * s2];
  };
  const bubblesOf = (i, j) => {
    const bx = 17 * (i + odd(j) * 0.5), by = 14 * j;
    return [
      [bx + 8.5 + (H(i, j, 3) - 0.5) * 3, by + 4.7 + (H(i, j, 4) - 0.5) * 2],
      [bx + 17 + (H(i, j, 5) - 0.5) * 3, by + 9.3 + (H(i, j, 6) - 0.5) * 2]
    ];
  };
  // an air bubble in the dough
  const bubble = (q, n, size, dark, lip) => {
    const x = Math.round(q[0]), y = Math.round(q[1]);
    const r = (n ? 0.9 : 1.2) + size * (n ? 0.7 : 1.2);
    if (lip) px.ellipse(x, y + 1, r, r * 0.8, lip);
    px.ellipse(x, y, r, r * 0.8, dark);
  };
  const dust = (x, y, n, a, b) => {
    if (n) px.set(x, y, b);
    else px.rect(x, y, 2, 1, a);
  };
  const inView = (p, m) => p[0] > -m && p[0] < 107 + m && p[1] > -m && p[1] < 61 + m;
  const galAt = (i, j, x, y, r, pals, hot) => galaxy(
    x, y, r, H(i, j, 7) * 6.28, 0.6 + 0.3 * H(i, j, 8), H(i, j, 9) > 0.5 ? 1 : -1,
    pals[Math.floor(H(i, j, 10) * 2.999)], hot);
  const PAN = [-26, 10];

  // =====================================================================
  if (scene === 0) {
    const sb = "#2f8a86", sl = "#58b5aa", ss = "#1f6468";
    px.rect(0, 0, 107, 61, "#4a6a86");
    px.rect(0, 49, 107, 12, "#8a6a52");
    px.rect(0, 47, 107, 2, "#ece6d8");

    // sash window with curtains on a pole, the night and the Moon outside
    px.outlined(() => {
      px.rect(88, 22, 17, 20, "#ece6d8");
      px.rect(86, 42, 21, 2, "#cfc6b4");
    });
    px.rect(90, 24, 13, 17, "#16204a");
    px.ellipse(96, 31, 4.5, 4.5, "#aeb2c0");
    px.ellipse(95.5, 30.5, 4, 4, "#e6e7ec");
    px.rect(93, 28, 2, 2, "#aeb2c0");
    px.rect(97, 29, 2, 1, "#aeb2c0");
    px.rect(95, 32, 2, 1, "#aeb2c0");
    px.set(97, 26, "#aeb2c0");
    px.set(102, 25, "#e6e7ec");
    px.set(93, 39, "#e6e7ec");
    px.set(100, 38, "#e6e7ec");
    px.outlined(() => {
      px.poly([[84, 21], [91, 21], [90, 28], [87, 36], [88, 45], [84, 45]], sb);
      px.line(86, 22, 85, 44, sl, 1);
      px.line(89, 22, 87, 33, ss, 1);
    });
    px.outlined(() => {
      px.poly([[102, 21], [107, 21], [107, 45], [105, 45], [106, 36], [103, 28]], sb);
      px.line(104, 22, 105, 29, sl, 1);
      px.line(106, 22, 106, 44, ss, 1);
    });
    px.outlined(() => {
      px.rect(82, 19, 25, 1, "#cfc6b4");
      px.rect(81, 19, 2, 2, "#ece6d8");
    });

    // sofa
    px.outlined(() => {
      px.rect(14, 55, 4, 4, "#5a3a28");
      px.rect(78, 55, 4, 4, "#5a3a28");
    });
    px.outlined(() => {
      rr(18, 31, 60, 18, 4, sb);
      px.rect(22, 31, 52, 1, sl);
      px.rect(21, 32, 54, 1, sl);
      px.rect(47, 33, 1, 12, ss);
    });
    px.outlined(() => px.rect(20, 49, 56, 7, ss));
    [21, 48].forEach((x) => px.outlined(() => {
      rr(x, 44, 27, 7, 2, sb);
      px.rect(x + 2, 44, 23, 2, sl);
    }));
    [11, 73].forEach((x) => px.outlined(() => {
      rr(x, 37, 12, 20, 4, sb);
      px.rect(x + 1, 41, 2, 11, sl);
      px.rect(x + 10, 41, 2, 12, ss);
      px.rect(x + 3, 38, 6, 1, sl);
      px.rect(x + 4, 37, 4, 1, sl);
    }));

    // the glow: everything there is heats up at the same moment, by the same rule.
    // Each cell keeps its light or shade, so wall, sofa and Moon keep their shapes.
    const HEAT = ["#6a3626", "#944a24", "#cc6a26", "#f09434", "#ffc24a", "#ffdf80", "#fff4c4"];
    const SHADE = {
      "#4a6a86": 0, "#8a6a52": -1, "#ece6d8": 1, "#cfc6b4": 0,
      "#16204a": -1, "#e6e7ec": 2, "#aeb2c0": 1,
      "#2f8a86": 0, "#58b5aa": 1, "#1f6468": -1, "#5a3a28": -1
    };
    const s = -0.45 + 5.15 * px.ease(0.04, 0.6);
    const soft = [[6, 30, 10], [25, 27, 10], [70, 26, 10], [96, 31, 10.5], [22, 42, 9.5], [70, 42, 9.5],
      [3, 49, 10], [87, 50, 10], [32, 57, 9], [66, 58, 9.5], [104, 55, 9.5], [14, 60, 9]];
    for (let y = 0; y < 61; y++) {
      const top = Math.max(0, Math.min(1, (y - 17) / 5));
      for (let x = 0; x < 107; x++) {
        let f = 1;
        if (top > 0) {
          const wx = x + 2.3 * Math.sin(y * 0.33 + 1.3 + sec * 0.25);
          const wy = y + 1.8 * Math.sin(x * 0.29 + 0.6 - sec * 0.2);
          let v = 0;
          for (let n = 0; n < soft.length; n++) {
            const dx = wx - soft[n][0], dy = wy - soft[n][1], r = soft[n][2];
            v += Math.exp(-(dx * dx + dy * dy) / (r * r));
          }
          f = 1 + 3.7 * Math.min(1, v) * top;
        }
        let L = 0;
        for (let n = 1; n <= 4; n++) if (f >= n + 2.5 * Math.max(0, n - s)) L = n;
        if (!L) continue;
        const k = SHADE[String(px.get(x, y)).toLowerCase()];
        if (k === undefined) continue;
        px.set(x, y, HEAT[Math.max(0, Math.min(6, L + k))]);
      }
    }

    // the sitter, quite unhurt
    const sk = "#a4683f", sks = "#7f4a2c", skl = "#c08350", hair = "#33201e";
    const ju = "#e8a93a", jul = "#ffd36e", jud = "#c07f24";
    px.outlined(() => {
      px.ellipse(41, 58, 4, 1.8, "#d8475a");
      px.ellipse(55, 58, 4, 1.8, "#d8475a");
      px.poly([[38, 47], [46, 47], [45, 57], [39, 57]], "#3c5a9a");
      px.poly([[50, 47], [58, 47], [57, 57], [51, 57]], "#3c5a9a");
      px.poly([[40, 43], [56, 43], [58, 48], [50, 49], [48, 46], [46, 49], [38, 48]], "#3c5a9a");
      px.rect(39, 49, 2, 7, "#6488c8");
      px.rect(51, 49, 2, 7, "#6488c8");
      px.rect(44, 50, 1, 7, "#38408c");
      px.rect(56, 50, 1, 7, "#38408c");
    });
    px.outlined(() => {
      px.rect(46, 30, 5, 5, sks);
      px.poly([[42, 33], [54, 33], [58, 36], [57, 45], [39, 45], [38, 36]], ju);
      px.rect(45, 33, 7, 1, jud);
      px.rect(41, 36, 2, 7, jul);
      px.rect(40, 44, 17, 1, jud);
    });
    px.outlined(() => {
      px.line(39, 37, 36, 42, ju, 4);
      px.line(36, 42, 39, 45, ju, 4);
      px.line(37, 37, 35, 41, jul, 1);
      px.ellipse(42, 47, 2.4, 2, sk);
      px.rect(41, 46, 2, 1, skl);
    });
    px.outlined(() => {
      px.line(57, 37, 60, 42, ju, 4);
      px.line(60, 42, 57, 45, ju, 4);
      px.line(61, 42, 59, 45, jud, 1);
      px.ellipse(54, 47, 2.4, 2, sk);
      px.rect(53, 46, 2, 1, skl);
    });
    px.outlined(() => {
      px.ellipse(48, 26, 8, 6.6, hair);
      px.ellipse(41.5, 28, 2.5, 3, hair);
      px.ellipse(54.5, 28, 2.5, 3, hair);
      px.ellipse(48, 27.6, 5, 5, sk);
      px.ellipse(48, 22.6, 5.5, 2, hair);
    });
    px.line(43, 21, 46, 20, "#6a4238", 1);
    px.line(41, 24, 42, 22, "#6a4238", 1);
    // eyes: a look round the room, then at the Moon, then at us
    const look = t > 0.16 && t < 0.36 ? -1 : t > 0.5 && t < 0.72 ? 1 : 0;
    px.rect(44, 26, 3, 2, "#fffbe0");
    px.rect(50, 26, 3, 2, "#fffbe0");
    px.rect(45 + look, 26, 1, 2, OUT);
    px.rect(51 + look, 26, 1, 2, OUT);
    px.rect(44, 25, 3, 1, hair);
    px.rect(50, 25, 3, 1, hair);
    px.rect(44, 28, 1, 1, skl);
    px.rect(48, 27, 1, 2, sks);
    if (t < 0.72) {
      px.set(46, 30, hair);
      px.set(50, 30, hair);
      px.rect(47, 31, 3, 1, hair);
    } else {
      px.set(45, 29, hair);
      px.set(51, 29, hair);
      px.rect(46, 30, 5, 1, "#fffbe0");
      px.rect(46, 31, 5, 1, hair);
    }
    return;
  }

  // =====================================================================
  if (scene === 1) {
    px.rect(0, 0, 107, 61, "#10132e");
    px.rect(0, 38, 107, 23, "#171c40");
    [[7, 8], [18, 21], [12, 36], [96, 9], [89, 25], [101, 35], [24, 5], [83, 4], [6, 27], [98, 20]].forEach((s) =>
      px.set(s[0], s[1], "#6a74a8"));
    const cx = 53, cy = 24;
    if (t < 0.16) {
      // the rocket going up
      const y = Math.round(29 - 12 * px.ease(0, 0.16));
      px.line(cx, y + 13, cx, y + 27, "#c8542a", 3);
      px.line(cx, y + 13, cx, y + 21, "#ffb52e", 3);
      px.line(cx, y + 13, cx, y + 17, "#fffbe0", 1);
      px.outlined(() => {
        px.rect(cx + 3, y + 7, 1, 14, "#a9793f");
        px.rect(cx - 2, y + 4, 5, 9, "#e3262e");
        px.poly([[cx, y], [cx - 3, y + 4], [cx + 3, y + 4]], "#ffb52e");
        px.rect(cx - 2, y + 6, 5, 2, "#fffbe0");
        px.rect(cx - 2, y + 10, 5, 2, "#fffbe0");
      });
    } else {
      const b = 0.12 + 0.88 * px.ease(0.15, 0.64);
      const at = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r + 1.6 * b * (r / 21) * (r / 21)];
      const L = 21 * b;
      // thin sparks
      for (let k = 0; k < 16; k++) {
        const a = Math.PI / 16 + k * Math.PI / 8;
        const p = at(a, 13 * b), q = at(a, 18 * b);
        px.line(p[0], p[1], q[0], q[1], "#c8542a", 1);
        if (b > 0.5) px.set(Math.round(q[0]), Math.round(q[1]), "#fffbe0");
      }
      // short pink ones
      for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4, p = at(a, 4 * b), q = at(a, 13 * b);
        px.line(p[0], p[1], q[0], q[1], "#d83a68", b > 0.5 ? 2 : 1);
        px.rect(Math.round(q[0]) - 1, Math.round(q[1]) - 1, 2, 2, "#ff9ab0");
      }
      // long ones, each flinging a galaxy
      for (let k = 0; k < 8; k++) {
        const a = Math.PI / 8 + k * Math.PI / 4;
        const p0 = at(a, L * 0.15), p1 = at(a, L * 0.5), p2 = at(a, L);
        px.line(p0[0], p0[1], p1[0], p1[1], "#c8542a", b > 0.5 ? 2 : 1);
        px.line(p1[0], p1[1], p2[0], p2[1], "#ffb52e", b > 0.5 ? 2 : 1);
        galaxy(p2[0], p2[1], 1 + 3.4 * b, k * 1.1, 0.85, 1, PALS[k % 2], 0);
      }
      px.ellipse(cx, cy, 3, 3, "#ffb52e");
      px.ellipse(cx, cy, 2, 2, "#fffbe0");
    }
    // a street of gabled houses in front
    for (let k = 0; k < 6; k++) {
      const x = k * 20 - 7;
      px.outlined(() => {
        px.rect(x + 14, 46, 3, 7, "#2a2f55");
        px.poly([[x, 55], [x + 9, 47], [x + 10, 47], [x + 19, 55]], "#3a4070");
        px.poly([[x + 3, 55], [x + 9, 50], [x + 10, 50], [x + 16, 55]], "#1d2142");
        px.rect(x + 1, 55, 18, 6, "#1d2142");
      });
      px.rect(x + 4, 56, 4, 4, k % 2 ? "#ffb52e" : "#2a2f55");
      px.rect(x + 12, 56, 4, 4, k % 3 === 1 ? "#2a2f55" : "#ffb52e");
      px.rect(x + 4, 58, 4, 1, OUT);
      px.rect(x + 12, 58, 4, 1, OUT);
    }
    // not like that
    const k1 = px.ease(0.77, 0.81), k2 = px.ease(0.81, 0.85);
    if (k1 > 0) {
      px.outlined(() => {
        px.line(32, 3, 32 + 42 * k1, 3 + 42 * k1, "#e3262e", 5);
        if (k2 > 0) px.line(74, 3, 74 - 42 * k2, 3 + 42 * k2, "#e3262e", 5);
      });
      px.line(33, 3, 32 + 42 * k1, 2 + 42 * k1, "#ff7062", 1);
      if (k2 > 0) px.line(73, 3, 74 - 42 * k2, 2 + 42 * k2, "#ff7062", 1);
    }
    return;
  }

  // =====================================================================
  if (scene === 2) {
    // dough from edge to edge, seen close: no tin, no crust. It swells; the raisins do not
    px.rect(0, 0, 107, 61, "#ecca94");
    const e = px.ease(0.1, 0.9), g = 1 + 0.75 * e;
    const at = (u, v) => [53 + u * g, 30 + v * g];
    // air holes that open as it rises
    for (let j = -4; j <= 4; j++) {
      for (let i = -4; i <= 4; i++) {
        for (let n = 0; n < 3; n++) {
          const q = at(24 * (i + odd(j) * 0.5) + 12 + (H(i, j, 31 + n) - 0.5) * 16, 19 * j + 9.5 + (H(i, j, 41 + n) - 0.5) * 12);
          if (!inView(q, 9)) continue;
          const r = 0.7 + (n ? 1.5 : 3) * e, x = Math.round(q[0]), y = Math.round(q[1]);
          px.ellipse(x, y + 1, r, r * 0.8, "#f8e2b8");
          px.ellipse(x, y, r, r * 0.8, "#d9b074");
        }
      }
    }
    // one raisin, big and wrinkled, the same size from first to last
    const big = (cx, cy, n) => {
      const inside = (dx, dy) => {
        const a = Math.atan2(dy, dx), w = 1 + 0.07 * Math.sin(5 * a + n) + 0.04 * Math.sin(3 * a - n * 2);
        return Math.sqrt((dx / 9.6) * (dx / 9.6) + (dy / 8.2) * (dy / 8.2)) / w;
      };
      for (let dy = -11; dy <= 11; dy++) {
        for (let dx = -12; dx <= 12; dx++) {
          const q = inside(dx, dy);
          if (q > 1.12) continue;
          let c = OUT;
          if (q <= 1) {
            const fold = Math.sin(dx * 1.05 + 1.5 * Math.sin(dy * 0.5 + n) + n);
            const low = dx * 0.5 + dy > 4.5;
            c = fold > 0.72 ? "#3a1824" : low ? "#4c2331" : fold < -0.55 && dx * 0.6 + dy < -1 ? "#a8656e" : "#6f3746";
          }
          px.set(cx + dx, cy + dy, c);
        }
      }
    };
    for (let j = -3; j <= 3; j++) {
      for (let i = -3; i <= 3; i++) {
        const q = at(24 * (i + odd(j) * 0.5) - 12 + (j ? (H(i, j, 51) - 0.5) * 3 : 0), 19 * j + (j ? (H(i, j, 52) - 0.5) * 2 : 0));
        if (inView(q, 14)) big(Math.round(q[0]), Math.round(q[1]), i + j * 3 + 20);
      }
    }
    // the gap between the middle two, growing
    const l = Math.round(at(-12, 0)[0]) + 13, r = Math.round(at(12, 0)[0]) - 13;
    if (r - l >= 7) {
      px.line(l + 2, 30, r - 2, 30, "#a05a2c", 2);
      px.poly([[l, 30], [l + 4, 26], [l + 4, 34]], "#a05a2c");
      px.poly([[r, 30], [r - 4, 26], [r - 4, 34]], "#a05a2c");
    }
    return;
  }

  // =====================================================================
  if (scene === 3) {
    px.rect(0, 0, 107, 61, "#ecca94");
    // the dough never stops swelling
    const lin = (a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
    const s1 = 1 + (S1 - 1) * lin(0.05, 0.74);
    const s2 = 1 + (S2 - 1) * lin(0.74, 0.93);
    const size = (s1 * s2 - 1) / (S1 * S2 - 1);
    const all = [];
    for (let j = -5; j <= 5; j++) {
      for (let i = -5; i <= 7; i++) {
        all.push({ i, j, now: place(spot(i, j), s1, s2) });
        bubblesOf(i, j).forEach((b, n) => {
          const q = place(b, s1, s2);
          if (inView(q, 5)) bubble(q, n, size, "#d9b074", "#f8e2b8");
        });
      }
    }
    // seen from the first raisin: the further away, the longer the arrow
    const amt = px.ease(0.34, 0.54) * (1 - px.ease(0.68, 0.74));
    all.forEach((r) => {
      if (!inView(r.now, 10)) return;
      const dx = r.now[0] - AX, dy = r.now[1] - AY, d = Math.sqrt(dx * dx + dy * dy);
      const len = d * 0.17 * amt;
      if (d < 3 || len < 4) return;
      const ux = dx / d, uy = dy / d;
      const edge = 1 / Math.sqrt((ux / 8) * (ux / 8) + (uy / 7) * (uy / 7));
      const at = (k) => [r.now[0] + ux * (edge + k), r.now[1] + uy * (edge + k)];
      const a = at(0), b = at(len - 2.5), tip = at(len + 0.8);
      px.line(a[0], a[1], b[0], b[1], "#a05a2c", 2);
      px.poly([tip, [b[0] - uy * 3, b[1] + ux * 3], [b[0] + uy * 3, b[1] - ux * 3]], "#a05a2c");
    });
    // other pleased faces, on the same raisin
    const JOY = FACE.slice(0, 3).concat([
      "ohhhwwmmmwwmso",
      "ohmwmmwmwmmwso",
      "oommmmmmmmmmso"
    ], FACE.slice(6));
    const GRIN = FACE.slice(0, 7).concat(["ohmtttttttmsoo"], FACE.slice(8));
    const SIDE = FACE.slice(0, 4).concat([
      "ohmpwwmmpwwmso",
      "oompwwmmpwwmso"
    ], FACE.slice(6));
    const FACES = [JOY, GRIN, SIDE, FACE];
    all.forEach((r) => {
      if (!inView(r.now, 9)) return;
      const x = Math.round(r.now[0]) - 7, y = Math.round(r.now[1]) - 6;
      const first = r.i === 0 && r.j === 0, second = r.i === 1 && r.j === 0;
      const flip = H(r.i, r.j, 11) > 0.5;
      // the first has a face from the start, the second next, then all the rest
      const from = first ? -1 : second ? 0.74 : 0.77 + 0.07 * H(r.i, r.j, 13);
      if (t < from) px.sprite(BIG, x, y, RC, flip);
      else if (first || second) px.sprite(FACE, x, y, RC);
      else px.sprite(FACES[Math.floor(H(r.i, r.j, 14) * 3.999)], x, y, RC, flip);
    });
    return;
  }

  // =====================================================================
  if (scene === 4) {
    const st = stepAt([0.28, 0.34, 0.4]);
    const grow = px.ease(0.05, 0.34), pan = px.ease(0.46, 0.85);
    px.rect(0, 0, 107, 61, ["#ecca94", "#a47c7e", "#4c3a62", "#0d1130"][st]);
    const ox = PAN[0] * pan, oy = PAN[1] * pan;
    const gs = [];
    for (let j = -4; j <= 4; j++) {
      for (let i = -5; i <= 7; i++) {
        bubblesOf(i, j).forEach((b, n) => {
          const q = place(b, S1, S2);
          q[0] += ox; q[1] += oy;
          if (!inView(q, 5)) return;
          if (st === 0) bubble(q, n, 1, "#d9b074", "#f8e2b8");
          else if (st === 1) bubble(q, n, 0.5, "#8a6470", null);
          else dust(Math.round(q[0]), Math.round(q[1]), n, "#5a66a8", "#98a4e0");
        });
        const p = place(spot(i, j), S1, S2);
        p[0] += ox; p[1] += oy;
        if (inView(p, 13)) gs.push({ i, j, p });
      }
    }
    if (grow < 0.66) {
      gs.forEach((r) => {
        const you = r.i === 1 && r.j === 0;
        px.sprite(you ? FACE : BIG, Math.round(r.p[0]) - 7, Math.round(r.p[1]) - 6, RC,
          !you && H(r.i, r.j, 11) > 0.5);
      });
    }
    gs.forEach((r) => galAt(r.i, r.j, r.p[0], r.p[1], 11.5 * grow, PALS, 0));
    return;
  }

  // =====================================================================
  if (scene === 5) {
    // everything closes up evenly, and more and more of it comes in at every edge: there is no one spot
    const f = Math.pow(0.21, px.ease(0.04, 0.94));
    const now = Math.floor(sec * 4) / 4;
    px.rect(0, 0, 107, 61, ["#0d1130", "#3a1436", "#8a2226", "#c2482e", "#ec6a28", "#ff9a2a"][stepAt([0.4, 0.47, 0.54, 0.64, 0.84])]);
    const back = (p) => [53 + (p[0] + PAN[0] - 53) * f, 30 + (p[1] + PAN[1] - 30) * f];
    const hots = [];
    for (let j = -14; j <= 14; j++) {
      for (let i = -14; i <= 17; i++) {
        if (t < 0.4) {
          bubblesOf(i, j).forEach((b, n) => {
            const q = back(place(b, S1, S2));
            if (inView(q, 3)) dust(Math.round(q[0]), Math.round(q[1]), n, "#5a66a8", "#98a4e0");
          });
        }
        const q = back(place(spot(i, j), S1, S2));
        if (!inView(q, 13)) continue;
        // each catches fire in its own moment, once they are near enough to touch
        if (t < 0.4 + 0.16 * H(i, j, 61)) galAt(i, j, q[0], q[1], 11.5 * Math.pow(f, 0.6), PALS, 0);
        else hots.push({ i, j, q });
      }
    }
    // hot balls, shoulder to shoulder, jostling, whiter as they are squeezed
    const r = Math.max(2.6, 17.5 * f), white = stepAt([0.6, 0.72, 0.84]), rim = ["#a8321f", "#c2482e", "#ec6a28", "#ff9a2a"][white];
    const TONES = [["#ec6a28", "#ff9a2a", "#ffcf4a"], ["#ff9a2a", "#ffcf4a", "#fff3b0"], ["#ffcf4a", "#fff3b0", "#ffffff"]];
    hots.forEach(({ i, j, q }) => {
      const c = TONES[Math.min(2, Math.floor(H(i, j, 62) * 2 + white * 0.4))];
      const x = q[0] + Math.sin(now * 3 + H(i, j, 63) * 6.28) * 0.5, y = q[1] + Math.cos(now * 3 + H(i, j, 64) * 6.28) * 0.5;
      px.ellipse(x, y, r, r * 0.92, rim);
      px.ellipse(x, y, r - 0.9, r * 0.92 - 0.9, c[0]);
      px.ellipse(x - r * 0.12, y - r * 0.12, r * 0.6, r * 0.55, c[1]);
      px.ellipse(x - r * 0.25, y - r * 0.25, r * 0.28, r * 0.25, c[2]);
    });
    return;
  }

  // =====================================================================
  // scene 6: the old telly in a dark, quiet living room
  px.rect(0, 0, 107, 61, "#2e2b44");
  for (let x = 3; x < 107; x += 12) px.rect(x, 0, 6, 57, "#332f4b");
  px.rect(0, 57, 107, 4, "#5a382c");
  px.rect(0, 58, 107, 1, "#6f4836");
  px.rect(0, 57, 107, 1, OUT);
  // rabbit ears
  px.outlined(() => {
    px.line(51, 12, 27, 3, "#d2d6de", 2);
    px.line(55, 12, 79, 3, "#d2d6de", 2);
    px.ellipse(27, 3, 1.5, 1.5, "#ffffff");
    px.ellipse(79, 3, 1.5, 1.5, "#ffffff");
    px.ellipse(53, 13, 7, 3, "#4a4e5c");
    px.rect(49, 11, 5, 1, "#7a8090");
  });
  // cabinet on its feet
  px.outlined(() => {
    px.rect(21, 55, 7, 3, "#3e2418");
    px.rect(80, 55, 7, 3, "#3e2418");
  });
  px.outlined(() => {
    rr(12, 14, 84, 42, 4, "#8f5932");
    px.rect(16, 14, 76, 2, "#c08650");
    px.rect(12, 18, 2, 33, "#a96d40");
    px.rect(16, 54, 76, 2, "#63391f");
    px.rect(94, 18, 2, 33, "#63391f");
  });
  px.outlined(() => {
    rr(15, 17, 60, 36, 6, "#ddd3ba");
    px.rect(21, 51, 48, 2, "#b3a88c");
  });
  rr(17, 19, 56, 32, 6, OUT);
  // fuzz: each speck slowly changes its own grey, the whole stays even
  const GREY = ["#3c3e48", "#62656f", "#8b8e98", "#b2b5bd"];
  const gold = [[4, 3], [11, 1], [18, 4], [23, 2], [2, 8], [9, 6], [15, 8], [22, 10], [5, 12], [12, 12],
    [19, 13], [25, 7], [13, 4]];
  const isGold = {};
  gold.forEach((p, n) => { if (t > 0.6 + ((n * 7) % 13) * 0.018) isGold[p[0] + "," + p[1]] = 1; });
  for (let y = 20; y <= 49; y++) {
    for (let x = 18; x <= 71; x++) {
      const ex = Math.max(0, Math.abs(x - 44.5) - 21.5), ey = Math.max(0, Math.abs(y - 34.5) - 9.5);
      if (Math.sqrt(ex * ex + ey * ey) > 5.6) continue;
      const a = (x - 18) >> 1, b = (y - 20) >> 1;
      if (isGold[a + "," + b]) {
        px.set(x, y, (x % 2 === 0 && y % 2 === 0) ? "#fff0b8" : "#ffc21a");
      } else {
        const v = (H(a, b, 5) + sec * 0.2) % 1;
        const tri = 1 - Math.abs(2 * v - 1);
        px.set(x, y, GREY[Math.min(3, Math.floor(tri * 4))]);
      }
    }
  }
  // knobs and speaker
  px.outlined(() => {
    px.ellipse(85, 25, 5, 5, "#ddd3ba");
    px.ellipse(85, 25, 3, 3, "#4a4e5c");
  });
  px.line(85, 25, 87, 23, "#ffffff", 1);
  px.outlined(() => {
    px.ellipse(85, 37, 4, 4, "#ddd3ba");
    px.ellipse(85, 37, 2, 2, "#4a4e5c");
  });
  px.line(85, 37, 84, 35, "#ffffff", 1);
  for (let k = 0; k < 4; k++) px.rect(80, 44 + k * 2, 11, 1, "#3e2418");

  // the old glow: a few fine gold specks, drifting in from all four edges alike
  const speck = (x, y, dx, dy, p) => {
    if (x > 13 && x < 77 && y > 15 && y < 54) return;   // never over the screen
    px.set(x - dx, y - dy, "#8a6428");
    px.set(x, y, p < 0.12 || p > 0.86 ? "#b98a30" : "#ffc21a");
  };
  const drift = (n, side, go) => {
    for (let k = 0; k < n; k++) {
      const raw = sec * 0.2 - H(k, side, 21);
      if (raw < 0) continue;               // not here yet
      const p = raw % 1;
      go(k, Math.floor(p * 12), p);
    }
  };
  drift(8, 1, (k, d, p) => speck(6 + k * 13 + Math.round(H(k, 1, 22) * 4), d, 0, 1, p));
  drift(8, 2, (k, d, p) => speck(5 + k * 13 + Math.round(H(k, 2, 22) * 4), 60 - d, 0, -1, p));
  drift(5, 3, (k, d, p) => speck(d, 4 + k * 12 + Math.round(H(k, 3, 22) * 4), 1, 0, p));
  drift(5, 4, (k, d, p) => speck(106 - d, 5 + k * 12 + Math.round(H(k, 4, 22) * 4), -1, 0, p));
}
