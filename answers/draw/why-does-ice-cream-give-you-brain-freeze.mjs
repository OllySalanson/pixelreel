// "Why does ice cream give you brain freeze?", each scene one big picture of its answer. What it draws on is answers/grid.mjs; after a change here, npm run answers.
export const question = 'Why does ice cream give you brain freeze?', title = 'BRAIN FREEZE';
/** The line said over each scene, and about how long it lasts in seconds. */
export const says = [
  'Brain freeze starts when something cold hits the roof of your mouth or the back of your throat. Scientists think blood vessels there squeeze tight, then spring open again.',
  'A big gulp of ice cream slides to the back of your throat. Nerves there notice the sudden chill at once and sound the alarm.',
  'The cold makes small blood vessels there squeeze tight, like turning a tap down, to keep your body\'s warmth in.',
  'Then the cold passes, and the vessels spring open again. Warm blood rushes back in, just as fast as it was held back.',
  'That sudden rush stretches pain sensors around the vessels. Your brain reads it as a sharp ache across your forehead, even though your brain itself is fine.',
  'That is why milkshakes and slush drinks hurt most. They reach the back of your throat in one big, fast, very cold gulp.',
  'Eating slower usually stops it happening. If it starts, try pressing your warm tongue to the roof of your mouth. It may help, though nobody has proved it.'
];
export const seconds = [9.3, 8.3, 7.4, 7.8, 10.2, 8.7, 8.3];

