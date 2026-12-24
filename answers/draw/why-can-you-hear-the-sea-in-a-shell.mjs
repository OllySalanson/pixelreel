// "Why can you hear the sea in a shell?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why can you hear the sea in a shell?', title = 'SHELL SOUND';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'You are not hearing the sea. You are hearing the room around you, made louder and deeper by the shell.',
  'Isn\'t a shell like a tiny room with no windows? Sound bounces inside it again and again, instead of escaping.',
  'Even this quiet room is full of faint sound. Your ears miss most of it, because it is so weak.',
  'The shell favours low sounds, much as a hollow cup does. Bigger shells sound lower, smaller ones sound higher.',
  'Hold one to your ear, the other ear open. You get the amplified hum, so it seems to roar.',
  'In a very quiet place, it almost disappears. Cup your hands round your ears anywhere, and you\'ll hear it too.',
  'So next time you try it, listen for the room itself. You are hearing home, with the sea far away.'
];
export const seconds = [5.4, 6.2, 5.8, 7.4, 5.6, 6.2, 5.8];

export function draw(scene, t, px) {
  const TAU = Math.PI * 2, sec = px.seconds;
  const INK = "#1a1a24";
  const S1 = "#ffe27a", S2 = "#ffc22e", S3 = "#fff6c8";
  const WALL = "#3f6a82", DADO = "#365d74", RAIL = "#4d7b93";
  const WOOD = "#8a5a3c", WOOD2 = "#b07a50";
  const SHL = ["#fff4e0", "#f6cfc0", "#dd9a92", "#a9606a"];
  const IN1 = "#5a2f48", IN2 = "#43233a";
  const GIRL = { skin: "#9a5f3c", shade: "#7a4629", blush: "#b0603f", hair: "#2a1c22", hl: "#4b333e", shirt: "#d9534a", shirt2: "#b03d3d", base: 26, k: 6, part: 4, tail: true };
  const GRANDAD = { skin: "#f0bd98", shade: "#d59a78", blush: "#eda184", hair: "#c9ccd2", hl: "#e6e8ec", shirt: "#5b8f55", shirt2: "#426b3f", base: -50, k: 0, part: 0, bald: true, glasses: true };
  const WOMAN = { skin: "#e0a878", shade: "#c08758", blush: "#db8e6c", hair: "#23222e", hl: "#45445a", shirt: "#8a68b8", shirt2: "#664a90", base: 26, k: 6, part: -4, bun: true };

  // ---------- helpers ----------
  const limb = (x0, y0, x1, y1, w, c) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) {
      px.ellipse(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, w / 2, w / 2, c);
    }
  };
  const ring = (cx, cy, r, mid, half, c, w = 1, ok = null) => {
    const R = r + w;
    for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(60, cy + R); y++) {
      for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(106, cx + R); x++) {
        const k = Math.hypot(x - cx, y - cy) - r;
        if (k <= -w / 2 || k > w / 2) continue;
        let a = Math.atan2(y - cy, x - cx) - mid;
        a -= TAU * Math.round(a / TAU);
        if (Math.abs(a) > half) continue;
        if (ok && !ok(x, y)) continue;
        px.set(x, y, c);
      }
    }
  };
  // one little sound wave, bulging the way it travels
  const wavelet = (x, y, ang, r, c, w = 1, half = 0.9, ok = null) => {
    ring(Math.round(x - r * Math.cos(ang)), Math.round(y - r * Math.sin(ang)), r, ang, half, c, w, ok);
  };
  // rings spreading from a source, fading through cols
  const ripples = (cx, cy, r0, r1, rMax, gap, speed, mid, half, cols) => {
    for (let r = r0 + (sec * speed) % gap; r <= r1; r += gap) {
      const i = Math.min(cols.length - 1, Math.floor((r - r0) / (rMax - r0) * cols.length));
      ring(cx, cy, Math.round(r), mid, half, cols[i], 1);
    }
  };
  // a path measured by its length: L is the whole, at(s) the point s cells along
  const track = pts => {
    const len = [];
    let L = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      len.push(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]));
      L += len[i];
    }
    const at = s => {
      let q = Math.max(0, Math.min(L, s)), i = 0;
      while (i < len.length - 1 && q > len[i]) { q -= len[i]; i++; }
      const f = q / len[i], a = pts[i], b = pts[i + 1];
      return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, i, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    };
    return { L, len, at };
  };
  // a line of sound waves following a path, shown from a0 to a1 of its length
  const stream = (pts, a0, a1, gap, speed, r, c, w = 1) => {
    const T = track(pts);
    for (let s = (sec * speed) % gap; s <= T.L; s += gap) {
      if (s < T.L * a0 || s > T.L * a1) continue;
      const p = T.at(s), a = T.at(s - 3), b = T.at(s + 3);
      wavelet(p.x, p.y, Math.atan2(b.y - a.y, b.x - a.x), r, c, w);
    }
  };
  const room = () => {
    px.rect(0, 0, 107, 61, WALL);
    px.rect(0, 48, 107, 13, DADO);
    px.rect(0, 47, 107, 1, RAIL);
  };
  const table = y => {
    px.rect(0, y, 107, 61 - y, WOOD);
    px.rect(0, y, 107, 1, WOOD2);
  };

  // ---------- the shell: one spiral tube, cut open, with a round lipped mouth facing right ----------
  const W = 2.4, B = Math.log(W) / TAU;
  const shell = (cx, cy, R, o = {}) => {
    const N = o.N || 9, d = o.d || 0, ph = o.ph || 0;
    const L = Math.round(R * 0.5), tk = Math.max(1.6, 0.085 * R);
    const cover = o.cover === undefined ? 999 : o.cover;
    const dark = o.dark || [IN1, IN2];
    const top = R * 1.08, bot = R / W * 0.88;
    const mx = cx + L, my = cy - (top + bot) / 2;
    const rx = Math.max(2.2, R * 0.17), ry = (top - bot) / 2 + Math.max(0.6, R * 0.03);
    const rw = R > 24 ? 1.7 : 1;
    const cell = (x, y) => {
      const dx = x - cx, dy = cy - y, r = Math.max(0.3, Math.hypot(dx, dy));
      const ang = Math.atan2(dx, dy), u = Math.log(r / R) / B;
      const phi = ang + TAU * Math.ceil((u - ang) / TAU - 1e-9);
      if (phi <= 1e-6) {
        const ro = R * Math.exp(B * phi), ri = ro / W, v = (r - ri) / (ro - ri);
        return {
          phi, ro, v, sx: dx / r, sy: -dy / r, low: false,
          wall: v > 1 - Math.max(1.5, 0.085 * ro) / (ro - ri) || r < R * 0.06 + 0.8
        };
      }
      if (dx <= 0 || dx > L) return null;
      const q = dx / L, hT = R * (1 + 0.08 * q * q), hB = R / W * (1 - 0.12 * q * q);
      if (dy > hT || dy < hB - tk) return null;
      return {
        phi: dx / (0.7 * R), ro: R, v: (dy - hB) / (hT - hB), sx: 0, sy: -1,
        low: dy < hB, wall: dy > hT - tk || dy < hB
      };
    };
    const tone = (sx, sy) => {
      const l = -(sx * 0.6 + sy * 0.75);
      return l > 0.35 ? SHL[0] : l > -0.4 ? SHL[1] : SHL[2];
    };
    // the hum: separate crescents rolling along the hollow, clear of the walls
    const wave = a => {
      if (d <= 0.03 || a.ro * 4.4 / N < 2.6 || a.phi < -5.7) return null;
      if (a.v < 0.1 || a.v > 0.77) return null;
      const e = (a.v - 0.43) / 0.36;
      const p = a.phi * N / TAU + 0.2 * e * e + ph;
      const f = Math.abs(p - Math.floor(p) - 0.5), h = d / 2 * (1 - 0.45 * e * e);
      if (f >= h) return null;
      return d > 0.4 && f < h * 0.36 ? S3 : S2;
    };
    const inner = a => wave(a) || (a.v < 0.35 ? dark[1] : dark[0]);
    const x0 = Math.floor(cx - R), x1 = cx + L;
    const y0 = Math.floor(cy - R * 1.14), y1 = Math.ceil(cy + R * 0.8);
    px.outlined(() => {
      for (let f = -4.5; f < -0.4; f += 0.57) {
        const rr = R * Math.exp(B * f), k = Math.max(1.1, R * 0.05);
        px.ellipse(cx + rr * Math.sin(f), cy - rr * Math.cos(f), k, k, tone(Math.sin(f), -Math.cos(f)));
      }
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const a = cell(x, y);
        if (!a) continue;
        let c;
        if (x >= cover) {
          const q = 2 * a.v - 1;
          const l = q * -(a.sx * 0.6 + a.sy * 0.75) + 0.35 * Math.sqrt(Math.max(0, 1 - q * q));
          c = a.v < 0.08 ? SHL[3] : l > 0.5 ? SHL[0] : l > 0 ? SHL[1] : l > -0.5 ? SHL[2] : SHL[3];
        } else if (a.low) c = SHL[2];
        else if (a.wall) c = tone(a.sx, a.sy);
        else c = inner(a);
        px.set(x, y, c);
      }
      // the round lip of the mouth
      px.ellipse(mx, my, rx, ry, SHL[0]);
      px.ellipse(mx, my, rx - rw, ry - rw, dark[1]);
    });
    return (x, y) => {
      if (((x - mx) / rx) ** 2 + ((y - my) / ry) ** 2 <= 1) return true;
      const a = cell(x, y);
      return a ? !a.wall : x > x1;
    };
  };

  // ---------- people ----------
  const person = (cx, p, o = {}) => {
    const look = o.look || 0, raise = o.raise || 0;
    if (p.tail) px.outlined(() => {
      limb(cx + 14, 46, cx + 16, 56, 6, p.hair);
      limb(cx + 13, 47, cx + 14, 53, 2, p.hl);
    });
    if (p.bun) px.outlined(() => {
      px.ellipse(cx, 16, 6, 5.5, p.hair);
      px.ellipse(cx - 2, 14, 2, 1.5, p.hl);
    });
    px.outlined(() => {
      px.ellipse(cx, 68, 21, 12, p.shirt2);
      px.ellipse(cx - 3, 68, 17, 11, p.shirt);
      px.ellipse(cx, 57, 7, 3, p.shade);
      px.rect(cx - 5, 49, 11, 8, p.shade);
    });
    for (const s of [-1, 1]) {
      px.outlined(() => px.ellipse(cx + s * 15, 37, 4, 6, p.skin));
      px.ellipse(cx + s * 16, 37, 1.5, 3.4, p.shade);
    }
    px.outlined(() => {
      for (let y = 20; y <= 53; y++) for (let x = cx - 15; x <= cx + 15; x++) {
        const dx = x - cx;
        if ((dx / 15) ** 2 + ((y - 36.5) / 17) ** 2 > 1) continue;
        const lim = p.base + p.k * ((dx - p.part) / 15) ** 2;
        const isHair = y < lim || (Math.abs(dx) > (p.bald ? 11.5 : 12.5) && y < 34 && y > (p.bald ? 25 : 0));
        let c;
        if (isHair) c = ((dx + 6) / 5) ** 2 + ((y - 23.5) / 1.6) ** 2 < 1 ? p.hl : p.hair;
        else {
          c = ((dx + 2.5) / 14.5) ** 2 + ((y - 35.5) / 16.8) ** 2 > 1 ? p.shade : p.skin;
          if (p.bald && ((dx + 5) / 4) ** 2 + ((y - 24.5) / 1.8) ** 2 < 1) c = "#fcdcc0";
        }
        px.set(x, y, c);
      }
    });
    px.rect(cx - 11, 42, 3, 2, p.blush);
    px.rect(cx + 9, 42, 3, 2, p.blush);
    const shut = o.closed || (sec % 3.4) > 3.2;
    for (const s of [-1, 1]) {
      const ex = cx + s * 6;
      px.rect(ex - 2, 31 - raise, 5, 1, p.bald ? "#a3a6ae" : p.hair);
      if (shut) {
        px.rect(ex - 1, 38, 3, 1, INK);
        px.set(ex - 2, 37, INK);
        px.set(ex + 2, 37, INK);
      } else {
        px.rect(ex - 2, 36, 5, 3, "#ffffff");
        px.rect(ex - 1, 35, 3, 5, "#ffffff");
        px.rect(ex - 1, 34, 3, 1, INK);
        px.set(ex - 2, 35, INK);
        px.set(ex + 2, 35, INK);
        px.rect(ex - 1 + look, 36, 3, 3, "#2b1d1a");
        px.set(ex - 1 + look, 36, "#ffffff");
      }
      if (p.glasses) {
        const g = "#3a3a4a";
        px.rect(ex - 3, 33, 7, 1, g);
        px.rect(ex - 3, 41, 7, 1, g);
        px.rect(ex - 4, 34, 1, 7, g);
        px.rect(ex + 4, 34, 1, 7, g);
      }
    }
    if (p.glasses) px.rect(cx - 1, 36, 3, 1, "#3a3a4a");
    px.rect(cx - 1, 43, 3, 1, p.shade);
    px.set(cx + 1, 42, p.shade);
    const lip = "#6e2b2b";
    if (o.mouth === "oh") px.ellipse(cx, 48, 2.4, 2.4, lip);
    else if (o.mouth === "flat") px.rect(cx - 2, 48, 5, 1, lip);
    else {
      px.rect(cx - 3, 48, 7, 1, lip);
      px.set(cx - 4, 47, lip);
      px.set(cx + 4, 47, lip);
    }
  };

  // the shell held to the ear on the left of the picture, on the person's own arm
  const heldShell = (hx, p, d, dy = 0) => {
    const cx = hx - 46, cy = 47 + dy;
    px.outlined(() => {
      limb(cx - 16, cy - 2, cx - 12, cy + 9, 5, p.shade);
      limb(cx - 12, cy + 9, cx - 11, cy + 15, 7, p.skin);
      limb(cx - 11, cy + 15, hx - 14, cy + 16, 10, p.shirt);
    });
    shell(cx, cy, 18, { N: 9, d, ph: -sec * 0.7 });
    // four fingers wrapped round the front edge
    const F = [[-15, -4], [-15, 0], [-14, 4], [-11, 8]];
    // one hand: the back of it at the wrist, the fingers side by side out of it, a thin crease between each two
    px.outlined(() => {
      px.ellipse(cx - 17, cy + 3, 3.8, 8, p.skin);
      for (const [ex, fy] of F) limb(cx + ex - 1, cy + fy + 1, cx + ex + 3, cy + fy, 4, p.skin);
    });
    for (const [ex, fy] of F.slice(1)) px.rect(cx + ex - 1, cy + fy - 1, 5, 1, p.shade);
    for (const [ex, fy] of F) px.rect(cx + ex + 3, cy + fy, 1, 1, p.nail ?? "#f0cdb4");
    // the hum leaving the mouth, spreading to the ear
    if (dy === 0 && d > 0.05) {
      // three curved lines, one inside the other, wider as they go
      const w = d > 0.5 ? 2 : 1;
      for (let r = 4 + (sec * 3) % 4; r <= 15; r += 4) ring(cx + 7, 38, Math.round(r), 0, 0.72, S2, w);
    }
  };
  // last bend of the room's sound: round the lip and into the mouth
  const intoMouth = sx => [[sx + 14, 22], [sx + 17, 25], [sx + 15, 28], [sx + 10, 31], [sx + 4, 31]];

  // ---------- things in the room ----------
  const clock = (cx = 10, cy = 27, r = 8) => {
    const k = r / 9, w = r > 11 ? 2 : 1, R = Math.round;
    px.outlined(() => px.ellipse(cx, cy, r, r, "#c9553f"));
    px.ellipse(cx, cy, r - 2, r - 2, "#fff3dc");
    px.rect(cx, cy - r + 3, 1, 2, INK);
    px.rect(cx, cy + r - 4, 1, 2, INK);
    px.rect(cx - r + 3, cy, 2, 1, INK);
    px.rect(cx + r - 4, cy, 2, 1, INK);
    px.line(cx, cy, R(cx - 3 * k), R(cy - 2 * k), INK, w);
    px.line(cx, cy, R(cx + 3 * k), R(cy - 4 * k), INK, w);
    const a = (20 + Math.floor(sec)) * TAU / 60;
    px.line(cx, cy, R(cx + 4.5 * k * Math.sin(a)), R(cy - 4.5 * k * Math.cos(a)), "#d9534a");
  };
  const cat = () => {
    px.outlined(() => {
      px.rect(0, 56, 22, 5, WOOD);
      px.rect(0, 56, 22, 1, WOOD2);
    });
    const b = 0.5 * Math.sin(sec * 1.8);
    px.outlined(() => {
      px.ellipse(8, 50, 8, 6 + b, "#e08a3c");
      px.poly([[10, 48], [10, 42], [14, 46]], "#f4b26a");
      px.poly([[14, 46], [18, 42], [18, 48]], "#f4b26a");
      px.ellipse(14, 50, 5, 4.4, "#f4b26a");
      limb(2, 54, 11, 55, 2.4, "#b8622a");
    });
    px.line(3, 46, 4, 49, "#b8622a");
    px.line(6, 45, 7, 48, "#b8622a");
    for (const e of [11, 15]) {
      px.set(e, 50, INK);
      px.set(e + 1, 51, INK);
      px.set(e + 2, 50, INK);
    }
    px.set(14, 52, "#d9534a");
  };
  // clock and cat together: over the shell, round the lip, into the mouth
  const roomIntoShell = (hx, a1) => {
    const sx = hx - 46;
    stream([[22, 22], [27, 21], [sx + 9, 21]].concat(intoMouth(sx)), 0, a1, 6, 5, 3.5, S1);
    stream([[19, 40], [21, 34], [23, 28]], 0, 1, 6, 5, 3, S1);
  };

  // ---------- scenes ----------
  if (scene === 0) {
    room();
    clock();
    cat();
    heldShell(85, GIRL, 0.36 + 0.24 * px.ease(0.55, 0.8));
    person(85, GIRL, { look: -1, raise: 1 });
    roomIntoShell(85, 1);
  }

  if (scene === 1) {
    room();
    table(56);
    const cx = 34, cy = 38, R = 31, lead = 28 * t * 6.2;
    clock(89, 24, 14);
    const wipe = px.ease(0, 0.16), build = px.ease(0.42, 0.85);
    const dark = build < 0.35 ? [IN1, IN2] : build < 0.75 ? ["#6e3a48", "#53293b"] : ["#844842", "#643339"];
    const inside = shell(cx, cy, R, {
      dark, cover: wipe >= 1 ? 999 : cx - R + 2.3 * R * wipe
    });
    // one path: from the clock, in at the mouth, then wall to wall round the big tunnel
    const pts = [[72, 20]];
    for (let i = 0; i < 8; i++) {
      const f = -0.35 - 0.6 * i, ro = R * Math.exp(B * f), ri = ro / W;
      const r = ri + (i % 2 ? 0.04 : 0.82) * (ro - ri);
      pts.push([cx + r * Math.sin(f), cy - r * Math.cos(f)]);
    }
    const T = track(pts);
    for (let s = 26; s < Math.min(lead, T.L); s += 0.7) {
      const p = T.at(s);
      px.set(Math.round(p.x), Math.round(p.y), "#b5743f");
    }
    let sum = 0;
    for (let i = 0; i < T.len.length; i++) {
      sum += T.len[i];
      if (lead < sum) break;
      px.rect(Math.round(pts[i + 1][0]) - 1, Math.round(pts[i + 1][1]) - 1, 3, 3, S2);
    }
    for (let s = lead % 11; s <= Math.min(lead, T.L); s += 11) {
      const p = T.at(s), deep = p.x < 48;
      const strong = deep && build > 0.3;
      wavelet(p.x, p.y, p.ang, p.i === 0 ? 6 : 5, strong ? S3 : S1, strong ? 2 : 1, 0.85, inside);
    }
  }

  if (scene === 2) {
    room();
    const fade = [S1, "#c9c98a", "#8fac9c", "#6a92a0"];
    const a = px.ease(0, 0.45), b = px.ease(0.12, 0.6);
    ripples(10, 27, 11, 11 + 34 * a, 45, 6, 4, -0.2, 0.36, fade);
    ripples(12, 50, 10, 10 + 26 * b, 36, 6, 4, -0.02, 0.38, fade);
    clock();
    cat();
    person(85, GIRL, { mouth: "flat", look: t > 0.45 ? -1 : 0 });
  }

  if (scene === 3) {
    room();
    table(54);
    const big = px.ease(0.06, 0.4), small = px.ease(0.56, 0.8);
    shell(30, 35, 28, { N: 10, d: 0.5 * big, ph: -sec * 0.4 });
    shell(62, 46, 12, { N: 13, d: 0.55 * small, ph: -sec * 0.9 });
    if (big > 0) stream([[54, 15], [85, 15]], 0, big, 11, 4, 9, S2, 3);
    if (small > 0) stream([[74, 37], [86, 37]], 0, small, 3, 4, 5, S2, 1);
    if (t > 0.36) px.label("low", 95, 15);
    if (t > 0.74) px.label("high", 95, 37);
  }

  // clock above the shell: its thin sound goes into the mouth, and over the head to the other ear
  const HX = 66, SX = HX - 46;
  const nearPath = [[28, 14], [32, 18]].concat(intoMouth(SX));
  const farPath = [[28, 8], [42, 5], [88, 5], [97, 11], [99, 23], [96, 33], [90, 37]];

  if (scene === 4) {
    room();
    const thin = px.ease(0.12, 0.42), fat = px.ease(0.48, 0.8);
    clock(17, 11, 8);
    heldShell(HX, GRANDAD, 0.16 + 0.44 * fat);
    person(HX, GRANDAD, { look: -1, raise: fat > 0.5 ? 1 : 0, mouth: fat > 0.5 ? "oh" : "smile" });
    stream(nearPath, 0, 1, 6, 5, 3.5, S1);
    if (thin > 0) stream(farPath, 0, thin, 6, 5, 3.5, S1);
  }

  if (scene === 5) {
    room();
    const quiet = px.ease(0.04, 0.3);
    const gone = px.ease(0.04, 0.24) - px.ease(0.46, 0.6);
    const down = px.ease(0.4, 0.52), up = px.ease(0.46, 0.62), back = px.ease(0.6, 0.8);
    const oy = Math.round(44 * (1 - up));
    // very quiet: the light goes with the last of the sound, and both come back with the hands
    const hush = Math.min(px.ease(0.06, 0.26), 1 - px.ease(0.44, 0.62)), deep = ["#416b82", "#345a72", "#294961", "#203a50"][Math.round(hush * 3)];
    if (hush > 0.15) { px.rect(0, 0, 107, 61, deep); if (hush > 0.6) for (const [x, y] of [[12, 9], [30, 5], [88, 8], [98, 20], [72, 4]]) px.set(x, y, "#4d7690"); }
    if (gone < 1) clock(17, Math.round(11 - 24 * gone), 8);
    if (down < 1) heldShell(HX, WOMAN, 0.55 - 0.55 * quiet, Math.round(46 * down));
    // hands behind the ears, palms forward, fingers together and leaning in
    if (up > 0) for (const s of [-1, 1]) {
      const X = q => HX + s * q;
      px.outlined(() => {
        limb(X(24), 47 + oy, X(25), 54 + oy, 8, WOMAN.skin);
        px.ellipse(X(23), 46 + oy, 7, 6.5, WOMAN.skin);
        limb(X(26), 58 + oy, X(28), 66 + oy, 10, WOMAN.shirt);
      });
      const F = [[28.5, 43, 28, 30], [25.5, 42, 24.5, 26], [21.5, 41, 20.5, 23], [17.5, 41, 16.5, 25]];
      for (const f of F) {
        px.outlined(() => limb(X(f[0]), f[1] + oy, X(f[2]), f[3] + oy, 4, WOMAN.skin));
      }
      px.ellipse(X(23), 46 + oy, 6.4, 5.4, WOMAN.skin);
      px.ellipse(X(21), 45 + oy, 3.6, 3.6, WOMAN.shade);
      px.outlined(() => limb(X(21), 49 + oy, X(12), 47 + oy, 4, WOMAN.skin));
    }
    const heard = back > 0.4;
    person(HX, WOMAN, {
      look: t < 0.4 ? -1 : 0,
      raise: heard ? 1 : 0,
      mouth: heard || t < 0.1 ? "smile" : "flat"
    });
    if (quiet < 1) {
      stream(nearPath, quiet, 1, 6, 5, 3.5, S1);
      stream(farPath, quiet, 1, 6, 5, 3.5, S1);
    }
    if (back > 0) {
      stream([[28, 12], [38, 12], [44, 15], [45, 18]], 0, back, 6, 5, 3.5, S1);
      stream([[28, 8], [42, 5], [82, 5], [87, 9], [87, 18]], 0, back, 6, 5, 3.5, S1);
      // the gathered sound, fat now, rolling off the palm into the ear
      if (back > 0.35) for (const s of [-1, 1]) {
        for (let q = 30 - (sec * 3) % 5; q > 21; q -= 5) {
          wavelet(HX + s * q, 37, s < 0 ? 0 : Math.PI, 6, "#fff3c4", back > 0.7 ? 2 : 1, 0.8);
        }
      }
    }
  }

  if (scene === 6) {
    room();
    // the window: one ordinary brick street
    const FR = "#f2ede0", CUR = "#6fa58f", CUR2 = "#548672", BR = "#b9694f";
    px.outlined(() => px.rect(31, 2, 34, 15, FR));
    px.rect(33, 4, 30, 11, "#b5dbe9");
    const doors = ["#2f6f8f", "#d9534a", "#4f7d4a"];
    for (let i = 0; i < 3; i++) {
      const h = 33 + i * 10;
      px.rect(h + 7, 4, 2, 2, BR);
      px.rect(h, 6, 10, 3, "#5d6473");
      px.rect(h, 6, 10, 1, "#7b8394");
      px.rect(h, 9, 10, 5, BR);
      px.rect(h + 9, 9, 1, 5, "#964f3c");
      px.rect(h + 1, 10, 3, 3, "#fff3dc");
      px.set(h + 2, 11, "#5d6473");
      px.rect(h + 6, 10, 2, 4, doors[i]);
    }
    px.rect(33, 14, 30, 1, "#a9adb5");
    px.rect(47, 4, 1, 11, FR);
    const w = Math.round(17 - 13 * px.ease(0.56, 0.8));
    px.outlined(() => {
      px.rect(29, 1, 38, 1, WOOD2);
      px.rect(31, 2, w, 15, CUR);
      px.rect(65 - w, 2, w, 15, CUR);
    });
    for (let i = 2; i < w; i += 3) {
      px.rect(31 + i, 2, 1, 15, CUR2);
      px.rect(64 - i, 2, 1, 15, CUR2);
    }
    clock();
    cat();
    heldShell(85, GIRL, 0.28 + 0.32 * px.ease(0.2, 0.55));
    person(85, GIRL, { look: -1, closed: t > 0.32, mouth: "smile" });
    roomIntoShell(85, 0.3 + 0.7 * px.ease(0.05, 0.4));
  }
}
