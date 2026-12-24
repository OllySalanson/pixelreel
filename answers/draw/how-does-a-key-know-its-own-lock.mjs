// "How does a key know its own lock?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'How does a key know its own lock?', title = 'ITS OWN LOCK';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'It doesn\'t know at all. A key works because its cuts lift the inside pins to exactly the right height.',
  'Inside the lock are springy pins stacked in a row. Pushed down, they jam across the cylinder, so it can\'t turn.',
  'Slide the right key in, and each tooth lifts its pin, like steps rising to form one flat path for turning.',
  'When every pin stack lines up level, nothing sticks across the join. Then the cylinder is free to turn.',
  'A wrong key lifts some pins too high, others too low. One still blocks the join, so it won\'t turn.',
  'Each lock is made for one pattern of pin lengths. That pattern is cut into its key, tooth by tooth.',
  'So a copy must match those heights exactly, not just look similar. That close fit is the whole secret.'
];
export const seconds = [5.8, 7.1, 6.3, 6.3, 6.2, 6.6, 5.8];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const B = '#e2b04a', B1 = '#f6d582', B2 = '#b98527', B3 = '#8a5f1a';      // brass: the part that turns
  const S = '#aab5c2', S1 = '#dbe2ea', S2 = '#7f8c9b', S3 = '#5b6775';       // steel: the part that stays
  const RED = '#e0443f', RED1 = '#ff8f7f', RED2 = '#a82a2a', BLU = '#3f7fd6', BLU1 = '#8fbcf5', BLU2 = '#2a5aa3';
  const G = '#e9eef4', G1 = '#ffffff', G2 = '#aeb9c6', G3 = '#7c8998';       // the key: silver
  const DOOR = '#2f7a6b', DOOR1 = '#3f9482', DOOR2 = '#235e53', OK = '#5fd06a';

  // ---------- one lock, cut through from its face to its back: five pairs of pins on springs ----------
  const XS = [36, 48, 60, 72, 84], CUT = [5, 9, 3, 7, 4];        // where each pin stands, and how deep the key is cut there
  const LINE = 27, REST = 45;                                     // the join the pins must clear; the lowest a red pin can sit
  const redLen = (i, cuts) => 45 - LINE - (13 - cuts[i]);        // so that the right cut lifts it level with the join
  // the top edge of a key's blade at x, its tip being at tip: a hollow for each pin with slopes between
  const TOPY = 33;
  function edge(x, cuts) {   // x as in the lock, the key being all the way in
    let y = TOPY; for (let i = 0; i < 5; i++) { const d = Math.abs(x - XS[i]); const h = TOPY + cuts[i] - Math.max(0, d - 2); y = Math.max(y, h); }
    if (x > 90) y = Math.max(y, TOPY + (x - 90) * 1.6);
    return R(y);
  }
  function blade(off, cuts, turn, x0) {   // the key's blade, off cells short of being in; turn 0 to 1 goes edge on
    const c = Math.cos(turn * Math.PI / 2), mid = 41, low = 49;
    px.outlined(() => { for (let x = x0; x <= 97; x++) { const top = edge(x, cuts); if (top > low - 1) continue; const a = R(mid + (top - mid) * c), b = R(mid + (low - mid) * c); px.rect(x - off, a, 1, Math.max(2, b - a + 1), G); } });
    for (let x = x0; x <= 97; x++) { const top = edge(x, cuts); if (top > low - 1) continue; const a = R(mid + (top - mid) * c), b = R(mid + (low - mid) * c); px.set(x - off, a, G1); px.set(x - off, b, G3); if (c > 0.5) { px.rect(x - off, R(mid + 4 * c), 1, 2, G2); } }
  }
  function bow(x, y, turn, w) {   // the part you hold: round, with a hole for the ring
    const c = Math.max(0.16, Math.cos(turn * Math.PI / 2)), h = R(13 * c);
    px.outlined(() => { px.ellipse(x, y, w, h, G); px.rect(x + w - 3, y - Math.max(1, R(6 * c)), 8, Math.max(3, R(12 * c)), G); });
    if (h > 4) { px.outlined(() => px.ellipse(x - R(w * 0.35), y, 3, Math.max(1, R(4 * c)), DOOR)); px.ellipse(x - R(w * 0.35), y, 3, Math.max(1, R(4 * c)), DOOR); }
    px.rect(x - 4, y - h + 1, 7, 1, G1); px.rect(x - 4, y + h - 1, 9, 1, G3);
  }
  function spring(x, y0, y1) {   // a coil between two rows
    const n = 5; for (let i = 0; i < n; i++) { const a = R(y0 + (y1 - y0) * i / n), b = R(y0 + (y1 - y0) * (i + 1) / n); px.line(x + (i % 2 ? 3 : -2), a, x + (i % 2 ? -2 : 3), b, i % 2 ? S1 : '#ffffff'); }
  }
  // lift[i]: the row the foot of red pin i stands on. turn 0 to 1: the brass part going round
  function lock(o) {
    const turn = o.turn || 0, c = Math.cos(turn * Math.PI / 2), mid = 41, len = o.lens || XS.map((_, i) => redLen(i, CUT));
    px.rect(0, 0, 107, 61, DOOR); px.rect(0, 0, 26, 61, DOOR1); px.rect(24, 0, 2, 61, DOOR2);
    px.outlined(() => px.rect(27, 2, 76, 57, S)); px.rect(27, 2, 76, 1, S1); px.rect(102, 3, 1, 56, S2); px.rect(27, 58, 76, 1, S2);
    px.outlined(() => px.rect(22, LINE, 81, 29, B)); px.rect(22, LINE, 81, 2, B1); px.rect(22, 54, 81, 2, B2);
    // the slot the key goes in
    { const a = R(mid - 8 * c), h = R(8 * c) + R(9 * c); px.outlined(() => px.rect(22, a, 78, h, B3)); px.rect(22, a, 78, h, '#5d3f12'); }
    if (o.key) o.key();
    XS.forEach((x, i) => {
      const foot = o.foot(i), top = foot - len[i], gapTop = o.top || 5;
      const inPlug = (y) => R(mid + (y - mid) * c);
      px.rect(x - 4, gapTop, 9, LINE - gapTop, S3); px.rect(x - 4, gapTop, 1, LINE - gapTop, K); px.rect(x + 4, gapTop, 1, LINE - gapTop, K); px.rect(x - 4, gapTop, 9, 1, K);
      if (c > 0.5) { px.rect(x - 4, LINE, 9, 6, B3); px.rect(x - 4, LINE, 1, 6, K); px.rect(x + 4, LINE, 1, 6, K); }
      const blueFoot = turn > 0.02 ? LINE : top, bt = Math.max(gapTop + 1, blueFoot - 12); spring(x, gapTop + 1, bt - 1);
      px.outlined(() => px.rect(x - 2, bt, 5, blueFoot - bt, BLU)); px.rect(x - 2, bt, 1, blueFoot - bt, BLU1); px.rect(x + 2, bt, 1, blueFoot - bt, BLU2);
      if (c > 0.3) { const a = inPlug(top), b = inPlug(foot); px.outlined(() => { px.rect(x - 2, a, 5, Math.max(1, b - a - 1), RED); px.rect(x - 1, Math.max(a, b - 1), 3, 1, RED); }); px.rect(x - 2, a, 1, Math.max(1, b - a - 1), RED1); px.rect(x + 2, a, 1, Math.max(1, b - a - 1), RED2); }
      if (turn > 0.02) { px.rect(x - 4, LINE, 9, 1, K); px.rect(x - 4, LINE + 1, 9, 2, B1); }
    });
    if (o.line) { for (let x = 28; x < 103; x++) if (((x + (o.flow ? R(sec * 3) : 0)) % 6) < 4 || o.line === 2) if (!XS.some((p) => Math.abs(x - p) < 4) || o.line === 2) px.set(x, LINE - 1, o.line === 2 ? OK : '#fff2a8'); }
  }
  function cross(x, y) { px.outlined(() => { for (let k = -4; k <= 4; k++) { px.rect(x + k - 1, y + k, 3, 1, RED); px.rect(x - k - 1, y + k, 3, 1, RED); } }); }
  const footOn = (off, cuts) => (i) => { const x = XS[i]; if (x > 97 - off) return REST; let y = REST; for (let d = -1; d <= 1; d++) y = Math.min(y, edge(Math.min(100, x + off + d), cuts)); return Math.min(REST, y); };

  if (scene === 0) {
    // the whole answer: the key goes in and the pins come up level
    const go = E(0.1, 0.5), off = R(66 * (1 - go)); lock0(off, E(0.58, 0.66));
    return;
  }
  function lock0(off, done) {
    lock({ foot: footOn(off, CUT), key: () => blade(off, CUT, 0, 22 - 20), line: done > 0.5 ? 2 : 1, top: 13 });
    if (off < 40) bow(12 - off, 42, 0, 12);
    for (let y = 60; y > 17; y--) for (let x = 0; x < 107; x++) px.set(x, y, px.get(x, y - 6));   // room for the title
    px.rect(0, 0, 107, 17, '#1d4f46'); px.rect(0, 17, 107, 1, K);
  }
  if (scene === 1) {
    // no key: each blue pin is pushed down over the join, so it cannot turn
    const down = E(0.12, 0.42), jam = E(0.55, 0.7), shake = jam > 0.2 && t < 0.92 ? R(Math.sin(sec * 9) * 0.7) : 0;
    lock({ foot: () => REST - R(9 * (1 - down)), line: 1 });
    if (down > 0.9) XS.forEach((x) => { px.rect(x - 7, LINE - 1, 3, 2, '#ffffff'); px.rect(x + 5, LINE - 1, 3, 2, '#ffffff'); });
    if (jam > 0) { turning(8, 42, 0.42 * jam + 0.05 * shake); if (jam > 0.6) cross(11, 13); }
    return;
  }
  if (scene === 2) {
    const go = E(0.08, 0.72), off = R(74 * (1 - go));
    lock({ foot: footOn(off, CUT), key: () => blade(off, CUT, 0, 2), line: 1 });
    bow(12 - off, 42, 0, 12);
    return;
  }
  if (scene === 3) {
    // all level: the brass part goes round, and the blue pins stay behind
    const lit = E(0.05, 0.2), turn = E(0.56, 0.84) * 1.1;
    if (t >= 0.46) { front(turn); px.label('from the front', 53, 55); return; }
    lock({ foot: footOn(0, CUT), key: () => blade(0, CUT, 0, 2), line: lit > 0.5 ? 2 : 1 }); bow(12, 42, 0, 12);
    return;
  }
  // the lock from the front, cut across at one pair of pins: the round part turns, taking the red pin and the key with it; the key's side is grooved, and its slot to match
  function front(a) {
    const cx = 53, cy = 31, r = 17, c = Math.cos(a), n = Math.sin(a); px.rect(0, 0, 107, 61, DOOR); px.outlined(() => px.rect(24, -2, 59, 52, S)); px.rect(24, 0, 1, 50, S1); px.rect(82, 0, 1, 50, S2); px.rect(24, 49, 59, 1, S2);
    px.outlined(() => px.rect(cx - 4, 0, 9, cy - r + 1, S3)); spring(cx, 0, 5); px.outlined(() => px.rect(cx - 2, 6, 5, cy - r - 6, BLU)); px.rect(cx - 2, 6, 1, cy - r - 6, BLU1); px.rect(cx + 2, 6, 1, cy - r - 6, BLU2);
    px.outlined(() => px.ellipse(cx, cy, r, r, B));
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.sqrt(x * x + y * y); if (d > r) continue; const v = R(y * c - x * n), u0 = R(x * c + y * n), u = v < -5 ? u0 : u0 - (v > 0 && v < 4 ? 2 : v > 6 && v < 10 ? -2 : 0), au = Math.abs(u); let k = d > r - 2 ? B1 : B;
      if (au <= 4 && v >= -r && v < 14) k = au === 4 ? K : '#5d3f12'; if (v === 14 && au <= 4) k = K;
      if (au <= 3 && v >= -4 && v <= 12) k = au === 3 || v === -4 || v === 12 ? K : u === -2 ? G : u === 2 ? G3 : G2; if (au <= 3 && v < -4 && v >= -r) k = au === 3 ? K : v > -6 && au === 2 ? '#5d3f12' : u === -2 ? RED1 : u === 2 ? RED2 : RED; if (v === -r) k = K; px.set(cx + x, cy + y, k); }
    if (a > 0.02) { let ex = 0, ey = 0; px.outlined(() => { for (let q = -1.15; q <= -1.15 + 1.7 * a / 1.1; q += 0.02) { ex = cx + 22 * Math.cos(q); ey = cy + 22 * Math.sin(q); px.rect(R(ex) - 1, R(ey) - 1, 3, 3, '#ffe27a'); } if (a > 0.5) for (let k = 0; k < 5; k++) px.rect(R(ex) - 4 + k, R(ey) + 1 + k, 9 - 2 * k, 1, '#ffe27a'); }); }
  }
  function turning(x, y, p) {   // an arrow going round the key's end
    const a0 = -2.5, a1 = a0 + 3.1 * p, r = 18; let ex = 0, ey = 0; const c = '#ffe27a';
    px.outlined(() => { for (let a = a0; a <= a1; a += 0.03) { ex = x + 9 * Math.cos(a) * 1.0; ey = y + r * Math.sin(a) * 1.0; px.rect(R(ex), R(ey), 2, 2, c); } if (p > 0.4) for (let k = 0; k < 4; k++) px.rect(R(ex) - 3 + k, R(ey) + 1 + k, 8 - 2 * k, 1, c); });
  }
  if (scene === 4) {
    // another key: some pins too high, some too low, and it will not turn
    const W = [5, 5, 3, 11, 4], go = E(0.05, 0.42), off = R(70 * (1 - go)), try1 = E(0.6, 0.68), shake = try1 > 0.3 && t < 0.93 ? R(Math.sin(sec * 9) * 0.8) : 0;
    lock({ foot: footOn(off, W), key: () => blade(off, W, 0, 2), line: 1 });
    bow(12 - off, 42 + shake, 0, 12);
    if (t > 0.46) { for (const x of [XS[1], XS[3]]) for (const d of [-6, 5]) { px.rect(x + d, LINE - 2, 2, 4, '#ffe27a'); px.rect(x + (d < 0 ? -4 : 4), LINE - 1, 1, 2, '#ffe27a'); } px.label('too high', 48, 54); px.label('too low', 86, 54); }
    if (try1 > 0.3) cross(12, 14);
    return;
  }
  if (scene === 5) {
    // two locks' pins and the two keys cut for them: each tooth the height of its own pin
    px.rect(0, 0, 107, 61, '#24485a'); px.rect(0, 30, 107, 1, '#1a3644');
    const sets = [[2, 6, 1, 4, 3], [5, 1, 4, 2, 6]], cols = [['#e9eef4', '#ffffff', '#7c8998'], ['#edc25a', '#fbe3a0', '#a9781f']];
    sets.forEach((cuts, r) => {
      const y = r * 31, [a, b, d] = cols[r], X = [42, 54, 66, 78, 90], ground = y + 28, go = r === 0 ? E(0.04, 0.42) : E(0.42, 0.8), off = R(92 * (1 - go));
      const top = (x) => { let h = y + 15; for (let i = 0; i < 5; i++) h = Math.max(h, y + 15 + cuts[i] + 1 - Math.max(0, Math.abs(x - X[i]) - 2)); if (x > 97) h = Math.max(h, y + 15 + (x - 97) * 1.6); return R(h); };
      px.outlined(() => { px.rect(34, y + 1, 73, 9, S); px.rect(34, y + 10, 73, 19, B); }); px.rect(34, y + 14, 73, 14, '#5d3f12'); X.forEach((x) => px.rect(x - 3, y + 1, 7, 27, '#4a3412'));
      px.outlined(() => { for (let x = 26; x < 104; x++) if (top(x) < ground) px.rect(x - off, top(x), 1, ground - top(x), a); px.ellipse(15 - off, y + 20, 11, 8, a); px.rect(22 - off, y + 14, 8, 13, a); });
      for (let x = 26; x < 104; x++) if (top(x) < ground) { px.set(x - off, top(x), b); px.set(x - off, ground - 1, d); }
      px.rect(28 - off, y + 23, 66, 1, d); px.rect(10 - off, y + 13, 8, 1, b); px.outlined(() => px.ellipse(11 - off, y + 20, 3, 3, '#24485a')); px.ellipse(11 - off, y + 20, 3, 3, '#24485a');
      X.forEach((x, i) => { const h = 6 + cuts[i]; let foot = y + 27; for (let e = -1; e <= 1; e++) if (x + off + e < 104) foot = Math.min(foot, top(x + off + e)); const yy = foot - h; px.outlined(() => { px.rect(x - 2, yy, 5, h - 1, RED); px.rect(x - 1, yy + h - 1, 3, 1, RED); }); px.rect(x - 2, yy, 1, h - 1, RED1); px.rect(x + 2, yy, 1, h - 1, RED2); const bt = Math.max(y + 3, yy - 6); px.outlined(() => px.rect(x - 2, bt, 5, Math.max(1, yy - bt - 1), BLU)); px.rect(x - 2, bt, 1, Math.max(1, yy - bt - 1), BLU1); for (let q = y + 1; q < bt - 1; q += 2) px.rect(x - 2, q, 5, 1, '#ffffff'); });
      if (go > 0.99) for (let x = 34; x < 107; x++) if (!X.some((q) => Math.abs(x - q) < 4)) px.set(x, y + 9, OK);
    });
    return;
  }
  // scene 6: a copy being cut, each height the same as the first
  px.rect(0, 0, 107, 61, '#24485a'); px.rect(0, 57, 107, 4, '#1a3644');
  const cutX = 101 - R(74 * E(0.1, 0.78)), X6 = (x) => edge(x, CUT) - TOPY;
  const keyAt = (y, col, from) => {
    const [a, b, d, m] = col, h = (x) => (x >= from ? X6(x) : x > 92 ? Math.max(0, (x - 92) * 0) : 0), low = 17;
    px.outlined(() => { for (let x = 24; x < 100; x++) if (h(x) < low) px.rect(x, y + h(x), 1, low - h(x), a); px.ellipse(12, y + 9, 11, 10, a); px.rect(20, y + 2, 7, 15, a); });
    for (let x = 24; x < 100; x++) if (h(x) < low) { px.set(x, y + h(x), b); px.set(x, y + low - 1, d); }
    px.rect(26, y + 12, 66, 1, m); px.rect(7, y, 9, 1, b); px.outlined(() => px.ellipse(9, y + 9, 3, 4, '#24485a')); px.ellipse(9, y + 9, 3, 4, '#24485a');
  };
  keyAt(5, [G, G1, G3, G2], 0); keyAt(38, [B, B1, B3, B2], cutX);
  XS.forEach((x) => { if (x >= cutX) for (let y = 6 + X6(x); y < 37 + X6(x); y += 3) px.rect(x, y, 1, 2, y < 23 ? '#2f9a4a' : OK); });
  if (t > 0.06 && cutX > 27) {   // the little wheel that cuts it, and its sparks
    const y = 38 + X6(cutX) - 9; px.outlined(() => { px.ellipse(cutX, y, 8, 8, S); }); px.ellipse(cutX, y, 6, 6, S1); px.ellipse(cutX, y, 2, 2, S3);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - sec * 3; px.set(R(cutX + 7 * Math.cos(a)), R(y + 7 * Math.sin(a)), S3); }
    for (let i = 0; i < 4; i++) { const u = (sec * 1.7 + i / 4) % 1; px.rect(R(cutX + 6 + u * 9), R(y + 8 - Math.sin(u * 3) * 5 + i), 1, 1, i % 2 ? '#ffe27a' : '#ffb03a'); }
  }
}