export function draw(scene, t, px) {
  const K = '#1a1a24', R = Math.round, E = (a, b) => px.ease(a, b), sec = px.seconds || 0;
  const BG = '#cfeee6', SK = '#d99a6c', SK1 = '#efb98f', HAIR = '#5a3524', HAIR1 = '#7d4f38', IN = '#b9505a', IN1 = '#d4737a', IN2 = '#8f3641', TON = '#e8838c', TON1 = '#f7a9af', TOOTH = '#ffffff';
  const BR = '#f0a0ae', BR1 = '#ffc9d2', BR2 = '#cc7486', V = '#d8433c', V1 = '#ff8a7a', V2 = '#9d2a2a', ICE = '#fff1d6', ICE1 = '#ffffff', ICE2 = '#e8cfa2', CONE = '#e0a052', CONE2 = '#b97a34', COLD = '#4fb4e0', COLD1 = '#a8e0f7', PAIN = '#ffd23e', ALARM = '#e0443f', WARM = '#ff8a1c';
  const TOP = '#6a55b5', MILK = '#f7b7c8', MILK1 = '#ffd9e3', SL = '#5fd0e8', SL1 = '#b4f0fa';

  /** The same tools, drawing dy rows lower. */
  function lower(p, dy) { return { ...p, rect: (x, y, w, h, c) => p.rect(x, y + dy, w, h, c), ellipse: (x, y, a, b, c) => p.ellipse(x, y + dy, a, b, c), poly: (P, c) => p.poly(P.map(([x, y]) => [x, y + dy]), c), line: (x, y, a, b, c, w) => p.line(x, y + dy, a, b + dy, c, w), set: (x, y, c) => p.set(x, y + dy, c), outlined: (f, c) => p.outlined(f, c) }; }

  // ---------- a head cut down the middle, looking to the left: the brain, the mouth, the tongue and the throat ----------
  // o.vessel: how wide the brain's blood vessels are (1 as usual); o.cold: how chilled the back of the throat is; o.tongue: how far up it presses
  function head(o = {}) {
    const open = o.open ?? 0, w = o.vessel ?? 1;
    px.outlined(() => px.poly([[46, 46], [84, 40], [90, 63], [44, 63]], SK)); px.outlined(() => px.poly([[38, 57], [52, 53], [84, 52], [100, 58], [102, 63], [34, 63]], TOP));
    px.outlined(() => { px.poly([[52, 2], [70, 0], [84, 4], [93, 13], [95, 26], [91, 38], [84, 46], [80, 63], [56, 63], [54, 53], [42, 53 + open], [36, 50 + open], [36, 45 + open], [38, 43 + open], [36, 41], [37, 38], [34, 35], [28, 34], [28, 31], [35, 23], [35, 15], [41, 7]], SK); });
    px.poly([[52, 2], [41, 7], [35, 15], [35, 23], [28, 31], [31, 31], [38, 23], [38, 16], [44, 9], [54, 4]], SK1);
    // hair, over the top and down the back
    px.outlined(() => px.poly([[40, 9], [48, 1], [62, -4], [80, -2], [94, 7], [100, 20], [98, 36], [91, 46], [86, 46], [92, 36], [94, 24], [91, 13], [83, 6], [70, 3], [54, 5], [42, 12]], HAIR)); px.poly([[50, 1], [62, -3], [78, -1], [90, 6], [78, 2], [62, 0]], HAIR1);
    // the brain
    px.outlined(() => { px.ellipse(65, 18, 22, 11.5, BR); px.ellipse(80, 25, 9, 7, BR); px.poly([[70, 27], [78, 29], [79, 42], [74, 42], [73, 34]], BR); }); px.ellipse(60, 13, 13, 4.5, BR1);
    for (const [x, y, r, a, b] of [[52, 17, 5, 0.2, 2.6], [61, 19, 5, 3.4, 6], [70, 15, 5, 0.4, 2.8], [79, 18, 4, 3.3, 5.9], [66, 25, 4, 0.2, 2.6], [57, 25, 3.4, 3.6, 6], [81, 27, 4, 0.4, 2.8]]) for (let k = 0; k <= 12; k++) { const g = a + (b - a) * k / 12; px.set(R(x + r * Math.cos(g)), R(y + r * 0.8 * Math.sin(g)), BR2); }
    // the mouth, the nose above it, the throat going down
    px.outlined(() => { px.poly([[37, 41], [44, 38], [56, 37], [66, 38], [71, 42], [72, 50], [72, 63], [63, 63], [63, 54], [58, 50], [44, 50 + open], [38, 46 + open]], IN); }, IN2); px.poly([[44, 39], [56, 38], [66, 39], [71, 43], [71, 45], [66, 41], [56, 40], [44, 41]], IN1);
    px.outlined(() => px.poly([[33, 33], [42, 31], [58, 31], [67, 33], [69, 36], [56, 34], [42, 35], [34, 35]], '#7a2c38'), IN2);
    const u = o.tongue ?? 0; px.outlined(() => px.poly([[42, 49 + open - 3 * u], [46, 45 + open - 7 * u], [54, 43 - 3.6 * u], [61, 45 - 3 * u], [64, 51], [62, 57], [56, 53], [46, 52 + open]], TON), IN2); px.poly([[45, 46.6 + open - 7 * u], [54, 44 - 3.6 * u], [60, 46 - 3 * u], [54, 46 - 3 * u], [47, 48 + open - 6 * u]], TON1);
    px.outlined(() => { px.rect(39, 40, 3, 4, TOOTH); px.rect(39, 47 + open, 3, 3, TOOTH); });
    // an eye, a brow, an ear left out: it is a cut
    if (o.eye === 'ow') { px.line(37, 24, 41, 26, K); px.line(37, 28, 41, 26, K); } else { px.rect(38, 24, 3, 4, '#ffffff'); px.rect(38, 25, 2, 3, K); } px.rect(37, 20, 5, 1, HAIR);
    if (o.cold > 0) { const n = R(12 * o.cold); for (let k = 0; k < n; k++) { const f = k / 11, x = 62 + 8 * f, y = 38 + 9 * f * f; px.rect(R(x), R(y), 3, 2, k % 2 ? COLD : COLD1); } }
    if (w) vessels(w); if (o.nerve !== undefined) nerve(o.nerve);
  }
  // the blood vessel in the roof of the mouth and down the back of it; the nerve that goes from there to the forehead
  const VES = [[48, 38], [58, 37], [66, 38], [71, 41], [74, 47], [74, 70]], NER = [[71, 39], [74, 34], [69, 30], [58, 29], [46, 28], [42, 22], [41, 14]];
  function vessels(w) { const wide = Math.max(1, R(3 * w)); px.outlined(() => { for (let k = 1; k < VES.length; k++) px.line(...VES[k - 1], ...VES[k], V, wide); }, wide > 1 ? K : V2); if (wide > 1) for (let k = 1; k < VES.length; k++) px.line(VES[k - 1][0], VES[k - 1][1] - 1, VES[k][0], VES[k][1] - 1, V1, 1); }
  function nerve(on, c = ALARM) { px.outlined(() => { for (let k = 1; k < NER.length; k++) px.line(...NER[k - 1], ...NER[k], PAIN, 2); }); if (on > 0) for (let q = 0; q < 5; q++) { const f = (q / 5 + sec * 0.45) % 1; if (f > on) continue; const g = f * (NER.length - 1), i = Math.min(NER.length - 2, Math.floor(g)); px.ellipse(R(NER[i][0] + (NER[i + 1][0] - NER[i][0]) * (g - i)), R(NER[i][1] + (NER[i + 1][1] - NER[i][1]) * (g - i)), 1.6, 1.6, c); } }
  function snow(x, y, r, c = COLD) { for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3 + 0.5; px.line(R(x - r * Math.cos(a)), R(y - r * Math.sin(a)), R(x + r * Math.cos(a)), R(y + r * Math.sin(a)), c); } px.set(R(x), R(y), '#ffffff'); }
  function cone(x, y, bite = 0) { px.outlined(() => { px.poly([[x - 9, y], [x + 9, y], [x, y + 25]], CONE); }); for (let k = 0; k < 4; k++) { px.line(x - 7 + k * 4, y + 1, x - 3 + k * 2, y + 14 - k * 2, CONE2); px.line(x + 7 - k * 4, y + 1, x + 3 - k * 2, y + 14 - k * 2, CONE2); } px.outlined(() => { px.ellipse(x, y - 6, 11, 9, ICE); px.ellipse(x - 1, y - 15 + bite, 7, 6, ICE); px.rect(x - 9, y - 1, 5, 4, ICE); px.rect(x + 2, y - 1, 5, 5, ICE); }); px.ellipse(x - 3, y - 9, 5, 4, ICE1); px.rect(x + 5, y - 3, 4, 3, ICE2); }
  // a lump of ice cream on its way in: in at the lips, over the tongue, to the back
  function lump(f, k = 1) { const P = [[24, 45], [40, 45], [50, 42], [60, 41], [67, 46], [68, 60]], g = f * (P.length - 1), i = Math.min(P.length - 2, Math.floor(g)), x = P[i][0] + (P[i + 1][0] - P[i][0]) * (g - i), y = P[i][1] + (P[i + 1][1] - P[i][1]) * (g - i); px.outlined(() => px.ellipse(x, y, 5 * k, 3.4 * k, ICE)); px.ellipse(x - 1, y - 1, 2.4 * k, 1.4 * k, ICE1); }
  function zig(x, y, k = 1, c = PAIN) { px.outlined(() => px.poly([[x, y], [x + 5 * k, y - 1 * k], [x + 3 * k, y + 4 * k], [x + 7 * k, y + 3 * k], [x + 1 * k, y + 12 * k], [x + 2 * k, y + 6 * k], [x - 2 * k, y + 7 * k]], c)); }

  if (scene === 0) {
    // a scoop goes to the back of the throat, and the vessels round the brain go thin
    px.rect(0, 0, 107, 61, BG); px.rect(0, 0, 107, 17, '#7a3b63');
    const go = E(0.06, 0.3), chill = E(0.28, 0.42), tight = E(0.4, 0.54), wide = E(0.62, 0.74), hurt = E(0.72, 0.82); down(17, () => { head({ open: 2, cold: chill * (1 - wide), vessel: 1 - 0.67 * tight + 1.2 * wide, nerve: hurt, eye: hurt > 0.5 ? 'ow' : '' }); if (go < 0.98) lump(go * 0.76); });
    if (hurt > 0.4) { zig(35, 20, 0.9); zig(28, 28, 0.9); }
    px.rect(0, 0, 107, 17, '#7a3b63'); cone(13, go < 0.4 ? 40 : 36, go < 0.4 ? 1 : 5);
    return;
  }
  // everything paintIn draws, made smaller and set below the title
  function down(by, paintIn) {
    const back = []; for (let j = 0; j < 61; j++) for (let i = 0; i < 107; i++) back.push(px.get(i, j)); const flat = px; flat.rect(0, 0, 107, 61, '#010203'); px = lower(flat, 5); paintIn(); px = flat; const now = []; for (let j = 0; j < 61; j++) for (let i = 0; i < 107; i++) now.push(px.get(i, j));
    const s = 61 / (60 - by); for (let j = 0; j < 61; j++) for (let i = 0; i < 107; i++) { let c = back[j * 107 + i]; if (j > by) { const a = Math.round(62 + (i - 62) * s), b = Math.round((j - by - 1) * s); if (a >= 0 && a < 107 && b < 61) { const q = now[b * 107 + a]; if (q !== '#010203') c = q; } } px.set(i, j, c); }
  }
  if (scene === 1) {
    px.rect(0, 0, 107, 61, BG); const go = E(0.04, 0.46), chill = E(0.42, 0.56), al = E(0.6, 0.8); head({ open: 3, cold: chill, vessel: 0 });
    lump(go * 0.76, 1.1);
    // the nerve, and the alarm that starts where the cold is and runs up it
    nerve(al); if (al > 0) { const r = 1 + 0.1 * Math.sin(sec * 6); px.outlined(() => { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4, q = (k % 2 ? 4 : 6.5) * al * r; px.line(R(75 - q * Math.cos(a)), R(41 - q * Math.sin(a)), R(75 + q * Math.cos(a)), R(41 + q * Math.sin(a)), ALARM, 2); } }); }
    if (chill > 0.5) { snow(67, 54, 3); snow(57, 40, 2.4); }
    if (go < 0.3) cone(13, 34); else cone(13, 34, 5);
    return;
  }
  // ---------- the lining of the mouth, close to and cut through: a vessel just under it, and the ice cream lying on it (ice: how far it has gone) ----------
  const CY = 39;
  function vessel(gap, speed, ice) {
    const many = 20;
    px.rect(0, 0, 107, 61, '#e8959b'); px.rect(0, 0, 107, 13, BG); px.rect(0, 13, 107, 3, '#f7bcc0'); px.rect(0, 13, 107, 1, K); for (let i = 0; i < 22; i++) px.rect((i * 31 + 5) % 104, 18 + (i * 17) % 42, 3, 1, '#d67a83');
    const gone = R(-124 * ice); if (ice < 1) { px.outlined(() => { px.rect(gone - 4, -6, 104, 14, ICE); px.ellipse(gone + 100, 2, 10, 9, ICE); for (let k = 0; k < 6; k++) px.ellipse(gone + 8 + k * 18, 8, 10, 4.4, ICE); }); for (let k = 0; k < 6; k++) { px.ellipse(gone + 5 + k * 18, 4, 6, 2, ICE1); px.rect(gone + 6 + k * 18, 10, 8, 1, ICE2); } for (let k = 0; k < 5; k++) snow(gone + 10 + k * 21, 18, 2.4); if (ice < 0.02) px.label('ice cream', 53, 6); }
    const h = (x) => { const d = Math.abs(x - 53) / 46; return gap[0] + (gap[1] - gap[0]) * Math.max(0, 1 - d * d); };
    px.outlined(() => { for (let x = -1; x < 108; x++) { const g = h(x); px.rect(x, R(CY - g - 4), 1, R(2 * g + 8), '#c9525c'); } }); for (let x = 0; x < 107; x++) { const g = h(x); px.rect(x, R(CY - g), 1, R(2 * g), '#7d1f28'); px.rect(x, R(CY - g - 3), 1, 1, '#f08c93'); px.set(x, R(CY - g), K); px.set(x, R(CY + g), K); }
    for (let k = 0; k < many; k++) { const f = ((k / many + sec * speed) % 1 + 1) % 1, x = -6 + 119 * f, g = h(x), lane = ((k * 7) % 5 - 2) / 2.4, y = CY + lane * Math.max(0, g - 3.4); if (g < 3.2 && k % 3) continue; const r = Math.min(3.2, Math.max(1.6, g - 1)); px.outlined(() => px.ellipse(R(x), R(y), r, r * 0.78, V), V2); px.ellipse(R(x) - 0.4, R(y) - 0.4, r * 0.45, r * 0.3, V1); }
  }
  function arrows(out, g) {   // squeezing in from both sides, or springing out: g is how wide the vessel is in the middle
    for (const x of [36, 53, 70]) for (const s of [-1, 1]) { const wall = CY + s * (g + 6), edge = s < 0 ? 18 : 60, from = out ? CY + s * (g - 4) : edge, to = out ? CY + s * (g + 9) : wall, d = Math.sign(to - from), len = Math.abs(to - from); if (len < 6) continue;
      px.outlined(() => { for (let i = 0; i < len - 4; i++) px.rect(x - 1, R(from + d * i), 3, 1, '#ffffff'); for (let i = 0; i < 5; i++) px.rect(x - i, R(to - d * i), 2 * i + 1, 1, '#ffffff'); }); }
  }
  if (scene === 2) { const q = E(0.2, 0.62), g = 10 - 7.6 * q; vessel([10 - 4 * q, g], 0.22 - 0.1 * q, 0); if (q > 0) arrows(false, g); return; }
  if (scene === 3) { const off = E(0.04, 0.24), q = E(0.28, 0.5), g = 2.4 + 9 * q; vessel([6 + 5.4 * q, g], 0.12 + 0.3 * q, off); if (q > 0.1) arrows(true, g); return; }
  if (scene === 4) {
    // the vessels swell over the brain, and it aches across the forehead: the brain itself is unhurt
    px.rect(0, 0, 107, 61, BG); const w = E(0.06, 0.26), run = E(0.3, 0.6), ache = E(0.5, 0.72), th = 1 + 0.1 * Math.sin(sec * 5) * w; head({ open: 1, vessel: (0.4 + 1.1 * w) * th, nerve: run, eye: ache > 0.3 ? 'ow' : '' });
    if (ache > 0) { const r = 1 + 0.08 * Math.sin(sec * 5), n = R(3 * ache); if (n > 0) zig(26, 1, r); if (n > 1) zig(15, 8, r); if (n > 2) zig(24, 15, r * 0.9); }
    return;
  }
  if (scene === 5) {
    // the three worst, and the throat one big gulp of them goes down
    px.rect(0, 0, 107, 61, BG); px.rect(0, 55, 107, 6, '#c98f52'); px.rect(0, 55, 107, 1, '#e6b67c');
    const suck = E(0.4, 0.8), glass = (x, w, c, c1, level, slush) => { px.outlined(() => px.poly([[x - w, 14], [x + w, 14], [x + w - 5, 55], [x - w + 5, 55]], '#e8f7fb')); const top = R(18 + 34 * level); px.poly([[x - w + 2 + (top - 14) * 0.1, top], [x + w - 2 - (top - 14) * 0.1, top], [x + w - 6, 53], [x - w + 6, 53]], c); px.rect(R(x - w + 3 + (top - 14) * 0.1), top, R(2 * w - 6 - (top - 14) * 0.2), 2, c1); if (slush) { px.ellipse(x, top + 1, w - 5, 4, SL1); for (let i = 0; i < 46; i++) { const y = top - 1 + (i * 7) % 36, xx = x - 11 + R(11 + 11 * Math.sin(i * 7.3)); if (y < 52 && Math.abs(xx - x) < w - 5) { px.rect(xx, y, 2, 2, i % 3 ? '#ffffff' : SL1); px.set(xx + 1, y + 1, '#3fb4d0'); } } } px.rect(x - w + 3, 17, 1, 34, '#ffffff'); };
    glass(27, 17, MILK, MILK1, suck * 0.6, false); { const c = 16 + 20 * suck; px.outlined(() => { px.ellipse(22, c, 7, 5, ICE1); px.ellipse(31, c, 6, 4, ICE1); px.ellipse(26, c - 6, 3, 3, ALARM); }); }
    glass(80, 17, SL, SL1, suck * 0.6, true);
    for (const [x, c] of [[36, '#e0443f'], [89, '#2f8f83']]) { px.outlined(() => px.poly([[x - 1, 0], [x + 3, 0], [x - 5, 50], [x - 9, 50]], '#ffffff')); for (let k = 0; k < 6; k++) { const y = 3 + k * 8 - (suck > 0 && suck < 1 ? (sec * 14) % 8 : 0); if (y > 0) px.poly([[x - 1 - y * 0.16, y], [x + 3 - y * 0.16, y], [x + 2.4 - y * 0.16, y + 3], [x - 1.6 - y * 0.16, y + 3]], c); } }
    for (const [x, y, d] of [[53, 14, 0], [53, 30, 1.4], [6, 24, 2], [101, 26, 3], [53, 46, 4]]) snow(x, y + Math.sin(sec * 1.4 + d), 3);
    return;
  }
  // the tongue pressed to the roof of the mouth warms it, and the ache goes
  px.rect(0, 0, 107, 61, BG); const up = E(0.4, 0.58), ease = E(0.62, 0.84); head({ open: 1, tongue: up, cold: 1 - ease, vessel: 1.6 - 0.6 * ease, nerve: ease < 0.75 ? 1 : 0, eye: ease < 0.6 ? 'ow' : '' });
  if (ease < 0.75) { const k = 1 - ease * 0.6; zig(26, 1, k); if (ease < 0.4) { zig(15, 8, k); zig(24, 15, k * 0.9); } }
  if (up > 0.5) for (let k = 0; k < 3; k++) { const x = 49 + k * 5, y = R(42 + 0.8 * Math.sin(sec * 3 + k)); px.rect(x, y, 1, 5, WARM); px.rect(x - 1, y + 1, 3, 1, WARM); }
}
